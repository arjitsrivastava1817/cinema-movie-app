from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Cookie, Header, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta

from google.oauth2 import id_token
from google.auth.transport import requests as grequests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

TMDB_API_KEY = os.environ.get('TMDB_API_KEY', '')
TMDB_BASE = "https://api.themoviedb.org/3"
TMDB_IMG = "https://image.tmdb.org/t/p"
GOOGLE_CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Models ----------
class GoogleAuthPayload(BaseModel):
    credential: str  # Google ID token (JWT) from frontend @react-oauth/google


class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime


class WatchlistItem(BaseModel):
    movie_id: int
    title: str
    poster_path: Optional[str] = None
    added_at: datetime


class WatchlistAdd(BaseModel):
    movie_id: int
    title: str
    poster_path: Optional[str] = None


# ---------- Auth helpers ----------
async def get_current_user(
    request: Request,
    authorization: Optional[str] = Header(None),
) -> Optional[dict]:
    token = request.cookies.get("session_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
    if not token:
        return None
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        return None
    expires_at = sess.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at and expires_at < datetime.now(timezone.utc):
        return None
    user = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})
    return user


async def require_user(request: Request, authorization: Optional[str] = Header(None)) -> dict:
    user = await get_current_user(request, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# ---------- Auth Endpoints ----------
# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
@api_router.post("/auth/google")
async def google_auth(payload: GoogleAuthPayload, response: Response):
    """Verify Google ID token, create/update user, issue session cookie."""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    try:
        info = id_token.verify_oauth2_token(
            payload.credential,
            grequests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except ValueError as e:
        logger.warning(f"Google token verification failed: {e}")
        raise HTTPException(status_code=401, detail="Invalid Google token")

    email = info.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="No email in token")
    name = info.get("name") or email.split("@")[0]
    picture = info.get("picture")

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"name": name, "picture": picture}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    session_token = uuid.uuid4().hex
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60,
    )
    return {"user_id": user_id, "email": email, "name": name, "picture": picture, "session_token": session_token}


