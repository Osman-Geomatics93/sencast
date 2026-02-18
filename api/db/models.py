
import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, DateTime, Integer, Boolean, Text, JSON

from api.db.database import Base


def generate_uuid():
    return str(uuid.uuid4())


def utcnow():
    return datetime.now(timezone.utc)


class Job(Base):
    __tablename__ = "jobs"

    id = Column(String, primary_key=True, default=generate_uuid)
    status = Column(String, default="pending", index=True)  # pending, running, completed, failed, cancelled
    created_at = Column(DateTime, default=utcnow)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    sensor = Column(String, nullable=False)
    start_date = Column(String, nullable=False)
    end_date = Column(String, nullable=False)
    wkt_name = Column(String, nullable=False)
    resolution = Column(String, nullable=True)
    processors = Column(JSON, default=list)
    adapters = Column(JSON, default=list)
    params_file = Column(String, nullable=True)
    env_file = Column(String, nullable=True)
    log_file = Column(String, nullable=True)
    pid = Column(Integer, nullable=True)
    summary = Column(JSON, nullable=True)
    error = Column(Text, nullable=True)
    processor_config = Column(JSON, default=dict)
    adapter_config = Column(JSON, default=dict)
    general_config = Column(JSON, default=dict)


class Schedule(Base):
    __tablename__ = "schedules"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    cron_expression = Column(String, nullable=False)
    enabled = Column(Boolean, default=True)
    job_template = Column(JSON, nullable=False)
    lookback_days = Column(Integer, default=7)
    auto_date = Column(Boolean, default=True)
    last_run_at = Column(DateTime, nullable=True)
    next_run_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class Webhook(Base):
    __tablename__ = "webhooks"

    id = Column(String, primary_key=True, default=generate_uuid)
    url = Column(String, nullable=False)
    events = Column(JSON, default=list)  # ["job.completed", "job.failed", "job.started"]
    secret = Column(String, nullable=True)
    enabled = Column(Boolean, default=True)
    failure_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)
