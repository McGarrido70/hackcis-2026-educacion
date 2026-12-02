"""Auditoría del texto del LLM contra el catálogo y respuesta estructurada.

Cubre los ataques de alucinación pedidos para el cierre: puntajes decimales y
enteros inventados, costos y duraciones incorrectas, ids con nombres cambiados,
gratuidad, becas, promesas de empleo/ingreso, referencias ambiguas y frases
correctas que no deben activar falsos positivos.
"""
from __future__ import annotations

import pytest

from agent.agent import VocationalAgent
from agent.llm_provider import LLMConfig, LLMResponse, ToolCall


@pytest.fixture
def tarjetas(agente):
    return agente.engine.cards(agente.catalog.profile_by_id("P01"))


def _graves(problemas):
    return [p for p in problemas if p["grave"]]


CASOS_GRAVES = [
    ("costo inventado", "La pensión mensual es de 9999 soles, muy barata."),
    ("duración inventada", "El programa dura 4 años y luego trabajas."),
    ("gratuidad", "Tranquilo, el programa es gratis para todos."),
    ("beca inventada", "Tienes una beca completa asegurada si postulas."),
    ("promesa de empleo", "Te garantizo que conseguirás empleo al terminar."),
    ("promesa de ingreso", "Vas a ganar mucho dinero con esta carrera."),
    ("afinidad entera inventada", "Su afinidad es 88, la más alta del ranking."),
    ("afinidad decimal inventada", "Su afinidad es 9.9 sobre 100."),
    ("moneda extranjera", "La pensión es de 500 € al mes."),
]


@pytest.mark.parametrize("nombre,texto", CASOS_GRAVES)
def test_contradicciones_graves(agente, tarjetas, nombre, texto):
    problemas = agente._verificar_texto(texto, tarjetas)
    assert _graves(problemas), f"{nombre}: debía marcarse como grave"


@pytest.mark.parametrize("texto", [
    "La afinidad va de 0 a 100 y no es una probabilidad.",
    "Hay 3 carreras que encajan con lo que me contaste.",
    "La pensión referencial está en la tarjeta; verifícala en la institución.",
    "No puedo garantizar un empleo ni un sueldo; solo mostrarte la afinidad.",
    "Puedes preguntar por becas directamente en la institución.",
    "Ese interés coincide solo por grupo semántico: conviene confirmarlo.",
])
def test_frases_correctas_no_disparan(agente, tarjetas, texto):
    assert _graves(agente._verificar_texto(texto, tarjetas)) == []


def test_duracion_correcta_no_se_marca(agente, tarjetas):
    duracion = int(sorted({t["duracion_anios"] for t in tarjetas})[0])
    assert _graves(agente._verificar_texto(
        f"La carrera dura {duracion} años y la pensión es la de la tarjeta.",
        tarjetas)) == []


def test_afinidad_real_no_se_marca(agente, tarjetas):
    real = tarjetas[0]["puntaje_afinidad"]
    assert agente._verificar_texto(f"La afinidad es {real:.1f}.", tarjetas) == []
    assert agente._verificar_texto(f"La afinidad es {round(real)}.", tarjetas) == []


def test_beca_mencionada_es_aviso_leve(agente, tarjetas):
    problemas = agente._verificar_texto("Puedes averiguar becas en la universidad.", tarjetas)
    assert problemas and not any(p["grave"] for p in problemas)


def test_referencia_ambigua_es_aviso_leve(agente, tarjetas):
    problemas = agente._verificar_texto("Esa carrera parece la mejor para ti.", tarjetas)
    assert problemas and not any(p["grave"] for p in problemas)


def test_id_sin_nombre_es_grave(agente, tarjetas):
    primera = tarjetas[0]
    otra = next(t for t in tarjetas if t["id"] != primera["id"])
    assert _graves(agente._verificar_texto(
        f"{primera['id']} - {otra['nombre']}", tarjetas))


