"""Convert JSON job request into Sencast INI parameter files."""
from __future__ import annotations

import configparser
import os
from datetime import datetime
from typing import Dict

from api.config import settings
from api.models import JobCreateRequest

# ---------------------------------------------------------------------------
# Sensor-specific default processor configurations
# ---------------------------------------------------------------------------

_OLCI_VALIDEXPR = (
    "quality_flags.fresh_inland_water and !quality_flags.invalid"
    " and !pixel_classif_flags.IDEPIX_CLOUD"
    " and !pixel_classif_flags.IDEPIX_CLOUD_BUFFER"
    " and !pixel_classif_flags.IDEPIX_CLOUD_SHADOW"
)

_MSI_VALIDEXPR = (
    "pixel_classif_flags.IDEPIX_WATER"
    " and !pixel_classif_flags.IDEPIX_INVALID"
    " and !pixel_classif_flags.IDEPIX_CLOUD"
)

_PROCESSOR_DEFAULTS: Dict[str, Dict[str, Dict[str, str]]] = {
    "OLCI": {
        "IDEPIX": {},
        "C2RCC": {
            "processor": "IDEPIX",
            "ancillary_data": "ECMWF",
            "validexpression": _OLCI_VALIDEXPR,
            "vicar_properties_filename": "vicarious.properties",
            "altnn": "olci_20171221",
        },
        "MPH": {
            "validexpression": _OLCI_VALIDEXPR,
        },
        "POLYMER": {
            "water_model": "PR05",
            "validexpression": "Rw665>0 and Rw681>0 and Rw709>0",
            "vicar_version": "olci_svc2019",
            "ancillary": "NASA",
        },
        "FORELULE": {"processor": "POLYMER"},
        "WHITING": {"processor": "POLYMER"},
        "OC3": {"processor": "POLYMER"},
        "SECCHIDEPTH": {"processor": "POLYMER"},
        "PRIMARYPRODUCTION": {
            "chl_parameter": "CHL",
            "chl_processor": "OC3",
            "chl_bandname": "chla",
            "kd_processor": "SECCHIDEPTH",
            "kd_bandname": "Zsd_lee",
        },
    },
    "MSI": {
        "IDEPIX": {},
        "C2RCC": {
            "processor": "IDEPIX",
            "ancillary_data": "ECMWF",
            "validexpression": _MSI_VALIDEXPR,
            "vicar_properties_filename": "",
        },
        "ACOLITE": {
            "l2w_mask_wave": "800",
            "l2w_mask_threshold": "0.06",
            "l2w_mask_smooth": "True",
            "l2w_mask_cirrus_threshold": "0.009",
            "l2w_mask_negative_rhow": "False",
            "luts_reduce_dimensions": "False",
            "dsf_aot_estimate": "fixed",
            "dsf_write_aot_550": "True",
            "dsf_write_tiled_parameters": "True",
            "l2w_parameters": "rhot_*,rhos_*,rhow_*,Rrs_*,chl_oc2,chl_oc3",
        },
        "POLYMER": {
            "water_model": "PR05",
            "validexpression": "Rw665>0",
            "vicar_version": "msi_null",
            "ancillary": "NASA",
        },
        "FORELULE": {"processor": "C2RCC"},
        "OC3": {"processor": "POLYMER"},
        "SECCHIDEPTH": {"processor": "POLYMER"},
        "PRIMARYPRODUCTION": {
            "chl_parameter": "CHL",
            "chl_processor": "OC3",
            "chl_bandname": "chla",
            "kd_processor": "SECCHIDEPTH",
            "kd_bandname": "Zsd_lee",
        },
    },
    "OLI_TIRS": {
        "ACOLITE": {
            "l2w_mask_wave": "1609",
            "l2w_mask_threshold": "0.0215",
            "l2w_mask_smooth": "True",
            "l2w_mask_negative_rhow": "False",
            "luts_reduce_dimensions": "False",
            "dsf_aot_estimate": "fixed",
            "dsf_write_aot_550": "True",
            "dsf_write_tiled_parameters": "True",
            "l2w_parameters": "rhot_*,rhos_*,rhow_*,Rrs_*",
        },
        "POLYMER": {
            "water_model": "PR05",
            "validexpression": "Rw655>0",
            "vicar_version": "oli_null",
            "ancillary": "NASA",
        },
        "OC3": {"processor": "POLYMER"},
        "SECCHIDEPTH": {"processor": "POLYMER"},
    },
}

