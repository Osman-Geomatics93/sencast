"""Satellite/sensor catalog endpoint."""


from fastapi import APIRouter, Depends

from api.auth import verify_api_key
from api.models import SatelliteCatalog, SensorInfo, ProcessorInfo, AdapterInfo

router = APIRouter(prefix="/api/satellites", tags=["satellites"])

# Static catalog of sensors, processors, and adapters
SENSORS = [
    SensorInfo(
        name="OLCI",
        display_name="Sentinel-3 OLCI",
        resolution=["300"],
        satellites=["S3A", "S3B"],
        compatible_processors=[
            "POLYMER", "C2RCC", "IDEPIX", "MPH", "OC3",
            "SECCHIDEPTH", "PRIMARYPRODUCTION", "WHITING", "FORELULE",
        ],
        compatible_adapters=["GEOTIFF", "QLRGB", "QLSINGLEBAND", "STAC"],
    ),
    SensorInfo(
        name="MSI",
        display_name="Sentinel-2 MSI",
        resolution=["10", "20", "60"],
        satellites=["S2A", "S2B", "S2C"],
        compatible_processors=[
            "POLYMER", "C2RCC", "ACOLITE", "IDEPIX", "OC3",
            "SECCHIDEPTH", "PRIMARYPRODUCTION", "WHITING", "FORELULE",
        ],
        compatible_adapters=["GEOTIFF", "QLRGB", "QLSINGLEBAND", "STAC"],
    ),
    SensorInfo(
        name="OLI_TIRS",
        display_name="Landsat 8/9 OLI/TIRS",
        resolution=["30"],
        satellites=["L8", "L9"],
        compatible_processors=[
            "ACOLITE", "POLYMER", "SECCHIDEPTH", "OC3",
        ],
        compatible_adapters=["GEOTIFF", "QLRGB", "QLSINGLEBAND", "STAC"],
    ),
]

PROCESSORS = [
    ProcessorInfo(
        name="POLYMER",
        description="Polynomial-based algorithm for atmospheric correction",
        compatible_sensors=["OLCI", "MSI", "OLI_TIRS"],
        parameters={"water_model": "PR05", "ancillary": "NASA", "validexpression": "", "vicar_version": ""},
    ),
    ProcessorInfo(
        name="C2RCC",
        description="Case 2 Regional Coast Colour atmospheric correction",
        compatible_sensors=["OLCI", "MSI"],
        parameters={"validexpression": "", "altnn": ""},
    ),
    ProcessorInfo(
        name="ACOLITE",
        description="Atmospheric correction for aquatic applications",
        compatible_sensors=["MSI", "OLI_TIRS"],
        parameters={"l2w_parameters": ""},
    ),
    ProcessorInfo(
        name="IDEPIX",
        description="Pixel identification and classification",
        compatible_sensors=["OLCI", "MSI"],
        parameters={},
    ),
    ProcessorInfo(
        name="MPH",
        description="Maximum Peak Height chlorophyll algorithm",
        compatible_sensors=["OLCI"],
        parameters={"validexpression": ""},
    ),
    ProcessorInfo(
        name="OC3",
        description="Ocean Color 3-band chlorophyll algorithm",
        compatible_sensors=["OLCI", "MSI", "OLI_TIRS"],
        parameters={"processor": ""},
    ),
    ProcessorInfo(
        name="SECCHIDEPTH",
        description="Secchi depth / water transparency estimation",
        compatible_sensors=["OLCI", "MSI", "OLI_TIRS"],
        parameters={"processor": "", "m0": "0.0", "m1": "5.8", "chunks": "32"},
    ),
    ProcessorInfo(
        name="PRIMARYPRODUCTION",
        description="Primary production estimation",
        compatible_sensors=["OLCI", "MSI"],
        parameters={
            "chl_parameter": "CHL", "chl_processor": "OC3",
            "chl_bandname": "chla", "kd_processor": "SECCHIDEPTH",
            "kd_bandname": "Zsd_lee",
        },
    ),
    ProcessorInfo(
        name="WHITING",
        description="Whiting event detection",
        compatible_sensors=["OLCI", "MSI"],
        parameters={"processor": ""},
    ),
    ProcessorInfo(
        name="FORELULE",
        description="Forel-Ule water color index",
        compatible_sensors=["OLCI", "MSI"],
        parameters={"processor": ""},
    ),
    ProcessorInfo(
        name="RADCOR",
        description="Radiometric correction",
        compatible_sensors=["OLCI", "MSI"],
        parameters={},
    ),
    ProcessorInfo(
        name="OCSMART",
        description="OC-SMART atmospheric correction",
        compatible_sensors=["OLCI", "MSI"],
        parameters={},
    ),
    ProcessorInfo(
        name="TMART",
        description="T-MART adjacency effect correction",
        compatible_sensors=["OLCI", "MSI"],
        parameters={},
    ),
]

ADAPTERS = [
    AdapterInfo(name="GEOTIFF", description="Convert outputs to Cloud Optimized GeoTIFF"),
    AdapterInfo(name="QLRGB", description="Generate RGB quicklook images"),
    AdapterInfo(name="QLSINGLEBAND", description="Generate single-band quicklook images"),
    AdapterInfo(name="STAC", description="Generate SpatioTemporal Asset Catalog metadata"),
]


@router.get("", response_model=SatelliteCatalog)
async def get_satellite_catalog(_=Depends(verify_api_key)):
    return SatelliteCatalog(
        sensors=SENSORS,
        processors=PROCESSORS,
        adapters=ADAPTERS,
    )
