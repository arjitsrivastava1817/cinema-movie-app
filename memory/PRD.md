# CINEMA — Movie Recommender (PRD)

## Original Problem Statement
Movie recommender web app with content-based similarity. Web UI, MovieLens/TMDB dataset, both title-similarity + filter by genre/actor/keyword, TMDB posters, login + personal watchlist via Emergent Google Sign-in, three themes (cinematic dark / minimal light / retro).

## Architecture
- React 19 + Tailwind + Shadcn UI + framer-motion
- FastAPI backend proxying TMDB API + Emergent Google Auth + MongoDB
- MongoDB collections: users, user_sessions, watchlist, preferences

## Implemented (2026-02-03)
- Discover with 4 categories (Popular/Top Rated/Now Playing/Upcoming) + genre filter + pagination
- Movie detail page (cast, keywords, trailer link, similar movies)
- Search by title / actor / keyword (with debouncing)
- Personal watchlist (add/remove/status)
- Emergent Google Sign-in (cookie + Bearer)
- Three themes with CSS variable switching + server-persisted preference
- All backend endpoints (13) + frontend flows (9) passed testing agent 100%
- Code quality refactor: useMemo on context, catch logging, stable keys

## Implemented (2026-02-03 — PWA update)
- Web App Manifest (manifest.json) with 4 icons + 2 shortcuts
- Service worker with app-shell caching (network-first for navigations, cache-first for static)
- Auto-generated icons: 192, 512, maskable variants + apple-touch-icon + favicon
- iOS + Android meta tags (theme-color, apple-mobile-web-app-*)
- Comprehensive deployment guide at /app/PWA_DEPLOYMENT_GUIDE.md

## Prioritized Backlog
- P1: Advanced multi-filter (year range + rating + genre combo on one screen)
- P1: Trailer inline modal (currently opens YouTube externally)
- P2: Similar-movie explanation ("recommended because you liked X")
- P2: Rating history / user reviews
- P2: Push notifications via web push (for PWA parity with native)
- P3: Multi-language / i18n
