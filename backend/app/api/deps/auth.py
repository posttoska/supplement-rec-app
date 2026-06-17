"""FastAPI dependencies for bearer-token auth.

- `bearer_token` — extracts the raw token string from the Authorization header.
- `current_user` — required: raises 401 AUTH_REQUIRED if absent or invalid.
- `optional_current_user` — returns None for anonymous; never raises.

The 401 body shape matches PRD §18 and the frontend's `ApiErrorSchema`.
"""

from typing import Annotated

import asyncpg
from fastapi import Depends, Header, HTTPException, status

from app.auth.models import AuthUser
from app.auth.service import InvalidTokenError, get_user_from_token
from app.db.session import get_conn


def _extract_bearer(header_value: str | None) -> str | None:
    if not header_value:
        return None
    parts = header_value.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


async def bearer_token(authorization: Annotated[str | None, Header()] = None) -> str | None:
    return _extract_bearer(authorization)


async def current_user(
    token: Annotated[str | None, Depends(bearer_token)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AuthUser:
    if token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": {"code": "AUTH_REQUIRED", "message": "Authentication required."}},
        )
    try:
        return await get_user_from_token(conn, token)
    except InvalidTokenError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": {"code": "AUTH_REQUIRED", "message": str(e) or "Invalid token."}},
        ) from e


async def optional_current_user(
    token: Annotated[str | None, Depends(bearer_token)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AuthUser | None:
    if token is None:
        return None
    try:
        return await get_user_from_token(conn, token)
    except InvalidTokenError:
        return None


async def current_admin(
    user: Annotated[AuthUser, Depends(current_user)],
) -> AuthUser:
    """Require an authenticated user who is also an admin.
    Returns 403 if the caller is logged in but not an admin.
    """
    if not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "AUTH_REQUIRED",
                "message": "Administrator access required.",
            },
        )
    return user
