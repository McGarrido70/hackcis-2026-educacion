"""Etiquetado de las recomendaciones con evidencia débil (fase 4, tarea 2).

La regla del producto: una tarjeta cuya coincidencia de intereses es solo por
grupo semántico se publica como ALTERNATIVA EXPLORATORIA, tanto en el JSON como
en el texto que lee el estudiante. Estas pruebas fijan el contrato.
"""
from __future__ import annotations

import pytest


def _tarjetas_debiles(engine, catalog):
    debiles = []
    for profile in catalog.profiles:
        for card in engine.cards(profile, top_k=3):
            if card["es_alternativa_exploratoria"]:
                debiles.append((profile.id, card["id"], card["nombre"]))
    return debiles


def test_el_json_marca_la_bandera(catalog, engine_m1):
    for profile in catalog.profiles:
        for card in engine_m1.cards(profile, top_k=3):
            assert "es_alternativa_exploratoria" in card
            assert isinstance(card["es_alternativa_exploratoria"], bool)
            if card["nivel_evidencia_intereses"] == "fuerte":
                assert card["es_alternativa_exploratoria"] is False


def test_cinco_de_treinta_tarjetas_son_exploratorias(catalog, engine_m1):
    debiles = _tarjetas_debiles(engine_m1, catalog)
    assert len(debiles) == 5, debiles
    perfiles = sorted({p for p, _, _ in debiles})
    assert perfiles == ["P04", "P08", "P10"]


def _rotula(texto: str) -> bool:
    t = texto.lower()
    return "alternativa exploratoria" in t or "alternativas exploratorias" in t


def test_el_texto_determinista_rotula_la_alternativa(catalog, agente):
    sesion, _ = agente._obtener_sesion(None, "P10")
    recomendaciones = agente.toolbox.recomendar_carreras(sesion, top_k=3)["recomendaciones"]
    texto = agente._texto_determinista(sesion, recomendaciones, None)
    assert any(r["es_alternativa_exploratoria"] for r in recomendaciones)
    assert _rotula(texto)


def test_la_nota_del_sistema_aparece_solo_si_hay_evidencia_debil(catalog, agente):
    fuertes = agente.engine.cards(catalog.profile_by_id("P01"), top_k=3)
    debiles = agente.engine.cards(catalog.profile_by_id("P10"), top_k=3)
    assert agente._nota_exploratoria(fuertes) is None
    nota = agente._nota_exploratoria(debiles)
    assert nota and _rotula(nota)


def test_chat_incluye_bandera_y_nota(agente):
    salida = agente.chat(None, "¿Qué carreras me recomiendas?", profile_id="P10")
    tarjetas = salida["recomendaciones"]
    assert tarjetas, "debe haber tarjetas"
    assert all("es_alternativa_exploratoria" in c for c in tarjetas)
    if any(c["es_alternativa_exploratoria"] for c in tarjetas):
        assert _rotula(salida["respuesta"])
        assert all("es_alternativa_exploratoria" in c
                   for c in salida["estado"]["recomendaciones"])
