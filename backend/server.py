from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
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

# Admin credentials
ADMIN_EMAIL = "codecraftsujan@gmail.com"
ADMIN_PASSWORD = "alima@$2526"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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
    role: str = "user"
    created_at: str
    ai_usage_today: int = 0
    ai_streak: int = 0

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    title: str = Field(..., min_length=3, max_length=100)
    content: str = Field(..., min_length=10, max_length=1000)

class ReviewResponse(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_avatar: Optional[str] = None
    rating: int
    title: str
    content: str
    created_at: str

class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    description: str = Field(..., min_length=10, max_length=2000)
    link: Optional[str] = None
    github_url: Optional[str] = None
    tags: List[str] = []

class ProjectResponse(BaseModel):
    id: str
    user_id: str
    user_name: str
    title: str
    description: str
    link: Optional[str] = None
    github_url: Optional[str] = None
    tags: List[str] = []
    created_at: str

class ContactMessage(BaseModel):
    name: str = Field(..., min_length=2, max_length=50)
    email: EmailStr
    subject: str = Field(..., min_length=3, max_length=100)
    message: str = Field(..., min_length=10, max_length=2000)

class AIRequest(BaseModel):
    prompt: str
    type: str = "text"
    session_id: Optional[str] = None

class AIResponse(BaseModel):
    id: str
    type: str
    content: str
    media_url: Optional[str] = None
    created_at: str

class DailyProgress(BaseModel):
    date: str
    ai_requests: int
    text_count: int
    code_count: int
    image_count: int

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

async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def update_ai_usage(user_id: str, ai_type: str):
    """Update user's AI usage stats"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Get or create daily stats
    daily_stat = await db.ai_stats.find_one({"user_id": user_id, "date": today})
    
    if daily_stat:
        update = {"$inc": {"ai_requests": 1, f"{ai_type}_count": 1}}
        await db.ai_stats.update_one({"user_id": user_id, "date": today}, update)
    else:
        stat_doc = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "date": today,
            "ai_requests": 1,
            "text_count": 1 if ai_type == "text" else 0,
            "code_count": 1 if ai_type == "code" else 0,
            "image_count": 1 if ai_type == "image" else 0,
            "video_count": 1 if ai_type == "video" else 0
        }
        await db.ai_stats.insert_one(stat_doc)
    
    # Update streak
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")
    yesterday_stat = await db.ai_stats.find_one({"user_id": user_id, "date": yesterday})
    
    user = await db.users.find_one({"id": user_id})
    current_streak = user.get("ai_streak", 0)
    
    if yesterday_stat:
        new_streak = current_streak + 1 if daily_stat is None else current_streak
    else:
        new_streak = 1
    
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"ai_streak": new_streak, "last_ai_date": today}}
    )

# ======================== STARTUP - CREATE ADMIN ========================

@app.on_event("startup")
async def create_admin_user():
    """Create admin user on startup if not exists"""
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if not admin:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "name": "Sujan Sijapati",
            "email": ADMIN_EMAIL,
            "password": hash_password(ADMIN_PASSWORD),
            "avatar": None,
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "ai_streak": 0,
            "last_ai_date": None
        }
        await db.users.insert_one(admin_doc)
        logger.info("Admin user created")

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
        "role": "user",
        "created_at": now,
        "ai_streak": 0,
        "last_ai_date": None
    }
    
    await db.users.insert_one(user_doc)
    token = create_token(user_id)
    
    return AuthResponse(
        token=token,
        user=UserResponse(
            id=user_id, name=user_data.name, email=user_data.email,
            role="user", created_at=now, ai_usage_today=0, ai_streak=0
        )
    )

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    
    # Get today's AI usage
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    daily_stat = await db.ai_stats.find_one({"user_id": user["id"], "date": today})
    ai_usage_today = daily_stat["ai_requests"] if daily_stat else 0
    
    return AuthResponse(
        token=token,
        user=UserResponse(
            id=user["id"], name=user["name"], email=user["email"],
            avatar=user.get("avatar"), role=user.get("role", "user"),
            created_at=user["created_at"], ai_usage_today=ai_usage_today,
            ai_streak=user.get("ai_streak", 0)
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    daily_stat = await db.ai_stats.find_one({"user_id": current_user["id"], "date": today})
    ai_usage_today = daily_stat["ai_requests"] if daily_stat else 0
    
    return UserResponse(
        id=current_user["id"], name=current_user["name"], email=current_user["email"],
        avatar=current_user.get("avatar"), role=current_user.get("role", "user"),
        created_at=current_user["created_at"], ai_usage_today=ai_usage_today,
        ai_streak=current_user.get("ai_streak", 0)
    )

# ======================== REVIEWS ROUTES ========================

@api_router.get("/reviews", response_model=List[ReviewResponse])
async def get_reviews():
    reviews = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [ReviewResponse(**r) for r in reviews]

@api_router.post("/reviews", response_model=ReviewResponse)
async def create_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.reviews.find_one({"user_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="You already submitted a review")
    
    review_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "user_avatar": current_user.get("avatar"),
        "rating": review_data.rating,
        "title": review_data.title,
        "content": review_data.content,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reviews.insert_one(review_doc)
    return ReviewResponse(**review_doc)

@api_router.get("/reviews/me")
async def get_my_review(current_user: dict = Depends(get_current_user)):
    review = await db.reviews.find_one({"user_id": current_user["id"]}, {"_id": 0})
    return review

@api_router.put("/reviews", response_model=ReviewResponse)
async def update_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    result = await db.reviews.update_one(
        {"user_id": current_user["id"]},
        {"$set": {"rating": review_data.rating, "title": review_data.title, "content": review_data.content}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    updated = await db.reviews.find_one({"user_id": current_user["id"]}, {"_id": 0})
    return ReviewResponse(**updated)

@api_router.delete("/reviews")
async def delete_review(current_user: dict = Depends(get_current_user)):
    result = await db.reviews.delete_one({"user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"success": True}

@api_router.get("/reviews/stats")
async def get_review_stats():
    total = await db.reviews.count_documents({})
    if total == 0:
        return {"total": 0, "average": 0, "distribution": {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}}
    
    pipeline = [{"$group": {"_id": "$rating", "count": {"$sum": 1}}}]
    dist_result = await db.reviews.aggregate(pipeline).to_list(5)
    distribution = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    for item in dist_result:
        distribution[item["_id"]] = item["count"]
    
    avg_pipeline = [{"$group": {"_id": None, "avg": {"$avg": "$rating"}}}]
    avg_result = await db.reviews.aggregate(avg_pipeline).to_list(1)
    average = round(avg_result[0]["avg"], 1) if avg_result else 0
    
    return {"total": total, "average": average, "distribution": distribution}

# ======================== PROJECTS ROUTES ========================

@api_router.get("/projects", response_model=List[ProjectResponse])
async def get_projects():
    projects = await db.projects.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [ProjectResponse(**p) for p in projects]

@api_router.get("/projects/me", response_model=List[ProjectResponse])
async def get_my_projects(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return [ProjectResponse(**p) for p in projects]

@api_router.post("/projects", response_model=ProjectResponse)
async def create_project(project_data: ProjectCreate, current_user: dict = Depends(get_current_user)):
    project_doc = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "title": project_data.title,
        "description": project_data.description,
        "link": project_data.link,
        "github_url": project_data.github_url,
        "tags": project_data.tags,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.projects.insert_one(project_doc)
    return ProjectResponse(**project_doc)

@api_router.put("/projects/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: str, project_data: ProjectCreate, current_user: dict = Depends(get_current_user)):
    result = await db.projects.update_one(
        {"id": project_id, "user_id": current_user["id"]},
        {"$set": project_data.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    updated = await db.projects.find_one({"id": project_id}, {"_id": 0})
    return ProjectResponse(**updated)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    query = {"id": project_id}
    if current_user.get("role") != "admin":
        query["user_id"] = current_user["id"]
    
    result = await db.projects.delete_one(query)
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"success": True}

# ======================== CONTACT ROUTES ========================

@api_router.post("/contact")
async def send_contact(message_data: ContactMessage):
    message_doc = {
        "id": str(uuid.uuid4()),
        "name": message_data.name,
        "email": message_data.email,
        "subject": message_data.subject,
        "message": message_data.message,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "read": False
    }
    await db.contact_messages.insert_one(message_doc)
    return {"success": True, "message": "Message sent successfully"}

@api_router.get("/admin/messages")
async def get_contact_messages(admin: dict = Depends(require_admin)):
    messages = await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return messages

@api_router.put("/admin/messages/{message_id}/read")
async def mark_message_read(message_id: str, admin: dict = Depends(require_admin)):
    await db.contact_messages.update_one({"id": message_id}, {"$set": {"read": True}})
    return {"success": True}

# ======================== AI ROUTES ========================

@api_router.post("/ai/chat", response_model=AIResponse)
async def ai_chat(request: AIRequest, current_user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    session_id = request.session_id or f"{current_user['id']}-{str(uuid.uuid4())[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    
    # Save user message
    await db.chat_messages.insert_one({
        "id": str(uuid.uuid4()), "user_id": current_user["id"], "session_id": session_id,
        "role": "user", "content": request.prompt, "type": request.type, "created_at": now
    })
    
    try:
        system_msg = "You are an expert programmer. Provide clean code with explanations." if request.type == "code" else "You are a helpful AI assistant. Be concise and friendly."
        
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=system_msg).with_model("openai", "gpt-5.2")
        response_text = await chat.send_message(UserMessage(text=request.prompt))
        
        response_id = str(uuid.uuid4())
        await db.chat_messages.insert_one({
            "id": response_id, "user_id": current_user["id"], "session_id": session_id,
            "role": "assistant", "content": response_text, "type": request.type,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        # Update AI usage
        await update_ai_usage(current_user["id"], request.type)
        
        return AIResponse(id=response_id, type=request.type, content=response_text, created_at=now)
    except Exception as e:
        logger.error(f"AI chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

@api_router.post("/ai/image", response_model=AIResponse)
async def ai_image(request: AIRequest, current_user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
    
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    now = datetime.now(timezone.utc).isoformat()
    
    try:
        image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        images = await image_gen.generate_images(prompt=request.prompt, model="gpt-image-1", number_of_images=1)
        
        if images and len(images) > 0:
            image_url = f"data:image/png;base64,{base64.b64encode(images[0]).decode('utf-8')}"
            response_id = str(uuid.uuid4())
            
            await update_ai_usage(current_user["id"], "image")
            
            return AIResponse(id=response_id, type="image", content=f"Generated image for: {request.prompt}", media_url=image_url, created_at=now)
        raise HTTPException(status_code=500, detail="No image generated")
    except Exception as e:
        logger.error(f"AI image error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image generation failed: {str(e)}")

@api_router.get("/ai/sessions")
async def get_ai_sessions(current_user: dict = Depends(get_current_user)):
    pipeline = [
        {"$match": {"user_id": current_user["id"]}},
        {"$group": {"_id": "$session_id", "last_message": {"$last": "$content"}, "updated_at": {"$max": "$created_at"}}},
        {"$sort": {"updated_at": -1}}, {"$limit": 20}
    ]
    sessions = await db.chat_messages.aggregate(pipeline).to_list(20)
    return [{"session_id": s["_id"], "last_message": s["last_message"][:50], "updated_at": s["updated_at"]} for s in sessions]

@api_router.get("/ai/history/{session_id}")
async def get_chat_history(session_id: str, current_user: dict = Depends(get_current_user)):
    messages = await db.chat_messages.find(
        {"user_id": current_user["id"], "session_id": session_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(100)
    return {"session_id": session_id, "messages": messages}

@api_router.delete("/ai/sessions/{session_id}")
async def delete_session(session_id: str, current_user: dict = Depends(get_current_user)):
    await db.chat_messages.delete_many({"user_id": current_user["id"], "session_id": session_id})
    return {"success": True}

@api_router.get("/ai/progress")
async def get_ai_progress(current_user: dict = Depends(get_current_user)):
    """Get user's AI usage progress for last 7 days"""
    today = datetime.now(timezone.utc)
    dates = [(today - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(6, -1, -1)]
    
    stats = await db.ai_stats.find(
        {"user_id": current_user["id"], "date": {"$in": dates}}, {"_id": 0}
    ).to_list(7)
    
    stats_map = {s["date"]: s for s in stats}
    progress = []
    for date in dates:
        if date in stats_map:
            s = stats_map[date]
            progress.append(DailyProgress(
                date=date, ai_requests=s.get("ai_requests", 0),
                text_count=s.get("text_count", 0), code_count=s.get("code_count", 0),
                image_count=s.get("image_count", 0)
            ))
        else:
            progress.append(DailyProgress(date=date, ai_requests=0, text_count=0, code_count=0, image_count=0))
    
    user = await db.users.find_one({"id": current_user["id"]})
    return {"progress": progress, "streak": user.get("ai_streak", 0), "total_requests": sum(p.ai_requests for p in progress)}

# ======================== ADMIN ROUTES ========================

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(require_admin)):
    users_count = await db.users.count_documents({})
    reviews_count = await db.reviews.count_documents({})
    projects_count = await db.projects.count_documents({})
    messages_count = await db.contact_messages.count_documents({})
    unread_messages = await db.contact_messages.count_documents({"read": False})
    
    return {
        "users": users_count, "reviews": reviews_count, "projects": projects_count,
        "messages": messages_count, "unread_messages": unread_messages
    }

@api_router.get("/admin/users")
async def get_all_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(100)
    return users

@api_router.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(require_admin)):
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    await db.users.delete_one({"id": user_id})
    await db.reviews.delete_many({"user_id": user_id})
    await db.projects.delete_many({"user_id": user_id})
    return {"success": True}

# ======================== HEALTH ========================

@api_router.get("/")
async def root():
    return {"message": "Sujan Sijapati Portfolio API", "status": "healthy"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware, allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"], allow_headers=["*"]
)

@app.on_event("shutdown")
async def shutdown():
    client.close()
