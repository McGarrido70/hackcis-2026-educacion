"""Contrato de `/compare`: tipo, requisitos, salidas y viabilidad coherentes.

Fallos reportados en la demo real:

- «Diseño y Desarrollo Web» (programa técnico de 3 años, C30) aparecía como
  «Universitario» en la tabla porque el frontend asumía ese valor por defecto;
- requisitos y salidas laborales salían «sin dato» aunque el catálogo los tiene,
  porque las filas del ranking se proyectaban sin esos campos;
- la viabilidad del comparador no seguía al presupuesto registrado.

Estas pruebas fijan el contrato que consume el juego y la interfaz web.
"""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.api import app
from recommender.preprocessing import load_catalog


@pytest.fixture(scope="module")
def cliente():
    return TestClient(app)


@pytest.fixture(scope="module")
def catalog():
    return load_catalog()


@pytest.fixture
def sesion(cliente):
    return cliente.post("/session", json={"profile_id": "P01"}).json()["session_id"]


def _comparar(cliente, sid, ids):
    respuesta = cliente.post("/compare", json={"session_id": sid, "career_ids": ids})
    assert respuesta.status_code == 200, respuesta.text
    return respuesta.json()


def test_programa_tecnico_no_se_etiqueta_como_universitario(cliente, catalog, sesion):
    datos = _comparar(cliente, sesion, ["C30", "C28"])
    c30 = next(fila for fila in datos["carreras"] if fila["id"] == "C30")
    assert catalog.by_id("C30").es_tecnico is True
    assert c30["tipo_normalizado"] == "tecnico"
    assert c30["duracion_anios"] == 3
    assert datos["tabla"]["tipo_normalizado"] == ["tecnico", "tecnico"]


def test_requisitos_y_salidas_vienen_del_catalogo(cliente, catalog, sesion):
    datos = _comparar(cliente, sesion, ["C30", "C28"])
    for fila in datos["carreras"]:
        carrera = catalog.by_id(fila["id"])
        assert fila["requisitos"] == list(carrera.requisitos)
        assert fila["salidas_laborales"] == list(carrera.salidas)
        assert fila["requisitos"], "el catálogo registra requisitos"
        assert fila["salidas_laborales"], "el catálogo registra salidas"
    assert all(valores for valores in datos["tabla"]["requisitos"])
    assert all(valores for valores in datos["tabla"]["salidas_laborales"])


def test_la_tabla_alinea_todas_las_columnas(cliente, sesion):
    datos = _comparar(cliente, sesion, ["C30", "C28", "C03"])
    for campo, valores in datos["tabla"].items():
        assert len(valores) == 3, campo


def test_viabilidad_sigue_al_presupuesto_sin_tocar_la_afinidad(cliente, sesion):
    antes = _comparar(cliente, sesion, ["C30", "C28"])
    afinidad_antes = {f["id"]: f["puntaje_afinidad"] for f in antes["carreras"]}

    respuesta = cliente.post("/simulate-budget", json={
        "session_id": sesion, "presupuesto_mensual_soles": 200})
    assert respuesta.status_code == 200
    assert respuesta.json()["afinidad_modificada"] is False

    despues = _comparar(cliente, sesion, ["C30", "C28"])
    afinidad_despues = {f["id"]: f["puntaje_afinidad"] for f in despues["carreras"]}
    assert afinidad_antes == afinidad_despues, "el presupuesto no cambia la afinidad"

    c30 = next(f for f in despues["carreras"] if f["id"] == "C30")
    assert c30["pension_minima_ref"] == 350
    assert c30["viabilidad"]["categoria"] == "presupuesto inferior al mínimo referencial"
    assert c30["viabilidad"]["presupuesto_mensual_soles"] == 200

    c28 = next(f for f in despues["carreras"] if f["id"] == "C28")
    assert c28["viabilidad"]["categoria"] == "rango referencial parcialmente cubierto"


def test_presupuesto_nulo_reporta_informacion_insuficiente(cliente):
    sid = cliente.post("/session", json={}).json()["session_id"]
    datos = _comparar(cliente, sid, ["C30", "C27"])
    for fila in datos["carreras"]:
        assert fila["viabilidad"]["categoria"] == "información insuficiente"
        assert fila["viabilidad"]["presupuesto_mensual_soles"] is None


def test_carrera_inexistente_sigue_dando_404(cliente, sesion):
    respuesta = cliente.post("/compare", json={
        "session_id": sesion, "career_ids": ["C30", "ZZZ"]})
    assert respuesta.status_code == 404
