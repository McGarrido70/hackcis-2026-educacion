"""Preguntas adaptativas: ganancia de información y parseo determinista."""
from __future__ import annotations

import copy
import math

from recommender.adaptive_questions import (
    AdaptiveQuestionSelector, apply_answer, classify_answer, expected_information_gain,
    parse_budget_answer, parse_type_answer, shannon_entropy,
)
from recommender.preprocessing import StudentProfile


def test_ganancia_informacion_uniforme():
    # Dos grupos iguales: exactamente 1 bit.
    assert expected_information_gain([4, 4]) == 1.0
    # Un solo grupo: no hay información.
    assert expected_information_gain([8]) == 0.0
    # Reparto 2/6 calculado a mano con la fórmula log2(n) - sum(s/n log2 s).
    esperado = 3.0 - (2 / 8 * math.log2(2) + 6 / 8 * math.log2(6))
    assert expected_information_gain([2, 6]) == esperado


def test_entropia_shannon():
    assert shannon_entropy([1, 1]) == 1.0
    assert shannon_entropy([1]) == 0.0
    assert shannon_entropy([]) == 0.0


def test_clasificar_respuestas():
    assert classify_answer("Sí, me interesa") == "si"
    assert classify_answer("No, no me gusta") == "no"
    assert classify_answer("Me gustan las dos") == "ambas"
    assert classify_answer("No estoy seguro/a") == "no_se"
    assert classify_answer("Prefiero no responder") == "prefiero_no"
    assert classify_answer("   ") == "desconocido"


def test_parsear_presupuesto():
    assert parse_budget_answer("menos de 500 soles") == 500
    assert parse_budget_answer("entre 500 y 900") == 500  # cota inferior conservadora
    assert parse_budget_answer("más de 1500") == 1500
    assert parse_budget_answer("no sé") is None


def test_parsear_tipo_de_formacion():
    assert parse_type_answer("quiero algo técnico") == {"tecnico"}
    assert parse_type_answer("prefiero universidad") == {"universitario"}
    assert parse_type_answer("no sé todavía") == set()


def test_perfil_vacio_recibe_pregunta_abierta(catalog, engine_m1):
    selector = AdaptiveQuestionSelector(catalog, engine_m1)
    perfil = StudentProfile(id="sintetico-abierta")
    paso = selector.select(perfil)
    assert paso["pregunta"] is not None
    assert paso["pregunta"]["id"] == "abierta:intereses"
    assert paso["pregunta"]["tipo"] == "abierta"


def test_respuesta_afirmativa_registra_interes(catalog, engine_m1):
    perfil = StudentProfile(id="sintetico-si")
    pregunta = {"id": "interes:tecnología", "tipo": "interes"}
    resultado = apply_answer(perfil, pregunta, "Sí, me interesa", catalog)
    assert resultado["aplicado"] is True
    assert resultado["cambios"]["intereses_agregados"] == ["tecnología"]
    assert "tecnología" in perfil.intereses_declarados
    assert "interes:tecnología" in perfil.preguntas_realizadas


def test_respuesta_negativa_descarta_sin_eliminar_perfil(catalog):
    perfil = StudentProfile(id="sintetico-no")
    pregunta = {"id": "interes:tecnología", "tipo": "interes"}
    apply_answer(perfil, pregunta, "No, gracias", catalog)
    assert "tecnología" in perfil.intereses_descartados
    assert perfil.intereses_declarados == set()


def test_prefiero_no_responder_no_modifica_perfil(catalog):
    perfil = StudentProfile(id="sintetico-prefiero-no")
    pregunta = {"id": "interes:diseño", "tipo": "interes"}
    resultado = apply_answer(perfil, pregunta, "Prefiero no responder", catalog)
    assert resultado["aplicado"] is False
    assert perfil.intereses_descartados == set()


def test_pregunta_abierta_mapea_vocabulario(catalog):
    perfil = StudentProfile(id="sintetico-abierta-resp")
    pregunta = {"id": "abierta:intereses", "tipo": "abierta"}
    resultado = apply_answer(perfil, pregunta, "Me gusta programar y dibujar", catalog)
    assert set(resultado["cambios"]["intereses_agregados"]) == {"programar", "dibujar"}
    assert resultado["cambios"]["etiquetas_sin_mapear"] == []


def test_pregunta_abierta_reporta_etiquetas_sin_mapear(catalog):
    perfil = StudentProfile(id="sintetico-raras")
    pregunta = {"id": "abierta:intereses", "tipo": "abierta"}
    resultado = apply_answer(perfil, pregunta, "me gusta la astrología", catalog)
    assert resultado["aplicado"] is False
    assert resultado["cambios"]["etiquetas_sin_mapear"] == ["me gusta la astrología"]
    assert perfil.intereses == set()


def test_limite_de_preguntas_detiene(catalog, engine_m1):
    selector = AdaptiveQuestionSelector(catalog, engine_m1, max_preguntas=3)
    perfil = copy.deepcopy(catalog.profile_by_id("P10"))
    assert perfil is not None
    perfil.preguntas_realizadas = ["interes:x", "interes:y", "interes:z"]
    paso = selector.select(perfil)
    assert paso["pregunta"] is None
    assert paso["motivo_fin"] == "limite_de_preguntas"


def test_preguntas_no_se_repiten(catalog, engine_m1):
    selector = AdaptiveQuestionSelector(catalog, engine_m1)
    perfil = copy.deepcopy(catalog.profile_by_id("P01"))
    primera = selector.select(perfil)["pregunta"]
    assert primera is not None
    apply_answer(perfil, primera, "No", catalog)
    segunda = selector.select(perfil)["pregunta"]
    if segunda is not None:
        assert segunda["id"] != primera["id"]


def test_respuesta_no_relacionada_no_se_interpreta_como_si():
    """Regresión: 'si' como subcadena marcaba frases neutras como afirmativas."""
    from recommender.adaptive_questions import classify_answer

    assert classify_answer("¿Qué opinas de mi situación?") == "desconocido"
    assert classify_answer("Sigue igual mi afinidad?") == "desconocido"
    assert classify_answer("sí, me interesa") == "si"
    assert classify_answer("sí") == "si"
    assert classify_answer("no me gusta") == "no"
    assert classify_answer("no sé") == "no_se"
