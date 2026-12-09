from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import admin, auth, users, services, bookings
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import RequestLoggingMiddleware, setup_logging

setup_logging()


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version="1.0.0",
        description="Service Booking & Order Management System API. "
        "Use **Authorize** with an email/password to try protected endpoints.",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # Middleware: the LAST one added is the OUTERMOST (runs first)
    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_exception_handlers(app)

    # All versioned API routes live under /api/v1
    api = APIRouter(prefix=settings.API_PREFIX)
    for module in (admin, auth, users, services, bookings):
        api.include_router(module.router)
    app.include_router(api)

    @app.get("/health", tags=["Health"])
    def health():
        return {"status": "ok"}

    return app


app = create_app()