from pydantic import BaseModel, ConfigDict


class AuthUser(BaseModel):
    """Authenticated principal injected into route handlers via `current_user`.
    Carries only the safe-to-leak fields — never the password hash. The DB
    layer's `DbUser` is the row-level type and stays inside `app/db/`.
    """
    model_config = ConfigDict(frozen=True, extra="forbid")

    user_id: str
    email: str
    is_admin: bool = False
