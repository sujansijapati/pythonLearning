from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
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
import httpx
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
ADMIN_EMAIL = "codecraftsujan@gmail.com"
ADMIN_PASSWORD = "alima@$2526"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ======================== MODELS ========================

class UserSignup(BaseModel):
    name: str = Field(..., min_length=2, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)

class PasswordReset(BaseModel):
    email: EmailStr

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    avatar: Optional[str] = None

class NotificationSettings(BaseModel):
    friendRequests: bool = True
    messages: bool = True
    postLikes: bool = True
    postComments: bool = True
    mentions: bool = True

class MessageCreate(BaseModel):
    recipient_id: str
    content: str = Field(..., min_length=1, max_length=2000)

class ContactMessage(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str

class AIRequest(BaseModel):
    prompt: str
    type: str = "text"
    chat_id: Optional[str] = None

class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=2000)
    image_url: Optional[str] = None
    demo_url: Optional[str] = None
    github_url: Optional[str] = None
    tags: List[str] = []

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)

# ======================== HELPERS ========================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def generate_reset_code() -> str:
    return secrets.token_urlsafe(6)[:6].upper()

async def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = request.cookies.get("session_token")
    if not token and credentials:
        token = credentials.credentials
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        if user.get("blocked"):
            raise HTTPException(status_code=403, detail="Account blocked")
        # Update online status
        await db.users.update_one({"id": user_id}, {"$set": {"last_seen": datetime.now(timezone.utc).isoformat(), "is_online": True}})
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)) -> Optional[dict]:
    try:
        return await get_current_user(request, credentials)
    except:
        return None

async def require_admin(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    user = await get_current_user(request, credentials)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="session_token", value=token, httponly=True, secure=True,
        samesite="none", max_age=JWT_EXPIRATION_DAYS * 24 * 60 * 60, path="/"
    )

async def create_notification(user_id: str, notif_type: str, message: str, action_url: str = None, from_user_id: str = None):
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()), "user_id": user_id, "type": notif_type,
        "message": message, "action_url": action_url, "from_user_id": from_user_id,
        "read": False, "created_at": datetime.now(timezone.utc).isoformat()
    })

# ======================== STARTUP ========================

@app.on_event("startup")
async def startup():
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if not admin:
        await db.users.insert_one({
            "id": str(uuid.uuid4()), "name": "Sujan Sijapati", "email": ADMIN_EMAIL,
            "password": hash_password(ADMIN_PASSWORD), 
            "avatar": "https://customer-assets.emergentagent.com/job_communityweb-2/artifacts/msqb1zfn_IMG_1476.jpeg", 
            "bio": "Founder & Creator of Nexus | Web Developer & Cyber Security Enthusiast",
            "role": "admin", "email_verified": True, "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info("Admin account created")
    
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.friendships.create_index([("user_id", 1), ("friend_id", 1)])
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    await db.ai_chats.create_index([("user_id", 1), ("created_at", -1)])
    await db.projects.create_index([("user_id", 1), ("created_at", -1)])
    logger.info("Database indexes created")

# ======================== AUTH ROUTES ========================

@api_router.post("/auth/signup")
async def signup(user_data: UserSignup, response: Response):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    await db.users.insert_one({
        "id": user_id, "name": user_data.name, "email": user_data.email,
        "password": hash_password(user_data.password), "avatar": None, "bio": None,
        "role": "user", "email_verified": False, "is_online": True, "last_seen": now,
        "created_at": now
    })
    
    token = create_token(user_id)
    set_auth_cookie(response, token)
    
    return {"token": token, "user": {"id": user_id, "name": user_data.name, "email": user_data.email, 
            "role": "user", "email_verified": False, "created_at": now}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin, response: Response):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.get("blocked"):
        raise HTTPException(status_code=403, detail="Account blocked. Contact support.")
    if not user.get("password"):
        raise HTTPException(status_code=401, detail="Please login with Google")
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    set_auth_cookie(response, token)
    
    # Update online status
    await db.users.update_one({"id": user["id"]}, {"$set": {"is_online": True, "last_seen": datetime.now(timezone.utc).isoformat()}})
    
    return {"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"],
            "avatar": user.get("avatar"), "bio": user.get("bio"), "role": user.get("role", "user"),
            "email_verified": user.get("email_verified", False), "created_at": user["created_at"]}}

