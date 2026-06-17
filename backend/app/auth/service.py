"""High-level auth flows. Combines argon2, JWT, and the `users` query module.

Route handlers call into these three functions and never reach for the
lower-level password / token modules directly.
"""

import asyncpg

from app.auth.models import AuthUser
from app.auth.passwords import hash_password, verify_password
from app.auth.tokens import InvalidTokenError, decode_access_token, issue_access_token
from app.db.queries.users import (
    EmailAlreadyExistsError,
    create_user,
    fetch_user_by_email,
    fetch_user_by_id,
    update_password_hash,
    update_user_email,
)


class InvalidCredentialsError(Exception):
    """Raised when login can't find the email or the password doesn't match.
    Same exception for both cases on purpose — never leak which one failed.
    """


class CurrentPasswordIncorrectError(Exception):
    """Raised when change-password is called with a wrong current_password."""


__all__ = [
    "EmailAlreadyExistsError",
    "InvalidCredentialsError",
    "InvalidTokenError",
    "CurrentPasswordIncorrectError",
    "signup",
    "login",
    "get_user_from_token",
    "change_password",
    "update_email",
]


async def signup(
    conn: asyncpg.Connection, email: str, password: str
) -> tuple[str, AuthUser]:
    """Create a user, return `(access_token, AuthUser)`.
    Raises `EmailAlreadyExistsError` on duplicate email.
    """
    pwd_hash = hash_password(password)
    user = await create_user(conn, email, pwd_hash)
    token = issue_access_token(user.user_id)
    return token, AuthUser(
        user_id=user.user_id, email=user.email, is_admin=user.is_admin
    )


async def login(
    conn: asyncpg.Connection, email: str, password: str
) -> tuple[str, AuthUser]:
    """Verify credentials and mint a token. Raises `InvalidCredentialsError`."""
    user = await fetch_user_by_email(conn, email)
    if user is None:
        raise InvalidCredentialsError()
    if not verify_password(user.password_hash, password):
        raise InvalidCredentialsError()
    if not user.is_active:
        raise InvalidCredentialsError()
    token = issue_access_token(user.user_id)
    return token, AuthUser(
        user_id=user.user_id, email=user.email, is_admin=user.is_admin
    )


async def get_user_from_token(conn: asyncpg.Connection, token: str) -> AuthUser:
    """Decode + verify the bearer token and load the underlying user.
    Raises `InvalidTokenError` if the token is bad, the user no longer exists,
    or the account has been deactivated.
    """
    user_id = decode_access_token(token)
    user = await fetch_user_by_id(conn, user_id)
    if user is None:
        raise InvalidTokenError("user no longer exists")
    if not user.is_active:
        raise InvalidTokenError("account is deactivated")
    return AuthUser(
        user_id=user.user_id, email=user.email, is_admin=user.is_admin
    )


async def change_password(
    conn: asyncpg.Connection,
    user_id: str,
    current_password: str,
    new_password: str,
) -> None:
    """Verify the current password and replace it with a new argon2id hash."""
    user = await fetch_user_by_id(conn, user_id)
    if user is None:
        raise InvalidCredentialsError()
    if not verify_password(user.password_hash, current_password):
        raise CurrentPasswordIncorrectError()
    new_hash = hash_password(new_password)
    await update_password_hash(conn, user_id, new_hash)


async def update_email(
    conn: asyncpg.Connection, user_id: str, new_email: str
) -> AuthUser:
    """Change the user's email. Raises EmailAlreadyExistsError on conflict."""
    user = await update_user_email(conn, user_id, new_email)
    return AuthUser(
        user_id=user.user_id, email=user.email, is_admin=user.is_admin
    )
