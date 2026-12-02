"""Utilidades compartidas del análisis estadístico (sin estado global).

Todo lo que se calcula aquí reutiliza el motor real: si una fórmula cambiara en
`recommender/`, los análisis cambiarían con ella. Esa es la garantía de que el
informe no describe un sistema distinto del que se ejecuta.
"""
from __future__ import annotations

import csv
import json
import math
from pathlib import Path
from typing import Iterable

from recommender.preprocessing import (
    Catalog, Career, StudentProfile, load_catalog, normalize,
)
from recommender.scoring import ModelConfig, ScoringEngine, Weights, m1_config
from recommender.similarity import interest_evidence

ROOT = Path(__file__).resolve().parent.parent
RESULTADOS = ROOT / "reports" / "results"
FIGURAS = ROOT / "reports" / "figures"


def cargar_catalogo() -> Catalog:
    return load_catalog()


def motor(similitud: str = "hybrid", pesos: Weights | None = None,
          umbral: float = 0.05, nombre: str = "M1",
          grade_scheme: str = "m0_uniforme") -> ScoringEngine:
    config = ModelConfig(nombre=nombre, similitud=similitud,
                         pesos=pesos or Weights(), umbral_evidencia=umbral,
                         grade_scheme=grade_scheme)
    return ScoringEngine(cargar_catalogo(), config)


def afinidad(pesos: dict[str, float], componentes: dict[str, float | None]) -> float | None:
    """Repite EXACTAMENTE la fórmula del motor (renormalización incluida).

    `afinidad = 100 · Σ(p_k·c_k)/Σ(p_k)` sobre los componentes disponibles.
    """
    disponibles = {k: v for k, v in componentes.items() if v is not None}
    suma = sum(pesos[k] for k in disponibles)
    if suma <= 0:
        return None
    return 100.0 * sum(pesos[k] * disponibles[k] for k in disponibles) / suma



def matriz_componentes(engine: ScoringEngine, profile: StudentProfile) -> dict[str, dict]:
    """Componentes de TODAS las carreras, sin el filtro de candidatura.

    El motor devuelve solo las carreras con evidencia suficiente; para auditar el
    filtro hace falta ver también las descartadas y por qué. `elegible` replica
    la condición real de `ScoringEngine._evaluar_carrera`.
    """
    from recommender.similarity import label_groups

    pesos = engine.config.pesos.normalized()
    filas: dict[str, dict] = {}
    for career in engine.catalog.careers:
        ev = interest_evidence(
            profile.intereses_para_ranking, career,
            method=engine.config.similitud,
            tfidf=engine.tfidf if engine.needs_tfidf else None,
        )
        componentes = {
            "intereses": ev.score,
            "academico": engine.componente_academico(profile, career)["score"],
            "fortalezas": engine.componente_fortalezas(profile, career)["score"],
            "preferencias": engine.componente_preferencias(profile, career)["score"],
        }
        rechazada = (career.intereses
                     and set(career.intereses) <= set(profile.intereses_descartados))
        elegible = (not rechazada and career.id not in profile.descartes
                    and ev.has_evidence
                    and ev.score >= engine.config.umbral_evidencia)
        filas[career.id] = {
            "id": career.id,
            "nombre": career.nombre,
            "area": career.area,
            "tipo": career.tipo,
            "duracion_anios": career.duracion_anios,
            "costo_min": career.costo_min,
            "costo_max": career.costo_max,
            "n_etiquetas": len(career.intereses),
            "n_cursos": len(career.cursos),
            "componentes": componentes,
            "pesos": pesos,
            "afinidad": afinidad(pesos, componentes),
            "elegible": elegible,
            "motivo_descarte": (
                "etiquetas_rechazadas" if rechazada
                else "sin_evidencia" if not ev.has_evidence
                else "bajo_umbral" if ev.score < engine.config.umbral_evidencia
                else None),
            "nivel_evidencia": ("fuerte" if ev.exact else
                                "moderada" if ev.lexical else
                                "debil" if (ev.group_matches or ev.char_cosine) else "sin"),
            "evidencia": ev.to_dict(),
            "grupos_semanticos_carrera": sorted(
                {g for label in career.intereses for g in label_groups(label)}),
        }
    return filas



