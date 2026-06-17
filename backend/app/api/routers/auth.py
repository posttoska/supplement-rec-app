from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps.auth import current_user
from app.api.schemas.auth import (
    AuthRequest,
    AuthResponse,
    AuthUserOut,
    ChangePasswordRequest,
    LogoutResponse,
    SimpleOkResponse,
    UpdateProfileRequest,
)
from app.auth import service
from app.auth.models import AuthUser
from app.db.session import get_conn

router = APIRouter(prefix="/v1/auth", tags=["auth"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def signup(
    body: AuthRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AuthResponse:
    try:
        token, user = await service.signup(conn, body.email, body.password)
    except service.EmailAlreadyExistsError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "INVALID_CREDENTIALS", "message": "An account with this email already exists."},
        ) from e
    return AuthResponse(
        access_token=token,
        user=AuthUserOut(user_id=user.user_id, email=user.email, is_admin=user.is_admin),
    )


@router.post("/login", response_model=AuthResponse)
async def login(
    body: AuthRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AuthResponse:
    try:
        token, user = await service.login(conn, body.email, body.password)
    except service.InvalidCredentialsError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "INVALID_CREDENTIALS", "message": "Email or password is incorrect."},
        ) from e
    return AuthResponse(
        access_token=token,
        user=AuthUserOut(user_id=user.user_id, email=user.email, is_admin=user.is_admin),
    )


@router.post("/logout", response_model=LogoutResponse)
async def logout(
    _user: Annotated[AuthUser, Depends(current_user)],
) -> LogoutResponse:
    # JWTs are stateless — the client just discards the token. Server is a no-op.
    return LogoutResponse(ok=True)


@router.get("/me", response_model=AuthUserOut)
async def get_me(
    user: Annotated[AuthUser, Depends(current_user)],
) -> AuthUserOut:
    return AuthUserOut(user_id=user.user_id, email=user.email, is_admin=user.is_admin)


@router.patch("/me", response_model=AuthUserOut)
async def update_me(
    body: UpdateProfileRequest,
    user: Annotated[AuthUser, Depends(current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> AuthUserOut:
    try:
        updated = await service.update_email(conn, user.user_id, body.email)
    except service.EmailAlreadyExistsError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "An account with this email already exists.",
            },
        ) from e
    return AuthUserOut(user_id=updated.user_id, email=updated.email, is_admin=updated.is_admin)


@router.post("/change-password", response_model=SimpleOkResponse)
async def change_password(
    body: ChangePasswordRequest,
    user: Annotated[AuthUser, Depends(current_user)],
    conn: Annotated[asyncpg.Connection, Depends(get_conn)],
) -> SimpleOkResponse:
    try:
        await service.change_password(
            conn,
            user.user_id,
            body.current_password,
            body.new_password,
        )
    except service.CurrentPasswordIncorrectError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Current password is incorrect.",
            },
        ) from e
    return SimpleOkResponse(ok=True)
