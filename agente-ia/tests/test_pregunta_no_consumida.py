"""La pregunta adaptativa no se consume cuando el estudiante hace otra consulta.

Regla de producto (fase de interfaz): la conversación no se bloquea por la
pregunta pendiente. Una consulta paralela se atiende y la pregunta sigue
disponible; nunca se registra como «no sé» ni gasta un turno de preguntas.
"""
from __future__ import annotations

from recommender.adaptive_questions import es_respuesta_a_pregunta, parece_consulta


def test_parece_consulta_reconoce_preguntas_de_carrera():
    assert parece_consulta("¿Cuánto cuesta C28?")
    assert parece_consulta("¿Qué es Diseño y Desarrollo Web?")
    assert parece_consulta("háblame de la duración")
    assert not parece_consulta("sí, me interesa")
    assert not parece_consulta("entre 500 y 900 soles")


def test_una_consulta_no_es_respuesta_a_la_pregunta_pendiente(catalog):
    interes = {"id": "interes:crear aplicaciones", "tipo": "interes",
               "opciones": ["sí, me interesa", "no, no me interesa"]}
    assert not es_respuesta_a_pregunta(interes, "¿Cuánto cuesta C28?", catalog)
    assert es_respuesta_a_pregunta(interes, "sí, me interesa", catalog)

    presupuesto = {"id": "presupuesto:rango", "tipo": "presupuesto", "opciones": []}
    assert es_respuesta_a_pregunta(presupuesto, "entre 500 y 900", catalog)
    assert es_respuesta_a_pregunta(presupuesto, "unos 800 al mes", catalog)
    assert not es_respuesta_a_pregunta(presupuesto, "¿Cuánto cuesta C28 al mes?", catalog)
    assert not es_respuesta_a_pregunta(presupuesto, "dime más de la carrera C03", catalog)

    preferencia = {"id": "preferencia:tipo", "tipo": "preferencia", "opciones": []}
    assert es_respuesta_a_pregunta(preferencia, "prefiero algo técnico", catalog)
    assert not es_respuesta_a_pregunta(preferencia, "¿qué es un programa técnico?", catalog)

    abierta = {"id": "abierta:intereses", "tipo": "abierta", "opciones": []}
    assert es_respuesta_a_pregunta(abierta, "me gusta dibujar", catalog)
    assert not es_respuesta_a_pregunta(abierta, "¿qué carreras hay con matemática?", catalog)


def test_chat_conserva_la_pregunta_ante_una_consulta_paralela(agente):
    primera = agente.chat(None, "me gusta programar", profile_id="P01")
    pregunta = primera["pregunta_pendiente"]
    assert pregunta is not None and pregunta.get("id")
    perfil_antes = primera["estado"]["perfil"]

    segunda = agente.chat(primera["session_id"], "¿Cuánto cuesta C28?")
    assert segunda["pregunta_pendiente"] is not None
    assert segunda["pregunta_pendiente"]["id"] == pregunta["id"]
    perfil_despues = segunda["estado"]["perfil"]
    assert perfil_despues["respuestas_no_se"] == perfil_antes["respuestas_no_se"]
    assert len(perfil_despues["preguntas_realizadas"]) == len(perfil_antes["preguntas_realizadas"])


def test_responder_la_pregunta_si_la_registra(agente):
    primera = agente.chat(None, "me gusta programar", profile_id="P01")
    pregunta = primera["pregunta_pendiente"]
    perfil_antes = primera["estado"]["perfil"]
    segunda = agente.chat(primera["session_id"], "sí, me interesa")
    perfil = segunda["estado"]["perfil"]
    assert pregunta["id"] in perfil["preguntas_realizadas"]
    assert len(perfil["preguntas_realizadas"]) > len(perfil_antes["preguntas_realizadas"])


def test_consulta_paralela_no_agrega_intereses_inventados(agente):
    primera = agente.chat(None, "me gusta programar", profile_id="P01")
    antes = set(primera["estado"]["perfil"]["intereses"])
    segunda = agente.chat(primera["session_id"], "¿Qué carreras existen para alguien como yo?")
    assert set(segunda["estado"]["perfil"]["intereses"]) == antes
