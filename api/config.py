import os
import sys
from typing import List

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./sencast_api.db"
    sencast_root: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env_file_path: str = ""
    api_key: str = ""
    api_jobs_dir: str = "api_jobs"
    cors_origins: List[str] = ["http://localhost:3000", "http://localhost:5173"]
    python_path: str = sys.executable
    webhook_max_failures: int = 5
    webhook_timeout: int = 10

    model_config = {"env_prefix": "SENCAST_", "env_file": ".env"}

    @property
    def params_path(self) -> str:
        return os.path.join(self.sencast_root, "parameters")

    @property
    def wkt_path(self) -> str:
        return os.path.join(self.sencast_root, "wkt")

    @property
    def jobs_path(self) -> str:
        path = os.path.join(self.sencast_root, self.api_jobs_dir)
        os.makedirs(path, exist_ok=True)
        return path


settings = Settings()
