# CINEMA — Movie Recommender

Content-based movie recommender web app + installable PWA. Discover, search, save watchlists, three switchable themes.

- **Frontend**: React 19 + Tailwind + Shadcn UI + framer-motion + PWA
- **Backend**: FastAPI + MongoDB (Motor)
- **Auth**: Native Google OAuth (ID token flow) via `@react-oauth/google`
- **Data**: TMDB API (movies, cast, keywords, similar/recommendations)

---

## Quick Start (local dev)

### Prerequisites
- Node.js 18+, Python 3.11+, MongoDB (local or Atlas), Yarn
- Google OAuth Client ID + Secret ([Google Cloud Console](https://console.cloud.google.com))
- TMDB API Key ([themoviedb.org](https://www.themoviedb.org/settings/api))

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your credentials
pip install -r requirements.txt
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
# Edit .env: point REACT_APP_BACKEND_URL to your backend, add your Google Client ID
yarn install
yarn start
```

Open http://localhost:3000

---

## Self-Hosting (Zero Recurring Cost)

Total ongoing cost: **$0/month** using free tiers of Vercel + Render + MongoDB Atlas.

### Step 1 — MongoDB Atlas (5 min, free 512 MB)
1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free M0 cluster
3. **Database Access** → add a user with password
4. **Network Access** → allow `0.0.0.0/0` (or restrict to Render IPs later)
5. Copy connection string: `mongodb+srv://<user>:<pass>@cluster.mongodb.net/cinema`

### Step 2 — Backend on Render (10 min, free tier)
1. Push this repo to GitHub
2. [Render dashboard](https://dashboard.render.com) → **New +** → **Blueprint** → connect repo
3. Render will detect `render.yaml` and prompt for the secret env vars
4. Paste:
   - `MONGO_URL` — from Atlas
   - `TMDB_API_KEY` — from TMDB
   - `GOOGLE_CLIENT_ID` — from Google Cloud
   - `GOOGLE_CLIENT_SECRET` — from Google Cloud
   - `CORS_ORIGINS` — leave blank for now, update after Step 3
5. Deploy → note the URL (e.g., `https://cinema-api.onrender.com`)

### Step 3 — Frontend on Vercel (5 min, free tier)
1. [vercel.com](https://vercel.com) → **New Project** → import your GitHub repo
2. Root Directory: `frontend`
3. Framework Preset: **Create React App** (auto-detected via `vercel.json`)
4. **Environment Variables**:
   - `REACT_APP_BACKEND_URL` = your Render URL (e.g. `https://cinema-api.onrender.com`)
   - `REACT_APP_GOOGLE_CLIENT_ID` = your Google Client ID
5. Deploy → note the URL (e.g., `https://cinema.vercel.app`)

### Step 4 — Wire things together
1. Go back to Render dashboard → your `cinema-api` service → **Environment**
2. Set `CORS_ORIGINS` = `https://cinema.vercel.app` (your Vercel URL)
3. Redeploy the backend

### Step 5 — Update Google OAuth allowlist
In Google Cloud Console → **Credentials** → edit your OAuth client:
- **Authorized JavaScript Origins**: add `https://cinema.vercel.app`
- **Authorized redirect URIs**: add `https://cinema.vercel.app/auth/google`

---

## Cleaning Emergent-specific files (when self-hosting)

Before publishing self-hosted or to Play Store, edit `frontend/public/index.html` and remove:

- Line: `<script src="https://assets.emergent.sh/scripts/emergent-main.js"></script>`
- The `<a id="emergent-badge">...</a>` block (the "Made with Emergent" badge)
- The bottom `<script>` block containing `posthog.init(...)` (Emergent's analytics)

These aren't harmful when self-hosted but they hit `emergent.sh` domains unnecessarily.

---

## Deploy to Play Store / App Store (PWA wrapper)

See [`PWA_DEPLOYMENT_GUIDE.md`](./PWA_DEPLOYMENT_GUIDE.md) for full instructions using PWABuilder.

---

## Architecture

```
frontend (React SPA + PWA)
├── /components         Shared UI, MovieCard, Navbar, LoginDialog
├── /pages              Home, MovieDetail, Search, Watchlist, Settings
├── /context            ThemeContext (3 themes), AuthContext
└── /lib/api.js         Axios client with credentials + TMDB image helpers

backend (FastAPI)
├── /api/movies/*       TMDB proxy: discover, search, detail, similar, genres
├── /api/auth/google    Google ID token → session cookie
├── /api/auth/me        Current user
├── /api/auth/logout    Clear session
├── /api/watchlist/*    CRUD for user watchlist
└── /api/user/preferences  Theme preference

MongoDB collections
├── users              user_id, email, name, picture
├── user_sessions      session_token, user_id, expires_at
├── watchlist          user_id, movie_id, title, poster_path
└── preferences        user_id, theme
```

---

## Environment Variables Reference

### Backend (`backend/.env`)
| Var | Description |
|---|---|
| `MONGO_URL` | MongoDB connection string |
| `DB_NAME` | Database name (e.g. `cinema`) |
| `TMDB_API_KEY` | TMDB v3 API key |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |

### Frontend (`frontend/.env`)
| Var | Description |
|---|---|
| `REACT_APP_BACKEND_URL` | Backend base URL (no trailing slash) |
| `REACT_APP_GOOGLE_CLIENT_ID` | Same as backend `GOOGLE_CLIENT_ID` |

---

## License
MIT — feel free to use, modify, and republish.
