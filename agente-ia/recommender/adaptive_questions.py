"""Preguntas adaptativas (M2) con entropía de Shannon.

Heurística de EXPLORACIÓN, no un modelo probabilístico calibrado de vocación:
- Se asume un prior uniforme sobre las carreras candidatas (las del top actual).
- Cada pregunta divide ese conjunto (¿la carrera contiene la etiqueta?).
- La ganancia de información esperada es H(prior) - E[H(post)].
La ganancia solo sirve para elegir qué preguntar; no es una probabilidad de que
el estudiante elija una carrera.
"""
from __future__ import annotations

import math
import re
from dataclasses import dataclass

from .preprocessing import Catalog, StudentProfile, normalize, normalize_ascii
from .scoring import ScoringEngine

MAX_PREGUNTAS_DEFECTO = 5
MIN_GANANCIA_BITS = 0.05


# --------------------------------------------------------------------------
# Intereses expresados con palabras naturales
# --------------------------------------------------------------------------
# El estudiante no habla con las etiquetas del catálogo: dice «me gustaría
# aprender a programar» o «me interesa lo de las computadoras». Este léxico
# traduce esas formas a la etiqueta exacta del catálogo. Es una tabla de
# sinónimos, NO cambia ninguna fórmula: solo mejora la lectura del texto.
# La clave va normalizada (minúsculas, sin tildes); el valor es la etiqueta.
VARIANTES_INTERES: dict[str, str] = {
    # Informática, tecnología y oficios digitales
    "programacion": "programar",
    "programando": "programar",
    "codigo": "programar",
    "programacion web": "programar",
    "software": "programar",
    "aplicacion": "crear aplicaciones",
    "aplicaciones": "crear aplicaciones",
    "apps": "crear aplicaciones",
    "computacion": "tecnología",
    "computadora": "tecnología",
    "computadoras": "tecnología",
    "computadores": "tecnología",
    "informatica": "tecnología",
    "ciberseguridad": "seguridad digital",
    "red": "redes",
    # Diseño, arte y creatividad
    "disenar": "diseño",
    "diseno": "diseño",
    "pagina": "diseño",
    "paginas": "diseño",
    "páginas web": "diseño",
    "dibujo": "dibujar",
    "ilustracion": "dibujar",
    # Números, datos y análisis
    "matematica": "números",
    "matematicas": "números",
    "matematico": "números",
    "matematicos": "números",
    "calculo": "números",
    "estadistica": "datos",
    "analisis": "analizar",
    "analitica": "datos",
    # Personas, salud y sociedad
    "medicina": "salud",
    "enfermeria": "salud",
    "docencia": "enseñar",
    "ensenar": "enseñar",
    "derecho": "justicia",
    "leyes": "justicia",
    "ambiente": "medio ambiente",
    "ecologia": "medio ambiente",
    # Otros oficios y áreas
    "reparacion": "reparar equipos",
    "reparar": "reparar equipos",
    "maquinas": "máquinas",
    "circuito": "circuitos",
    "deportes": "deporte",
    "negocio": "negocios",
    "emprendimiento": "emprender",
    "idioma": "idiomas",
    "viajes": "viajar",
    "cocina": "cocinar",
    "lectura": "leer",
}

# Señales de que el interés se menciona para descartarlo, no para declararlo.
_NEGADORES = {"no", "nunca", "jamas", "tampoco", "nada"}
_RE_NEGACION = re.compile(
    r"\b(?:no\s+(?:me\s+)?(?:gusta|gustan|gustaria|interesa|interesan|interesaria|"
    r"llama|llaman|atrae|atraen|veo|quiero)|no\s+soporto|no\s+me\s+interesa|"
    r"odio|detesto|detestaria|aburre|aburren|nada\s+de)\b")
# Cortes de cláusula: una negación solo afecta a su propia cláusula.
_RE_CORTE = re.compile(r"[.;:,!?¡¿]|\bpero\b|\baunque\b|\bsino\b|\bmientras\b|\by\b")
# Dudas: el interés existe, pero el estudiante no lo afirma todavía.
_RE_DUDA = re.compile(
    r"\b(?:no\s+se\s+si|no\s+estoy\s+segur[oa]|no\s+tengo\s+claro|no\s+me\s+decido|"
    r"tal\s+vez|quizas|quiza|puede\s+que|creo\s+que|supongo\s+que|estoy\s+entre)\b")
# Dudas que NO declaran nada. «Creo que me gusta programar» es una afirmación con
# matiz; «quizás programar» no es una confirmación y debe quedar como interés
# pendiente, no entrar al ranking.
_RE_DUDA_FUERTE = re.compile(
    r"\b(?:no\s+se\s+si|no\s+estoy\s+segur[oa]|no\s+tengo\s+claro|no\s+me\s+decido|"
    r"tal\s+vez|quizas|quiza|puede\s+que|estoy\s+entre|dudo|dudando|"
    r"no\s+estoy\s+convencid[oa]|a\s+lo\s+mejor)\b")
# Preferencia de un TERCERO («mis padres quieren que estudie medicina»): el
# interés no es del estudiante, así que no puede alimentar su ranking. Solo se
# reconoce con sujeto explícito; «quiero estudiar medicina» sigue siendo propio.
_RE_TERCERO = re.compile(
    r"\b(?:mis?\s+(?:padres|madre|mama|papa|familia|hermanos?|hermanas?|abuelos?|"
    r"tios?|tias?|primos?|prima|profesor|profesora|psicologo|psicologa)|"
    r"mi\s+(?:mama|papa|madre|padre|hermano|hermana|abuela?|tio|tia|primo|prima|"
    r"profesor|profesora)|en\s+mi\s+casa|mi\s+familia|"
    r"me\s+(?:dicen|dice|recomiendan|recomienda|sugieren|sugiere|insisten|insiste))\b")


def _clausula_negada(clausula: str, posicion: int) -> bool:
    """True si antes del interés aparece una negación en la misma cláusula."""
    antes = clausula[:posicion]
    if _RE_NEGACION.search(antes):
        return True
    return any(palabra in _NEGADORES for palabra in re.findall(r"[a-z0-9]+", antes))


