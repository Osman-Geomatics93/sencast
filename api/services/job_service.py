"""Job execution service — runs Sencast via subprocess."""
from __future__ import annotations

import asyncio
import json
import os
import signal
import subprocess
import sys
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from api.config import settings
from api.db.models import Job
from api.models import JobCreateRequest
from api.services.param_builder import build_params_file

# Track running subprocesses by job ID
_running_processes: dict[str, subprocess.Popen] = {}
# Track active log watchers per job ID
_log_watchers: dict[str, list[asyncio.Queue]] = {}


def create_job(db: Session, request: JobCreateRequest) -> Job:
    """Create a new job record and generate its INI parameter file."""
    job = Job(
        sensor=request.sensor,
        start_date=request.start_date,
        end_date=request.end_date,
        wkt_name=request.wkt_name,
        resolution=request.resolution,
        processors=request.processors,
        adapters=request.adapters,
        processor_config=request.processor_config,
        adapter_config=request.adapter_config,
        general_config=request.general_config,
        env_file=request.env_file or settings.env_file_path or None,
        status="pending",
    )
    db.add(job)
    db.flush()  # Get the ID

    # Build the INI file
    params_file = build_params_file(request, job.id)
    job.params_file = params_file

    db.commit()
    db.refresh(job)
    return job


def start_job(db: Session, job_id: str):
    """Launch a subprocess for the given job."""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise ValueError(f"Job {job_id} not found")
    if job.status not in ("pending",):
        raise ValueError(f"Job {job_id} is not pending (status: {job.status})")

    main_py = os.path.join(settings.sencast_root, "main.py")
    python_exe = settings.python_path
    cmd = [python_exe, "-u", main_py, "-p", job.params_file]
    if job.env_file:
        cmd.extend(["-e", job.env_file])

    # Log file for this job
    log_dir = os.path.join(settings.jobs_path, "logs")
    os.makedirs(log_dir, exist_ok=True)
    log_file = os.path.join(log_dir, f"job_{job_id}.log")
    job.log_file = log_file

    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        cwd=settings.sencast_root,
        bufsize=1,
        text=True,
    )

    job.status = "running"
    job.started_at = datetime.now(timezone.utc)
    job.pid = proc.pid
    db.commit()

    _running_processes[job_id] = proc
    return proc, log_file


async def run_job_async(db_factory, job_id: str):
    """Run a job's subprocess and capture output asynchronously."""
    from api.db.database import SessionLocal

    db = db_factory()
    try:
        proc, log_file = start_job(db, job_id)
    except Exception as e:
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            job.status = "failed"
            job.error = str(e)
            job.completed_at = datetime.now(timezone.utc)
            db.commit()
        db.close()
        return
    db.close()

    # Stream output to log file and notify watchers
    try:
        with open(log_file, "w") as lf:
            while True:
                line = await asyncio.get_event_loop().run_in_executor(
                    None, proc.stdout.readline
                )
                if not line and proc.poll() is not None:
                    break
                if line:
                    lf.write(line)
                    lf.flush()
                    # Notify any WebSocket watchers
                    if job_id in _log_watchers:
                        for queue in _log_watchers[job_id]:
                            await queue.put(line)
    except Exception:
        pass

    returncode = proc.wait()
    _running_processes.pop(job_id, None)

    # Signal end to watchers
    if job_id in _log_watchers:
        for queue in _log_watchers[job_id]:
            await queue.put(None)

    # Update job status
    db = db_factory()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            if job.status == "cancelled":
                pass  # Already cancelled
            elif returncode == 0:
                job.status = "completed"
            else:
                job.status = "failed"
                job.error = f"Process exited with code {returncode}"
            job.completed_at = datetime.now(timezone.utc)

            # Try to parse summary from log
            job.summary = _parse_summary_from_log(log_file)
            db.commit()
    finally:
        db.close()

    # Fire webhooks
    try:
        from api.services.webhook_service import fire_webhooks
        db = db_factory()
        job = db.query(Job).filter(Job.id == job_id).first()
        if job:
            event = f"job.{job.status}"
            await fire_webhooks(db, event, job)
        db.close()
    except Exception:
        pass


def cancel_job(db: Session, job_id: str) -> bool:
    """Cancel a running job by terminating its subprocess."""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise ValueError(f"Job {job_id} not found")

    if job.status == "running" and job_id in _running_processes:
        proc = _running_processes[job_id]
        try:
            if sys.platform == "win32":
                proc.terminate()
            else:
                os.kill(proc.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
        job.status = "cancelled"
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
        _running_processes.pop(job_id, None)
        return True
    elif job.status == "pending":
        job.status = "cancelled"
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
        return True
    return False


def register_log_watcher(job_id: str) -> asyncio.Queue:
    """Register a new log watcher queue for a job."""
    if job_id not in _log_watchers:
        _log_watchers[job_id] = []
    queue = asyncio.Queue()
    _log_watchers[job_id].append(queue)
    return queue


def unregister_log_watcher(job_id: str, queue: asyncio.Queue):
    """Remove a log watcher queue."""
    if job_id in _log_watchers:
        _log_watchers[job_id] = [q for q in _log_watchers[job_id] if q is not queue]
        if not _log_watchers[job_id]:
            del _log_watchers[job_id]


def get_job_log(job_id: str, job: Job) -> str:
    """Read the log file for a completed/running job."""
    if job.log_file and os.path.isfile(job.log_file):
        with open(job.log_file, "r") as f:
            return f.read()
    return ""


def _parse_summary_from_log(log_file: str) -> list[dict] | None:
    """Attempt to extract summary from log output.

    Sencast prints summary at the end. We parse it from the log file.
    """
    if not os.path.isfile(log_file):
        return None
    try:
        with open(log_file, "r") as f:
            content = f.read()
        # Look for JSON summary if present
        if '"group"' in content and '"status"' in content:
            # Try to find summary JSON blocks
            lines = content.split("\n")
            summary_items = []
            for line in lines:
                if '{"group"' in line:
                    try:
                        start = line.index("{")
                        item = json.loads(line[start:])
                        summary_items.append(item)
                    except (json.JSONDecodeError, ValueError):
                        pass
            if summary_items:
                return summary_items
    except Exception:
        pass
    return None
