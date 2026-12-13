from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.core.exceptions import register_exception_handlers
from app.core.middleware import RateLimitMiddleware, SecurityHeadersMiddleware
from app.routers import auth, bookings, host, listings, reviews, uploads, users, wishlists
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.resolved_upload_dir.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Production-grade Airbnb Web App Clone REST API (FastAPI + SQLite)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)

register_exception_handlers(app)

settings.resolved_upload_dir.mkdir(parents=True, exist_ok=True)
app.mount(
    "/uploads",
    StaticFiles(directory=str(settings.resolved_upload_dir)),
    name="uploads",
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(listings.router)
app.include_router(bookings.router)
app.include_router(reviews.router)
app.include_router(wishlists.router)
app.include_router(host.router)
app.include_router(uploads.router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict:
    return {"status": "ok", "service": settings.APP_NAME}
