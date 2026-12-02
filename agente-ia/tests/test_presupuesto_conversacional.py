"""Presupuesto conversacional y coherencia entre chat, tarjetas y comparador.

Defecto reportado: el estudiante escribió «destino aprox 200 soles»; el
simulador mostraba 200 pero la viabilidad seguía diciendo «información
insuficiente» porque el monto nunca se guardó en el perfil (dependía de que el
LLM llamara a `actualizar_perfil` con ese campo).

Reglas que se comprueban aquí:

- el monto declarado en lenguaje libre se registra en el perfil;
- la afinidad NO cambia al mover el presupuesto;
- las tarjetas del mismo turno y `/compare` usan el presupuesto registrado;
- S/ 200 no cubre el mínimo referencial de «Diseño y Desarrollo Web» (S/ 350).
"""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.api import app


@pytest.fixture(scope="module")
def cliente():
    return TestClient(app)


def _puntajes(tarjetas):
    return {t["id"]: t["puntaje_afinidad"] for t in tarjetas}


def test_presupuesto_libre_se_guarda_en_el_perfil(agente):
    primera = agente.chat(None, "me gusta diseñar y programar")
    sid = primera["session_id"]
    assert primera["estado"]["perfil"]["presupuesto_mensual_soles"] is None

    segunda = agente.chat(sid, "mi presupuesto destino aprox 200 soles")
    assert segunda["estado"]["perfil"]["presupuesto_mensual_soles"] == 200.0
    ajuste = next(a for a in segunda["ajustes"]
                  if a["campo"] == "presupuesto_mensual_soles")
    assert ajuste["origen"] == "texto_estudiante"
    assert ajuste["tipo_limite"] == "exacto"


def test_la_afinidad_no_cambia_al_mover_el_presupuesto(agente):
    primera = agente.chat(None, "me gusta diseñar y programar")
    sid = primera["session_id"]
    antes = _puntajes(primera["recomendaciones"])

    segunda = agente.chat(sid, "mi presupuesto destino aprox 200 soles")
    despues = _puntajes(segunda["recomendaciones"])
    assert antes == despues, "el presupuesto solo afecta a la viabilidad"


def test_el_presupuesto_actualiza_las_tarjetas_del_mismo_turno(agente):
    primera = agente.chat(None, "me gusta diseñar y programar")
    sid = primera["session_id"]
    assert all(t["viabilidad"] == "información insuficiente"
               for t in primera["recomendaciones"] if t["id"] in {"C30", "C27", "C03"})

    segunda = agente.chat(sid, "mi presupuesto destino aprox 200 soles")
    por_id = {t["id"]: t for t in segunda["recomendaciones"]}
    assert por_id["C30"]["viabilidad"] == "presupuesto inferior al mínimo referencial"
    assert por_id["C03"]["viabilidad"] == "presupuesto inferior al mínimo referencial"
    assert por_id["C27"]["viabilidad"] == "rango referencial parcialmente cubierto"


def test_techo_declarado_se_expone_para_la_interfaz(agente):
    primera = agente.chat(None, "me gusta diseñar")
    sid = primera["session_id"]
    segunda = agente.chat(sid, "puedo pagar hasta 500 soles al mes")
    assert segunda["estado"]["perfil"]["presupuesto_mensual_soles"] == 500.0
    assert segunda["estado"]["presupuesto_tipo_limite"] == "superior"


def test_el_catalogo_citado_no_se_toma_como_presupuesto(agente):
    primera = agente.chat(None, "me gusta diseñar y programar")
    sid = primera["session_id"]
    segunda = agente.chat(sid, "la pensión de C30 es de 350 soles")
    assert segunda["estado"]["perfil"]["presupuesto_mensual_soles"] is None


def test_incertidumbre_natural_dice_que_falta(agente):
    """Sin presupuesto, la explicación dice QUÉ falta (no una etiqueta vacía)."""
    sesion, _ = agente.store.obtener_o_crear(None)
    filas = [{"nombre": "Diseño y Desarrollo Web", "pension_minima_ref": 350.0}]
    texto = agente._incertidumbre_natural(sesion, filas)
    assert texto and "cuánto puedes pagar" in texto

    sesion.profile.presupuesto_mensual_soles = 200.0
    texto = agente._incertidumbre_natural(sesion, filas)
    assert texto and "por encima del monto mensual" in texto


def test_api_perfil_y_comparador_coinciden(cliente):
    sid = cliente.post("/session", json={}).json()["session_id"]
    cliente.post("/chat", json={"session_id": sid, "message": "me gusta diseñar y programar"})
    turno = cliente.post("/chat", json={"session_id": sid,
                                        "message": "mi presupuesto destino aprox 200 soles"}).json()
    assert turno["estado"]["perfil"]["presupuesto_mensual_soles"] == 200.0

    comparacion = cliente.post("/compare", json={"session_id": sid,
                                                 "career_ids": ["C30", "C28"]}).json()
    assert comparacion["presupuesto_mensual_soles"] == 200.0
    c30 = next(f for f in comparacion["carreras"] if f["id"] == "C30")
    assert c30["viabilidad"]["categoria"] == "presupuesto inferior al mínimo referencial"
    assert c30["pension_minima_ref"] == 350
