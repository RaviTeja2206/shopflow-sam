"""
SQS event publisher — replaces Kafka producer for AWS Lambda deployment.

Why SQS over Kafka for Lambda:
  - Kafka requires persistent connections (incompatible with Lambda)
  - SQS is serverless, no infrastructure to manage
  - Lambda natively integrates with SQS as event source
  - boto3 is available in Lambda runtime (no extra dependencies)

Topic → Queue mapping:
  order.created   → shopflow-order-events (standard queue)
  order.updated   → shopflow-order-events
  order.cancelled → shopflow-order-events

All events go to one queue with event_type field for routing.
Notification Lambda is triggered by this queue.
"""
import json

import aioboto3
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

# Topic constants — same names as Kafka version for compatibility
TOPIC_ORDER_CREATED   = "order.created"
TOPIC_ORDER_UPDATED   = "order.updated"
TOPIC_ORDER_CANCELLED = "order.cancelled"

_session = None


def _get_session():
    global _session
    if _session is None:
        _session = aioboto3.Session(region_name=settings.aws_region)
    return _session


async def publish(topic: str, event: dict, key: str | None = None) -> None:
    """
    Publish an event to SQS.
    Mirrors the Kafka publish() signature for drop-in replacement.
    key: ignored for SQS (used for Kafka partitioning only)
    """
    session = _get_session()
    async with session.client("sqs") as sqs:
        await sqs.send_message(
            QueueUrl=settings.sqs_order_events_url,
            MessageBody=json.dumps(event, default=str),
            MessageAttributes={
                "event_type": {
                    "DataType": "String",
                    "StringValue": topic,
                }
            },
        )
    logger.info(
        "sqs_event_published",
        topic=topic,
        event_type=event.get("event_type"),
        queue=settings.sqs_order_events_url,
    )
