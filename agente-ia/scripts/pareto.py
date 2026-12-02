"""Frontera de Pareto afinidad × costo (× duración si es preferencia) — fase 3.

Uso:
    python scripts/pareto.py
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.comun import RESULTADOS, escribir_csv, escribir_json  # noqa: E402
from analysis.graficos import mapa_pareto  # noqa: E402
from analysis.pareto import ESCENARIOS, analizar  # noqa: E402

CAMPOS = ["perfil", "escenario", "carrera", "nombre", "area", "afinidad", "costo_ref",
          "duracion_anios", "no_dominado", "dominado_por", "rango_afinidad",
          "en_top3_vocacional", "costo_no_registrado", "delta_afinidad_vs_max",
          "delta_costo_vs_max", "prefiere_carrera_corta", "n_candidatas_escenario",
          "excluidas_costo_no_registrado"]


def main() -> int:
    resultado = analizar()
    ruta = escribir_csv(RESULTADOS / "pareto.csv", resultado["filas"], CAMPOS)
    escribir_json(RESULTADOS / "pareto_resumen.json", resultado["resumen"])
    figuras = [mapa_pareto(resultado["filas"], esc) for esc in ESCENARIOS]
    for perfil, datos in resultado["resumen"]["perfiles"].items():
        print(f"{perfil} top3={datos['top3_vocacional']} "
              f"frontera_min={datos['frontera']['costo_min_registrado']} "
              f"frontera_max={datos['frontera']['costo_max']} "
              f"candidatas_min={datos['candidatas']['costo_min_registrado']} "
              f"excluidas_por_cero={datos['excluidas_costo_min_cero']}")
    print(f"CSV: {ruta} ({len(resultado['filas'])} filas)")
    for figura in [f for f in figuras if f]:
        print(f"Figura: {figura}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
