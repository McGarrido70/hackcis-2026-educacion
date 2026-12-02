"""Evaluación de preguntas adaptativas con escenarios sintéticos — fase 3.

Uso:
    python scripts/preguntas_adaptativas.py

Escribe `reports/results/preguntas_adaptativas.csv` (un paso por fila) y
`preguntas_adaptativas_resumen.json` (agregados por política + auditoría de la
función de entropía).
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.comun import RESULTADOS, escribir_csv, escribir_json  # noqa: E402
from analysis.preguntas import evaluar_todo  # noqa: E402

CAMPOS = ["perfil", "politica", "paso", "escenario", "pregunta_id", "tipo",
          "ganancia_esperada_bits", "ganancia_realizada_bits",
          "cambio_entropia_candidatas_bits", "respuesta_sintetica",
          "clase_respuesta", "candidatas_antes", "candidatas_despues", "jaccard_top3",
          "tau_ranking", "empates_antes", "empates_despues", "margen_antes",
          "margen_despues", "entropia_top3_antes", "entropia_top3_despues",
          "fuerte_en_top3_antes", "fuerte_en_top3_despues"]


def main() -> int:
    resultado = evaluar_todo()
    ruta = escribir_csv(RESULTADOS / "preguntas_adaptativas.csv", resultado["filas"], CAMPOS)
    escribir_json(RESULTADOS / "preguntas_adaptativas_resumen.json", resultado["resumen"])
    for politica, datos in resultado["resumen"]["politicas"].items():
        print(f"{politica:<8} preguntas={datos['preguntas_totales']:>3} "
              f"cambia_top3={datos['perfiles_con_cambio_de_top3']}/10 "
              f"delta_candidatas={datos['reduccion_de_candidatas_total']:>3} "
              f"delta_empates={datos['reduccion_de_empates_total']:>3} "
              f"ganancia_esperada={datos['ganancia_esperada_total_bits']:>7} bits "
              f"realizada={datos['ganancia_realizada_total_bits']} bits "
              f"cambio_firmado={datos['cambio_entropia_candidatas_total_bits']} bits")
    print(f"CSV: {ruta} ({len(resultado['filas'])} pasos)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
