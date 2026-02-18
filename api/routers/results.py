"""Result file browsing and download endpoints."""

import os
import mimetypes
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from api.auth import verify_api_key
from api.config import settings
from api.db.database import get_db
from api.db.models import Job
from api.models import JobResults, ResultFile

router = APIRouter(prefix="/api/results", tags=["results"])


def _get_output_dir(job: Job) -> Optional[str]:
    """Derive the output directory for a job from its params file name."""
    if not job.params_file:
        return None
    params_name = os.path.splitext(os.path.basename(job.params_file))[0]
    wkt_name = job.wkt_name
    start = job.start_date[:10]
    end = job.end_date[:10]
    # Match the output path pattern: {params_name}_{wkt_name}_{start}_{end}
    out_dir_name = f"{params_name}_{wkt_name}_{start}_{end}"

    # Search in common output locations
    candidates = []
    # Check if env file specifies out_path
    if job.env_file and os.path.isfile(job.env_file):
        import configparser
        env_config = configparser.ConfigParser()
        env_config.read(job.env_file)
        if "General" in env_config and "out_path" in env_config["General"]:
            template = env_config["General"]["out_path"]
            out_path = template.format(
                params_name=params_name,
                wkt_name=wkt_name,
                start=start,
                end=end,
            )
            candidates.append(out_path)

    # Fallback: check common locations
    candidates.extend([
        os.path.join(settings.sencast_root, "output", out_dir_name),
        os.path.join("/DIAS/output_data", out_dir_name),
    ])

    for candidate in candidates:
        if os.path.isdir(candidate):
            return candidate
    return None


def _scan_files(directory: str, base_path: str = "") -> List[ResultFile]:
    """Recursively scan a directory for result files."""
    results = []
    try:
        for entry in sorted(os.listdir(directory)):
            full_path = os.path.join(directory, entry)
            rel_path = os.path.join(base_path, entry) if base_path else entry
            if os.path.isdir(full_path):
                results.extend(_scan_files(full_path, rel_path))
            else:
                mime_type, _ = mimetypes.guess_type(entry)
                results.append(ResultFile(
                    name=entry,
                    path=rel_path,
                    size=os.path.getsize(full_path),
                    type=mime_type or "application/octet-stream",
                ))
    except PermissionError:
        pass
    return results


@router.get("/{job_id}", response_model=JobResults)
async def list_results(
    job_id: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    out_dir = _get_output_dir(job)
    if not out_dir:
        return JobResults(job_id=job_id, files=[])

    files = _scan_files(out_dir)
    return JobResults(job_id=job_id, files=files)


@router.get("/{job_id}/download/{file_path:path}")
async def download_result(
    job_id: str,
    file_path: str,
    db: Session = Depends(get_db),
    _=Depends(verify_api_key),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    out_dir = _get_output_dir(job)
    if not out_dir:
        raise HTTPException(status_code=404, detail="No output directory found")

    full_path = os.path.join(out_dir, file_path)
    # Security: ensure path doesn't escape output directory
    full_path = os.path.realpath(full_path)
    if not full_path.startswith(os.path.realpath(out_dir)):
        raise HTTPException(status_code=403, detail="Access denied")

    if not os.path.isfile(full_path):
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(full_path, filename=os.path.basename(full_path))
