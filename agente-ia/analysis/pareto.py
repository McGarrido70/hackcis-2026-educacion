"""Frontera de Pareto afinidad × costo (× duración cuando es preferencia).

Reglas explícitas (no se inventa un costo esperado):
- El punto medio del rango NO se usa: se evalúan escenarios separados, costo
  mínimo referencial y costo máximo referencial.
- `costo_min == 0` NO se interpreta como gratuidad: en el escenario principal esa
  carrera queda como "costo no registrado" y se excluye del eje de costo. Se
  añade un escenario `costo_min_literal` que sí toma el 0 al pie de la letra,
  para mostrar en los datos el efecto perverso de esa lectura.
- La duración solo entra como objetivo cuando el estudiante pidió explícitamente
  terminar antes (bandera `carrera_corta`). Sin esa preferencia, la duración es un
  atributo informativo, no un objetivo a minimizar.
- El ranking vocacional se conserva aparte: la frontera NO reordena la afinidad.
"""
from __future__ import annotations

from recommender.scoring import parse_preferences

from .comun import cargar_catalogo, matriz_componentes, motor, ranking_por_afinidad

ESCENARIOS = ("costo_min_registrado", "costo_max", "costo_min_literal")


def _costo(fila: dict, escenario: str) -> float | None:
    if escenario == "costo_max":
        return fila["costo_max"]
    return fila["costo_min"]


def domina(a: dict, b: dict, objetivos: list[tuple[str, int]]) -> bool:
    """`a` domina a `b`: no es peor en ningún objetivo y es mejor en alguno."""
    mejor_en_alguno = False
    for clave, direccion in objetivos:
        va, vb = a[clave] * direccion, b[clave] * direccion
        if va < vb:
            return False
        if va > vb:
            mejor_en_alguno = True
    return mejor_en_alguno


def frontera(candidatos: list[dict], objetivos: list[tuple[str, int]]) -> list[str]:
    """Ids no dominados (frontera de Pareto) según los objetivos dados."""
    libres = []
    for a in candidatos:
        if not any(domina(b, a, objetivos) for b in candidatos if b["id"] != a["id"]):
            libres.append(a["id"])
    return sorted(libres)


def _fila_salida(profile, filas, cid, c, escenario, dominadores, rango, top3,
                 max_afinidad, prefiere_corto, n_candidatas, n_excluidas) -> dict:
    return {
        "perfil": profile.id, "escenario": escenario, "carrera": cid,
        "nombre": filas[cid]["nombre"], "area": filas[cid]["area"],
        "afinidad": round(c["afinidad"], 4), "costo_ref": c["costo"],
        "duracion_anios": c["duracion"],
        "no_dominado": not dominadores,
        "dominado_por": " | ".join(sorted(dominadores)),
        "rango_afinidad": rango.get(cid),
        "en_top3_vocacional": cid in top3,
        "costo_no_registrado": filas[cid]["costo_min"] == 0,
        "delta_afinidad_vs_max": (round(c["afinidad"] - max_afinidad["afinidad"], 4)
                                  if max_afinidad else None),
        "delta_costo_vs_max": (round(c["costo"] - _costo(max_afinidad, escenario), 2)
                               if max_afinidad else None),
        "prefiere_carrera_corta": prefiere_corto,
        "n_candidatas_escenario": n_candidatas,
        "excluidas_costo_no_registrado": n_excluidas,
    }


def analizar_perfil(profile, filas: dict[str, dict]) -> list[dict]:
    """Fronteras del perfil en cada escenario de costo."""
    flags = parse_preferences(profile)
    prefiere_corto = bool(flags["carrera_corta"])
    elegibles = ranking_por_afinidad([f for f in filas.values() if f["elegible"]])
    rango = {f["id"]: f["posicion"] for f in elegibles}
    top3 = {f["id"] for f in elegibles[:3]}
    max_afinidad = elegibles[0] if elegibles else None
    salida = []
    for escenario in ESCENARIOS:
        candidatos = []
        excluidos = []
        for fila in elegibles:
            costo = _costo(fila, escenario)
            if escenario == "costo_min_registrado" and (costo or 0) == 0:
                excluidos.append(fila["id"])
                continue
            candidatos.append({"id": fila["id"], "afinidad": fila["afinidad"],
                               "costo": float(costo), "duracion": fila["duracion_anios"]})
        objetivos = [("afinidad", 1), ("costo", -1)]
        if prefiere_corto:
            objetivos.append(("duracion", -1))
        libres = set(frontera(candidatos, objetivos))
        for c in candidatos:
            dominadores = [o["id"] for o in candidatos
                           if o["id"] != c["id"] and domina(o, c, objetivos)]
            # Se publican todas las candidatas del escenario (frontera y dominadas):
            # así se puede auditar por qué una carrera del top-3 no está en la frontera.
            salida.append(_fila_salida(profile, filas, c["id"], c, escenario, dominadores,
                                       rango, top3, max_afinidad, prefiere_corto,
                                       len(candidatos), len(excluidos)))
    return salida


def analizar(catalog=None) -> dict:
    catalog = catalog or cargar_catalogo()
    engine = motor()
    filas_csv: list[dict] = []
    resumen = {
        "escenarios": list(ESCENARIOS),
        "nota": ("El ranking vocacional y la frontera económica son dimensiones separadas: "
                 "una carrera puede ser el top-1 vocacional y ser dominada en costo."),
        "perfiles": {},
    }
    for profile in catalog.profiles:
        matriz = matriz_componentes(engine, profile)
        filas = analizar_perfil(profile, matriz)
        filas_csv.extend(filas)
        # Se cuenta sobre las candidatas reales, no sobre las filas publicadas:
        # un perfil sin candidatas con costo registrado no genera filas del
        # escenario y antes se reportaba "0 excluidas", que era engañoso.
        excluidas_cero = sum(1 for f in matriz.values()
                             if f["elegible"] and f["costo_min"] == 0)
        elegibles = sum(1 for f in matriz.values() if f["elegible"])
        resumen["perfiles"][profile.id] = {
            "top3_vocacional": [f["id"] for f in
                                ranking_por_afinidad([f for f in matriz.values()
                                                      if f["elegible"]])[:3]],
            "prefiere_carrera_corta": bool(parse_preferences(profile)["carrera_corta"]),
            "frontera": {esc: sorted({f["carrera"] for f in filas
                                      if f["escenario"] == esc and f["no_dominado"]})
                         for esc in ESCENARIOS},
            "frontera_tamano": {esc: len({f["carrera"] for f in filas
                                          if f["escenario"] == esc and f["no_dominado"]})
                                for esc in ESCENARIOS},
            "candidatas": {esc: max((f["n_candidatas_escenario"] for f in filas
                                     if f["escenario"] == esc), default=0)
                           for esc in ESCENARIOS},
            "elegibles": elegibles,
            "excluidas_costo_min_cero": excluidas_cero,
        }
    return {"filas": filas_csv, "resumen": resumen}
