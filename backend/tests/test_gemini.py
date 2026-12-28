import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest
from google.genai import errors

from app import gemini


@pytest.fixture
def generate(monkeypatch):
    """Replace the Gemini client so tests never use the network."""
    generate = AsyncMock()
    client = MagicMock()
    client.aio.__aenter__ = AsyncMock(
        return_value=SimpleNamespace(models=SimpleNamespace(generate_content=generate))
    )
    client.aio.__aexit__ = AsyncMock(return_value=None)
    monkeypatch.setattr(gemini.genai, "Client", lambda **_: client)
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    return generate


def run():
    return asyncio.run(gemini.diagnose(b"image", "image/jpeg", "tires", "2018 Honda Civic", "Is it worn?"))


def test_invalid_model_output_becomes_unknown(generate):
    generate.return_value = SimpleNamespace(text="not json")
    assert run().urgency == "unknown"


@pytest.mark.parametrize(
    "error",
    [errors.APIError(429, {"error": {"message": "quota"}}), httpx.ReadTimeout("slow")],
)
def test_service_errors_are_reported_not_turned_into_a_result(generate, error):
    generate.side_effect = error
    with pytest.raises(gemini.DiagnosisUnavailable):
        run()


def test_total_wait_is_limited(generate, monkeypatch):
    async def hang(**_):
        await asyncio.sleep(5)

    monkeypatch.setattr(gemini, "TOTAL_TIMEOUT_SECONDS", 0.05)
    generate.side_effect = hang
    with pytest.raises(gemini.DiagnosisUnavailable, match="Timed out"):
        run()


def test_missing_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with pytest.raises(gemini.DiagnosisUnavailable):
        run()
