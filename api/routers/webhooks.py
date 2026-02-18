"""Webhook management endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from api.auth import verify_api_key
from api.db.database import get_db
from api.db.models import Webhook
from api.models import WebhookCreateRequest, WebhookResponse

router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])


@router.post("", response_model=WebhookResponse, status_code=201)
async def create_webhook(
    request: WebhookCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    webhook = Webhook(
        url=request.url,
        events=request.events,
        secret=request.secret,
        enabled=request.enabled,
    )
    db.add(webhook)
    db.commit()
    db.refresh(webhook)
    return webhook


@router.get("", response_model=List[WebhookResponse])
async def list_webhooks(
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    return db.query(Webhook).order_by(Webhook.created_at.desc()).all()


@router.get("/{webhook_id}", response_model=WebhookResponse)
async def get_webhook(
    webhook_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    webhook = db.query(Webhook).filter(Webhook.id == webhook_id).first()
    if not webhook:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return webhook


@router.delete("/{webhook_id}")
async def delete_webhook(
    webhook_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    webhook = db.query(Webhook).filter(Webhook.id == webhook_id).first()
    if not webhook:
        raise HTTPException(status_code=404, detail="Webhook not found")
    db.delete(webhook)
    db.commit()
    return {"status": "deleted", "id": webhook_id}
