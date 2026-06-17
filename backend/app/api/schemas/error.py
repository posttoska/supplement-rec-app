"""HTTP error envelopes — mirrors frontend/src/lib/schemas/error.ts."""

from typing import Literal

from pydantic import BaseModel


class ErrorBody(BaseModel):
    code: str
    message: str


class ErrorEnvelope(BaseModel):
    """Standard error: {"error": {"code": "...", "message": "..."}}."""
    error: ErrorBody


class ValidationErrorEntry(BaseModel):
    field: str
    code: str
    message: str


class ValidationFailureBody(BaseModel):
    is_valid: Literal[False] = False
    errors: list[ValidationErrorEntry]


class ValidationEnvelope(BaseModel):
    """422 body. `session_id` is included when the route is PATCH /v1/survey-sessions/{id}."""
    session_id: str | None = None
    validation: ValidationFailureBody


class ValidationOk(BaseModel):
    is_valid: Literal[True] = True
    errors: list[str] = []
