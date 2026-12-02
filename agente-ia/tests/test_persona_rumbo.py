"""Personalidad de Rumbo y respaldo conversacional sin duplicar las tarjetas."""
from __future__ import annotations

import re

from agent.prompts import SYSTEM_PROMPT


def test_el_prompt_conserva_las_reglas_de_seguridad():
    texto = SYSTEM_PROMPT.lower()
    for regla in ("nunca inventes", "no es probabilidad", "datos sensibles",
                  "consejos médicos", "español"):
        assert regla in texto, regla
    assert "presentar_respuesta" in SYSTEM_PROMPT
    assert "actualizar_perfil" in SYSTEM_PROMPT


def test_el_prompt_pide_atender_la_consulta_antes_que_la_pregunta_pendiente():
    texto = SYSTEM_PROMPT.lower()
    assert "consultar_carrera" in SYSTEM_PROMPT
    assert "pregunta pendiente" in texto
    assert "primero" in texto
    assert "fórmulas de apertura" in texto


def test_el_prompt_mantiene_personalidad_y_ejemplos_cotidianos():
    texto = SYSTEM_PROMPT.lower()
    for valor in ("cercano", "autonomía", "incertidumbre", "pensión", "técnico"):
        assert valor in texto, valor


def test_el_prompt_sigue_siendo_compacto():
    # El prompt viaja en cada llamada: no debe crecer sin control.
    assert 1800 < len(SYSTEM_PROMPT) < 4000
    assert len([linea for linea in SYSTEM_PROMPT.splitlines() if linea.strip()]) < 40


def test_el_respaldo_no_repite_las_tarjetas(catalog, agente):
    sesion, _ = agente._obtener_sesion(None, "P01")
    tarjetas = agente.toolbox.recomendar_carreras(sesion, top_k=3)["recomendaciones"]
    assert len(tarjetas) == 3
    texto = agente._texto_determinista(sesion, tarjetas, None)
    assert not re.search(r"\d+\.\d{2}", texto), "el respaldo no debe repetir puntajes"
    for tarjeta in tarjetas:
        assert tarjeta["nombre"] not in texto, "el nombre ya está en la tarjeta"
    assert "tarjetas" in texto.lower()


def test_el_respaldo_explica_la_viabilidad_sin_prometer_gratuidad(agente):
    sesion, _ = agente._obtener_sesion(None, "P01")
    tarjetas = agente.toolbox.recomendar_carreras(sesion, top_k=3)["recomendaciones"]
    texto = agente._texto_determinista(sesion, tarjetas, None)
    assert "afinidad" in texto.lower()
    assert "gratuidad" in texto.lower()


def test_el_respaldo_rotula_la_alternativa_exploratoria(agente):
    sesion, _ = agente._obtener_sesion(None, "P10")
    tarjetas = agente.toolbox.recomendar_carreras(sesion, top_k=3)["recomendaciones"]
    if any(t["es_alternativa_exploratoria"] for t in tarjetas):
        texto = agente._texto_determinista(sesion, tarjetas, None).lower()
        assert "alternativa exploratoria" in texto


def test_el_chat_de_respaldo_no_duplica_cifras_de_las_tarjetas(agente_sin_llm):
    salida = agente_sin_llm.chat(None, "me gusta programar", profile_id="P01")
    assert salida["modo"] != "llm"
    assert salida["recomendaciones"], "las tarjetas las calcula el motor aunque falle el LLM"
    assert not re.search(r"\d+\.\d{2}", salida["respuesta"])
