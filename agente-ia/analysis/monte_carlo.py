"""Simulación Monte Carlo de pesos (Dirichlet) sobre el modelo híbrido.

Por qué Dirichlet: los pesos son proporciones no negativas que suman 1. La
familia Dirichlet es la distribución natural sobre ese símplex, y centrarla en
los pesos configurados (α = κ·w₀) permite expresar la incertidumbre sobre la
decisión de ponderación con un solo parámetro de concentración κ:

    E[w_k] = w₀_k                 (los pesos simulados promedian los configurados)
    SD[w_k] = sqrt(w₀_k(1-w₀_k)/(κ+1))

κ = 50   → SD(intereses) ≈ 0.069  (±7 puntos sobre el peso principal):
           escenario "no estamos seguros de los pesos".
κ = 200  → SD ≈ 0.035             escenario intermedio.
κ = 1000 → SD ≈ 0.016             control de perturbación mínima: el ranking debe
                                  quedar casi igual; si no, hay fragilidad.

10 000 simulaciones por perfil y por κ (semilla fija). Las frecuencias miden
ROBUSTEZ frente a pesos alternativos, NO probabilidad de éxito profesional.
"""
from __future__ import annotations

import numpy as np

from .comun import cargar_catalogo, cuantil, matriz_componentes, mediana, motor

COMPONENTES = ("intereses", "academico", "fortalezas", "preferencias")
PESOS_BASE = (0.55, 0.25, 0.10, 0.10)
KAPPAS = (50, 200, 1000)
SIMULACIONES = 10_000
SEMILLA = 20260101



def _matriz_elegibles(filas: dict[str, dict]) -> tuple[list[str], np.ndarray]:
    """Matriz (n_candidatas × 4) con NaN donde falta el componente."""
    ids = sorted(cid for cid, fila in filas.items() if fila["elegible"])
    datos = []
    for cid in ids:
        comp = filas[cid]["componentes"]
        datos.append([np.nan if comp[k] is None else float(comp[k])
                      for k in COMPONENTES])
    return ids, np.array(datos, dtype=float)


def simular_perfil(filas: dict[str, dict], kappa: int, semilla: int,
                   simulaciones: int = SIMULACIONES) -> dict:
    """Simula `simulaciones` vectores de pesos y devuelve métricas por carrera.

    Vectorizado: se generan todos los pesos de una vez y se calculan las
    afinidades como producto matricial (no hay bucle en Python por simulación).
    """
    ids, matriz = _matriz_elegibles(filas)
    n = len(ids)
    if n == 0:
        return {"ids": [], "metricas": {}, "resumen": {"n_candidatas": 0}}
    rng = np.random.default_rng([semilla, int(kappa), n])
    alpha = np.array(PESOS_BASE) * float(kappa)
    pesos = rng.dirichlet(alpha, size=simulaciones)          # (S, 4)
    mascara = (~np.isnan(matriz)).astype(float)              # (n, 4)
    relleno = np.nan_to_num(matriz, nan=0.0)                 # (n, 4)
    numerador = relleno @ pesos.T                            # (n, S)
    denominador = mascara @ pesos.T                          # (n, S)
    with np.errstate(invalid="ignore", divide="ignore"):
        afinidades = 100.0 * numerador / denominador
    # Posición 1 = mejor. `argsort` estable desempata por id (orden ya ordenado).
    orden = np.argsort(-afinidades, axis=0, kind="stable")
    posiciones = np.empty_like(orden)
    posiciones[orden, np.arange(simulaciones)] = np.arange(1, n + 1)[:, None]
    base = sorted(ids, key=lambda cid: (-filas[cid]["afinidad"], cid))
    top3_base = set(base[:3])
    # Jaccard del top-3 simulado contra el top-3 configurado, simulación a simulación.
    dentro = {cid: (posiciones[i] <= 3).astype(float) for i, cid in enumerate(ids)}
    interseccion = sum(dentro[cid] for cid in top3_base)
    union = 3 + 3 - interseccion
    jaccard_sim = interseccion / union
    met = {}
    for i, cid in enumerate(ids):
        p = posiciones[i]
        met[cid] = {
            "freq_top1": float(np.mean(p == 1)),
            "freq_top3": float(np.mean(p <= 3)),
            "pos_mediana": float(np.median(p)),
            "pos_sd": float(np.std(p, ddof=1)) if simulaciones > 1 else 0.0,
            "pos_p05": cuantil([float(x) for x in p], 0.05),
            "pos_p95": cuantil([float(x) for x in p], 0.95),
            "pos_media": float(np.mean(p)),
            "prob_mismo_top1_que_base": float(np.mean(p == 1)) if cid == base[0] else None,
        }
    return {
        "ids": ids,
        "metricas": met,
        "resumen": {
            "n_candidatas": n,
            "jaccard_top3_media": float(np.mean(jaccard_sim)),
            "jaccard_top3_sd": float(np.std(jaccard_sim, ddof=1)),
            "perfil_estable_top3": float(np.mean(jaccard_sim == 1.0)),
            "prob_conserva_top1": float(np.mean(
                [met[base[0]]["freq_top1"]])),
            "empates_en_base": sum(1 for cid in ids
                                   if sum(1 for o in ids
                                          if filas[o]["afinidad"] == filas[cid]["afinidad"]) > 1),
            "simulaciones": simulaciones,
        },
    }


