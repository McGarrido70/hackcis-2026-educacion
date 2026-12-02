"""Comparación de proveedores LLM: latencia, uso de herramientas y calidad de cierre.

Mide un turno completo del agente (mismo mensaje y perfil) para cada modelo de
la lista. Guarda la última medición por modelo en `reports/results/llm_bench.json`
y su equivalente tabular `reports/results/llm_bench.csv`; la versión anterior del
JSON se archiva en `reports/results/historial/` (nunca se pierde una medición).

Cada fila incluye modo final, `respuesta_estructurada`, herramientas solicitadas,
si respetó el catálogo, tokens y el desglose de latencia `tiempos_ms`.

Uso:
    $env:LLM_PROVIDER='ollama'
    python scripts/bench_llm.py qwen3:1.7b,qwen2.5-coder:1.5b

    # o indicando el proveedor primero
    python scripts/bench_llm.py mock mock
    python scripts/bench_llm.py ollama qwen3:1.7b

    # o sin argumentos, con la lista en el entorno
    $env:LLM_BENCH_MODELS='qwen3:1.7b'
    python scripts/bench_llm.py

No evalúa "inteligencia" del modelo: registra hechos verificables del turno
(modo, herramientas válidas, si respetó el catálogo) y la latencia.
"""
from __future__ import annotations

import csv
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from agent.agent import VocationalAgent  # noqa: E402
from agent.llm_provider import LLMConfig, build_provider  # noqa: E402

MENSAJE = "Hola, me gusta programar y hacer videos. ¿Qué podría estudiar?"
PERFIL = "P01"


def evaluar(modelo: str, provider: str) -> dict:
    config = LLMConfig.from_env()
    config.provider = provider
    config.model = modelo
    # Medición de banco: no se aplica el tope interactivo de espera por cuota.
    config.espera_interactiva_activa = False
    agente = VocationalAgent(config=config, provider=build_provider(config))
    inicio = time.perf_counter()
    salida = agente.chat(None, MENSAJE, PERFIL)
    latencia = round(time.perf_counter() - inicio, 1)
    ids_catalogo = {c.id for c in agente.catalog.careers}
    tarjetas = [c["id"] for c in salida["recomendaciones"]]
    llamadas = salida["herramienta_llamadas"]
    return {
        "proveedor": provider,
        "modelo": modelo,
        "latencia_s": latencia,
        "modo": salida["modo"],
        "error_llm": salida["error_llm"],
        "respuesta_estructurada": salida.get("respuesta_estructurada"),
        "herramientas": [h["herramienta"] for h in llamadas],
        "herramientas_ok": all(h.get("ok") for h in llamadas) if llamadas else None,
        "tarjetas_validas": set(tarjetas) <= ids_catalogo,
        "tarjetas": tarjetas,
        "largo_respuesta": len(salida["respuesta"]),
        "nota_verificacion": salida.get("nota_verificacion"),
        "pregunta_pendiente": (salida["pregunta_pendiente"] or {}).get("id"),
        "tokens": salida.get("tokens"),
        "tiempos_ms": salida.get("tiempos_ms"),
        "muestra_respuesta": salida["respuesta"][:280],
    }


def main() -> None:
    proveedores = {"mock", "ollama", "openai", "anthropic"}
    argumentos = [a.strip() for a in sys.argv[1:] if a.strip()]
    provider = os.environ.get("LLM_PROVIDER", "ollama").strip().lower()
    if argumentos and argumentos[0].lower() in proveedores:
        provider = argumentos.pop(0).lower()
    modelos = [m.strip() for m in ",".join(argumentos).split(",") if m.strip()]
    if not modelos:
        modelos = [m.strip() for m in
                   os.environ.get("LLM_BENCH_MODELS", "").split(",") if m.strip()]
    if not modelos:
        modelos = ["mock"]
        provider = "mock"
    filas = []
    for modelo in modelos:
        try:
            fila = evaluar(modelo, provider)
        except Exception as exc:  # un modelo roto no debe impedir medir el resto
            fila = {"proveedor": provider, "modelo": modelo, "error": f"{type(exc).__name__}: {exc}"}
        filas.append(fila)
        print(json.dumps(fila, ensure_ascii=False))
    out = ROOT / "reports" / "results" / "llm_bench.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    previas: list[dict] = []
    if out.exists():
        try:
            previas = json.loads(out.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            previas = []
        # Copia de seguridad: los resultados históricos nunca se pierden.
        historial = out.parent / "historial"
        historial.mkdir(parents=True, exist_ok=True)
        sello = time.strftime("%Y%m%d-%H%M%S")
        (historial / f"llm_bench_{sello}.json").write_text(
            json.dumps(previas, ensure_ascii=False, indent=2), encoding="utf-8")
    # Se conserva la última medición de cada modelo y se actualiza solo esa fila.
    por_modelo = {(f.get("proveedor"), f.get("modelo")): f for f in previas}
    for fila in filas:
        por_modelo[(fila.get("proveedor"), fila.get("modelo"))] = fila
    todas = list(por_modelo.values())
    out.write_text(json.dumps(todas, ensure_ascii=False, indent=2), encoding="utf-8")

    # CSV equivalente (una fila por modelo, última medición).
    destino_csv = out.with_suffix(".csv")
    columnas = ["proveedor", "modelo", "latencia_s", "modo", "respuesta_estructurada",
                "herramientas", "herramientas_ok", "tarjetas", "tarjetas_validas",
                "largo_respuesta", "nota_verificacion", "pregunta_pendiente",
                "tokens_total", "error_llm"]
    with destino_csv.open("w", encoding="utf-8", newline="") as fh:
        escritor = csv.DictWriter(fh, fieldnames=columnas, extrasaction="ignore")
        escritor.writeheader()
        for fila in todas:
            escritor.writerow({**fila,
                               "herramientas": ";".join(fila.get("herramientas") or []),
                               "tarjetas": ";".join(fila.get("tarjetas") or []),
                               "tokens_total": (fila.get("tokens") or {}).get("total_tokens")})



if __name__ == "__main__":
    main()
