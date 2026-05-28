"""
SQS event handler — replaces Kafka consumer for AWS Lambda deployment.

How it works:
  - Lambda is triggered by SQS (event source mapping in SAM template)
  - Each SQS message = one order event
  - Lambda processes the batch and returns
  - No persistent consumer loop needed (Lambda handles polling)

This is fundamentally different from Kafka:
  Kafka: long-running process polls continuously
  SQS:   Lambda invoked per batch, processes, exits
"""
import json
from app.core.logging import get_logger
from app.services.notification_service import handle_order_event

logger = get_logger(__name__)


async def process_sqs_event(event: dict) -> dict:
    """
    Entry point for SQS-triggered Lambda invocations.
    Called by the Lambda handler in main.py.

    event: the raw Lambda event from SQS trigger
    Returns: batch item failures for partial batch failure handling
    """
    records = event.get("Records", [])
    batch_item_failures = []

    for record in records:
        message_id = record.get("messageId", "unknown")
        try:
            body = json.loads(record["body"])
            event_type = body.get("event_type", "unknown")

            logger.info(
                "sqs_message_received",
                message_id=message_id,
                event_type=event_type,
            )

            await handle_order_event(body)

        except Exception as e:
            logger.error(
                "sqs_message_processing_failed",
                message_id=message_id,
                error=str(e),
            )
            # Report failure — SQS will retry this message
            batch_item_failures.append({"itemIdentifier": message_id})

    return {"batchItemFailures": batch_item_failures}
