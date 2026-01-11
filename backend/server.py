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

class PostCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    media_type: Optional[str] = None

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)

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

class StoryCreate(BaseModel):
    media_url: str
    media_type: str = "image"
    caption: Optional[str] = None

class ReelCreate(BaseModel):
    video_url: str
    caption: Optional[str] = None
    music: Optional[str] = None

# ======================== HELPERS ========================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def generate_verification_code() -> str:
    return secrets.token_urlsafe(32)

def generate_reset_code() -> str:
    return secrets.token_urlsafe(6)[:6].upper()

async def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = None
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
        raise HTTPException(status_code=403, detail="Admin required")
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
            "password": hash_password(ADMIN_PASSWORD), "avatar": "https://customer-assets.emergentagent.com/job_communityweb-2/artifacts/msqb1zfn_IMG_1476.jpeg", 
            "bio": "Founder & Creator of Connect | Web Developer & Cyber Security Enthusiast",
            "role": "admin", "email_verified": True, "created_at": datetime.now(timezone.utc).isoformat()
        })
    else:
        # Update admin avatar if not set
        if not admin.get("avatar"):
            await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"avatar": "https://customer-assets.emergentagent.com/job_communityweb-2/artifacts/msqb1zfn_IMG_1476.jpeg"}})
    
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.posts.create_index([("created_at", -1)])
    await db.friendships.create_index([("user_id", 1), ("friend_id", 1)])
    await db.stories.create_index([("expires_at", 1)])
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])

# ======================== AUTH ROUTES ========================

@api_router.post("/auth/signup")
async def signup(user_data: UserSignup, response: Response):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    verification_code = generate_verification_code()
    now = datetime.now(timezone.utc).isoformat()
    
    await db.users.insert_one({
        "id": user_id, "name": user_data.name, "email": user_data.email,
        "password": hash_password(user_data.password), "avatar": None, "bio": None,
        "role": "user", "email_verified": False, "verification_code": verification_code,
        "created_at": now
    })
    
    logger.info(f"Verification code for {user_data.email}: {verification_code}")
    
    token = create_token(user_id)
    set_auth_cookie(response, token)
    
    return {"token": token, "user": {"id": user_id, "name": user_data.name, "email": user_data.email, 
            "role": "user", "email_verified": False, "created_at": now}}

@api_router.post("/auth/verify-email")
async def verify_email(code: str, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]})
    if user.get("verification_code") == code:
        await db.users.update_one({"id": current_user["id"]}, 
            {"$set": {"email_verified": True}, "$unset": {"verification_code": ""}})
        return {"success": True, "message": "Email verified"}
    raise HTTPException(status_code=400, detail="Invalid verification code")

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
    
    return {"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"],
            "avatar": user.get("avatar"), "bio": user.get("bio"), "role": user.get("role", "user"),
            "email_verified": user.get("email_verified", False), "created_at": user["created_at"]}}

@api_router.post("/auth/google")
async def google_auth(session_id: str, response: Response):
    logger.info(f"Google auth attempt with session_id: {session_id[:20]}...")
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
        
        logger.info(f"Session data response status: {res.status_code}")
        
        if res.status_code != 200:
            logger.error(f"Failed to get session data: {res.text}")
            raise HTTPException(status_code=401, detail="Invalid or expired session. Please try again.")
        
        data = res.json()
        logger.info(f"Session data received for: {data.get('email', 'unknown')}")
        email = data.get("email")
        name = data.get("name")
        picture = data.get("picture")
        
        if not email:
            raise HTTPException(status_code=401, detail="Could not get email from Google")
        
        user = await db.users.find_one({"email": email})
        if user:
            if user.get("blocked"):
                raise HTTPException(status_code=403, detail="Account blocked")
            user_id = user["id"]
            update_data = {"avatar": picture}
            if name:
                update_data["name"] = name
            await db.users.update_one({"id": user_id}, {"$set": update_data})
        else:
            user_id = str(uuid.uuid4())
            await db.users.insert_one({
                "id": user_id, "name": name or email.split("@")[0], "email": email, "password": None,
                "avatar": picture, "bio": None, "role": "user", "email_verified": True,
                "auth_provider": "google", "created_at": datetime.now(timezone.utc).isoformat()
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
async def logout(response: Response):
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
        {"_id": 0, "password": 0, "verification_code": 0, "reset_code": 0}
    ).limit(20).to_list(20)
    return users

@api_router.get("/users/{user_id}")
async def get_user_profile(user_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_optional_user(request, credentials)
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0, "verification_code": 0, "reset_code": 0})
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
    
    post_count = await db.posts.count_documents({"user_id": user_id})
    friend_count = await db.friendships.count_documents({"$or": [{"user_id": user_id}, {"friend_id": user_id}], "status": "accepted"})
    
    return {**user, "friendship_status": friendship_status, "post_count": post_count, "friend_count": friend_count}

