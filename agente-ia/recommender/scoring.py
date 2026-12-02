"""Motor de afinidad vocacional: M0 (baseline), M1 (híbrido) y M2 (adaptativo).

Principio: aquí se calcula TODO número que ve el estudiante. El LLM solo
selecciona herramientas y explica. La afinidad se compone de criterios
comparables con pesos explícitos y renormalización documentada cuando falta
información; la viabilidad económica se mantiene aparte.
"""
from __future__ import annotations

from dataclasses import dataclass, field

from .affordability import evaluar_viabilidad
from .preprocessing import (
    GRADE_SCHEMES, Catalog, Career, StudentProfile, grade_value, normalize,
    normalize_ascii,
)
from .similarity import (
    CharTfidf, STRENGTH_GROUPS, groups_for_labels, interest_evidence,
    strength_groups,
)

COMPONENTES = ("intereses", "academico", "fortalezas", "preferencias")


@dataclass
class Weights:
    intereses: float = 0.55
    academico: float = 0.25
    fortalezas: float = 0.10
    preferencias: float = 0.10

    def validate(self) -> None:
        valores = [self.intereses, self.academico, self.fortalezas, self.preferencias]
        if any(v < 0 for v in valores):
            raise ValueError("Los pesos no pueden ser negativos.")
        if sum(valores) <= 0:
            raise ValueError("La suma de pesos debe ser mayor que cero.")

    def normalized(self) -> dict[str, float]:
        self.validate()
        total = sum([self.intereses, self.academico, self.fortalezas, self.preferencias])
        return {
            "intereses": self.intereses / total,
            "academico": self.academico / total,
            "fortalezas": self.fortalezas / total,
            "preferencias": self.preferencias / total,
        }

    def to_dict(self) -> dict:
        return {
            "configurado": {
                "intereses": self.intereses, "academico": self.academico,
                "fortalezas": self.fortalezas, "preferencias": self.preferencias,
            },
            "normalizado": {k: round(v, 4) for k, v in self.normalized().items()},
        }


@dataclass
class ModelConfig:
    nombre: str = "M1"
    similitud: str = "hybrid"          # exact | jaccard | cosine | tfidf | lexicon | hybrid
    pesos: Weights = field(default_factory=Weights)
    grade_scheme: str = "m0_uniforme"
    umbral_evidencia: float = 0.05     # score de intereses mínimo del candidato
    top_k: int = 3
    explicar: bool = True

    def __post_init__(self):
        if self.grade_scheme not in GRADE_SCHEMES:
            raise ValueError(f"Esquema de notas desconocido: {self.grade_scheme}")
        self.pesos.validate()
        if not 0 <= self.umbral_evidencia <= 1:
            raise ValueError("umbral_evidencia debe estar entre 0 y 1")


def m0_config() -> ModelConfig:
    """Baseline auditado: solo coincidencia literal y notas, 70/30."""
    return ModelConfig(nombre="M0", similitud="exact",
                       pesos=Weights(0.7, 0.3, 0.0, 0.0), umbral_evidencia=0.0)


def m1_config() -> ModelConfig:
    """Híbrido explicable: intereses (literal+léxico+carácter), notas, fortalezas y preferencias."""
    return ModelConfig(nombre="M1", similitud="hybrid",
                       pesos=Weights(0.55, 0.25, 0.10, 0.10), umbral_evidencia=0.05)


MODELOS = {"M0": m0_config, "M1": m1_config}


