import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum

from app.api.v1.router import router
from app.core.config import settings
from app.core.logging import get_logger, setup_logging
from app.core.sqs_handler import process_sqs_event

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    setup_logging()
    logger.info("starting", service=settings.service_name)
    yield
    logger.info("shutting down", service=settings.service_name)


app = FastAPI(
    title=f"ShopFlow — {settings.service_name}",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api/v1")


@app.get("/health")
async def health():
    return {"status": "ok", "service": settings.service_name}


# ── Lambda handlers ───────────────────────────────────────────

# HTTP handler — for API Gateway triggered invocations (health check)
http_handler = Mangum(app, lifespan="off")


async def _handle_sqs(event: dict, context) -> dict:
    """Process SQS batch — called when Lambda triggered by SQS."""
    return await process_sqs_event(event)


def handler(event: dict, context) -> dict:
    """
    Single Lambda entry point — routes to correct handler based on trigger.

    SQS trigger:          event has 'Records' with 'eventSource': 'aws:sqs'
    API Gateway trigger:  event has 'requestContext' with 'http'
    """
    if "Records" in event and event["Records"][0].get("eventSource") == "aws:sqs":
        # SQS event — process order notifications
        return asyncio.get_event_loop().run_until_complete(
            _handle_sqs(event, context)
        )
    # HTTP event — handle via FastAPI/Mangum (health check etc.)
    return http_handler(event, context)