@api_router.put("/users/profile")
async def update_profile(data: ProfileUpdate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    if update:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update})
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0, "password": 0})
    return user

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

# ======================== POST ROUTES ========================

@api_router.post("/posts")
async def create_post(post_data: PostCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    post_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    post_doc = {
        "id": post_id, "user_id": current_user["id"], "user_name": current_user["name"],
        "user_avatar": current_user.get("avatar"), "content": post_data.content,
        "image_url": post_data.image_url, "video_url": post_data.video_url,
        "media_type": post_data.media_type, "likes": [], "comment_count": 0, "created_at": now
    }
    await db.posts.insert_one(post_doc)
    return {k: v for k, v in post_doc.items() if k != "_id"}

@api_router.post("/posts/upload")
async def upload_media(file: UploadFile = File(...), request: Request = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 50MB)")
    
    media_type = "image" if file.content_type.startswith("image") else "video"
    mime = file.content_type or ("image/png" if media_type == "image" else "video/mp4")
    data_url = f"data:{mime};base64,{base64.b64encode(content).decode()}"
    
    return {"url": data_url, "media_type": media_type}

@api_router.get("/posts")
async def get_posts(feed: str = "all", request: Request = None, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_optional_user(request, credentials) if request else None
    
    query = {}
    if feed == "friends" and current_user:
        friendships = await db.friendships.find({
            "$or": [{"user_id": current_user["id"]}, {"friend_id": current_user["id"]}],
            "status": "accepted"
        }).to_list(100)
        friend_ids = [f["friend_id"] if f["user_id"] == current_user["id"] else f["user_id"] for f in friendships]
        friend_ids.append(current_user["id"])
        query = {"user_id": {"$in": friend_ids}}
    
    posts = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return posts

@api_router.get("/posts/user/{user_id}")
async def get_user_posts(user_id: str):
    posts = await db.posts.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return posts

@api_router.post("/posts/{post_id}/like")
async def like_post(post_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    post = await db.posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    likes = post.get("likes", [])
    was_liked = current_user["id"] in likes
    
    if was_liked:
        likes.remove(current_user["id"])
    else:
        likes.append(current_user["id"])
        if post["user_id"] != current_user["id"]:
            await create_notification(post["user_id"], "like", f"{current_user['name']} liked your post", f"/feed", current_user["id"])
    
    await db.posts.update_one({"id": post_id}, {"$set": {"likes": likes}})
    return {"likes": likes, "liked": current_user["id"] in likes}

@api_router.delete("/posts/{post_id}")
async def delete_post(post_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    query = {"id": post_id}
    if current_user["role"] != "admin":
        query["user_id"] = current_user["id"]
    await db.posts.delete_one(query)
    await db.comments.delete_many({"post_id": post_id})
    return {"success": True}

# ======================== COMMENT ROUTES ========================

@api_router.post("/posts/{post_id}/comments")
async def create_comment(post_id: str, comment_data: CommentCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    comment_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    post = await db.posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    comment_doc = {
        "id": comment_id, "post_id": post_id, "user_id": current_user["id"],
        "user_name": current_user["name"], "user_avatar": current_user.get("avatar"),
        "content": comment_data.content, "created_at": now
    }
    await db.comments.insert_one(comment_doc)
    await db.posts.update_one({"id": post_id}, {"$inc": {"comment_count": 1}})
    
    if post["user_id"] != current_user["id"]:
        await create_notification(post["user_id"], "comment", f"{current_user['name']} commented on your post", f"/feed", current_user["id"])
    
    return {k: v for k, v in comment_doc.items() if k != "_id"}

@api_router.get("/posts/{post_id}/comments")
async def get_comments(post_id: str):
    comments = await db.comments.find({"post_id": post_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    return comments

# ======================== STORY ROUTES ========================

@api_router.post("/stories")
async def create_story(story_data: StoryCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    story_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=24)
    
    story_doc = {
        "id": story_id, "user_id": current_user["id"], "user_name": current_user["name"],
        "user_avatar": current_user.get("avatar"), "media_url": story_data.media_url,
        "media_type": story_data.media_type, "caption": story_data.caption,
        "views": [], "created_at": now.isoformat(), "expires_at": expires.isoformat()
    }
    await db.stories.insert_one(story_doc)
    return {k: v for k, v in story_doc.items() if k != "_id"}

@api_router.get("/stories")
async def get_stories(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    now = datetime.now(timezone.utc).isoformat()
    
    friendships = await db.friendships.find({
        "$or": [{"user_id": current_user["id"]}, {"friend_id": current_user["id"]}],
        "status": "accepted"
    }).to_list(100)
    friend_ids = [f["friend_id"] if f["user_id"] == current_user["id"] else f["user_id"] for f in friendships]
    friend_ids.append(current_user["id"])
    
    stories = await db.stories.find(
        {"user_id": {"$in": friend_ids}, "expires_at": {"$gt": now}}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    grouped = {}
    for s in stories:
        uid = s["user_id"]
        if uid not in grouped:
            grouped[uid] = {"user_id": uid, "user_name": s["user_name"], "user_avatar": s.get("user_avatar"), "stories": []}
        grouped[uid]["stories"].append(s)
    
    return list(grouped.values())

@api_router.post("/stories/{story_id}/view")
async def view_story(story_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    await db.stories.update_one(
        {"id": story_id, "views": {"$ne": current_user["id"]}},
        {"$push": {"views": current_user["id"]}}
    )
    return {"success": True}

# ======================== REEL ROUTES ========================

@api_router.post("/reels")
async def create_reel(reel_data: ReelCreate, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    reel_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    reel_doc = {
        "id": reel_id, "user_id": current_user["id"], "user_name": current_user["name"],
        "user_avatar": current_user.get("avatar"), "video_url": reel_data.video_url,
        "caption": reel_data.caption, "music": reel_data.music,
        "likes": 0, "comments": 0, "views": 0, "created_at": now
    }
    await db.reels.insert_one(reel_doc)
    return {k: v for k, v in reel_doc.items() if k != "_id"}

@api_router.get("/reels")
async def get_reels(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    await get_current_user(request, credentials)
    reels = await db.reels.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return reels

@api_router.post("/reels/{reel_id}/like")
async def like_reel(reel_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    current_user = await get_current_user(request, credentials)
    reel = await db.reels.find_one({"id": reel_id})
    if not reel:
        raise HTTPException(status_code=404, detail="Reel not found")
    
    user_likes = await db.reel_likes.find_one({"reel_id": reel_id, "user_id": current_user["id"]})
    
    if user_likes:
        await db.reel_likes.delete_one({"reel_id": reel_id, "user_id": current_user["id"]})
        await db.reels.update_one({"id": reel_id}, {"$inc": {"likes": -1}})
        return {"liked": False, "likes": reel["likes"] - 1}
    else:
        await db.reel_likes.insert_one({"reel_id": reel_id, "user_id": current_user["id"]})
        await db.reels.update_one({"id": reel_id}, {"$inc": {"likes": 1}})
        return {"liked": True, "likes": reel["likes"] + 1}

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
            result.append({"user": {"id": user["id"], "name": user["name"], "avatar": user.get("avatar")},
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

# ======================== AI ROUTES (NO LIMITS) ========================

@api_router.post("/ai/generate")
async def ai_generate(req: AIRequest, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    await get_current_user(request, credentials)
    
    if req.type == "image":
        from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
        image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        images = await image_gen.generate_images(prompt=req.prompt, model="gpt-image-1", number_of_images=1)
        if images:
            return {"type": "image", "content": req.prompt, "media_url": f"data:image/png;base64,{base64.b64encode(images[0]).decode()}"}
        raise HTTPException(status_code=500, detail="Image generation failed")
    
    elif req.type == "video":
        from emergentintegrations.llm.openai.video_generation import OpenAIVideoGeneration
        video_gen = OpenAIVideoGeneration(api_key=EMERGENT_LLM_KEY)
        video_bytes = video_gen.text_to_video(prompt=req.prompt, model="sora-2", size="1280x720", duration=4, max_wait_time=600)
        if video_bytes:
            return {"type": "video", "content": req.prompt, "media_url": f"data:video/mp4;base64,{base64.b64encode(video_bytes).decode()}"}
        raise HTTPException(status_code=500, detail="Video generation failed")
    
    else:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        system = "You are an expert programmer. Provide clean, well-documented code." if req.type == "code" else "You are a helpful AI assistant."
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=str(uuid.uuid4()), system_message=system).with_model("openai", "gpt-5.2")
        response = await chat.send_message(UserMessage(text=req.prompt))
        return {"type": req.type, "content": response}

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
    return {
        "users": await db.users.count_documents({}),
        "posts": await db.posts.count_documents({}),
        "messages": await db.contact_messages.count_documents({}),
        "unread": await db.contact_messages.count_documents({"read": False}),
        "blocked_users": await db.users.count_documents({"blocked": True}),
        "stories": await db.stories.count_documents({}),
        "reels": await db.reels.count_documents({})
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

@api_router.delete("/admin/posts/{post_id}")
async def admin_delete_post(post_id: str, request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    await require_admin(request, credentials)
    await db.posts.delete_one({"id": post_id})
    await db.comments.delete_many({"post_id": post_id})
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
