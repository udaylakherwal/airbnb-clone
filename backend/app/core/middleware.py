import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        return response


_RATE_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)


def reset_rate_limiter() -> None:
    _RATE_BUCKETS.clear()


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Lightweight sliding-window rate limiter for auth and upload endpoints."""

    PROTECTED_PREFIXES = ("/api/auth/login", "/api/auth/register", "/api/uploads")

    async def dispatch(self, request: Request, call_next) -> Response:
        if (
            not settings.RATE_LIMIT_ENABLED
            or request.method != "POST"
            or not any(request.url.path.startswith(p) for p in self.PROTECTED_PREFIXES)
        ):
            return await call_next(request)

        forwarded_for = request.headers.get("x-forwarded-for")
        client_ip = (
            forwarded_for.split(",")[0].strip()
            if forwarded_for
            else (request.client.host if request.client else "unknown")
        )
        key = f"{client_ip}:{request.url.path}"
        now = time.monotonic()
        window = 60.0
        bucket = _RATE_BUCKETS[key]

        while bucket and now - bucket[0] > window:
            bucket.popleft()

        if len(bucket) >= settings.RATE_LIMIT_PER_MINUTE:
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "Too many requests. Please wait a minute and try again.",
                    "code": "RATE_LIMITED",
                },
                headers={"Retry-After": "60"},
            )

        bucket.append(now)
        return await call_next(request)
