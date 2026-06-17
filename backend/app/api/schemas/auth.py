"""Auth request/response — mirrors frontend/src/lib/schemas/auth.ts."""

import re

from pydantic import BaseModel, ConfigDict, Field, field_validator

_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class AuthRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def _validate_email(cls, v: str) -> str:
        v = v.strip()
        if not _EMAIL_RE.match(v):
            raise ValueError("ENUM_INVALID:email")
        return v.lower()


class AuthUserOut(BaseModel):
    user_id: str
    email: str
    is_admin: bool = False


class AuthResponse(BaseModel):
    access_token: str
    user: AuthUserOut


class LogoutResponse(BaseModel):
    ok: bool = True


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def _validate_new_password(cls, v: str) -> str:
        if not any(c.isupper() for c in v):
            raise ValueError("RANGE:new_password")
        if not any(c.isdigit() for c in v):
            raise ValueError("RANGE:new_password")
        return v


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str

    @field_validator("email")
    @classmethod
    def _validate_email(cls, v: str) -> str:
        v = v.strip()
        if not _EMAIL_RE.match(v):
            raise ValueError("ENUM_INVALID:email")
        return v.lower()


class SimpleOkResponse(BaseModel):
    ok: bool = True
