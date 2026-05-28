"""
DynamoDB-based JWT blocklist — replaces Redis for serverless deployment.

Table schema:
  PK: jti (token unique ID)
  TTL: expires_at (Unix timestamp) — DynamoDB auto-deletes expired items

Why DynamoDB over Redis for Lambda:
  - No persistent connections needed (Lambda is stateless)
  - Redis requires a VPC + ElastiCache (~$12/month always-on)
  - DynamoDB is serverless, scales to zero, free tier covers portfolio usage
  - TTL-based cleanup is automatic — no manual expiry management
"""
import time
from typing import Optional

import aioboto3
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_session = None


def _get_session():
    global _session
    if _session is None:
        _session = aioboto3.Session(region_name=settings.aws_region)
    return _session


async def blocklist_token(jti: str, ttl_seconds: int) -> None:
    """Add a JWT JTI to the blocklist with TTL."""
    expires_at = int(time.time()) + ttl_seconds
    session = _get_session()
    async with session.resource("dynamodb") as dynamodb:
        table = await dynamodb.Table(settings.dynamodb_blocklist_table)
        await table.put_item(
            Item={
                "jti": jti,
                "expires_at": expires_at,
                "blocked_at": int(time.time()),
            }
        )
    logger.info("token_blocklisted", jti=jti, ttl=ttl_seconds)


async def is_token_blocklisted(jti: str) -> bool:
    """Check if a JWT JTI is in the blocklist."""
    session = _get_session()
    async with session.resource("dynamodb") as dynamodb:
        table = await dynamodb.Table(settings.dynamodb_blocklist_table)
        response = await table.get_item(Key={"jti": jti})
        item = response.get("Item")
        if not item:
            return False
        # Double-check TTL in case DynamoDB hasn't deleted it yet
        # DynamoDB TTL deletion can lag up to 48 hours
        if item.get("expires_at", 0) < int(time.time()):
            return False
        return True
