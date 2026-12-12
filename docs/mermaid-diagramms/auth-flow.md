# Auth flow

Cookie-based Google sign-in: UI gets a Google ID token, auth verifies it and sets httpOnly app cookies; items/chat authenticate via `@auction-market/auth-tools` (local access JWT verify, optional internal refresh against `AuthSession`).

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

  UI->>Nginx: API or WS with cookies
  Nginx->>Items: proxy
  Items->>Items: auth-tools verify access JWT
  Items-->>UI: authorized response
```

## Service access-token refresh (items/chat)

Middleware refreshes **tokens for an existing AuthSession** when the access JWT is missing or expired. A dead/revoked session still requires login.

```mermaid
sequenceDiagram
  participant Client as Browser
  participant Nginx as nginx
  participant Service as items_or_chat
  participant AuthTools as auth_tools
  participant Auth as auth_service
  participant Mongo as Mongo_auth

  Client->>Nginx: HTTP or Socket handshake Cookie access_token refresh_token
  Nginx->>Service: proxy
  Service->>AuthTools: authenticateCredentials

  alt access JWT valid
    AuthTools-->>Service: userId sessionId
    Service-->>Client: authorized
  else access missing or expired and refresh cookie present
    AuthTools->>Auth: POST /internal/v1/auth/refresh<br/>Cookie refresh_token X-Internal-Service
    Auth->>Mongo: find AuthSession by refresh hash
    alt session active
      Auth->>Mongo: rotate refresh hash extend expiresAt
      Auth-->>AuthTools: accessToken refreshToken JSON
      AuthTools-->>Service: claims plus Set-Cookie
      Service-->>Client: authorized with new cookies
    else session revoked or expired
      Auth-->>AuthTools: 401
      AuthTools-->>Service: unauthorized
      Service-->>Client: 401 or Socket Unauthorized
    end
  else no usable refresh
    AuthTools-->>Service: unauthorized
    Service-->>Client: 401 or Socket Unauthorized
  end
```

## Browser refresh and logout

Public UI paths (nginx `/v1/auth/`):

```mermaid
flowchart LR
  refresh["POST /v1/auth/refresh"]
  logout["POST /v1/auth/logout"]
  rotate["rotate refresh hash + new access JWT"]
  revoke["revoke session + clear cookies"]

  refresh --> rotate
  logout --> revoke
```

- UI `apiFetch` may still call public refresh on 401 as a fallback
- Internal `POST /internal/v1/auth/refresh` is Docker-network only (not in nginx); requires `X-Internal-Service`

## Notes

- Google returns an **ID token**; the app never stores Google’s token long-term
- **access_token** — RS256 JWT httpOnly cookie (`sub` user id, `sid` session); short TTL (~15m)
- **refresh_token** — opaque httpOnly cookie; only a SHA-256 hash lives in Mongo `authSessions`
- items/chat share `@auction-market/auth-tools`: local JWT verify; on expired/missing access they call auth internal refresh
- Successful refresh **reuses the same session id**, rotates the refresh token, and extends session `expiresAt`
- If the session is expired or revoked, refresh fails → **401** → user must log in again
- Logout revokes the session and clears both cookies
