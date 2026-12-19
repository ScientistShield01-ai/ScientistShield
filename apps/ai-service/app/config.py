"""Environment configuration loader for the internal FastAPI AI service."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

EMBEDDING_DIMENSIONS = 1536


def _load_dotenv_if_present() -> None:
    """Load root and local .env files without overriding explicit environment variables."""
    service_dir = Path(__file__).resolve().parent.parent
    repo_root = service_dir.parent.parent
    candidates = [
        repo_root / ".env",
        repo_root / ".env.local",
        service_dir / ".env",
        service_dir / ".env.local",
    ]

    for env_path in candidates:
        if not env_path.is_file():
            continue
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, raw_value = line.split("=", 1)
            key = key.strip()
            value = raw_value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
                value = value[1:-1]
            if key and key not in os.environ:
                os.environ[key] = value


_load_dotenv_if_present()


@dataclass(frozen=True)
class AiServiceSettings:
    internal_token: str
    configured_provider: str
    openai_api_key: str
    openai_base_url: str
    openai_embedding_model: str
    openai_chat_model: str
    gemini_api_key: str
    gemini_embedding_model: str
    gemini_chat_model: str

    @property
    def active_provider(self) -> str:
        provider = self.configured_provider.lower().strip()
        if provider == "openai" and self.openai_api_key:
            return "openai"
        if provider == "gemini" and self.gemini_api_key:
            return "gemini"
        if provider == "local":
            return "local"
        # Auto-detect when AI_PROVIDER is unset or "auto"
        if self.openai_api_key:
            return "openai"
        if self.gemini_api_key:
            return "gemini"
        return "local"


def get_settings() -> AiServiceSettings:
    return AiServiceSettings(
        internal_token=os.getenv("AI_SERVICE_INTERNAL_TOKEN", "").strip(),
        configured_provider=os.getenv("AI_PROVIDER", "auto").strip(),
        openai_api_key=os.getenv("OPENAI_API_KEY", "").strip(),
        openai_base_url=os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/"),
        openai_embedding_model=os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small").strip(),
        openai_chat_model=os.getenv("OPENAI_CHAT_MODEL", "gpt-4o-mini").strip(),
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_embedding_model=os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-001").strip(),
        gemini_chat_model=os.getenv("GEMINI_CHAT_MODEL", "gemini-2.5-flash").strip(),
    )
