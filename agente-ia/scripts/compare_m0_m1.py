"""Comparación rápida M0 vs M1 sobre los diez perfiles ficticios."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from recommender.preprocessing import load_catalog  # noqa: E402
from recommender.scoring import ScoringEngine, m0_config, m1_config  # noqa: E402


def main() -> None:
    catalog = load_catalog()
    m0 = ScoringEngine(catalog, m0_config())
    m1 = ScoringEngine(catalog, m1_config())
    filas = []
    for p in catalog.profiles:
        r0, r1 = m0.rank(p), m1.rank(p)
        top0 = [x["id"] for x in r0["top"]]
        top1 = [x["id"] for x in r1["top"]]
        filas.append({
            "perfil": p.id,
            "M0_n": r0["cantidad_candidatos"], "M0_top3": top0,
            "M1_n": r1["cantidad_candidatos"], "M1_top3": top1,
            "M1_n_debil": sum(x["evidencia_semantica_debil"] for x in r1["top"]),
            "M1_top1": round(r1["top"][0]["puntaje_afinidad"], 2) if r1["top"] else None,
            "coincide_top3": top0 == top1,
        })
        print(json.dumps(filas[-1], ensure_ascii=False))
    cob0 = sum(f["M0_n"] >= 3 for f in filas)
    cob1 = sum(f["M1_n"] >= 3 for f in filas)
    print(f"\nCobertura M0: {cob0}/10 | Cobertura M1: {cob1}/10")
    print("Coincidencia top3:", sum(f["coincide_top3"] for f in filas), "/10")
    out = ROOT / "reports" / "results"
    out.mkdir(parents=True, exist_ok=True)
    (out / "m0_vs_m1.json").write_text(json.dumps(filas, ensure_ascii=False, indent=2),
                                       encoding="utf-8")


if __name__ == "__main__":
    main()
