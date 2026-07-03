"""
Backend regression tests after Emergent -> Native Google OAuth migration.
Covers:
 - Native Google Auth endpoints (invalid credential, missing body, /me, /logout)
 - Removal of legacy /api/auth/session endpoint
 - Movies endpoints (unchanged)
 - Watchlist + Preferences endpoints via Bearer token (mongo-injected session)

Session is injected directly into MongoDB (see /app/memory/test_credentials.md)
because a real Google ID token cannot be obtained in automated tests.
"""
import os
import time
import uuid
import pytest
import requests
from pymongo import MongoClient
from datetime import datetime, timezone, timedelta

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fall back to frontend/.env
    from pathlib import Path
    envp = Path("/app/frontend/.env")
    if envp.exists():
        for line in envp.read_text().splitlines():
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip().strip('"').rstrip("/")
                break

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "test_database")


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def mongo_db():
    client = MongoClient(MONGO_URL)
    yield client[DB_NAME]
    client.close()


@pytest.fixture(scope="session")
def test_session(mongo_db):
    """Inject a user + session directly into mongo for authenticated testing."""
    user_id = f"TEST_user_{uuid.uuid4().hex[:12]}"
    token = f"TEST_token_{uuid.uuid4().hex}"
    email = f"TEST_qa_{uuid.uuid4().hex[:8]}@example.com"
    mongo_db.users.insert_one({
        "user_id": user_id,
        "email": email,
        "name": "QA Bot",
        "picture": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    mongo_db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    yield {"user_id": user_id, "token": token, "email": email}
    # Cleanup
    mongo_db.users.delete_one({"user_id": user_id})
    mongo_db.user_sessions.delete_many({"user_id": user_id})
    mongo_db.watchlist.delete_many({"user_id": user_id})
    mongo_db.preferences.delete_many({"user_id": user_id})


@pytest.fixture
def auth_headers(test_session):
    return {"Authorization": f"Bearer {test_session['token']}", "Content-Type": "application/json"}


# ---------- Health ----------
class TestHealth:
    def test_root(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        data = r.json()
        assert "message" in data
        assert data.get("tmdb_configured") is True


# ---------- Auth ----------
class TestAuth:
    def test_google_auth_invalid_credential(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/google", json={"credential": "not_a_real_google_jwt"})
        assert r.status_code == 401, f"Expected 401, got {r.status_code}: {r.text}"
        data = r.json()
        assert "Invalid Google token" in (data.get("detail") or "")

    def test_google_auth_missing_body(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/google", json={})
        assert r.status_code == 422

    def test_google_auth_no_body(self, api_client):
        r = api_client.post(f"{BASE_URL}/api/auth/google")
        assert r.status_code == 422

    def test_legacy_auth_session_removed(self, api_client):
        # Old Emergent endpoint should be gone
        r = api_client.post(f"{BASE_URL}/api/auth/session", json={"session_id": "x"})
        assert r.status_code == 404, f"Legacy /api/auth/session still exists (got {r.status_code})"

    def test_me_without_auth_returns_401(self, api_client):
        # Use a bare session (no cookies from earlier tests)
        s = requests.Session()
        r = s.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_with_bearer_token(self, api_client, test_session):
        headers = {"Authorization": f"Bearer {test_session['token']}"}
        r = api_client.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["user_id"] == test_session["user_id"]
        assert data["email"] == test_session["email"]
        assert data["name"] == "QA Bot"
        assert "_id" not in data

    def test_logout_clears_session(self, api_client, mongo_db):
        # Create a throwaway session for this test
        user_id = f"TEST_user_{uuid.uuid4().hex[:12]}"
        token = f"TEST_token_{uuid.uuid4().hex}"
        mongo_db.users.insert_one({
            "user_id": user_id, "email": f"TEST_logout_{uuid.uuid4().hex[:6]}@example.com",
            "name": "L", "picture": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        mongo_db.user_sessions.insert_one({
            "user_id": user_id, "session_token": token,
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        headers = {"Authorization": f"Bearer {token}"}
        # verify authed
        r1 = api_client.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert r1.status_code == 200
        # logout
        r2 = api_client.post(f"{BASE_URL}/api/auth/logout", headers=headers)
        assert r2.status_code == 200
        # /me must be 401 now
        r3 = api_client.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert r3.status_code == 401
        # cleanup
        mongo_db.users.delete_one({"user_id": user_id})


# ---------- Movies ----------
class TestMovies:
    def test_discover_popular(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/discover?category=popular&page=1")
        assert r.status_code == 200
        data = r.json()
        assert "results" in data and len(data["results"]) > 0
        assert "total_pages" in data

    def test_discover_top_rated(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/discover?category=top_rated")
        assert r.status_code == 200
        assert len(r.json()["results"]) > 0

    def test_search(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/search?q=matrix")
        assert r.status_code == 200
        assert len(r.json()["results"]) > 0

    def test_genres(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/genres")
        assert r.status_code == 200
        genres = r.json()
        assert isinstance(genres, list) and len(genres) > 10
        assert "id" in genres[0] and "name" in genres[0]

    def test_movie_detail(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/603")  # The Matrix
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == 603
        assert data["title"]
        assert "credits" in data and "cast" in data["credits"]
        assert "keywords" in data
        assert "similar" in data

    def test_movie_similar(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/603/similar")
        assert r.status_code == 200
        assert "results" in r.json()

    def test_search_person(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/movies/search_person?q=keanu")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) > 0

    def test_by_person(self, api_client):
        # Keanu Reeves person id = 6384
        r = api_client.get(f"{BASE_URL}/api/movies/by_person/6384")
        assert r.status_code == 200
        assert "results" in r.json()


# ---------- Watchlist ----------
class TestWatchlist:
    def test_watchlist_requires_auth(self, api_client):
        s = requests.Session()
        r = s.get(f"{BASE_URL}/api/watchlist")
        assert r.status_code == 401

    def test_watchlist_add_list_status_delete(self, api_client, auth_headers, test_session):
        # Add
        payload = {"movie_id": 603, "title": "The Matrix", "poster_path": "/x.jpg"}
        r = api_client.post(f"{BASE_URL}/api/watchlist", json=payload, headers=auth_headers)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True

        # List (GET verifies persistence)
        r2 = api_client.get(f"{BASE_URL}/api/watchlist", headers=auth_headers)
        assert r2.status_code == 200
        items = r2.json()
        assert any(i["movie_id"] == 603 and i["title"] == "The Matrix" for i in items)

        # Status
        r3 = api_client.get(f"{BASE_URL}/api/watchlist/status/603", headers=auth_headers)
        assert r3.status_code == 200
        assert r3.json()["in_watchlist"] is True

        # Status unauth still returns false (no 401)
        r3b = requests.get(f"{BASE_URL}/api/watchlist/status/603")
        assert r3b.status_code == 200
        assert r3b.json()["in_watchlist"] is False

        # Delete
        r4 = api_client.delete(f"{BASE_URL}/api/watchlist/603", headers=auth_headers)
        assert r4.status_code == 200

        # Verify removed
        r5 = api_client.get(f"{BASE_URL}/api/watchlist/status/603", headers=auth_headers)
        assert r5.json()["in_watchlist"] is False


# ---------- User Preferences ----------
class TestPreferences:
    def test_preferences_requires_auth(self, api_client):
        r = requests.get(f"{BASE_URL}/api/user/preferences")
        assert r.status_code == 401

    def test_set_and_get_theme(self, api_client, auth_headers):
        r = api_client.post(f"{BASE_URL}/api/user/preferences", json={"theme": "retro"}, headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["theme"] == "retro"

        r2 = api_client.get(f"{BASE_URL}/api/user/preferences", headers=auth_headers)
        assert r2.status_code == 200
        assert r2.json()["theme"] == "retro"

        # Update to minimal
        api_client.post(f"{BASE_URL}/api/user/preferences", json={"theme": "minimal"}, headers=auth_headers)
        r3 = api_client.get(f"{BASE_URL}/api/user/preferences", headers=auth_headers)
        assert r3.json()["theme"] == "minimal"
