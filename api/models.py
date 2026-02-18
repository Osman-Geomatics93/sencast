from datetime import datetime
from typing import Dict, List, Optional, Union

from pydantic import BaseModel, Field


# --- Job models ---

class JobCreateRequest(BaseModel):
    sensor: str = Field(..., description="Sensor name: OLCI, MSI, OLI_TIRS")
    start_date: str = Field(..., description="Start date ISO format, e.g. 2024-09-15T00:00:00.000Z")
    end_date: str = Field(..., description="End date ISO format, e.g. 2024-09-15T23:59:59.999Z")
    wkt_name: str = Field(..., description="WKT geometry file name (without .wkt)")
    resolution: Optional[str] = Field(None, description="Resolution in meters")
    processors: List[str] = Field(default_factory=list, description="List of processor names")
    adapters: List[str] = Field(default_factory=lambda: ["GEOTIFF"], description="List of adapter names")
    remote_dias_api: Optional[str] = Field(None, description="Comma-separated DIAS APIs")
    mosaic: Optional[bool] = Field(False)
    remove_inputs: Optional[bool] = Field(True)
    remove_outputs: Optional[bool] = Field(False)
    processor_config: Dict[str, Dict[str, str]] = Field(
        default_factory=dict,
        description="Per-processor config, e.g. {'POLYMER': {'water_model': 'PR05'}}"
    )
    adapter_config: Dict[str, Dict[str, str]] = Field(
        default_factory=dict,
        description="Per-adapter config, e.g. {'GEOTIFF': {'overwrite': 'true'}}"
    )
    general_config: Dict[str, str] = Field(
        default_factory=dict,
        description="Extra [General] section overrides"
    )
    env_file: Optional[str] = Field(None, description="Path to environment file override")


class SummaryItem(BaseModel):
    group: str = ""
    input: str = ""
    output: str = ""
    type: str = ""
    name: str = ""
    status: str = ""
    time: Union[str, int] = ""
    message: str = ""


class JobResponse(BaseModel):
    id: str
    status: str
    created_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    sensor: str
    start_date: str
    end_date: str
    wkt_name: str
    resolution: Optional[str] = None
    processors: List[str] = []
    adapters: List[str] = []
    params_file: Optional[str] = None
    env_file: Optional[str] = None
    log_file: Optional[str] = None
    pid: Optional[int] = None
    summary: Optional[List[SummaryItem]] = None
    error: Optional[str] = None

    model_config = {"from_attributes": True}


class JobListResponse(BaseModel):
    jobs: List[JobResponse]
    total: int
    page: int
    page_size: int


# --- Sensor catalog models ---

class ProcessorInfo(BaseModel):
    name: str
    description: str = ""
    compatible_sensors: List[str] = []
    parameters: Dict[str, str] = {}


class AdapterInfo(BaseModel):
    name: str
    description: str = ""


class SensorInfo(BaseModel):
    name: str
    display_name: str
    resolution: List[str] = []
    satellites: List[str] = []
    compatible_processors: List[str] = []
    compatible_adapters: List[str] = []


class SatelliteCatalog(BaseModel):
    sensors: List[SensorInfo]
    processors: List[ProcessorInfo]
    adapters: List[AdapterInfo]


# --- Schedule models ---

class ScheduleCreateRequest(BaseModel):
    name: str
    cron_expression: str
    enabled: bool = True
    job_template: JobCreateRequest
    lookback_days: int = 7
    auto_date: bool = True


class ScheduleResponse(BaseModel):
    id: str
    name: str
    cron_expression: str
    enabled: bool
    job_template: dict
    lookback_days: int
    auto_date: bool
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# --- Webhook models ---

class WebhookCreateRequest(BaseModel):
    url: str
    events: List[str] = Field(
        default_factory=lambda: ["job.completed", "job.failed"],
        description="Events to listen for"
    )
    secret: Optional[str] = None
    enabled: bool = True


class WebhookResponse(BaseModel):
    id: str
    url: str
    events: List[str]
    secret: Optional[str] = None
    enabled: bool
    failure_count: int = 0
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# --- WKT models ---

class WKTFile(BaseModel):
    name: str
    content: str = ""


# --- Result models ---

class ResultFile(BaseModel):
    name: str
    path: str
    size: int = 0
    type: str = ""


class JobResults(BaseModel):
    job_id: str
    files: List[ResultFile] = []
