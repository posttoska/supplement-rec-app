from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.error_handler import register_error_handlers
from app.api.routers import (
    admin as admin_router,
)
from app.api.routers import (
    auth as auth_router,
)
from app.api.routers import (
    categories as categories_router,
)
from app.api.routers import (
    compute as compute_router,
)
from app.api.routers import (
    health as health_router,
)
from app.api.routers import (
    products as products_router,
)
from app.api.routers import (
    recommendations as recommendations_router,
)
from app.api.routers import (
    survey_sessions as survey_router,
)
from app.db.pool import close_pool, open_pool
from app.settings import settings


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    await open_pool()
    yield
    await close_pool()


app = FastAPI(title="Supplement Recommendation API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID"],
)

register_error_handlers(app)

app.include_router(health_router.router)
app.include_router(auth_router.router)
app.include_router(survey_router.router)
app.include_router(compute_router.router)
app.include_router(recommendations_router.router)
app.include_router(products_router.router)
app.include_router(categories_router.router)
app.include_router(admin_router.router)
