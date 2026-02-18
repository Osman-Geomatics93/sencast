"""Webhook dispatch service with HMAC signing."""
from __future__ import annotations


import hashlib
import hmac
import json
import logging
from datetime import datetime, timezone

import httpx
from sqlalchemy.orm import Session

from api.config import settings
from api.db.models import Webhook, Job

logger = logging.getLogger(__name__)


def _sign_payload(payload: str, secret: str) -> str:
    """Generate HMAC-SHA256 signature for a payload."""
    return hmac.new(
        secret.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _build_payload(event: str, job: Job) -> dict:
    """Build the webhook payload."""
    return {
        "event": event,
        "job_id": job.id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "data": {
            "status": job.status,
            "sensor": job.sensor,
            "start_date": job.start_date,
            "end_date": job.end_date,
            "wkt_name": job.wkt_name,
            "summary": job.summary,
            "error": job.error,
        },
    }


async def fire_webhooks(db: Session, event: str, job: Job):
    """Send webhook notifications for an event."""
    webhooks = (
        db.query(Webhook)
        .filter(Webhook.enabled == True)
        .all()
    )

    for webhook in webhooks:
        if event not in webhook.events:
            continue
        await _send_webhook(db, webhook, event, job)


async def _send_webhook(db: Session, webhook: Webhook, event: str, job: Job):
    """Send a single webhook notification."""
    payload = _build_payload(event, job)
    payload_json = json.dumps(payload)

    headers = {
        "Content-Type": "application/json",
        "X-Sencast-Event": event,
    }

    if webhook.secret:
        signature = _sign_payload(payload_json, webhook.secret)
        headers["X-Sencast-Signature"] = f"sha256={signature}"

    try:
        async with httpx.AsyncClient(timeout=settings.webhook_timeout) as client:
            response = await client.post(
                webhook.url,
                content=payload_json,
                headers=headers,
            )
            if response.status_code >= 400:
                logger.warning(
                    f"Webhook {webhook.id} returned {response.status_code} for event {event}"
                )
                webhook.failure_count += 1
            else:
                webhook.failure_count = 0
    except Exception as e:
        logger.error(f"Webhook {webhook.id} failed: {e}")
        webhook.failure_count += 1

    # Auto-disable after too many failures
    if webhook.failure_count >= settings.webhook_max_failures:
        webhook.enabled = False
        logger.warning(f"Webhook {webhook.id} disabled after {webhook.failure_count} failures")

    db.commit()