@api_router.post("/auth/google")
async def google_auth(session_id: str, response: Response):
    logger.info(f"Google auth attempt")
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
        
        if res.status_code != 200:
            logger.error(f"Failed to get session data: {res.status_code}")
            raise HTTPException(status_code=401, detail="Invalid or expired session. Please try again.")
        
        data = res.json()
        email = data.get("email")
        name = data.get("name")
        picture = data.get("picture")
        
        if not email:
            raise HTTPException(status_code=401, detail="Could not get email from Google")
        
        user = await db.users.find_one({"email": email})
        now = datetime.now(timezone.utc).isoformat()
        
        if user:
            if user.get("blocked"):
                raise HTTPException(status_code=403, detail="Account blocked")
            user_id = user["id"]
            await db.users.update_one({"id": user_id}, {"$set": {"avatar": picture, "name": name, "is_online": True, "last_seen": now}})
        else:
            user_id = str(uuid.uuid4())
            await db.users.insert_one({
                "id": user_id, "name": name or email.split("@")[0], "email": email, "password": None,
                "avatar": picture, "bio": None, "role": "user", "email_verified": True,
                "auth_provider": "google", "is_online": True, "last_seen": now, "created_at": now
            })
        
        token = create_token(user_id)
        set_auth_cookie(response, token)
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        logger.info(f"Google auth successful for {email}")
        return {"token": token, "user": user}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Google auth error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Google login failed: {str(e)}")

@api_router.post("/auth/forgot-password")
async def forgot_password(data: PasswordReset):
    user = await db.users.find_one({"email": data.email})
    if not user:
        return {"success": True, "message": "If email exists, reset code will be sent"}
    
    if user.get("auth_provider") == "google":
        raise HTTPException(status_code=400, detail="Account uses Google login")
    
    reset_code = generate_reset_code()
    await db.users.update_one(
        {"email": data.email},
        {"$set": {"reset_code": reset_code, "reset_expires": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()}}
    )
    logger.info(f"Password reset code for {data.email}: {reset_code}")
    return {"success": True, "message": "Reset code sent to email", "reset_code": reset_code}

@api_router.post("/auth/reset-password")
async def reset_password(email: str, code: str, new_password: str):
    user = await db.users.find_one({"email": email, "reset_code": code})
    if not user:
        raise HTTPException(status_code=400, detail="Invalid reset code")
    
    if datetime.fromisoformat(user.get("reset_expires", "2000-01-01")) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset code expired")
    
    await db.users.update_one(
        {"email": email},
        {"$set": {"password": hash_password(new_password)}, "$unset": {"reset_code": "", "reset_expires": ""}}
    )
    return {"success": True, "message": "Password reset successfully"}