def _clausula_dudosa(clausula: str, posicion: int) -> bool:
    """True si antes del interés aparece una marca de duda en la misma cláusula."""
    return bool(_RE_DUDA.search(clausula[:posicion]))


def _clausula_duda_fuerte(clausula: str, posicion: int) -> bool:
    """True si la mención está condicionada por una duda («quizás programar»)."""
    return bool(_RE_DUDA_FUERTE.search(clausula[:posicion]))


def _clausula_tercero(clausula: str, posicion: int) -> bool:
    """True si la mención está atribuida a otra persona («mi mamá quiere que…»)."""
    return bool(_RE_TERCERO.search(clausula[:posicion]))


def _normalizar_texto(texto: str) -> str:
    # Preguntar no es declarar: los segmentos interrogativos («¿qué carreras hay
    # con matemática?») se descartan ANTES de buscar etiquetas. Así una consulta
    # informativa no se convierte en un interés que mueva el ranking.
    sin_preguntas = re.sub(r"¿[^?]*(?:\?|$)", " ", texto or "")
    # Se conservan los separadores de cláusula (,.;:!?) porque de ellos depende
    # que una negación no se extienda a toda la frase: «no me gusta programar,
    # ahora prefiero el diseño» son dos cláusulas, no una.
    limpio = re.sub(r"[^a-z0-9 ,.;:!?]", " ", normalize_ascii(sin_preguntas))
    return " ".join(limpio.split())


def _formas_por_etiqueta(etiquetas) -> dict[str, str]:
    """Etiqueta original por clave normalizada, conservando el orden recibido."""
    vocabulario: dict[str, str] = {}
    for etiqueta in etiquetas:
        clave = normalize_ascii(etiqueta).strip()
        if clave and clave not in vocabulario:
            vocabulario[clave] = etiqueta
    return vocabulario


def _formas_superficiales(vocabulario: dict[str, str]) -> dict[str, set[str]]:
    """Formas que activan cada etiqueta: la del catálogo y sus variantes."""
    formas: dict[str, set[str]] = {clave: {clave} for clave in vocabulario}
    for variante, destino in VARIANTES_INTERES.items():
        clave = normalize_ascii(destino).strip()
        if clave in formas:
            formas[clave].add(normalize_ascii(variante).strip())
    return formas


def _aparece(formas: set[str], clausula: str, descartar) -> bool:
    """¿Alguna forma aparece en la cláusula sin que `descartar` la descarte?"""
    for forma in formas:
        patron = r"(?<![a-z0-9])" + re.escape(forma) + r"s?(?![a-z0-9])"
        for coincidencia in re.finditer(patron, clausula):
            if not descartar(clausula, coincidencia.start()):
                return True
    return False


def _no_es_duda(clausula: str, posicion: int) -> bool:
    """Descarte del canal de dudas: solo se conserva una duda real.

    Devuelve True cuando la mención NO debe contarse como duda: negaciones
    («no me gusta programar») y preferencias de terceros no son dudas del
    estudiante.
    """
    if _clausula_tercero(clausula, posicion):
        return True
    if _clausula_duda_fuerte(clausula, posicion):
        return False
    return True


def _negada_sin_duda(clausula: str, posicion: int) -> bool:
    """True si la mención se niega de verdad (una duda no retira nada).

    «No sé si programar» no es una negación: el interés queda pendiente. Solo
    cuentan las negaciones explícitas («ya no me interesa programar»), y nunca
    las que se refieren a lo que otro quiere («mi mamá no quiere que programe»:
    eso no retira el interés del estudiante).
    """
    if _clausula_tercero(clausula, posicion) or _clausula_duda_fuerte(clausula, posicion):
        return False
    return _clausula_negada(clausula, posicion)


def _no_declarada(clausula: str, posicion: int) -> bool:
    """Descarte del canal de declaraciones: negación, duda o tercera persona."""
    return (_clausula_negada(clausula, posicion)
            or _clausula_duda_fuerte(clausula, posicion)
            or _clausula_tercero(clausula, posicion))


def etiquetas_en_texto(texto: str, etiquetas) -> list[str]:
    """Intereses DECLARADOS en el texto, ignorando tildes.

    Acepta la forma del catálogo, su plural simple en «s» y un conjunto acotado
    de variantes naturales (``VARIANTES_INTERES``), de modo que «me gustaría
    aprender a programar» active «programar» y «me interesa lo de las
    computadoras» active «tecnología».

    No todo lo que menciona una etiqueta es una declaración:

    - una negación la retira («no me gusta programar»), y solo afecta a su
      propia cláusula;
    - una duda fuerte no la declara («quizás programar», «no sé si programar»):
      va a :func:`etiquetas_dudosas`;
    - una preferencia de un tercero tampoco («mis padres quieren que estudie
      medicina»): va a :func:`etiquetas_de_terceros`;
    - una consulta informativa tampoco («¿qué carreras hay con matemática?»).

    Devuelve las etiquetas en su forma original del catálogo y en el orden
    recibido.
    """
    texto_norm = _normalizar_texto(texto)
    if not texto_norm:
        return []
    vocabulario = _formas_por_etiqueta(etiquetas)
    formas = _formas_superficiales(vocabulario)
    clausulas = [c.strip() for c in _RE_CORTE.split(texto_norm) if c.strip()]
    encontrados = []
    for clave, etiqueta in vocabulario.items():
        for clausula in clausulas:
            if _aparece(formas[clave], clausula, _no_declarada):
                encontrados.append(etiqueta)
                break
    return encontrados


def etiquetas_dudosas(texto: str, etiquetas) -> list[str]:
    """Intereses mencionados con duda, sin afirmarlos.

    «No sé si programar o armar redes» no declara nada: devuelve las etiquetas
    afectadas para registrarlas como *inferidas*. El perfil las mantiene fuera
    del ranking (`intereses_inferidos`) hasta que el estudiante las confirme.
    """
    texto_norm = _normalizar_texto(texto)
    if not texto_norm:
        return []
    vocabulario = _formas_por_etiqueta(etiquetas)
    formas = _formas_superficiales(vocabulario)
    clausulas = [c.strip() for c in _RE_CORTE.split(texto_norm) if c.strip()]
    firmes = set(etiquetas_en_texto(texto, etiquetas))
    dudosas = []
    for clave, etiqueta in vocabulario.items():
        if etiqueta in firmes:
            continue
        for clausula in clausulas:
            if _aparece(formas[clave], clausula, _no_es_duda):
                dudosas.append(etiqueta)
                break
    return dudosas


