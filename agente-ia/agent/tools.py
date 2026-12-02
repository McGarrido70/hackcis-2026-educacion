"""Herramientas del agente: TODA cifra sale del motor determinista.

Cada herramienta valida su entrada con Pydantic, opera sobre la sesión del
estudiante y devuelve JSON serializable. El LLM solo elige qué herramienta
llamar; no puede inventar puntajes, costos ni carreras.
"""
from __future__ import annotations

import re
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from recommender.adaptive_questions import (
    AdaptiveQuestionSelector, etiquetas_en_texto, parse_budget_in_message,
)
from recommender.affordability import (
    CUBIERTO, evaluar_costos, evaluar_viabilidad, simular_presupuesto,
)
from recommender.preprocessing import DataValidationError, normalize, normalize_ascii
from recommender.scoring import ModelConfig, ScoringEngine, Weights, m1_config

from .session import Session

MAX_TOP_K = 10

# ---------------------------------------------------------------------------
# Datos identificables: el agente no debe pedir ni guardar el nombre del
# colegio (o de cualquier institución) del estudiante. Es un dato personal que
# no cambia ninguna recomendación y que además invita a afirmar cosas sobre esa
# institución sin evidencia en el catálogo.
# ---------------------------------------------------------------------------
_RE_INSTITUCION = re.compile(
    r"\b(?:colegio|cole|instituto|universidad|i\.?\s?e\.?|instituci[oó]n\s+educativa)"
    r"\b[^,.;:!?]{0,40}", re.IGNORECASE)
# Palabras que acompañan a la institución sin identificarla («universidad
# pública», «colegio estatal»): no convierten el texto en un dato personal.
_GENERICOS_INSTITUCION = {
    "publico", "publica", "privado", "privada", "nacional", "estatal", "particular",
    "superior", "tecnologico", "tecnologica", "pedagogico", "pedagogica",
    "educativo", "educativa", "estudios", "profesional", "tecnica", "tecnico",
    "de", "del", "la", "el", "los", "las", "mi", "tu", "su", "un", "una", "este",
    "esta", "ese", "esa", "que", "en", "para", "por", "con", "es", "son", "y", "o",
    "al", "a", "se", "me", "nos", "donde", "cual", "como", "muy", "mas", "más",
}


def institucion_mencionada(texto: str | None) -> str | None:
    """Fragmento con el nombre de una institución concreta, o `None`.

    «estudio en el colegio Trilce de Surco» devuelve «colegio Trilce de Surco»;
    «una universidad pública» no devuelve nada porque no identifica a nadie.
    El fragmento se recorta a cuatro palabras para que el mensaje de auditoría
    no arrastre media frase.
    """
    for coincidencia in _RE_INSTITUCION.finditer(texto or ""):
        palabras = coincidencia.group(0).split()
        # Sin tildes: «universidad pública» es genérica y no identifica a nadie.
        resto = normalize_ascii(" ".join(palabras[1:])).split()
        propias = [p for p in resto if p not in _GENERICOS_INSTITUCION]
        if not propias:
            continue
        recorte = palabras[:4]
        while len(recorte) > 1 and normalize_ascii(recorte[-1]) in _GENERICOS_INSTITUCION:
            recorte.pop()
        return " ".join(recorte)
    return None


def redactar_instituciones(texto: str | None,
                           reemplazo: str = "[institución no guardada]") -> str:
    """Sustituye el nombre de una institución concreta por un marcador.

    El nombre del colegio es un dato personal identificable y no cambia ninguna
    recomendación: se filtra antes de guardar el mensaje en el historial y antes
    de enviarlo al proveedor del modelo. «universidad pública» no se toca porque
    no identifica a nadie.
    """
    if not texto:
        return texto or ""
    limpio = texto
    for _ in range(5):  # acotado: cada pasada sustituye una mención
        fragmento = institucion_mencionada(limpio)
        if not fragmento:
            break
        limpio = re.sub(re.escape(fragmento), reemplazo, limpio, count=1,
                        flags=re.IGNORECASE)
        if limpio == texto:
            break
    return limpio


# Palabras sin contenido propio: no sirven para comprobar si el estudiante dijo
# algo (se usan al filtrar lo que el modelo propone para el perfil).
_PALABRAS_VACIAS = {
    "para", "como", "este", "esta", "esto", "muy", "mas", "que", "con", "por",
    "los", "las", "del", "una", "unos", "unas", "sus", "mis", "mi", "les", "lo",
    "la", "el", "de", "en", "su", "es", "son", "me", "al", "se", "un", "y", "o",
    "preocupa", "preocupan", "gustaria", "quiere", "quieren", "tiene", "tienen",
    "algo", "algun", "alguna", "sobre", "porque", "cuando", "donde",
}


def _palabras_clave(texto: str | None) -> set[str]:
    """Palabras significativas (sin tildes) de un texto."""
    return {p for p in re.findall(r"[a-z0-9]+", normalize_ascii(texto or ""))
            if len(p) > 3 and p not in _PALABRAS_VACIAS}


