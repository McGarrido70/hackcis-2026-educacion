"""Auditoría de tokens: qué consume cada parte del prompt y cuánto se ahorró.

No llama a la red. Construye el contexto real del agente (mismos mensajes, mismas
herramientas) y descompone el coste estimado en: system prompt, estado del perfil,
historial, mensaje del estudiante, definiciones de herramientas y resultados de
herramientas. Compara con la medición real guardada en `reports/results/`.

Uso:
    python scripts/audit_tokens.py
    python scripts/audit_tokens.py --json reports/results/auditoria_tokens.json
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from agent.agent import VocationalAgent  # noqa: E402
from agent.llm_provider import LLMConfig, MockProvider, cargar_dotenv  # noqa: E402
from agent.prompts import SYSTEM_PROMPT  # noqa: E402
from agent.tokens import desglose, estimar_herramientas, estimar_tokens  # noqa: E402
from agent.tools import TOOL_SPECS, compactar_resultado, herramientas_para, openai_tools  # noqa: E402

ESCENARIOS = [
    {"nombre": "primer_turno", "perfil": "P01",
     "mensaje": "Hola, me gusta programar y hacer videos. ¿Qué podría estudiar?"},
    {"nombre": "turno_con_tarjetas", "perfil": "P04",
     "mensaje": "Me gusta cuidar a las personas, pero en casa solo podemos pagar 500 soles."},
    {"nombre": "consulta_carrera", "perfil": "P10",
     "mensaje": "¿Qué tal es C26? Cuéntame requisitos y costos."},
]


def _agente() -> VocationalAgent:
    config = LLMConfig(provider="mock", model="mock-deterministico")
    return VocationalAgent(config=config, provider=MockProvider(config))


def medir(agente: VocationalAgent, escenario: dict) -> dict:
    sesion, _ = agente.store.obtener_o_crear(None, agente.catalog.profile_by_id(
        escenario["perfil"]))
    sesion.agregar_mensaje("user", escenario["mensaje"])
    herramientas = herramientas_para(tiene_intereses=bool(sesion.profile.intereses),
                                     texto=escenario["mensaje"],
                                     maximo=agente.config.max_herramientas_llm)
    ctx = agente._preparar_contexto(sesion, escenario["mensaje"], nombres=herramientas)
    # Resultado de herramienta típico (el que más pesa: recomendar_carreras).
    rec = agente.toolbox.recomendar_carreras(sesion, top_k=3)
    compacto = json.dumps(compactar_resultado("recomendar_carreras", rec),
                          ensure_ascii=False)
    completo = json.dumps(rec, ensure_ascii=False)
    partes = dict(ctx["partes"])
    partes["resultados_herramientas"] = compacto
    desg = desglose(partes)
    return {
        "escenario": escenario["nombre"],
        "herramientas_enviadas": herramientas,
        "desglose": desg,
        "resultado_herramienta_compacto": estimar_tokens(compacto),
        "resultado_herramienta_completo": estimar_tokens(completo),
        "todas_las_herramientas": estimar_herramientas(openai_tools()),
        "herramientas_del_turno": estimar_herramientas(ctx["herramientas"]),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Auditoría de tokens del agente")
    parser.add_argument("--json", default="reports/results/auditoria_tokens.json")
    args = parser.parse_args()
    cargar_dotenv()

    agente = _agente()
    filas = [medir(agente, esc) for esc in ESCENARIOS]
    historico = {}
    ruta = ROOT / "reports" / "results" / "groq_check.json"
    if ruta.exists():
        try:
            datos = json.loads(ruta.read_text(encoding="utf-8"))
            historico = {f.get("modelo"): {
                "tokens_totales": (f.get("tokens") or {}).get("total_tokens"),
                "llamadas_llm": (f.get("tiempos_ms") or {}).get("llamadas_llm"),
                "latencia_s": f.get("latencia_s"),
            } for f in datos if isinstance(f, dict)}
        except json.JSONDecodeError:
            historico = {}

    salida = {
        "system_prompt_caracteres": len(SYSTEM_PROMPT),
        "system_prompt_tokens_estimados": estimar_tokens(SYSTEM_PROMPT),
        "herramientas_totales": len(TOOL_SPECS),
        "escenarios": filas,
        "historico_medido": historico,
        "nota": ("Estimación por caracteres (3.6 car/token). Los valores reales del "
                 "proveedor se registran por llamada en `peticiones_llm`."),
    }
    destino = ROOT / args.json
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"System prompt: {len(SYSTEM_PROMPT)} caracteres "
          f"(~{salida['system_prompt_tokens_estimados']} tokens)")
    print(f"Definiciones de herramientas: {len(TOOL_SPECS)} -> "
          f"~{filas[0]['todas_las_herramientas']} tokens (todas), "
          f"~{filas[0]['herramientas_del_turno']} tokens (subconjunto del turno)")
    for fila in filas:
        print(f"\n[{fila['escenario']}] herramientas={fila['herramientas_enviadas']}")
        for clave, valor in fila["desglose"]["tokens"].items():
            print(f"  {clave:28s} {valor:5d}")
        print(f"  {'TOTAL estimado':28s} {fila['desglose']['total_estimado']:5d}")
        print(f"  resultado compacto vs completo: "
              f"{fila['resultado_herramienta_compacto']} / "
              f"{fila['resultado_herramienta_completo']} tokens")
    if historico:
        print("\nHistórico medido (reports/results/groq_check.json):")
        for modelo, datos in historico.items():
            print(f"  {modelo}: {datos}")
    print(f"\nGuardado en {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