def etiquetas_negadas(texto: str, etiquetas) -> list[str]:
    """Intereses que el estudiante RETIRA («ya no me interesa programar»).

    Antes, una negación solo impedía volver a registrar el interés: si ya estaba
    declarado, seguía puntuando. Esta función devuelve las etiquetas que aparecen
    únicamente en cláusulas negadas, para que el perfil pueda retirarlas.

    No retira nada cuando la mención es una duda («no sé si programar») ni
    cuando la negación es de un tercero («mi papá no quiere que programe»): eso
    no es un descarte del estudiante.
    """
    texto_norm = _normalizar_texto(texto)
    if not texto_norm:
        return []
    vocabulario = _formas_por_etiqueta(etiquetas)
    formas = _formas_superficiales(vocabulario)
    clausulas = [c.strip() for c in _RE_CORTE.split(texto_norm) if c.strip()]
    afirmadas = set(etiquetas_en_texto(texto, etiquetas))
    negadas = []
    for clave, etiqueta in vocabulario.items():
        if etiqueta in afirmadas:
            continue
        for clausula in clausulas:
            if _aparece(formas[clave], clausula,
                        lambda c, p: not _negada_sin_duda(c, p)):
                negadas.append(etiqueta)
                break
    return negadas


def etiquetas_de_terceros(texto: str, etiquetas) -> list[str]:
    """Intereses atribuidos a otra persona («mis padres quieren que estudie…»).

    No son intereses del estudiante: se devuelven solo para dejar trazabilidad
    (aviso y `ajustes`) y nunca se escriben en el perfil. Una etiqueta que el
    estudiante también afirma por su cuenta se considera propia.
    """
    texto_norm = _normalizar_texto(texto)
    if not texto_norm:
        return []
    vocabulario = _formas_por_etiqueta(etiquetas)
    formas = _formas_superficiales(vocabulario)
    clausulas = [c.strip() for c in _RE_CORTE.split(texto_norm) if c.strip()]
    propias = set(etiquetas_en_texto(texto, etiquetas)) | set(
        etiquetas_negadas(texto, etiquetas))
    de_terceros = []
    for clave, etiqueta in vocabulario.items():
        if etiqueta in propias:
            continue
        for clausula in clausulas:
            if _aparece(formas[clave], clausula,
                        lambda c, p: not _clausula_tercero(c, p)):
                de_terceros.append(etiqueta)
                break
    return de_terceros


# ---------------------------------------------------------------------------
# Restricción económica expresada sin cifras
# ---------------------------------------------------------------------------
# «Solo puedo pagar el pasaje y poco más» no declara un monto: el sistema no
# debe inventarlo, pero tampoco perder el contexto económico. Se registra una
# etiqueta cualitativa, nunca un presupuesto numérico. No es una fórmula ni un
# umbral: es un léxico explícito que solo activa cuando hay palabras de dinero
# Y palabras de escasez en el mismo mensaje.
PALABRAS_DINERO = ("pagar", "pago", "pension", "presupuesto", "plata", "dinero",
                   "soles", "pasaje", "pasajes", "mensualidad", "costo", "costos",
                   "cuesta", "pago mensual", "matricula")
PALABRAS_ESCASEZ = ("solo", "sólo", "poco", "poca", "apenas", "justo", "ajustado",
                    "ajustada", "no me alcanza", "no alcanza", "no puedo pagar mucho",
                    "lo minimo", "lo mínimo", "nada mas", "nada más", "escasez",
                    "limitado", "limitada")


def detectar_restriccion_economica(texto: str) -> dict | None:
    """Etiqueta cualitativa del límite económico, sin inventar un monto.

    Devuelve ``{"nivel": "ajustada", "frase": <lo que dijo el estudiante>}`` o
    ``None``. Solo se activa con palabras de dinero y de escasez juntas, así que
    «me gusta el pasaje del videojuego» o «poco interés» no la activan.
    """
    limpio = normalize_ascii(texto or "")
    if not limpio.strip():
        return None
    if not any(p in limpio for p in PALABRAS_DINERO):
        return None
    if not any(p in limpio for p in PALABRAS_ESCASEZ):
        return None
    frase = " ".join((texto or "").split())[:160]
    return {"nivel": "ajustada", "frase": frase}

NO_SE = "no estoy seguro/a"
PREFIERO_NO = "prefiero no responder"
SI = "sí, me interesa"
NO = "no, no me interesa"
OPCIONES_INTERES = [SI, NO, "ambas opciones (depende de la actividad)", NO_SE, PREFIERO_NO]


def shannon_entropy(weights: list[float]) -> float:
    """Entropía de Shannon en bits para una distribución sobre candidatos."""
    total = sum(weights)
    if total <= 0:
        return 0.0
    return -sum((w / total) * math.log2(w / total) for w in weights if w > 0)


def expected_information_gain(sizes: list[int]) -> float:
    """Ganancia esperada de una partición de candidatos (prior uniforme).

    Prior: H = log2(n). Posterior: E[H] = sum (s/n) * log2(s).
    Ganancia = log2(n) - E[H]. Es una heurística de exploración.
    """
    total = sum(sizes)
    grupos = [s for s in sizes if s > 0]
    if total <= 1 or len(grupos) < 2:
        return 0.0
    esperado = sum((s / total) * math.log2(s) for s in grupos)
    return max(0.0, math.log2(total) - esperado)


def question_gain(candidate_ids: list[str], partition: list[list[str]]) -> float:
    """Ganancia de una pregunta sobre los candidatos actuales."""
    total = len(candidate_ids)
    if total == 0:
        return 0.0
    sizes = []
    asignados: set[str] = set()
    for bloque in partition:
        dentro = [c for c in bloque if c in candidate_ids and c not in asignados]
        asignados |= set(dentro)
        sizes.append(len(dentro))
    resto = total - len(asignados)
    if resto:
        sizes.append(resto)
    return expected_information_gain(sizes)


