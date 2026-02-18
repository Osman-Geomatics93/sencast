"""Job management endpoints."""


import asyncio
import os

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from api.auth import verify_api_key
from api.db.database import get_db, SessionLocal
from api.db.models import Job
from api.models import JobCreateRequest, JobResponse, JobListResponse
from api.services.job_service import (
    create_job, run_job_async, cancel_job,
    register_log_watcher, unregister_log_watcher, get_job_log,
)

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


@router.post("", response_model=JobResponse, status_code=201)
async def create_and_start_job(
    request: JobCreateRequest,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    try:
        job = create_job(db, request)
    except (FileNotFoundError, ValueError) as e:
        raise HTTPException(status_code=422, detail=str(e))
    # Start the job asynchronously
    asyncio.create_task(run_job_async(SessionLocal, job.id))
    db.refresh(job)
    return job


@router.get("", response_model=JobListResponse)
async def list_jobs(
    status: str = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    query = db.query(Job)
    if status:
        query = query.filter(Job.status == status)
    total = query.count()
    jobs = (
        query.order_by(Job.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return JobListResponse(
        jobs=[JobResponse.model_validate(j) for j in jobs],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.delete("/{job_id}")
async def delete_job(
    job_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status in ("running", "pending"):
        cancelled = cancel_job(db, job_id)
        if not cancelled:
            raise HTTPException(status_code=400, detail="Could not cancel job")
        return {"status": "cancelled", "job_id": job_id}
    return {"status": job.status, "job_id": job_id}


@router.get("/{job_id}/logs")
async def get_job_logs(
    job_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    log_content = get_job_log(job_id, job)
    return {"job_id": job_id, "logs": log_content}


@router.websocket("/{job_id}/logs/ws")
async def websocket_logs(websocket: WebSocket, job_id: str):
    await websocket.accept()

    # Send existing log content first
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            await websocket.close(code=4004, reason="Job not found")
            return

        # Send existing log lines
        if job.log_file and os.path.isfile(job.log_file):
            with open(job.log_file, "r") as f:
                for line in f:
                    await websocket.send_text(line)

        if job.status in ("completed", "failed", "cancelled"):
            await websocket.send_json({"type": "end", "status": job.status})
            await websocket.close()
            return
    finally:
        db.close()

    # Register for live updates
    queue = register_log_watcher(job_id)
    try:
        while True:
            line = await queue.get()
            if line is None:
                # Job finished
                db = SessionLocal()
                job = db.query(Job).filter(Job.id == job_id).first()
                status = job.status if job else "unknown"
                db.close()
                await websocket.send_json({"type": "end", "status": status})
                break
            await websocket.send_text(line)
    except WebSocketDisconnect:
        pass
    finally:
        unregister_log_watcher(job_id, queue)
