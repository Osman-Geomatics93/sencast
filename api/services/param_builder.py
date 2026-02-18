"""Convert JSON job request into Sencast INI parameter files."""
from __future__ import annotations


import configparser
import os
from datetime import datetime

from api.config import settings
from api.models import JobCreateRequest


def build_params_file(request: JobCreateRequest, job_id: str) -> str:
    """Generate an INI parameter file from a JobCreateRequest.

    Returns the absolute path to the generated INI file.
    """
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
    if request.remote_dias_api:
        general["remote_dias_api"] = request.remote_dias_api
    general["mosaic"] = str(request.mosaic)
    general["processors"] = ",".join(request.processors)
    general["adapters"] = ",".join(request.adapters)
    general["remove_inputs"] = str(request.remove_inputs)
    general["remove_outputs"] = str(request.remove_outputs)

    # Apply any extra general overrides
    for key, value in request.general_config.items():
        general[key] = value

    # Processor-specific sections
    for proc_name, proc_params in request.processor_config.items():
        config[proc_name] = {}
        for key, value in proc_params.items():
            config[proc_name][key] = value

    # Adapter-specific sections
    for adapter_name, adapter_params in request.adapter_config.items():
        config[adapter_name] = {}
        for key, value in adapter_params.items():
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