class ActualizarPerfilArgs(BaseModel):
    intereses: list[str] = Field(default_factory=list,
                                 description="Intereses que el ESTUDIANTE declaró explícitamente.")
    fortalezas: list[str] = Field(default_factory=list,
                                  description="Fortalezas declaradas por el estudiante.")
    notas: dict[str, str] = Field(default_factory=dict,
                                  description="Notas por curso, solo A-E o AD/A/B/C.")
    presupuesto_mensual_soles: float | None = Field(
        default=None, ge=0, description="Presupuesto mensual referencial en soles.")
    preferencia: str | None = Field(default=None, description="Preferencia en palabras del estudiante.")
    preocupacion: str | None = Field(default=None, description="Preocupación declarada.")


class RecomendarArgs(BaseModel):
    top_k: int = Field(default=3, ge=1, le=MAX_TOP_K)


class SiguientePreguntaArgs(BaseModel):
    pass


class ConsultarCarreraArgs(BaseModel):
    career_id: str = Field(min_length=1, max_length=20)


class CompararCarrerasArgs(BaseModel):
    career_ids: list[str] = Field(min_length=2, max_length=4)


class EvaluarCostosArgs(BaseModel):
    presupuesto_mensual_soles: float | None = Field(default=None, ge=0)
    career_ids: list[str] = Field(default_factory=list)


class SensibilidadArgs(BaseModel):
    intereses_peso: float | None = Field(default=None, ge=0, le=1)
    academico_peso: float | None = Field(default=None, ge=0, le=1)
    fortalezas_peso: float | None = Field(default=None, ge=0, le=1)
    preferencias_peso: float | None = Field(default=None, ge=0, le=1)
    top_k: int = Field(default=3, ge=1, le=MAX_TOP_K)


class EventoJuegoArgs(BaseModel):
    intereses: list[str] = Field(default_factory=list)
    carrera_elegida: str | None = None
    mision: str | None = None


# -- respuesta estructurada -------------------------------------------------
# El LLM no redacta cifras: entrega ids del catálogo + evidencias autorizadas y
# el backend rellena nombres, puntajes, costos y duración desde el motor.
EVIDENCIAS_AUTORIZADAS = ("intereses", "academico", "fortalezas", "preferencias",
                          "viabilidad", "catalogo")


class CarreraCitada(BaseModel):
    id: str = Field(min_length=1, max_length=20,
                    description="Identificador de la tarjeta que ya calculó el motor (p. ej. C28).")
    evidencia: list[str] = Field(
        default_factory=list,
        description=(f"Evidencias usadas para hablar de esta carrera. Valores permitidos: "
                     f"{', '.join(EVIDENCIAS_AUTORIZADAS)}."))


class PresentarRespuestaArgs(BaseModel):
    mensaje: str = Field(
        min_length=1, max_length=700,
        description=("Explicación breve en español para el estudiante, SIN cifras ni montos: "
                     "el backend agrega nombres, afinidades, costos y duración desde el catálogo."))
    carreras: list[CarreraCitada] = Field(default_factory=list, max_length=3,
                                          description="Hasta 3 carreras citadas por id.")
    pregunta: str | None = Field(default=None, max_length=300,
                                 description="Una sola pregunta de cierre, opcional.")


TOOL_SPECS: list[dict[str, Any]] = [
    {
        "name": "actualizar_perfil",
        "description": ("Registra SOLO datos que el estudiante dijo (intereses, fortalezas, notas, "
                        "presupuesto, preferencia). No inventes ni completes campos."),
        "model": ActualizarPerfilArgs,
    },
    {
        "name": "recomendar_carreras",
        "description": ("Carreras del catálogo con mayor afinidad calculada por el motor, con "
                        "descomposición y nivel de evidencia."),
        "model": RecomendarArgs,
    },
    {
        "name": "siguiente_pregunta",
        "description": "Siguiente pregunta adaptativa con su ganancia esperada, o motivo de parada.",
        "model": SiguientePreguntaArgs,
    },
    {
        "name": "consultar_carrera",
        "description": "Ficha de una carrera del catálogo (requisitos, costos, salidas).",
        "model": ConsultarCarreraArgs,
    },
    {
        "name": "comparar_carreras",
        "description": "Compara de 2 a 4 carreras del catálogo.",
        "model": CompararCarrerasArgs,
    },
    {
        "name": "evaluar_costos",
        "description": ("Viabilidad económica con el presupuesto declarado; nunca cambia la "
                        "afinidad."),
        "model": EvaluarCostosArgs,
    },
    {
        "name": "analizar_sensibilidad",
        "description": "Recalcula el ranking con otros pesos (análisis de sensibilidad).",
        "model": SensibilidadArgs,
    },
    {
        "name": "registrar_evento_juego",
        "description": ("Registra intereses elegidos en el videojuego: evidencia exploratoria, "
                        "no una medición."),
        "model": EventoJuegoArgs,
    },
    {
        "name": "presentar_respuesta",
        "description": ("Cierra el turno: texto breve SIN cifras + ids de las carreras citadas + "
                        "evidencias. El backend completa nombres, afinidad, costos y duración."),
        "model": PresentarRespuestaArgs,
    },
]


TOOL_MODELS = {spec["name"]: spec["model"] for spec in TOOL_SPECS}

# Herramientas que siempre viajan: registrar lo que el estudiante dice y cerrar
# el turno con el contrato estructurado. El resto se envía solo si la etapa o el
# mensaje lo justifican (`herramientas_para`).
TOOLS_NUCLEO = ("actualizar_perfil", "presentar_respuesta")


