"""APScheduler integration for recurring jobs."""
from __future__ import annotations


import asyncio
import logging
from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from api.config import settings

logger = logging.getLogger(__name__)

_scheduler: AsyncIOScheduler | None = None


def start_scheduler():
    """Initialize and start the APScheduler."""
    global _scheduler
    _scheduler = AsyncIOScheduler()
    _scheduler.start()

    # Load existing schedules from DB
    from api.db.database import SessionLocal
    from api.db.models import Schedule

    db = SessionLocal()
    try:
        schedules = db.query(Schedule).filter(Schedule.enabled == True).all()
        for sched in schedules:
            _add_job(sched)
    finally:
        db.close()


def stop_scheduler():
    """Shutdown the scheduler."""
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        _scheduler = None


def add_schedule(schedule):
    """Add a new schedule to the running scheduler."""
    if _scheduler and schedule.enabled:
        _add_job(schedule)


def update_schedule(schedule):
    """Update an existing schedule."""
    remove_schedule(schedule.id)
    if schedule.enabled:
        add_schedule(schedule)


def remove_schedule(schedule_id: str):
    """Remove a schedule from the running scheduler."""
    if _scheduler:
        job_id = f"schedule_{schedule_id}"
        if _scheduler.get_job(job_id):
            _scheduler.remove_job(job_id)


def _add_job(schedule):
    """Add a job to APScheduler from a Schedule DB record."""
    if not _scheduler:
        return
    try:
        parts = schedule.cron_expression.split()
        if len(parts) == 5:
            trigger = CronTrigger(
                minute=parts[0],
                hour=parts[1],
                day=parts[2],
                month=parts[3],
                day_of_week=parts[4],
            )
        else:
            logger.warning(f"Invalid cron expression: {schedule.cron_expression}")
            return

        _scheduler.add_job(
            _execute_schedule,
            trigger=trigger,
            id=f"schedule_{schedule.id}",
            args=[schedule.id],
            replace_existing=True,
        )
    except Exception as e:
        logger.error(f"Failed to add schedule {schedule.id}: {e}")


async def _execute_schedule(schedule_id: str):
    """Execute a scheduled job."""
    from api.db.database import SessionLocal
    from api.db.models import Schedule
    from api.models import JobCreateRequest
    from api.services.job_service import create_job, run_job_async

    db = SessionLocal()
    try:
        schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
        if not schedule or not schedule.enabled:
            return

        # Build job request from template
        template = schedule.job_template.copy()

        # Auto-update dates if enabled
        if schedule.auto_date:
            now = datetime.now(timezone.utc)
            start = now - timedelta(days=schedule.lookback_days)
            template["start_date"] = start.strftime("%Y-%m-%dT00:00:00.000Z")
            template["end_date"] = now.strftime("%Y-%m-%dT23:59:59.999Z")

        request = JobCreateRequest(**template)
        job = create_job(db, request)

        # Update schedule tracking
        schedule.last_run_at = datetime.now(timezone.utc)
        db.commit()

        # Run the job
        await run_job_async(SessionLocal, job.id)
    except Exception as e:
        logger.error(f"Scheduled job execution failed for {schedule_id}: {e}")
    finally:
        db.close()
