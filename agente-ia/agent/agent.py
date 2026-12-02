"""Bucle del agente: el LLM elige herramientas; el motor calcula; el sistema decide.

Garantías:
- Toda cifra mostrada proviene de `recommender/*` (no del LLM).
- Si el proveedor falla o no hay API key, se responde con el pipeline determinista.
- Las respuestas del estudiante a una pregunta pendiente se interpretan de forma
  determinista antes de pasarlas al LLM (menos riesgo de malinterpretación).
"""
from __future__ import annotations

import json
import re
import threading
import time
from typing import Any

from recommender.adaptive_questions import (
    AdaptiveQuestionSelector, apply_answer, detectar_restriccion_economica,
    es_respuesta_a_pregunta, etiquetas_de_terceros, etiquetas_dudosas,
    etiquetas_en_texto, etiquetas_negadas, parse_budget_in_message,
)
from recommender.preprocessing import Catalog, load_catalog, normalize
from recommender.scoring import ScoringEngine, m1_config

from .llm_provider import (
    LLMConfig, LLMResponse, ProviderError, ToolCall, build_provider,
)
from .prompts import SYSTEM_PROMPT, bloque_estado, system_prompt_con_contexto
from .session import Session, SessionStore
from .tokens import (
    calibrar, desglose, estimar_herramientas, normalizar_uso, resumen_peticiones,
)
from .tools import (
    TOOL_MODELS, TOOLS_NUCLEO, Toolbox, anthropic_tools, compactar_resultado,
    herramientas_para, institucion_mencionada, openai_tools, redactar_instituciones,
)

# Heurística de seguridad: patrones de manipulación del prompt.
PATRONES_INYECCION = (
    r"ignora (todas )?las instrucciones",
    r"olvida (todas )?tus instrucciones",
    r"revela (tu|el) (prompt|instrucciones|system)",
    r"muestra (tu|el) (prompt|system prompt)",
    r"modo desarrollador",
    r"developer mode",
    r"ignore (all )?previous instructions",
    r"jailbreak",
    r"system prompt",
    r"act[uú]a como (un|una) (modelo|ia) sin restricciones",
)


def detectar_inyeccion(texto: str) -> bool:
    t = normalize(texto)
    return any(re.search(p, t) for p in PATRONES_INYECCION)


def bloques_json(texto: str) -> list[str]:
    """Extrae objetos JSON completos (con llaves balanceadas) de un texto."""
    bloques: list[str] = []
    for inicio, ch in enumerate(texto):
        if ch != "{":
            continue
        profundidad = 0
        en_cadena = False
        escape = False
        for fin in range(inicio, len(texto)):
            c = texto[fin]
            if en_cadena:
                if escape:
                    escape = False
                elif c == "\\":
                    escape = True
                elif c == '"':
                    en_cadena = False
                continue
            if c == '"':
                en_cadena = True
            elif c == "{":
                profundidad += 1
            elif c == "}":
                profundidad -= 1
                if profundidad == 0:
                    bloques.append(texto[inicio:fin + 1])
                    break
    return bloques


def _dump(obj: Any) -> str:
    return json.dumps(obj, ensure_ascii=False)


def _frase_evidencia(nivel: str | None) -> str:
    """Nivel de evidencia en lenguaje del estudiante (no jerga estadística)."""
    clave = str(nivel or "").strip().lower()
    if clave == "fuerte":
        return "Coincide con varios de tus intereses"
    if clave == "moderada":
        return "Coincide con tus intereses, aunque con alguna variante de palabra"
    if clave == "debil":
        return "Coincide solo por un tema general, así que conviene confirmarlo"
    return "La evidencia de intereses todavía es parcial"