def herramientas_para(*, tiene_intereses: bool, texto: str = "",
                      maximo: int = 3) -> list[str]:
    """Subconjunto mínimo de herramientas para esta etapa de la conversación.

    Enviar las nueve definiciones en cada llamada cuesta ~1.000 tokens fijos y
    empeora la elección de los modelos pequeños. Se eligen por intención:

    - consulta de una carrera concreta (``C26``, "requisitos") -> consultar_carrera
    - comparación -> comparar_carreras
    - dinero/pensión/presupuesto -> evaluar_costos
    - sin intereses -> siguiente_pregunta
    - con intereses (o intereses en el texto) -> recomendar_carreras

    `presentar_respuesta` viaja siempre (es la herramienta terminal).
    """
    t = normalize(texto or "")
    elegidas: list[str] = []

    if re.search(r"\bc\s?\d{1,3}\b", t) or any(
            p in t for p in ("requisito", "ficha", "de que trata", "cuanto dura",
                             "hablame de", "informacion de")):
        elegidas.append("consultar_carrera")
    if any(p in t for p in ("comparar", "versus", "diferencia entre", "cual es mejor",
                            "conviene mas")):
        elegidas.append("comparar_carreras")
    if any(p in t for p in ("presupuesto", "cuesta", "costo", "pension", "pagar",
                            "soles", "dinero", "econom", "gratis")):
        elegidas.append("evaluar_costos")
    if any(p in t for p in ("sensibilidad", "cambiar los pesos")):
        elegidas.append("analizar_sensibilidad")
    if any(p in t for p in ("videojuego", "mision", "juego")):
        elegidas.append("registrar_evento_juego")

    elegidas.append("recomendar_carreras" if tiene_intereses else "siguiente_pregunta")
    elegidas.append("actualizar_perfil")

    unicas: list[str] = []
    for nombre in elegidas:
        if nombre not in unicas:
            unicas.append(nombre)
    return unicas[:maximo] + ["presentar_respuesta"]



def compactar_resultado(nombre: str, salida: dict) -> dict:
    """Proyección compacta del resultado de una herramienta para el LLM.

    No se recorta JSON por caracteres: se eliminan campos internos que el modelo
    no necesita para razonar (pesos completos, ecos del perfil, notas de diseño)
    y se conserva lo necesario para elegir ids y evidencias. El resultado
    completo sigue disponible en la sesión y en la API.
    """
    if not isinstance(salida, dict):
        return {"ok": False, "error": "resultado no serializable"}
    if not salida.get("ok", True):
        return {"ok": False, "error": salida.get("error") or "herramienta falló"}

    if nombre == "recomendar_carreras":
        return {
            "ok": True,
            "recomendaciones": [
                {"id": r.get("id"), "nombre": r.get("nombre"),
                 "puntaje_afinidad": r.get("puntaje_afinidad"),
                 "nivel_evidencia_intereses": r.get("nivel_evidencia_intereses"),
                 "es_alternativa_exploratoria": r.get("es_alternativa_exploratoria"),
                 "intereses_coincidentes": r.get("intereses_coincidentes")}
                for r in (salida.get("recomendaciones") or [])[:3]],
            "hay_tres_recomendaciones": salida.get("hay_tres_recomendaciones"),
            "cantidad_candidatos": salida.get("cantidad_candidatos"),
        }
    if nombre == "consultar_carrera":
        ficha = salida.get("carrera") or {}
        campos = ("id", "nombre", "tipo", "area", "duracion_anios", "pension_minima_ref",
                  "pension_maxima_ref", "requisitos", "salidas_laborales",
                  "posicion_en_tu_ranking", "puntaje_afinidad",
                  "nivel_evidencia_intereses", "viabilidad")
        return {"ok": True, "carrera": {k: ficha.get(k) for k in campos if k in ficha}}
    if nombre == "comparar_carreras":
        return {"ok": True, "tabla": salida.get("tabla")}
    if nombre == "evaluar_costos":
        return {"ok": True, "presupuesto_mensual_soles": salida.get("presupuesto_mensual_soles"),
                "resumen": salida.get("resumen"),
                "carreras_en_rango": salida.get("carreras_en_rango"),
                "viabilidad": (salida.get("viabilidad") or [])[:5],
                "mensaje_para_estudiante": salida.get("mensaje_para_estudiante")}
    if nombre == "actualizar_perfil":
        return {"ok": True, "cambios": salida.get("cambios"),
                "advertencias": salida.get("advertencias")}
    if nombre == "siguiente_pregunta":
        return {"ok": True, "pregunta": salida.get("pregunta"),
                "motivo_fin": salida.get("motivo_fin")}
    if nombre == "analizar_sensibilidad":
        return {"ok": True, "top_base": salida.get("top_base"),
                "top_alternativo": salida.get("top_alternativo"),
                "se_mantiene_top1": salida.get("se_mantiene_top1")}
    if nombre == "registrar_evento_juego":
        return {"ok": True, "intereses_juego_agregados": salida.get("intereses_juego_agregados"),
                "intereses_ignorados": (salida.get("evento") or {}).get("intereses_ignorados")}
    if nombre == "presentar_respuesta":
        return {"ok": True, "tipo": "respuesta_estructurada",
                "carreras": [{"id": c.get("id"), "nombre": c.get("nombre")}
                             for c in (salida.get("carreras") or [])],
                "advertencias": salida.get("advertencias")}
    return {"ok": True, "resultado": salida}


