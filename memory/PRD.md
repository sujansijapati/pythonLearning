# Sujan Sijapati Portfolio Website - PRD

## Original Problem Statement
Transform the Nexus dashboard into a personal portfolio website for Sujan Sijapati with:
- Home, About, Contact pages
- Reviews section where logged-in users can post reviews
- Social media links (Facebook, Instagram, GitHub, WhatsApp)
- Location map for Northampton NN1 4DX

## What's Been Implemented (January 9, 2026)

### Pages
- **Home Page**: Hero section with name, intro, social links, skills overview
- **About Page**: Education details (BSc Web Development & Cyber Security at University of Northampton), skills grid, interests
- **Contact Page**: Contact form, email/WhatsApp/location info, social media links, Google Maps embed
- **Reviews Page**: Star rating system, review stats, user review submission (requires login)
- **Auth Page**: Login/Signup for review functionality

### Features
- **Social Media Integration**:
  - Facebook: https://facebook.com/sujansijapatii
  - Instagram: https://instagram.com/sujansijapati
  - GitHub: https://github.com/sujansijapati
  - WhatsApp: +44 7570 503962

- **Contact Info**:
  - Email: info.sujansijapati@gmail.com
  - WhatsApp: +44 7570 503962
  - Location: Northampton, NN1 4DX, UK

- **Reviews System**:
  - Users must sign up/login to post reviews
  - Star rating (1-5 stars)
  - Review title and content
  - Edit/Delete own review
  - Rating distribution chart

### Tech Stack
- **Frontend**: React 19, Tailwind CSS, Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Theme**: Dark theme with indigo/purple accents

### API Endpoints
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `GET /api/reviews` - Get all reviews
- `POST /api/reviews` - Create review (auth required)
- `PUT /api/reviews` - Update review (auth required)
- `DELETE /api/reviews` - Delete review (auth required)
- `GET /api/reviews/stats` - Get review statistics
- `POST /api/contact` - Submit contact form

## User Personas
1. **Visitors**: People viewing portfolio, checking skills and background
2. **Contacts**: People wanting to reach out via form, email, or WhatsApp
3. **Reviewers**: People who know Sujan and want to leave a review

## Prioritized Backlog

### P0 (Completed)
- [x] Home page with personal branding
- [x] About page with education & skills
- [x] Contact page with form & social links
- [x] Reviews system with authentication
- [x] Location map integration
- [x] WhatsApp click-to-chat

### P1 (Next Phase)
- [ ] Add portfolio/projects section
- [ ] Blog section for articles
- [ ] Profile photo/avatar
- [ ] Download CV button

### P2 (Future)
- [ ] Dark/Light theme toggle
- [ ] Multi-language support
- [ ] Analytics dashboard
- [ ] Email notifications for new contacts

## Next Action Items
1. Add a Projects/Portfolio section to showcase work
2. Add a downloadable CV/Resume
3. Consider adding a blog section