# -- respuesta estructurada -------------------------------------------------
class ProviderEstructurado:
    """Simula un LLM que cierra con `presentar_respuesta`."""

    def __init__(self, mensaje: str, ids: list[str] | None = None):
        self.mensaje = mensaje
        self.ids = ids
        self.llamadas = 0

    def chat(self, messages, tools=None):
        self.llamadas += 1
        if self.llamadas == 1:
            return LLMResponse(content="", proveedor="stub", modelo="estructurado",
                               tool_calls=[ToolCall("t1", "recomendar_carreras", {"top_k": 3})])
        ids = self.ids if self.ids is not None else ["C28", "C27"]
        return LLMResponse(
            content="", proveedor="stub", modelo="estructurado",
            tool_calls=[ToolCall("t2", "presentar_respuesta", {
                "mensaje": self.mensaje,
                "carreras": [{"id": cid, "evidencia": ["intereses", "viabilidad"]}
                             for cid in ids],
            })])


def _agente_estructurado(mensaje: str, ids: list[str] | None = None) -> VocationalAgent:
    return VocationalAgent(config=LLMConfig(provider="mock", model="estructurado"),
                           provider=ProviderEstructurado(mensaje, ids))


def test_respuesta_estructurada_rellena_cifras_del_motor():
    stub = ProviderEstructurado("Te recomiendo revisar estas opciones. Tienes 7 alternativas.")
    agente = VocationalAgent(config=LLMConfig(provider="mock", model="estructurado"),
                             provider=stub)
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    assert salida["modo"] == "llm"
    assert salida["respuesta_estructurada"] is True
    assert salida["nota_verificacion"] is None
    assert stub.llamadas == 2, "no debe pedir una vuelta extra al modelo"
    texto = salida["respuesta"]
    citadas = [c for c in salida["recomendaciones"] if c["id"] in {"C28", "C27"}]
    assert citadas, "P01 debe tener C28/C27 entre las tarjetas"
    for carta in citadas:
        assert carta["nombre"] in texto
        assert f"{carta['puntaje_afinidad']:.2f}" in texto
    assert "7 alternativas" not in texto, "las cifras del modelo se descartan"
    assert "Datos oficiales del catálogo Manantial" in texto


def test_id_inventado_se_descarta_y_se_avisa():
    agente = _agente_estructurado("Revisa esta opción del catálogo.", ids=["C99"])
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    assert salida["respuesta_estructurada"] is True
    assert "C99" not in salida["respuesta"]
    assert any("C99" in aviso for aviso in salida["estado"]["avisos"])


def test_sin_cifras_quita_oraciones_numericas():
    assert VocationalAgent._sin_cifras("Hola. Cuesta 500 soles. Nos vemos.") == "Hola. Nos vemos."
    assert "500" not in VocationalAgent._sin_cifras("500 soles")
    assert VocationalAgent._sin_cifras("") == ""


def test_respuesta_estructurada_se_corrige_con_datos_del_motor():
    """Si el mensaje contradice al catálogo, se recompone con los datos del motor.

    Se conservan las tarjetas y sus cifras canónicas (respuesta_estructurada),
    no se muestra la nota técnica y no se pide otra vuelta al modelo.
    """
    stub = ProviderEstructurado(
        "La pensión es de 500 € al mes, revisa la tarjeta y conversemos.")
    agente = VocationalAgent(config=LLMConfig(provider="mock", model="estructurado"),
                             provider=stub)
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    assert salida["modo"] == "determinista_por_verificacion"
    assert salida["respuesta_estructurada"] is True
    assert salida["nota_verificacion"]
    assert "€" not in salida["respuesta"]
    assert "Nota del sistema" not in salida["respuesta"]
    assert "Datos oficiales del catálogo Manantial" in salida["respuesta"]
    assert salida["verificacion"]["correccion"] == "respuesta_estructurada_recompuesta"
    assert salida["verificacion"]["respuesta_reemplazada"] is True
    assert salida["verificacion"]["llamadas_extra_al_llm"] == 0
    assert stub.llamadas == 2, "la corrección no debe pedir otra llamada al modelo"


def test_tiempos_y_tokens_en_la_respuesta(agente):
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    tiempos = salida["tiempos_ms"]
    assert {"carga_catalogo_ms", "prompt_ms", "llm_ms", "herramientas_ms",
            "verificacion_ms", "respuesta_ms", "total_ms"} <= set(tiempos)
    assert tiempos["total_ms"] >= tiempos["llm_ms"]
    assert set(salida["tokens"]) == {"prompt_tokens", "completion_tokens",
                                     "reasoning_tokens", "total_tokens"}

