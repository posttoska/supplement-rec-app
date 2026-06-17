"""Self-issued JWT access tokens (HS256).

Token claims:
    sub : user_id     (e.g. "usr_abc123")
    iat : issued-at   (unix seconds)
    exp : expires-at  (unix seconds)

Secret + algorithm + lifetime are read from `app.settings`.
"""

from datetime import datetime, timedelta, timezone

import jwt

from app.settings import settings


class InvalidTokenError(Exception):
    """Raised by `decode_access_token` on any failure — bad signature, expired,
    missing claim, malformed token. Callers don't need to distinguish.
    """


def issue_access_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.jwt_expires_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> str:
    """Returns the `sub` claim (user_id). Raises `InvalidTokenError` on any problem."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError as e:
        raise InvalidTokenError(str(e) or "invalid token") from e

    sub = payload.get("sub")
    if not isinstance(sub, str) or not sub:
        raise InvalidTokenError("missing or invalid sub claim")
    return sub