@dataclass
class Question:
    id: str
    tipo: str
    pregunta: str
    opciones: list[str]
    motivo: str
    ganancia_bits: float
    candidatos: list[str]
    permite_no_se: bool = True

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "tipo": self.tipo,
            "pregunta": self.pregunta,
            "opciones": self.opciones,
            "motivo": self.motivo,
            "ganancia_informacion_bits": round(self.ganancia_bits, 4),
            "candidatos_considerados": self.candidatos,
            "permite_no_se": self.permite_no_se,
            "base_metodologica": ("Heurística con prior uniforme sobre candidatos; "
                                  "no es una probabilidad calibrada de vocación."),
        }


class AdaptiveQuestionSelector:
    def __init__(self, catalog: Catalog, engine: ScoringEngine,
                 max_preguntas: int = MAX_PREGUNTAS_DEFECTO,
                 min_ganancia: float = MIN_GANANCIA_BITS,
                 n_candidatos: int = 8):
        self.catalog = catalog
        self.engine = engine
        self.max_preguntas = max_preguntas
        self.min_ganancia = min_ganancia
        self.n_candidatos = n_candidatos

    # -- estado -------------------------------------------------------------
    def diagnostic(self, profile: StudentProfile) -> dict:
        diag = self.engine.diagnostico(profile)
        diag["preguntas_realizadas"] = len(profile.preguntas_realizadas)
        diag["preguntas_restantes"] = max(0, self.max_preguntas - len(profile.preguntas_realizadas))
        diag["motivo_fin"] = self.termination_reason(profile, diag)
        return diag

    def termination_reason(self, profile: StudentProfile, diag: dict | None = None) -> str | None:
        diag = diag or self.engine.diagnostico(profile)
        if len(profile.preguntas_realizadas) >= self.max_preguntas:
            return "limite_de_preguntas"
        if not profile.intereses:
            return None
        if (diag["hay_tres_recomendaciones"] and not diag["empate_top1"]
                and (diag["margen_top1_top2"] or 0) >= 10
                and len(profile.preguntas_realizadas) >= 2):
            return "ranking_estable"
        if profile.respuestas_no_se >= 3:
            return "estudiante_no_brinda_mas_informacion"
        return None

    # -- preguntas ----------------------------------------------------------
    def _rows(self, profile: StudentProfile) -> list[dict]:
        return self.engine.rank(profile)["ranking"][: self.n_candidatos]

    def _open_question(self) -> Question:
        opciones = sorted({
            "programar", "dibujar", "investigar", "ayudar a personas", "organizar",
            "armar cosas", "redes sociales", "idiomas", "cocinar", "números",
            "medio ambiente", "deporte",
        })
        return Question(
            id="abierta:intereses",
            tipo="abierta",
            pregunta=("Cuéntame con tus palabras: ¿qué actividades disfrutas hacer y en cuáles "
                      "te sientes hábil? Puedes mencionar varias o decir que aún no lo sabes."),
            opciones=opciones,
            motivo="Falta información básica de intereses para generar candidatos.",
            ganancia_bits=0.0,
            candidatos=[],
            permite_no_se=True,
        )

    def _interest_questions(self, profile: StudentProfile, rows: list[dict]) -> list[Question]:
        ids = [r["id"] for r in rows]
        careers = {c.id: c for c in self.catalog.careers}
        ya = profile.intereses
        excluidas = set(profile.intereses_descartados)
        labels = sorted({
            label for cid in ids for label in careers[cid].intereses
            if label not in ya and label not in excluidas
        })
        preguntas = []
        for label in labels:
            dentro = [cid for cid in ids if label in careers[cid].intereses]
            fuera = [cid for cid in ids if label not in careers[cid].intereses]
            gain = question_gain(ids, [dentro, fuera])
            if gain <= 0 or len(dentro) in (0, len(ids)):
                continue
            preguntas.append(Question(
                id=f"interes:{label}",
                tipo="interes",
                pregunta=f"¿Te interesa «{label}» en tu día a día? "
                         f"(en clases, proyectos o actividades fuera del colegio)",
                opciones=OPCIONES_INTERES,
                motivo=(f"Divide a los candidatos actuales en {len(dentro)} que incluyen "
                        f"«{label}» y {len(fuera)} que no."),
                ganancia_bits=gain,
                candidatos=ids,
            ))
        return preguntas

    def _preference_question(self, profile: StudentProfile) -> Question | None:
        ids = [r["id"] for r in self._rows(profile)]
        if not profile.preferencias_tipo:
            return Question(
                id="preferencia:tipo",
                tipo="preferencia",
                pregunta=("¿Prefieres un camino universitario (5 a 7 años), un programa técnico "
                          "(3 años) o te gustaría comparar ambos?"),
                opciones=["universitario", "técnico", "ambos", "me da igual", NO_SE, PREFIERO_NO],
                motivo="Falta saber el tipo de formación preferido para comparar alternativas.",
                ganancia_bits=0.0,
                candidatos=ids,
            )
        if profile.presupuesto_mensual_soles is None:
            return Question(
                id="presupuesto:rango",
                tipo="presupuesto",
                pregunta=("¿Qué rango de pensión mensual podría asumir tu familia? "
                          "Es referencial y solo sirve para comparar viabilidad económica."),
                opciones=["menos de 500 soles", "entre 500 y 900", "entre 900 y 1500",
                          "más de 1500", NO_SE, PREFIERO_NO],
                motivo=("Sin presupuesto no se puede evaluar viabilidad económica "
                        "(no afecta la afinidad)."),
                ganancia_bits=0.0,
                candidatos=ids,
            )
        if "preferencia:duracion" not in profile.preguntas_realizadas:
            return Question(
                id="preferencia:duracion",
                tipo="preferencia",
                pregunta=("¿Te imaginas empezando a trabajar al terminar el colegio (3 años) o "
                          "prefieres una carrera más larga aunque tardes más en titularte?"),
                opciones=["trabajar pronto", "carrera larga", "ambas", NO_SE, PREFIERO_NO],
                motivo=("La preferencia de duración diferencia alternativas técnicas y "
                        "universitarias."),
                ganancia_bits=0.0,
                candidatos=ids,
            )
        return None

    def select(self, profile: StudentProfile) -> dict:
        """Devuelve la siguiente pregunta o el motivo para detenerse."""
        diag = self.diagnostic(profile)
        if diag["motivo_fin"]:
            return {"pregunta": None, "motivo_fin": diag["motivo_fin"], "diagnostico": diag}
        if not profile.intereses:
            return {"pregunta": self._open_question().to_dict(), "motivo_fin": None,
                    "diagnostico": diag}

        rows = self._rows(profile)
        preguntas = [q for q in self._interest_questions(profile, rows)
                     if q.id not in profile.preguntas_realizadas]
        preguntas.sort(key=lambda q: (-q.ganancia_bits, q.id))
        mejor = preguntas[0] if preguntas else None

        if mejor and (mejor.ganancia_bits >= 0.15 or not diag["hay_tres_recomendaciones"]
                      or diag["empate_top1"]):
            return {"pregunta": mejor.to_dict(), "motivo_fin": None, "diagnostico": diag}

        faltante = self._preference_question(profile)
        if faltante is not None and (mejor is None or mejor.ganancia_bits < self.min_ganancia):
            return {"pregunta": faltante.to_dict(), "motivo_fin": None, "diagnostico": diag}

        if mejor and mejor.ganancia_bits >= self.min_ganancia:
            return {"pregunta": mejor.to_dict(), "motivo_fin": None, "diagnostico": diag}

        motivo = ("no_hay_preguntas_con_ganancia_suficiente" if diag["hay_tres_recomendaciones"]
                  else "faltan_datos_y_no_hay_preguntas_utiles")
        return {"pregunta": None, "motivo_fin": motivo, "diagnostico": diag}