@api_router.get("/auth/me")
async def auth_me(request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return {k: v for k, v in user.items() if k != "_id"}


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response, authorization: Optional[str] = Header(None)):
    token = request.cookies.get("session_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"ok": True}


# ---------- TMDB helper ----------
async def tmdb_get(path: str, params: Optional[dict] = None):
    params = params or {}
    params["api_key"] = TMDB_API_KEY
    async with httpx.AsyncClient(timeout=15) as hc:
        r = await hc.get(f"{TMDB_BASE}{path}", params=params)
    if r.status_code != 200:
        raise HTTPException(status_code=r.status_code, detail=r.text)
    return r.json()


def normalize_movie(m: dict) -> dict:
    return {
        "id": m.get("id"),
        "title": m.get("title") or m.get("name"),
        "overview": m.get("overview"),
        "poster_path": m.get("poster_path"),
        "backdrop_path": m.get("backdrop_path"),
        "release_date": m.get("release_date") or m.get("first_air_date"),
        "vote_average": m.get("vote_average"),
        "vote_count": m.get("vote_count"),
        "genre_ids": m.get("genre_ids", []),
        "genres": m.get("genres", []),
        "popularity": m.get("popularity"),
    }


# ---------- Movies Endpoints ----------
@api_router.get("/movies/discover")
async def discover_movies(
    category: str = "popular",
    page: int = 1,
    genre: Optional[int] = None,
    year: Optional[int] = None,
    sort_by: str = "popularity.desc",
):
    if category in ("popular", "top_rated", "now_playing", "upcoming"):
        params = {"page": page}
        data = await tmdb_get(f"/movie/{category}", params)
    else:
        params = {"page": page, "sort_by": sort_by}
        if genre:
            params["with_genres"] = genre
        if year:
            params["primary_release_year"] = year
        data = await tmdb_get("/discover/movie", params)
    return {
        "page": data.get("page", 1),
        "total_pages": data.get("total_pages", 1),
        "results": [normalize_movie(m) for m in data.get("results", [])],
    }


@api_router.get("/movies/search")
async def search_movies(q: str = Query(..., min_length=1), page: int = 1):
    data = await tmdb_get("/search/movie", {"query": q, "page": page, "include_adult": "false"})
    return {
        "page": data.get("page", 1),
        "total_pages": data.get("total_pages", 1),
        "results": [normalize_movie(m) for m in data.get("results", [])],
    }


@api_router.get("/movies/genres")
async def get_genres():
    data = await tmdb_get("/genre/movie/list")
    return data.get("genres", [])


@api_router.get("/movies/search_person")
async def search_person(q: str = Query(..., min_length=1)):
    data = await tmdb_get("/search/person", {"query": q, "include_adult": "false"})
    return data.get("results", [])[:10]


@api_router.get("/movies/by_person/{person_id}")
async def movies_by_person(person_id: int):
    data = await tmdb_get(f"/person/{person_id}/movie_credits")
    cast = data.get("cast", [])
    cast.sort(key=lambda x: x.get("popularity", 0), reverse=True)
    return {"results": [normalize_movie(m) for m in cast[:60]]}


@api_router.get("/movies/{movie_id}")
async def movie_detail(movie_id: int):
    data = await tmdb_get(f"/movie/{movie_id}", {"append_to_response": "credits,keywords,videos,similar,recommendations"})
    detail = normalize_movie(data)
    detail["runtime"] = data.get("runtime")
    detail["tagline"] = data.get("tagline")
    detail["status"] = data.get("status")
    detail["genres"] = data.get("genres", [])
    detail["credits"] = {
        "cast": [
            {"id": c["id"], "name": c["name"], "character": c.get("character"), "profile_path": c.get("profile_path")}
            for c in data.get("credits", {}).get("cast", [])[:15]
        ],
        "crew": [
            {"id": c["id"], "name": c["name"], "job": c.get("job")}
            for c in data.get("credits", {}).get("crew", []) if c.get("job") in ("Director", "Writer", "Screenplay")
        ][:6],
    }
    detail["keywords"] = data.get("keywords", {}).get("keywords", [])[:12]
    detail["videos"] = [
        {"key": v["key"], "name": v["name"], "site": v["site"], "type": v["type"]}
        for v in data.get("videos", {}).get("results", []) if v.get("site") == "YouTube"
    ][:5]
    detail["similar"] = [normalize_movie(m) for m in data.get("similar", {}).get("results", [])[:12]]
    detail["recommendations"] = [normalize_movie(m) for m in data.get("recommendations", {}).get("results", [])[:12]]
    return detail


@api_router.get("/movies/{movie_id}/similar")
async def movie_similar(movie_id: int, page: int = 1):
    data = await tmdb_get(f"/movie/{movie_id}/recommendations", {"page": page})
    return {
        "page": data.get("page", 1),
        "total_pages": data.get("total_pages", 1),
        "results": [normalize_movie(m) for m in data.get("results", [])],
    }


# ---------- Watchlist ----------
@api_router.get("/watchlist")
async def get_watchlist(request: Request, authorization: Optional[str] = Header(None)):
    user = await require_user(request, authorization)
    items = await db.watchlist.find({"user_id": user["user_id"]}, {"_id": 0, "user_id": 0}).sort("added_at", -1).to_list(500)
    return items


@api_router.post("/watchlist")
async def add_watchlist(payload: WatchlistAdd, request: Request, authorization: Optional[str] = Header(None)):
    user = await require_user(request, authorization)
    doc = {
        "user_id": user["user_id"],
        "movie_id": payload.movie_id,
        "title": payload.title,
        "poster_path": payload.poster_path,
        "added_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.watchlist.update_one(
        {"user_id": user["user_id"], "movie_id": payload.movie_id},
        {"$set": doc},
        upsert=True,
    )
    return {"ok": True}


@api_router.delete("/watchlist/{movie_id}")
async def remove_watchlist(movie_id: int, request: Request, authorization: Optional[str] = Header(None)):
    user = await require_user(request, authorization)
    await db.watchlist.delete_one({"user_id": user["user_id"], "movie_id": movie_id})
    return {"ok": True}


@api_router.get("/watchlist/status/{movie_id}")
async def watchlist_status(movie_id: int, request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    if not user:
        return {"in_watchlist": False}
    doc = await db.watchlist.find_one({"user_id": user["user_id"], "movie_id": movie_id}, {"_id": 0})
    return {"in_watchlist": bool(doc)}


# ---------- User preferences (theme) ----------
class ThemePref(BaseModel):
    theme: str


@api_router.get("/user/preferences")
async def get_prefs(request: Request, authorization: Optional[str] = Header(None)):
    user = await require_user(request, authorization)
    pref = await db.preferences.find_one({"user_id": user["user_id"]}, {"_id": 0, "user_id": 0})
    return pref or {"theme": "cinematic"}


@api_router.post("/user/preferences")
async def set_prefs(payload: ThemePref, request: Request, authorization: Optional[str] = Header(None)):
    user = await require_user(request, authorization)
    await db.preferences.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"theme": payload.theme, "user_id": user["user_id"]}},
        upsert=True,
    )
    return {"ok": True, "theme": payload.theme}


# ---------- Root ----------
@api_router.get("/")
async def root():
    return {"message": "Movie Recommender API", "tmdb_configured": bool(TMDB_API_KEY)}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[
        "https://cinema-movie-app.onrender.com",
        "http://localhost:3000"
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
