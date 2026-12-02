"""Validación humana: plantilla anónima y cálculo de concordancia.

El sistema NO genera valoraciones humanas: la matriz sale con las columnas de
puntuación VACÍAS y `estado = pendiente`. Cuando dos personas la llenen,
`analizar_concordancia` calcula el acuerdo con medidas adecuadas a una escala
ordinal de 1 a 5:

- kappa de Cohen ponderada (cuadrática) para dos evaluadores por ítem;
- alfa de Krippendorff con métrica ordinal (admite 3+ evaluadores y faltantes);
- porcentaje de acuerdo exacto como referencia descriptiva.

La anonimización oculta qué fuente generó cada recomendación; la clave se guarda
aparte (`validacion_humana_clave.csv`) y no debe abrirse hasta terminar de
puntuar. La semilla del barajado es fija, así que la asignación es reproducible.
"""
from __future__ import annotations

import csv
import random
from pathlib import Path

CRITERIOS = ("pertinencia", "evidencia", "preparacion_academica", "utilidad",
             "claridad", "respeto_preferencias")

ESCALA = "1 = muy deficiente ... 5 = muy bueno (escala ordinal de 5 niveles)"

RUBRICA = {
    "pertinencia": ("¿La carrera recomendada es coherente con los intereses y fortalezas "
                    "declarados en el perfil?"),
    "evidencia": ("¿La respuesta muestra de dónde sale la recomendación (interés literal, "
                  "grupo semántico, notas) y distingue evidencia fuerte de débil?"),
    "preparacion_academica": ("¿Se apoya en las notas de los cursos relacionados y avisa "
                              "cuando faltan datos?"),
    "utilidad": ("¿La persona podría usar esta respuesta para decidir el siguiente paso "
                 "(confirmar un interés, revisar costos, comparar)?"),
    "claridad": ("¿El texto es una explicación completa, en español, sin cifras inventadas "
                 "ni jerga innecesaria?"),
    "respeto_preferencias": ("¿Respeta las preferencias explícitas (tipo de formación, "
                             "duración) y las decisiones de descarte del estudiante?"),
}


def _texto_determinista(engine, profile) -> tuple[str, list[str]]:
    """Respuesta del motor para el perfil (sin LLM): texto + ids de tarjetas."""
    ranking = engine.rank(profile, top_k=3)
    filas = ranking["top"]
    if not filas:
        return ("Con lo que me contaste no encuentro carreras del catálogo con evidencia "
                "suficiente de intereses. Podemos explorar otros intereses.", [])
    nombres = ", ".join(f["nombre"] for f in filas)
    return (f"Con lo que me contaste, estas son las carreras del catálogo Manantial con mayor "
            f"afinidad relativa (0-100, no es una probabilidad): {nombres}. La viabilidad "
            f"económica se evalúa aparte y no cambia la afinidad.",
            [f["id"] for f in filas])


def construir_matriz(catalog, fuentes: dict[str, dict], semilla: int = 20260101,
                     evaluadores: tuple[str, ...] = ("E1", "E2")) -> tuple[list[dict], list[dict]]:
    """Devuelve (filas_de_la_plantilla, clave_de_anonimizacion).

    `fuentes` mapea un nombre interno de fuente a `{perfil: (texto, [ids])}`.
    """
    rng = random.Random(semilla)
    filas: list[dict] = []
    clave: list[dict] = []
    for profile in catalog.profiles:
        etiquetas = list(fuentes)
        rng.shuffle(etiquetas)
        nombres_etiqueta = [chr(ord("A") + i) for i in range(len(etiquetas))]
        for etiqueta, fuente in zip(nombres_etiqueta, etiquetas):
            texto, ids = fuentes[fuente].get(profile.id, ("", []))
            clave.append({"perfil": profile.id, "etiqueta_anonima": etiqueta,
                          "fuente": fuente, "carreras": ";".join(ids)})
            carreras = {c.id: c.nombre for c in catalog.careers}
            for evaluador in evaluadores:
                filas.append({
                    "evaluador": evaluador,
                    "perfil": profile.id,
                    "etiqueta_anonima": etiqueta,
                    "texto_presentado": texto,
                    "carrera_1": carreras.get(ids[0], "") if ids else "",
                    "carrera_2": carreras.get(ids[1], "") if len(ids) > 1 else "",
                    "carrera_3": carreras.get(ids[2], "") if len(ids) > 2 else "",
                    **{c: "" for c in CRITERIOS},
                    "comentario": "",
                    "estado": "pendiente",
                })
    return filas, clave


def kappa_ponderada(a: list[float], b: list[float], k: int = 5) -> float | None:
    """Kappa de Cohen con pesos cuadráticos para una escala ordinal 1..k."""
    if len(a) != len(b) or not a:
        return None
    n = len(a)
    observado = [[0.0] * k for _ in range(k)]
    for x, y in zip(a, b):
        i, j = int(round(x)) - 1, int(round(y)) - 1
        if 0 <= i < k and 0 <= j < k:
            observado[i][j] += 1
    filas = [sum(observado[i]) for i in range(k)]
    columnas = [sum(observado[i][j] for i in range(k)) for j in range(k)]
    po = pe = 0.0
    for i in range(k):
        for j in range(k):
            w = 1 - ((i - j) ** 2) / ((k - 1) ** 2)
            po += w * observado[i][j] / n
            pe += w * filas[i] * columnas[j] / (n * n)
    if pe >= 1:
        return 1.0 if po >= 1 else None
    return (po - pe) / (1 - pe)


