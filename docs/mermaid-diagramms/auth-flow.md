# Auth flow

Cookie-based Google sign-in: UI gets a Google ID token, auth verifies it and sets httpOnly app cookies; items/chat trust the access JWT via the shared public key.

```mermaid
sequenceDiagram
  participant UI as UI_Browser
  participant Google as Google_OAuth
  participant Nginx as nginx
  participant Auth as auth_service
  participant Mongo as Mongo_auth
  participant Items as items_or_chat

  UI->>Google: GoogleLogin GIS button
  Google-->>UI: ID token credential
  UI->>Nginx: POST /v1/auth/google idToken
  Nginx->>Auth: proxy
  Auth->>Google: verifyIdToken audience clientId
  Google-->>Auth: email subject profile
  Auth->>Mongo: upsert user
  Auth->>Mongo: create session refreshTokenHash
  Auth-->>UI: Set-Cookie access_token JWT<br/>Set-Cookie refresh_token opaque<br/>body user

  UI->>Nginx: GET /v1/auth/me Cookie access_token
  Nginx->>Auth: proxy
  Auth->>Auth: verify RS256 JWT
  Auth->>Mongo: load session by sid
  Auth-->>UI: user

  UI->>Nginx: API or WS with Cookie access_token
  Nginx->>Items: proxy
  Items->>Items: verify access_token with public key
  Items-->>UI: authorized response
```

## Refresh and logout

```mermaid
flowchart LR
  refresh[POST /v1/auth/refresh]
  logout[POST /v1/auth/logout]
  rotate[rotate refresh hash + new access JWT]
  revoke[revoke session + clear cookies]

  refresh --> rotate
  logout --> revoke
```

## Notes

- Google returns an **ID token**; the app never stores Google’s token long-term
- **access_token** — RS256 JWT httpOnly cookie (`sub` user id, `sid` session); short TTL (~15m)
- **refresh_token** — opaque httpOnly cookie; only a SHA-256 hash lives in Mongo `authSessions`
- nginx routes `/v1/auth/` → auth; items/chat verify cookies with `jwt_public.pem` (no session DB lookup)
- UI can call refresh via the auth client; there is no automatic refresh-on-401 yet
- Logout revokes the session and clears both cookies
