"""Regresiones de la auditoría independiente del perfil (ronda final).

Reproduce los defectos reportados sobre la conversación de ocho turnos y la
validación semántica del perfil, y fija el comportamiento corregido:

1. Una respuesta afirmativa/negativa NO responde cualquier pregunta: el
   contenido tiene que corresponder a la etiqueta preguntada.
2. Mencionar una etiqueta no es confirmar un interés: se distinguen interés
   propio, negado, dudoso, preferencia de terceros y consulta informativa.
3. `actualizar_perfil` no registra notas, preferencias ni preocupaciones que el
   estudiante no mencionó.
4. El verificador sigue detectando montos incompletos y recompone la respuesta
   sin llamadas extra al LLM.
5. El nombre del colegio no se guarda en el historial ni viaja al proveedor.
6. El límite de solicitudes protege la cuota del proveedor (HTTP 429).

No se toca ninguna fórmula: el motor calcula lo mismo; solo cambia qué se
escribe en el perfil y qué texto llega a la pantalla.
"""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

import backend.api as api_module
from agent.agent import VocationalAgent
from agent.llm_provider import LLMConfig, LLMResponse, MockProvider, ToolCall
from agent.session import Session
from agent.tools import Toolbox, redactar_instituciones
from recommender.adaptive_questions import (
    apply_answer, es_respuesta_a_pregunta, etiquetas_de_terceros,
    etiquetas_dudosas, etiquetas_en_texto, etiquetas_negadas,
)
from recommender.preprocessing import StudentProfile

CONVERSACION = [
    "Me gusta el diseño de gráficos.",
    "Me interesa mucho también los datos.",
    "Organizarlos, usarlos como datos para sacar ideas y conclusiones de negocio, "
    "no tengo mucha economía.",
    "Podría gastar para el pasaje y poco más.",
    "Me gusta mucho programar.",
    "Soy del colegio Trilce.",
    "A ver, dime.",
    "Sí, los códigos son lo mío.",
]


class ProviderGuionado:
    """LLM simulado: devuelve exactamente lo que se le indica."""

    def __init__(self, tool_calls=None, texto="Entendido, seguimos conversando."):
        self.tool_calls = tool_calls or []
        self.texto = texto

    def chat(self, messages, tools=None):
        if any(m.get("role") == "tool" for m in messages):
            return LLMResponse(content=self.texto, proveedor="stub", modelo="guion")
        return LLMResponse(content="", proveedor="stub", modelo="guion",
                           tool_calls=list(self.tool_calls))


def _agente_guionado(provider) -> VocationalAgent:
    return VocationalAgent(config=LLMConfig(provider="mock", model="guion"),
                           provider=provider)


@pytest.fixture
def agente_mock():
    return VocationalAgent(provider=MockProvider(
        LLMConfig(provider="mock", model="mock-deterministico")))


# -- 1: la conversación de ocho turnos --------------------------------------
def test_conversacion_de_ocho_turnos_no_inventa_intereses(agente_mock):
    """Ningún interés entra por una respuesta ajena a la pregunta pendiente."""
    sid = None
    salidas = []
    for texto in CONVERSACION:
        salida = agente_mock.chat(sid, texto)
        sid = salida["session_id"]
        salidas.append(salida)

    perfil = salidas[-1]["estado"]["perfil"]
    intereses = set(perfil["intereses"])
    # Lo que el estudiante SÍ dijo.
    assert {"diseño", "datos", "programar"} <= intereses
    # Lo que nunca dijo: entraba por respuestas afirmativas a otras preguntas.
    assert not {"construcción", "creatividad", "dibujar"} & intereses
    # La preocupación económica queda como contexto, sin monto inventado.
    assert perfil["presupuesto_mensual_soles"] is None
    assert perfil["restriccion_economica"] == "ajustada"
    # Cada turno deja trazabilidad de lo que modificó el perfil.
    for salida in salidas:
        for ajuste in salida["ajustes"]:
            assert "origen" in ajuste and "campo" in ajuste
            if ajuste["origen"] == "texto_estudiante":
                assert ajuste.get("origen_texto")


def test_la_preocupacion_economica_se_atiende_en_el_mismo_turno(agente_mock):
    sid = None
    salida = None
    for texto in CONVERSACION[:4]:
        salida = agente_mock.chat(sid, texto)
        sid = salida["session_id"]
    respuesta = salida["respuesta"].lower()
    assert "límite importante" in respuesta or "limite importante" in respuesta
    assert "no voy a suponer un monto" in respuesta
    # No se inventa una cifra ni se registra presupuesto.
    assert salida["estado"]["perfil"]["presupuesto_mensual_soles"] is None
    assert "s/" not in respuesta


