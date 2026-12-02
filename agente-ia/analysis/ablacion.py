"""Estudio de ablación: qué aporta cada componente del modelo híbrido.

Advertencia metodológica impresa en el CSV: más cobertura NO es más precisión.
No existe variable de resultado ("qué estudió y cómo le fue"), así que se mide
comportamiento (cobertura, fuerza de evidencia, empates, diversidad, estabilidad
respecto del modelo completo), no acierto.
"""
from __future__ import annotations

from collections import Counter

from recommender.scoring import Weights

from .comun import (
    cargar_catalogo, jaccard, kendall_tau_b, matriz_componentes, motor,
    ranking_por_afinidad,
)

# Variantes: (nombre, similitud, pesos, umbral). Los pesos se normalizan; poner
# un peso en 0 equivale a "ese componente no participa" y el resto se renormaliza
# igual que cuando falta un dato.
VARIANTES = [
    ("completo", "hybrid", (0.55, 0.25, 0.10, 0.10), 0.05),
    ("sin_similitud_semantica", "exact", (0.55, 0.25, 0.10, 0.10), 0.05),
    ("sin_academico", "hybrid", (0.55, 0.00, 0.10, 0.10), 0.05),
    ("sin_fortalezas", "hybrid", (0.55, 0.25, 0.00, 0.10), 0.05),
    ("sin_preferencias", "hybrid", (0.55, 0.25, 0.10, 0.00), 0.05),
    ("solo_literal_baseline", "exact", (0.70, 0.30, 0.00, 0.00), 0.00),
    ("solo_semantico_grupos", "lexicon", (0.55, 0.25, 0.10, 0.10), 0.05),
    ("solo_caracteres_tfidf", "tfidf", (0.55, 0.25, 0.10, 0.10), 0.05),
]


def _pesos(tupla) -> Weights:
    return Weights(intereses=tupla[0], academico=tupla[1],
                   fortalezas=tupla[2], preferencias=tupla[3])


def evaluar_variante(nombre: str, similitud: str, pesos, umbral: float,
                     catalog, referencia: dict | None = None) -> dict:
    engine = motor(similitud=similitud, pesos=_pesos(pesos), umbral=umbral,
                   nombre=nombre)
    perfiles_con_tres = 0
    candidatas: list[int] = []
    niveles = Counter()
    areas_top3: list[int] = []
    carreras_top3 = set()
    perfiles_empate_top1 = 0
    filas_empatadas = 0
    jaccards: list[float] = []
    taus: list[float] = []
    top1_igual = 0
    solapamiento_top3_total = 0
    for profile in catalog.profiles:
        filas = [f for f in matriz_componentes(engine, profile).values() if f["elegible"]]
        orden = ranking_por_afinidad(filas)
        candidatas.append(len(orden))
        if len(orden) >= 3:
            perfiles_con_tres += 1
        top = orden[:3]
        for fila in top:
            niveles[fila["nivel_evidencia"]] += 1
            carreras_top3.add(fila["id"])
        areas_top3.append(len({f["area"] for f in top}))
        filas_empatadas += sum(1 for f in orden if len(
            [g for g in orden if g["afinidad"] == f["afinidad"]]) > 1)
        if len(orden) > 1 and orden[0]["afinidad"] == orden[1]["afinidad"]:
            perfiles_empate_top1 += 1
        if referencia is not None:
            top_ref = referencia[profile.id]["top3"]
            jaccards.append(jaccard([f["id"] for f in top], top_ref))
            solapamiento_top3_total += len({f["id"] for f in top} & set(top_ref))
            ids = [f["id"] for f in orden]
            mapa_ref = referencia[profile.id]["afinidad"]
            comunes = [i for i in ids if i in mapa_ref]
            tau = kendall_tau_b([mapa_ref[i] for i in comunes],
                               [next(f["afinidad"] for f in orden if f["id"] == i)
                                for i in comunes])
            if tau is not None:
                taus.append(tau)
            if orden and orden[0]["id"] == referencia[profile.id]["top1"]:
                top1_igual += 1
    total_top3 = 3 * len(catalog.profiles)
    return {
        "modelo": nombre,
        "similitud": similitud,
        "pesos_normalizados": " / ".join(f"{v:.2f}" for v in
                                         _pesos(pesos).normalized().values()),
        "umbral_evidencia": umbral,
        "perfiles_con_tres": perfiles_con_tres,
        "candidatas_media": round(sum(candidatas) / len(candidatas), 2),
        "candidatas_min": min(candidatas),
        "candidatas_max": max(candidatas),
        "top3_fuerte_pct": round(100 * niveles["fuerte"] / total_top3, 1),
        "top3_moderada_pct": round(100 * niveles["moderada"] / total_top3, 1),
        "top3_debil_pct": round(100 * niveles["debil"] / total_top3, 1),
        "top3_sin_evidencia_pct": round(100 * niveles["sin"] / total_top3, 1),
        "perfiles_empate_top1": perfiles_empate_top1,
        "filas_empatadas": filas_empatadas,
        "areas_distintas_en_top3_media": round(sum(areas_top3) / len(areas_top3), 2),
        "carreras_distintas_en_top3": len(carreras_top3),
        "jaccard_top3_vs_completo": round(sum(jaccards) / len(jaccards), 4) if jaccards else None,
        "tau_media_vs_completo": round(sum(taus) / len(taus), 4) if taus else None,
        "top1_igual_que_completo": top1_igual if referencia else None,
        "solapamiento_top3_total": solapamiento_top3_total if referencia else None,
    }


def _referencia(catalog) -> dict:
    """Ranking del modelo completo por perfil (base de comparación)."""
    engine = motor(similitud="hybrid", pesos=_pesos((0.55, 0.25, 0.10, 0.10)),
                   nombre="completo")
    salida = {}
    for profile in catalog.profiles:
        orden = ranking_por_afinidad(
            [f for f in matriz_componentes(engine, profile).values() if f["elegible"]])
        salida[profile.id] = {
            "top3": [f["id"] for f in orden[:3]],
            "top1": orden[0]["id"] if orden else None,
            "afinidad": {f["id"]: f["afinidad"] for f in orden},
        }
    return salida


def estudio_ablacion(catalog=None) -> list[dict]:
    catalog = catalog or cargar_catalogo()
    referencia = _referencia(catalog)
    filas = []
    for nombre, similitud, pesos, umbral in VARIANTES:
        filas.append(evaluar_variante(nombre, similitud, pesos, umbral, catalog,
                                      referencia=None if nombre == "completo" else referencia))
    return filas


NOTA_CSV = ("La cobertura mide cantidad de candidatas, no acierto: no existe variable "
            "de resultado observada. Las columnas frente a 'completo' miden estabilidad "
            "del comportamiento, no precisión.")
