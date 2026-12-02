"""Fixtures de pytest: catálogo real, motores M0/M1 y agente en modo offline."""
from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Los tests nunca llaman a la red: el proveedor por defecto es el mock determinista.
os.environ["LLM_PROVIDER"] = "mock"

from agent.agent import VocationalAgent  # noqa: E402
from agent.llm_provider import LLMConfig, MockProvider, ProviderError  # noqa: E402
from recommender.preprocessing import load_catalog  # noqa: E402
from recommender.scoring import ScoringEngine, m0_config, m1_config  # noqa: E402


@pytest.fixture(scope="session")
def catalog():
    return load_catalog()


@pytest.fixture(scope="session")
def engine_m0(catalog):
    return ScoringEngine(catalog, m0_config())


@pytest.fixture(scope="session")
def engine_m1(catalog):
    return ScoringEngine(catalog, m1_config())


@pytest.fixture
def agente():
    """Agente nuevo por test: sesiones limpias y proveedor offline."""
    return VocationalAgent(provider=MockProvider(
        LLMConfig(provider="mock", model="mock-deterministico")))


class ProviderQueFalla:
    """Simula caída del proveedor LLM (sin API key, timeout, 500...)."""

    def __init__(self, mensaje: str = "sin conexión al modelo"):
        self.mensaje = mensaje
        self.llamadas = 0

    def chat(self, messages, tools=None):
        self.llamadas += 1
        raise ProviderError(self.mensaje)


@pytest.fixture
def agente_sin_llm():
    return VocationalAgent(provider=ProviderQueFalla())