def simular_todo(catalog=None, kappas=KAPPAS, simulaciones: int = SIMULACIONES,
                 semilla: int = SEMILLA) -> dict:
    """Corre la simulación para todos los perfiles y κ. Devuelve filas y resumen."""
    catalog = catalog or cargar_catalogo()
    engine = motor()
    # La matriz de componentes NO depende de los pesos: se calcula una vez (es la
    # parte cara, TF-IDF por carrera) y se reutiliza en todos los κ.
    matrices = {p.id: matriz_componentes(engine, p) for p in catalog.profiles}
    filas: list[dict] = []
    resumen: dict = {
        "configuracion": {
            "distribucion": "Dirichlet(alpha = kappa * pesos_configurados)",
            "pesos_base": dict(zip(COMPONENTES, PESOS_BASE)),
            "kappas": list(kappas),
            "simulaciones_por_perfil_y_kappa": simulaciones,
            "semilla": semilla,
            "desviacion_tipica_teorica_intereses": {
                str(k): round((PESOS_BASE[0] * (1 - PESOS_BASE[0]) / (k + 1)) ** 0.5, 4)
                for k in kappas},
            "advertencia": ("Las frecuencias miden robustez frente a pesos simulados; "
                            "no son probabilidades de éxito profesional."),
        },
        "estabilidad_por_perfil": [],
        "carreras": {},
        "por_kappa": {},
    }
    for kappa in kappas:
        por_carrera: dict[str, list[dict]] = {}
        for profile in catalog.profiles:
            matriz = matrices[profile.id]
            resultado = simular_perfil(matriz, kappa, semilla, simulaciones)
            resumen["estabilidad_por_perfil"].append({
                "kappa": kappa, "perfil": profile.id, **resultado["resumen"]})
            base = sorted(resultado["ids"],
                          key=lambda cid: (-matriz[cid]["afinidad"], cid))
            posiciones_base = {cid: i + 1 for i, cid in enumerate(base)}
            for cid, met in resultado["metricas"].items():
                fila = {
                    "kappa": kappa, "perfil": profile.id, "carrera": cid,
                    "nombre": matriz[cid]["nombre"], "area": matriz[cid]["area"],
                    "nivel_evidencia": matriz[cid]["nivel_evidencia"],
                    "afinidad_base": round(matriz[cid]["afinidad"], 4),
                    "rank_base": posiciones_base[cid],
                    "freq_top1": round(met["freq_top1"], 4),
                    "freq_top3": round(met["freq_top3"], 4),
                    "pos_mediana": met["pos_mediana"],
                    "pos_sd": round(met["pos_sd"], 4),
                    "pos_p05": met["pos_p05"],
                    "pos_p95": met["pos_p95"],
                }
                filas.append(fila)
                por_carrera.setdefault(cid, []).append(fila)
        resumen["por_kappa"][str(kappa)] = {
            "n_carreras_evaluadas": len(por_carrera),
            "carreras": {
                cid: {
                    "nombre": datos[0]["nombre"],
                    "perfiles_elegible": len(datos),
                    "freq_top3_media": round(sum(d["freq_top3"] for d in datos) / len(datos), 4),
                    "freq_top1_media": round(sum(d["freq_top1"] for d in datos) / len(datos), 4),
                    "pos_mediana_media": round(mediana([d["pos_mediana"] for d in datos]), 4),
                    "pos_sd_media": round(sum(d["pos_sd"] for d in datos) / len(datos), 4),
                }
                for cid, datos in sorted(por_carrera.items())},
        }
    # Resumen global por carrera: en cuántos κ y perfiles se mantiene en el top-3.
    for cid, datos in resumen["por_kappa"]["200"]["carreras"].items():
        resumen["carreras"][cid] = {"nombre": datos["nombre"],
                                    "freq_top3_media_kappa200": datos["freq_top3_media"],
                                    "pos_sd_media_kappa200": datos["pos_sd_media"]}
    return {"filas": filas, "resumen": resumen}