# ---------------------------------------------------------------------------
# Interpretación determinista de respuestas (el LLM puede proponer argumentos,
# pero esta función es la que decide qué se escribe en el perfil).
# ---------------------------------------------------------------------------
def classify_answer(text: str) -> str:
    t = normalize_ascii(text)
    if not t:
        return "desconocido"
    if "prefiero no" in t or "no quiero responder" in t or t == "paso":
        return "prefiero_no"
    if any(k in t for k in ("no estoy seguro", "no se", "todavia no",
                            "aun no", "no lo se", "nose", "no decido")):
        return "no_se"
    if any(k in t for k in ("ambas", "ambos", "los dos", "las dos", "depende",
                            "me gustan las dos", "me gustan los dos")):
        return "ambas"
    if "ninguna" in t or "ninguno" in t or t.startswith("no"):
        return "no"
    # Aviso: "si" como subcadena daba falsos positivos ("situación", "sigue");
    # por eso se exige límite de palabra y se descarta la negación explícita.
    afirmativas = re.search(r"\b(si|claro|obvio|definitivamente)\b", t)
    interesa = any(k in t for k in ("me interesa", "me gusta", "me encanta"))
    if not re.search(r"\bno\b", t) and (afirmativas or interesa):
        return "si"
    return "desconocido"


_RE_NUMERO = re.compile(r"\d[\d.,]*\d|\d")
_LIMITE_SUPERIOR = ("menos de", "hasta", "maximo", "no mas de", "como maximo",
                    "a lo sumo", "tope", "no pasar de", "no superar", "no llega a")
_LIMITE_INFERIOR = ("no menos de", "mas de", "minimo", "al menos", "desde",
                    "a partir de")


def normalizar_numero_es(token: str) -> float:
    """Convierte un número escrito en español/Perú a `float`.

    Reglas explícitas (no hay inferencia estadística):
    - Si aparecen «.» y «,» a la vez, el ÚLTIMO separador es el decimal y el
      otro es de miles: `"1.200,50"` -> 1200.5.
    - Con un solo tipo de separador, es decimal si le siguen una o dos cifras
      (`"800,50"` -> 800.5, `"800.50"` -> 800.5) y es de miles si le siguen
      exactamente tres cifras y el grupo anterior no es «0»
      (`"1.200"` -> 1200.0, `"1,200"` -> 1200.0).
    - Varios separadores iguales son de miles: `"1.200.000"` -> 1200000.0.

    Casos ambiguos documentados: `"800,500"` se lee como 800500 (miles), no
    como 800.5; la pregunta de presupuesto usa rangos de soles sin tres
    decimales, así que esa ambigüedad no se presenta en la demo.
    """
    t = token.strip()
    if not t:
        raise ValueError("número vacío")
    tiene_punto = "." in t
    tiene_coma = "," in t
    if tiene_punto and tiene_coma:
        decimal = "." if t.rfind(".") > t.rfind(",") else ","
        miles = "," if decimal == "." else "."
        return float(t.replace(miles, "").replace(decimal, "."))
    if tiene_coma:
        partes = t.split(",")
        if len(partes) == 1:
            return float(t)
        if len(partes) == 2 and len(partes[1]) == 3 and partes[0] not in {"", "0"}:
            return float("".join(partes))
        return float(t.replace(",", "."))
    if tiene_punto:
        partes = t.split(".")
        if len(partes) > 2:
            return float("".join(partes))
        if len(partes[1]) == 3 and partes[0] not in {"", "0"}:
            return float("".join(partes))
    return float(t)


def _numeros_en(texto: str) -> list[float]:
    return [normalizar_numero_es(m.group(0)) for m in _RE_NUMERO.finditer(texto)]


