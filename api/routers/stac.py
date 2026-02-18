"""STAC catalog endpoints."""


from fastapi import APIRouter, Depends, Query

from api.auth import verify_api_key
from api.services.stac_service import (
    get_root_catalog,
    get_collections,
    get_collection,
    search_items,
)

router = APIRouter(prefix="/api/stac", tags=["stac"])


@router.get("/catalog")
async def stac_catalog(_=Depends(verify_api_key)):
    return get_root_catalog()


@router.get("/collections")
async def stac_collections(_=Depends(verify_api_key)):
    return get_collections()


@router.get("/collections/{collection_id}")
async def stac_collection(collection_id: str, _=Depends(verify_api_key)):
    return get_collection(collection_id)


@router.get("/items")
async def stac_items(
    collection: str = Query(None, description="Collection ID to filter"),
    bbox: str = Query(None, description="Bounding box: west,south,east,north"),
    datetime: str = Query(None, description="Date range: start/end or single date"),
    limit: int = Query(100, ge=1, le=1000),
    _=Depends(verify_api_key),
):
    bbox_list = None
    if bbox:
        bbox_list = [float(x) for x in bbox.split(",")]
    return search_items(
        collection_id=collection,
        bbox=bbox_list,
        datetime_range=datetime,
        limit=limit,
    )
