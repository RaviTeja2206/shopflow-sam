"""
SQS event publisher — replaces Kafka producer for AWS Lambda deployment.
"""
import json

import aioboto3
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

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
    """Publish an event to SQS."""
    session = _get_session()
    try:
        async with session.client("sqs") as sqs:
            response = await sqs.send_message(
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
                message_id=response.get("MessageId"),
            )
    except Exception as e:
        logger.error(
            "sqs_publish_error",
            topic=topic,
            error=str(e),
            error_type=type(e).__name__,
        )
        raise
