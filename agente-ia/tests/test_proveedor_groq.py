"""Adaptador compatible OpenAI usado con Groq: payload, reintentos y tokens.

No llaman a la red: verifican el contrato exacto que se envía y cómo se manejan
429 (rate limit) y 400 `failed_generation` (tool call inválido), documentados
por Groq. La prueba contra el endpoint real requiere `GROQ_API_KEY` y se hace
con `scripts/groq_check.py`.
"""
from __future__ import annotations

import json

import httpx
import pytest

from agent.llm_provider import (
    GROQ_BASE_URL, LLMConfig, OpenAICompatibleProvider, ToolCall,
)


def _config(**kw) -> LLMConfig:
    base = dict(provider="openai", model="openai/gpt-oss-120b",
                base_url=GROQ_BASE_URL, api_key="clave-de-prueba",
                max_tokens=256, timeout=5, reintentos=1)
    base.update(kw)
    return LLMConfig(**base)


def test_groq_se_detecta_por_la_url():
    assert _config().es_groq is True
    assert _config().etiqueta_proveedor == "groq"
    otra = _config(base_url="https://api.openai.com/v1")
    assert otra.es_groq is False and otra.etiqueta_proveedor == "openai"


def test_config_por_entorno_groq(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("LLM_BASE_URL", GROQ_BASE_URL)
    monkeypatch.setenv("LLM_MODEL", "openai/gpt-oss-20b")
    monkeypatch.setenv("LLM_API_KEY", "gsk_prueba")
    monkeypatch.setenv("LLM_MAX_TOKENS", "300")
    monkeypatch.setenv("LLM_REASONING_EFFORT", "low")
    cfg = LLMConfig.from_env()
    assert cfg.etiqueta_proveedor == "groq"
    assert cfg.model == "openai/gpt-oss-20b"
    assert cfg.max_tokens == 300 and cfg.reasoning_effort == "low"
    assert cfg.to_dict()["api_key_configurada"] is True
    assert "gsk_prueba" not in json.dumps(cfg.to_dict())


def test_payload_compatible_openai():
    prov = OpenAICompatibleProvider(_config())
    mensajes = [
        {"role": "system", "content": "sos Rumbo"},
        {"role": "user", "content": "hola"},
        {"role": "assistant", "content": "", "tool_calls": [
            ToolCall("call_1", "recomendar_carreras", {"top_k": 3})]},
        {"role": "tool", "tool_call_id": "call_1", "name": "recomendar_carreras",
         "content": "{\"ok\": true}"},
    ]
    payload = prov.construir_payload(mensajes, tools=[
        {"type": "function", "function": {"name": "recomendar_carreras"}}])
    assert payload["max_completion_tokens"] == 256
    # Con una sola herramienta se exige la llamada (cierre estructurado).
    assert payload["tool_choice"] == {"type": "function",
                                      "function": {"name": "recomendar_carreras"}}
    assert payload["tools"][0]["function"]["name"] == "recomendar_carreras"
    assert "reasoning_effort" not in payload  # solo si se pide explícitamente
    assert payload["messages"][2]["tool_calls"][0]["function"]["name"] == "recomendar_carreras"
    assert json.loads(payload["messages"][2]["tool_calls"][0]["function"]["arguments"]) == {
        "top_k": 3}
    # Groq rechaza `messages[].name` con 400: el adaptador no lo envía.
    assert "name" not in payload["messages"][3]
    assert payload["messages"][3]["tool_call_id"] == "call_1"
    json.dumps(payload)


def test_tool_choice_auto_con_varias_herramientas():
    """Con más de una herramienta el modelo elige (`auto`)."""
    prov = OpenAICompatibleProvider(_config())
    herramientas = [
        {"type": "function", "function": {"name": "recomendar_carreras"}},
        {"type": "function", "function": {"name": "presentar_respuesta"}},
    ]
    payload = prov.construir_payload([{"role": "user", "content": "hola"}], tools=herramientas)
    assert payload["tool_choice"] == "auto"


def test_tool_choice_no_forzado_si_se_desactiva():
    prov = OpenAICompatibleProvider(_config(forzar_herramienta_terminal=False))
    herramientas = [{"type": "function", "function": {"name": "presentar_respuesta"}}]
    payload = prov.construir_payload([{"role": "user", "content": "hola"}], tools=herramientas)
    assert payload["tool_choice"] == "auto"


def test_reasoning_effort_opcional():
    prov = OpenAICompatibleProvider(_config(reasoning_effort="low"))
    payload = prov.construir_payload([{"role": "user", "content": "hola"}])
    assert payload["reasoning_effort"] == "low"


class _Respuesta:
    def __init__(self, status: int, cuerpo: dict | None = None, headers: dict | None = None):
        self.status_code = status
        self._cuerpo = cuerpo or {}
        self.headers = headers or {}
        self.text = json.dumps(self._cuerpo)[:200]

    def json(self):
        return self._cuerpo

    def raise_for_status(self):
        if self.status_code >= 400:
            raise httpx.HTTPStatusError(
                f"HTTP {self.status_code}",
                request=httpx.Request("POST", "https://api.groq.com/x"),
                response=httpx.Response(self.status_code))


def _respuesta_ok(texto: str = "listo", con_tool: bool = False) -> dict:
    mensaje: dict = {"role": "assistant", "content": texto}
    if con_tool:
        mensaje["tool_calls"] = [{"id": "call_9", "type": "function",
                                  "function": {"name": "siguiente_pregunta",
                                               "arguments": "{\"x\": 1}"}}]
    return {"choices": [{"message": mensaje}],
            "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15}}


def test_reintento_ante_rate_limit(monkeypatch):
    monkeypatch.setattr("agent.llm_provider.time.sleep", lambda *_: None)
    respuestas = [_Respuesta(429, {"error": "rate"}, {"retry-after": "0"}),
                  _Respuesta(200, _respuesta_ok(con_tool=True))]
    llamadas = []

    def post(url, json=None, headers=None, timeout=None):
        llamadas.append(json)
        return respuestas.pop(0)

    monkeypatch.setattr("agent.llm_provider.httpx.post", post)
    prov = OpenAICompatibleProvider(_config())
    r = prov.chat([{"role": "user", "content": "hola"}])
    assert len(llamadas) == 2
    assert r.tool_calls[0].name == "siguiente_pregunta"
    assert r.tool_calls[0].arguments == {"x": 1}
    assert r.usage["total_tokens"] == 15
    assert r.proveedor == "groq"


def test_reintento_por_tool_call_invalido(monkeypatch):
    monkeypatch.setattr("agent.llm_provider.time.sleep", lambda *_: None)
    respuestas = [
        _Respuesta(400, {"error": {"message": "Invalid tool call generated",
                                   "failed_generation": {"reason": "no json"}}}),
        _Respuesta(200, _respuesta_ok()),
    ]
    temperaturas = []

    def post(url, json=None, headers=None, timeout=None):
        temperaturas.append(json.get("temperature"))
        return respuestas.pop(0)

    monkeypatch.setattr("agent.llm_provider.httpx.post", post)
    prov = OpenAICompatibleProvider(_config(temperature=0.6))
    r = prov.chat([{"role": "user", "content": "hola"}])
    assert r.content == "listo"
    assert temperaturas == [0.6, 0.4], "reintenta con menos temperatura"


def test_error_http_se_convierte_en_provider_error(monkeypatch):
    from agent.llm_provider import ProviderError

    monkeypatch.setattr("agent.llm_provider.httpx.post",
                        lambda *a, **k: _Respuesta(401, {"error": "invalid api key"}))
    prov = OpenAICompatibleProvider(_config(reintentos=0))
    with pytest.raises(ProviderError) as exc:
        prov.chat([{"role": "user", "content": "hola"}])
    assert "401" in str(exc.value)