@api_router.get("/auth/me")
async def get_me(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    user = await get_current_user(request, credentials)
    return user

@api_router.post("/auth/logout")
async def logout(response: Response, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        user = await get_current_user(request, credentials)
        await db.users.update_one({"id": user["id"]}, {"$set": {"is_online": False}})
    except:
        pass
    response.delete_cookie("session_token", path="/")
    return {"success": True}

# ======================== USER ROUTES ========================

@api_router.get("/users/search")
async def search_users(q: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    users = await db.users.find(
        {"$and": [
            {"$or": [{"name": {"$regex": q, "$options": "i"}}, {"email": {"$regex": q, "$options": "i"}}]},
            {"id": {"$ne": current_user["id"]}},
            {"blocked": {"$ne": True}}
        ]},
        {"_id": 0, "password": 0, "reset_code": 0}
    ).limit(20).to_list(20)
    return users

@api_router.get("/users/{user_id}")
async def get_user_profile(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_optional_user(request, credentials)
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0, "reset_code": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    friendship_status = "none"
    if current_user:
        friendship = await db.friendships.find_one({
            "$or": [
                {"user_id": current_user["id"], "friend_id": user_id},
                {"user_id": user_id, "friend_id": current_user["id"]}
            ]
        })
        if friendship:
            if friendship["status"] == "accepted":
                friendship_status = "friends"
            elif friendship["user_id"] == current_user["id"]:
                friendship_status = "pending_sent"
            else:
                friendship_status = "pending_received"
    
    project_count = await db.projects.count_documents({"user_id": user_id})
    friend_count = await db.friendships.count_documents({"$or": [{"user_id": user_id}, {"friend_id": user_id}], "status": "accepted"})
    
    return {**user, "friendship_status": friendship_status, "project_count": project_count, "friend_count": friend_count}

@api_router.put("/users/profile")
async def update_profile(data: ProfileUpdate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    if update:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update})
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    return user

@api_router.post("/users/avatar")
async def upload_avatar(file: UploadFile = File(...), request: Request = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")
    
    if not file.content_type.startswith("image"):
        raise HTTPException(status_code=400, detail="Only images allowed")
    
    mime = file.content_type or "image/png"
    data_url = f"data:{mime};base64,{base64.b64encode(content).decode()}"
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"avatar": data_url}})
    
    return {"url": data_url}

@api_router.put("/users/password")
async def change_password(data: PasswordChange, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    user = await db.users.find_one({"id": current_user["id"]})
    
    if not user.get("password"):
        raise HTTPException(status_code=400, detail="Account uses Google login")
    
    if not verify_password(data.current_password, user["password"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"password": hash_password(data.new_password)}})
    return {"success": True, "message": "Password changed successfully"}

@api_router.delete("/users/account")
async def delete_account(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    user_id = current_user["id"]
    
    # Delete all user data
    await db.users.delete_one({"id": user_id})
    await db.friendships.delete_many({"$or": [{"user_id": user_id}, {"friend_id": user_id}]})
    await db.messages.delete_many({"$or": [{"sender_id": user_id}, {"recipient_id": user_id}]})
    await db.notifications.delete_many({"user_id": user_id})
    await db.projects.delete_many({"user_id": user_id})
    await db.ai_chats.delete_many({"user_id": user_id})
    
    return {"success": True, "message": "Account deleted"}

@api_router.put("/users/notifications")
async def update_notification_settings(settings: NotificationSettings, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"notification_settings": settings.model_dump()}})
    return {"success": True}

# ======================== NOTIFICATION ROUTES ========================

