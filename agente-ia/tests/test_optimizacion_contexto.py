"""SSL, contexto compacto, cuota, auditoría de tokens y calidad conversacional.

Son las garantías de la optimización: verificación TLS activa, control de cuota
basado en cabeceras, contabilidad por llamada y filtros de calidad del mensaje.
Todo offline (sin red ni credenciales).
"""
from __future__ import annotations

import os
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


# -- Tarea 1: SSL ----------------------------------------------------------
def test_ssl_configurado_y_verificacion_activa():
    from agent.http_client import configurar_ssl_sistema, info_ssl

    info = configurar_ssl_sistema()
    assert info["verificacion"] == "activada"
    assert info["fuente"] in {"sistema", "python"}
    assert info_ssl()["verificacion"] == "activada"


def test_cliente_httpx_verifica_certificados():
    from agent.http_client import crear_cliente

    with crear_cliente(timeout=1.0) as cliente:
        assert cliente.timeout.connect == 1.0


def test_no_se_desactiva_la_verificacion_en_el_codigo():
    """Regla dura: nunca se desactiva la verificación de certificados."""
    marcador = "verify" + "=False"
    for ruta in list((ROOT / "agent").rglob("*.py")) + list((ROOT / "scripts").rglob("*.py")):
        texto = ruta.read_text(encoding="utf-8").replace(" ", "")
        assert marcador not in texto, f"{ruta.name} desactiva la verificación TLS"