def test_la_pregunta_pendiente_nunca_es_sobre_un_interes_ya_declarado(agente_mock):
    sid = None
    for texto in CONVERSACION:
        salida = agente_mock.chat(sid, texto)
        sid = salida["session_id"]
        pendiente = salida["pregunta_pendiente"] or {}
        etiqueta = pendiente.get("id", "").split(":", 1)[-1]
        if pendiente.get("tipo") == "interes":
            assert etiqueta not in salida["estado"]["perfil"]["intereses"]
            assert etiqueta not in salida["estado"]["perfil"]["intereses_descartados"]


# -- 2: la respuesta tiene que corresponder a la pregunta -------------------
@pytest.mark.parametrize("pregunta, respuesta, esperado", [
    ({"id": "interes:construcción", "tipo": "interes"}, "Me gusta programar.", False),
    ({"id": "interes:programar", "tipo": "interes"}, "No me gusta dibujar.", False),
    ({"id": "interes:programar", "tipo": "interes"}, "Sí, los códigos son lo mío.", True),
    ({"id": "interes:construcción", "tipo": "interes"}, "Sí", True),
    ({"id": "interes:construcción", "tipo": "interes"}, "No", True),
    ({"id": "interes:construcción", "tipo": "interes"}, "sí, me interesa", True),
    ({"id": "interes:construcción", "tipo": "interes"},
     "ambas opciones (depende de la actividad)", True),
    ({"id": "interes:dibujar", "tipo": "interes"}, "Me gusta dibujar", True),
    ({"id": "interes:dibujar", "tipo": "interes"}, "no me gusta dibujar", True),
    ({"id": "interes:construcción", "tipo": "interes"}, "¿Cuánto cuesta C28?", False),
])
def test_es_respuesta_a_pregunta_exige_contenido(catalog, pregunta, respuesta, esperado):
    assert es_respuesta_a_pregunta(pregunta, respuesta, catalog) is esperado


def test_negar_otro_interes_no_descarta_el_preguntado(catalog):
    perfil = StudentProfile(id="negacion-ajena")
    perfil.add_interests(["programar"], source="declarado")
    resultado = apply_answer(perfil, {"id": "interes:programar", "tipo": "interes"},
                             "no me gusta dibujar", catalog)
    assert "programar" in perfil.intereses
    assert "programar" not in perfil.intereses_descartados
    assert resultado["cambios"]["pregunta_no_respondida"] is True


# -- 3: validación semántica del perfil -------------------------------------
def test_una_duda_se_registra_como_pendiente_no_como_confirmada(agente_mock):
    salida = agente_mock.chat(None, "Quizás programar")
    perfil = salida["estado"]["perfil"]
    assert perfil["intereses"] == []
    assert "programar" in perfil["intereses_inferidos_pendientes"]
    assert any(ajuste["campo"] == "intereses_dudosos" for ajuste in salida["ajustes"])


def test_la_preferencia_de_un_tercero_no_es_un_interes_propio(catalog, agente_mock):
    frase = "Mis padres quieren que estudie medicina"
    assert etiquetas_en_texto(frase, catalog.interest_vocabulary) == []
    assert "salud" in etiquetas_de_terceros(frase, catalog.interest_vocabulary)
    salida = agente_mock.chat(None, frase)
    perfil = salida["estado"]["perfil"]
    assert "salud" not in perfil["intereses"]
    assert any(ajuste["campo"] == "intereses_de_terceros" for ajuste in salida["ajustes"])
    # La misma etiqueta dicha en primera persona sí se registra.
    propio = agente_mock.chat(None, "Quiero estudiar medicina")
    assert "salud" in propio["estado"]["perfil"]["intereses"]


def test_una_consulta_informativa_no_declara_intereses(catalog):
    frase = "¿Qué carreras hay con matemática?"
    assert etiquetas_en_texto(frase, catalog.interest_vocabulary) == []
    assert etiquetas_negadas(frase, catalog.interest_vocabulary) == []
    assert etiquetas_dudosas(frase, catalog.interest_vocabulary) == []


def test_confirmar_despues_de_negar_limpia_el_descarte(catalog):
    perfil = StudentProfile(id="desdicha")
    apply_answer(perfil, {"id": "interes:programar", "tipo": "interes"}, "no", catalog)
    assert "programar" in perfil.intereses_descartados
    apply_answer(perfil, {"id": "interes:programar", "tipo": "interes"}, "sí", catalog)
    assert "programar" in perfil.intereses
    assert "programar" not in perfil.intereses_descartados


