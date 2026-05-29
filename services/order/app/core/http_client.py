import httpx
from app.core.logging import get_logger
from app.core.config import settings

logger = get_logger(__name__)

_client: httpx.AsyncClient | None = None


async def get_http_client() -> httpx.AsyncClient:
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(
            timeout=httpx.Timeout(5.0),
            limits=httpx.Limits(
                max_connections=100,
                max_keepalive_connections=20,
            ),
        )
    return _client


async def close_http_client():
    global _client
    if _client and not _client.is_closed:
        await _client.aclose()
        _client = None


async def get_product(product_id: str) -> dict | None:
    """
    Fetch product details from product service.
    Uses a service-to-service JWT token for authentication.
    """
    from app.core.service_token import create_service_token
    token = create_service_token()

    client = await get_http_client()
    try:
        response = await client.get(
            f"{settings.product_service_url}/api/v1/products/{product_id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        if response.status_code == 404:
            return None
        response.raise_for_status()
        return response.json()
    except httpx.TimeoutException:
        logger.error("product_service_timeout", product_id=product_id)
        raise
    except httpx.HTTPStatusError as e:
        logger.error("product_service_error", status=e.response.status_code)
        raise