def parse_budget_answer_detallado(text: str) -> dict:
    """Interpreta la respuesta de presupuesto sin confundir cotas con montos.

    Devuelve siempre el mismo esquema:

    - `monto`: valor que se registra en el perfil (cota inferior conservadora
      del rango; el techo cuando el estudiante dice «menos de»).
    - `tipo_limite`: `"exacto"`, `"inferior"`, `"superior"` o `"rango"`.
      `"superior"` significa que el número es un TECHO declarado, no un monto
      exacto; quien lo muestre debe decir «hasta» y no «paga».
    - `cota_inferior` / `cota_superior`: extremos conocidos, o `None`.
    - `numeros`: todos los números reconocidos, ya normalizados.
    """
    t = normalize_ascii(text)
    vacio = {"monto": None, "tipo_limite": None, "cota_inferior": None,
             "cota_superior": None, "numeros": []}
    if classify_answer(text) in {"no_se", "prefiero_no"}:
        return vacio
    numeros = _numeros_en(t)
    if not numeros:
        return vacio
    if any(k in t for k in _LIMITE_INFERIOR):
        return {"monto": numeros[0], "tipo_limite": "inferior", "cota_inferior": numeros[0],
                "cota_superior": None, "numeros": numeros}
    if any(k in t for k in _LIMITE_SUPERIOR):
        return {"monto": numeros[0], "tipo_limite": "superior", "cota_inferior": None,
                "cota_superior": numeros[0], "numeros": numeros}
    if len(numeros) >= 2:
        bajo, alto = min(numeros), max(numeros)
        return {"monto": bajo, "tipo_limite": "rango", "cota_inferior": bajo,
                "cota_superior": alto, "numeros": numeros}
    return {"monto": numeros[0], "tipo_limite": "exacto", "cota_inferior": numeros[0],
            "cota_superior": numeros[0], "numeros": numeros}


def parse_budget_answer(text: str) -> float | None:
    """Monto de presupuesto que se registra en el perfil (o `None`).

    Cota inferior conservadora del rango declarado; si el estudiante fija un
    techo («menos de 800»), devuelve el techo y `parse_budget_answer_detallado`
    lo marca como `tipo_limite = "superior"`.
    """
    return parse_budget_answer_detallado(text)["monto"]


_RE_DINERO_ANTES = re.compile(
    r"(?:presupuesto|pagar|pago|puedo|destino|tope|gastar|dispongo|cuento con|"
    r"maximo|hasta|menos de|mas de|minimo|al menos|desde|plata|dinero|mensualidad|"
    r"mensual|al mes|por mes|aprox|aproximadamente|alrededor de)")
_RE_DINERO_DESPUES = re.compile(r"^\s*(?:soles|sol\b|s/|al mes|mensual|por mes|mensualidad)")
# Números que acompañan a una unidad que no es dinero («3 años», «5 carreras»).
_RE_NO_MONTO = re.compile(r"^\s*(?:anos|ano|horas|carreras|preguntas|cursos|veces|%|por ciento)")
# El estudiante repite el precio del catálogo («cuesta 350 soles») en lugar de
# declarar cuánto puede pagar: no se registra como presupuesto.
_RE_ECO_CATALOGO = re.compile(
    r"(?:cuesta|cuestan|pension|costo|costos|vale)\s*(?:es|son|de|referencial)?\s*$")
_RE_INGRESO_ESPERADO = re.compile(r"(?:ganar|ganare|sueldo|salario|ingreso)\s*(?:de|es|unos)?\s*$")
_LIMITE_SUPERIOR_RE = re.compile(r"(?:hasta|menos de|maximo|tope|no mas de|a lo sumo|"
                                 r"no pasar de|no superar)")
_LIMITE_INFERIOR_RE = re.compile(r"(?:mas de|minimo|al menos|desde|a partir de)")


def parse_budget_in_message(text: str) -> dict:
    """Detecta un presupuesto declarado en un mensaje libre del estudiante.

    Motivo: el presupuesto solo se guardaba si el LLM decidía llamar a
    `actualizar_perfil` con ese campo. Cuando escribía «mi presupuesto destino
    aprox 200 soles», el modelo podía llamar solo a `evaluar_costos` y el monto
    se perdía: las tarjetas seguían diciendo «información insuficiente».

    Reglas explícitas (no hay inferencia estadística):

    - el número debe tener contexto de dinero antes («presupuesto», «pagar»,
      «hasta», «aprox»…) o después («soles», «al mes», «mensual»);
    - se descartan unidades que no son dinero («3 años», «5 carreras»), ids del
      catálogo («C28») y montos fuera de 30–100 000 soles;
    - «hasta / menos de / máximo» marca un techo (`tipo_limite = "superior"`);
      «más de / mínimo / desde» marca un piso (`"inferior"`);
    - si el mensaje es una consulta o repite el precio del catálogo, no se
      registra nada (no se inventa un presupuesto que el estudiante no declaró).

    Devuelve el mismo esquema que `parse_budget_answer_detallado`.
    """
    vacio = {"monto": None, "tipo_limite": None, "cota_inferior": None,
             "cota_superior": None, "numeros": []}
    t = normalize_ascii(text)
    if not t or classify_answer(text) in {"no_se", "prefiero_no"}:
        return vacio
    for coincidencia in _RE_NUMERO.finditer(t):
        token = coincidencia.group(0)
        try:
            valor = normalizar_numero_es(token)
        except ValueError:
            continue
        if not 30 <= valor <= 100_000:
            continue
        if coincidencia.start() > 0 and t[coincidencia.start() - 1] == "c":
            continue  # identificador de carrera (C28), no un monto
        antes = t[max(0, coincidencia.start() - 40):coincidencia.start()]
        despues = t[coincidencia.end():coincidencia.end() + 16]
        if _RE_NO_MONTO.match(despues):
            continue
        if _RE_ECO_CATALOGO.search(antes) or _RE_INGRESO_ESPERADO.search(antes):
            continue
        contexto = (bool(_RE_DINERO_ANTES.search(antes))
                    or bool(_RE_DINERO_DESPUES.match(despues)))
        if not contexto:
            continue
        if parece_consulta(text) and not re.search(
                r"(?:presupuesto|pagar|pago|puedo)\b", antes):
            return vacio
        tipo_limite = "exacto"
        if _LIMITE_SUPERIOR_RE.search(antes):
            tipo_limite = "superior"
        elif _LIMITE_INFERIOR_RE.search(antes):
            tipo_limite = "inferior"
        return {"monto": valor, "tipo_limite": tipo_limite,
                "cota_inferior": None if tipo_limite == "superior" else valor,
                "cota_superior": valor if tipo_limite == "superior" else valor,
                "numeros": [valor]}
    return vacio


