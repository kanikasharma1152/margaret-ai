"""Pytest configuration for Margaret AI backend tests."""

import sys
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

# Ensure backend root is importable when pytest runs from any working directory.
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.api import routes  # noqa: E402
from app.core.config import Settings, get_settings  # noqa: E402
from app.main import app  # noqa: E402
from app.services.memory_manager import MemoryManager  # noqa: E402


@pytest.fixture
def isolated_settings() -> Settings:
    return Settings(llm_provider="fallback", gemini_api_key="", openai_api_key="")


@pytest.fixture
async def client(isolated_settings: Settings):
    fresh_memory = MemoryManager(ttl_minutes=60)
    routes._memory_manager = fresh_memory
    app.dependency_overrides[get_settings] = lambda: isolated_settings

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as async_client:
        yield async_client

    app.dependency_overrides.clear()
    routes._memory_manager = None