def ranking_por_afinidad(filas: Iterable[dict], solo_elegibles: bool = True) -> list[dict]:
    """Ordena como el motor: afinidad descendente y desempate por id."""
    usables = [f for f in filas if f.get("afinidad") is not None
               and (f["elegible"] or not solo_elegibles)]
    usables.sort(key=lambda f: (-f["afinidad"], f["id"]))
    for posicion, fila in enumerate(usables, start=1):
        fila["posicion"] = posicion
    return usables


def jaccard(a: Iterable[str], b: Iterable[str]) -> float:
    sa, sb = set(a), set(b)
    if not sa and not sb:
        return 1.0
    return len(sa & sb) / len(sa | sb)


def rangos(valores: list[float]) -> list[float]:
    """Rangos con empates promediados (necesario para Spearman)."""
    orden = sorted(range(len(valores)), key=lambda i: valores[i])
    salida = [0.0] * len(valores)
    i = 0
    while i < len(orden):
        j = i
        while j + 1 < len(orden) and valores[orden[j + 1]] == valores[orden[i]]:
            j += 1
        promedio = (i + j) / 2 + 1
        for k in range(i, j + 1):
            salida[orden[k]] = promedio
        i = j + 1
    return salida


def pearson(x: list[float], y: list[float]) -> float | None:
    if len(x) < 3 or len(x) != len(y):
        return None
    n = len(x)
    mx, my = sum(x) / n, sum(y) / n
    num = sum((a - mx) * (b - my) for a, b in zip(x, y))
    dx = math.sqrt(sum((a - mx) ** 2 for a in x))
    dy = math.sqrt(sum((b - my) ** 2 for b in y))
    if dx == 0 or dy == 0:
        return None
    return num / (dx * dy)


def spearman(x: list[float], y: list[float]) -> float | None:
    """Spearman con empates promediados; None si no hay varianza."""
    if len(x) < 3 or len(x) != len(y):
        return None
    return pearson(rangos(x), rangos(y))



def kendall_tau_b(x: list[float], y: list[float]) -> float | None:
    """Tau-b de Kendall (corrige empates). Compara dos ordenamientos completos."""
    if len(x) != len(y) or len(x) < 3:
        return None
    conc = disc = 0
    ties_x = ties_y = 0
    n = len(x)
    for i in range(n - 1):
        for j in range(i + 1, n):
            dx = x[i] - x[j]
            dy = y[i] - y[j]
            if dx == 0 and dy == 0:
                ties_x += 1
                ties_y += 1
            elif dx == 0:
                ties_x += 1
            elif dy == 0:
                ties_y += 1
            elif (dx > 0) == (dy > 0):
                conc += 1
            else:
                disc += 1
    total = conc + disc
    if total == 0:
        return None
    denominador = math.sqrt((total + ties_x) * (total + ties_y))
    return (conc - disc) / denominador if denominador else None


def mediana(valores: list[float]) -> float | None:
    if not valores:
        return None
    orden = sorted(valores)
    medio = len(orden) // 2
    if len(orden) % 2:
        return float(orden[medio])
    return (orden[medio - 1] + orden[medio]) / 2


def cuantil(valores: list[float], q: float) -> float | None:
    """Cuantil por interpolación lineal (método por defecto de NumPy)."""
    if not valores:
        return None
    orden = sorted(valores)
    if len(orden) == 1:
        return float(orden[0])
    posicion = (len(orden) - 1) * q
    base = int(math.floor(posicion))
    resto = posicion - base
    if base + 1 < len(orden):
        return float(orden[base] + resto * (orden[base + 1] - orden[base]))
    return float(orden[base])


def escribir_csv(ruta: Path, filas: list[dict], campos: list[str]) -> Path:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with ruta.open("w", newline="", encoding="utf-8-sig") as fh:
        escritor = csv.DictWriter(fh, fieldnames=campos, delimiter=",",
                                  extrasaction="ignore")
        escritor.writeheader()
        for fila in filas:
            escritor.writerow(fila)
    return ruta


def escribir_json(ruta: Path, datos) -> Path:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2, default=str),
                    encoding="utf-8")
    return ruta