def parse_type_answer(text: str) -> set[str]:
    t = normalize_ascii(text)
    if classify_answer(text) in {"no_se", "prefiero_no"}:
        return set()
    tipos = set()
    if "universit" in t or "universidad" in t:
        tipos.add("universitario")
    if "tecnic" in t:
        tipos.add("tecnico")
    return tipos


_RE_ID_CARRERA = re.compile(r"\bc\d{2}\b")
_RE_INTERROGATIVO = re.compile(
    r"\b(cuanto|cuanta|cuantos|cuantas|que es|cual|cuales|donde|como es|"
    r"significa)\w*\b")
# Una interrogación puede abrir con otras palabras («¿qué carreras hay…?»):
# si el mensaje empieza por interrogativo y lleva signo de pregunta, es consulta.
_RE_INTERROGATIVO_INICIAL = re.compile(
    r"^[\s¿¡\"'«]*"
    r"(que|cual|cuales|cuanto|cuanta|cuantos|cuantas|como|donde|quien|quienes|"
    r"por que|para que|cuando)\b")
_RE_IMPERATIVO = re.compile(
    r"\b(hablame|dime|explicame|cuentame|muestrame|informacion|detalles|"
    r"requisitos|salidas)\w*\b")
_PALABRAS_MONTO = ("soles", "s/", "presupuesto", "pension", "pagar", "pago",
                   "pago mensual", "mensual", "al mes", "por mes", "mil")
_PALABRAS_DURACION = ("pronto", "larga", "corta", "anios", "anos", "cinco", "tres")


def parece_consulta(texto: str) -> bool:
    """True si el mensaje es una consulta (y no una respuesta a la pregunta).

    Se usa antes de interpretar una respuesta pendiente: una pregunta sobre una
    carrera o sobre un costo no debe registrarse como «no sé» ni consumir la
    pregunta adaptativa. Es una heurística léxica explícita, no un modelo.
    """
    t = normalize_ascii(texto)
    if not t.strip():
        return False
    if _RE_ID_CARRERA.search(t) or _RE_IMPERATIVO.search(t):
        return True
    interrogativo = bool(_RE_INTERROGATIVO.search(t)
                         or _RE_INTERROGATIVO_INICIAL.search(t))
    return interrogativo and ("?" in texto or "¿" in texto)


def _etiqueta_de_pregunta(question: dict) -> str:
    """Etiqueta de interés que pregunta un id ``interes:<etiqueta>``."""
    qid = str(question.get("id", ""))
    return normalize(qid.split(":", 1)[1]) if ":" in qid else ""


def _opcion_elegida(question: dict, answer: str) -> bool:
    """True si el mensaje es exactamente una de las opciones (botones)."""
    def limpiar(texto: str) -> str:
        return normalize_ascii(texto).strip().strip(".!").strip()

    limpio = limpiar(answer)
    return any(limpio == limpiar(opcion) for opcion in (question.get("opciones") or []) if opcion)


def es_respuesta_a_pregunta(question: dict | None, answer: str,
                            catalog: Catalog | None = None) -> bool:
    """Decide si el mensaje responde a la pregunta pendiente.

    Dos reglas, en este orden:

    1. Una opción elegida con los botones (el texto coincide con `opciones`) se
       aplica a esta pregunta.
    2. Con texto libre, el contenido tiene que corresponder a lo que la pregunta
       pide. Para una pregunta de interés, la etiqueta preguntada debe aparecer
       mencionada (afirmada, negada o dudosa) en el mensaje. Así:

       - «Me gusta programar» NO responde a «¿te interesa la construcción?»;
       - «No me gusta dibujar» NO rechaza la pregunta sobre programación;
       - «Sí, los códigos son lo mío» SÍ responde a la pregunta sobre programar
         (por su contenido, no por el «sí» inicial).

    Cuando el mensaje no responde, la pregunta **se conserva** y el mensaje se
    procesa como información nueva: `apply_answer` ni siquiera se llama.
    """
    if not question or not (answer or "").strip():
        return False
    if parece_consulta(answer):
        return False
    if _opcion_elegida(question, answer):
        return True
    tipo = question.get("tipo", "")
    clase = classify_answer(answer)
    limpio = normalize_ascii(answer).strip()
    generica = clase in {"si", "no", "ambas", "no_se", "prefiero_no"} \
        and len(limpio.split()) <= 6

    if tipo == "interes":
        if catalog is None:
            return clase in {"si", "no", "ambas", "no_se", "prefiero_no"}
        vocabulario = catalog.interest_vocabulary
        mencionadas = set(etiquetas_en_texto(answer, vocabulario))
        mencionadas |= set(etiquetas_negadas(answer, vocabulario))
        mencionadas |= set(etiquetas_dudosas(answer, vocabulario))
        if mencionadas:
            etiqueta = _etiqueta_de_pregunta(question)
            return bool(etiqueta) and normalize(etiqueta) in mencionadas
        # Sin ninguna etiqueta: solo vale una respuesta corta y genérica
        # («sí», «no sé», «ambas opciones»).
        return generica

    if catalog is not None and tipo in {"presupuesto", "preferencia"}:
        # Hablar de intereses es cambiar de tema, no responder el presupuesto.
        vocabulario = catalog.interest_vocabulary
        if (etiquetas_en_texto(answer, vocabulario)
                or etiquetas_negadas(answer, vocabulario)):
            return False

    if tipo == "presupuesto":
        detalle = parse_budget_answer_detallado(answer)
        if detalle["monto"] is None:
            return generica
        if any(p in limpio for p in _PALABRAS_MONTO):
            return True
        return len(limpio.split()) <= 6
    if tipo == "preferencia":
        if parse_type_answer(answer):
            return True
        if any(p in normalize(answer) for p in _PALABRAS_DURACION):
            return True
        return generica
    if tipo == "abierta":
        if catalog is None:
            return generica
        return bool(etiquetas_en_texto(answer, catalog.interest_vocabulary)) or generica
    return generica


