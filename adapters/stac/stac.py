"""STAC adapter — generates SpatioTemporal Asset Catalog metadata for processed outputs.

Follows the same pattern as adapters/geotiff/geotiff.py:
    apply(env, params, l2product_files, date)

Enable by adding STAC to the adapters list: adapters=GEOTIFF,STAC
"""
from __future__ import annotations

import json
import os
import re
from datetime import datetime

PARAMS_SECTION = "STAC"
OUT_DIR = "STAC"


def apply(env, params, l2product_files, date):
    """Generate STAC Item metadata for processed satellite products.

    Parameters
    ----------
    env : configparser.ConfigParser
        Environment settings.
    params : configparser.ConfigParser
        Processing parameters.
    l2product_files : dict
        Mapping of processor name -> output file path.
    date : str
        Processing date string.
    """
    from utils.auxil import log
    from utils.product_fun import get_satellite_name_from_product_name, get_sensing_datetime_from_product_name

    wkt_name = params["General"]["wkt_name"]
    sensor = params["General"]["sensor"]
    resolution = params["General"].get("resolution", "")

    log(env["General"]["log"], "Starting STAC metadata generation.", indent=1)

    for processor, output_file in l2product_files.items():
        if not output_file or not os.path.isfile(output_file):
            continue

        product_name = os.path.basename(output_file)

        # Extract metadata
        try:
            satellite = get_satellite_name_from_product_name(product_name)
        except RuntimeError:
            satellite = sensor

        try:
            sensing_dt_str = get_sensing_datetime_from_product_name(product_name)
            sensing_dt = datetime.strptime(sensing_dt_str, "%Y%m%dT%H%M%S")
        except (ValueError, RuntimeError):
            sensing_dt = datetime.strptime(date, "%Y-%m-%d") if date else datetime.now()
            sensing_dt_str = sensing_dt.strftime("%Y%m%dT%H%M%S")

        # Find associated GeoTIFF files
        geotiff_dir = os.path.join(os.path.dirname(output_file), "..", "GEOTIFF")
        geotiff_dir = os.path.normpath(geotiff_dir)
        assets = {}
        bbox = None

        if os.path.isdir(geotiff_dir):
            for fname in os.listdir(geotiff_dir):
                if not fname.lower().endswith((".tif", ".tiff")):
                    continue
                # Match files for this product
                if product_name.replace(".nc", "") in fname or date in fname:
                    tif_path = os.path.join(geotiff_dir, fname)
                    asset_key = os.path.splitext(fname)[0]
                    assets[asset_key] = {
                        "href": tif_path,
                        "type": "image/tiff; application=geotiff; profile=cloud-optimized",
                        "title": asset_key,
                        "roles": ["data"],
                    }

                    # Extract bbox from GeoTIFF if not yet done
                    if bbox is None:
                        bbox = _extract_bbox(tif_path)

        # Find quicklook images
        for ql_prefix in ("L2POLY-QL", "QL"):
            ql_dir = os.path.join(os.path.dirname(output_file), "..", ql_prefix)
            ql_dir = os.path.normpath(ql_dir)
            if os.path.isdir(ql_dir):
                for fname in os.listdir(ql_dir):
                    if fname.lower().endswith(".png") and (date in fname or product_name.replace(".nc", "") in fname):
                        assets[f"quicklook_{fname}"] = {
                            "href": os.path.join(ql_dir, fname),
                            "type": "image/png",
                            "title": f"Quicklook: {fname}",
                            "roles": ["thumbnail"],
                        }

        if not bbox:
            bbox = [-180, -90, 180, 90]

        # Build STAC Item
        item_id = f"{satellite}_{sensing_dt_str}_{wkt_name}_{processor}"
        collection_id = _sensor_to_collection(sensor)

        stac_item = {
            "type": "Feature",
            "stac_version": "1.0.0",
            "id": item_id,
            "collection": collection_id,
            "geometry": {
                "type": "Polygon",
                "coordinates": [[
                    [bbox[0], bbox[1]],
                    [bbox[2], bbox[1]],
                    [bbox[2], bbox[3]],
                    [bbox[0], bbox[3]],
                    [bbox[0], bbox[1]],
                ]],
            },
            "bbox": bbox,
            "properties": {
                "datetime": sensing_dt.isoformat() + "Z",
                "satellite": satellite,
                "sensor": sensor,
                "processor": processor,
                "resolution": resolution,
                "wkt_name": wkt_name,
                "created": datetime.now().isoformat() + "Z",
            },
            "assets": assets,
            "links": [
                {"rel": "collection", "href": f"/api/stac/collections/{collection_id}"},
                {"rel": "parent", "href": f"/api/stac/collections/{collection_id}"},
            ],
        }

        # Write STAC Item JSON
        out_path = os.path.join(os.path.dirname(output_file), "..", OUT_DIR)
        os.makedirs(out_path, exist_ok=True)
        item_file = os.path.join(out_path, f"{item_id}.json")

        with open(item_file, "w") as f:
            json.dump(stac_item, f, indent=2)

        log(env["General"]["log"], f"STAC item written: {item_file}", indent=2)

    log(env["General"]["log"], "STAC metadata generation complete.", indent=1)


def _extract_bbox(tif_path: str) -> list[float] | None:
    """Extract bounding box from a GeoTIFF file using GDAL."""
    try:
        from osgeo import gdal
        ds = gdal.Open(tif_path)
        if ds is None:
            return None
        gt = ds.GetGeoTransform()
        cols = ds.RasterXSize
        rows = ds.RasterYSize

        west = gt[0]
        north = gt[3]
        east = gt[0] + cols * gt[1]
        south = gt[3] + rows * gt[5]

        ds = None
        return [min(west, east), min(south, north), max(west, east), max(south, north)]
    except Exception:
        return None


def _sensor_to_collection(sensor: str) -> str:
    """Map sensor name to STAC collection ID."""
    mapping = {
        "OLCI": "sentinel-3-olci",
        "MSI": "sentinel-2-msi",
        "OLI_TIRS": "landsat-oli-tirs",
    }
    return mapping.get(sensor, sensor.lower())
