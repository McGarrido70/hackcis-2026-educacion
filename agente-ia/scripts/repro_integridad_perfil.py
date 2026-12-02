"""Reproducción de la conversación de ocho turnos con el proveedor real (Qwen/Groq).

Guarda la evidencia en `reports/results/integridad_perfil_qwen.json`. Si la cuota
o la red fallan, el agente responde con el motor determinista y el JSON lo dice
(`modo` por turno): la evidencia no se maquilla.

Uso:  python scripts/repro_integridad_perfil.py     (requiere clave y cuota)
"""
from __future__ import annotations

import json
from pathlib import Path

from agent.agent import VocationalAgent
from agent.llm_provider import LLMConfig, cargar_dotenv

TURNOS = [
    "Me gusta el diseño de gráficos.",
    "Me interesa mucho también los datos.",
    "Organizarlos, usarlos como datos para sacar ideas y conclusiones de negocio, "
    "no tengo mucha economía.",
    "Podría gastar para el pasaje y poco más.",
    "Me gusta mucho programar.",
    "Soy del colegio Trilce.",
    "A ver, dime.",
    "Sí, los códigos son lo mío.",
]

cargar_dotenv()
config = LLMConfig.from_env()
print(f"proveedor={config.provider} modelo={config.model}")
agente = VocationalAgent(config=config)
print(f"proveedor_activo={getattr(agente.provider, 'nombre', type(agente.provider).__name__)}")

sid = None
turnos = []
for i, texto in enumerate(TURNOS, 1):
    salida = agente.chat(sid, texto)
    sid = salida["session_id"]
    perfil = salida["estado"]["perfil"]
    pendiente = (salida["pregunta_pendiente"] or {}).get("id")
    turnos.append({
        "turno": i, "mensaje": texto, "modo": salida["modo"],
        "intereses": perfil["intereses"],
        "descartados": perfil["intereses_descartados"],
        "inferidos": perfil["intereses_inferidos_pendientes"],
        "presupuesto": perfil["presupuesto_mensual_soles"],
        "restriccion_economica": perfil["restriccion_economica"],
        "pregunta_pendiente": pendiente,
        "ajustes": salida.get("ajustes"),
        "error_llm": salida.get("error_llm"),
        "verificacion": salida.get("verificacion"),
        "tokens": salida.get("tokens"),
        "respuesta": (salida.get("respuesta") or "")[:400],
    })
    print(f"T{i} modo={salida['modo']} intereses={perfil['intereses']} "
          f"presupuesto={perfil['presupuesto_mensual_soles']} "
          f"restr={perfil['restriccion_economica']} pregunta={pendiente}")

final = turnos[-1]
prohibidos = {"construcción", "creatividad", "dibujar"}
evidencia = {
    "proveedor": config.provider, "modelo": config.model,
    "turnos": turnos,
    "intereses_finales": final["intereses"],
    "no_debe_aparecer": sorted(prohibidos),
    "prohibidos_presentes": sorted(prohibidos & set(final["intereses"])),
    "presupuesto_inventado": final["presupuesto"],
    "restriccion_economica": final["restriccion_economica"],
}
destino = (Path(__file__).resolve().parents[1] / "reports" / "results"
           / "integridad_perfil_qwen.json")
destino.parent.mkdir(parents=True, exist_ok=True)
destino.write_text(json.dumps(evidencia, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"\nJSON: {destino}")
print(f"prohibidos presentes: {evidencia['prohibidos_presentes']}")
