"""WKT geometry file management endpoints."""

import os
from typing import List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form

from api.auth import verify_api_key
from api.config import settings
from api.models import WKTFile

router = APIRouter(prefix="/api/wkt", tags=["wkt"])


@router.get("", response_model=List[WKTFile])
async def list_wkt_files(
    include_content: bool = False,
    _=Depends(verify_api_key),
):
    wkt_dir = settings.wkt_path
    if not os.path.isdir(wkt_dir):
        return []
    files = []
    for fname in sorted(os.listdir(wkt_dir)):
        if fname.endswith(".wkt"):
            name = fname[:-4]
            content = ""
            if include_content:
                with open(os.path.join(wkt_dir, fname), "r") as f:
                    content = f.read().strip()
            files.append(WKTFile(name=name, content=content))
    return files


@router.get("/{name}", response_model=WKTFile)
async def get_wkt_file(name: str, _=Depends(verify_api_key)):
    filepath = os.path.join(settings.wkt_path, f"{name}.wkt")
    if not os.path.isfile(filepath):
        raise HTTPException(status_code=404, detail=f"WKT file '{name}' not found")
    with open(filepath, "r") as f:
        content = f.read().strip()
    return WKTFile(name=name, content=content)


@router.post("", response_model=WKTFile, status_code=201)
async def upload_wkt(
    name: str = Form(...),
    content: str = Form(None),
    file: UploadFile = File(None),
    _=Depends(verify_api_key),
):
    if not content and not file:
        raise HTTPException(status_code=400, detail="Provide either content or file")

    if file:
        content = (await file.read()).decode("utf-8").strip()

    # Validate WKT format
    content = content.strip()
    if not content.upper().startswith(("POLYGON", "MULTIPOLYGON")):
        raise HTTPException(status_code=400, detail="Content must be a WKT POLYGON or MULTIPOLYGON")

    filepath = os.path.join(settings.wkt_path, f"{name}.wkt")
    with open(filepath, "w") as f:
        f.write(content + "\n")

    return WKTFile(name=name, content=content)
