"""EDA reproducible del catálogo Manantial (solo lectura).

Imprime un resumen en JSON de la estructura del catálogo para el informe
`reports/eda.md`: conteos, distribuciones y datos faltantes.
"""
from __future__ import annotations

import collections
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from recommender.preprocessing import load_catalog  # noqa: E402


def main() -> None:
    catalog = load_catalog()
    carreras = catalog.careers
    tipos = collections.Counter(c.tipo for c in carreras)
    areas = collections.Counter(c.area for c in carreras)
    duraciones = collections.Counter(c.duracion_anios for c in carreras)
    costos_min = [c.costo_min for c in carreras]
    costos_max = [c.costo_max for c in carreras]
    resumen = {
        "carreras": len(carreras),
        "perfiles_demo": len(catalog.profiles),
        "vocabulario_intereses": len(catalog.interest_vocabulary),
        "tipos": dict(tipos),
        "areas": dict(areas),
        "duracion_anios": {str(k): v for k, v in sorted(duraciones.items())},
        "costo_min": {"min": min(costos_min), "max": max(costos_min),
                      "mediana": sorted(costos_min)[len(costos_min) // 2]},
        "costo_max": {"min": min(costos_max), "max": max(costos_max),
                      "mediana": sorted(costos_max)[len(costos_max) // 2]},
        "costo_min_cero": sum(c.costo_min_cero for c in carreras),
        "sin_intereses_requeridos": sum(1 for c in carreras if not c.intereses),
        "sin_requisitos": sum(1 for c in carreras if not c.requisitos),
        "sin_curso_afin": sum(1 for c in carreras if not c.cursos),
        "sin_salidas_laborales": sum(1 for c in carreras if not c.salidas),
        "perfiles_sin_presupuesto": sum(
            1 for p in catalog.profiles if p.presupuesto_mensual_soles is None),
        "perfiles_sin_intereses": sum(1 for p in catalog.profiles if not p.intereses),
    }
    print(json.dumps(resumen, ensure_ascii=False, indent=2))
    out = ROOT / "reports" / "results" / "eda_resumen.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(resumen, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
