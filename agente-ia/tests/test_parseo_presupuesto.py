"""Regresión: interpretación del presupuesto declarado (defecto 1 de la auditoría).

Antes, `parse_budget_answer` eliminaba la coma y dejaba el punto como decimal:

- «800,50» -> 80050 (coma decimal española leída como miles),
- «S/ 1.200» -> 1.2 (punto de miles leído como decimal).

Además no distinguía un techo («menos de») de un monto exacto. Ahora la
función devuelve `tipo_limite` en la variante detallada.
"""
from __future__ import annotations

import pytest

from recommender.adaptive_questions import (
    apply_answer, normalizar_numero_es, parse_budget_answer, parse_budget_answer_detallado,
    parse_budget_in_message,
)
from recommender.preprocessing import StudentProfile


@pytest.mark.parametrize("texto, esperado", [
    ("800,50", 800.5),           # coma decimal (uso peruano/español)
    ("1.200", 1200.0),           # punto de miles
    ("1.200,50", 1200.5),        # ambos separadores
    ("800.50", 800.5),           # punto decimal
    ("1500", 1500.0),
    ("1,200", 1200.0),           # coma de miles con tres cifras
    ("1.200.000", 1200000.0),    # dos separadores de miles
    ("0,50", 0.5),               # parte entera 0: la coma es decimal
])
def test_normalizar_numero_es(texto, esperado):
    assert normalizar_numero_es(texto) == esperado


def test_presupuesto_con_decimales_no_se_multiplica_por_cien():
    # El defecto lo convertía en 80050: cien veces el valor declarado.
    assert parse_budget_answer("800,50") == 800.5
    assert parse_budget_answer("S/ 1.200") == 1200.0


def test_rango_usa_la_cota_inferior_y_normaliza_miles():
    detalle = parse_budget_answer_detallado("entre 900 y 1.500")
    assert detalle["monto"] == 900.0
    assert detalle["tipo_limite"] == "rango"
    assert detalle["cota_inferior"] == 900.0
    assert detalle["cota_superior"] == 1500.0


@pytest.mark.parametrize("texto, monto, tipo", [
    ("menos de 500 soles", 500.0, "superior"),
    ("hasta S/ 800", 800.0, "superior"),
    ("como máximo 1.200 soles", 1200.0, "superior"),
    ("más de 1500", 1500.0, "inferior"),
    ("no menos de 900", 900.0, "inferior"),
    ("exactamente 700 soles", 700.0, "exacto"),
    ("700", 700.0, "exacto"),
])
def test_tipo_de_limite(texto, monto, tipo):
    detalle = parse_budget_answer_detallado(texto)
    assert detalle["monto"] == monto
    assert detalle["tipo_limite"] == tipo


def test_techo_declarado_no_se_confunde_con_monto_exacto():
    techo = parse_budget_answer_detallado("menos de 800")
    exacto = parse_budget_answer_detallado("800")
    assert techo["monto"] == exacto["monto"] == 800.0
    assert techo["tipo_limite"] == "superior"
    assert exacto["tipo_limite"] == "exacto"
    assert techo["cota_inferior"] is None and exacto["cota_inferior"] == 800.0


def test_no_se_y_vacio_no_inventan_monto():
    assert parse_budget_answer("no sé") is None
    assert parse_budget_answer("prefiero no responder") is None
    assert parse_budget_answer("no tengo idea") is None
    assert parse_budget_answer_detallado("no sé")["tipo_limite"] is None


def test_apply_answer_registra_el_tipo_de_limite():
    perfil = StudentProfile(id="sintetico-presupuesto")
    pregunta = {"id": "presupuesto:rango", "tipo": "presupuesto"}
    resultado = apply_answer(perfil, pregunta, "hasta 1.200 soles")
    cambios = resultado["cambios"]
    assert perfil.presupuesto_mensual_soles == 1200.0
    assert cambios["tipo_limite"] == "superior"
    assert "techo" in cambios["nota"].lower()
    assert "no altera el ranking de afinidad" in cambios["nota"].lower()


# -- presupuesto escrito en lenguaje libre -----------------------------------
# Defecto reportado: «destino aprox 200 soles» no se guardaba en el perfil
# porque dependía de que el LLM llamara a `actualizar_perfil` con el campo.

@pytest.mark.parametrize("texto, monto", [
    ("mi presupuesto destino aprox 200 soles", 200.0),
    ("puedo pagar unos 350 soles al mes", 350.0),
    ("mi presupuesto es 900", 900.0),
    ("cuento con 1.200 soles mensuales", 1200.0),
])
def test_presupuesto_en_mensaje_libre(texto, monto):
    assert parse_budget_in_message(texto)["monto"] == monto


@pytest.mark.parametrize("texto", [
    "me gusta diseñar y programar",          # sin montos
    "quiero una carrera de 3 años",          # duración, no dinero
    "me interesa C28",                       # id del catálogo
    "la pensión de C30 es de 350 soles",     # repite el catálogo, no declara
    "quiero ganar 2000 soles cuando trabaje",  # ingreso esperado
    "tengo 16 años",                         # edad
    "¿cuánto cuesta Diseño y Desarrollo Web?",  # consulta
])
def test_no_se_inventa_presupuesto(texto):
    assert parse_budget_in_message(texto)["monto"] is None


def test_techo_en_mensaje_libre_se_marca_como_superior():
    detalle = parse_budget_in_message("puedo pagar hasta 500 soles al mes")
    assert detalle["monto"] == 500.0
    assert detalle["tipo_limite"] == "superior"
