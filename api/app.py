"""FastAPI application assembly."""


from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.config import settings
from api.db.database import engine
from api.db.models import Base
from api.routers import jobs, satellites, wkt, results, stac, schedule, webhooks


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create database tables
    Base.metadata.create_all(bind=engine)

    # Start the scheduler
    from api.services.scheduler import start_scheduler
    start_scheduler()

    yield

    # Shutdown: stop the scheduler
    from api.services.scheduler import stop_scheduler
    stop_scheduler()


app = FastAPI(
    title="Sencast API",
    description="REST API for the Sencast satellite imagery processing toolbox",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(jobs.router)
app.include_router(satellites.router)
app.include_router(wkt.router)
app.include_router(results.router)
app.include_router(stac.router)
app.include_router(schedule.router)
app.include_router(webhooks.router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "sencast-api"}
