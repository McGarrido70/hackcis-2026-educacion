"""Verificación del adaptador Groq (compatible OpenAI) del agente Rumbo.

Modo offline (por defecto): valida identificadores de modelo, el payload que se
enviaría y el contrato de herramientas. No usa la red ni necesita credenciales.

Modo en vivo (`--live`): requiere `GROQ_API_KEY` (o `LLM_API_KEY`). Lista los
modelos accesibles con la cuenta, ejecuta un turno real del agente con llamadas
nativas a herramientas y guarda una fila en `reports/results/groq_check.json`.
No modifica ningún resultado histórico.

Uso:
    python scripts/groq_check.py
    $env:GROQ_API_KEY='gsk_...'; python scripts/groq_check.py --live
    python scripts/groq_check.py --live --model openai/gpt-oss-20b

Documentación usada (consultada para este script):
    https://console.groq.com/docs/openai
    https://console.groq.com/docs/tool-use/local-tool-calling
    https://console.groq.com/docs/models
    https://console.groq.com/docs/rate-limits
"""
from __future__ import annotations

import json
import os
import sys
import time
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from agent.agent import VocationalAgent  # noqa: E402
from agent.http_client import configurar_ssl_sistema, get as http_get, info_ssl  # noqa: E402
from agent.llm_provider import (  # noqa: E402
    GROQ_BASE_URL, LLMConfig, OpenAICompatibleProvider, ToolCall, cargar_dotenv,
)
from agent.tools import openai_tools  # noqa: E402

# Identificadores verificados en https://console.groq.com/docs/models
MODELOS_DOCUMENTADOS = ("openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b")
MENSAJE = "Hola, me gusta programar y hacer videos. ¿Qué podría estudiar?"


def config_groq(modelo: str | None = None) -> LLMConfig:
    # Las credenciales del `.env` deben estar cargadas ANTES de leer el entorno:
    # antes este script construía la configuración a mano y no veía GROQ_API_KEY
    # del archivo (solo funcionaba exportando la variable en la terminal).
    cargar_dotenv()
    configurar_ssl_sistema()
    # El script siempre apunta a Groq salvo que el entorno diga otra URL de Groq:
    # así no hereda un LLM_BASE_URL de Ollama por accidente.
    base = (os.getenv("LLM_BASE_URL") or "").strip()
    if "groq.com" not in base.lower():
        base = GROQ_BASE_URL
    modelo_env = (os.getenv("LLM_MODEL") or "").strip()
    elegido = modelo or (modelo_env if "/" in modelo_env else "openai/gpt-oss-120b")
    return LLMConfig(
        provider="openai",
        model=elegido,
        api_key=os.getenv("GROQ_API_KEY") or os.getenv("LLM_API_KEY") or None,
        base_url=base.rstrip("/"),
        timeout=float(os.getenv("LLM_TIMEOUT", "90")),
        max_tokens=int(os.getenv("LLM_MAX_TOKENS", "512")),
        reasoning_effort=(os.getenv("LLM_REASONING_EFFORT") or "").strip().lower() or None,
        max_tool_calls=int(os.getenv("LLM_MAX_TOOL_CALLS", "4")),
        historial_mensajes=int(os.getenv("LLM_HISTORY_MESSAGES", "4")),
        presupuesto_tokens=int(os.getenv("LLM_TOKEN_BUDGET", "4000")),
        espera_maxima_cuota_s=float(os.getenv("LLM_QUOTA_MAX_WAIT", "20")),
        # Corrida de diagnóstico/banco: puede esperar la ventana completa.
        espera_interactiva_activa=False,
    )


def verificar_offline(config: LLMConfig) -> dict:
    """Comprueba el contrato sin red: modelos, payload, tools y límites."""
    herramientas = openai_tools()
    nombres = [t["function"]["name"] for t in herramientas]
    ejemplo = [
        {"role": "system", "content": "sos Rumbo"},
        {"role": "assistant", "content": "",
         "tool_calls": [ToolCall("call_1", "recomendar_carreras", {"top_k": 3})]},
        {"role": "tool", "tool_call_id": "call_1", "name": "recomendar_carreras",
         "content": "{\"ok\": true}"},
    ]
    payload = OpenAICompatibleProvider(config).construir_payload(ejemplo, tools=herramientas)
    json.dumps(payload)
    return {
        "proveedor_etiqueta": config.etiqueta_proveedor,
        "modelo": config.model,
        "modelo_documentado": config.model in MODELOS_DOCUMENTADOS,
        "base_url": config.base_url,
        "api_key_configurada": bool(config.api_key),
        "max_completion_tokens": payload.get("max_completion_tokens"),
        "reasoning_effort": payload.get("reasoning_effort"),
        "tool_choice": payload.get("tool_choice"),
        "herramientas": nombres,
        "tiene_presentar_respuesta": "presentar_respuesta" in nombres,
        "mensajes_con_name": any("name" in m for m in payload["messages"]),
    }


def listar_modelos(config: LLMConfig) -> list[str]:
    r = http_get(f"{config.base_url}/models",
                 headers={"Authorization": f"Bearer {config.api_key}"}, timeout=20)
    r.raise_for_status()
    return sorted(m["id"] for m in r.json().get("data", []))


