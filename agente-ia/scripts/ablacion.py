"""Estudio de ablación de componentes (fase 3).

Uso:
    python scripts/ablacion.py

Escribe `reports/results/ablacion.csv` (una fila por variante del modelo).
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.ablacion import NOTA_CSV, estudio_ablacion  # noqa: E402
from analysis.comun import RESULTADOS, escribir_csv, escribir_json  # noqa: E402
from analysis.graficos import barras_ablacion  # noqa: E402

CAMPOS = [
    "modelo", "similitud", "pesos_normalizados", "umbral_evidencia",
    "perfiles_con_tres", "candidatas_media", "candidatas_min", "candidatas_max",
    "top3_fuerte_pct", "top3_moderada_pct", "top3_debil_pct", "top3_sin_evidencia_pct",
    "perfiles_empate_top1", "filas_empatadas", "areas_distintas_en_top3_media",
    "carreras_distintas_en_top3", "jaccard_top3_vs_completo", "tau_media_vs_completo",
    "top1_igual_que_completo", "solapamiento_top3_total", "nota",
]


def main() -> int:
    filas = estudio_ablacion()
    for fila in filas:
        fila["nota"] = NOTA_CSV
    ruta = escribir_csv(RESULTADOS / "ablacion.csv", filas, CAMPOS)
    escribir_json(RESULTADOS / "ablacion_metadatos.json", {
        "nota": NOTA_CSV,
        "variantes": [f["modelo"] for f in filas],
        "interpretacion": ("Cada variante se recalcula con el MISMO motor; solo cambia "
                           "el método de similitud, los pesos o el umbral. Un peso en 0 "
                           "equivale a eliminar el componente (el resto se renormaliza)."),
    })
    for fila in filas:
        print(f"{fila['modelo']:<24} cob={fila['perfiles_con_tres']}/10 "
              f"n={fila['candidatas_media']:>5} fuerte={fila['top3_fuerte_pct']:>5}% "
              f"debil={fila['top3_debil_pct']:>5}% "
              f"J={fila['jaccard_top3_vs_completo']}")
    print(f"CSV: {ruta}")
    figura = barras_ablacion(filas)
    if figura:
        print(f"Figura: {figura}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
