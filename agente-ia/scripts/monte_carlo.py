"""Simulación Monte Carlo de pesos (10 000 por perfil y κ) — fase 3.

Uso:
    python scripts/monte_carlo.py

Escribe `reports/results/monte_carlo.csv`, el resumen con la justificación del
diseño Dirichlet y las figuras de estabilidad.
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.comun import RESULTADOS, escribir_csv, escribir_json  # noqa: E402
from analysis.graficos import barras_estabilidad, heatmap_monte_carlo  # noqa: E402
from analysis.monte_carlo import simular_todo  # noqa: E402

CAMPOS = ["kappa", "perfil", "carrera", "nombre", "area", "nivel_evidencia",
          "afinidad_base", "rank_base", "freq_top1", "freq_top3", "pos_mediana",
          "pos_sd", "pos_p05", "pos_p95"]


def main() -> int:
    resultado = simular_todo()
    ruta = escribir_csv(RESULTADOS / "monte_carlo.csv", resultado["filas"], CAMPOS)
    escribir_json(RESULTADOS / "monte_carlo_resumen.json", resultado["resumen"])
    figuras = [
        heatmap_monte_carlo(resultado["filas"], kappa=200),
        barras_estabilidad(resultado["resumen"]["estabilidad_por_perfil"]),
    ]
    for fila in resultado["resumen"]["estabilidad_por_perfil"]:
        print(f"{fila['perfil']} κ={fila['kappa']:<5} "
              f"Jaccard={fila['jaccard_top3_media']:.3f} "
              f"top3 idéntico={fila['perfil_estable_top3']:.1%} "
              f"top1 conservado={fila['prob_conserva_top1']:.3f}")
    print(f"CSV: {ruta} ({len(resultado['filas'])} filas)")
    for figura in figuras:
        print(f"Figura: {figura}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