def turno_real(config: LLMConfig, fase: str = "optimizado") -> dict:
    agente = VocationalAgent(config=config, provider=OpenAICompatibleProvider(config))
    inicio = time.perf_counter()
    salida = agente.chat(None, MENSAJE, profile_id="P01")
    latencia = round(time.perf_counter() - inicio, 2)
    ids_catalogo = {c.id for c in agente.catalog.careers}
    tarjetas = [c["id"] for c in salida["recomendaciones"]]
    llamadas = salida["herramienta_llamadas"]
    cuota = (agente.provider.cuota.resumen()
             if getattr(agente.provider, "cuota", None) is not None else None)
    return {
        "proveedor": salida.get("proveedor"),
        "modelo": salida.get("modelo"),
        "fase": fase,
        "fecha_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "latencia_s": latencia,
        "modo": salida["modo"],
        "flujo": salida.get("flujo"),
        "respuesta_estructurada": salida.get("respuesta_estructurada"),
        "herramientas_solicitadas": [c["herramienta"] for c in llamadas],
        "herramientas_ok": all(c.get("ok") for c in llamadas) if llamadas else None,
        "tarjetas": tarjetas,
        "tarjetas_validas": set(tarjetas) <= ids_catalogo,
        "nota_verificacion": salida.get("nota_verificacion"),
        "calidad_respuesta": salida.get("calidad_respuesta"),
        "error_llm": salida.get("error_llm"),
        "tokens": salida.get("tokens"),
        "tokens_por_llamada": salida.get("tokens_por_llamada"),
        "peticiones_llm": salida.get("peticiones_llm"),
        "cuota": cuota,
        "tiempos_ms": salida.get("tiempos_ms"),
        "muestra_respuesta": salida["respuesta"][:300],
    }


def guardar(filas: list[dict]) -> Path:
    destino = ROOT / "reports" / "results" / "groq_check.json"
    destino.parent.mkdir(parents=True, exist_ok=True)
    previas: list[dict] = []
    if destino.exists():
        try:
            previas = json.loads(destino.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            previas = []
    por_modelo = {(f.get("modelo"), f.get("proveedor"), f.get("fase", "fase1")): f
                  for f in previas}
    for fila in filas:
        por_modelo[(fila.get("modelo"), fila.get("proveedor"),
                    fila.get("fase", "optimizado"))] = fila
    destino.write_text(json.dumps(list(por_modelo.values()), ensure_ascii=False, indent=2),
                       encoding="utf-8")
    return destino


def main() -> int:
    argumentos = [a for a in sys.argv[1:] if a.strip()]
    en_vivo = "--live" in argumentos
    piloto = "--pilot" in argumentos
    fase = "optimizado"
    if "--fase" in argumentos:
        indice = argumentos.index("--fase")
        if indice + 1 < len(argumentos):
            fase = argumentos[indice + 1]
    modelo = None
    if "--model" in argumentos:
        indice = argumentos.index("--model")
        if indice + 1 < len(argumentos):
            modelo = argumentos[indice + 1]
    config = config_groq(modelo)

    offline = verificar_offline(config)
    offline["ssl"] = info_ssl()
    print(json.dumps({"offline": offline}, ensure_ascii=False, indent=2))
    if not offline["modelo_documentado"]:
        print(f"AVISO: {config.model!r} no está en {MODELOS_DOCUMENTADOS}. "
              "Verifica el id en https://console.groq.com/docs/models")

    if not config.api_key:
        print("\nSin credenciales: no se ejecutó ninguna prueba real (no se inventan resultados).")
        print("Configura así y repite con --live:")
        print("  $env:LLM_PROVIDER='openai'")
        print(f"  $env:LLM_BASE_URL='{GROQ_BASE_URL}'")
        print("  $env:LLM_MODEL='openai/gpt-oss-120b'")
        print("  $env:GROQ_API_KEY='gsk_...'   # nunca lo subas al repositorio")
        print("  python scripts/groq_check.py --live")
        return 0

    if not en_vivo:
        print("\nCredenciales detectadas: usa --live para la prueba real.")
        return 0

    modelos = listar_modelos(config)
    disponibles = [m for m in MODELOS_DOCUMENTADOS if m in modelos]
    print(json.dumps({"modelos_disponibles_para_la_cuenta": disponibles,
                      "total_modelos": len(modelos), "ssl": info_ssl()},
                     ensure_ascii=False, indent=2))
    filas = []
    for nombre in ([modelo] if modelo else (disponibles[:1] if piloto else disponibles)):
        try:
            fila = turno_real(replace(config, model=nombre), fase)
        except Exception as exc:  # un modelo caído no impide probar el resto
            fila = {"proveedor": "groq", "modelo": nombre,
                    "error": f"{type(exc).__name__}: {exc}"}
        filas.append(fila)
        print(json.dumps(fila, ensure_ascii=False))
        if not piloto:
            time.sleep(2)
    print(f"Resultados guardados en {guardar(filas)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

