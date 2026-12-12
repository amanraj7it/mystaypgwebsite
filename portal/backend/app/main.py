from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.database import close_mongo_connection, connect_to_mongo, get_database
from app.core.responses import error_response, success_response
from app.routers import (
    audit_logs,
    auth,
    complaints,
    dashboard,
    documents,
    expenses,
    food_menu,
    invoices,
    leaves,
    maintenance,
    managers,
    notices,
    payments,
    properties,
    reports,
    rooms,
    students,
    tenancies,
    visitors,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    try:
        await connect_to_mongo()
    except Exception as exc:
        print(f"[StayEase] Warning: MongoDB connection deferred ({exc})")
    yield
    await close_mongo_connection()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content=error_response(message=str(exc.detail)),
        )

    api_prefix = "/api/v1"

    @app.get(f"{api_prefix}/health", tags=["Health"])
    async def health_check():
        db_status = "connected"
        try:
            db = get_database()
            await db.command("ping")
        except Exception:
            db_status = "disconnected"
        return success_response(
            data={"status": "ok", "database": settings.mongodb_db_name, "db_connection": db_status},
            message="StayEase API is running",
        )

    for r in (
        auth.router,
        properties.router,
        managers.router,
        rooms.router,
        students.router,
        tenancies.router,
        invoices.router,
        payments.router,
        complaints.router,
        food_menu.router,
        notices.router,
        documents.router,
        expenses.router,
        leaves.router,
        visitors.router,
        maintenance.router,
        reports.router,
        dashboard.router,
        audit_logs.router,
    ):
        app.include_router(r, prefix=api_prefix)

    return app


app = create_app()
