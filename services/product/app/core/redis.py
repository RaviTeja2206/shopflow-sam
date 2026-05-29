"""
In-memory cache — replaces Redis for serverless Lambda deployment.

Why in-memory instead of ElastiCache for Lambda:
  - ElastiCache costs ~$12/month always-on (no scale-to-zero)
  - Lambda instances are short-lived — cache is per-instance, not shared
  - For a portfolio project with low traffic this is acceptable
  - Production: use ElastiCache or DynamoDB DAX for shared caching

Note: cache is lost when Lambda instance is recycled (typically after 15min idle)
This means occasional cache misses but never stale data.
"""
import json
import time
from typing import Any

_cache: dict[str, tuple[Any, float]] = {}  # key -> (value, expires_at)


class Cache:
    PREFIX = "shopflow"

    @staticmethod
    async def get(key: str) -> Any | None:
        full_key = f"{Cache.PREFIX}:{key}"
        entry = _cache.get(full_key)
        if entry is None:
            return None
        value, expires_at = entry
        if time.time() > expires_at:
            del _cache[full_key]
            return None
        return value

    @staticmethod
    async def set(key: str, value: Any, ttl: int = 60) -> None:
        full_key = f"{Cache.PREFIX}:{key}"
        _cache[full_key] = (value, time.time() + ttl)

    @staticmethod
    async def delete(key: str) -> None:
        full_key = f"{Cache.PREFIX}:{key}"
        _cache.pop(full_key, None)

    @staticmethod
    async def delete_pattern(pattern: str) -> None:
        prefix = f"{Cache.PREFIX}:{pattern.rstrip('*')}"
        keys_to_delete = [k for k in _cache if k.startswith(prefix)]
        for k in keys_to_delete:
            del _cache[k]


# Compatibility stubs — keep main.py working without changes
async def get_redis():
    return None


async def close_redis():
    pass
