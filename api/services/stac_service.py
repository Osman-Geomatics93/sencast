"""STAC catalog service — builds catalog from output directories."""
from __future__ import annotations

import json
import os
from datetime import datetime

from api.config import settings

# Sensor-to-collection mapping
COLLECTIONS = {
    "OLCI": {
        "id": "sentinel-3-olci",
        "title": "Sentinel-3 OLCI",
        "description": "Water quality products derived from Sentinel-3 OLCI imagery",
    },
    "MSI": {
        "id": "sentinel-2-msi",
        "title": "Sentinel-2 MSI",
        "description": "Water quality products derived from Sentinel-2 MSI imagery",
    },
    "OLI_TIRS": {
        "id": "landsat-oli-tirs",
        "title": "Landsat OLI/TIRS",
        "description": "Water quality products derived from Landsat 8/9 imagery",
    },
}


def _scan_stac_items() -> list[dict]:
    """Scan output directories for STAC JSON items."""
    items = []
    # Check common output locations
    search_dirs = [
        os.path.join(settings.sencast_root, "output"),
        "/DIAS/output_data",
    ]

    for base_dir in search_dirs:
        if not os.path.isdir(base_dir):
            continue
        for root, dirs, files in os.walk(base_dir):
            # Look for STAC directories
            if os.path.basename(root) == "STAC":
                for fname in files:
                    if fname.endswith(".json"):
                        try:
                            with open(os.path.join(root, fname), "r") as f:
                                item = json.load(f)
                            if item.get("type") == "Feature":
                                items.append(item)
                        except (json.JSONDecodeError, IOError):
                            pass
    return items


def get_root_catalog() -> dict:
    """Return STAC root catalog."""
    return {
        "type": "Catalog",
        "id": "sencast-catalog",
        "stac_version": "1.0.0",
        "description": "Sencast water quality product catalog",
        "links": [
            {"rel": "self", "href": "/api/stac/catalog", "type": "application/json"},
            {"rel": "root", "href": "/api/stac/catalog", "type": "application/json"},
            *[
                {
                    "rel": "child",
                    "href": f"/api/stac/collections/{col['id']}",
                    "type": "application/json",
                    "title": col["title"],
                }
                for col in COLLECTIONS.values()
            ],
        ],
    }


def get_collections() -> dict:
    """Return all STAC collections."""
    collections = []
    for sensor, info in COLLECTIONS.items():
        collections.append({
            "type": "Collection",
            "id": info["id"],
            "stac_version": "1.0.0",
            "title": info["title"],
            "description": info["description"],
            "license": "proprietary",
            "extent": {
                "spatial": {"bbox": [[-180, -90, 180, 90]]},
                "temporal": {"interval": [[None, None]]},
            },
            "links": [
                {"rel": "self", "href": f"/api/stac/collections/{info['id']}", "type": "application/json"},
                {"rel": "parent", "href": "/api/stac/catalog", "type": "application/json"},
                {"rel": "items", "href": f"/api/stac/items?collection={info['id']}", "type": "application/geo+json"},
            ],
        })
    return {"collections": collections}


def get_collection(collection_id: str) -> dict | None:
    """Return a specific STAC collection."""
    for sensor, info in COLLECTIONS.items():
        if info["id"] == collection_id:
            return {
                "type": "Collection",
                "id": info["id"],
                "stac_version": "1.0.0",
                "title": info["title"],
                "description": info["description"],
                "license": "proprietary",
                "extent": {
                    "spatial": {"bbox": [[-180, -90, 180, 90]]},
                    "temporal": {"interval": [[None, None]]},
                },
                "links": [
                    {"rel": "self", "href": f"/api/stac/collections/{info['id']}", "type": "application/json"},
                    {"rel": "parent", "href": "/api/stac/catalog", "type": "application/json"},
                ],
            }
    return {"error": "Collection not found"}


def search_items(
    collection_id: str | None = None,
    bbox: list[float] | None = None,
    datetime_range: str | None = None,
    limit: int = 100,
) -> dict:
    """Search STAC items with optional filters."""
    items = _scan_stac_items()

    # Filter by collection
    if collection_id:
        items = [i for i in items if i.get("collection") == collection_id]

    # Filter by bbox
    if bbox and len(bbox) == 4:
        west, south, east, north = bbox
        filtered = []
        for item in items:
            item_bbox = item.get("bbox")
            if item_bbox and len(item_bbox) >= 4:
                iw, is_, ie, in_ = item_bbox[:4]
                if not (ie < west or iw > east or in_ < south or is_ > north):
                    filtered.append(item)
        items = filtered

    # Filter by datetime
    if datetime_range:
        items = _filter_by_datetime(items, datetime_range)

    # Limit
    items = items[:limit]

    return {
        "type": "FeatureCollection",
        "features": items,
        "numberMatched": len(items),
        "numberReturned": len(items),
    }


def _filter_by_datetime(items: list[dict], datetime_range: str) -> list[dict]:
    """Filter items by datetime range string (e.g., '2024-01-01/2024-12-31')."""
    parts = datetime_range.split("/")
    filtered = []
    for item in items:
        props = item.get("properties", {})
        item_dt_str = props.get("datetime")
        if not item_dt_str:
            continue
        try:
            item_dt = datetime.fromisoformat(item_dt_str.replace("Z", "+00:00"))
            if len(parts) == 1:
                # Single date
                target = datetime.fromisoformat(parts[0].replace("Z", "+00:00"))
                if item_dt.date() == target.date():
                    filtered.append(item)
            elif len(parts) == 2:
                start = datetime.fromisoformat(parts[0].replace("Z", "+00:00")) if parts[0] != ".." else None
                end = datetime.fromisoformat(parts[1].replace("Z", "+00:00")) if parts[1] != ".." else None
                if start and item_dt < start:
                    continue
                if end and item_dt > end:
                    continue
                filtered.append(item)
        except (ValueError, TypeError):
            pass
    return filtered
