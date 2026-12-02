"""Viabilidad económica como dimensión separada de la afinidad."""
from __future__ import annotations

import copy

import pytest

from recommender.affordability import (
    CUBIERTO, INSUFICIENTE, PARCIAL, POR_DEBAJO, evaluar_costos, evaluar_viabilidad,
    simular_presupuesto,
)
from recommender.preprocessing import StudentProfile


def test_sin_presupuesto_es_informacion_insuficiente(catalog):
    carrera = catalog.careers[0]
    resultado = evaluar_viabilidad(None, carrera)
    assert resultado["categoria"] == INSUFICIENTE
    assert resultado["presupuesto_mensual_soles"] is None


def test_clasificacion_por_rangos(catalog):
    carrera = max((c for c in catalog.careers if c.costo_min > 0),
                  key=lambda c: c.costo_max)
    minimo, maximo = carrera.costo_min, carrera.costo_max
    assert evaluar_viabilidad(maximo, carrera)["categoria"] == CUBIERTO
    assert evaluar_viabilidad((minimo + maximo) / 2, carrera)["categoria"] == PARCIAL
    assert evaluar_viabilidad(minimo - 1, carrera)["categoria"] == POR_DEBAJO


def test_costo_cero_no_es_gratuidad(catalog):
    carrera = next((c for c in catalog.careers if c.costo_min == 0), None)
    if carrera is None:
        pytest.skip("El catálogo no tiene carreras con costo mínimo 0.")
    resultado = evaluar_viabilidad(1000, carrera)
    texto = " ".join(resultado["notas"]).lower()
    assert "no garantiza gratuidad" in texto


def test_simulacion_no_cambia_afinidad(catalog, engine_m1):
    perfil = copy.deepcopy(catalog.profile_by_id("P09"))
    antes = [x["id"] for x in engine_m1.rank(perfil)["ranking"]]
    simulacion = simular_presupuesto(perfil, catalog.careers, 2500)
    despues = [x["id"] for x in engine_m1.rank(perfil)["ranking"]]
    assert antes == despues
    assert perfil.presupuesto_mensual_soles is not None  # el original no se tocó
    assert "no cambia" in simulacion["nota"].lower() or "mismo" in simulacion["nota"].lower()


def test_presupuesto_negativo_en_simulacion():
    perfil = StudentProfile(id="sintetico")
    with pytest.raises(ValueError):
        simular_presupuesto(perfil, [], -1)


def test_evaluar_costos_ordena_por_factibilidad(catalog):
    perfil = StudentProfile(id="sintetico-costo", presupuesto_mensual_soles=1_000)
    filas = evaluar_costos(perfil, catalog.careers)
    orden = {CUBIERTO: 0, PARCIAL: 1, POR_DEBAJO: 2, INSUFICIENTE: 3}
    categorias = [orden[f["categoria"]] for f in filas]
    assert categorias == sorted(categorias)
