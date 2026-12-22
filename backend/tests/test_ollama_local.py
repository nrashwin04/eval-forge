import asyncio
import os

import pytest

from evalforge.adapters import HttpAdapter
from evalforge.schemas import AgentInput, Task


@pytest.mark.skipif(
    not os.getenv("EVALFORGE_TEST_OLLAMA_MODEL"), reason="Local Ollama model not configured"
)
def test_local_ollama():
    agent = AgentInput(
        name="Local integration",
        provider="ollama",
        model=os.environ["EVALFORGE_TEST_OLLAMA_MODEL"],
        timeout=120,
    )
    reply = asyncio.run(
        HttpAdapter().complete(agent, Task(input="Reply with the word ready.", expected="ready"))
    )
    assert isinstance(reply.text, str) and reply.text.strip()