def apply_answer(profile: StudentProfile, question: dict | None, answer: str,
                 catalog: Catalog | None = None) -> dict:
    """Aplica al perfil SOLO lo confirmado por la respuesta. Devuelve los cambios."""
    if not question:
        return {"aplicado": False, "motivo": "no habia pregunta pendiente", "cambios": {}}
    qid = question.get("id", "")
    tipo = question.get("tipo", "")
    clase = classify_answer(answer)
    cambios: dict = {"clase_respuesta": clase, "pregunta_id": qid}
    profile.preguntas_realizadas.append(qid)

    if clase == "prefiero_no":
        cambios["nota"] = "El estudiante prefirió no responder; no se modifica el perfil."
        return {"aplicado": False, "cambios": cambios}

    if tipo == "interes":
        etiqueta = normalize(qid.split(":", 1)[1]) if ":" in qid else ""
        # Lo que el estudiante dijo de verdad manda: si nombra otros intereses y
        # NO el de la pregunta, ese interés era una sugerencia del asistente y no
        # se le atribuye. Así una respuesta afirmativa genérica no «confirma» la
        # pregunta pendiente por accidente.
        mencionadas = (etiquetas_en_texto(answer, catalog.interest_vocabulary)
                       if catalog is not None else [])
        if clase in {"si", "ambas"}:
            if mencionadas and etiqueta and etiqueta not in mencionadas:
                nuevos = profile.add_interests(mencionadas, source="declarado")
                cambios["intereses_agregados"] = nuevos
                cambios["pregunta_no_respondida"] = True
                cambios["nota"] = ("El estudiante habló de otros intereses; se registraron "
                                   "esos y la pregunta queda pendiente.")
                return {"aplicado": False, "cambios": cambios}
            etiquetas = list(mencionadas)
            if etiqueta and etiqueta not in etiquetas:
                etiquetas.append(etiqueta)
            nuevos = profile.add_interests(etiquetas, source="declarado")
            cambios["intereses_agregados"] = nuevos
            if clase == "ambas":
                cambios["nota"] = "Respuesta ambigua: se registra como interés parcial."
        elif clase == "no":
            # Una negación retira lo que el estudiante negó. Si negó otra cosa
            # distinta de la etiqueta preguntada, la pregunta sigue pendiente y
            # no se marca como descartado el interés que nunca rechazó.
            negadas = (etiquetas_negadas(answer, catalog.interest_vocabulary)
                       if catalog is not None else [])
            if negadas and etiqueta and etiqueta not in negadas:
                retirados = profile.remove_interests(negadas)
                cambios["intereses_descartados"] = negadas
                if retirados:
                    cambios["intereses_retirados"] = retirados
                cambios["pregunta_no_respondida"] = True
                cambios["nota"] = ("El estudiante negó otros intereses; se retiran esos y "
                                   "la pregunta queda pendiente.")
                return {"aplicado": False, "cambios": cambios}
            if etiqueta:
                profile.intereses_descartados.add(etiqueta)
                cambios["intereses_descartados"] = [etiqueta]
                retirados = profile.remove_interests([etiqueta])
                if retirados:
                    cambios["intereses_retirados"] = retirados
        else:
            profile.respuestas_no_se += 1
            cambios["nota"] = "Sin información nueva; se evita repetir la pregunta."
        return {"aplicado": True, "cambios": cambios}

    if tipo == "preferencia":
        if qid.endswith("tipo"):
            tipos = parse_type_answer(answer)
            if clase == "ambas":
                tipos |= {"universitario", "tecnico"}
            profile.preferencias_tipo |= tipos
            cambios["preferencias_tipo"] = sorted(tipos)
            if clase == "ambas":
                cambios["nota"] = "Quiere comparar ambos caminos."
        elif qid.endswith("duracion"):
            texto = normalize(answer)
            if "pronto" in texto:
                profile.preferencia = (profile.preferencia + "; " if profile.preferencia else "") \
                    + "carrera corta para trabajar pronto"
                cambios["preferencia_registrada"] = "carrera corta"
            elif "larga" in texto:
                cambios["preferencia_registrada"] = "carrera larga (no cambia afinidad)"
            else:
                profile.respuestas_no_se += 1
        return {"aplicado": True, "cambios": cambios}

    if tipo == "presupuesto":
        detalle = parse_budget_answer_detallado(answer)
        presupuesto = detalle["monto"]
        if presupuesto is not None:
            profile.presupuesto_mensual_soles = presupuesto
            cambios["presupuesto_mensual_soles"] = presupuesto
            cambios["tipo_limite"] = detalle["tipo_limite"]
            cambios["cota_inferior_soles"] = detalle["cota_inferior"]
            cambios["cota_superior_soles"] = detalle["cota_superior"]
            notas_limite = {
                "superior": ("Techo declarado: el número es un máximo («hasta»), no un "
                             "monto exacto. Se registra como tope y no altera el ranking "
                             "de afinidad."),
                "inferior": ("Cota inferior declarada («más de»): el monto real es igual "
                             "o mayor. Se registra el mínimo y no altera el ranking de "
                             "afinidad."),
                "rango": ("Cota inferior conservadora del rango declarado (el rango "
                          "completo viaja en cota_inferior_soles/cota_superior_soles). "
                          "No altera el ranking de afinidad."),
                "exacto": ("Monto exacto declarado. No altera el ranking de afinidad."),
            }
            cambios["nota"] = notas_limite[detalle["tipo_limite"]]
        else:
            profile.respuestas_no_se += 1
        return {"aplicado": presupuesto is not None, "cambios": cambios}

    if tipo == "abierta":
        if catalog is None:
            return {"aplicado": False, "cambios": {"nota": "Sin catálogo para mapear etiquetas."}}
        encontrados = etiquetas_en_texto(answer, catalog.interest_vocabulary)
        cambios["etiquetas_sin_mapear"] = []
        if encontrados:
            profile.add_interests(encontrados, source="declarado")
            cambios["intereses_agregados"] = encontrados
        else:
            if clase in {"no_se", "prefiero_no"}:
                profile.respuestas_no_se += 1
            cambios["etiquetas_sin_mapear"].append(answer.strip()[:120])
        return {"aplicado": bool(encontrados), "cambios": cambios}

    return {"aplicado": False, "cambios": {**cambios, "nota": "Tipo de pregunta no reconocido."}}
