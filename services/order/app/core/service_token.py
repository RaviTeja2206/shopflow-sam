"""
Service-to-service JWT token for internal API calls.
The order service uses this to call the product service.
Signed with the same SECRET_KEY — product service validates it normally.
"""
import uuid
from datetime import datetime, timedelta, timezone

from jose import jwt

from app.core.config import settings

# Fixed UUID for order service identity — consistent across calls
ORDER_SERVICE_UUID = "00000000-0000-0000-0000-000000000001"


def create_service_token() -> str:
    """Generate a short-lived JWT for inter-service calls."""
    payload = {
        "sub": ORDER_SERVICE_UUID,
        "type": "access",
        "role": "user",
        "jti": str(uuid.uuid4()),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)
