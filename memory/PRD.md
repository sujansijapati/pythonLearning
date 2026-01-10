# Connect - Social Media Platform PRD

## Original Problem Statement
Build a full-stack social media website similar to Facebook with:
- User signup/login with Google OAuth and Email
- User search and friend request system (send/accept/reject)
- Real-time messaging between users
- News feed with posts, likes, and comments
- AI Agent feature with text, code, image, and video generation with NO LIMITS
- Admin panel for `codecraftsujan@gmail.com`

## What's Been Implemented (January 10, 2026)

### Core Social Features ✅
- **Authentication:**
  - Email signup/login with JWT tokens
  - Google OAuth integration via Emergent
  - Session management with cookies
  - Email verification flow (code logged to backend)
  
- **News Feed:**
  - Create posts with text content
  - View all posts or friends-only feed
  - Like/unlike posts with live count
  - Comment on posts
  - Delete own posts (or admin can delete any)
  
- **Friends System:**
  - Search for users by name or email
  - Send friend requests
  - Accept/reject incoming requests
  - View friends list
  - Unfriend users
  
- **Messaging:**
  - Direct messages between users
  - Conversation list with last message preview
  - Unread message count
  - Real-time message updates (polling)
  
- **User Profiles:**
  - View user profiles with bio, avatar
  - See post count and friend count
  - Edit own profile (name, bio)
  - Friendship status indicator

### AI Assistant (No Limits!) ✅
- **Text Generation:** GPT-5.2 via Emergent LLM key
- **Code Generation:** GPT-5.2 with code-specific prompts
- **Image Generation:** OpenAI gpt-image-1 via Emergent LLM key
- **Video Generation:** Sora 2 via Emergent LLM key
- No usage limits - generate as much as you want!

### Admin Features ✅
- Admin dashboard with stats (users, posts, messages)
- View and manage contact messages
- Delete any post (moderation)

## Tech Stack
- **Frontend:** React 19, Tailwind CSS, Shadcn UI
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **AI:** Emergent LLM Key (OpenAI GPT-5.2, gpt-image-1, Sora 2)
- **Auth:** JWT + Google OAuth via Emergent

## API Endpoints

### Auth
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/google` - Google OAuth callback
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### Users
- `GET /api/users/search?q={query}` - Search users
- `GET /api/users/{user_id}` - Get user profile
- `PUT /api/users/profile` - Update own profile

### Posts
- `GET /api/posts?feed={all|friends}` - Get feed
- `POST /api/posts` - Create post
- `DELETE /api/posts/{post_id}` - Delete post
- `POST /api/posts/{post_id}/like` - Toggle like
- `GET /api/posts/user/{user_id}` - Get user's posts

### Comments
- `GET /api/posts/{post_id}/comments` - Get comments
- `POST /api/posts/{post_id}/comments` - Add comment

### Friends
- `GET /api/friends` - Get friends list
- `GET /api/friends/requests` - Get pending requests
- `POST /api/friends/request/{user_id}` - Send request
- `POST /api/friends/accept/{user_id}` - Accept request
- `POST /api/friends/reject/{user_id}` - Reject request
- `DELETE /api/friends/{user_id}` - Remove friend

### Messages
- `GET /api/messages/conversations` - Get conversations
- `GET /api/messages/{user_id}` - Get messages with user
- `POST /api/messages` - Send message

### AI (No Limits!)
- `POST /api/ai/generate` - Generate text/code/image/video

### Contact & Admin
- `POST /api/contact` - Send contact message
- `GET /api/admin/stats` - Admin stats
- `GET /api/admin/messages` - Admin messages

## Test Credentials
- **Admin:** `codecraftsujan@gmail.com` / `alima@$2526`

## Test Results
- **Backend:** 39/39 tests passed (100%)
- **Frontend:** All features working (100%)
- Test file: `/app/tests/test_social_media_api.py`

## Prioritized Backlog

### P0 (Completed) ✅
- [x] User authentication (email + Google OAuth)
- [x] News feed with posts
- [x] Like and comment system
- [x] Friends system (search, request, accept/reject)
- [x] Direct messaging
- [x] AI assistant (text, code, image, video)
- [x] User profiles
- [x] Admin panel

### P1 (Next Phase)
- [ ] Real-time notifications
- [ ] WebSocket for live messaging
- [ ] Image upload for posts
- [ ] Profile picture upload
- [ ] Story/status feature

### P2 (Future)
- [ ] Groups/communities
- [ ] Events
- [ ] Marketplace
- [ ] Live video streaming
- [ ] Advanced content moderation

## Next Action Items
1. Consider adding real-time notifications for friend requests/messages
2. Add image upload capability for posts
3. Implement profile picture upload