def _specs(nombres: list[str] | None = None) -> list[dict]:
    if nombres is None:
        return list(TOOL_SPECS)
    permitidos = set(nombres)
    return [s for s in TOOL_SPECS if s["name"] in permitidos]


def openai_tools(nombres: list[str] | None = None) -> list[dict]:
    return [
        {"type": "function",
         "function": {"name": s["name"], "description": s["description"],
                      "parameters": s["model"].model_json_schema()}}
        for s in _specs(nombres)
    ]


def anthropic_tools(nombres: list[str] | None = None) -> list[dict]:
    return [
        {"name": s["name"], "description": s["description"],
         "input_schema": s["model"].model_json_schema()}
        for s in _specs(nombres)
    ]


def ollama_tools(nombres: list[str] | None = None) -> list[dict]:
    return openai_tools(nombres)


class Toolbox:
    """Implementación determinista de las herramientas. Nunca lanza al llamador."""

    def __init__(self, catalog, engine: ScoringEngine | None = None,
                 selector: AdaptiveQuestionSelector | None = None):
        self.catalog = catalog
        self.engine = engine or ScoringEngine(catalog, m1_config())
        self.selector = selector or AdaptiveQuestionSelector(catalog, self.engine)

    # -- utilidades ---------------------------------------------------------
    def _separar_intereses(self, labels: list[str]) -> tuple[list[str], list[str]]:
        conocidos, desconocidos = [], []
        vocab = set(self.catalog.interest_vocabulary)
        for label in labels:
            norm = normalize(label)
            if not norm:
                continue
            (conocidos if norm in vocab else desconocidos).append(norm)
        return conocidos, desconocidos

    def _ranking(self, session: Session, top_k: int = 3) -> dict:
        r = self.engine.rank(session.profile, top_k=top_k)
        session.ultimo_ranking = {
            "top": [x["id"] for x in r["top"]],
            "cantidad_candidatos": r["cantidad_candidatos"],
            "hay_tres_recomendaciones": r["hay_tres_recomendaciones"],
        }
        return r

    @staticmethod
    def _resumen_candidato(row: dict) -> dict:
        return {
            "id": row["id"], "nombre": row["nombre"], "tipo": row["tipo"],
            "area": row["area"], "puntaje_afinidad": row["puntaje_afinidad"],
            "nivel_evidencia_intereses": row["nivel_evidencia_intereses"],
            "es_alternativa_exploratoria": bool(row.get("evidencia_semantica_debil")),
            "intereses_coincidentes": row["intereses_coincidentes"],
            "descomposicion": row["descomposicion"],
            "duracion_anios": row["duracion_anios"],
            "pension_minima_ref": row["pension_minima_ref"],
            "pension_maxima_ref": row["pension_maxima_ref"],
            "viabilidad": row["viabilidad"],
            "requisitos": row.get("requisitos", []),
            "salidas_laborales": row.get("salidas_laborales", []),
            "empate_con": row.get("empate_con", []),
        }

    # -- herramientas -------------------------------------------------------
    @staticmethod
    def _presupuesto_confirmado(texto_estudiante: str | None, valor: float) -> bool:
        """True si el monto que propone el modelo aparece en lo que dijo el estudiante.

        Sin texto de referencia (llamadas directas del juego) no se filtra. Con
        texto, se exige que el mensaje contenga ese monto en contexto de dinero:
        así el modelo no puede «deducir» un presupuesto de una pensión leída en
        el catálogo ni inventarlo.
        """
        if texto_estudiante is None:
            return True
        detectado = parse_budget_in_message(texto_estudiante)["monto"]
        return detectado is not None and abs(float(valor) - float(detectado)) <= 1.0

    @staticmethod
    def _declarados_por_el_estudiante(texto_estudiante: str | None,
                                      vocabulario) -> set[str]:
        """Etiquetas del vocabulario que el estudiante declaró en su texto.

        Usa el mismo extractor que el resto del agente: entiende variantes
        naturales («programación» -> «programar») y respeta las negaciones, de
        modo que el modelo no puede «confirmar» un interés que el estudiante
        nunca afirmó (o que afirmó para descartarlo).
        """
        if texto_estudiante is None:
            return set()
        return set(etiquetas_en_texto(texto_estudiante, vocabulario))

    @staticmethod
    def _dicho_por_el_estudiante(valor: str | None,
                                 texto_estudiante: str | None) -> bool:
        """True si el valor propuesto por el modelo está respaldado por el texto.

        Sin texto de referencia (`None`, llamadas directas del videojuego) no se
        filtra. Con texto, al menos la mitad de las palabras significativas del
        valor tienen que aparecer en lo que dijo el estudiante: así el modelo no
        puede registrar notas, preferencias ni preocupaciones que nadie
        mencionó.
        """
        if texto_estudiante is None:
            return True
        claves = _palabras_clave(valor)
        if not claves:
            return False
        presentes = claves & _palabras_clave(texto_estudiante)
        return len(presentes) >= max(1, len(claves) // 2)

    def actualizar_perfil(self, session: Session, texto_estudiante: str | None = None,
                          **kwargs) -> dict:
        """Registra solo datos confirmados por el estudiante.

        `texto_estudiante` (mensajes recientes del estudiante) activa el filtro de
        confirmación: un interés o fortaleza que el modelo propone pero que el
        estudiante nunca mencionó NO se usa para puntuar; se informa como
        sugerencia para preguntarle después. Así el ranking no se contamina con
        inferencias del LLM.
        """
        perfil = session.profile
        cambios: dict[str, Any] = {}
        advertencias: list[str] = []
        if kwargs.get("intereses"):
            conocidos, desconocidos = self._separar_intereses(kwargs["intereses"])
            if texto_estudiante is not None:
                declarados = self._declarados_por_el_estudiante(
                    texto_estudiante, self.catalog.interest_vocabulary)
                confirmados = [i for i in conocidos if i in declarados]
                sugeridos = [i for i in conocidos if i not in confirmados]
                if sugeridos:
                    advertencias.append(
                        "No registrados por falta de confirmación (el estudiante no los "
                        "mencionó): " + ", ".join(sugeridos))
            else:
                confirmados, sugeridos = conocidos, []
            nuevos = perfil.add_interests(confirmados, source="declarado")
            cambios["intereses_agregados"] = nuevos
            cambios["intereses_no_confirmados"] = sugeridos
            if desconocidos:
                advertencias.append(
                    "Estas etiquetas no existen en el catálogo y NO se usaron para puntuar: "
                    + ", ".join(desconocidos))
        if kwargs.get("fortalezas"):
            vocab = set(self.catalog.strength_vocabulary)
            validas = [normalize(f) for f in kwargs["fortalezas"] if normalize(f) in vocab]
            invalidas = [f for f in kwargs["fortalezas"] if normalize(f) not in vocab]
            declaradas = self._declarados_por_el_estudiante(texto_estudiante, vocab)
            no_confirmadas = ([f for f in validas if f not in declaradas]
                              if texto_estudiante is not None else [])
            if no_confirmadas:
                validas = [f for f in validas if f not in no_confirmadas]
                advertencias.append("Fortalezas no confirmadas (no las mencionó): "
                                    + ", ".join(no_confirmadas))
            perfil.fortalezas |= set(validas)
            cambios["fortalezas_registradas"] = sorted(validas)
            if invalidas:
                advertencias.append("Fortalezas fuera del vocabulario del catálogo (ignoradas): "
                                    + ", ".join(invalidas))
        if kwargs.get("notas"):
            previas = dict(perfil.notas)
            nuevas = {}
            for curso, valor in kwargs["notas"].items():
                institucion = institucion_mencionada(curso) or institucion_mencionada(valor)
                if institucion:
                    advertencias.append(
                        "No guardé una nota asociada a una institución nombrada "
                        f"(«{institucion}»): el nombre del colegio no se almacena.")
                    continue
                if not self._dicho_por_el_estudiante(str(curso), texto_estudiante):
                    advertencias.append(
                        f"No registré la nota de «{curso}»: el estudiante no mencionó ese "
                        "curso en la conversación.")
                    continue
                nuevas[normalize(curso)] = str(valor).strip().upper()
            perfil.notas.update(nuevas)
            try:
                perfil.validate()
                cambios["notas_registradas"] = dict(perfil.notas)
            except DataValidationError as exc:
                perfil.notas = previas
                return {"ok": False, "error": str(exc),
                        "mensaje_para_estudiante": "No pude registrar esas notas: usa A, B, C, D, E "
                                                   "(o AD/A/B/C según tu colegio)."}
        presupuesto = kwargs.get("presupuesto_mensual_soles")
        if presupuesto is not None:
            if self._presupuesto_confirmado(texto_estudiante, float(presupuesto)):
                perfil.presupuesto_mensual_soles = float(presupuesto)
                cambios["presupuesto_mensual_soles"] = perfil.presupuesto_mensual_soles
            else:
                advertencias.append(
                    "No registré el presupuesto propuesto (" + f"{float(presupuesto):.0f}"
                    + ") porque no aparece en lo que dijo el estudiante; se lo preguntamos "
                    "antes de usarlo.")
        if kwargs.get("preferencia"):
            institucion = institucion_mencionada(kwargs["preferencia"])
            if institucion:
                advertencias.append(
                    "No guardé la preferencia porque incluye el nombre de una institución "
                    f"(«{institucion}»); ese dato identificable no se almacena.")
            elif not self._dicho_por_el_estudiante(kwargs["preferencia"], texto_estudiante):
                advertencias.append(
                    "No guardé la preferencia porque el estudiante no la mencionó en la "
                    "conversación.")
            else:
                perfil.preferencia = (perfil.preferencia + "; " if perfil.preferencia else "") \
                    + kwargs["preferencia"].strip()
                cambios["preferencia"] = perfil.preferencia
        if kwargs.get("preocupacion"):
            institucion = institucion_mencionada(kwargs["preocupacion"])
            if institucion:
                advertencias.append(
                    "No guardé la preocupación porque incluye el nombre de una institución "
                    f"(«{institucion}»); ese dato identificable no se almacena.")
            elif not self._dicho_por_el_estudiante(kwargs["preocupacion"], texto_estudiante):
                advertencias.append(
                    "No guardé la preocupación porque el estudiante no la mencionó en la "
                    "conversación.")
            else:
                perfil.preocupacion = kwargs["preocupacion"].strip()
                cambios["preocupacion"] = perfil.preocupacion
        session.avisos.extend(advertencias)
        return {"ok": True, "cambios": cambios, "advertencias": advertencias,
                "perfil": perfil.to_dict(),
                "nota": "Solo se registró lo que el estudiante declaró explícitamente."}

    def recomendar_carreras(self, session: Session, top_k: int = 3) -> dict:
        r = self._ranking(session, top_k=top_k)
        diag = self.engine.diagnostico(session.profile)
        recomendaciones = [self._resumen_candidato(x) for x in r["ranking"][:top_k]]
        return {
            "ok": True,
            "recomendaciones": recomendaciones,
            "hay_tres_recomendaciones": r["hay_tres_recomendaciones"],
            "cantidad_candidatos": r["cantidad_candidatos"],
            "diagnostico": diag,
            "pesos": r["pesos"],
            "esquema_notas": r["esquema_notas"],
            "nota_puntaje": r["nota_puntaje"],
            "advertencias": [
                "El puntaje es afinidad relativa 0-100, no probabilidad de éxito ni diagnóstico.",
                "La viabilidad económica es un criterio aparte y no modifica la afinidad.",
            ],
        }

    def siguiente_pregunta(self, session: Session) -> dict:
        paso = self.selector.select(session.profile)
        session.pregunta_pendiente = paso.get("pregunta")
        return {"ok": True, **paso, "perfil": session.profile.to_dict()}

    def consultar_carrera(self, session: Session, career_id: str) -> dict:
        career = self.catalog.by_id(career_id)
        if career is None:
            return {"ok": False, "error": f"La carrera {career_id!r} no está en el catálogo.",
                    "ids_disponibles": [c.id for c in self.catalog.careers]}
        from recommender.affordability import evaluar_viabilidad

        ficha = career.to_card()
        ficha["intereses_afines"] = sorted(career.intereses)
        ficha["cursos_relacionados"] = sorted(career.cursos)
        ficha["viabilidad"] = evaluar_viabilidad(session.profile.presupuesto_mensual_soles, career)
        ranking = self._ranking(session, top_k=len(self.catalog.careers))["ranking"]
        fila = next((x for x in ranking if x["id"] == career.id), None)
        if fila is None:
            ficha["posicion_en_tu_ranking"] = None
            ficha["nota_ranking"] = ("No aparece entre tus candidatas: falta evidencia de "
                                     "intereses o la descartaste.")
        else:
            ficha["posicion_en_tu_ranking"] = ranking.index(fila) + 1
            ficha["puntaje_afinidad"] = fila["puntaje_afinidad"]
            ficha["nivel_evidencia_intereses"] = fila["nivel_evidencia_intereses"]
            ficha["descomposicion"] = fila["descomposicion"]
        return {"ok": True, "carrera": ficha}

    def comparar_carreras(self, session: Session, career_ids: list[str]) -> dict:
        """Compara 2–4 carreras con TODOS los campos canónicos del catálogo.

        Antes las filas del ranking se proyectaban sin `requisitos` ni
        `salidas_laborales`, así que la tabla del comparador mostraba «sin dato»
        aunque el catálogo sí los registra. Ahora la ficha del catálogo es la
        base y el ranking solo añade la afinidad. `tipo_normalizado` distingue
        «tecnico»/«universitario» sin depender del texto libre del CSV
        («Programa técnico»), que el frontend interpretaba como universitario.
        """
        faltantes = [cid for cid in career_ids if self.catalog.by_id(cid) is None]
        if faltantes:
            return {"ok": False, "error": f"Carreras no encontradas: {faltantes}"}
        ranking = self._ranking(session, top_k=len(self.catalog.careers))["ranking"]
        por_id = {x["id"].lower(): x for x in ranking}
        presupuesto = session.profile.presupuesto_mensual_soles
        filas = []
        for cid in career_ids:
            career = self.catalog.by_id(cid)
            ficha = career.to_card()
            fila = {
                **ficha,
                "tipo_normalizado": "tecnico" if career.es_tecnico else "universitario",
                "viabilidad": evaluar_viabilidad(presupuesto, career),
                "puntaje_afinidad": None,
                "nivel_evidencia_intereses": None,
                "intereses_coincidentes": [],
            }
            row = por_id.get(cid.lower())
            if row is None:
                fila["nota"] = "Sin evidencia de intereses suficiente para puntuar."
            else:
                fila.update({
                    "puntaje_afinidad": row["puntaje_afinidad"],
                    "nivel_evidencia_intereses": row["nivel_evidencia_intereses"],
                    "intereses_coincidentes": row["intereses_coincidentes"],
                    "empate_con": row.get("empate_con", []),
                })
            filas.append(fila)
        campos = ["nombre", "tipo", "tipo_normalizado", "area", "puntaje_afinidad",
                  "nivel_evidencia_intereses", "duracion_anios", "pension_minima_ref",
                  "pension_maxima_ref", "requisitos", "salidas_laborales", "viabilidad"]
        tabla = {c: [f.get(c) for f in filas] for c in campos}
        return {"ok": True, "carreras": filas, "tabla": tabla,
                "presupuesto_mensual_soles": presupuesto,
                "nota": ("Comparación basada en el catálogo y en el ranking actual; los puntajes "
                         "no son probabilidades. La viabilidad económica usa el presupuesto "
                         "registrado y no modifica la afinidad.")}

    def evaluar_costos(self, session: Session, presupuesto_mensual_soles: float | None = None,
                       career_ids: list[str] | None = None) -> dict:
        presupuesto = (presupuesto_mensual_soles if presupuesto_mensual_soles is not None
                       else session.profile.presupuesto_mensual_soles)
        careers = self.catalog.careers
        if career_ids:
            seleccion = [self.catalog.by_id(cid) for cid in career_ids]
            faltan = [cid for cid, c in zip(career_ids, seleccion) if c is None]
            if faltan:
                return {"ok": False, "error": f"Carreras no encontradas: {faltan}"}
            careers = [c for c in seleccion if c is not None]  # type: ignore[assignment]
        if presupuesto is None:
            filas = evaluar_costos(session.profile, careers)
            return {"ok": True, "presupuesto_mensual_soles": None, "viabilidad": filas[:10],
                    "mensaje_para_estudiante": ("No registré un presupuesto, así que no puedo "
                                                "evaluar viabilidad económica todavía."),
                    "nota": "La falta de presupuesto no cambia tu ranking de afinidad."}
        sim = simular_presupuesto(session.profile, careers, presupuesto)
        cubiertas = [f for f in sim["viabilidad_por_carrera"] if f["categoria"] == CUBIERTO]
        return {"ok": True, "presupuesto_mensual_soles": presupuesto,
                "resumen": sim["resumen"], "viabilidad": sim["viabilidad_por_carrera"][:10],
                "carreras_en_rango": [f["id"] for f in cubiertas],
                "nota": sim["nota"],
                "advertencia": ("Un costo mínimo referencial de 0 no significa gratuidad ni "
                                "vacante garantizada.")}

    def analizar_sensibilidad(self, session: Session, top_k: int = 3, **pesos) -> dict:
        base = self.engine.config.pesos
        nuevos = Weights(
            intereses=pesos.get("intereses_peso") if pesos.get("intereses_peso") is not None
            else base.intereses,
            academico=pesos.get("academico_peso") if pesos.get("academico_peso") is not None
            else base.academico,
            fortalezas=pesos.get("fortalezas_peso") if pesos.get("fortalezas_peso") is not None
            else base.fortalezas,
            preferencias=pesos.get("preferencias_peso") if pesos.get("preferencias_peso") is not None
            else base.preferencias,
        )
        try:
            nuevos.validate()
        except ValueError as exc:
            return {"ok": False, "error": str(exc),
                    "mensaje_para_estudiante": "Los pesos deben sumar más que cero y no ser negativos."}
        alternativo = ScoringEngine(
            self.catalog,
            ModelConfig(nombre="M1-sensibilidad", similitud=self.engine.config.similitud,
                        pesos=nuevos, grade_scheme=self.engine.config.grade_scheme,
                        umbral_evidencia=self.engine.config.umbral_evidencia),
        )
        base_rank = self.engine.rank(session.profile, top_k=top_k)
        alt_rank = alternativo.rank(session.profile, top_k=top_k)
        base_ids = [x["id"] for x in base_rank["top"]]
        alt_ids = [x["id"] for x in alt_rank["top"]]
        cambios = [
            {"id": bid, "antes": bid, "despues": alt_ids[i] if i < len(alt_ids) else None}
            for i, bid in enumerate(base_ids)
            if i >= len(alt_ids) or alt_ids[i] != bid
        ]
        return {
            "ok": True,
            "pesos_base": base.to_dict(),
            "pesos_alternativos": nuevos.to_dict(),
            "top_base": base_ids,
            "top_alternativo": alt_ids,
            "cambios_de_orden": cambios,
            "se_mantiene_top1": bool(base_ids) and bool(alt_ids) and base_ids[0] == alt_ids[0],
            "nota": ("Ejercicio de sensibilidad: muestra cuánto dependen las recomendaciones de "
                     "los pesos elegidos. No es una validación de calidad."),
        }

    def registrar_evento_juego(self, session: Session, intereses: list[str],
                               carrera_elegida: str | None = None,
                               mision: str | None = None) -> dict:
        conocidos, desconocidos = self._separar_intereses(intereses)
        nuevos = session.profile.add_interests(conocidos, source="juego")
        evento = {
            "intereses": conocidos,
            "intereses_ignorados": desconocidos,
            "carrera_elegida": carrera_elegida,
            "mision": mision,
        }
        session.eventos_juego.append(evento)
        return {
            "ok": True,
            "evento": evento,
            "intereses_juego_agregados": nuevos,
            "nota": ("Los intereses del juego son evidencia exploratoria y se reportan con "
                     "origen separado de lo declarado en conversación."),
            "perfil": session.profile.to_dict(),
        }

    def presentar_respuesta(self, session: Session, mensaje: str,
                            carreras: list[dict] | None = None,
                            pregunta: str | None = None) -> dict:
        """Contrato estructurado: el LLM aporta ids y evidencias; el motor, los datos.

        No inventa texto nuevo: valida que cada id exista, que la evidencia
        declarada esté disponible en el cálculo real y devuelve los valores
        canónicos (nombre, afinidad, costos, duración, viabilidad) para que el
        backend los escriba. Un id inventado se descarta con advertencia.
        """
        ranking = {x["id"]: x for x in
                   self.engine.rank(session.profile, top_k=len(self.catalog.careers))["ranking"]}
        filas: list[dict] = []
        advertencias: list[str] = []
        for referencia in carreras or []:
            cid = str((referencia or {}).get("id") or "").strip().upper()
            if not cid:
                continue
            fila = ranking.get(cid)
            pedidas = [e for e in ((referencia or {}).get("evidencia") or [])]
            invalidas = [e for e in pedidas if e not in EVIDENCIAS_AUTORIZADAS]
            if invalidas:
                advertencias.append(f"Evidencias no autorizadas en {cid}: {invalidas}.")
            if fila is None:
                if self.catalog.by_id(cid) is None:
                    advertencias.append(f"El id {cid} no existe en el catálogo; se ignoró.")
                else:
                    advertencias.append(f"{cid} no tiene evidencia de intereses suficiente; "
                                        "no se puede citar como recomendación.")
                continue
            disponibles = [k for k, v in fila["descomposicion"].items() if v.get("disponible")]
            disponibles.append("catalogo")
            if fila.get("viabilidad"):
                disponibles.append("viabilidad")
            no_soportadas = [e for e in pedidas
                             if e in EVIDENCIAS_AUTORIZADAS and e not in disponibles]
            if no_soportadas:
                advertencias.append(f"{cid} no tiene evidencia de {no_soportadas}; "
                                    "el texto no debe apoyarse en eso.")
            usadas = [e for e in pedidas if e in disponibles]
            filas.append({
                "id": fila["id"], "nombre": fila["nombre"], "tipo": fila["tipo"],
                "area": fila["area"], "puntaje_afinidad": fila["puntaje_afinidad"],
                "nivel_evidencia_intereses": fila["nivel_evidencia_intereses"],
                "intereses_coincidentes": fila["intereses_coincidentes"],
                "duracion_anios": fila["duracion_anios"],
                "pension_minima_ref": fila["pension_minima_ref"],
                "pension_maxima_ref": fila["pension_maxima_ref"],
                "viabilidad": fila["viabilidad"].get("categoria") if fila.get("viabilidad") else None,
                "requisitos": fila["requisitos"], "salidas_laborales": fila["salidas_laborales"],
                "evidencias_validas": usadas,
                "evidencias_no_disponibles": no_soportadas,
            })
        return {
            "ok": True,
            "tipo": "respuesta_estructurada",
            "mensaje": mensaje.strip(),
            "carreras": filas,
            "pregunta": (pregunta or "").strip() or None,
            "advertencias": advertencias,
            "nota": ("Los nombres, la afinidad, los costos y la duración se completan desde "
                     "el catálogo y el motor; el texto del modelo no los reemplaza."),
        }

    # -- despacho -----------------------------------------------------------
    def execute(self, session: Session, name: str, arguments: dict | None,
                contexto: dict | None = None) -> dict:
        """Ejecuta una herramienta con argumentos validados por Pydantic.

        `contexto` aporta información que el modelo no debe decidir, como el texto
        que el estudiante escribió de verdad (filtro de confirmación).
        """
        if name not in TOOL_MODELS:
            return {"ok": False, "error": f"Herramienta desconocida: {name!r}",
                    "herramientas_disponibles": list(TOOL_MODELS)}
        try:
            args = TOOL_MODELS[name].model_validate(arguments or {})
        except ValidationError as exc:
            return {"ok": False, "error": "Argumentos inválidos",
                    "detalle": exc.errors(include_url=False)}
        datos = args.model_dump()
        try:
            if name == "actualizar_perfil":
                salida = self.actualizar_perfil(
                    session, texto_estudiante=(contexto or {}).get("texto_estudiante"),
                    **datos)
            elif name == "recomendar_carreras":
                salida = self.recomendar_carreras(session, **datos)
            elif name == "siguiente_pregunta":
                salida = self.siguiente_pregunta(session)
            elif name == "consultar_carrera":
                salida = self.consultar_carrera(session, **datos)
            elif name == "comparar_carreras":
                salida = self.comparar_carreras(session, **datos)
            elif name == "evaluar_costos":
                salida = self.evaluar_costos(session, **datos)
                monto = datos.get("presupuesto_mensual_soles")
                if monto is not None and salida.get("ok") and self._presupuesto_confirmado(
                        (contexto or {}).get("texto_estudiante"), float(monto)):
                    # El modelo suele llamar aquí en lugar de `actualizar_perfil`.
                    # Si el monto está en el texto del estudiante, se registra:
                    # las tarjetas del mismo turno ya usan ese presupuesto.
                    session.profile.presupuesto_mensual_soles = float(monto)
                    salida["presupuesto_registrado_en_perfil"] = float(monto)
            elif name == "analizar_sensibilidad":
                salida = self.analizar_sensibilidad(session, **datos)
            elif name == "presentar_respuesta":
                salida = self.presentar_respuesta(session, **datos)
            else:
                salida = self.registrar_evento_juego(session, **datos)
        except (DataValidationError, ValueError) as exc:
            salida = {"ok": False, "error": str(exc)}
        except Exception as exc:  # nunca romper el turno por una herramienta
            salida = {"ok": False, "error": f"Error interno en {name}: {exc}"}
        session.herramienta_llamadas.append(
            {"herramienta": name, "argumentos": datos, "ok": salida.get("ok")})
        return salida
