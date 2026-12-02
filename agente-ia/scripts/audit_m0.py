"""Verificación independiente del motor M0 original (motor_vocacional.py).

Reimplementa la lógica declarada sin importar el script, para comprobar los
números de referencia del informe inicial: candidatos literales por perfil y
cobertura de tres candidatos.
"""
import csv
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
NOTAS = {"AD": 1.0, "A": 2 / 3, "B": 1 / 3, "C": 0.0}


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKC", s or "")
    return " ".join(s.strip().casefold().split())


def tags(s: str) -> set[str]:
    return {norm(x) for x in (s or "").split(";") if x.strip()}


def load(name: str) -> list[dict]:
    with (DATA / name).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def main() -> None:
    carreras = load("manantial-carreras.csv")
    perfiles = load("manantial-perfiles.csv")
    referencia = {"P01": 7, "P02": 9, "P03": 6, "P04": 2, "P05": 6,
                  "P06": 5, "P07": 6, "P08": 2, "P09": 3, "P10": 0}
    print(f"carreras={len(carreras)} perfiles={len(perfiles)}")
    cobertura = 0
    for p in perfiles:
        intereses = tags(p["intereses"])
        candidatos = []
        for c in carreras:
            comunes = intereses & tags(c["intereses_afines"])
            if not comunes:
                continue
            i = len(comunes) / len(intereses)
            cursos = [x.strip() for x in c["cursos_relacionados"].split(";") if x.strip()]
            notas = [NOTAS[p["nota_" + x]] for x in cursos if p.get("nota_" + x) in NOTAS]
            # ¿coinciden TODOS los cursos con columnas de nota? (auditoría de acentos)
            faltantes = [x for x in cursos if p.get("nota_" + x) not in NOTAS]
            a = sum(notas) / len(cursos) if len(notas) == len(cursos) else None
            s = (0.7 * i + 0.3 * a) if a is not None else i
            candidatos.append((round(100 * s, 4), c["id"], sorted(comunes), faltantes))
        candidatos.sort(key=lambda x: (-x[0], x[1]))
        ok = len(candidatos) >= 3
        cobertura += ok
        empate = "-"
        if len(candidatos) > 1 and candidatos[0][0] == candidatos[1][0]:
            empate = "EMPATE EN TOP1"
        faltantes = sorted({f for c in candidatos for f in c[3]})
        print(
            f"{p['id']}: n={len(candidatos)} (ref {referencia[p['id']]}) "
            f"top3={[c[1] for c in candidatos[:3]]} {empate}"
            f"{' | cursos sin columna: ' + str(faltantes) if faltantes else ''}"
        )
    print(f"Cobertura >=3: {cobertura}/{len(perfiles)}")


if __name__ == "__main__":
    main()
