"""Traza de autonomía del agente: qué decide el LLM y qué decide el motor.

Uso:
    python scripts/traza_autonomia.py                 # proveedor mock (offline)
    python scripts/traza_autonomia.py --live qwen/qwen3.8-27b

Escribe `reports/results/traza_autonomia.json` con la separación explícita:
decisiones del LLM, reglas deterministas, herramientas ejecutadas, resultados
calculados y redacción final. No interpreta nada: transcribe lo que el agente
reporta, incluido `origen` de cada llamada.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.comun import RESULTADOS, escribir_json  # noqa: E402

GUION = [
    ("P01", "Hola, me gusta programar y resolver problemas con lógica. ¿Qué podría estudiar?"),
    ("P01", "Sí, me interesa crear aplicaciones."),
    ("P01", "¿De qué trata C28 y cuánto cuesta al mes?"),
    ("P04", "Me gustan los idiomas y viajar. ¿Qué carreras me recomiendas?"),
]


def resumir_turno(indice: int, perfil: str, mensaje: str, salida: dict) -> dict:
    llamadas = salida.get("herramienta_llamadas") or []
    return {
        "turno": indice,
        "perfil": perfil,
        "mensaje": mensaje,
        "flujo": salida.get("flujo"),
        "modo": salida.get("modo"),
        "decisiones_del_llm": [
            {"herramienta": c.get("herramienta"), "argumentos": c.get("argumentos", {}),
             "ok": c.get("ok"), "omitida": c.get("omitida")}
            for c in llamadas if c.get("origen") == "llm"],
        "reglas_deterministas": [
            {"herramienta": c.get("herramienta"), "argumentos": c.get("argumentos", {}),
             "ok": c.get("ok")}
            for c in llamadas if c.get("origen") == "determinista"],
        "herramientas_ejecutadas": [c["herramienta"] for c in llamadas
                                    if c.get("ok") and not c.get("omitida")],
        "herramientas_omitidas": [{"herramienta": c.get("herramienta"),
                                   "motivo": c.get("omitida")}
                                  for c in llamadas if c.get("omitida")],
        "herramientas_ofrecidas_al_modelo": [
            p.get("herramientas_enviadas") for p in salida.get("peticiones_llm") or []],
        "respuesta_estructurada": salida.get("respuesta_estructurada"),
        "tarjetas_del_motor": [{"id": c["id"], "afinidad": c["puntaje_afinidad"],
                                "evidencia": c["nivel_evidencia_intereses"]}
                               for c in salida.get("recomendaciones") or []],
        "calidad": salida.get("calidad_respuesta"),
        "tokens": salida.get("tokens"),
        "tiempos_ms": {k: v for k, v in (salida.get("tiempos_ms") or {}).items()
                       if k in {"llm_ms", "herramientas_ms", "espera_cuota_ms", "total_ms"}},
        "limite_cuota_s": salida.get("limite_cuota_s"),
        "texto_final": salida.get("respuesta"),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Traza de autonomía del agente")
    parser.add_argument("--live", metavar="MODELO", default=None,
                        help="Usa un proveedor real (gasta cuota). Por defecto: mock.")
    args = parser.parse_args(argv)

    from agent.agent import VocationalAgent
    from agent.llm_provider import LLMConfig, build_provider

    if args.live:
        from agent.llm_provider import cargar_dotenv, configurar_ssl_sistema
        cargar_dotenv()
        configurar_ssl_sistema()
        config = LLMConfig.from_env()
        config.model = args.live
        config.provider = "openai"
        config.espera_interactiva_activa = False
        proveedor = build_provider(config)
    else:
        config = LLMConfig(provider="mock", model="mock-deterministico")
        proveedor = build_provider(config)

    agente = VocationalAgent(config=config, provider=proveedor)
    turnos = []
    for indice, (perfil, mensaje) in enumerate(GUION, start=1):
        inicio = time.perf_counter()
        salida = agente.chat(None, mensaje, profile_id=perfil)
        turnos.append({**resumir_turno(indice, perfil, mensaje, salida),
                       "duracion_s": round(time.perf_counter() - inicio, 2)})
        print(f"turno {indice}: flujo={salida['flujo']} modo={salida['modo']} "
              f"llm={[c['herramienta'] for c in turnos[-1]['decisiones_del_llm']]} "
              f"motor={[c['herramienta'] for c in turnos[-1]['reglas_deterministas']]}")

    salida = {
        "proveedor": "mock" if not args.live else f"groq:{args.live}",
        "nota": ("`decisiones_del_llm` son llamadas que el modelo eligió (origen=llm); "
                 "`reglas_deterministas` son las que ejecuta el agente para no gastar "
                 "llamadas (origen=determinista). Las cifras visibles provienen del motor."),
        "turnos": turnos,
    }
    ruta = escribir_json(RESULTADOS / f"traza_autonomia_{'live' if args.live else 'mock'}.json",
                         salida)
    print(f"JSON: {ruta}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
