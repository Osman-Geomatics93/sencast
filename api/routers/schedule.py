"""Schedule management endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from api.auth import verify_api_key
from api.db.database import get_db
from api.db.models import Schedule
from api.models import ScheduleCreateRequest, ScheduleResponse

router = APIRouter(prefix="/api/schedule", tags=["schedule"])


@router.post("", response_model=ScheduleResponse, status_code=201)
async def create_schedule(
    request: ScheduleCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    schedule = Schedule(
        name=request.name,
        cron_expression=request.cron_expression,
        enabled=request.enabled,
        job_template=request.job_template.model_dump(),
        lookback_days=request.lookback_days,
        auto_date=request.auto_date,
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)

    # Register with scheduler
    from api.services.scheduler import add_schedule
    add_schedule(schedule)

    return schedule


@router.get("", response_model=List[ScheduleResponse])
async def list_schedules(
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    return db.query(Schedule).order_by(Schedule.created_at.desc()).all()


@router.get("/{schedule_id}", response_model=ScheduleResponse)
async def get_schedule(
    schedule_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return schedule


@router.put("/{schedule_id}", response_model=ScheduleResponse)
async def update_schedule(
    schedule_id: str,
    request: ScheduleCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")

    schedule.name = request.name
    schedule.cron_expression = request.cron_expression
    schedule.enabled = request.enabled
    schedule.job_template = request.job_template.model_dump()
    schedule.lookback_days = request.lookback_days
    schedule.auto_date = request.auto_date
    db.commit()
    db.refresh(schedule)

    # Update scheduler
    from api.services.scheduler import update_schedule
    update_schedule(schedule)

    return schedule


@router.delete("/{schedule_id}")
async def delete_schedule(
    schedule_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")

    # Remove from scheduler
    from api.services.scheduler import remove_schedule
    remove_schedule(schedule_id)

    db.delete(schedule)
    db.commit()
    return {"status": "deleted", "id": schedule_id}