# Sensor-specific default GEOTIFF band selections per processor
_GEOTIFF_BANDS: Dict[str, Dict[str, str]] = {
    "OLCI": {
        "c2rcc_bands": "conc_chl[0:100],conc_tsm[0:100],iop_bwit[0:5]",
        "mph_bands": "chl[0:100],immersed_cyanobacteria[0:1]",
        "polymer_bands": "tsm_binding754[0:1000000]",
        "oc3_bands": "chla[0:1000000]",
        "secchidepth_bands": "a_ph443[0:200],Zsd_lee[0:80]",
        "forelule_bands": "forel_ule[0:22]",
        "whiting_bands": "area_bgr[0:20000],bgr_whit[-1:2]",
        "primaryproduction_bands": "pp_integral[0:1000]",
    },
    "MSI": {
        "c2rcc_bands": "conc_chl[0:100],conc_tsm[0:100]",
        "polymer_bands": "tsm_dogliotti665[0:100]",
        "oc3_bands": "chla[0:1000000]",
        "secchidepth_bands": "Z490[0:80]",
        "forelule_bands": "forel_ule[1:22]",
        "primaryproduction_bands": "pp_integral[0:1000]",
    },
    "OLI_TIRS": {
        "polymer_bands": "logchl[-3:3]",
        "oc3_bands": "chla[0:1000000]",
        "secchidepth_bands": "Z490[0:80]",
    },
}

# Default resolution per sensor (used for lake_mask in GEOTIFF)
_DEFAULT_RESOLUTION = {"OLCI": "300", "MSI": "60", "OLI_TIRS": "30"}


def _get_processor_defaults(
    sensor: str, processors: list[str]
) -> Dict[str, Dict[str, str]]:
    """Return default config sections for the given sensor and processor list."""
    sensor_defaults = _PROCESSOR_DEFAULTS.get(sensor, {})
    result = {}
    for proc in processors:
        if proc in sensor_defaults:
            result[proc] = dict(sensor_defaults[proc])
    return result


def _get_geotiff_defaults(
    sensor: str, processors: list[str], resolution: str | None
) -> Dict[str, str]:
    """Return default GEOTIFF config with bands for selected processors."""
    res = resolution or _DEFAULT_RESOLUTION.get(sensor, "300")
    defaults: Dict[str, str] = {"upload": "false", "lake_mask": res}
    sensor_bands = _GEOTIFF_BANDS.get(sensor, {})
    for proc in processors:
        key = f"{proc.lower()}_bands"
        if key in sensor_bands:
            defaults[key] = sensor_bands[key]
    return defaults


def build_params_file(request: JobCreateRequest, job_id: str) -> str:
    """Generate an INI parameter file from a JobCreateRequest.

    Returns the absolute path to the generated INI file.
    """
    # Validate WKT file exists
    wkt_file = os.path.join(settings.wkt_path, f"{request.wkt_name}.wkt")
    if not os.path.isfile(wkt_file):
        raise FileNotFoundError(f"WKT file not found: {request.wkt_name}.wkt")

    if not request.processors:
        raise ValueError("At least one processor is required")

    config = configparser.ConfigParser()

    # [General] section
    config["General"] = {}
    general = config["General"]
    general["sensor"] = request.sensor
    general["start"] = request.start_date
    general["end"] = request.end_date
    general["wkt_name"] = request.wkt_name
    general["wkt"] = ""

    if request.resolution:
        general["resolution"] = request.resolution
    general["remote_dias_api"] = request.remote_dias_api or "COAH"
    general["mosaic"] = str(request.mosaic)
    general["processors"] = ",".join(request.processors)
    general["adapters"] = ",".join(request.adapters)
    general["remove_inputs"] = str(request.remove_inputs)
    general["remove_outputs"] = str(request.remove_outputs)

    # Apply any extra general overrides
    for key, value in request.general_config.items():
        general[key] = value

    # Build processor sections: start with defaults, then overlay user config
    proc_defaults = _get_processor_defaults(request.sensor, request.processors)
    for proc_name in request.processors:
        defaults = proc_defaults.get(proc_name, {})
        user_overrides = request.processor_config.get(proc_name, {})
        merged = {**defaults, **user_overrides}
        if merged:
            config[proc_name] = {}
            for key, value in merged.items():
                config[proc_name][key] = value

    # Build adapter sections: start with defaults, then overlay user config
    for adapter_name in request.adapters:
        if adapter_name == "GEOTIFF":
            defaults = _get_geotiff_defaults(
                request.sensor, request.processors, request.resolution
            )
        else:
            defaults = {}
        user_overrides = request.adapter_config.get(adapter_name, {})
        merged = {**defaults, **user_overrides}
        if merged:
            config[adapter_name] = {}
            for key, value in merged.items():
                config[adapter_name][key] = value

    # Write the INI file
    filename = f"job_{job_id}_{datetime.now().strftime('%Y%m%dT%H%M%S')}.ini"
    filepath = os.path.join(settings.jobs_path, filename)
    with open(filepath, "w") as f:
        config.write(f)

    return filepath


def read_params_file(filepath: str) -> dict:
    """Read an INI parameter file back into a dict."""
    config = configparser.ConfigParser()
    config.read(filepath)
    return {section: dict(config[section]) for section in config.sections()}