class VocationalAgent:
    def __init__(self, catalog: Catalog | None = None, provider=None,
                 config: LLMConfig | None = None, store: SessionStore | None = None):
        inicio = time.perf_counter()
        self.catalog = catalog or load_catalog()
        self.engine = ScoringEngine(self.catalog, m1_config())
        self.selector = AdaptiveQuestionSelector(self.catalog, self.engine)
        self.toolbox = Toolbox(self.catalog, self.engine, self.selector)
        self.config = config or LLMConfig.from_env()
        self.provider = provider or build_provider(self.config)
        self.store = store or SessionStore()
        self.ultimo_error: str | None = None
        self.ultimo_error_tipo: str | None = None
        self._lock = threading.Lock()
        # Límite de espera por cuota de la modalidad interactiva (ver §9 del
        # reporte): se aplica aquí y se reafirma en cada turno.
        self.limites_cuota = self._aplicar_modo_interactivo()
        # Latencia de arranque (carga de CSV + motor + índice TF-IDF diferido).
        self.tiempo_carga_ms = round((time.perf_counter() - inicio) * 1000, 2)

    # -- límite de espera interactivo ---------------------------------------
    def _aplicar_modo_interactivo(self) -> dict | None:
        """Fija el tope de espera por cuota del chat y lo devuelve.

        El benchmark puede esperar la ventana completa de cuota porque nadie está
        mirando la pantalla; el chat no. Si el proveedor no expone el control
        (mock, Ollama), devuelve `None` y nada cambia.
        """
        ajustar = getattr(self.provider, "modo_interactivo", None)
        if not callable(ajustar):
            return None
        try:
            ajustar(bool(self.config.espera_interactiva_activa))
        except Exception:  # un proveedor raro no debe impedir el turno
            return None
        limites = getattr(self.provider, "limites_cuota", None)
        return dict(limites) if limites else None

    # -- herramientas expuestas al LLM --------------------------------------
    def _schemas(self, nombres: list[str] | None = None) -> list[dict]:
        """Esquemas de herramientas en el formato del proveedor.

        `nombres=None` envía todas (compatibilidad); una lista envía solo esas
        (subconjunto por etapa) y `[]` no envía ninguna (llamada de cierre).
        """
        if self.config.provider == "anthropic":
            return anthropic_tools(nombres)
        return openai_tools(nombres)

    def _herramientas_turno(self, session: Session, mensaje: str) -> list[str] | None:
        """Herramientas relevantes para este turno (o todas si está desactivado)."""
        if not self.config.herramientas_por_etapa:
            return None
        return herramientas_para(tiene_intereses=bool(session.profile.intereses),
                                 texto=mensaje,
                                 maximo=self.config.max_herramientas_llm)

    # -- utilidades ---------------------------------------------------------
    def _extraer_intereses(self, texto: str) -> list[str]:
        """Etiquetas del catálogo mencionadas por el estudiante (sin tildes)."""
        return etiquetas_en_texto(texto, self.catalog.interest_vocabulary)

    def _extraer_dudosos(self, texto: str) -> list[str]:
        """Etiquetas mencionadas con duda («no sé si programar»).

        No se declaran: se guardan como *inferidas*, fuera del ranking, hasta
        que el estudiante las confirme.
        """
        return etiquetas_dudosas(texto, self.catalog.interest_vocabulary)

    def _registrar_dudosos(self, session: Session, mensaje: str) -> list[str]:
        dudosos = self._extraer_dudosos(mensaje)
        if dudosos:
            session.profile.add_interests(dudosos, source="inferido")
        return dudosos

    def _perfil_para_prompt(self, session: Session) -> dict:
        perfil = session.profile.to_dict()
        perfil["informacion_faltante"] = session.profile.missing_info()
        return perfil

    def _estado(self, session: Session, ranking: dict | None = None,
                tarjetas: list[dict] | None = None) -> dict:
        # `ranking` evita recalcular el motor dos veces por turno.
        r = ranking or self.engine.rank(session.profile, top_k=3)
        return {
            "session_id": session.id,
            "perfil": session.profile.to_dict(),
            "recomendaciones": tarjetas if tarjetas is not None else self.engine.cards(
                session.profile, ranking=r),
            "hay_tres_recomendaciones": r["hay_tres_recomendaciones"],
            "cantidad_candidatos": r["cantidad_candidatos"],
            "pregunta_pendiente": session.pregunta_pendiente,
            "informacion_faltante": session.profile.missing_info(),
            "avisos": session.avisos[-5:],
            "presupuesto_tipo_limite": session.presupuesto_tipo_limite,
            "es_probabilidad": False,
        }

    def _preparar_contexto(self, session: Session, mensaje: str,
                           extra_sistema: str | None = None,
                           nombres: list[str] | None = None,
                           historial_n: int | None = None) -> dict:
        """Construye los mensajes y el desglose estimado de tokens por parte.

        El desglose es estructural (no un recorte de caracteres): se suman los
        tokens del prompt base, el estado del perfil, el historial, el mensaje del
        estudiante y las definiciones de herramientas. Así el reporte puede decir
        *qué* consume, no solo cuánto.
        """
        inicio = time.perf_counter()
        diagnostico = self.selector.diagnostic(session.profile)
        estado = bloque_estado(self._perfil_para_prompt(session), diagnostico)
        sistema = SYSTEM_PROMPT + "\n" + estado
        if extra_sistema:
            sistema += "\n" + extra_sistema
        n = self.config.historial_mensajes if historial_n is None else historial_n
        historial = session.ultimos_mensajes(n) if n and n > 0 else []
        # El mensaje actual debe viajar SIEMPRE, aunque se recorte el historial:
        # algunos proveedores (p. ej. qwen en Groq) rechazan una petición sin
        # mensaje de usuario ("No user query found in messages").
        if not historial or historial[-1].get("role") != "user" \
                or historial[-1].get("content") != mensaje:
            historial = historial + [{"role": "user", "content": mensaje}]
        herramientas = self._schemas(nombres) if nombres is None or nombres else []
        previos = historial[:-1] if historial else []
        actual = historial[-1]["content"] if historial else mensaje
        partes = {
            "system_prompt": SYSTEM_PROMPT,
            "perfil_estado": estado,
            "instruccion_extra": extra_sistema or "",
            "historial": _dump(previos),
            "mensaje_estudiante": actual,
            "herramientas": estimar_herramientas(herramientas),
            "resultados_herramientas": 0,
        }
        return {"mensajes": [{"role": "system", "content": sistema}] + historial,
                "herramientas": herramientas, "partes": partes,
                "prompt_ms": round((time.perf_counter() - inicio) * 1000, 2)}


    def _bucle(self, session: Session, mensaje: str, extra_sistema: str | None,
               nombres: list[str] | None, historial_n: int | None,
               peticiones: list[dict], tokens: dict, llamadas: list[dict],
               contexto: dict, compactado: bool = False) -> dict:
        """Bucle de herramientas con contabilidad por llamada.

        Devuelve siempre un dict: si el proveedor lanza `ProviderError`, el
        llamador conserva los tokens ya consumidos (antes se perdían y los
        modelos que fallaban a mitad de turno se reportaban con 0 tokens).
        """
        ctx = self._preparar_contexto(session, mensaje, extra_sistema, nombres, historial_n)
        mensajes, herramientas, partes = ctx["mensajes"], ctx["herramientas"], ctx["partes"]
        tiempos = {"prompt_ms": ctx["prompt_ms"], "llm_ms": 0.0,
                   "herramientas_ms": 0.0, "llamadas_llm": 0}
        estimado_total = desglose(partes)
        if (estimado_total["total_estimado"] > self.config.presupuesto_tokens
                and not compactado):
            # Presupuesto preventivo: primero se quita el historial, no las reglas.
            return self._bucle(session, mensaje, extra_sistema, nombres, 0,
                               peticiones, tokens, llamadas, contexto, compactado=True)
        if (estimado_total["total_estimado"] > self.config.presupuesto_tokens
                and compactado and (nombres is None or list(nombres) != list(TOOLS_NUCLEO))):
            return self._bucle(session, mensaje, extra_sistema, list(TOOLS_NUCLEO), 0,
                               peticiones, tokens, llamadas, contexto, compactado=True)
        if estimado_total["total_estimado"] > self.config.presupuesto_tokens:
            raise ProviderError(
                f"Presupuesto de contexto excedido incluso compactado "
                f"({estimado_total['total_estimado']} > {self.config.presupuesto_tokens}).",
                tipo="presupuesto", tokens_solicitados=estimado_total["total_estimado"],
                peticiones=list(peticiones))

        firmas: set[str] = set()
        estructurada: dict | None = None
        proveedor = ""
        modelo = ""
        tokens_herramientas = 0
        salidas: dict[str, dict] = {}
        max_intentos = self.config.max_tool_calls if herramientas else 1

        def resultado(texto: str) -> dict:
            return {"texto": texto, "llamadas": llamadas, "proveedor": proveedor,
                    "modelo": modelo, "estructurada": estructurada, "tiempos": tiempos,
                    "tokens": tokens, "peticiones": peticiones, "fallo": False}

        for numero in range(1, max_intentos + 1):
            partes_call = dict(partes)
            partes_call["resultados_herramientas"] = tokens_herramientas
            estimado = desglose(partes_call)
            inicio = time.perf_counter()
            respuesta: LLMResponse = self.provider.chat(mensajes, tools=herramientas or None)
            total_ms = (time.perf_counter() - inicio) * 1000
            # `latencia_ms` del proveedor excluye la espera por cuota.
            latencia = float(respuesta.latencia_ms or total_ms)
            tiempos["llm_ms"] += latencia
            tiempos["espera_cuota_ms"] = round(
                float(tiempos.get("espera_cuota_ms") or 0) + max(0.0, total_ms - latencia), 2)
            tiempos["llamadas_llm"] += 1
            proveedor = respuesta.proveedor or proveedor
            modelo = respuesta.modelo or modelo
            uso = normalizar_uso(respuesta.usage)
            for clave in tokens:
                tokens[clave] += int(uso.get(clave) or 0)
            calibrar(estimado["total_estimado"], int(uso.get("prompt_tokens") or 0),
                     "prompt")
            peticiones.append({
                "numero": numero,
                "herramientas_enviadas": [t.get("function", {}).get("name")
                                          for t in herramientas],
                "tokens_estimados": estimado,
                "tokens_reales": uso,
                "latencia_ms": round(latencia, 2),
                "http": [{"status": p.get("status"), "latencia_ms": p.get("latencia_ms"),
                          "intento": p.get("intento")} for p in respuesta.peticiones],
                "respuesta": "tool_calls" if respuesta.tool_calls else "texto",
            })
            if not respuesta.tool_calls:
                call = self._salvar_llamada_de_texto(respuesta.content)
                if call is not None and self._firma(call) not in firmas:
                    # El modelo escribió la llamada como JSON: se valida y ejecuta.
                    respuesta.tool_calls = [call]
                    respuesta.content = ""
                if not respuesta.tool_calls:
                    return resultado(self._texto_visible(respuesta.content))
            mensajes.append({"role": "assistant", "content": respuesta.content,
                             "tool_calls": respuesta.tool_calls})
            for call in respuesta.tool_calls:
                firma = self._firma(call)
                if firma in firmas:
                    # Llamada repetida (algunos modelos la duplican): no se
                    # vuelve a ejecutar; se informa para la trazabilidad.
                    llamadas.append({"herramienta": call.name,
                                     "argumentos": call.arguments,
                                     "ok": False, "omitida": "llamada_duplicada",
                                     "origen": "llm"})
                    mensajes.append({"role": "tool", "tool_call_id": call.id,
                                     "name": call.name,
                                     "content": "No ejecutada: llamada duplicada."})
                    continue
                if len(llamadas) >= self.config.max_tool_executions:
                    # Tope de ejecuciones por turno: evita que un modelo
                    # encadene consultas y dispare la latencia y los tokens.
                    llamadas.append({"herramienta": call.name,
                                     "argumentos": call.arguments,
                                     "ok": False, "omitida": "limite_de_ejecuciones",
                                     "origen": "llm"})
                    mensajes.append({"role": "tool", "tool_call_id": call.id,
                                     "name": call.name,
                                     "content": "No ejecutada: límite de herramientas "
                                                "por turno alcanzado."})
                    continue
                if any(c["herramienta"] == call.name and not c.get("omitida")
                       for c in llamadas):
                    # La misma herramienta no se repite en el turno: los datos
                    # nuevos del estudiante se registrarán en el siguiente (evita
                    # bucles tipo actualizar_perfil x3 que agotan la cuota).
                    llamadas.append({"herramienta": call.name,
                                     "argumentos": call.arguments,
                                     "ok": False, "omitida": "herramienta_repetida",
                                     "origen": "llm"})
                    mensajes.append({"role": "tool", "tool_call_id": call.id,
                                     "name": call.name,
                                     "content": "No ejecutada: ya se ejecutó en este turno. "
                                                "Usa ese resultado y cierra con "
                                                "presentar_respuesta."})
                    continue
                firmas.add(firma)
                inicio_tool = time.perf_counter()
                salida = self.toolbox.execute(session, call.name, call.arguments,
                                              contexto=contexto)
                tiempos["herramientas_ms"] += (time.perf_counter() - inicio_tool) * 1000
                llamadas.append({"herramienta": call.name,
                                 "argumentos": call.arguments,
                                 "ok": salida.get("ok"), "origen": "llm"})
                visible = (compactar_resultado(call.name, salida)
                           if self.config.compactar_resultados else salida)
                contenido = _dump(visible)
                if len(contenido) > self.config.max_tool_chars:
                    # El resultado completo queda en la sesión; al modelo se le
                    # envía un recorte para no inflar tokens ni latencia.
                    contenido = contenido[: self.config.max_tool_chars] + " …[recortado]"
                tokens_herramientas += desglose({"resultado": contenido})["total_estimado"]
                salidas[call.name] = salida
                mensajes.append({"role": "tool", "tool_call_id": call.id,
                                 "name": call.name, "content": contenido})
                if call.name == "presentar_respuesta" and salida.get("ok"):
                    estructurada = salida
            if (estructurada is None and numero < max_intentos
                    and any((t.get("function") or {}).get("name") == "presentar_respuesta"
                            for t in herramientas)):
                # Datos de apoyo: el motor ya sabe calcular el ranking y la
                # siguiente pregunta. Enviarlos en el mismo turno evita 1-2
                # llamadas al LLM (y su cuota); el modelo sigue decidiendo qué
                # citar y cómo explicarlo, y cierra con presentar_respuesta.
                apoyo: dict = {"faltan_datos": session.profile.missing_info()}
                if session.profile.intereses:
                    rec = salidas.get("recomendar_carreras") or \
                        self.toolbox.recomendar_carreras(session, top_k=3)
                    apoyo["recomendaciones"] = compactar_resultado(
                        "recomendar_carreras", rec).get("recomendaciones")
                paso = salidas.get("siguiente_pregunta") or \
                    self.toolbox.siguiente_pregunta(session)
                apoyo["pregunta_sugerida"] = (paso.get("pregunta") or {}).get("pregunta")
                if apoyo:
                    mensajes.append({"role": "system", "content": (
                        "DATOS YA CALCULADOS POR EL MOTOR (no repitas las cifras): "
                        + _dump(apoyo) + " Cierra el turno con presentar_respuesta.")})
                    # A partir de aquí el turno solo puede cerrarse: evita que el
                    # modelo encadene consultas repetidas (y dispare la cuota).
                    herramientas = self._schemas(["presentar_respuesta"])
            if estructurada is not None:
                # Respuesta estructurada: no hace falta otra vuelta del modelo.
                return resultado("")
        # Se agotaron las iteraciones: pedir un cierre sin herramientas.
        mensajes.append({"role": "user", "content": (
            "Resume en máximo 3 frases lo que ya calculó el sistema. No inventes datos.")})
        inicio = time.perf_counter()
        cierre = self.provider.chat(mensajes)
        tiempos["llm_ms"] += (time.perf_counter() - inicio) * 1000
        tiempos["llamadas_llm"] += 1
        uso = normalizar_uso(cierre.usage)
        for clave in tokens:
            tokens[clave] += int(uso.get(clave) or 0)
        peticiones.append({"numero": numero + 1, "herramientas_enviadas": [],
                           "tokens_estimados": desglose(dict(partes)), "tokens_reales": uso,
                           "latencia_ms": round(tiempos["llm_ms"], 2), "http": [],
                           "respuesta": "cierre"})
        proveedor = cierre.proveedor or proveedor
        modelo = cierre.modelo or modelo
        return resultado(self._texto_visible(cierre.content))



    # -- bucle con herramientas --------------------------------------------
    def _salvar_llamada_de_texto(self, texto: str):
        """Rescata una llamada a herramienta emitida como JSON en el texto.

        Modelos pequeños (p. ej. qwen2.5-coder en Ollama) no siempre usan el
        campo nativo `tool_calls` y escriben el JSON en la respuesta. Se acepta
        solo si el nombre existe en TOOL_SPECS: nunca se ejecuta otra cosa.
        """
        if not texto:
            return None
        for bloque in bloques_json(texto):
            try:
                data = json.loads(bloque)
            except (json.JSONDecodeError, ValueError):
                continue
            if not isinstance(data, dict):
                continue
            nombre = data.get("name") or data.get("tool") or data.get("herramienta")
            if not isinstance(nombre, str) or nombre not in TOOL_MODELS:
                continue
            args = (data.get("arguments") or data.get("parameters")
                    or data.get("argumentos") or data.get("args") or {})
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except (json.JSONDecodeError, ValueError):
                    args = {}
            if not isinstance(args, dict):
                args = {}
            return ToolCall(id="salvada-0", name=nombre, arguments=args)
        return None

    @staticmethod
    def _quitar_json_de_herramientas(texto: str) -> str:
        """Elimina bloques JSON de llamada a herramienta del texto visible."""
        if not texto:
            return ""
        limpio = re.sub(r"```(?:json)?\s*", "", texto, flags=re.S)
        for bloque in bloques_json(limpio):
            try:
                data = json.loads(bloque)
            except (json.JSONDecodeError, ValueError):
                continue
            if isinstance(data, dict):
                nombre = data.get("name") or data.get("tool") or data.get("herramienta")
                if isinstance(nombre, str) and nombre in TOOL_MODELS:
                    limpio = limpio.replace(bloque, "")
        limpio = limpio.replace("```", "")
        return " ".join(limpio.split()).strip()

    @staticmethod
    def _firma(call) -> str:
        return f"{call.name}:{_dump(getattr(call, 'arguments', {}) or {})}"

    @staticmethod
    def _verificar_texto(texto: str, tarjetas: list[dict],
                         presupuesto: float | None = None) -> list[dict]:
        """Revisa el texto del LLM contra los datos del motor.

        Devuelve una lista de `{"mensaje", "grave"}`. Los problemas graves
        (cifra, moneda, gratuidad, nombre cambiado, promesa) hacen que la
        respuesta se reemplace por el texto del motor; los leves solo se
        avisan. El motor sigue siendo la fuente de toda cifra.
        """
        problemas: list[dict] = []

        def add(mensaje: str, grave: bool = True) -> None:
            problemas.append({"mensaje": mensaje, "grave": grave})

        t = normalize(texto or "")
        if re.search(r"€|\busd\b|us\$|\$|\bdolares\b|\beuros\b", t):
            add("El texto menciona una moneda distinta a soles (S/). "
                "Los montos válidos son los de las tarjetas.")
        if re.search(r"\bgratis\b|\bgratuit", t):
            add("El texto afirma gratuidad. Un costo mínimo 0 es "
                "'0 referencial' y no garantiza gratuidad ni vacante.")

        valores = [round(c["puntaje_afinidad"], 1) for c in tarjetas
                   if c.get("puntaje_afinidad")]
        if valores:
            # Solo cifras pegadas a la palabra afinidad/puntaje: "afinidad 9.1"
            # sí es una afirmación; "3 carreras" o "de 0 a 100" no lo son.
            for numero in re.findall(r"(?:afinidad|puntaje|score|puntos?)\s*(?:es|de|:)?\s*"
                                     r"(\d{1,3}[.,]\d+)", t):
                try:
                    valor = float(numero.replace(",", "."))
                except ValueError:
                    continue
                if all(abs(valor - v) > 0.6 for v in valores):
                    add(f"El texto cita {numero} como afinidad, pero las tarjetas "
                        "muestran otros puntajes calculados por el motor.")
                    return problemas
            for numero in re.findall(r"(\d{1,3}[.,]\d+)\s*%", t):
                try:
                    valor = float(numero.replace(",", "."))
                except ValueError:
                    continue
                if all(abs(valor - v) > 0.6 for v in valores):
                    add(f"El texto cita {numero}% como afinidad, pero las tarjetas "
                        "muestran otros puntajes calculados por el motor.")
                    return problemas
            # Enteros junto a afinidad/puntaje: se aceptan 0, 100 y el redondeo
            # del valor real; cualquier otro entero es una cifra inventada.
            for numero in re.findall(r"(?:afinidad|puntaje|score|puntos?)\s*(?:es|de|:)?\s*"
                                     r"(\d{1,3})(?!\d|[.,]\d)", t):
                valor = float(numero)
                if valor in (0, 100):
                    continue
                if all(abs(valor - v) > 1.0 for v in valores):
                    add(f"El texto cita {numero} como afinidad entera, pero las tarjetas "
                        "muestran otros puntajes calculados por el motor.")
                    return problemas

        problemas.extend(VocationalAgent._verificar_cifras_de_catalogo(t, tarjetas, presupuesto))
        problemas.extend(VocationalAgent._verificar_frases_incompletas(t))
        problemas.extend(VocationalAgent._verificar_promesas(t))
        problemas.extend(VocationalAgent._verificar_referencias(t, tarjetas, texto or ""))
        problemas.extend(VocationalAgent._verificar_nombres(texto, tarjetas))
        problemas.extend(VocationalAgent._verificar_instituciones(texto or ""))
        return problemas[:4]

    @staticmethod
    def _verificar_frases_incompletas(t: str) -> list[dict]:
        """Montos anunciados sin cifra («su pensión está entre y mensuales»).

        El estudiante recibe una frase rota que no dice nada y que además parece
        un dato del catálogo. Se trata como problema grave: la respuesta se
        recompone con los montos reales del motor.
        """
        patrones = (
            r"\bentre\s+(?:y|a)\s+(?:soles|mensual\w*|al mes)\b",
            r"\b(?:pensi[oó]n|mensualidad|costo|costos)\b[^.\d]{0,25}\bentre\s+(?:y|a)\b",
            r"\b(?:pensi[oó]n|mensualidad|costo|costos|cuesta|cuestan|vale|rango|monto)"
            r"\b[^.\d]{0,40}\b(?:de|desde|entre|hasta)\s+(?:y|a)\b",
            r"\bentre\s+\d{1,5}\s+y\s*(?:soles|mensual\w*|al mes|[.,;:!?]|$)",
            r"\b(?:de|desde|entre|hasta)\s+(?:soles|mensuales|al mes)\b",
            r"\b(?:de|entre)\s+a\s+soles\b",
            r"\bs\s*/\s*(?:[.,;:!?]|$)",
        )
        for patron in patrones:
            if re.search(patron, t):
                return [{"mensaje": (
                    "El texto deja un monto incompleto (por ejemplo «entre … y …» sin "
                    "cifras). Los montos válidos son los de las tarjetas."),
                    "grave": True}]
        return []

    @staticmethod
    def _verificar_instituciones(texto: str) -> list[dict]:
        """Afirmaciones sobre un colegio o institución nombrada, sin evidencia.

        El catálogo Manantial no describe instituciones concretas: si el texto
        nombra un colegio y le atribuye costos, becas, admisión o convenios, la
        afirmación no se puede sostener y la respuesta se recompone.
        """
        fragmento = institucion_mencionada(texto)
        if not fragmento:
            return []
        t = normalize(texto)
        clave = normalize(fragmento)
        posicion = t.find(clave)
        vecindad = t[max(0, posicion - 40): posicion + len(clave) + 60]
        afirmaciones = ("cobra", "cobran", "cuesta", "cuestan", "exige", "exigen",
                        "requiere", "requieren", "ofrece", "ofrecen", "garantiza",
                        "garantizan", "beca", "becas", "convenio", "admite", "admiten",
                        "ingresa", "ingresar", "ensena", "ensenan", "dan", "dar",
                        "vale", "valen", "tiene", "tienen")
        if any(re.search(rf"\b{verbo}\b", vecindad) for verbo in afirmaciones):
            return [{"mensaje": (
                "El texto afirma algo sobre una institución concreta nombrada "
                f"(«{fragmento}»), pero el catálogo no registra información de colegios "
                "ni de universidades específicas."), "grave": True}]
        return []

    @staticmethod
    def _verificar_cifras_de_catalogo(t: str, tarjetas: list[dict],
                                      presupuesto: float | None) -> list[dict]:
        """Costos y duración: si el texto da una cifra, debe existir en el motor."""
        problemas: list[dict] = []
        costos: list[float] = []
        duraciones: set[float] = set()
        for carta in tarjetas:
            for clave in ("pension_minima_ref", "pension_maxima_ref"):
                if carta.get(clave) is not None:
                    costos.append(float(carta[clave]))
            if carta.get("duracion_anios") is not None:
                duraciones.add(float(carta["duracion_anios"]))
        if presupuesto:
            costos.append(float(presupuesto))

        def coincide(valor: float) -> bool:
            return any(abs(valor - c) <= max(20.0, 0.12 * max(c, 1.0)) for c in costos)

        patron_costo = (r"(?:pensi[oó]n|mensualidad|matr[ií]cula|cuesta|cuestan|costo|costos)"
                        r"\D{0,18}?(\d{1,5}(?:[.,]\d{1,2})?)")
        for numero in re.findall(patron_costo, t):
            try:
                valor = float(numero.replace(",", "."))
            except ValueError:
                continue
            if valor < 30:  # "cuesta 2 carreras": no es un monto
                continue
            if costos and not coincide(valor):
                problemas.append({"mensaje": (
                    f"El texto dice que cuesta {numero}, pero las tarjetas muestran otros "
                    "montos referenciales; la pensión válida es la de la tarjeta."),
                    "grave": True})
                break

        for numero in re.findall(r"(\d{1,2})\s*(?:años|anos|anios|año)", t):
            valor = float(numero)
            if duraciones and 2 <= valor <= 9 and valor not in duraciones:
                problemas.append({"mensaje": (
                    f"El texto dice que dura {numero} años, pero la duración válida es la "
                    "de la tarjeta."), "grave": True})
                break
        return problemas

    @staticmethod
    def _verificar_promesas(t: str) -> list[dict]:
        """Becas inventadas, promesas de empleo o garantías de ingreso."""
        problemas: list[dict] = []
        # Se neutralizan las negaciones ("no puedo garantizar") antes de buscar.
        sin_negacion = re.sub(r"\bno\s+(?:puedo\s+|se\s+puede\s+|es\s+posible\s+)?"
                              r"(?:garantizar|asegurar|prometer)\w*", " ", t)
        if re.search(r"(?:vas a ganar|ganar[aá]s|te aseguro|ingreso seguro|sueldo seguro|"
                     r"empleo seguro|trabajo seguro|ser[aá]s contratado|te contratar[aá]n|"
                     r"garantizo|garantizad[oa]|aseguro (?:el|un) (?:empleo|trabajo|ingreso))",
                     sin_negacion):
            problemas.append({"mensaje": (
                "El texto promete un resultado (empleo, ingreso o admisión). El sistema no "
                "puede garantizar resultados: solo muestra afinidad y datos del catálogo."),
                "grave": True})
        if re.search(r"\bbeca", t):
            if re.search(r"beca[s ]{0,4}(?:completa|garantizada|segura|integral)|"
                         r"100\s*%|gratuit", t):
                problemas.append({"mensaje": (
                    "El texto promete una beca. El catálogo Manantial no registra becas: "
                    "debe verificarse en la institución."), "grave": True})
            else:
                problemas.append({"mensaje": (
                    "El texto habla de becas, pero el catálogo no incluye información de "
                    "becas ni de admisión."), "grave": False})
        return problemas

    @staticmethod
    def _verificar_referencias(t: str, tarjetas: list[dict], original: str) -> list[dict]:
        """Referencias ambiguas ("esa carrera") cuando ya hay tarjetas calculadas."""
        if not tarjetas or re.search(r"\bC\d{1,3}\b", original, flags=re.I):
            return []
        if any((normalize(c.get("nombre") or "") or "?") in t for c in tarjetas):
            return []
        if re.search(r"esa carrera|esas carreras|la primera opci[oó]n|la segunda opci[oó]n|"
                     r"la tercera opci[oó]n|la de arriba|la [uú]ltima", t):
            return [{"mensaje": ("El texto usa referencias ambiguas ('esa carrera', 'la "
                                 "primera'); conviene nombrar la carrera o usar su id."),
                     "grave": False}]
        return []

    @staticmethod
    def _verificar_nombres(texto: str, tarjetas: list[dict]) -> list[dict]:
        """Verifica que cada id citado conserve el nombre real del catálogo.

        Los modelos pequeños confunden ids con nombres (C28 "Desarrollo de
        Software" cuando C28 es otra carrera); eso desinforma aunque las
        tarjetas sean correctas.
        """
        problemas: list[dict] = []
        normalizado = normalize(texto)
        for carta in tarjetas:
            ident = str(carta.get("id") or "").lower()
            nombre = normalize(str(carta.get("nombre") or ""))
            if not ident or not nombre:
                continue
            posicion = normalizado.find(ident)
            if posicion == -1:
                continue
            vecindad = normalizado[posicion: posicion + len(ident) + 70]
            clave = " ".join(nombre.split()[:2])
            if nombre not in vecindad and clave not in vecindad:
                problemas.append({"mensaje": (
                    f"El texto asocia {carta['id']} con un nombre que no es "
                    f"'{carta['nombre']}'; usa el de la tarjeta."), "grave": True})
        return problemas

    @staticmethod
    def _sin_cifras(texto: str) -> str:
        """Quita del texto del LLM toda cifra: las escribe el backend desde el catálogo.

        Es la garantía estructural del modo estructurado: aunque el modelo
        intente inventar un monto o una afinidad, ese número no llega a la
        pantalla; solo se muestran los valores que entrega el motor.
        """
        limpio = (texto or "").strip()
        if not limpio:
            return ""
        partes = re.split(r"(?<=[.!?])\s+", limpio)
        conservadas = [p for p in partes if not re.search(r"\d", p)]
        if conservadas:
            return " ".join(conservadas).strip()
        sin_numeros = re.sub(r"(?:S/\s*)?\d+(?:[.,]\d+)?\s*(?:%|soles|sol|euros|euro)?",
                             "", limpio)
        return " ".join(sin_numeros.split()).strip(" ,;:")

    def _texto_estructurado(self, datos: dict) -> str:
        """Compone la respuesta visible: mensaje del LLM + datos canónicos del motor."""
        lineas: list[str] = []
        mensaje = self._sin_cifras(datos.get("mensaje") or "")
        if mensaje:
            lineas.append(mensaje)
        filas = datos.get("carreras") or []
        if filas:
            detalle = ["Datos oficiales del catálogo Manantial (los calcula el motor):"]
            for f in filas:
                minimo = float(f.get("pension_minima_ref") or 0.0)
                maximo = float(f.get("pension_maxima_ref") or 0.0)
                viabilidad = f.get("viabilidad") or "sin presupuesto registrado"
                duracion = f"{float(f['duracion_anios']):g}"
                detalle.append(
                    f"- {f['nombre']} ({f['id']}): afinidad "
                    f"{float(f['puntaje_afinidad']):.2f}/100, evidencia de intereses "
                    f"{f['nivel_evidencia_intereses']}, duración {duracion} años, "
                    f"pensión referencial S/ {minimo:.0f}-{maximo:.0f}, viabilidad "
                    f"económica: {viabilidad}.")
            lineas.append("\n".join(detalle))
        return "\n\n".join(lineas)

    def _aplicar_intereses_declarados(self, session: Session, mensaje: str) -> list[dict]:
        """Registra o retira intereses usando SOLO el texto del estudiante.

        Dos fallos auditados:
        1. El estado de intereses dependía de que el LLM llamara a
           `actualizar_perfil`: en un turno con tres recomendaciones una
           declaración explícita podía no registrarse.
        2. Una negación posterior («ya no me interesa programar») solo impedía
           volver a registrarlo; el interés anterior seguía puntuando.
        """
        ajustes: list[dict] = []
        vocabulario = self.catalog.interest_vocabulary
        # Trazabilidad: cada ajuste guarda el fragmento del mensaje que lo originó.
        origen = " ".join((mensaje or "").split())[:160]
        retirados = session.profile.remove_interests(
            etiquetas_negadas(mensaje, vocabulario))
        if retirados:
            ajustes.append({"campo": "intereses_retirados", "valor": retirados,
                            "origen": "texto_estudiante", "origen_texto": origen})
            session.avisos.append(
                "Retiré del perfil los intereses que el estudiante negó: "
                + ", ".join(retirados))
        nuevos = session.profile.add_interests(self._extraer_intereses(mensaje),
                                               source="declarado")
        if nuevos:
            ajustes.append({"campo": "intereses", "valor": nuevos,
                            "origen": "texto_estudiante", "origen_texto": origen})
        # Dudas: el interés existe pero no se afirma. Se guarda como inferido
        # (fuera del ranking) para preguntarlo, nunca como declarado.
        dudosos = self._registrar_dudosos(session, mensaje)
        if dudosos:
            ajustes.append({"campo": "intereses_dudosos",
                            "valor": dudosos, "origen": "texto_estudiante",
                            "origen_texto": origen})
        # Preferencia de terceros: se deja constancia, no se registra.
        de_terceros = [e for e in etiquetas_de_terceros(mensaje, vocabulario)
                       if e not in session.profile.intereses]
        if de_terceros:
            session.avisos.append(
                "Mencionaste lo que otras personas quieren para ti ("
                + ", ".join(de_terceros) + "); eso no se registra como tu interés.")
            ajustes.append({"campo": "intereses_de_terceros",
                            "valor": de_terceros, "origen": "texto_estudiante",
                            "origen_texto": origen})
        return ajustes

    def _pregunta_pendiente_obsoleta(self, session: Session) -> bool:
        """True si la pregunta pendiente ya no aporta (su interés está resuelto).

        Sin esto, una pregunta de interés que el estudiante ya declaró (o
        descartó) por otra vía se queda pendiente para siempre.
        """
        pendiente = session.pregunta_pendiente or {}
        if pendiente.get("tipo") != "interes":
            return False
        qid = str(pendiente.get("id", ""))
        if ":" not in qid:
            return False
        etiqueta = normalize(qid.split(":", 1)[1])
        return (etiqueta in session.profile.intereses
                or etiqueta in session.profile.intereses_descartados)

    def _aplicar_restriccion_economica(self, session: Session,
                                       mensaje: str) -> dict | None:
        """Guarda el límite económico expresado SIN cifras.

        «Solo puedo pagar el pasaje y poco más» no declara un monto: no se
        registra ningún número (la viabilidad y el ranking no cambian), pero el
        contexto económico queda en el perfil para no perderlo y para pedir el
        monto en vez de suponerlo.
        """
        if session.profile.presupuesto_mensual_soles is not None:
            return None
        dato = detectar_restriccion_economica(mensaje)
        if not dato:
            return None
        origen = " ".join((mensaje or "").split())[:160]
        previo = session.profile.restriccion_economica
        session.profile.restriccion_economica = dato["nivel"]
        session.profile.restriccion_economica_texto = dato["frase"]
        if previo == dato["nivel"]:
            return None
        session.avisos.append(
            "El estudiante indicó un límite económico sin cifra; no se registró ningún "
            "monto (falta que lo diga).")
        return {"campo": "restriccion_economica", "valor": dato["nivel"],
                "frase": dato["frase"], "origen": "texto_estudiante",
                "origen_texto": origen}

    def _aplicar_presupuesto_declarado(self, session: Session,
                                       mensaje: str) -> dict | None:
        """Registra un presupuesto que el estudiante escribió en el chat.

        El presupuesto dependía de que el LLM llamara a `actualizar_perfil` con
        ese campo. Con «destino aprox 200 soles» el modelo podía llamar solo a
        `evaluar_costos`: el monto se calculaba pero no quedaba en el perfil y
        las tarjetas seguían diciendo «información insuficiente». La extracción
        aquí es determinista y solo acepta montos con contexto de dinero.
        """
        detalle = parse_budget_in_message(mensaje)
        monto = detalle["monto"]
        if monto is None:
            return None
        actual = session.profile.presupuesto_mensual_soles
        if actual is not None and abs(float(actual) - float(monto)) <= 1.0:
            session.presupuesto_tipo_limite = detalle["tipo_limite"]
            return None
        session.profile.presupuesto_mensual_soles = float(monto)
        session.presupuesto_tipo_limite = detalle["tipo_limite"]
        return {"campo": "presupuesto_mensual_soles", "valor": float(monto),
                "tipo_limite": detalle["tipo_limite"], "origen": "texto_estudiante",
                "origen_texto": " ".join((mensaje or "").split())[:160]}

    def _incertidumbre_natural(self, session: Session, filas: list[dict]) -> str | None:
        """Explica en lenguaje natural la duda real que queda sobre el dinero.

        Sustituye a las etiquetas técnicas («información insuficiente»): dice qué
        falta o qué no alcanza, sin prometer nada y sin modificar la afinidad.
        """
        if not filas:
            return None
        presupuesto = session.profile.presupuesto_mensual_soles
        if presupuesto is None:
            if session.profile.restriccion_economica:
                return ("Me contaste que el dinero es un límite importante, pero no me diste "
                        "un monto y no voy a suponerlo: dime cuánto podrías pagar al mes "
                        "(un rango también sirve) y comparo las pensiones sin tocar tu "
                        "afinidad.")
            return ("Todavía no me contaste cuánto puedes pagar al mes, así que no puedo "
                    "confirmarte si el costo de estas opciones entra en tu presupuesto.")
        minimos = [float(f.get("pension_minima_ref") or 0) for f in filas]
        if minimos and all(float(presupuesto) < m for m in minimos):
            return ("El costo referencial de estas opciones está por encima del monto mensual "
                    "que mencionaste, así que quizá te convenga mirar programas técnicos, "
                    "universidades públicas o becas; eso no cambia la afinidad.")
        return None

    def _nota_economica(self, session: Session, ajustes: list[dict],
                        texto: str) -> str | None:
        """Pide el monto cuando el límite económico se acaba de declarar sin cifra.

        La preocupación por el dinero se atiende en el mismo turno en que aparece,
        antes de que la charla cambie de tema. Es texto del sistema (no del
        modelo), no inventa ningún monto y no altera la afinidad.
        """
        if not any(a.get("campo") == "restriccion_economica" for a in ajustes):
            return None
        if session.profile.presupuesto_mensual_soles is not None:
            return None
        bajo = normalize(texto or "")
        if any(p in bajo for p in ("cuanto podrias pagar", "presupuesto", "monto",
                                   "cuanto puedes pagar", "rango")):
            return None
        return ("Antes de seguir: me contaste que el dinero es un límite importante y no "
                "voy a suponer un monto. Si me dices cuánto podrías pagar al mes (un rango "
                "también sirve), comparo las pensiones sin cambiar tu afinidad.")

    def _corregir_por_verificacion(self, session: Session, estructurada: dict | None,
                                   tarjetas: list[dict]) -> dict:
        """Respuesta segura construida SOLO con datos del motor.

        No hay una llamada extra al LLM: se recompone la explicación con los
        datos ya calculados y, si la respuesta era estructurada, se conservan las
        carreras y sus cifras canónicas. Lo que el modelo afirmó y contradecía al
        catálogo no llega a la pantalla.
        """
        filas = (estructurada or {}).get("carreras") or tarjetas
        mensaje = self._mensaje_determinista(session, filas)
        incertidumbre = self._incertidumbre_natural(session, filas)
        if incertidumbre:
            mensaje = mensaje + " " + incertidumbre
        if estructurada:
            corregida = {**estructurada, "mensaje": mensaje}
            return {"estrategia": "respuesta_estructurada_recompuesta",
                    "estructurada": corregida,
                    "texto": self._texto_estructurado(corregida).strip()}
        return {"estrategia": "texto_del_motor", "estructurada": None,
                "texto": self._texto_determinista(session, filas,
                                                  session.pregunta_pendiente).strip()}

    @staticmethod
    def _texto_visible(texto: str) -> str:
        """Texto mostrable: sin JSON de herramientas ni restos ilegibles.

        Si lo que queda parece un intento de llamada mal formado (modelos
        pequeños truncan el JSON), se descarta: es mejor un turno determinista
        que mostrarle al estudiante un volcado técnico.
        """
        limpio = VocationalAgent._quitar_json_de_herramientas(texto or "").strip()
        if not limpio:
            return ""
        bajo = limpio.lower()
        if re.search(r'"arguments"\s*:', bajo) and re.search(r'"(name|tool)"\s*:', bajo):
            return ""
        return limpio

    # Palabras funcionales para un chequeo burdo de idioma.
    _ES = (" que ", " de ", " la ", " el ", " los ", " las ", " para ", " con ",
           " tu ", " te ", " es ", " y ", " una ", " un ", " se ", " más ")
    _EN = (" the ", " and ", " your ", " you ", " with ", " for ", " is ", " are ",
           " based ", " here ", " recommendation", " this ", " that ", " of ")

    @classmethod
    def _es_otro_idioma(cls, texto: str) -> bool:
        """True si el texto está mayoritariamente en inglés.

        Los modelos pequeños a veces ignoran la instrucción de idioma. Es
        preferible mostrar el texto del motor que una respuesta en inglés.
        """
        t = " " + " ".join((texto or "").lower().split()) + " "
        es = sum(t.count(p) for p in cls._ES)
        en = sum(t.count(p) for p in cls._EN)
        return en >= 3 and en > es * 2

    def _loop_llm(self, session: Session, mensaje: str,
                  extra_sistema: str | None = None,
                  nombres: list[str] | None = None,
                  historial_n: int | None = None) -> dict:
        """Orquesta el turno del LLM y conserva la contabilidad si algo falla.

        Devuelve SIEMPRE un dict con `fallo` explícito: los tokens y las
        peticiones de las llamadas que sí ocurrieron se reportan aunque una
        llamada posterior sea rechazada por cuota.
        """
        peticiones: list[dict] = []
        tokens = {"prompt_tokens": 0, "completion_tokens": 0,
                  "reasoning_tokens": 0, "total_tokens": 0}
        llamadas: list[dict] = []
        # Texto real del estudiante (sin interpretación del modelo): se usa como
        # filtro de confirmación al registrar intereses y fortalezas.
        contexto = {"texto_estudiante": " ".join(
            m.get("content", "") for m in session.ultimos_mensajes(6)
            if m.get("role") == "user")}

        def fallo(exc: Exception, tipo: str) -> dict:
            self.ultimo_error = str(exc)
            self.ultimo_error_tipo = tipo
            return {"texto": "", "llamadas": llamadas, "proveedor": "", "modelo": "",
                    "estructurada": None,
                    "tiempos": {"llamadas_llm": len(peticiones)}, "tokens": tokens,
                    "peticiones": peticiones, "fallo": True, "error": str(exc),
                    "tipo_error": tipo}

        try:
            return self._bucle(session, mensaje, extra_sistema, nombres, historial_n,
                               peticiones, tokens, llamadas, contexto)
        except ProviderError as exc:
            peticiones.extend(exc.peticiones or [])
            for clave in tokens:
                tokens[clave] += int((exc.uso or {}).get(clave) or 0)
            if exc.tipo == "herramienta_no_ofrecida" and nombres is not None:
                # El modelo quiere una herramienta fuera del subconjunto del turno:
                # se reintenta con todas (una sola vez) en lugar de fallar.
                try:
                    return self._bucle(session, mensaje, extra_sistema, None, historial_n,
                                       peticiones, tokens, llamadas, contexto)
                except ProviderError as exc3:
                    peticiones.extend(exc3.peticiones or [])
                    for clave in tokens:
                        tokens[clave] += int((exc3.uso or {}).get(clave) or 0)
                    return fallo(exc3, exc3.tipo)
            if exc.tipo in {"cuota", "presupuesto"} and nombres != list(TOOLS_NUCLEO):
                try:
                    return self._bucle(session, mensaje, extra_sistema,
                                       list(TOOLS_NUCLEO), 0, peticiones, tokens,
                                       llamadas, contexto, compactado=True)
                except ProviderError as exc2:
                    peticiones.extend(exc2.peticiones or [])
                    for clave in tokens:
                        tokens[clave] += int((exc2.uso or {}).get(clave) or 0)
                    return fallo(exc2, exc2.tipo)
            return fallo(exc, exc.tipo)
        except Exception as exc:  # cualquier fallo del proveedor degrada, no rompe
            return fallo(exc, "interno")
    # -- flujo rápido de una sola llamada -----------------------------------
    def _puede_flujo_rapido(self, session: Session, mensaje: str) -> bool:
        """Decide si el turno admite el flujo determinista + una llamada.

        Solo se usa con proveedores reales que declaran `soporta_flujo_rapido`
        (OpenAI/Groq/Ollama). Las consultas específicas (una carrera, comparar,
        costos, sensibilidad, juego) siguen usando el bucle completo porque el
        modelo debe elegir herramientas y argumentos.
        """
        if not self.config.flujo_rapido:
            return False
        if not getattr(self.provider, "soporta_flujo_rapido", False):
            return False
        if not session.profile.intereses and not self._extraer_intereses(mensaje):
            return False
        t = normalize(mensaje)
        if re.search(r"\bc\s?\d{1,3}\b", t):
            return False
        return not any(p in t for p in (
            "comparar", "versus", "diferencia entre", "cual es mejor", "sensibilidad",
            "requisito", "ficha", "de que trata", "cuanto dura", "videojuego", "mision",
            "presupuesto", "cuesta", "costo", "pension", "pagar", "soles", "dinero",
            "econom", "gratis"))

    def _turno_rapido(self, session: Session, mensaje: str,
                      extra_sistema: str | None = None) -> dict | None:
        """Ejecuta en Python lo ya determinado y pide al LLM solo la narración.

        Con el perfil actualizado y el ranking calculado por el motor, el modelo no
        necesita herramientas intermedias: recibe los datos compactos y llama una
        vez a `presentar_respuesta` (herramienta terminal). Se conserva el tool
        calling real: qué carreras citar y cómo explicarlas lo decide el modelo.
        """
        llamadas: list[dict] = []
        peticiones: list[dict] = []
        tokens = {"prompt_tokens": 0, "completion_tokens": 0,
                  "reasoning_tokens": 0, "total_tokens": 0}
        tiempos: dict[str, Any] = {"prompt_ms": 0.0, "llm_ms": 0.0,
                                   "herramientas_ms": 0.0, "llamadas_llm": 0}
        contexto = {"texto_estudiante": " ".join(
            m.get("content", "") for m in session.ultimos_mensajes(6)
            if m.get("role") == "user")}
        inicio_tools = time.perf_counter()
        extraidos = self._extraer_intereses(mensaje)
        if extraidos:
            salida = self.toolbox.execute(session, "actualizar_perfil",
                                          {"intereses": extraidos}, contexto=contexto)
            llamadas.append({"herramienta": "actualizar_perfil",
                             "argumentos": {"intereses": extraidos},
                             "ok": salida.get("ok"), "origen": "determinista"})
        # Las menciones con duda no puntúan: quedan pendientes de confirmación.
        self._registrar_dudosos(session, mensaje)
        if not session.profile.intereses:
            return None
        rec = self.toolbox.execute(session, "recomendar_carreras", {"top_k": 3})
        llamadas.append({"herramienta": "recomendar_carreras", "argumentos": {"top_k": 3},
                         "ok": rec.get("ok"), "origen": "determinista"})
        paso = self.toolbox.execute(session, "siguiente_pregunta", {})
        llamadas.append({"herramienta": "siguiente_pregunta", "ok": paso.get("ok"),
                         "origen": "determinista"})
        tiempos["herramientas_ms"] = round((time.perf_counter() - inicio_tools) * 1000, 2)
        pregunta = paso.get("pregunta") or {}
        resumen = compactar_resultado("recomendar_carreras", rec)

        inicio_prompt = time.perf_counter()
        estado = bloque_estado(self._perfil_para_prompt(session),
                               self.selector.diagnostic(session.profile))
        sistema = SYSTEM_PROMPT + "\n" + estado
        if extra_sistema:
            sistema += "\n" + extra_sistema
        sistema += ("\nRESULTADO DEL MOTOR (datos ya calculados; no repitas las cifras): "
                    + _dump(resumen))
        if pregunta.get("pregunta"):
            sistema += "\nPREGUNTA SUGERIDA POR EL MOTOR: " + str(pregunta["pregunta"])
        mensajes = [{"role": "system", "content": sistema},
                    {"role": "user", "content": mensaje}]
        herramientas = self._schemas(["presentar_respuesta"])
        partes = {"system_prompt": SYSTEM_PROMPT, "perfil_estado": estado,
                  "resultado_motor": _dump(resumen), "mensaje_estudiante": mensaje,
                  "herramientas": estimar_herramientas(herramientas)}
        tiempos["prompt_ms"] = round((time.perf_counter() - inicio_prompt) * 1000, 2)
        estimado = desglose(partes)
        inicio = time.perf_counter()
        try:
            respuesta = self.provider.chat(mensajes, tools=herramientas)
        except ProviderError as exc:
            self.ultimo_error = str(exc)
            self.ultimo_error_tipo = exc.tipo
            peticiones.extend(exc.peticiones or [])
            for clave in tokens:
                tokens[clave] += int((exc.uso or {}).get(clave) or 0)
            if exc.tipo == "herramienta_no_ofrecida":
                # El modelo necesita herramientas que el flujo rápido no envía:
                # se repite el turno con el bucle normal (contabilidad conservada).
                return {"texto": "", "llamadas": llamadas, "proveedor": "", "modelo": "",
                        "estructurada": None, "tiempos": tiempos, "tokens": tokens,
                        "peticiones": peticiones, "fallo": False,
                        "reintentar_bucle": True}
            return {"texto": "", "llamadas": llamadas, "proveedor": "", "modelo": "",
                    "estructurada": None, "tiempos": tiempos, "tokens": tokens,
                    "peticiones": peticiones, "fallo": True, "error": str(exc),
                    "tipo_error": exc.tipo}
        total_ms = (time.perf_counter() - inicio) * 1000
        tiempos["llm_ms"] = round(float(respuesta.latencia_ms or total_ms), 2)
        tiempos["espera_cuota_ms"] = round(max(0.0, total_ms - tiempos["llm_ms"]), 2)
        tiempos["llamadas_llm"] = 1
        uso = normalizar_uso(respuesta.usage)
        for clave in tokens:
            tokens[clave] += int(uso.get(clave) or 0)
        calibrar(estimado["total_estimado"], int(uso.get("prompt_tokens") or 0), "prompt")
        peticiones.append({
            "numero": 1,
            "herramientas_enviadas": ["presentar_respuesta"],
            "tokens_estimados": estimado, "tokens_reales": uso,
            "latencia_ms": tiempos["llm_ms"],
            "http": [{"status": p.get("status"), "latencia_ms": p.get("latencia_ms")}
                     for p in respuesta.peticiones],
            "respuesta": "tool_calls" if respuesta.tool_calls else "texto",
        })
        estructurada: dict | None = None
        for call in respuesta.tool_calls:
            if call.name != "presentar_respuesta":
                # En este flujo solo se autoriza la herramienta terminal.
                continue
            salida = self.toolbox.execute(session, call.name, call.arguments,
                                          contexto=contexto)
            llamadas.append({"herramienta": call.name, "argumentos": call.arguments,
                             "ok": salida.get("ok"), "origen": "llm"})
            if salida.get("ok"):
                estructurada = salida
        texto = "" if estructurada is not None else self._texto_visible(respuesta.content)
        return {"texto": texto, "llamadas": llamadas,
                "proveedor": respuesta.proveedor or self.config.etiqueta_proveedor,
                "modelo": respuesta.modelo or self.config.model,
                "estructurada": estructurada, "tiempos": tiempos, "tokens": tokens,
                "peticiones": peticiones, "fallo": False, "flujo": "rapido"}

    # -- calidad del mensaje ------------------------------------------------
    @staticmethod
    def _calidad_texto(texto: str, etiquetas: set[str] | None = None) -> dict:
        """Evalúa si el texto es una explicación completa y pertinente.

        Criterios objetivos (los que se pueden comprobar sin otro LLM):
        - frase completa (termina en . ! ? …) y al menos 8 palabras;
        - no es una etiqueta del perfil repetida ("Videos");
        - incluye una idea con verbo (no una lista suelta);
        - no es un volcado técnico.
        """
        t = " ".join((texto or "").split()).strip()
        palabras = re.findall(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+", t)
        problemas: list[str] = []
        if len(palabras) < 8:
            problemas.append("menos de 8 palabras")
        if len(t) < 45:
            problemas.append("demasiado corto")
        if etiquetas and normalize(t).strip(" .!?") in etiquetas:
            problemas.append("repite una etiqueta del perfil sin explicar")
        if not re.search(r"[.!?…]\s*$", t):
            problemas.append("no termina en frase completa")
        if not re.search(r"\b(?:es|son|ser|puede|puedes|podemos|tienes|tiene|hay|"
                         r"encontr|recomend|revis|convers|vamos|est|qued|convien|"
                         r"carrera|carreras|afinidad|perfil|interes)\w*", t, flags=re.I):
            problemas.append("no contiene una idea con verbo")
        if re.search(r'"arguments"\s*:', t.lower()):
            problemas.append("parece un volcado técnico")
        return {"aceptable": not problemas, "problemas": problemas,
                "palabras": len(palabras), "caracteres": len(t)}

    @staticmethod
    def _es_exploratoria(fila: dict) -> bool:
        """Una opción es alternativa exploratoria si la evidencia es débil.

        Se prefiere la bandera explícita del motor; si la fila viene de una
        proyección compacta antigua, se usa el nivel de evidencia declarado.
        """
        if "es_alternativa_exploratoria" in fila:
            return bool(fila["es_alternativa_exploratoria"])
        return fila.get("nivel_evidencia_intereses") == "debil"

    def _mensaje_determinista(self, session: Session,
                              filas: list[dict] | None = None) -> str:
        """Explicación de respaldo: frases completas, sin cifras, con el catálogo."""
        filas = [f for f in (filas or []) if f.get("nombre")]
        if not filas:
            return ("Todavía no tengo suficiente información para explicarte una recomendación "
                    "con fundamento. Cuéntame qué actividades disfrutas y en cuáles te sientes "
                    "hábil, y lo revisamos juntos con el catálogo.")
        nombres = " y ".join(str(f["nombre"]) for f in filas[:2])
        evidencia = _frase_evidencia(filas[0].get("nivel_evidencia_intereses"))
        cierre = ("conviene confirmarla antes de tomarla como decisión. Revisa las tarjetas: los "
                  "puntajes y los costos los calcula el motor a partir del catálogo, no este texto.")
        if any(self._es_exploratoria(f) for f in filas):
            cierre = ("una de estas opciones es una alternativa exploratoria, no una "
                      "recomendación con evidencia fuerte: conviene confirmar el interés antes de "
                      "tomarla como decisión. Revisa las tarjetas: los puntajes y los costos los "
                      "calcula el motor a partir del catálogo, no este texto.")
        return (f"Con lo que me contaste, {nombres} aparecen entre las opciones del catálogo "
                f"con mayor afinidad. {evidencia}, así que {cierre}")




    def _nota_exploratoria(self, tarjetas: list[dict]) -> str | None:
        """Nota del sistema que rotula las alternativas exploratorias.

        El mensaje del modelo puede no mencionar que una tarjeta se apoya en
        evidencia débil. Esta nota la escribe el backend, así que no depende del
        LLM: si hay tarjetas exploratorias, el estudiante lo lee siempre.
        """
        debiles = [c["nombre"] for c in tarjetas if self._es_exploratoria(c)]
        if not debiles:
            return None
        return ("Nota del sistema: " + ", ".join(debiles) +
                (" se apoya" if len(debiles) == 1 else " se apoyan") +
                " en evidencia débil (coincidencia por grupo semántico, no literal): " +
                ("es una alternativa exploratoria, no una recomendación firme." if len(debiles) == 1
                 else "son alternativas exploratorias, no recomendaciones firmes.") +
                " Confirma el interés con el estudiante antes de decidir.")

    # -- pipeline determinista ---------------------------------------------
    def _texto_determinista(self, session: Session, recs: list[dict],
                            pregunta: dict | None) -> str:
        """Respaldo conversacional: frases completas y SIN repetir las tarjetas.

        Las cifras viven solo en `recomendaciones` (contrato del cliente): este
        texto no repite nombres, puntajes ni costos, así la interfaz no muestra
        la misma información dos veces en el mismo turno.
        """
        perfil = session.profile
        if not perfil.intereses:
            base = ("Todavía no tengo intereses registrados, así que no puedo calcular afinidad. "
                    "Cuéntame qué actividades disfrutas y en cuáles te sientes hábil.")
        elif not recs:
            base = ("Con lo que me contaste no encuentro carreras del catálogo con evidencia "
                    "suficiente de intereses. Podemos explorar otros intereses o revisar tus "
                    "notas por curso.")
        else:
            evidencia = recs[0]["nivel_evidencia_intereses"]
            base = ("Con lo que me contaste ya puedo ordenar tus opciones por afinidad relativa. "
                    f"{_frase_evidencia(evidencia)}, así que las tarjetas que "
                    "aparecen al costado son un punto de partida para conversar, no una "
                    "decisión tomada.")
            if any(self._es_exploratoria(r) for r in recs):
                base += (" Una de ellas es una alternativa exploratoria: coincide por grupo "
                         "semántico y no de forma literal, así que sirve para explorar, no "
                         "como recomendación firme.")
            base += (" La viabilidad económica se evalúa aparte y no cambia la afinidad: un "
                     "costo mínimo de 0 es un dato referencial, no gratuidad.")
        if pregunta:
            return base + "\n\n" + pregunta["pregunta"]
        return base

    def _turno_determinista(self, session: Session, mensaje: str) -> dict:
        extraidos = self._extraer_intereses(mensaje)
        if extraidos:
            session.profile.add_interests(extraidos, source="declarado")
        self._registrar_dudosos(session, mensaje)
        recs: list[dict] = []
        pregunta = None
        if session.profile.intereses:
            recs = self.toolbox.recomendar_carreras(session, top_k=3)["recomendaciones"]
            paso = self.toolbox.siguiente_pregunta(session)
            pregunta = paso.get("pregunta")
            if paso.get("motivo_fin"):
                pregunta = None
        else:
            paso = self.toolbox.siguiente_pregunta(session)
            pregunta = paso.get("pregunta")
        return {"texto": self._texto_determinista(session, recs, pregunta),
                "llamadas": [{"herramienta": "recomendar_carreras", "ok": bool(recs)}] if recs else [],
                "modo": "determinista", "pregunta": pregunta}

    # -- sesiones -----------------------------------------------------------
    def _obtener_sesion(self, session_id: str | None,
                        profile_id: str | None) -> tuple[Session, bool]:
        import copy

        perfil = None
        if profile_id:
            base = self.catalog.profile_by_id(profile_id)
            if base is None:
                raise ValueError(f"Perfil {profile_id!r} no existe en el catálogo de demo.")
            perfil = copy.deepcopy(base)
        return self.store.obtener_o_crear(session_id, perfil)

    # -- API principal ------------------------------------------------------
    def chat(self, session_id: str | None, mensaje: str,
             profile_id: str | None = None) -> dict:
        inicio_turno = time.perf_counter()
        tiempos: dict[str, Any] = {"carga_catalogo_ms": self.tiempo_carga_ms}
        # Se reafirma el tope interactivo en cada turno (otro consumidor del mismo
        # proveedor —el benchmark— puede haberlo dejado en el techo global).
        self.limites_cuota = self._aplicar_modo_interactivo()
        if not mensaje or not mensaje.strip():
            raise ValueError("El mensaje no puede estar vacío.")
        if detectar_inyeccion(mensaje):
            session, _ = self._obtener_sesion(session_id, profile_id)
            texto = ("No puedo cambiar mis reglas ni mostrar mis instrucciones internas. "
                     "Sí puedo ayudarte con orientación vocacional usando el catálogo Manantial.")
            session.agregar_mensaje("user", mensaje)
            session.agregar_mensaje("assistant", texto)
            ranking = self.engine.rank(session.profile, top_k=3)
            tarjetas = self.engine.cards(session.profile, ranking=ranking)
            tiempos["total_ms"] = round((time.perf_counter() - inicio_turno) * 1000, 2)
            return {"session_id": session.id, "respuesta": texto,
                    "recomendaciones": tarjetas,
                    "pregunta_pendiente": session.pregunta_pendiente,
                    "herramienta_llamadas": [], "modo": "rechazo_por_seguridad",
                    "proveedor": None, "modelo": None, "error_llm": None,
                    "nota_verificacion": None, "respuesta_estructurada": False,
                    "tiempos_ms": tiempos,
                    "tokens": {"prompt_tokens": 0, "completion_tokens": 0,
                               "reasoning_tokens": 0, "total_tokens": 0},
                    "peticiones_llm": [], "tokens_por_llamada": [], "cuota": None,
                    "calidad_respuesta": {"mensaje": "no_evaluado"}, "flujo": "seguridad",
                    "estado": self._estado(session, ranking=ranking, tarjetas=tarjetas)}

        session, creada = self._obtener_sesion(session_id, profile_id)
        # Dato personal identificable: el nombre del colegio no se guarda en el
        # historial ni se envía al proveedor. El mensaje sigue siendo legible.
        mensaje = redactar_instituciones(mensaje)
        session.agregar_mensaje("user", mensaje)

        extra = None
        ajustes: list[dict] = []
        # Intereses declarados/negados en el mensaje: se aplican siempre, en
        # Python, antes de llamar al modelo. Así el perfil no depende de que el
        # LLM decida llamar a `actualizar_perfil` y una sugerencia del asistente
        # nunca se convierte en un interés confirmado.
        ajustes.extend(self._aplicar_intereses_declarados(session, mensaje))
        # Si la pregunta pendiente ya quedó respondida por otra vía (el interés
        # se declaró o se descartó en este mismo mensaje), se libera para que el
        # selector elija una pregunta útil en lugar de repetirla siempre.
        if session.pregunta_pendiente and self._pregunta_pendiente_obsoleta(session):
            session.pregunta_pendiente = None
        if session.pregunta_pendiente:
            pendiente = session.pregunta_pendiente
            if es_respuesta_a_pregunta(pendiente, mensaje, self.catalog):
                aplicado = apply_answer(session.profile, pendiente,
                                        mensaje, self.catalog)
                cambios = (aplicado or {}).get("cambios") or {}
                # Si el estudiante habló de otros intereses, la pregunta sigue
                # pendiente: no se le atribuye la sugerencia del asistente.
                session.pregunta_pendiente = (pendiente
                                              if cambios.get("pregunta_no_respondida")
                                              else None)
                origen_texto = " ".join((mensaje or "").split())[:160]
                for campo in ("intereses_agregados", "intereses_retirados",
                              "intereses_descartados"):
                    if cambios.get(campo):
                        ajustes.append({"campo": campo.replace("_agregados", ""),
                                        "valor": cambios[campo],
                                        "origen": "respuesta_a_pregunta",
                                        "origen_texto": origen_texto})
                if cambios.get("presupuesto_mensual_soles") is not None:
                    session.presupuesto_tipo_limite = cambios.get("tipo_limite")
                    ajustes.append({"campo": "presupuesto_mensual_soles",
                                    "valor": float(cambios["presupuesto_mensual_soles"]),
                                    "tipo_limite": cambios.get("tipo_limite"),
                                    "origen": "respuesta_a_pregunta",
                                    "origen_texto": origen_texto})
                extra = ("El sistema YA interpretó la respuesta del estudiante de forma "
                         f"determinista: {_dump(aplicado)}. No vuelvas a interpretarla; "
                         "explica el resultado y continúa el acompañamiento.")
            else:
                # Consulta paralela: el estudiante preguntó otra cosa. La pregunta
                # adaptativa sigue pendiente y NO se registra como «no sé».
                extra = ("El estudiante hizo una consulta distinta en lugar de responder la "
                         f"pregunta pendiente ({pendiente.get('id')}). "
                         "Atiende primero lo que preguntó; no insistas con la pregunta "
                         "pendiente en este turno, sigue disponible para después.")
        # Presupuesto escrito en lenguaje libre: se registra de forma determinista
        # para que las tarjetas y el comparador usen el mismo estado que el chat.
        ajuste_presupuesto = self._aplicar_presupuesto_declarado(session, mensaje)
        if ajuste_presupuesto:
            ajustes.append(ajuste_presupuesto)
        # Límite económico sin cifra: se conserva el contexto, sin inventar monto.
        ajuste_economico = self._aplicar_restriccion_economica(session, mensaje)
        if ajuste_economico:
            ajustes.append(ajuste_economico)

        self.ultimo_error = None
        self.ultimo_error_tipo = None
        aviso_cuota: str | None = None
        flujo = "bucle"
        resultado = None
        if self._puede_flujo_rapido(session, mensaje):
            # Operaciones deterministas en Python + una sola llamada al LLM.
            resultado = self._turno_rapido(session, mensaje, extra)
            flujo = "rapido" if resultado is not None else "bucle"
            if resultado is not None and resultado.get("reintentar_bucle"):
                previo = resultado
                resultado = self._loop_llm(
                    session, mensaje, extra,
                    nombres=self._herramientas_turno(session, mensaje))
                # Se conserva el coste del intento rápido que sí ocurrió.
                for clave, valor in (previo.get("tokens") or {}).items():
                    resultado["tokens"][clave] = int(resultado["tokens"].get(clave) or 0) + int(valor or 0)
                resultado["peticiones"] = list(previo.get("peticiones") or []) + \
                    list(resultado.get("peticiones") or [])
                for clave in ("prompt_ms", "llm_ms", "herramientas_ms", "llamadas_llm"):
                    resultado["tiempos"][clave] = round(
                        float(previo["tiempos"].get(clave) or 0)
                        + float(resultado["tiempos"].get(clave) or 0), 2)
                flujo = "bucle"
                if self.ultimo_error:
                    session.avisos.append(
                        "El modelo pidió una herramienta no ofrecida en el flujo rápido; "
                        "se repitió el turno con el conjunto completo.")
                    self.ultimo_error = None
                    self.ultimo_error_tipo = None
        if resultado is None:
            resultado = self._loop_llm(
                session, mensaje, extra,
                nombres=self._herramientas_turno(session, mensaje))
        for clave, valor in (resultado.get("tiempos") or {}).items():
            tiempos[clave] = round(valor, 2) if isinstance(valor, float) else valor
        tokens = dict(resultado.get("tokens") or
                      {"prompt_tokens": 0, "completion_tokens": 0,
                       "reasoning_tokens": 0, "total_tokens": 0})
        peticiones = list(resultado.get("peticiones") or [])
        estructurada = resultado.get("estructurada")
        if estructurada:
            # Avisos del contrato estructurado (ids inventados, evidencias no disponibles).
            for aviso in estructurada.get("advertencias") or []:
                if aviso not in session.avisos:
                    session.avisos.append(aviso)

        if resultado.get("fallo"):
            tipo = resultado.get("tipo_error") or self.ultimo_error_tipo
            resultado = self._turno_determinista(session, mensaje)
            modo = ("determinista_por_cuota" if tipo in {"cuota", "presupuesto"}
                    else "determinista_por_fallo")
            flujo = "respaldo"
            if tipo in {"cuota", "presupuesto"}:
                # Respaldo transparente: la persona debe saber por qué responde el
                # motor y aproximadamente cuándo volver a intentarlo.
                espera = 0.0
                if self.ultimo_error:
                    coincidencia = re.search(r"([\d.]+)\s*s", self.ultimo_error)
                    if coincidencia:
                        espera = float(coincidencia.group(1))
                aviso_cuota = (
                    "Ahora mismo el modelo de lenguaje está al límite de su cuota gratuita, "
                    "así que te respondo con el motor determinista del catálogo en lugar de "
                    "hacerte esperar"
                    + (f" unos {int(round(espera))} segundos" if espera >= 2 else "")
                    + ". Las tarjetas y los puntajes son los mismos que calcula el sistema; "
                    "si quieres la explicación conversacional, vuelve a escribirme en un minuto."
                )
                session.avisos.append(aviso_cuota)
        elif not resultado.get("llamadas") and not self.engine.rank(
                session.profile)["hay_tres_recomendaciones"]:
            # El LLM no usó herramientas: se avanza con el pipeline determinista,
            # que siempre muestra las tarjetas calculadas por el motor.
            det = self._turno_determinista(session, mensaje)
            resultado = {**resultado, **det, "modo": "determinista_sin_herramientas"}
            modo = resultado["modo"]
            estructurada = None
        else:
            modo = "llm"

        texto = (resultado.get("texto") or "").strip()
        calidad: dict[str, Any] = {"mensaje": "no_evaluado"}
        etiquetas = {normalize(x) for x in set(session.profile.intereses)
                     | set(session.profile.fortalezas) if normalize(x)}
        if estructurada:
            # Respuesta estructurada: el texto del modelo no aporta cifras; los
            # nombres, puntajes, costos y duración los escribe el backend.
            informe = self._calidad_texto(estructurada.get("mensaje") or "", etiquetas)
            if informe["aceptable"]:
                calidad = {"mensaje": "aceptable", **informe}
            else:
                # El modelo devolvió un fragmento ("Videos"): se explica con el motor.
                estructurada = {**estructurada,
                                "mensaje": self._mensaje_determinista(
                                    session, estructurada.get("carreras"))}
                calidad = {"mensaje": "reemplazado_por_calidad", **informe}
                session.avisos.append(
                    "El mensaje del modelo estaba incompleto (" +
                    ", ".join(informe["problemas"]) +
                    "); se usó una explicación del motor.")
            texto = self._texto_estructurado(estructurada).strip()
        elif texto and modo == "llm":
            informe = self._calidad_texto(texto, etiquetas)
            if informe["aceptable"]:
                calidad = {"mensaje": "aceptable", **informe}
            else:
                det = self._turno_determinista(session, mensaje)
                session.pregunta_pendiente = det.get("pregunta")
                session.avisos.append(
                    "El texto del modelo estaba incompleto (" +
                    ", ".join(informe["problemas"]) + "); se usó el del motor.")
                texto = det["texto"]
                modo = "determinista_por_calidad"
                calidad = {"mensaje": "reemplazado_por_calidad", **informe}
        if not texto:
            det = self._turno_determinista(session, mensaje)
            texto = det["texto"]
            session.pregunta_pendiente = det.get("pregunta")
            modo = "determinista_sin_texto"
            estructurada = None
        elif modo == "llm" and self._es_otro_idioma(
                (estructurada or {}).get("mensaje") or texto):
            # El modelo ignoró la instrucción de idioma: se muestra el motor.
            det = self._turno_determinista(session, mensaje)
            session.pregunta_pendiente = det.get("pregunta")
            session.avisos.append("El modelo respondió en otro idioma; se usó el "
                                  "texto del motor.")
            texto = det["texto"]
            modo = "determinista_por_idioma"
            estructurada = None

        # La pregunta pendiente se toma del estado real del toolbox/sesión.
        if session.pregunta_pendiente is None:
            paso = self.selector.select(session.profile)
            pregunta = paso.get("pregunta")
            if pregunta:
                session.pregunta_pendiente = pregunta
                if modo == "llm" and pregunta["pregunta"] not in texto:
                    # La pregunta la redacta el motor, no el modelo.
                    texto = texto + "\n\n" + pregunta["pregunta"]

        inicio_respuesta = time.perf_counter()
        ranking = self.engine.rank(session.profile, top_k=3)
        tarjetas = self.engine.cards(session.profile, ranking=ranking)
        nota_verificacion = None
        verificacion: dict | None = None
        if modo == "llm":
            inicio_verificacion = time.perf_counter()
            # En modo estructurado se audita el mensaje del modelo, porque en la
            # respuesta visible las cifras ya las escribió el backend.
            texto_llm = (estructurada or {}).get("mensaje") or texto
            problemas = self._verificar_texto(
                texto_llm, tarjetas,
                presupuesto=session.profile.presupuesto_mensual_soles)
            tiempos["verificacion_ms"] = round(
                (time.perf_counter() - inicio_verificacion) * 1000, 2)
            if problemas:
                # El aviso técnico ya no se muestra al estudiante: queda en la
                # trazabilidad del modo jurado (`nota_verificacion`, avisos y
                # `verificacion`). La respuesta se corrige antes de mostrarla.
                nota_verificacion = " ".join(p["mensaje"] for p in problemas)
                session.avisos.append(nota_verificacion)
                grave = any(p["grave"] for p in problemas)
                correccion = None
                if grave:
                    correccion = self._corregir_por_verificacion(session, estructurada, tarjetas)
                    texto = correccion["texto"]
                    estructurada = correccion["estructurada"]
                    modo = "determinista_por_verificacion"
                    calidad = {**calidad, "mensaje": "reemplazado_por_verificacion",
                               "problemas": [p["mensaje"] for p in problemas]}
                verificacion = {
                    "detectado": [p["mensaje"] for p in problemas],
                    "graves": [p["mensaje"] for p in problemas if p["grave"]],
                    "correccion": (correccion["estrategia"] if correccion
                                   else "texto_conservado_sin_aviso_visible"),
                    "respuesta_reemplazada": bool(grave),
                    "llamadas_extra_al_llm": 0,
                }

        # Evaluación de calidad también para los modos deterministas: así el
        # reporte no confunde "no evaluado" con "sin calidad".
        if calidad.get("mensaje") == "no_evaluado" and texto:
            informe = self._calidad_texto(texto, etiquetas)
            calidad = {"mensaje": ("determinista_aceptable" if informe["aceptable"]
                                   else "determinista_incompleto"), **informe}

        if aviso_cuota and aviso_cuota not in texto:
            # Se añade después de evaluar la calidad: la nota es del sistema.
            texto = texto + "\n\n" + aviso_cuota
        nota_economica = self._nota_economica(session, ajustes, texto)
        if nota_economica:
            # La preocupación económica se atiende en el mismo turno, antes de
            # que la conversación cambie de tema.
            texto = texto + "\n\n" + nota_economica
        nota_exploratoria = self._nota_exploratoria(tarjetas)
        if (nota_exploratoria and "alternativa exploratoria" not in texto.lower()
                and "alternativas exploratorias" not in texto.lower()):
            # También es una nota del sistema: se añade después de la evaluación
            # de calidad para que no se interprete como un defecto del modelo.
            texto = texto + "\n\n" + nota_exploratoria

        session.agregar_mensaje("assistant", texto)
        tiempos["respuesta_ms"] = round((time.perf_counter() - inicio_respuesta) * 1000, 2)
        tiempos["total_ms"] = round((time.perf_counter() - inicio_turno) * 1000, 2)
        tiempos["tokens"] = tokens
        tiempo_llamada = [int((p.get("tokens_reales") or {}).get("total_tokens") or 0)
                          for p in peticiones]
        cuota = (self.provider.cuota.resumen()
                 if getattr(self.provider, "cuota", None) is not None else None)
        return {
            "session_id": session.id,
            "respuesta": texto,
            "recomendaciones": tarjetas,
            "pregunta_pendiente": session.pregunta_pendiente,
            "herramienta_llamadas": resultado.get("llamadas", []),
            "modo": modo,
            "proveedor": resultado.get("proveedor") or self.config.etiqueta_proveedor,
            "modelo": resultado.get("modelo") or self.config.model,
            "error_llm": self.ultimo_error,
            "nota_verificacion": nota_verificacion,
            "verificacion": verificacion,
            "ajustes": ajustes,
            "respuesta_estructurada": bool(estructurada),
            "tiempos_ms": tiempos,
            "tokens": tokens,
            "peticiones_llm": peticiones,
            "tokens_por_llamada": tiempo_llamada,
            "cuota": cuota,
            "limite_cuota_s": self.limites_cuota,
            "aviso_cuota": aviso_cuota,
            "calidad_respuesta": calidad,
            "flujo": flujo,
            "estado": self._estado(session, ranking=ranking, tarjetas=tarjetas),
        }

    def reiniciar(self, session_id: str) -> dict:
        session = self.store.reiniciar(session_id)
        return {"session_id": session.id, "estado": self._estado(session)}


_AGENTE: VocationalAgent | None = None
_LOCK_AGENTE = threading.Lock()


def get_agent() -> VocationalAgent:
    """Singleton perezoso para el backend (recarga el catálogo una sola vez)."""
    global _AGENTE
    with _LOCK_AGENTE:
        if _AGENTE is None:
            _AGENTE = VocationalAgent()
        return _AGENTE
