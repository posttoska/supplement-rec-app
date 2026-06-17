"""Maps Pydantic validation errors and HTTPExceptions to the locked envelope
shape from frontend/src/lib/schemas/error.ts. Registered onto the FastAPI app
in main.py.
"""

from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

# PRD §18 codes the validation handler can emit.
_KNOWN_CODES: set[str] = {
    "REQUIRED",
    "ENUM_INVALID",
    "RANGE",
    "TYPE_INVALID",
    "MUTEX_VIOLATION",
    "MAX_SELECTIONS_EXCEEDED",
    "DUPLICATE_WITH_PRIMARY",
    "GUARDIAN_CONFIRM_REQUIRED",
    "TEXT_LENGTH_OUT_OF_RANGE",
}

_HUMAN_MESSAGES: dict[str, str] = {
    "REQUIRED": "This field is required.",
    "ENUM_INVALID": "Please pick a valid option.",
    "RANGE": "Value is outside the allowed range.",
    "TYPE_INVALID": "That value isn't the right type.",
    "MUTEX_VIOLATION": "Those options can't be combined.",
    "MAX_SELECTIONS_EXCEEDED": "You've selected too many options.",
    "DUPLICATE_WITH_PRIMARY": "Secondary goals can't repeat your primary goal.",
    "GUARDIAN_CONFIRM_REQUIRED": "Please confirm you're a parent or legal guardian.",
    "TEXT_LENGTH_OUT_OF_RANGE": "Please keep this between 3 and 80 characters.",
}


def _classify(err: dict[str, Any]) -> tuple[str, str, str | None]:
    """Returns (code, message, field_override). field_override comes from
    cross-field validators that raise `ValueError("CODE:field_name")`."""
    t = err["type"]
    msg = err.get("msg", "")

    if t == "value_error":
        clean = msg.removeprefix("Value error, ")
        if ":" in clean:
            head, field = clean.split(":", 1)
            head = head.strip()
            field = field.strip()
            if head in _KNOWN_CODES:
                return head, _HUMAN_MESSAGES.get(head, clean), field
        head = clean.strip()
        if head in _KNOWN_CODES:
            return head, _HUMAN_MESSAGES.get(head, clean), None
        return "TYPE_INVALID", clean or "Invalid value.", None

    if t == "missing":
        return "REQUIRED", _HUMAN_MESSAGES["REQUIRED"], None
    if t in ("enum", "literal_error"):
        return "ENUM_INVALID", _HUMAN_MESSAGES["ENUM_INVALID"], None
    if t.startswith("greater_than") or t.startswith("less_than"):
        return "RANGE", _HUMAN_MESSAGES["RANGE"], None
    if t in ("int_parsing", "float_parsing", "bool_parsing", "string_type",
             "bool_type", "int_type", "float_type", "list_type"):
        return "TYPE_INVALID", _HUMAN_MESSAGES["TYPE_INVALID"], None
    if t in ("string_too_short", "string_too_long"):
        return "TEXT_LENGTH_OUT_OF_RANGE", _HUMAN_MESSAGES["TEXT_LENGTH_OUT_OF_RANGE"], None
    if t in ("too_long", "list_too_long", "set_too_long"):
        return "MAX_SELECTIONS_EXCEEDED", _HUMAN_MESSAGES["MAX_SELECTIONS_EXCEEDED"], None
    if t in ("too_short", "list_too_short", "set_too_short"):
        return "REQUIRED", "At least one item is required.", None
    return "TYPE_INVALID", msg or _HUMAN_MESSAGES["TYPE_INVALID"], None


def _field_from_loc(loc: tuple[Any, ...], override: str | None) -> str:
    if override:
        return override
    parts: list[str] = []
    for x in loc:
        if x in ("body", "query", "path"):
            continue
        parts.append(str(x))
    return ".".join(parts) if parts else "<root>"


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        errors = []
        for raw in exc.errors():
            code, message, override = _classify(raw)
            errors.append({
                "field": _field_from_loc(tuple(raw.get("loc", ())), override),
                "code": code,
                "message": message,
            })
        body: dict[str, Any] = {"validation": {"is_valid": False, "errors": errors}}
        # PATCH /v1/survey-sessions/{id} echoes session_id at top level (PRD §14.2)
        session_id = request.path_params.get("session_id") if request.path_params else None
        if session_id:
            body["session_id"] = session_id
        return JSONResponse(status_code=422, content=body)

    @app.exception_handler(HTTPException)
    async def _http_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        detail = exc.detail
        # Pass through already-shaped envelopes
        if isinstance(detail, dict):
            if "error" in detail or "validation" in detail or "results_preview" in detail:
                return JSONResponse(status_code=exc.status_code, content=detail)
            # Inner error body — wrap it
            if "code" in detail and "message" in detail:
                return JSONResponse(
                    status_code=exc.status_code,
                    content={"error": {"code": detail["code"], "message": detail["message"]}},
                )
            return JSONResponse(
                status_code=exc.status_code,
                content={"error": {"code": "INTERNAL_ERROR", "message": str(detail)}},
            )
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": "INTERNAL_ERROR", "message": str(detail)}},
        )
