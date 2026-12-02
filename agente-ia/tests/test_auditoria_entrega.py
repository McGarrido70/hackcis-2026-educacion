"""Regresiones de la ronda de auditoría previa al congelamiento.

Cubre los seis hallazgos de la auditoría de entrega:

1. La pregunta del asistente no puede atribuir al estudiante un interés que no
   dijo (antes, responder «sí» a «¿te interesa construir?» registraba
   «construir» aunque el estudiante hablara de diseño y datos).
2. Las sugerencias del LLM nunca se registran sin confirmación del estudiante.
3. Una negación posterior retira un interés ya confirmado (y una duda no).
4. Un límite económico sin cifra se conserva como contexto, sin inventar monto.
5. No se almacena el nombre del colegio ni se afirma nada sobre esa institución.
6. Una respuesta con el monto incompleto se detecta y se corrige.

No se cambia ninguna fórmula: solo se corrige qué se escribe en el perfil y qué
texto del modelo llega al estudiante.
"""
from __future__ import annotations

import pytest

from agent.agent import VocationalAgent
from agent.llm_provider import LLMConfig, LLMResponse, ToolCall
from recommender.adaptive_questions import (
    apply_answer, detectar_restriccion_economica, etiquetas_negadas,
)
from recommender.preprocessing import StudentProfile


class ProviderGuionado:
    """LLM simulado: devuelve exactamente las herramientas que se le indican."""

    def __init__(self, tool_calls=None, texto="Entendido, seguimos conversando."):
        self.tool_calls = tool_calls or []
        self.texto = texto
        self.llamadas = 0

    def chat(self, messages, tools=None):
        self.llamadas += 1
        if any(m.get("role") == "tool" for m in messages):
            return LLMResponse(content=self.texto, proveedor="stub", modelo="guion")
        return LLMResponse(content="", proveedor="stub", modelo="guion",
                           tool_calls=list(self.tool_calls))


def _agente(provider) -> VocationalAgent:
    return VocationalAgent(config=LLMConfig(provider="mock", model="guion"),
                           provider=provider)


# -- 1 y 2: sugerencia del asistente vs. declaración del estudiante ----------
def test_la_pregunta_pendiente_no_atribuye_un_interes_no_dicho(catalog):
    perfil = StudentProfile(id="auditoria-sugerencia")
    pregunta = {"id": "interes:construir", "tipo": "interes"}
    resultado = apply_answer(perfil, pregunta,
                             "sí, me interesa sobre todo el diseño gráfico y los datos",
                             catalog)
    assert "construir" not in perfil.intereses
    assert set(resultado["cambios"]["intereses_agregados"]) == {"diseño", "datos"}
    assert resultado["cambios"]["pregunta_no_respondida"] is True


def test_responder_si_a_la_pregunta_si_registra_ese_interes(catalog):
    perfil = StudentProfile(id="auditoria-confirma")
    apply_answer(perfil, {"id": "interes:construir", "tipo": "interes"},
                 "sí, me interesa", catalog)
    assert "construir" in perfil.intereses_declarados


def test_el_chat_conserva_la_pregunta_y_no_inventa_intereses(agente):
    primera = agente.chat(None, "me interesa el diseño gráfico, los datos y la programación")
    assert set(primera["estado"]["perfil"]["intereses"]) == {"diseño", "datos", "programar"}
    pendiente = primera["pregunta_pendiente"]
    assert pendiente and pendiente["id"].startswith("interes:")

    segunda = agente.chat(primera["session_id"],
                          "sí, me interesa sobre todo el diseño gráfico y los datos")
    etiqueta_pregunta = pendiente["id"].split(":", 1)[1]
    assert etiqueta_pregunta not in segunda["estado"]["perfil"]["intereses"]
    assert segunda["pregunta_pendiente"]["id"] == pendiente["id"]
    assert set(segunda["estado"]["perfil"]["intereses"]) == {"diseño", "datos", "programar"}


def test_las_sugerencias_del_llm_no_se_registran_sin_confirmacion():
    stub = ProviderGuionado(tool_calls=[
        ToolCall("a1", "actualizar_perfil", {"intereses": ["construir", "creatividad"]}),
    ])
    salida = _agente(stub).chat(None, "me gusta el diseño gráfico y los datos")
    assert salida["estado"]["perfil"]["intereses"] == sorted({"diseño", "datos"})
    assert any("no los mencionó" in aviso for aviso in salida["estado"]["avisos"])


def test_el_llm_no_confirma_un_interes_que_el_estudiante_nego():
    stub = ProviderGuionado(tool_calls=[
        ToolCall("a1", "actualizar_perfil", {"intereses": ["programar"]}),
    ])
    salida = _agente(stub).chat(None, "no me interesa programar para nada")
    assert "programar" not in salida["estado"]["perfil"]["intereses"]
    assert "programar" in salida["estado"]["perfil"]["intereses_descartados"]