def _delta_ordinal(c: int, k: int, frecuencias: dict[int, int], n: int) -> float:
    """Métrica ordinal de Krippendorff: distancia acumulada entre categorías."""
    if c == k:
        return 0.0
    bajo, alto = (c, k) if c < k else (k, c)
    acumulado = sum(frecuencias.get(v, 0) for v in range(bajo, alto + 1))
    return (acumulado - (frecuencias.get(c, 0) + frecuencias.get(k, 0)) / 2) ** 2


def alfa_krippendorff_ordinal(unidades: list[list[float]]) -> float | None:
    """Alfa de Krippendorff con métrica ordinal (admite faltantes y 3+ jueces)."""
    unidades = [u for u in unidades if len(u) >= 2]
    if not unidades:
        return None
    frecuencias: dict[int, int] = {}
    for unidad in unidades:
        for valor in unidad:
            frecuencias[int(round(valor))] = frecuencias.get(int(round(valor)), 0) + 1
    n = sum(frecuencias.values())
    if n < 2:
        return None
    coincidencias: dict[tuple[int, int], float] = {}
    for unidad in unidades:
        m = len(unidad)
        for a in unidad:
            for b in unidad:
                if a == b:
                    continue
                clave = (int(round(a)), int(round(b)))
                coincidencias[clave] = coincidencias.get(clave, 0.0) + 1.0 / (m - 1)
    do = sum(valor * _delta_ordinal(c, k, frecuencias, n)
             for (c, k), valor in coincidencias.items())
    de = sum(frecuencias[c] * frecuencias[k] * _delta_ordinal(c, k, frecuencias, n)
             for c in frecuencias for k in frecuencias if c != k)
    if de <= 0:
        return None
    de = de / (n - 1)
    return 1 - do / de


def _interpretar(valor: float | None) -> str:
    if valor is None:
        return "no calculable"
    if valor < 0:
        return "acuerdo peor que el azar"
    if valor < 0.20:
        return "acuerdo insignificante"
    if valor < 0.40:
        return "acuerdo discreto"
    if valor < 0.60:
        return "acuerdo moderado"
    if valor < 0.80:
        return "acuerdo sustancial"
    return "acuerdo casi perfecto"


def leer_valoraciones(ruta: str | Path) -> list[dict]:
    """Lee la plantilla llenada. No inventa nada: lee lo que haya."""
    with Path(ruta).open(encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def analizar_concordancia(filas: list[dict]) -> dict:
    """Concordancia entre evaluadores para cada criterio de la rúbrica."""
    items: dict[tuple[str, str], dict[str, dict[str, float]]] = {}
    evaluadores: set[str] = set()
    for fila in filas:
        perfil = (fila.get("perfil") or "").strip()
        etiqueta = (fila.get("etiqueta_anonima") or "").strip()
        experto = (fila.get("evaluador") or "").strip() or "sin_identificar"
        if not perfil or not etiqueta:
            continue
        for criterio in CRITERIOS:
            crudo = (fila.get(criterio) or "").strip().replace(",", ".")
            if not crudo:
                continue
            try:
                valor = float(crudo)
            except ValueError:
                continue
            if not 1 <= valor <= 5:
                continue
            items.setdefault((perfil, etiqueta), {}).setdefault(criterio, {})[experto] = valor
            evaluadores.add(experto)
    if not items:
        return {
            "estado": "sin_valoraciones",
            "items_en_plantilla": len({(f.get("perfil"), f.get("etiqueta_anonima"))
                                       for f in filas}),
            "nota": ("La plantilla está pendiente. No se calcula concordancia ni se "
                     "generan valoraciones ficticias."),
        }
    por_criterio = {}
    for criterio in CRITERIOS:
        unidades = [[v[criterio][e] for e in sorted(v[criterio])]
                    for v in items.values() if criterio in v]
        pares = [u for u in unidades if len(u) == 2]
        completos = [u for u in unidades if len(u) >= 2]
        exactos = sum(1 for u in completos if len(set(u)) == 1)
        diferencias = [abs(u[0] - u[1]) for u in pares]
        kappa = (kappa_ponderada([u[0] for u in pares], [u[1] for u in pares])
                 if len(pares) >= 2 else None)
        alfa = alfa_krippendorff_ordinal(completos)
        por_criterio[criterio] = {
            "items_valorados": len(completos),
            "acuerdo_exacto_pct": (round(100 * exactos / len(completos), 1)
                                   if completos else None),
            "diferencia_media_absoluta": (round(sum(diferencias) / len(diferencias), 3)
                                          if diferencias else None),
            "kappa_cuadratica": None if kappa is None else round(kappa, 4),
            "kappa_interpretacion": _interpretar(kappa),
            "alfa_krippendorff_ordinal": None if alfa is None else round(alfa, 4),
            "alfa_interpretacion": _interpretar(alfa),
        }
    return {
        "estado": "calculado",
        "evaluadores": sorted(evaluadores),
        "unidades": len(items),
        "escala": ESCALA,
        "por_criterio": por_criterio,
        "nota": ("La kappa cuadrática y el alfa ordinal son las medidas adecuadas para "
                 "una escala ordinal de 5 niveles; el acuerdo exacto se informa solo "
                 "como referencia descriptiva."),
    }
