# FloraCare AI — Smart Plant Care Platform

## Overview
A production-level full-stack smart agriculture web application with AI-powered plant care features, user authentication, and a real-time IoT sensor dashboard.

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite, TailwindCSS, shadcn/ui, TanStack Query v5, Wouter
- **Backend**: Node.js, Express 5, TypeScript, Passport.js (session auth)
- **Database**: PostgreSQL via Drizzle ORM
- **Auth**: Session-based with Passport Local Strategy + scrypt password hashing

## Architecture
- `shared/schema.ts` — All Drizzle table definitions + Zod schemas
- `shared/routes.ts` — Typed API route definitions shared between frontend and backend
- `server/index.ts` — Express server with session + passport setup
- `server/routes.ts` — All API route handlers
- `server/storage.ts` — Database access layer (IStorage interface)
- `server/auth.ts` — Password hashing, passport strategy, requireAuth middleware
- `client/src/` — React frontend

## Key Features

### Authentication
- User signup/login/logout
- Session-based auth via express-session + connect-pg-simple (stored in PostgreSQL)
- Each user's plants are isolated by userId
- Demo account: `demo` / `demo123`

### 10 AI Features
1. **AI Decision Engine** — Multi-factor watering/fertilizer/health analysis
2. **Smart Watering Prediction** — ML-weighted urgency model
3. **Growth Prediction** — 30-day height/leaf count forecast with chart
4. **IoT Sensor Dashboard** — Live simulated sensor readings (auto-refresh 10s)
5. **AI Chat Assistant** — Intent-based plant care assistant
6. **Fertilizer AI** — Species and health-based NPK recommendation
7. **Soil Moisture Checker** — Interactive moisture input tool
8. **Plant Image Recognition** — Simulated CNN identification
9. **Disease Detection** — Simulated disease analysis with treatment plans
10. **Smart Recommendation Engine** — Suggests plants based on user portfolio + environment

### Marketplace
- Product catalog (plants, seeds, fertilizers, tools)
- Category filtering with search
- Seller location simulation

### Profile System (Facebook-style social profile)
- Cover banner + avatar with drag-and-drop upload (sharp auto-resize)
- Display name + @username + bio + location + website + join date
- Experience level (beginner/intermediate/expert) shown as colored badge
- Hobbies + favorite plants as tag chips
- Social links (Twitter, Instagram, YouTube)
- Follow / Unfollow with live follower & following counts
- Leaderboard rank link
- Copy profile link + native Web Share button
- Profile completion % bar (8 fields, hidden at 100%)
- Public route: `/user/:username` (alias of `/profile/:username`)
- Embedded BadgeGrid + Plant Care Stats

## API Endpoints

### Auth (Public)
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Login
- `POST /api/auth/logout` — Logout
- `GET /api/auth/me` — Current user

### Plants (Protected)
- `GET /api/plants` — User's plants
- `POST /api/plants` — Add plant
- `PATCH /api/plants/:id` — Update plant
- `DELETE /api/plants/:id` — Delete plant
- `POST /api/plants/:id/water` — Mark as watered

### AI Endpoints (Protected)
- `GET /api/plants/:id/ai-decision`
- `GET /api/plants/:id/watering-prediction`
- `GET /api/plants/:id/growth-prediction`
- `GET /api/plants/:id/fertilizer-recommendation`
- `GET /api/plants/:id/sensors`
- `GET /api/recommendations`
- `POST /api/recognize`
- `POST /api/detect-disease`
- `POST /api/chat`
- `GET /api/chat/history`

### Public
- `GET /api/weather`
- `GET /api/marketplace`

### Profile (mixed)
- `GET  /api/users/:username` — public profile + stats + followCounts + rank + isFollowing + completion
- `PATCH /api/users/me` — update displayName/bio/location/website/hobbies/favoritePlants/experienceLevel/socialLinks (auth)
- `POST  /api/users/me/profile-image` — upload + resize avatar to 400×400 (auth)
- `POST  /api/users/me/banner-image`  — upload + resize banner to 1600×480 (auth)
- `POST  /api/users/:username/follow` — follow user (auth)
- `DELETE /api/users/:username/follow` — unfollow user (auth)

## Development

```bash
npm run dev       # Start development server
npm run db:push   # Push schema changes to database
```

## User Preferences
- Maintain Node.js/Express/PostgreSQL stack (never switch to Flask/Python)
- No external AI API keys required — all AI is rule-based
- Vibrant gradient design with rich green sidebar
- All plant field is `lastWatered` (not `lastWatering`)
