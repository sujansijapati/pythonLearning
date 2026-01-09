# Nexus Personal Dashboard - Product Requirements Document

## Original Problem Statement
Build a fully functional website with user signup/account creation, top features, and AI agent that can generate text, images, videos, and code.

## What's Been Implemented (January 9, 2026)

### Core Features
- **User Authentication**: Secure signup/login with JWT tokens
- **Personal Dashboard**: Stats cards, recent activity, notifications
- **Profile Management**: Edit name, bio, avatar URL with completion tracking
- **Settings Page**: Notification preferences, dark mode toggle, security status
- **Activity Tracking**: Automatic logging of user actions
- **Notifications System**: Welcome messages, activity notifications

### AI Assistant Features (NEW)
- **Text Generation**: GPT-5.2 powered conversational AI
- **Code Generation**: Expert programmer mode with syntax highlighting
- **Image Generation**: GPT-Image-1 for creating images from prompts
- **Video Generation**: Sora-2 for text-to-video (2-5 min processing)
- **Chat History**: Persistent sessions saved to MongoDB
- **Multi-session Support**: Create, switch, and delete chat sessions

### Tech Stack
- **Frontend**: React 19, Tailwind CSS, Shadcn UI components
- **Backend**: FastAPI (Python), JWT authentication
- **Database**: MongoDB (users, activities, notifications, chat_messages, video_jobs)
- **AI**: Emergent LLM Key (GPT-5.2, GPT-Image-1, Sora-2)
- **Theme**: "Electric Midnight" dark theme with indigo/purple accents

### API Endpoints
#### Auth & User
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login with credentials
- `GET /api/auth/me` - Get current user
- `PUT /api/profile` - Update profile
- `PUT /api/settings` - Update settings

#### Activities & Notifications
- `GET /api/activities` - Get user activities
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/{id}/read` - Mark notification read
- `PUT /api/notifications/read-all` - Mark all read
- `GET /api/stats` - Get dashboard stats

#### AI Assistant (NEW)
- `POST /api/ai/chat` - Generate text/code response
- `POST /api/ai/image` - Generate image
- `POST /api/ai/video` - Start video generation job
- `GET /api/ai/video/{job_id}/status` - Check video status
- `GET /api/ai/history/{session_id}` - Get chat history
- `GET /api/ai/sessions` - List chat sessions
- `DELETE /api/ai/sessions/{session_id}` - Delete session

## User Personas
1. **Personal Users**: Individuals wanting to manage their digital profile
2. **Creative Users**: People using AI to generate content (text, images, videos)
3. **Developers**: Users generating code snippets and solutions

## Prioritized Backlog

### P0 (Completed)
- [x] User authentication (signup/login)
- [x] Dashboard with stats
- [x] Profile management
- [x] Settings page
- [x] Activity tracking
- [x] Notifications system
- [x] AI Text/Code generation
- [x] AI Image generation
- [x] AI Video generation
- [x] Chat session management

### P1 (Next Phase)
- [ ] Password reset/forgot password
- [ ] Email verification
- [ ] Profile image upload (file upload vs URL)
- [ ] AI conversation memory (context across sessions)

### P2 (Future)
- [ ] Data export
- [ ] Account deletion
- [ ] Social login (Google, GitHub)
- [ ] AI audio generation/transcription
- [ ] Share generated content publicly

## Next Action Items
1. Add password reset functionality
2. Implement longer timeout for image generation in UI
3. Add loading states for video generation progress
4. Create user onboarding tour for AI features
