from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps.auth import optional_current_user
from app.api.schemas.survey import (
    CreateSessionRequest,
    CreateSessionResponse,
    GetSessionResponse,
    PatchSessionResponse,
    StepPatchUnion,
    session_to_out,
)
from app.auth.models import AuthUser
from app.db.queries.sessions import (
    associate_session_with_user,
    create_session,
    fetch_session,
    update_session_step,
)
from app.db.session import get_conn

router = APIRouter(prefix="/v1/survey-sessions", tags=["survey"])


@router.post("", response_model=CreateSessionResponse, status_code=status.HTTP_201_CREATED)
async def create(
    body: CreateSessionRequest,
    user: Annotated[AuthUser | None, Depends(optional_current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> CreateSessionResponse:
    s = await create_session(
        conn,
        user_id=user.user_id if user else None,
        entry_point=body.entry_point,
        locale=body.locale,
        timezone=body.timezone,
    )
    return CreateSessionResponse(session=session_to_out(s))


@router.get("/{session_id}", response_model=GetSessionResponse)
async def get(
    session_id: str,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> GetSessionResponse:
    s = await fetch_session(conn, session_id)
    if s is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SESSION_NOT_FOUND", "message": "We couldn't find that survey session."},
        )
    return GetSessionResponse(session=session_to_out(s))


@router.patch("/{session_id}", response_model=PatchSessionResponse)
async def patch(
    session_id: str,
    body: StepPatchUnion,
    user: Annotated[AuthUser | None, Depends(optional_current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> PatchSessionResponse:
    existing = await fetch_session(conn, session_id)
    if existing is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SESSION_NOT_FOUND", "message": "We couldn't find that survey session."},
        )

    # If the user logged in mid-survey, associate the session with them.
    if user is not None and existing.user_id != user.user_id:
        await associate_session_with_user(conn, session_id, user.user_id)

    patch_data = body.model_dump(exclude={"step"}, exclude_none=False)
    updated = await update_session_step(conn, session_id, body.step, patch_data)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SESSION_NOT_FOUND", "message": "We couldn't find that survey session."},
        )
    return PatchSessionResponse(session=session_to_out(updated))