@api_router.get("/notifications")
async def get_notifications(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    return notifications

@api_router.put("/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.notifications.update_one({"id": notif_id, "user_id": current_user["id"]}, {"$set": {"read": True}})
    return {"success": True}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.notifications.update_many({"user_id": current_user["id"]}, {"$set": {"read": True}})
    return {"success": True}

@api_router.delete("/notifications/{notif_id}")
async def delete_notification(notif_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.notifications.delete_one({"id": notif_id, "user_id": current_user["id"]})
    return {"success": True}

# ======================== FRIEND ROUTES ========================

@api_router.post("/friends/request/{user_id}")
async def send_friend_request(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Cannot add yourself")
    
    existing = await db.friendships.find_one({
        "$or": [
            {"user_id": current_user["id"], "friend_id": user_id},
            {"user_id": user_id, "friend_id": current_user["id"]}
        ]
    })
    if existing:
        raise HTTPException(status_code=400, detail="Friend request already exists")
    
    await db.friendships.insert_one({
        "id": str(uuid.uuid4()), "user_id": current_user["id"], "friend_id": user_id,
        "status": "pending", "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await create_notification(user_id, "friend_request", f"{current_user['name']} sent you a friend request", f"/profile/{current_user['id']}", current_user["id"])
    return {"success": True, "message": "Friend request sent"}

@api_router.post("/friends/accept/{user_id}")
async def accept_friend_request(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    result = await db.friendships.update_one(
        {"user_id": user_id, "friend_id": current_user["id"], "status": "pending"},
        {"$set": {"status": "accepted", "accepted_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Friend request not found")
    
    await create_notification(user_id, "friend_accepted", f"{current_user['name']} accepted your friend request", f"/profile/{current_user['id']}", current_user["id"])
    return {"success": True, "message": "Friend request accepted"}

@api_router.post("/friends/reject/{user_id}")
async def reject_friend_request(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.friendships.delete_one({"user_id": user_id, "friend_id": current_user["id"], "status": "pending"})
    return {"success": True}

@api_router.delete("/friends/{user_id}")
async def remove_friend(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.friendships.delete_one({
        "$or": [
            {"user_id": current_user["id"], "friend_id": user_id},
            {"user_id": user_id, "friend_id": current_user["id"]}
        ]
    })
    return {"success": True}

@api_router.get("/friends")
async def get_friends(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    friendships = await db.friendships.find({
        "$or": [{"user_id": current_user["id"]}, {"friend_id": current_user["id"]}],
        "status": "accepted"
    }, {"_id": 0}).to_list(100)
    
    friend_ids = [f["friend_id"] if f["user_id"] == current_user["id"] else f["user_id"] for f in friendships]
    friends = await db.users.find({"id": {"$in": friend_ids}}, {"_id": 0, "password": 0}).to_list(100)
    return friends

@api_router.get("/friends/requests")
async def get_friend_requests(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    requests_doc = await db.friendships.find({"friend_id": current_user["id"], "status": "pending"}, {"_id": 0}).to_list(50)
    
    user_ids = [r["user_id"] for r in requests_doc]
    users = await db.users.find({"id": {"$in": user_ids}}, {"_id": 0, "password": 0}).to_list(50)
    return users

@api_router.get("/friends/online")
async def get_online_friends(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    friendships = await db.friendships.find({
        "$or": [{"user_id": current_user["id"]}, {"friend_id": current_user["id"]}],
        "status": "accepted"
    }).to_list(100)
    
    friend_ids = [f["friend_id"] if f["user_id"] == current_user["id"] else f["user_id"] for f in friendships]
    
    # Get friends who were online in last 5 minutes
    five_mins_ago = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    online_friends = await db.users.find({
        "id": {"$in": friend_ids},
        "$or": [{"is_online": True}, {"last_seen": {"$gt": five_mins_ago}}]
    }, {"_id": 0, "password": 0}).to_list(100)
    
    return online_friends

# ======================== MESSAGE ROUTES ========================

@api_router.get("/messages/conversations")
async def get_conversations(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    
    pipeline = [
        {"$match": {"$or": [{"sender_id": current_user["id"]}, {"recipient_id": current_user["id"]}]}},
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": {"$cond": [{"$eq": ["$sender_id", current_user["id"]]}, "$recipient_id", "$sender_id"]},
            "last_message": {"$first": "$content"},
            "last_time": {"$first": "$created_at"},
            "unread": {"$sum": {"$cond": [{"$and": [{"$eq": ["$recipient_id", current_user["id"]]}, {"$eq": ["$read", False]}]}, 1, 0]}}
        }}
    ]
    convos = await db.messages.aggregate(pipeline).to_list(50)
    
    result = []
    for c in convos:
        user = await db.users.find_one({"id": c["_id"]}, {"_id": 0, "password": 0})
        if user:
            result.append({"user": {"id": user["id"], "name": user["name"], "avatar": user.get("avatar"), "is_online": user.get("is_online", False)},
                          "last_message": c["last_message"], "last_time": c["last_time"], "unread": c["unread"]})
    return sorted(result, key=lambda x: x["last_time"], reverse=True)

@api_router.get("/messages/{user_id}")
async def get_messages(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    messages = await db.messages.find({
        "$or": [
            {"sender_id": current_user["id"], "recipient_id": user_id},
            {"sender_id": user_id, "recipient_id": current_user["id"]}
        ]
    }, {"_id": 0}).sort("created_at", 1).limit(100).to_list(100)
    
    await db.messages.update_many(
        {"sender_id": user_id, "recipient_id": current_user["id"], "read": False},
        {"$set": {"read": True}}
    )
    return messages

@api_router.post("/messages")
async def send_message(msg: MessageCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    message_doc = {
        "id": str(uuid.uuid4()), "sender_id": current_user["id"], "sender_name": current_user["name"],
        "recipient_id": msg.recipient_id, "content": msg.content, "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(message_doc)
    
    await create_notification(msg.recipient_id, "message", f"New message from {current_user['name']}", f"/messages/{current_user['id']}", current_user["id"])
    return {k: v for k, v in message_doc.items() if k != "_id"}

# ======================== PROJECT ROUTES ========================

@api_router.post("/projects")
async def create_project(project_data: ProjectCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    project_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    project_doc = {
        "id": project_id, "user_id": current_user["id"], "user_name": current_user["name"],
        "user_avatar": current_user.get("avatar"), **project_data.model_dump(),
        "likes": [], "comment_count": 0, "created_at": now
    }
    await db.projects.insert_one(project_doc)
    return {k: v for k, v in project_doc.items() if k != "_id"}

@api_router.get("/projects")
async def get_projects(user_id: Optional[str] = None):
    query = {"user_id": user_id} if user_id else {}
    projects = await db.projects.find(query, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return projects

@api_router.get("/projects/{project_id}")
async def get_project(project_id: str):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@api_router.post("/projects/{project_id}/like")
async def like_project(project_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    likes = project.get("likes", [])
    if current_user["id"] in likes:
        likes.remove(current_user["id"])
    else:
        likes.append(current_user["id"])
        if project["user_id"] != current_user["id"]:
            await create_notification(project["user_id"], "like", f"{current_user['name']} liked your project", f"/projects", current_user["id"])
    
    await db.projects.update_one({"id": project_id}, {"$set": {"likes": likes}})
    return {"likes": likes}

@api_router.post("/projects/{project_id}/comments")
async def comment_project(project_id: str, comment_data: CommentCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    comment_doc = {
        "id": str(uuid.uuid4()), "project_id": project_id, "user_id": current_user["id"],
        "user_name": current_user["name"], "user_avatar": current_user.get("avatar"),
        "content": comment_data.content, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.project_comments.insert_one(comment_doc)
    await db.projects.update_one({"id": project_id}, {"$inc": {"comment_count": 1}})
    
    if project["user_id"] != current_user["id"]:
        await create_notification(project["user_id"], "comment", f"{current_user['name']} commented on your project", f"/projects", current_user["id"])
    
    return {k: v for k, v in comment_doc.items() if k != "_id"}

@api_router.get("/projects/{project_id}/comments")
async def get_project_comments(project_id: str):
    comments = await db.project_comments.find({"project_id": project_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    return comments

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if project["user_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.projects.delete_one({"id": project_id})
    await db.project_comments.delete_many({"project_id": project_id})
    return {"success": True}

# ======================== AI ROUTES ========================

@api_router.post("/ai/generate")
async def ai_generate(req: AIRequest, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    
    # Save to chat history
    chat_id = req.chat_id or str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Save user message
    await db.ai_chats.insert_one({
        "id": str(uuid.uuid4()), "chat_id": chat_id, "user_id": current_user["id"],
        "role": "user", "content": req.prompt, "type": req.type, "created_at": now
    })
    
    try:
        if req.type == "image":
            from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
            image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
            images = await image_gen.generate_images(prompt=req.prompt, model="gpt-image-1", number_of_images=1)
            if images:
                media_url = f"data:image/png;base64,{base64.b64encode(images[0]).decode()}"
                # Save AI response
                await db.ai_chats.insert_one({
                    "id": str(uuid.uuid4()), "chat_id": chat_id, "user_id": current_user["id"],
                    "role": "assistant", "content": req.prompt, "type": "image", "media_url": media_url, "created_at": datetime.now(timezone.utc).isoformat()
                })
                return {"type": "image", "content": req.prompt, "media_url": media_url, "chat_id": chat_id}
            raise HTTPException(status_code=500, detail="Image generation failed")
        
        elif req.type == "video":
            from emergentintegrations.llm.openai.video_generation import OpenAIVideoGeneration
            video_gen = OpenAIVideoGeneration(api_key=EMERGENT_LLM_KEY)
            video_bytes = video_gen.text_to_video(prompt=req.prompt, model="sora-2", size="1280x720", duration=4, max_wait_time=600)
            if video_bytes:
                media_url = f"data:video/mp4;base64,{base64.b64encode(video_bytes).decode()}"
                await db.ai_chats.insert_one({
                    "id": str(uuid.uuid4()), "chat_id": chat_id, "user_id": current_user["id"],
                    "role": "assistant", "content": req.prompt, "type": "video", "media_url": media_url, "created_at": datetime.now(timezone.utc).isoformat()
                })
                return {"type": "video", "content": req.prompt, "media_url": media_url, "chat_id": chat_id}
            raise HTTPException(status_code=500, detail="Video generation failed")
        
        else:
            from emergentintegrations.llm.chat import LlmChat, UserMessage
            system = "You are an expert programmer. Provide clean, well-documented code." if req.type == "code" else "You are a helpful AI assistant."
            chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=chat_id, system_message=system).with_model("openai", "gpt-5.2")
            response = await chat.send_message(UserMessage(text=req.prompt))
            
            await db.ai_chats.insert_one({
                "id": str(uuid.uuid4()), "chat_id": chat_id, "user_id": current_user["id"],
                "role": "assistant", "content": response, "type": req.type, "created_at": datetime.now(timezone.utc).isoformat()
            })
            return {"type": req.type, "content": response, "chat_id": chat_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/ai/chats")
async def get_ai_chats(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    
    # Get unique chat_ids with latest message
    pipeline = [
        {"$match": {"user_id": current_user["id"]}},
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": "$chat_id",
            "last_message": {"$first": "$content"},
            "type": {"$first": "$type"},
            "created_at": {"$first": "$created_at"}
        }},
        {"$sort": {"created_at": -1}},
        {"$limit": 20}
    ]
    chats = await db.ai_chats.aggregate(pipeline).to_list(20)
    return [{"chat_id": c["_id"], "last_message": c["last_message"][:50], "type": c["type"], "created_at": c["created_at"]} for c in chats]

@api_router.get("/ai/chats/{chat_id}")
async def get_ai_chat_history(chat_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    messages = await db.ai_chats.find(
        {"chat_id": chat_id, "user_id": current_user["id"]}, {"_id": 0}
    ).sort("created_at", 1).to_list(100)
    return messages

@api_router.post("/ai/jarvis")
async def jarvis_chat(req: AIRequest, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    system = """You are Jarvis, a helpful AI assistant for Nexus - a social platform. You help users with:
    - Navigating the platform (Friends, Messages, AI Studio, Projects)
    - Answering questions about features
    - Helping with project ideas
    - General assistance
    Keep responses concise and friendly. If asked about founder, mention Sujan Sijapati."""
    
    chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"jarvis_{current_user['id']}", system_message=system).with_model("openai", "gpt-5.2")
    response = await chat.send_message(UserMessage(text=req.prompt))
    return {"content": response}

# ======================== CONTACT ========================

@api_router.post("/contact")
async def send_contact(msg: ContactMessage):
    await db.contact_messages.insert_one({
        "id": str(uuid.uuid4()), **msg.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(), "read": False
    })
    return {"success": True}

# ======================== ADMIN ========================

@api_router.get("/admin/stats")
async def admin_stats(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    await require_admin(request, credentials)
    
    five_mins_ago = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    online_count = await db.users.count_documents({"$or": [{"is_online": True}, {"last_seen": {"$gt": five_mins_ago}}]})
    
    return {
        "users": await db.users.count_documents({}),
        "online_users": online_count,
        "projects": await db.projects.count_documents({}),
        "messages": await db.contact_messages.count_documents({}),
        "unread": await db.contact_messages.count_documents({"read": False}),
        "blocked_users": await db.users.count_documents({"blocked": True}),
    }

@api_router.get("/admin/users")
async def admin_get_users(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    await require_admin(request, credentials)
    users = await db.users.find({}, {"_id": 0, "password": 0}).sort("created_at", -1).to_list(100)
    return users

@api_router.post("/admin/users/{user_id}/block")
async def admin_block_user(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    admin = await require_admin(request, credentials)
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot block yourself")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    blocked = not user.get("blocked", False)
    await db.users.update_one({"id": user_id}, {"$set": {"blocked": blocked}})
    return {"success": True, "blocked": blocked}

@api_router.delete("/admin/users/{user_id}")
async def admin_delete_user(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    admin = await require_admin(request, credentials)
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    # Delete all user data
    await db.users.delete_one({"id": user_id})
    await db.friendships.delete_many({"$or": [{"user_id": user_id}, {"friend_id": user_id}]})
    await db.messages.delete_many({"$or": [{"sender_id": user_id}, {"recipient_id": user_id}]})
    await db.notifications.delete_many({"user_id": user_id})
    await db.projects.delete_many({"user_id": user_id})
    
    return {"success": True}

@api_router.get("/admin/messages")
async def admin_messages(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    await require_admin(request, credentials)
    return await db.contact_messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

# ======================== HEALTH ========================

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown():
    client.close()
