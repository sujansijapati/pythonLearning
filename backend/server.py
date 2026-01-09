from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Create videos directory
VIDEOS_DIR = ROOT_DIR / "generated_videos"
VIDEOS_DIR.mkdir(exist_ok=True)

# ======================== MODELS ========================

class UserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    avatar: Optional[str] = None
    bio: Optional[str] = None
    created_at: str
    settings: dict = {}

class UserUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    avatar: Optional[str] = None

class SettingsUpdate(BaseModel):
    theme: Optional[str] = "dark"
    notifications_enabled: Optional[bool] = True
    email_notifications: Optional[bool] = True

class ActivityCreate(BaseModel):
    type: str
    title: str
    description: Optional[str] = None

class ActivityResponse(BaseModel):
    id: str
    user_id: str
    type: str
    title: str
    description: Optional[str] = None
    created_at: str

class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: str
    title: str
    message: str
    read: bool
    created_at: str

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

class StatsResponse(BaseModel):
    total_activities: int
    unread_notifications: int
    days_active: int
    profile_completion: int

# AI Models
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    type: str = "text"  # "text", "image", "video", "code"
    media_url: Optional[str] = None
    created_at: Optional[str] = None

class AIRequest(BaseModel):
    prompt: str
    type: str = "text"  # "text", "image", "video", "code"
    session_id: Optional[str] = None

class AIResponse(BaseModel):
    id: str
    type: str
    content: str
    media_url: Optional[str] = None
    created_at: str

class ChatHistoryResponse(BaseModel):
    session_id: str
    messages: List[ChatMessage]

# ======================== HELPERS ========================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ======================== AUTH ROUTES ========================

@api_router.post("/auth/signup", response_model=AuthResponse)
async def signup(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "avatar": None,
        "bio": None,
        "created_at": now,
        "settings": {
            "theme": "dark",
            "notifications_enabled": True,
            "email_notifications": True
        }
    }
    
    await db.users.insert_one(user_doc)
    
    notification_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "welcome",
        "title": "Welcome!",
        "message": f"Welcome to Nexus, {user_data.name}! Try our AI assistant to generate text, images, videos, and code.",
        "read": False,
        "created_at": now
    }
    await db.notifications.insert_one(notification_doc)
    
    activity_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "account",
        "title": "Account Created",
        "description": "You created your account",
        "created_at": now
    }
    await db.activities.insert_one(activity_doc)
    
    token = create_token(user_id)
    
    user_response = UserResponse(
        id=user_id,
        name=user_data.name,
        email=user_data.email,
        avatar=None,
        bio=None,
        created_at=now,
        settings=user_doc["settings"]
    )
    
    return AuthResponse(token=token, user=user_response)

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    
    activity_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "type": "login",
        "title": "Logged In",
        "description": "You logged into your account",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.activities.insert_one(activity_doc)
    
    user_response = UserResponse(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        avatar=user.get("avatar"),
        bio=user.get("bio"),
        created_at=user["created_at"],
        settings=user.get("settings", {})
    )
    
    return AuthResponse(token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ======================== PROFILE ROUTES ========================

@api_router.put("/profile", response_model=UserResponse)
async def update_profile(update_data: UserUpdate, current_user: dict = Depends(get_current_user)):
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    if update_dict:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_dict})
        
        activity_doc = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "type": "profile",
            "title": "Profile Updated",
            "description": "You updated your profile information",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.activities.insert_one(activity_doc)
    
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    return UserResponse(**updated_user)

# ======================== SETTINGS ROUTES ========================

@api_router.put("/settings", response_model=UserResponse)
async def update_settings(settings_data: SettingsUpdate, current_user: dict = Depends(get_current_user)):
    settings_dict = {f"settings.{k}": v for k, v in settings_data.model_dump().items() if v is not None}
    
    if settings_dict:
        await db.users.update_one({"id": current_user["id"]}, {"$set": settings_dict})
        
        activity_doc = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "type": "settings",
            "title": "Settings Updated",
            "description": "You updated your preferences",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.activities.insert_one(activity_doc)
    
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    return UserResponse(**updated_user)

# ======================== ACTIVITY ROUTES ========================

@api_router.get("/activities", response_model=List[ActivityResponse])
async def get_activities(current_user: dict = Depends(get_current_user)):
    activities = await db.activities.find(
        {"user_id": current_user["id"]}, 
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    return [ActivityResponse(**a) for a in activities]

@api_router.post("/activities", response_model=ActivityResponse)
async def create_activity(activity_data: ActivityCreate, current_user: dict = Depends(get_current_user)):
    activity_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "type": activity_data.type,
        "title": activity_data.title,
        "description": activity_data.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.activities.insert_one(activity_doc)
    return ActivityResponse(**activity_doc)

# ======================== NOTIFICATIONS ROUTES ========================

@api_router.get("/notifications", response_model=List[NotificationResponse])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]}, 
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    return [NotificationResponse(**n) for n in notifications]

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"success": True}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": current_user["id"]},
        {"$set": {"read": True}}
    )
    return {"success": True}