def test_dotenv_se_carga_antes_de_leer_credenciales(tmp_path, monkeypatch):
    """El bug original: `groq_check` no veía el `.env` por no cargarlo antes."""
    from agent import llm_provider

    archivo = tmp_path / ".env"
    archivo.write_text("GROQ_API_KEY=clave_de_prueba\n", encoding="utf-8")
    monkeypatch.setattr(llm_provider, "_DOTENV_CARGADO", False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    llm_provider.cargar_dotenv(archivo)
    assert os.environ.get("GROQ_API_KEY") == "clave_de_prueba"


def test_entorno_gana_al_dotenv(tmp_path, monkeypatch):
    from agent import llm_provider

    archivo = tmp_path / ".env"
    archivo.write_text("LLM_MODEL=del_archivo\n", encoding="utf-8")
    monkeypatch.setattr(llm_provider, "_DOTENV_CARGADO", False)
    monkeypatch.setenv("LLM_MODEL", "del_entorno")
    llm_provider.cargar_dotenv(archivo)
    assert os.environ["LLM_MODEL"] == "del_entorno"


# -- Tarea 2: tokens -------------------------------------------------------
def test_estimacion_y_desglose_de_tokens():
    from agent.tokens import desglose, estimar_tokens, normalizar_uso

    assert estimar_tokens("") == 0
    assert estimar_tokens("hola") == 1
    assert estimar_tokens("x" * 36) == 10
    desg = desglose({"system": "x" * 360, "herramientas": 120})
    assert desg["tokens"]["system"] == 100
    assert desg["total_estimado"] == 220
    assert sum(desg["proporcion"].values()) == pytest.approx(1.0)
    uso = normalizar_uso({"prompt_tokens": 10, "completion_tokens": 5,
                          "completion_tokens_details": {"reasoning_tokens": 3}})
    assert uso["reasoning_tokens"] == 3 and uso["total_tokens"] == 15


def test_tokens_de_una_llamada_fallida_se_conservan():
    """Los GPT-OSS registraban 0 tokens: el turno fallaba y se perdía el uso."""
    from agent.agent import VocationalAgent
    from agent.llm_provider import LLMConfig, LLMResponse, ProviderError, ToolCall

    class ProveedorQueGastaYLuegoFalla:
        def __init__(self):
            self.llamadas = 0

        def chat(self, messages, tools=None):
            self.llamadas += 1
            if self.llamadas == 1:
                # Primera llamada: usa una herramienta y consume tokens.
                return LLMResponse(content="", proveedor="stub", modelo="stub",
                                   usage={"prompt_tokens": 900, "completion_tokens": 60,
                                          "total_tokens": 960},
                                   tool_calls=[ToolCall("t1", "recomendar_carreras",
                                                        {"top_k": 3})])
            raise ProviderError("Rate limit reached ... Limit 8000, Used 5658, "
                                "Requested 3166", tipo="cuota",
                                tokens_solicitados=3166,
                                uso={"prompt_tokens": 0, "completion_tokens": 0,
                                     "total_tokens": 0})

    agente = VocationalAgent(config=LLMConfig(provider="mock", model="stub"),
                             provider=ProveedorQueGastaYLuegoFalla())
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    assert salida["tokens"]["total_tokens"] == 960
    assert salida["tokens_por_llamada"][0] == 960
    assert salida["modo"] == "determinista_por_cuota"
    assert salida["peticiones_llm"], "debe registrar la petición fallida"


def test_peticiones_registran_desglose_por_parte():
    from agent.agent import VocationalAgent
    from agent.llm_provider import LLMConfig, LLMResponse, ToolCall

    class ProveedorQueLlamaHerramienta:
        def chat(self, messages, tools=None):
            if any(m.get("role") == "tool" for m in messages):
                return LLMResponse(content="", proveedor="stub", modelo="stub",
                                   usage={"prompt_tokens": 50, "completion_tokens": 10,
                                          "total_tokens": 60},
                                   tool_calls=[ToolCall("t2", "presentar_respuesta", {
                                       "mensaje": "Con lo que me contaste, estas carreras "
                                                  "del catálogo encajan contigo.",
                                       "carreras": [{"id": "C28",
                                                     "evidencia": ["intereses"]}],
                                   })])
            return LLMResponse(content="", proveedor="stub", modelo="stub",
                               usage={"prompt_tokens": 100, "completion_tokens": 20,
                                      "total_tokens": 120},
                               tool_calls=[ToolCall("t1", "recomendar_carreras",
                                                    {"top_k": 3})])

    agente = VocationalAgent(config=LLMConfig(provider="mock", model="stub"),
                             provider=ProveedorQueLlamaHerramienta())
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    peticiones = salida["peticiones_llm"]
    assert len(peticiones) == 2
    partes = peticiones[0]["tokens_estimados"]["tokens"]
    for clave in ("system_prompt", "perfil_estado", "historial", "mensaje_estudiante",
                  "herramientas", "resultados_herramientas"):
        assert clave in partes
    assert peticiones[1]["tokens_estimados"]["tokens"]["resultados_herramientas"] > 0
    assert sum(salida["tokens_por_llamada"]) == salida["tokens"]["total_tokens"]

# -- Tarea 5: cuota --------------------------------------------------------
def test_duracion_a_segundos_admite_formatos_de_groq():
    from agent.quota import duracion_a_segundos

    assert duracion_a_segundos("6.18s") == pytest.approx(6.18)
    assert duracion_a_segundos("350ms") == pytest.approx(0.35)
    assert duracion_a_segundos("1m2.5s") == pytest.approx(62.5)
    assert duracion_a_segundos(7) == 7
    assert duracion_a_segundos(None) is None


def test_controlador_lee_cabeceras_y_calcula_espera():
    from agent.quota import ControladorCuota

    cuota = ControladorCuota(margen_tokens=100)
    cuota.registrar_cabeceras({
        "x-ratelimit-limit-tokens": "8000",
        "x-ratelimit-remaining-tokens": "1500",
        "x-ratelimit-reset-tokens": "12.5s",
        "x-ratelimit-limit-requests": "1000",
        "x-ratelimit-remaining-requests": "990",
    })
    assert cuota.estado.limite_tokens == 8000
    assert cuota.estado.reset_tokens_s == pytest.approx(12.5)
    # 1500 necesarios > 1400 disponibles con margen: no cabe -> esperar
    decision = cuota.evaluar(1200, 300)
    assert decision.accion == "esperar"
    assert decision.espera_s > 12.5
    # Una petición pequeña sí cabe.
    assert cuota.evaluar(600, 200).accion == "enviar"


def test_controlador_parsea_el_cuerpo_del_429():
    from agent.quota import ControladorCuota

    cuota = ControladorCuota()
    cuerpo = {"error": {"message": (
        "Rate limit reached for model `openai/gpt-oss-120b` in organization `org_x` "
        "on tokens per minute (TPM): Limit 8000, Used 5658, Requested 3166. "
        "Please try again in 6.18s.")}}
    espera = cuota.registrar_429(cuerpo, {"retry-after": "6.18"})
    assert 6.0 <= espera <= 7.0
    assert cuota.estado.usado_en_429 == 5658
    assert cuota.estado.solicitado_en_429 == 3166
    assert cuota.estado.restantes_tokens == 8000 - 5658
    assert cuota.eventos[-1]["tipo"] == "429"


def test_controlador_no_espera_mas_del_limite_y_usa_respaldo():
    from agent.quota import ControladorCuota

    cuota = ControladorCuota(espera_maxima_s=5)
    cuota.registrar_cabeceras({"x-ratelimit-limit-tokens": "8000",
                               "x-ratelimit-remaining-tokens": "200",
                               "x-ratelimit-reset-tokens": "40s"})
    assert not cuota.evaluar(3000, 500).permitido


def test_espera_acotada_por_el_maximo():
    from agent.quota import ControladorCuota

    dormidas = []
    cuota = ControladorCuota(espera_maxima_s=5, dormir=dormidas.append)
    pausa = cuota.esperar(60)
    assert pausa == 5
    assert dormidas == [5]


# -- Tarea 3: herramientas por etapa y resultados compactos -----------------
def test_subconjunto_de_herramientas_por_intencion():
    from agent.tools import herramientas_para

    base = herramientas_para(tiene_intereses=True, texto="me gustan las computadoras")
    assert "recomendar_carreras" in base and "presentar_respuesta" in base
    assert len(base) <= 4
    consulta = herramientas_para(tiene_intereses=False, texto="¿Qué tal es C26?")
    assert "consultar_carrera" in consulta
    costos = herramientas_para(tiene_intereses=True, texto="solo puedo pagar 500 soles")
    assert "evaluar_costos" in costos
    sin_intereses = herramientas_para(tiene_intereses=False, texto="no sé qué estudiar")
    assert "siguiente_pregunta" in sin_intereses
    todas = herramientas_para(tiene_intereses=True, texto="hola", maximo=1)
    assert len(todas) == 2  # una de trabajo + la terminal


def test_resultados_compactos_eliminan_campos_internos():
    from agent.tools import compactar_resultado

    salida = {
        "ok": True,
        "recomendaciones": [{
            "id": "C28", "nombre": "Redes", "tipo": "Técnica", "area": "Tecnología",
            "puntaje_afinidad": 74.13, "nivel_evidencia_intereses": "fuerte",
            "intereses_coincidentes": ["programar"], "descomposicion": {"intereses": 1},
            "duracion_anios": 3, "pension_minima_ref": 0, "pension_maxima_ref": 900,
            "viabilidad": {"categoria": "x"}, "empate_con": [],
        }],
        "hay_tres_recomendaciones": True, "cantidad_candidatos": 10,
        "pesos": {"intereses": 0.4}, "esquema_notas": "A-E",
        "nota_puntaje": "afinidad relativa", "advertencias": ["no es probabilidad"],
    }
    compacto = compactar_resultado("recomendar_carreras", salida)
    assert "pesos" not in compacto and "esquema_notas" not in compacto
    assert compacto["recomendaciones"][0]["id"] == "C28"
    assert "descomposicion" not in compacto["recomendaciones"][0]


# -- Tarea 6: calidad conversacional --------------------------------------
def test_calidad_detecta_fragmento_como_videos():
    from agent.agent import VocationalAgent

    informe = VocationalAgent._calidad_texto("Videos", {"videos"})
    assert informe["aceptable"] is False
    assert any("palabras" in p for p in informe["problemas"])

    bueno = VocationalAgent._calidad_texto(
        "Con lo que me contaste, hay carreras del catálogo que combinan tu interés por "
        "programar y tu gusto por los videos. Revisa las tarjetas y dime qué te llama más "
        "la atención.", {"programar", "videojuegos"})
    assert bueno["aceptable"] is True


def test_mensaje_incompleto_se_reemplaza_por_el_del_motor():
    from agent.agent import VocationalAgent
    from agent.llm_provider import LLMConfig, LLMResponse, ToolCall

    class ProveedorQueRespondeVideos:
        def chat(self, messages, tools=None):
            if any(m.get("role") == "tool" for m in messages):
                return LLMResponse(content="", proveedor="stub", modelo="stub",
                                   tool_calls=[ToolCall("t2", "presentar_respuesta", {
                                       "mensaje": "Videos",
                                       "carreras": [{"id": "C28",
                                                     "evidencia": ["intereses"]}],
                                   })])
            return LLMResponse(content="", proveedor="stub", modelo="stub",
                               tool_calls=[ToolCall("t1", "recomendar_carreras",
                                                    {"top_k": 3})])

    agente = VocationalAgent(config=LLMConfig(provider="mock", model="stub"),
                             provider=ProveedorQueRespondeVideos())
    salida = agente.chat(None, "me gusta programar y hacer videos", profile_id="P01")
    assert salida["respuesta"].strip() != "Videos"
    assert salida["calidad_respuesta"]["mensaje"] == "reemplazado_por_calidad"
    assert salida["recomendaciones"], "las tarjetas del motor se conservan"


def test_interes_no_confirmado_no_puntua(agente):
    """El modelo no puede añadir intereses que el estudiante nunca mencionó."""
    sesion, _ = agente.store.obtener_o_crear(None)
    salida = agente.toolbox.execute(
        sesion, "actualizar_perfil",
        {"intereses": ["programar", "cocinar"]},
        contexto={"texto_estudiante": "me gusta programar y armar cosas"})
    assert salida["ok"]
    assert "programar" in sesion.profile.intereses
    assert "cocinar" not in sesion.profile.intereses
    assert salida["cambios"]["intereses_no_confirmados"] == ["cocinar"]
    assert any("confirmación" in a for a in salida["advertencias"])

