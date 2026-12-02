"""Intereses expresados con lenguaje natural (y negaciones).

Cubre el fallo observado en la interfaz: «Me gustaría aprender a programar» no
registraba el interés aunque «Me gusta mucho programar…» sí. La extracción debe
entender la forma natural de hablar del estudiante, mantener el reconocimiento
de negaciones y no convertir una duda en una declaración.

No se toca ninguna fórmula: el motor recibe las mismas etiquetas del catálogo.
"""
from __future__ import annotations

import pytest

from recommender.adaptive_questions import (
    etiquetas_dudosas, etiquetas_en_texto, VARIANTES_INTERES,
)


@pytest.mark.parametrize("frase, esperada", [
    ("Me gustaría aprender a programar", "programar"),
    ("Me llama la atención la programación", "programar"),
    ("Quiero dedicarme a crear aplicaciones", "crear aplicaciones"),
    ("Me gusta diseñar páginas", "diseño"),
    ("Me interesa aprender sobre computadoras", "tecnología"),
    ("Disfruto resolver problemas matemáticos", "resolver problemas"),
    ("Disfruto resolver problemas matemáticos", "números"),
])
def test_formas_naturales_registran_el_interes(catalog, frase, esperada):
    encontrados = etiquetas_en_texto(frase, catalog.interest_vocabulary)
    assert esperada in encontrados, f"{frase!r} debía activar {esperada!r}: {encontrados}"


@pytest.mark.parametrize("frase", [
    "No me gusta programar",
    "No me interesa para nada la programación",
    "No me llama la atención el diseño",
    "Nunca me ha gustado cocinar",
    "Odio dibujar",
])
def test_las_negaciones_no_declaran_intereses(catalog, frase):
    assert etiquetas_en_texto(frase, catalog.interest_vocabulary) == []


def test_la_negacion_solo_afecta_a_su_clausula(catalog):
    encontrados = etiquetas_en_texto("No me gusta programar, pero sí diseñar",
                                     catalog.interest_vocabulary)
    assert "diseño" in encontrados
    assert "programar" not in encontrados


def test_una_duda_no_es_una_declaracion(catalog):
    frase = "No sé si programar o armar redes"
    assert etiquetas_en_texto(frase, catalog.interest_vocabulary) == []
    dudosas = etiquetas_dudosas(frase, catalog.interest_vocabulary)
    assert "programar" in dudosas
    assert "redes" in dudosas


def test_las_variantes_apuntan_a_etiquetas_del_catalogo(catalog):
    """Si una variante apunta a una etiqueta inexistente, es un error de tipeo."""
    vocabulario = set(catalog.interest_vocabulary)
    inexistentes = sorted({destino for destino in VARIANTES_INTERES.values()
                           if destino not in vocabulario})
    assert not inexistentes, f"variantes hacia etiquetas inexistentes: {inexistentes}"
    assert etiquetas_en_texto("me gusta el fútbol", vocabulario) == []


def test_el_agente_registra_la_forma_natural_y_descarta_la_negacion(agente):
    salida = agente.chat(None, "Me gustaría aprender a programar")
    assert "programar" in salida["estado"]["perfil"]["intereses"]
    assert salida["estado"]["recomendaciones"], "con un interés declarado hay tarjetas"

    negacion = agente.chat(None, "No me gusta programar")
    assert "programar" not in negacion["estado"]["perfil"]["intereses"]


def test_la_duda_queda_pendiente_y_no_puntua(agente):
    salida = agente.chat(None, "No sé si programar o armar redes")
    perfil = salida["estado"]["perfil"]
    assert perfil["intereses"] == []
    assert "programar" in perfil["intereses_inferidos_pendientes"]
    assert salida["estado"]["recomendaciones"] == []
