"""Optional Redis cache for service listings.

If REDIS_URL is empty or Redis is unreachable, every call is a no-op so the
app keeps working without Redis. Invalidation uses a "version" key: bumping it
makes every previously cached listing key unreachable (they expire via TTL).
"""
import json
import logging
from typing import Any

from app.core.config import settings

logger = logging.getLogger("app.cache")

_client = None
_VERSION_KEY = "services:version"

if settings.REDIS_URL:
    try:
        import redis

        _client = redis.Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=1)
        _client.ping()
        logger.info("Redis cache enabled")
    except Exception as exc:  # pragma: no cover - depends on environment
        logger.warning("Redis unavailable, caching disabled: %s", exc)
        _client = None


def _version() -> str:
    return _client.get(_VERSION_KEY) or "0"  # type: ignore[union-attr]


def make_key(params: dict[str, Any]) -> str:
    parts = "&".join(f"{k}={params[k]}" for k in sorted(params))
    return f"services:list:v{_version()}:{parts}" if _client else ""


def get_json(key: str) -> Any | None:
    if not _client or not key:
        return None
    try:
        raw = _client.get(key)
        return json.loads(raw) if raw else None
    except Exception as exc:  # pragma: no cover
        logger.warning("Cache read failed: %s", exc)
        return None


def set_json(key: str, value: Any) -> None:
    if not _client or not key:
        return
    try:
        _client.setex(key, settings.SERVICE_CACHE_TTL_SECONDS, json.dumps(value, default=str))
    except Exception as exc:  # pragma: no cover
        logger.warning("Cache write failed: %s", exc)


def invalidate_services() -> None:
    if not _client:
        return
    try:
        _client.incr(_VERSION_KEY)
    except Exception as exc:  # pragma: no cover
        logger.warning("Cache invalidation failed: %s", exc)