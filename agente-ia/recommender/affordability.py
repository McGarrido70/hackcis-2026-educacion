"""Viabilidad económica: criterio SEPARADO de la afinidad vocacional.

Reglas (Fase 3):
- presupuesto >= costo máximo de referencia -> rango cubierto
- costo mínimo <= presupuesto < costo máximo -> parcialmente cubierto
- presupuesto < costo mínimo -> por debajo del mínimo
- sin presupuesto -> información insuficiente

La afinidad vocacional NUNCA se reduce por el presupuesto: el sistema muestra
las dos dimensiones en paralelo para que la familia decida con información.
Un costo mínimo de 0 se reporta como "0 referencial", no como gratuidad.
"""
from __future__ import annotations

from .preprocessing import Career, StudentProfile

CUBIERTO = "rango referencial cubierto"
PARCIAL = "rango referencial parcialmente cubierto"
POR_DEBAJO = "presupuesto inferior al mínimo referencial"
INSUFICIENTE = "información insuficiente"


def evaluar_viabilidad(presupuesto: float | None, career: Career) -> dict:
    minimo, maximo = career.costo_min, career.costo_max
    if presupuesto is None:
        categoria = INSUFICIENTE
    elif presupuesto >= maximo:
        categoria = CUBIERTO
    elif presupuesto >= minimo:
        categoria = PARCIAL
    else:
        categoria = POR_DEBAJO
    notas = []
    if career.costo_min_cero:
        notas.append(
            "El costo mínimo referencial es 0: puede indicar información no registrada "
            "(por ejemplo, una universidad pública) y no garantiza gratuidad ni vacante."
        )
    if categoria == PARCIAL:
        notas.append("El presupuesto cubre el mínimo referencial, no necesariamente el máximo.")
    if categoria == POR_DEBAJO:
        notas.append("Explorar opciones públicas, becas o programas técnicos de menor costo; "
                     "esta categoría no modifica la afinidad vocacional.")
    return {
        "categoria": categoria,
        "presupuesto_mensual_soles": presupuesto,
        "pension_minima_ref": minimo,
        "pension_maxima_ref": maximo,
        "notas": notas,
    }


def evaluar_costos(profile: StudentProfile, catalog_careers: list[Career]) -> list[dict]:
    resultados = []
    for c in catalog_careers:
        v = evaluar_viabilidad(profile.presupuesto_mensual_soles, c)
        resultados.append({"id": c.id, "nombre": c.nombre, **v})
    orden = {CUBIERTO: 0, PARCIAL: 1, POR_DEBAJO: 2, INSUFICIENTE: 3}
    return sorted(resultados, key=lambda x: (orden[x["categoria"]], x["id"]))


def resumen_viabilidad(recs: list[dict]) -> dict:
    conteo: dict[str, int] = {}
    for r in recs:
        cat = r["viabilidad"]["categoria"]
        conteo[cat] = conteo.get(cat, 0) + 1
    return conteo


def simular_presupuesto(profile: StudentProfile, careers: list[Career], presupuesto: float) -> dict:
    """Recalcula SOLO la viabilidad con otro presupuesto; la afinidad no cambia."""
    if presupuesto < 0:
        raise ValueError("El presupuesto no puede ser negativo.")
    simulado = StudentProfile(
        id=profile.id,
        presupuesto_mensual_soles=float(presupuesto),
        intereses_declarados=set(profile.intereses_declarados),
    )
    filas = evaluar_costos(simulado, careers)
    return {
        "presupuesto_simulado_soles": float(presupuesto),
        "nota": "La simulación solo altera la viabilidad económica; el ranking de afinidad es el mismo.",
        "viabilidad_por_carrera": filas,
        "resumen": {k: sum(1 for f in filas if f["categoria"] == k) for k in
                    (CUBIERTO, PARCIAL, POR_DEBAJO, INSUFICIENTE)},
    }