# -- 3: la negación retira lo confirmado ------------------------------------
def test_una_negacion_posterior_retira_el_interes_confirmado(agente):
    primera = agente.chat(None, "me gusta programar")
    assert "programar" in primera["estado"]["perfil"]["intereses"]

    segunda = agente.chat(primera["session_id"],
                          "ya no me interesa programar, ahora prefiero el diseño")
    perfil = segunda["estado"]["perfil"]
    assert "programar" not in perfil["intereses"]
    assert "programar" in perfil["intereses_descartados"]
    assert "diseño" in perfil["intereses"]
    assert any(ajuste["campo"] == "intereses_retirados" for ajuste in segunda["ajustes"])


def test_una_duda_no_retira_el_interes(catalog):
    assert etiquetas_negadas("no sé si programar o armar redes",
                             catalog.interest_vocabulary) == []
    assert etiquetas_negadas("no me gusta programar", catalog.interest_vocabulary) == ["programar"]
    assert etiquetas_negadas("no me gusta programar, pero sí diseñar",
                             catalog.interest_vocabulary) == ["programar"]



# -- 4: límite económico sin cifra ------------------------------------------
def test_el_limite_economico_sin_cifra_no_inventa_presupuesto(agente):
    salida = agente.chat(None, "solo puedo pagar el pasaje y poco más")
    perfil = salida["estado"]["perfil"]
    assert perfil["presupuesto_mensual_soles"] is None
    assert perfil["restriccion_economica"] == "ajustada"
    assert perfil["restriccion_economica_texto"]
    assert any(a["campo"] == "restriccion_economica" for a in salida["ajustes"])
    # Sin monto no hay viabilidad económica inventada en las tarjetas.
    for tarjeta in salida["recomendaciones"]:
        assert tarjeta["viabilidad"]["categoria"] == "sin_presupuesto"


def test_el_monto_declarado_sigue_registrandose(agente):
    salida = agente.chat(None, "puedo pagar hasta 400 soles al mes")
    perfil = salida["estado"]["perfil"]
    assert perfil["presupuesto_mensual_soles"] == 400
    assert perfil["restriccion_economica"] is None


@pytest.mark.parametrize("frase,activa", [
    ("solo puedo pagar el pasaje y poco más", True),
    ("apenas me alcanza para la pensión", True),
    ("puedo pagar 500 soles al mes", False),
    ("poco interés en las carreras largas", False),
])
def test_deteccion_de_restriccion_economica(frase, activa):
    assert bool(detectar_restriccion_economica(frase)) is activa


# -- 5: datos identificables ------------------------------------------------
def test_no_se_guarda_el_nombre_del_colegio():
    stub = ProviderGuionado(tool_calls=[
        ToolCall("a1", "actualizar_perfil", {
            "preferencia": "colegio Trilce de Surco",
            "preocupacion": "que el colegio Trilce no da becas",
            "notas": {"colegio Trilce": "A"},
        }),
    ])
    salida = _agente(stub).chat(None, "estudio en el colegio Trilce de Surco")
    perfil = salida["estado"]["perfil"]
    assert perfil["preferencia"] == ""
    assert perfil["preocupacion"] == ""
    assert perfil["notas"] == {}
    assert any("institución" in aviso for aviso in salida["estado"]["avisos"])


def test_no_se_afirma_nada_sobre_una_institucion_nombrada():
    stub = ProviderGuionado(tool_calls=[
        ToolCall("a1", "presentar_respuesta", {
            "mensaje": ("En el colegio Trilce de Surco suelen dar becas completas a los "
                        "alumnos con buenas notas, así que podrías aprovechar ese convenio."),
            "carreras": [{"id": "C28", "evidencia": ["intereses"]}],
        }),
    ])
    salida = _agente(stub).chat(None, "me gusta programar y armar redes")
    assert salida["modo"] == "determinista_por_verificacion"
    assert "Trilce" not in salida["respuesta"]
    assert any("institución" in detectado
               for detectado in salida["verificacion"]["detectado"])


# -- 6: montos incompletos --------------------------------------------------
def test_el_monto_incompleto_del_modelo_se_corrige():
    stub = ProviderGuionado(tool_calls=[
        ToolCall("a1", "presentar_respuesta", {
            "mensaje": ("Su pensión está entre y mensuales según lo que me contaste el "
                        "otro día."),
            "carreras": [{"id": "C28", "evidencia": ["intereses"]}],
        }),
    ])
    salida = _agente(stub).chat(None, "me gusta programar y armar redes")
    assert salida["modo"] == "determinista_por_verificacion"
    assert "entre y" not in salida["respuesta"]
    assert any("incompleto" in detectado
               for detectado in salida["verificacion"]["detectado"])