# -- 4: actualizar_perfil solo con evidencia --------------------------------
def test_actualizar_perfil_no_inventa_notas_preferencias_ni_preocupaciones(catalog):
    sesion = Session(id="inventado", profile=StudentProfile(id="inventado"))
    toolbox = Toolbox(catalog)
    salida = toolbox.actualizar_perfil(
        sesion, texto_estudiante="hola, quiero saber qué estudiar",
        notas={"matemática": "A"}, preferencia="quiere algo corto",
        preocupacion="le preocupa el costo")
    perfil = sesion.profile
    assert perfil.notas == {}
    assert perfil.preferencia == ""
    assert perfil.preocupacion == ""
    assert salida["advertencias"]


def test_actualizar_perfil_acepta_lo_que_el_estudiante_dijo(catalog):
    sesion = Session(id="dicho", profile=StudentProfile(id="dicho"))
    toolbox = Toolbox(catalog)
    texto = ("En matemática tengo A, prefiero algo corto y me preocupa el costo "
             "de la pensión")
    salida = toolbox.actualizar_perfil(
        sesion, texto_estudiante=texto, notas={"matemática": "A"},
        preferencia="algo corto", preocupacion="el costo")
    perfil = sesion.profile
    assert perfil.notas == {"matemática": "A"}
    assert "corto" in perfil.preferencia
    assert perfil.preocupacion == "el costo"
    assert not salida["advertencias"]


def test_actualizar_perfil_no_confirma_un_interes_negado(catalog):
    sesion = Session(id="negado", profile=StudentProfile(id="negado"))
    salida = Toolbox(catalog).actualizar_perfil(
        sesion, texto_estudiante="no me gusta programar", intereses=["programar"])
    assert sesion.profile.intereses == set()
    assert salida["cambios"]["intereses_no_confirmados"] == ["programar"]


# -- 5: verificador de montos incompletos -----------------------------------
def test_un_monto_ausente_no_llega_al_estudiante():
    stub = ProviderGuionado(tool_calls=[
        ToolCall("a1", "presentar_respuesta", {
            "mensaje": ("Esta carrera es interesante y su pensión referencial está "
                        "entre y mensuales."),
            "carreras": [{"id": "C28", "evidencia": ["intereses"]}],
        }),
    ])
    salida = _agente_guionado(stub).chat(None, "me gusta programar y armar redes")
    assert salida["modo"] == "determinista_por_verificacion"
    assert "entre y" not in salida["respuesta"]
    assert salida["verificacion"]["llamadas_extra_al_llm"] == 0
    assert any("incompleto" in detectado
               for detectado in salida["verificacion"]["detectado"])


# -- 6: datos personales en el historial y en el proveedor ------------------
def test_el_nombre_del_colegio_no_entra_al_historial_ni_al_proveedor(catalog):
    recibidos: list[list[dict]] = []

    class ProviderEspia:
        def chat(self, messages, tools=None):
            recibidos.append(list(messages))
            return LLMResponse(content="Entendido, seguimos.", proveedor="stub",
                               modelo="espia")

    agente = _agente_guionado(ProviderEspia())
    salida = agente.chat(None, "Soy del colegio Trilce y me gusta programar.")
    sesion = agente.store.obtener(salida["session_id"])
    assert sesion is not None
    assert all("Trilce" not in m["content"] for m in sesion.historial)
    assert recibidos and all("Trilce" not in m.get("content", "")
                             for mensaje in recibidos for m in mensaje)
    assert "programar" in salida["estado"]["perfil"]["intereses"]
    # Un texto genérico no se toca.
    assert redactar_instituciones("quiero una universidad pública") == \
        "quiero una universidad pública"


# -- 8: las pruebas no tocan el entorno real --------------------------------
def test_las_pruebas_no_usan_el_proveedor_real():
    """La suite fija `LLM_PROVIDER=mock`: ninguna prueba toca la red ni `.env`."""
    assert LLMConfig.from_env().provider == "mock"


def test_el_limite_de_solicitudes_protege_la_cuota(monkeypatch):
    cliente = TestClient(api_module.app)
    monkeypatch.setattr(api_module.app.state, "seguridad",
                        api_module.Seguridad(limite_peticiones=2, ventana_s=60.0))
    monkeypatch.setattr(api_module.app.state, "limitador",
                        api_module.LimitadorPeticiones())
    try:
        assert cliente.get("/careers").status_code == 200
        assert cliente.get("/careers").status_code == 200
        bloqueada = cliente.get("/careers")
        assert bloqueada.status_code == 429
        assert bloqueada.headers.get("Retry-After")
        # La página y /health siguen disponibles para el evaluador.
        assert cliente.get("/health").status_code == 200
    finally:
        monkeypatch.undo()
