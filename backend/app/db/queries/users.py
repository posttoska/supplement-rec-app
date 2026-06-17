import asyncpg

from app.db.ids import generate_user_id
from app.db.models import DbUser


class EmailAlreadyExistsError(Exception):
    """Raised when create_user hits a unique-violation on email."""


async def create_user(conn: asyncpg.Connection, email: str, password_hash: str) -> DbUser:
    user_id = generate_user_id()
    try:
        row = await conn.fetchrow(
            """
            INSERT INTO users (user_id, email, password_hash)
            VALUES ($1, $2, $3)
            RETURNING user_id, email, password_hash, created_at, is_admin, is_active
            """,
            user_id,
            email,
            password_hash,
        )
    except asyncpg.UniqueViolationError as e:
        raise EmailAlreadyExistsError(email) from e
    assert row is not None
    return DbUser(**dict(row))


async def fetch_user_by_email(conn: asyncpg.Connection, email: str) -> DbUser | None:
    row = await conn.fetchrow(
        "SELECT user_id, email, password_hash, created_at, is_admin, is_active FROM users WHERE email = $1",
        email,
    )
    return DbUser(**dict(row)) if row else None


async def fetch_user_by_id(conn: asyncpg.Connection, user_id: str) -> DbUser | None:
    row = await conn.fetchrow(
        "SELECT user_id, email, password_hash, created_at, is_admin, is_active FROM users WHERE user_id = $1",
        user_id,
    )
    return DbUser(**dict(row)) if row else None


async def update_password_hash(
    conn: asyncpg.Connection, user_id: str, new_hash: str
) -> None:
    await conn.execute(
        "UPDATE users SET password_hash = $2 WHERE user_id = $1",
        user_id,
        new_hash,
    )


async def update_user_email(
    conn: asyncpg.Connection, user_id: str, new_email: str
) -> DbUser:
    try:
        row = await conn.fetchrow(
            """
            UPDATE users SET email = $2
            WHERE user_id = $1
            RETURNING user_id, email, password_hash, created_at, is_admin, is_active
            """,
            user_id,
            new_email,
        )
    except asyncpg.UniqueViolationError as e:
        raise EmailAlreadyExistsError(new_email) from e
    assert row is not None
    return DbUser(**dict(row))
