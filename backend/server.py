from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Set
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import json
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
ADMIN_EMAIL = "codecraftsujan@gmail.com"
ADMIN_PASSWORD = "alima@$2526"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ======================== WEBSOCKET MANAGER ========================

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Dict[str, WebSocket]] = {}  # channel -> {user_id: websocket}
        self.user_info: Dict[str, dict] = {}  # user_id -> user info
        self.typing_users: Dict[str, Set[str]] = {}  # channel -> set of user_ids typing
    
    async def connect(self, websocket: WebSocket, channel: str, user: dict):
        await websocket.accept()
        if channel not in self.active_connections:
            self.active_connections[channel] = {}
            self.typing_users[channel] = set()
        self.active_connections[channel][user["id"]] = websocket
        self.user_info[user["id"]] = {"id": user["id"], "name": user["name"], "avatar": user.get("avatar")}
        await self.broadcast_user_list(channel)
    
    def disconnect(self, channel: str, user_id: str):
        if channel in self.active_connections and user_id in self.active_connections[channel]:
            del self.active_connections[channel][user_id]
        if channel in self.typing_users and user_id in self.typing_users[channel]:
            self.typing_users[channel].discard(user_id)
        if user_id in self.user_info:
            del self.user_info[user_id]
    
    async def broadcast(self, channel: str, message: dict):
        if channel in self.active_connections:
            for user_id, connection in list(self.active_connections[channel].items()):
                try:
                    await connection.send_json(message)
                except:
                    self.disconnect(channel, user_id)
    
    async def broadcast_user_list(self, channel: str):
        if channel in self.active_connections:
            online_users = [self.user_info[uid] for uid in self.active_connections[channel].keys() if uid in self.user_info]
            await self.broadcast(channel, {"type": "users", "users": online_users})
    
    async def broadcast_typing(self, channel: str):
        if channel in self.typing_users:
            typing = [self.user_info[uid]["name"] for uid in self.typing_users[channel] if uid in self.user_info]
            await self.broadcast(channel, {"type": "typing", "users": typing})
    
    def get_online_users(self, channel: str) -> List[dict]:
        if channel not in self.active_connections:
            return []
        return [self.user_info[uid] for uid in self.active_connections[channel].keys() if uid in self.user_info]

manager = ConnectionManager()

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

class AuthResponse(BaseModel):
    token: str
    user: UserResponse

class ChatMessage(BaseModel):
    channel: str
    content: str
    reply_to: Optional[str] = None

class MessageResponse(BaseModel):
    id: str
    channel: str
    user_id: str
    user_name: str
    user_avatar: Optional[str] = None
    content: str
    is_ai: bool = False
    reply_to: Optional[str] = None
    reactions: dict = {}
    created_at: str

class DMCreate(BaseModel):
    recipient_id: str
    content: str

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

# ======================== HELPERS ========================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS), "iat": datetime.now(timezone.utc)}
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

async def get_user_from_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if user_id:
            return await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    except:
        pass
    return None