def parse_preferences(profile: StudentProfile) -> dict:
    """Interpreta preferencias declaradas en texto libre (reglas explícitas).

    Separación obligatoria de dos campos que el prototipo guarda por motivos
    distintos:

    - `preferencia` = lo que el estudiante **pide** (forma de estudio, duración,
      tipo de institución). Solo este texto puede activar preferencias que
      puntúan en el ranking.
    - `preocupacion` = lo que al estudiante le **preocupa** (costo, mudanza,
      presión familiar). Nunca se lee como preferencia: «que la universidad sea
      muy cara» expresa un temor al costo, no el deseo de ir a la universidad.
      Alimenta únicamente banderas de contexto (`publica_beca`, `cerca_casa`,
      `preocupacion_costo`) que no entran al componente de preferencias.

    Antes se concatenaban ambos textos y una preocupación económica activaba la
    preferencia universitaria (caso P01). Se documenta como heurística de
    lenguaje, no como inferencia clínica. Devuelve banderas que SOLO afectan el
    componente de preferencias (las que puntúan) o el contexto informativo.
    """
    texto_pref = normalize_ascii(profile.preferencia)
    texto_preoc = normalize_ascii(profile.preocupacion)
    texto_contexto = f"{texto_pref} {texto_preoc}"
    flags = {
        "carrera_corta": any(k in texto_pref for k in ("carrera corta", "corto", "pronto",
                                                       "trabajar pronto", "trabajar y estudiar")),
        "universidad": "universidad" in texto_pref or "universitaria" in texto_pref,
        "tecnico": any(k in texto_pref for k in ("tecnico", "programa tecnico", "tecnica")),
        # Banderas de contexto: se calculan sobre preferencia + preocupación,
        # pero NO puntúan en `componente_preferencias`.
        "cerca_casa": any(k in texto_contexto for k in ("cerca", "mudarse", "ciudad")),
        "publica_beca": any(k in texto_contexto for k in ("publica", "beca", "gratuit")),
        "no_sabe": any(k in texto_pref for k in ("no sabe", "todavia no", "varias cosas")),
        "preocupacion_costo": any(k in texto_preoc for k in ("cara", "caro", "costo", "pagar",
                                                             "pension", "dinero", "plata")),
    }
    if "universitario" in profile.preferencias_tipo:
        flags["universidad"] = True
    if "tecnico" in profile.preferencias_tipo:
        flags["tecnico"] = True
    return flags


def _texto_preferencia_explicito(profile: StudentProfile, flags: dict) -> bool:
    return bool(profile.preferencia) or bool(profile.preferencias_tipo) or any(
        flags[k] for k in ("carrera_corta", "universidad", "tecnico")
    )


