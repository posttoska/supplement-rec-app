import secrets


def generate_user_id() -> str:
    return f"usr_{secrets.token_urlsafe(12)}"


def generate_session_id() -> str:
    return f"ssn_{secrets.token_urlsafe(12)}"


def generate_recommendation_id() -> str:
    return f"rec_{secrets.token_urlsafe(12)}"
