# Auth Testing Playbook

## Overview
The app uses Emergent-managed Google Sign-in. Session tokens are stored in httpOnly cookies (`session_token`) with a 7-day expiry. Backend also accepts `Authorization: Bearer <token>` header as fallback.

## MongoDB collections
- `users` — { user_id (custom UUID), email, name, picture, created_at }
- `user_sessions` — { user_id, session_token, expires_at, created_at }
- `watchlist` — { user_id, movie_id, title, poster_path, added_at }
- `preferences` — { user_id, theme }

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date().toISOString()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000).toISOString(),
  created_at: new Date().toISOString()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend Endpoints
```bash
API=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d '=' -f2)

# Auth: me
curl -X GET "$API/api/auth/me" -H "Authorization: Bearer $SESSION_TOKEN"

# Watchlist add
curl -X POST "$API/api/watchlist" \
  -H "Authorization: Bearer $SESSION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"movie_id":550,"title":"Fight Club","poster_path":"/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg"}'

# Watchlist list
curl -X GET "$API/api/watchlist" -H "Authorization: Bearer $SESSION_TOKEN"

# Discover (no auth)
curl -X GET "$API/api/movies/discover?category=popular"

# Movie detail
curl -X GET "$API/api/movies/550"

# Similar
curl -X GET "$API/api/movies/550/similar"

# Search
curl -X GET "$API/api/movies/search?q=inception"
```

## Step 3: Browser Testing (Playwright)
```python
await page.context.add_cookies([{
    "name": "session_token",
    "value": SESSION_TOKEN,
    "domain": "genre-sage.preview.emergentagent.com",
    "path": "/",
    "httpOnly": True,
    "secure": True,
    "sameSite": "None"
}])
await page.goto(BASE_URL)
```

## Checklist
- [ ] `/api/auth/me` returns user data when authenticated
- [ ] `/api/watchlist` POST creates entry; GET returns it
- [ ] `/api/movies/discover` returns paginated results with poster_path
- [ ] `/api/movies/{id}` returns detail with credits, keywords, similar
- [ ] Theme switching persists (localStorage + backend when authed)
- [ ] Search by title, actor, keyword works
