"""Auditoría matemática y de pertinencia del motor (fase 3).

Uso:
    python scripts/auditoria_estadistica.py

Escribe:
    reports/results/auditoria_matematica.json
    reports/results/evidencia_debil.csv

No modifica el motor ni el catálogo: solo lee y recalcula.
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.auditoria import auditar  # noqa: E402
from analysis.comun import RESULTADOS, escribir_csv, escribir_json  # noqa: E402

CAMPOS_DEBIL = [
    "perfil", "posicion", "carrera", "nombre", "area", "puntaje_afinidad",
    "nivel_evidencia", "coincidencias_literales", "coincidencias_lexicas",
    "coincidencias_por_grupo", "similitud_caracteres", "componentes", "aportes",
    "intereses_estudiante", "intereses_carrera", "intereses_no_cubiertos",
    "alternativas_evidencia_fuerte_misma_area", "tratamiento_propuesto",
]


def main() -> int:
    datos = auditar()
    ruta = escribir_json(RESULTADOS / "auditoria_matematica.json", datos)
    filas = []
    for caso in datos["evidencia_debil"]["filas"]:
        filas.append({**caso,
                      "coincidencias_por_grupo": " | ".join(caso["coincidencias_por_grupo"]),
                      "componentes": " | ".join(
                          f"{k}={v}" for k, v in caso["componentes"].items()),
                      "aportes": " | ".join(f"{k}={v}" for k, v in caso["aportes"].items()),
                      "intereses_estudiante": " | ".join(caso["intereses_estudiante"]),
                      "intereses_carrera": " | ".join(caso["intereses_carrera"]),
                      "intereses_no_cubiertos": " | ".join(caso["intereses_no_cubiertos"]),
                      "alternativas_evidencia_fuerte_misma_area": " | ".join(
                          f"{a['id']}:{a['puntaje']}"
                          for a in caso["alternativas_evidencia_fuerte_misma_area"])})
    csv_path = escribir_csv(RESULTADOS / "evidencia_debil.csv", filas, CAMPOS_DEBIL)

    inv = datos["invariantes"]
    print(f"Invariantes aritméticos OK: {inv['ok']} ({inv['filas_revisadas']} filas)")
    print(f"Recomendaciones con evidencia débil: {datos['evidencia_debil']['casos']}"
          f"/{datos['evidencia_debil']['total_top3']}")
    print(f"JSON: {ruta}")
    print(f"CSV:  {csv_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
