from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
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

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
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
    # Check if user exists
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
    
    # Create welcome notification
    notification_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "welcome",
        "title": "Welcome!",
        "message": f"Welcome to your personal dashboard, {user_data.name}!",
        "read": False,
        "created_at": now
    }
    await db.notifications.insert_one(notification_doc)
    
    # Create first activity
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
    
    # Log activity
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
        
        # Log activity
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
        
        # Log activity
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
    
    # Calculate days active
    created_at = datetime.fromisoformat(current_user["created_at"].replace('Z', '+00:00'))
    days_active = max(1, (datetime.now(timezone.utc) - created_at).days + 1)
    
    # Calculate profile completion
    profile_fields = ["name", "email", "bio", "avatar"]
    completed = sum(1 for f in profile_fields if current_user.get(f))
    profile_completion = int((completed / len(profile_fields)) * 100)
    
    return StatsResponse(
        total_activities=total_activities,
        unread_notifications=unread_notifications,
        days_active=days_active,
        profile_completion=profile_completion
    )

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