class ScoringEngine:
    """Calcula rankings reproducibles. Sin estado mutable entre estudiantes."""

    def __init__(self, catalog: Catalog, config: ModelConfig | None = None):
        self.catalog = catalog
        self.config = config or m1_config()
        self._tfidf: CharTfidf | None = None

    # -- utilidades ---------------------------------------------------------
    @property
    def needs_tfidf(self) -> bool:
        return self.config.similitud in {"tfidf", "hybrid", "lexicon"}

    @property
    def tfidf(self) -> CharTfidf:
        if self._tfidf is None:
            self._tfidf = CharTfidf(self.catalog.careers)
        return self._tfidf

    # -- componentes --------------------------------------------------------
    def componente_academico(self, profile: StudentProfile, career: Career) -> dict:
        disponibles = []
        cursos = []
        for curso in career.cursos:
            nota = profile.nota(curso)
            valor = grade_value(profile, curso, self.config.grade_scheme) if nota else None
            cursos.append({"curso": curso, "nota": nota, "valor": valor})
            if valor is not None:
                disponibles.append(valor)
        cobertura = len(disponibles) / len(career.cursos) if career.cursos else 0.0
        score = sum(disponibles) / len(disponibles) if disponibles else None
        return {"score": score, "cobertura": cobertura, "cursos": cursos,
                "esquema_notas": self.config.grade_scheme}

    def componente_fortalezas(self, profile: StudentProfile, career: Career) -> dict:
        career_groups = groups_for_labels(career.intereses)
        mapeadas = {s: STRENGTH_GROUPS[s] for s in sorted(profile.fortalezas) if s in STRENGTH_GROUPS}
        if not mapeadas:
            return {"score": None, "coincidentes": [], "sin_mapeo": sorted(profile.fortalezas),
                    "nota": "Sin fortalezas con correspondencia defendible al catálogo."}
        grupos_estudiante = strength_groups(mapeadas)
        compartidos = grupos_estudiante & career_groups
        coincidentes = [s for s, g in mapeadas.items() if g & career_groups]
        score = len(compartidos) / len(grupos_estudiante) if grupos_estudiante else None
        return {"score": score, "coincidentes": coincidentes,
                "grupos_coincidentes": sorted(compartidos),
                "sin_mapeo": sorted(set(profile.fortalezas) - set(mapeadas))}

    def componente_preferencias(self, profile: StudentProfile, career: Career) -> dict:
        flags = parse_preferences(profile)
        criterios: list[float] = []
        consideradas: list[str] = []
        if flags["carrera_corta"]:
            criterios.append(1.0 if career.duracion_anios <= 3 else 0.0)
            consideradas.append("prefiere una carrera corta para trabajar pronto")
        tipo_pedido = flags["universidad"] and not flags["tecnico"]
        tipo_tecnico = flags["tecnico"] and not flags["universidad"]
        if tipo_pedido:
            criterios.append(1.0 if not career.es_tecnico else 0.0)
            consideradas.append("pidió formación universitaria")
        elif tipo_tecnico:
            criterios.append(1.0 if career.es_tecnico else 0.0)
            consideradas.append("pidió formación técnica")
        if not criterios:
            return {"score": None, "consideradas": [],
                    "nota": "Sin preferencias de tipo o duración verificables."}
        return {"score": sum(criterios) / len(criterios), "consideradas": consideradas,
                "flags": {k: v for k, v in flags.items() if v}}

    # -- afinidad -----------------------------------------------------------
    def _evaluar_carrera(self, profile: StudentProfile, career: Career) -> dict | None:
        # Regla determinista M2: si el estudiante rechazó TODAS las etiquetas de
        # interés de la carrera, la carrera deja de ser candidata. Un rechazo
        # parcial no elimina la carrera (se mantiene la evidencia restante).
        if career.intereses and set(career.intereses) <= set(profile.intereses_descartados):
            return None
        ev = interest_evidence(
            profile.intereses_para_ranking, career,
            method=self.config.similitud,
            tfidf=self.tfidf if self.needs_tfidf else None,
        )
        if not ev.has_evidence or ev.score < self.config.umbral_evidencia:
            return None

        academico = self.componente_academico(profile, career)
        fortalezas = self.componente_fortalezas(profile, career)
        preferencias = self.componente_preferencias(profile, career)
        componentes = {
            "intereses": ev.score,
            "academico": academico["score"],
            "fortalezas": fortalezas["score"],
            "preferencias": preferencias["score"],
        }
        pesos = self.config.pesos.normalized()
        disponibles = {k: v for k, v in componentes.items() if v is not None}
        suma_pesos = sum(pesos[k] for k in disponibles)
        afinidad = sum(pesos[k] * disponibles[k] for k in disponibles) / suma_pesos * 100

        descomposicion = {}
        for k in COMPONENTES:
            descomposicion[k] = {
                "valor": None if componentes[k] is None else round(componentes[k], 4),
                "peso_configurado": round(pesos[k], 4),
                "peso_efectivo": None if componentes[k] is None
                else round(pesos[k] / suma_pesos, 4),
                "aporte_puntos": None if componentes[k] is None
                else round(pesos[k] / suma_pesos * componentes[k] * 100, 4),
                "disponible": componentes[k] is not None,
            }

        intereses = profile.intereses_para_ranking
        no_cubiertos = sorted(set(career.intereses) - intereses)
        debil = (not ev.exact) and bool(ev.lexical or ev.group_matches)
        nivel = "fuerte" if ev.exact else ("moderada" if ev.lexical else "debil")
        para_fortalecer = [c["curso"] for c in academico["cursos"] if c["nota"] in {"B", "C"}]
        viabilidad = evaluar_viabilidad(profile.presupuesto_mensual_soles, career)

        return {
            "id": career.id,
            "nombre": career.nombre,
            "tipo": career.tipo,
            "area": career.area,
            "puntaje_afinidad": round(afinidad, 4),
            "es_probabilidad": False,
            "nivel_evidencia_intereses": nivel,
            "evidencia_semantica_debil": debil,
            "descomposicion": descomposicion,
            "intereses_coincidentes": sorted(ev.exact),
            "evidencia_intereses": ev.to_dict(),
            "cursos_relacionados": academico["cursos"],
            "notas_cobertura": round(academico["cobertura"], 4),
            "fortalezas_que_suman": fortalezas["coincidentes"],
            "preferencias_consideradas": preferencias["consideradas"],
            "duracion_anios": career.duracion_anios,
            "pension_minima_ref": career.costo_min,
            "pension_maxima_ref": career.costo_max,
            "viabilidad": viabilidad,
            "requisitos": list(career.requisitos),
            "salidas_laborales": list(career.salidas),
            "intereses_no_cubiertos": no_cubiertos,
            "para_explorar": [f"Explorar si te interesa «{x}»" for x in no_cubiertos[:3]],
            "para_fortalecer": [f"Reforzar {x}" for x in para_fortalecer],
            "informacion_faltante": profile.missing_info(),
            "advertencias": [
                "El puntaje de afinidad no es una probabilidad de éxito profesional.",
                "Los costos son referenciales y provienen del catálogo del patrocinador.",
            ] + (["Coincidencia solo por grupo semántico propuesto: requiere confirmación "
                  "del estudiante."] if ev.group_matches and not ev.exact else [])
              + (["Coincidencia por variante ortográfica (evidencia moderada): confirmar "
                  "la etiqueta con el estudiante."] if ev.lexical and not ev.exact
                 and not ev.group_matches else []),
        }

    def rank(self, profile: StudentProfile, top_k: int | None = None) -> dict:
        profile.validate()
        evaluados = []
        for career in self.catalog.careers:
            if career.id in profile.descartes:
                continue
            row = self._evaluar_carrera(profile, career)
            if row is not None:
                evaluados.append(row)
        evaluados.sort(key=lambda r: (-r["puntaje_afinidad"], r["id"]))

        # Empates: se agrupan TODAS las carreras con la misma afinidad exacta.
        # Antes solo se miraban los vecinos ±1, así que en un empate triple el
        # primero del grupo no informaba al tercero (evidencia incompleta).
        por_puntaje: dict[float, list[str]] = {}
        for row in evaluados:
            por_puntaje.setdefault(row["puntaje_afinidad"], []).append(row["id"])
        for row in evaluados:
            row["empate_con"] = [i for i in por_puntaje[row["puntaje_afinidad"]]
                                 if i != row["id"]]

        k = top_k or self.config.top_k
        return {
            "modelo": self.config.nombre,
            "similitud": self.config.similitud,
            "perfil_id": profile.id,
            "pesos": self.config.pesos.to_dict(),
            "esquema_notas": self.config.grade_scheme,
            "cantidad_candidatos": len(evaluados),
            "hay_tres_recomendaciones": len(evaluados) >= 3,
            "ranking": evaluados,
            "top": evaluados[:k],
            "nota_puntaje": "Afinidad relativa 0-100. No es probabilidad de éxito ni diagnóstico.",
        }

    def diagnostico(self, profile: StudentProfile) -> dict:
        r = self.rank(profile, top_k=5)
        top = r["top"]
        margen = None
        if len(top) >= 2:
            margen = round(top[0]["puntaje_afinidad"] - top[1]["puntaje_afinidad"], 4)
        return {
            "perfil_id": profile.id,
            "modelo": self.config.nombre,
            "cantidad_candidatos": r["cantidad_candidatos"],
            "hay_tres_recomendaciones": r["hay_tres_recomendaciones"],
            "empate_top1": bool(top) and bool(top[0].get("empate_con")),
            "margen_top1_top2": margen,
            "carreras_empatadas_top": [x["id"] for x in top if x.get("empate_con")][:5],
            "informacion_faltante": profile.missing_info(),
            "intereses_estudiante": sorted(profile.intereses),
        }

    def cards(self, profile: StudentProfile, top_k: int | None = None,
              ranking: dict | None = None) -> list[dict]:
        """Tarjetas para el videojuego: construidas desde el JSON del motor.

        `ranking` permite reutilizar un cálculo ya hecho en el mismo turno.

        Cada tarjeta declara `es_alternativa_exploratoria` cuando la coincidencia
        de intereses es solo por grupo semántico (no literal): son opciones para
        explorar con el estudiante, no recomendaciones con evidencia fuerte.
        """
        r = ranking or self.rank(profile, top_k=top_k)
        return [
            {
                "id": row["id"], "nombre": row["nombre"], "tipo": row["tipo"],
                "area": row["area"], "puntaje_afinidad": row["puntaje_afinidad"],
                "nivel_evidencia_intereses": row["nivel_evidencia_intereses"],
                "es_alternativa_exploratoria": bool(row.get("evidencia_semantica_debil")),
                "intereses_coincidentes": row["intereses_coincidentes"],
                "duracion_anios": row["duracion_anios"],
                "pension_minima_ref": row["pension_minima_ref"],
                "pension_maxima_ref": row["pension_maxima_ref"],
                "viabilidad": row["viabilidad"]["categoria"],
                "requisitos": row["requisitos"],
                "salidas_laborales": row["salidas_laborales"],
            }
            for row in r["top"]
        ]