# ======================== STATS ROUTES ========================

@api_router.get("/stats", response_model=StatsResponse)
async def get_stats(current_user: dict = Depends(get_current_user)):
    total_activities = await db.activities.count_documents({"user_id": current_user["id"]})
    unread_notifications = await db.notifications.count_documents({"user_id": current_user["id"], "read": False})
    
    created_at = datetime.fromisoformat(current_user["created_at"].replace('Z', '+00:00'))
    days_active = max(1, (datetime.now(timezone.utc) - created_at).days + 1)
    
    profile_fields = ["name", "email", "bio", "avatar"]
    completed = sum(1 for f in profile_fields if current_user.get(f))
    profile_completion = int((completed / len(profile_fields)) * 100)
    
    return StatsResponse(
        total_activities=total_activities,
        unread_notifications=unread_notifications,
        days_active=days_active,
        profile_completion=profile_completion
    )

# ======================== AI ROUTES ========================

@api_router.post("/ai/chat", response_model=AIResponse)
async def ai_chat(request: AIRequest, current_user: dict = Depends(get_current_user)):
    """Generate text/code response using AI"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    session_id = request.session_id or f"{current_user['id']}-{str(uuid.uuid4())[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    
    # Save user message to chat history
    user_msg = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "session_id": session_id,
        "role": "user",
        "content": request.prompt,
        "type": request.type,
        "created_at": now
    }
    await db.chat_messages.insert_one(user_msg)
    
    # Get chat history for context
    history = await db.chat_messages.find(
        {"user_id": current_user["id"], "session_id": session_id},
        {"_id": 0}
    ).sort("created_at", 1).to_list(50)
    
    try:
        # Determine system message based on type
        if request.type == "code":
            system_msg = "You are an expert programmer. Provide clean, well-commented code with explanations. Use markdown code blocks with language specification."
        else:
            system_msg = "You are a helpful AI assistant. Be concise, friendly, and informative."
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_msg
        ).with_model("openai", "gpt-5.2")
        
        # Build conversation context
        for msg in history[:-1]:  # Exclude the message we just saved
            if msg["role"] == "user":
                await chat.send_message(UserMessage(text=msg["content"]))
        
        # Send current message
        user_message = UserMessage(text=request.prompt)
        response_text = await chat.send_message(user_message)
        
        # Save assistant response
        response_id = str(uuid.uuid4())
        assistant_msg = {
            "id": response_id,
            "user_id": current_user["id"],
            "session_id": session_id,
            "role": "assistant",
            "content": response_text,
            "type": request.type,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.chat_messages.insert_one(assistant_msg)
        
        # Log activity
        activity_doc = {
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "type": "ai",
            "title": f"AI {request.type.capitalize()} Generation",
            "description": f"Generated {request.type} content",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.activities.insert_one(activity_doc)
        
        return AIResponse(
            id=response_id,
            type=request.type,
            content=response_text,
            created_at=assistant_msg["created_at"]
        )
        
    except Exception as e:
        logger.error(f"AI chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

@api_router.post("/ai/image", response_model=AIResponse)
async def ai_image(request: AIRequest, current_user: dict = Depends(get_current_user)):
    """Generate image using AI"""
    from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    session_id = request.session_id or f"{current_user['id']}-{str(uuid.uuid4())[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    
    # Save user message
    user_msg = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "session_id": session_id,
        "role": "user",
        "content": request.prompt,
        "type": "image",
        "created_at": now
    }
    await db.chat_messages.insert_one(user_msg)
    
    try:
        image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        images = await image_gen.generate_images(
            prompt=request.prompt,
            model="gpt-image-1",
            number_of_images=1
        )
        
        if images and len(images) > 0:
            image_base64 = base64.b64encode(images[0]).decode('utf-8')
            image_url = f"data:image/png;base64,{image_base64}"
            
            # Save assistant response
            response_id = str(uuid.uuid4())
            assistant_msg = {
                "id": response_id,
                "user_id": current_user["id"],
                "session_id": session_id,
                "role": "assistant",
                "content": f"Generated image for: {request.prompt}",
                "type": "image",
                "media_url": image_url,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.chat_messages.insert_one(assistant_msg)
            
            # Log activity
            activity_doc = {
                "id": str(uuid.uuid4()),
                "user_id": current_user["id"],
                "type": "ai",
                "title": "AI Image Generation",
                "description": f"Generated image: {request.prompt[:50]}...",
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.activities.insert_one(activity_doc)
            
            return AIResponse(
                id=response_id,
                type="image",
                content=f"Generated image for: {request.prompt}",
                media_url=image_url,
                created_at=assistant_msg["created_at"]
            )
        else:
            raise HTTPException(status_code=500, detail="No image was generated")
            
    except Exception as e:
        logger.error(f"AI image error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")

@api_router.post("/ai/video", response_model=AIResponse)
async def ai_video(request: AIRequest, background_tasks: BackgroundTasks, current_user: dict = Depends(get_current_user)):
    """Generate video using Sora 2 (returns job ID, video generated in background)"""
    from emergentintegrations.llm.openai.video_generation import OpenAIVideoGeneration
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    session_id = request.session_id or f"{current_user['id']}-{str(uuid.uuid4())[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    job_id = str(uuid.uuid4())
    
    # Save user message
    user_msg = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "session_id": session_id,
        "role": "user",
        "content": request.prompt,
        "type": "video",
        "created_at": now
    }
    await db.chat_messages.insert_one(user_msg)
    
    # Create video job record
    video_job = {
        "id": job_id,
        "user_id": current_user["id"],
        "session_id": session_id,
        "prompt": request.prompt,
        "status": "processing",
        "video_url": None,
        "error": None,
        "created_at": now
    }
    await db.video_jobs.insert_one(video_job)
    
    # Start background task
    async def generate_video_task():
        try:
            video_gen = OpenAIVideoGeneration(api_key=EMERGENT_LLM_KEY)
            output_path = str(VIDEOS_DIR / f"{job_id}.mp4")
            
            video_bytes = video_gen.text_to_video(
                prompt=request.prompt,
                model="sora-2",
                size="1280x720",
                duration=4,
                max_wait_time=600
            )
            
            if video_bytes:
                video_gen.save_video(video_bytes, output_path)
                video_url = f"/api/videos/{job_id}.mp4"
                
                await db.video_jobs.update_one(
                    {"id": job_id},
                    {"$set": {"status": "completed", "video_url": video_url}}
                )
                
                # Save assistant response
                assistant_msg = {
                    "id": str(uuid.uuid4()),
                    "user_id": current_user["id"],
                    "session_id": session_id,
                    "role": "assistant",
                    "content": f"Generated video for: {request.prompt}",
                    "type": "video",
                    "media_url": video_url,
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                await db.chat_messages.insert_one(assistant_msg)
                
                # Log activity
                activity_doc = {
                    "id": str(uuid.uuid4()),
                    "user_id": current_user["id"],
                    "type": "ai",
                    "title": "AI Video Generation",
                    "description": f"Generated video: {request.prompt[:50]}...",
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                await db.activities.insert_one(activity_doc)
            else:
                await db.video_jobs.update_one(
                    {"id": job_id},
                    {"$set": {"status": "failed", "error": "No video was generated"}}
                )
        except Exception as e:
            logger.error(f"Video generation error: {str(e)}")
            await db.video_jobs.update_one(
                {"id": job_id},
                {"$set": {"status": "failed", "error": str(e)}}
            )
    
    background_tasks.add_task(asyncio.create_task, generate_video_task())
    
    return AIResponse(
        id=job_id,
        type="video",
        content=f"Video generation started for: {request.prompt}. This may take 2-5 minutes.",
        created_at=now
    )

@api_router.get("/ai/video/{job_id}/status")
async def get_video_status(job_id: str, current_user: dict = Depends(get_current_user)):
    """Check video generation status"""
    job = await db.video_jobs.find_one(
        {"id": job_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not job:
        raise HTTPException(status_code=404, detail="Video job not found")
    return job

@api_router.get("/videos/{filename}")
async def serve_video(filename: str):
    """Serve generated video files"""
    video_path = VIDEOS_DIR / filename
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(video_path, media_type="video/mp4")

@api_router.get("/ai/history/{session_id}", response_model=ChatHistoryResponse)
async def get_chat_history(session_id: str, current_user: dict = Depends(get_current_user)):
    """Get chat history for a session"""
    messages = await db.chat_messages.find(
        {"user_id": current_user["id"], "session_id": session_id},
        {"_id": 0}
    ).sort("created_at", 1).to_list(100)
    
    return ChatHistoryResponse(
        session_id=session_id,
        messages=[ChatMessage(**m) for m in messages]
    )

@api_router.get("/ai/sessions")
async def get_ai_sessions(current_user: dict = Depends(get_current_user)):
    """Get list of chat sessions"""
    pipeline = [
        {"$match": {"user_id": current_user["id"]}},
        {"$group": {
            "_id": "$session_id",
            "last_message": {"$last": "$content"},
            "last_type": {"$last": "$type"},
            "updated_at": {"$max": "$created_at"},
            "message_count": {"$sum": 1}
        }},
        {"$sort": {"updated_at": -1}},
        {"$limit": 20}
    ]
    
    sessions = await db.chat_messages.aggregate(pipeline).to_list(20)
    return [
        {
            "session_id": s["_id"],
            "last_message": s["last_message"][:50] + "..." if len(s["last_message"]) > 50 else s["last_message"],
            "last_type": s["last_type"],
            "updated_at": s["updated_at"],
            "message_count": s["message_count"]
        }
        for s in sessions
    ]

@api_router.delete("/ai/sessions/{session_id}")
async def delete_session(session_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a chat session"""
    result = await db.chat_messages.delete_many({
        "user_id": current_user["id"],
        "session_id": session_id
    })
    return {"deleted": result.deleted_count}

# ======================== HEALTH CHECK ========================

@api_router.get("/")
async def root():
    return {"message": "API is running", "status": "healthy"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include router and middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