async def generate_ai_response(prompt: str) -> str:
    """Generate AI response for chat"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=str(uuid.uuid4()), system_message="You are a helpful AI assistant in a chat room. Keep responses concise and friendly.").with_model("openai", "gpt-5.2")
        return await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        logger.error(f"AI error: {e}")
        return "Sorry, I couldn't process that request right now."

# ======================== STARTUP ========================

DEFAULT_CHANNELS = ["general", "projects", "help", "random"]

@app.on_event("startup")
async def startup():
    # Create admin
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if not admin:
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "name": "Sujan Sijapati", "email": ADMIN_EMAIL,
            "password": hash_password(ADMIN_PASSWORD), "avatar": None, "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    # Create default channels
    for ch in DEFAULT_CHANNELS:
        existing = await db.channels.find_one({"name": ch})
        if not existing:
            await db.channels.insert_one({"id": str(uuid.uuid4()), "name": ch, "description": f"#{ch} channel", "created_at": datetime.now(timezone.utc).isoformat()})

# ======================== AUTH ROUTES ========================

@api_router.post("/auth/signup", response_model=AuthResponse)
async def signup(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    await db.users.insert_one({"id": user_id, "name": user_data.name, "email": user_data.email, "password": hash_password(user_data.password), "avatar": None, "role": "user", "created_at": now})
    return AuthResponse(token=create_token(user_id), user=UserResponse(id=user_id, name=user_data.name, email=user_data.email, role="user", created_at=now))

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return AuthResponse(token=create_token(user["id"]), user=UserResponse(id=user["id"], name=user["name"], email=user["email"], avatar=user.get("avatar"), role=user.get("role", "user"), created_at=user["created_at"]))

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

# ======================== CHAT ROUTES ========================

@api_router.get("/chat/channels")
async def get_channels():
    channels = await db.channels.find({}, {"_id": 0}).to_list(50)
    return channels

@api_router.get("/chat/messages/{channel}")
async def get_channel_messages(channel: str, limit: int = 50, current_user: dict = Depends(get_current_user)):
    messages = await db.chat_messages.find({"channel": channel}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return list(reversed(messages))

@api_router.post("/chat/messages")
async def send_message(msg: ChatMessage, current_user: dict = Depends(get_current_user)):
    message_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    message_doc = {
        "id": message_id, "channel": msg.channel, "user_id": current_user["id"],
        "user_name": current_user["name"], "user_avatar": current_user.get("avatar"),
        "content": msg.content, "is_ai": False, "reply_to": msg.reply_to,
        "reactions": {}, "created_at": now
    }
    await db.chat_messages.insert_one(message_doc)
    
    # Broadcast to channel
    await manager.broadcast(msg.channel, {"type": "message", "message": message_doc})
    
    # Check for AI mention
    content_lower = msg.content.lower()
    if content_lower.startswith("@ai ") or content_lower.startswith("/ai "):
        prompt = msg.content[4:].strip()
        if prompt:
            ai_response = await generate_ai_response(prompt)
            ai_message = {
                "id": str(uuid.uuid4()), "channel": msg.channel, "user_id": "ai-bot",
                "user_name": "AI Assistant", "user_avatar": None,
                "content": ai_response, "is_ai": True, "reply_to": message_id,
                "reactions": {}, "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.chat_messages.insert_one(ai_message)
            await manager.broadcast(msg.channel, {"type": "message", "message": ai_message})
    
    return message_doc

@api_router.post("/chat/messages/{message_id}/react")
async def react_to_message(message_id: str, emoji: str, current_user: dict = Depends(get_current_user)):
    message = await db.chat_messages.find_one({"id": message_id})
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    reactions = message.get("reactions", {})
    if emoji not in reactions:
        reactions[emoji] = []
    
    user_id = current_user["id"]
    if user_id in reactions[emoji]:
        reactions[emoji].remove(user_id)
        if not reactions[emoji]:
            del reactions[emoji]
    else:
        reactions[emoji].append(user_id)
    
    await db.chat_messages.update_one({"id": message_id}, {"$set": {"reactions": reactions}})
    await manager.broadcast(message["channel"], {"type": "reaction", "message_id": message_id, "reactions": reactions})
    return {"reactions": reactions}

@api_router.get("/chat/online/{channel}")
async def get_online_users(channel: str, current_user: dict = Depends(get_current_user)):
    return manager.get_online_users(channel)

# ======================== DM ROUTES ========================

@api_router.get("/chat/dms")
async def get_dm_conversations(current_user: dict = Depends(get_current_user)):
    """Get list of DM conversations"""
    pipeline = [
        {"$match": {"$or": [{"sender_id": current_user["id"]}, {"recipient_id": current_user["id"]}]}},
        {"$group": {"_id": {"$cond": [{"$eq": ["$sender_id", current_user["id"]]}, "$recipient_id", "$sender_id"]}, "last_message": {"$last": "$content"}, "updated_at": {"$max": "$created_at"}}},
        {"$sort": {"updated_at": -1}}
    ]
    convos = await db.direct_messages.aggregate(pipeline).to_list(50)
    
    result = []
    for c in convos:
        other_user = await db.users.find_one({"id": c["_id"]}, {"_id": 0, "password": 0})
        if other_user:
            result.append({"user": {"id": other_user["id"], "name": other_user["name"], "avatar": other_user.get("avatar")}, "last_message": c["last_message"], "updated_at": c["updated_at"]})
    return result

@api_router.get("/chat/dms/{user_id}")
async def get_dm_messages(user_id: str, current_user: dict = Depends(get_current_user)):
    messages = await db.direct_messages.find({
        "$or": [{"sender_id": current_user["id"], "recipient_id": user_id}, {"sender_id": user_id, "recipient_id": current_user["id"]}]
    }, {"_id": 0}).sort("created_at", 1).limit(100).to_list(100)
    return messages

@api_router.post("/chat/dms")
async def send_dm(dm: DMCreate, current_user: dict = Depends(get_current_user)):
    recipient = await db.users.find_one({"id": dm.recipient_id})
    if not recipient:
        raise HTTPException(status_code=404, detail="User not found")
    
    message_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    dm_doc = {
        "id": message_id, "sender_id": current_user["id"], "sender_name": current_user["name"],
        "recipient_id": dm.recipient_id, "content": dm.content, "created_at": now
    }
    await db.direct_messages.insert_one(dm_doc)
    
    # Broadcast to both users' DM channels
    dm_channel = f"dm-{'-'.join(sorted([current_user['id'], dm.recipient_id]))}"
    await manager.broadcast(dm_channel, {"type": "dm", "message": dm_doc})
    
    return dm_doc

@api_router.get("/chat/users")
async def get_all_chat_users(current_user: dict = Depends(get_current_user)):
    """Get all users for DM list"""
    users = await db.users.find({"id": {"$ne": current_user["id"]}}, {"_id": 0, "password": 0, "email": 0}).to_list(100)
    return users

# ======================== WEBSOCKET ========================

@app.websocket("/ws/chat/{channel}")
async def websocket_chat(websocket: WebSocket, channel: str, token: str):
    user = await get_user_from_token(token)
    if not user:
        await websocket.close(code=4001)
        return
    
    await manager.connect(websocket, channel, user)
    try:
        while True:
            data = await websocket.receive_json()
            
            if data.get("type") == "typing":
                is_typing = data.get("typing", False)
                if is_typing:
                    manager.typing_users[channel].add(user["id"])
                else:
                    manager.typing_users[channel].discard(user["id"])
                await manager.broadcast_typing(channel)
            
            elif data.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
    
    except WebSocketDisconnect:
        manager.disconnect(channel, user["id"])
        await manager.broadcast_user_list(channel)

# ======================== REVIEWS ========================

@api_router.get("/reviews", response_model=List[ReviewResponse])
async def get_reviews():
    reviews = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [ReviewResponse(**r) for r in reviews]

@api_router.post("/reviews", response_model=ReviewResponse)
async def create_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.reviews.find_one({"user_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="You already submitted a review")
    review_doc = {"id": str(uuid.uuid4()), "user_id": current_user["id"], "user_name": current_user["name"], "user_avatar": current_user.get("avatar"), "rating": review_data.rating, "title": review_data.title, "content": review_data.content, "created_at": datetime.now(timezone.utc).isoformat()}
    await db.reviews.insert_one(review_doc)
    return ReviewResponse(**review_doc)

@api_router.get("/reviews/me")
async def get_my_review(current_user: dict = Depends(get_current_user)):
    return await db.reviews.find_one({"user_id": current_user["id"]}, {"_id": 0})

@api_router.put("/reviews", response_model=ReviewResponse)
async def update_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    await db.reviews.update_one({"user_id": current_user["id"]}, {"$set": {"rating": review_data.rating, "title": review_data.title, "content": review_data.content}})
    updated = await db.reviews.find_one({"user_id": current_user["id"]}, {"_id": 0})
    return ReviewResponse(**updated)

@api_router.delete("/reviews")
async def delete_review(current_user: dict = Depends(get_current_user)):
    await db.reviews.delete_one({"user_id": current_user["id"]})
    return {"success": True}

@api_router.get("/reviews/stats")
async def get_review_stats():
    total = await db.reviews.count_documents({})
    if total == 0:
        return {"total": 0, "average": 0, "distribution": {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}}
    dist = await db.reviews.aggregate([{"$group": {"_id": "$rating", "count": {"$sum": 1}}}]).to_list(5)
    distribution = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    for d in dist:
        distribution[d["_id"]] = d["count"]
    avg = await db.reviews.aggregate([{"$group": {"_id": None, "avg": {"$avg": "$rating"}}}]).to_list(1)
    return {"total": total, "average": round(avg[0]["avg"], 1) if avg else 0, "distribution": distribution}

# ======================== PROJECTS ========================

@api_router.get("/projects", response_model=List[ProjectResponse])
async def get_projects():
    projects = await db.projects.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [ProjectResponse(**p) for p in projects]

@api_router.get("/projects/me", response_model=List[ProjectResponse])
async def get_my_projects(current_user: dict = Depends(get_current_user)):
    projects = await db.projects.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(50)
    return [ProjectResponse(**p) for p in projects]

@api_router.post("/projects", response_model=ProjectResponse)
async def create_project(project_data: ProjectCreate, current_user: dict = Depends(get_current_user)):
    project_doc = {"id": str(uuid.uuid4()), "user_id": current_user["id"], "user_name": current_user["name"], **project_data.model_dump(), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.projects.insert_one(project_doc)
    return ProjectResponse(**project_doc)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    query = {"id": project_id}
    if current_user.get("role") != "admin":
        query["user_id"] = current_user["id"]
    await db.projects.delete_one(query)
    return {"success": True}

# ======================== CONTACT ========================

@api_router.post("/contact")
async def send_contact(msg: ContactMessage):
    await db.contact_messages.insert_one({"id": str(uuid.uuid4()), **msg.model_dump(), "created_at": datetime.now(timezone.utc).isoformat(), "read": False})
    return {"success": True}

@api_router.get("/admin/messages")
async def get_messages(admin: dict = Depends(require_admin)):
    return await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

@api_router.put("/admin/messages/{message_id}/read")
async def mark_read(message_id: str, admin: dict = Depends(require_admin)):
    await db.contact_messages.update_one({"id": message_id}, {"$set": {"read": True}})
    return {"success": True}

# ======================== AI ========================

@api_router.post("/ai/chat", response_model=AIResponse)
async def ai_chat(request: AIRequest, current_user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI not configured")
    now = datetime.now(timezone.utc).isoformat()
    session_id = request.session_id or f"{current_user['id']}-{uuid.uuid4().hex[:8]}"
    system_msg = "You are an expert programmer." if request.type == "code" else "You are a helpful AI assistant."
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=session_id, system_message=system_msg).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=request.prompt))
    return AIResponse(id=str(uuid.uuid4()), type=request.type, content=response_text, created_at=now)

@api_router.post("/ai/image", response_model=AIResponse)
async def ai_image(request: AIRequest, current_user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI not configured")
    image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
    images = await image_gen.generate_images(prompt=request.prompt, model="gpt-image-1", number_of_images=1)
    if images:
        return AIResponse(id=str(uuid.uuid4()), type="image", content=f"Generated: {request.prompt}", media_url=f"data:image/png;base64,{base64.b64encode(images[0]).decode()}", created_at=datetime.now(timezone.utc).isoformat())
    raise HTTPException(status_code=500, detail="Image generation failed")

# ======================== ADMIN ========================

@api_router.get("/admin/stats")
async def get_admin_stats(admin: dict = Depends(require_admin)):
    return {"users": await db.users.count_documents({}), "reviews": await db.reviews.count_documents({}), "projects": await db.projects.count_documents({}), "messages": await db.contact_messages.count_documents({}), "unread_messages": await db.contact_messages.count_documents({"read": False})}

@api_router.get("/admin/users")
async def get_users(admin: dict = Depends(require_admin)):
    return await db.users.find({}, {"_id": 0, "password": 0}).to_list(100)

@api_router.delete("/admin/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(require_admin)):
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    await db.users.delete_one({"id": user_id})
    return {"success": True}

# ======================== HEALTH ========================

@api_router.get("/")
async def root():
    return {"status": "healthy"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown():
    client.close()
