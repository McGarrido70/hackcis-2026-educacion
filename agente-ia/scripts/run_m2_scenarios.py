"""Escenario SINTÉTICO de conversación adaptativa (M2) para P01, P04, P08 y P10.

IMPORTANTE: las respuestas de este script NO son respuestas reales de estudiantes.
Se generan con una regla explícita y se marcan como escenario sintético para
ilustrar el mecanismo de preguntas. No se usan para afirmar mejoras de precisión.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from recommender.adaptive_questions import (  # noqa: E402
    AdaptiveQuestionSelector, apply_answer, shannon_entropy,
)
from recommender.preprocessing import load_catalog  # noqa: E402
from recommender.scoring import ScoringEngine, m1_config  # noqa: E402

# Preferencias fijadas a mano SOLO para el escenario sintético.
ESCENARIO = {
    "P01": {"si": {"crear aplicaciones", "redes", "seguridad digital", "resolver problemas"}},
    "P04": {"si": {"idiomas", "viajar", "atender personas", "contar historias"}},
    "P08": {"si": {"debatir", "justicia", "sociedad", "leer", "enseñar"}},
    "P10": {"si": {"diseño", "creatividad", "medios", "redes sociales", "contar historias"}},
}


def simulate_answer(question: dict, si_labels: set[str]) -> str:
    if question["tipo"] == "interes":
        etiqueta = question["id"].split(":", 1)[1]
        return "Sí, me interesa" if etiqueta in si_labels else "No, no me interesa"
    if question["id"] == "preferencia:tipo":
        return "ambos"
    if question["id"] == "preferencia:duracion":
        return "ambas"
    if question["id"] == "presupuesto:rango":
        return "entre 900 y 1500"
    return "No estoy seguro/a"


def main() -> None:
    catalog = load_catalog()
    engine = ScoringEngine(catalog, m1_config())
    selector = AdaptiveQuestionSelector(catalog, engine)
    salida = []
    for pid in ("P01", "P04", "P08", "P10"):
        profile = catalog.profile_by_id(pid)
        assert profile is not None
        inicial = engine.rank(profile)
        intervenciones = []
        while True:
            step = selector.select(profile)
            if not step["pregunta"]:
                motivo = step["motivo_fin"]
                break
            q = step["pregunta"]
            respuesta = simulate_answer(q, ESCENARIO[pid]["si"])
            aplicado = apply_answer(profile, q, respuesta, catalog)
            r = engine.rank(profile)
            intervenciones.append({
                "pregunta": q["pregunta"], "id": q["id"],
                "ganancia_bits": q["ganancia_informacion_bits"],
                "respuesta_sintetica": respuesta,
                "cambios": aplicado["cambios"],
                "top3_despues": [x["id"] for x in r["top"]],
                "candidatos_despues": r["cantidad_candidatos"],
            })
            if len(intervenciones) > 10:
                motivo = "corte_de_seguridad"
                break
        final = engine.rank(profile)
        salida.append({
            "perfil": pid,
            "escenario": "sintetico_declarado",
            "top3_inicial": [x["id"] for x in inicial["top"]],
            "top3_final": [x["id"] for x in final["top"]],
            "candidatos_inicial": inicial["cantidad_candidatos"],
            "candidatos_final": final["cantidad_candidatos"],
            "preguntas": intervenciones,
            "motivo_fin": motivo,
            # Métrica exploratoria sobre el top-k, NO una probabilidad de elección.
            "entropia_afinidad_top3_inicial_bits": round(
                shannon_entropy([x["puntaje_afinidad"] for x in inicial["top"]]), 4),
            "entropia_afinidad_top3_final_bits": round(
                shannon_entropy([x["puntaje_afinidad"] for x in final["top"]]), 4),
        })
        print(json.dumps(salida[-1], ensure_ascii=False))
    out = ROOT / "reports" / "results" / "m2_escenarios_sinteticos.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
