from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends

from app.db.session import get_conn

router = APIRouter(tags=["health"])


@router.get("/")
async def root() -> dict[str, str]:
    return {"status": "ok", "service": "supplement-rec"}


@router.get("/health")
async def health(conn: Annotated[asyncpg.Connection, Depends(get_conn)]) -> dict[str, str]:
    one = await conn.fetchval("SELECT 1")
    return {"status": "healthy", "db": "up" if one == 1 else "down"}
