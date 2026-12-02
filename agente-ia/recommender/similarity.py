"""Similitud entre intereses del estudiante y etiquetas del catálogo.

Métodos implementados y comparables (Fase 3):
- ``exact``: coincidencia literal (baseline M0).
- ``jaccard``: Jaccard sobre conjuntos.
- ``cosine``: coseno sobre vectores binarios.
- ``tfidf``: TF-IDF de n-gramas de caracteres + coseno (captura morfología:
  "programar" ~ "programación" sin diccionarios).
- ``lexicon``: diccionario controlado de grupos semánticos (ver abajo).
- ``hybrid``: combinación ponderada y explicable de literal + léxico + carácter.

El léxico de grupos semánticos es una PROPUESTA METODOLÓGICA del equipo, no un
instrumento validado. Cada coincidencia no literal se marca como evidencia débil
y requiere revisión de un orientador humano antes de usarse con estudiantes
reales. Ver reports/methodology.md.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .preprocessing import Career, normalize

# ---------------------------------------------------------------------------
# Diccionario controlado de grupos semánticos (propuesta del equipo)
# ---------------------------------------------------------------------------
SEMANTIC_GROUPS: dict[str, set[str]] = {
    "tecnologia_digital": {
        "tecnología", "programar", "crear aplicaciones", "seguridad digital",
        "redes", "datos", "videojuegos", "videos",
    },
    "reparacion_tecnica": {
        "máquinas", "reparar equipos", "autos", "armar cosas", "circuitos",
        "robótica", "instalaciones", "trabajo manual de precisión",
    },
    "salud_cuidado": {
        "salud", "ayudar a personas", "escuchar", "alimentación", "deporte",
        "comunidad", "atender personas",
    },
    "social_legal": {
        "debatir", "justicia", "sociedad", "leer", "comunidad", "enseñar",
        "ayudar a personas", "contar historias",
    },
    "negocios_gestion": {
        "negocios", "organizar", "liderar", "emprender", "mejorar procesos",
        "analizar", "números", "orden",
    },
    "creatividad_diseno": {
        "dibujar", "diseño", "creatividad", "contar historias", "medios",
        "redes sociales", "cocinar", "música", "videos",
    },
    "ciencia_ambiente": {
        "investigar", "naturaleza", "medio ambiente", "datos", "analizar", "sociedad",
    },
    "movilidad_global": {
        "idiomas", "viajar", "atender personas", "contar historias",
    },
    "campo_construccion": {
        "trabajo de campo", "construcción", "naturaleza", "instalaciones", "máquinas",
    },
}

# Etiquetas que aparecen en perfiles pero no en el catálogo y su proyección.
EXTRA_LABEL_GROUPS: dict[str, set[str]] = {
    "videojuegos": {"tecnologia_digital", "creatividad_diseno"},
    "videos": {"creatividad_diseno"},
    "música": {"creatividad_diseno"},
    # "varias cosas" es ambigüedad explícita: NO se proyecta a ningún grupo.
    "varias cosas": set(),
}

# Fortalezas -> grupos de intereses que respaldan (propuesta, requiere validación).
STRENGTH_GROUPS: dict[str, set[str]] = {
    "lógica": {"tecnologia_digital", "negocios_gestion"},
    "cálculo": {"negocios_gestion", "ciencia_ambiente"},
    "creatividad": {"creatividad_diseno"},
    "comunicación visual": {"creatividad_diseno"},
    "empatía": {"salud_cuidado", "social_legal"},
    "sociabilidad": {"salud_cuidado", "social_legal", "movilidad_global"},
    "organización": {"negocios_gestion"},
    "iniciativa": {"negocios_gestion"},
    "trabajo manual": {"reparacion_tecnica"},
    "resolver problemas": {"tecnologia_digital", "reparacion_tecnica", "negocios_gestion"},
    "curiosidad": {"ciencia_ambiente", "tecnologia_digital"},
    "observación": {"ciencia_ambiente"},
    "argumentación": {"social_legal"},
    "redacción": {"social_legal"},
    "inglés": {"movilidad_global"},
    # "paciencia", "constancia", "responsabilidad": transversales, sin mapeo
    # defendible a carreras concretas -> se excluyen del cálculo (documentado).
}

GROUP_OF_LABEL: dict[str, set[str]] = {}
for _group, _labels in SEMANTIC_GROUPS.items():
    for _label in _labels:
        GROUP_OF_LABEL.setdefault(normalize(_label), set()).add(_group)
for _label, _groups in EXTRA_LABEL_GROUPS.items():
    GROUP_OF_LABEL.setdefault(normalize(_label), set()).update(_groups)


def label_groups(label: str) -> set[str]:
    return GROUP_OF_LABEL.get(normalize(label), set())


def groups_for_labels(labels) -> set[str]:
    out: set[str] = set()
    for label in labels:
        out |= label_groups(label)
    return out


def strength_groups(strengths) -> set[str]:
    out: set[str] = set()
    for s in strengths:
        out |= STRENGTH_GROUPS.get(normalize(s), set())
    return out


def label_similarity(a: str, b: str) -> float:
    """Similitud léxica simple entre dos etiquetas normalizadas."""
    a, b = normalize(a), normalize(b)
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    if a in b or b in a:
        return 0.8
    prefix = 0
    for ca, cb in zip(a, b):
        if ca != cb:
            break
        prefix += 1
    return 0.5 if prefix >= 5 else 0.0


@dataclass
class InterestEvidence:
    score: float
    exact: list[str] = field(default_factory=list)
    lexical: list[str] = field(default_factory=list)
    group_matches: list[dict] = field(default_factory=list)
    char_cosine: float = 0.0
    has_evidence: bool = False
    method: str = "hybrid"

    def to_dict(self) -> dict:
        return {
            "metodo": self.method,
            "score": round(self.score, 4),
            "coincidencias_literales": sorted(self.exact),
            "coincidencias_lexicas": sorted(self.lexical),
            "coincidencias_por_grupo_semantico": self.group_matches,
            "similitud_caracteres": round(self.char_cosine, 4),
            "tiene_evidencia": self.has_evidence,
        }


class CharTfidf:
    """TF-IDF de n-gramas de caracteres sobre las etiquetas de interés."""

    def __init__(self, careers: list[Career]):
        self.careers = careers
        docs = [" . ".join(sorted(c.intereses)) for c in careers]
        self.vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5),
                                          sublinear_tf=True)
        self.matrix = self.vectorizer.fit_transform(docs)

    def scores(self, interests: set[str]) -> np.ndarray:
        if not interests:
            return np.zeros(len(self.careers))
        query = self.vectorizer.transform([" . ".join(sorted(interests))])
        return cosine_similarity(query, self.matrix)[0]


def jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def cosine_binary(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / float(np.sqrt(len(a) * len(b)))


def interest_evidence(
    interests: set[str],
    career: Career,
    method: str = "hybrid",
    tfidf: CharTfidf | None = None,
    char_weight: float = 0.15,
    group_weight: float = 0.6,
) -> InterestEvidence:
    """Calcula evidencia de intereses para UNA carrera con el método pedido."""
    interests = {normalize(x) for x in interests if normalize(x)}
    if not interests:
        return InterestEvidence(score=0.0, method=method)

    exact = sorted(interests & set(career.intereses))
    ev = InterestEvidence(score=0.0, exact=exact, method=method)

    if method == "exact":
        ev.score = len(exact) / len(interests)
        ev.has_evidence = bool(exact)
        return ev

    if method in {"jaccard", "cosine"}:
        fn = jaccard if method == "jaccard" else cosine_binary
        ev.score = fn(interests, set(career.intereses))
        ev.has_evidence = bool(exact)
        return ev

    career_groups = groups_for_labels(career.intereses)
    for label in sorted(interests):
        if label in career.intereses:
            continue
        lexical_hit = max(((other, label_similarity(label, other)) for other in career.intereses),
                          key=lambda x: x[1], default=("", 0.0))
        if lexical_hit[1] >= 0.8:
            ev.lexical.append(label)
            continue
        shared = label_groups(label) & career_groups
        if shared:
            ev.group_matches.append({
                "etiqueta_estudiante": label,
                "grupos": sorted(shared),
                "etiquetas_carrera_en_grupo": sorted(
                    {o for o in career.intereses if label_groups(o) & shared}
                ),
            })

    if tfidf is not None:
        idx = next(i for i, c in enumerate(tfidf.careers) if c.id == career.id)
        ev.char_cosine = float(tfidf.scores(interests)[idx])

    if method == "lexicon":
        weighted = len(exact) + group_weight * len(ev.group_matches)
        ev.score = min(1.0, weighted / len(interests))
        ev.has_evidence = bool(exact or ev.group_matches)
        return ev

    if method == "tfidf":
        ev.score = ev.char_cosine
        ev.has_evidence = bool(exact or ev.lexical or ev.char_cosine >= 0.35)
        return ev

    if method != "hybrid":
        raise ValueError(f"Método de similitud desconocido: {method!r}")

    weighted = len(exact) + 0.8 * len(ev.lexical) + group_weight * len(ev.group_matches)
    lexical_recall = min(1.0, weighted / len(interests))
    ev.score = (1 - char_weight) * lexical_recall + char_weight * ev.char_cosine
    ev.has_evidence = bool(exact or ev.lexical or ev.group_matches)
    return ev
