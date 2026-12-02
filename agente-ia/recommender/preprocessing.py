"""Carga, normalización y validación del catálogo Manantial.

Los CSV originales del patrocinador NO se modifican: se leen desde ``data/``
(copia idéntica) y todo el procesamiento es en memoria.

Decisiones de normalización documentadas en reports/eda.md:
- Unicode NFKC + casefold + colapso de espacios: evita que "Matemática" y
  "matemática " se traten como cursos distintos.
- Las etiquetas se separan por punto y coma.
- Las notas usan una codificación ordinal OPERATIVA (no psicométrica).
"""
from __future__ import annotations

import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DATA_DIR = ROOT / "data"

CAREERS_FILE = "manantial-carreras.csv"
PROFILES_FILE = "manantial-perfiles.csv"

# Codificaciones ordinales comparables entre sí. La primera es la del baseline
# M0. Las otras se usan SOLO en el análisis de sensibilidad (Fase 9).
GRADE_SCHEMES: dict[str, dict[str, float]] = {
    "m0_uniforme": {"AD": 1.0, "A": 2 / 3, "B": 1 / 3, "C": 0.0},
    "lineal": {"AD": 1.0, "A": 0.75, "B": 0.5, "C": 0.25},
    "estricta": {"AD": 1.0, "A": 0.6, "B": 0.2, "C": 0.0},
}
DEFAULT_GRADE_SCHEME = "m0_uniforme"

VALID_GRADES = ("AD", "A", "B", "C")


class DataValidationError(ValueError):
    """Datos inconsistentes en el catálogo o en un perfil."""


def normalize(text: object) -> str:
    """Normaliza un texto: NFKC, casefold y espacios colapsados."""
    if text is None:
        return ""
    s = unicodedata.normalize("NFKC", str(text))
    return " ".join(s.strip().casefold().split())


def normalize_ascii(text: object) -> str:
    """Como normalize, pero sin tildes: «Tecnología» -> «tecnologia».

    Se usa solo para comparar lo que escribe el estudiante contra el vocabulario
    del catálogo (los adolescentes suelen escribir sin tildes). Las etiquetas
    guardadas conservan su forma original con tilde.
    """
    base = unicodedata.normalize("NFD", normalize(text))
    return "".join(c for c in base if unicodedata.category(c) != "Mn")


def split_labels(text: object) -> list[str]:
    """Divide etiquetas separadas por ';' conservando el orden original."""
    if text is None:
        return []
    out: list[str] = []
    for raw in str(text).split(";"):
        label = normalize(raw)
        if label and label not in out:
            out.append(label)
    return out


def labels_set(text: object) -> set[str]:
    return set(split_labels(text))


@dataclass(frozen=True)
class Career:
    id: str
    nombre: str
    tipo: str
    area: str
    duracion_anios: int
    costo_min: float
    costo_max: float
    requisitos: tuple[str, ...]
    cursos: tuple[str, ...]
    intereses: frozenset[str]
    salidas: tuple[str, ...]

    @property
    def es_tecnico(self) -> bool:
        # OJO: se compara SIN tildes. Antes se usaba `normalize` (que conserva la
        # tilde), así que "Programa técnico" no contenía "tecnico" y este método
        # devolvía False para las 40 carreras: la preferencia por formación
        # técnica nunca discriminaba. Detectado en la auditoría estadística.
        return "tecnico" in normalize_ascii(self.tipo)

    @property
    def costo_min_cero(self) -> bool:
        """Costo mínimo 0 NO garantiza gratuidad: puede ser dato no registrado."""
        return self.costo_min == 0

    def to_card(self) -> dict:
        return {
            "id": self.id,
            "nombre": self.nombre,
            "tipo": self.tipo,
            "area": self.area,
            "duracion_anios": self.duracion_anios,
            "pension_minima_ref": self.costo_min,
            "pension_maxima_ref": self.costo_max,
            "requisitos": list(self.requisitos),
            "salidas_laborales": list(self.salidas),
        }


@dataclass
class StudentProfile:
    """Perfil construido solo con evidencia trazable.

    Los tres conjuntos de intereses mantienen procedencia separada:
    - declarados: el estudiante lo dijo explícitamente en la conversación/CSV.
    - juego: elegidos en el videojuego (evidencia exploratoria, no medición).
    - inferidos: deducidos de fortalezas o preferencias, PENDIENTES de confirmar.
    """

    id: str | None = None
    edad: int | None = None
    grado: str | None = None
    ciudad: str | None = None
    intereses_declarados: set[str] = field(default_factory=set)
    intereses_juego: set[str] = field(default_factory=set)
    intereses_inferidos: set[str] = field(default_factory=set)
    fortalezas: set[str] = field(default_factory=set)
    notas: dict[str, str] = field(default_factory=dict)
    presupuesto_mensual_soles: float | None = None
    preferencia: str = ""
    preocupacion: str = ""
    descartes: set[str] = field(default_factory=set)
    intereses_descartados: set[str] = field(default_factory=set)
    # Límite económico declarado SIN cifra («solo puedo pagar el pasaje y poco
    # más»). Es contexto cualitativo, no un presupuesto: nunca se usa como monto
    # en la viabilidad ni cambia el ranking. `presupuesto_mensual_soles` sigue
    # siendo el único campo numérico.
    restriccion_economica: str | None = None
    restriccion_economica_texto: str | None = None
    preguntas_realizadas: list[str] = field(default_factory=list)
    respuestas_no_se: int = 0
    preferencias_tipo: set[str] = field(default_factory=set)  # "tecnico"/"universitario"

    # --- Intereses -----------------------------------------------------------
    @property
    def intereses(self) -> set[str]:
        return set(self.intereses_declarados) | set(self.intereses_juego)

    @property
    def intereses_para_ranking(self) -> set[str]:
        """Los inferidos NO entran al ranking hasta que se confirmen."""
        return self.intereses

    def add_interests(self, labels: Iterable[str], source: str = "declarado") -> list[str]:
        nuevos = []
        for label in labels:
            label = normalize(label)
            if not label:
                continue
            target = {
                "declarado": self.intereses_declarados,
                "juego": self.intereses_juego,
                "inferido": self.intereses_inferidos,
            }[source]
            if label not in self.intereses:
                nuevos.append(label)
            target.add(label)
            if source == "declarado":
                # Una confirmación posterior anula el descarte: el estudiante se
                # desdijo y el interés vuelve a puntuar.
                self.intereses_descartados.discard(label)
        return nuevos

    def confirm_inferred(self) -> list[str]:
        confirmados = sorted(self.intereses_inferidos)
        self.intereses_declarados |= self.intereses_inferidos
        self.intereses_inferidos.clear()
        return confirmados

    def remove_interests(self, labels: Iterable[str]) -> list[str]:
        """Retira intereses ya registrados (el estudiante se desdice).

        Devuelve las etiquetas que estaban en el perfil. La etiqueta queda en
        `intereses_descartados` para no volver a preguntarla.
        """
        retirados = []
        for label in labels:
            label = normalize(label)
            if not label:
                continue
            if label in self.intereses or label in self.intereses_inferidos:
                retirados.append(label)
            self.intereses_declarados.discard(label)
            self.intereses_juego.discard(label)
            self.intereses_inferidos.discard(label)
            self.intereses_descartados.add(label)
        return retirados

    # --- Notas ---------------------------------------------------------------
    def nota(self, curso: str) -> str | None:
        curso_norm = normalize(curso)
        for key, value in self.notas.items():
            if normalize(key) == curso_norm:
                return value
        return None

    def validate(self) -> None:
        if self.presupuesto_mensual_soles is not None and self.presupuesto_mensual_soles < 0:
            raise DataValidationError("El presupuesto mensual no puede ser negativo.")
        for curso, nota in self.notas.items():
            if nota not in VALID_GRADES:
                raise DataValidationError(
                    f"Nota inválida {nota!r} para {curso!r}; se espera una de {VALID_GRADES}."
                )
        if self.edad is not None and not 10 <= int(self.edad) <= 25:
            raise DataValidationError("Edad fuera del rango de la demo (10-25).")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "edad": self.edad,
            "grado": self.grado,
            "ciudad": self.ciudad,
            "intereses": sorted(self.intereses),
            "intereses_declarados": sorted(self.intereses_declarados),
            "intereses_juego": sorted(self.intereses_juego),
            "intereses_inferidos_pendientes": sorted(self.intereses_inferidos),
            "fortalezas": sorted(self.fortalezas),
            "notas": dict(self.notas),
            "presupuesto_mensual_soles": self.presupuesto_mensual_soles,
            "restriccion_economica": self.restriccion_economica,
            "restriccion_economica_texto": self.restriccion_economica_texto,
            "preferencia": self.preferencia,
            "preocupacion": self.preocupacion,
            "descartes": sorted(self.descartes),
            "intereses_descartados": sorted(self.intereses_descartados),
            "preguntas_realizadas": list(self.preguntas_realizadas),
            "preferencias_tipo": sorted(self.preferencias_tipo),
            "respuestas_no_se": self.respuestas_no_se,
        }

    def missing_info(self) -> list[str]:
        faltantes = []
        if not self.intereses:
            faltantes.append("intereses")
        if not self.notas:
            faltantes.append("notas")
        if self.presupuesto_mensual_soles is None:
            faltantes.append("presupuesto_mensual_soles")
        if not self.preferencias_tipo and not self.preferencia:
            faltantes.append("preferencia_tipo_o_duracion")
        if not self.fortalezas:
            faltantes.append("fortalezas")
        return faltantes


@dataclass
class Catalog:
    careers: list[Career]
    profiles: list[StudentProfile]
    interest_vocabulary: list[str]
    strength_vocabulary: list[str]
    course_vocabulary: list[str]

    def by_id(self, career_id: str) -> Career | None:
        cid = normalize(career_id)
        return next((c for c in self.careers if normalize(c.id) == cid), None)

    def profile_by_id(self, profile_id: str) -> StudentProfile | None:
        pid = normalize(profile_id)
        return next((p for p in self.profiles if normalize(p.id or "") == pid), None)

    def areas(self) -> list[str]:
        return sorted({c.area for c in self.careers})

    def unknown_interest_labels(self, labels: Iterable[str]) -> list[str]:
        vocab = set(self.interest_vocabulary)
        return sorted({normalize(x) for x in labels if normalize(x) and normalize(x) not in vocab})


def _to_float(value: object, campo: str, career_id: str) -> float:
    if value is None or (isinstance(value, float) and pd.isna(value)) or str(value).strip() == "":
        raise DataValidationError(f"{career_id}: falta {campo}.")
    try:
        return float(str(value).strip())
    except ValueError as exc:
        raise DataValidationError(f"{career_id}: {campo}={value!r} no es numérico.") from exc
def load_careers(path: Path | str) -> list[Career]:
    df = pd.read_csv(path, dtype=str, encoding="utf-8-sig", keep_default_na=False)
    requeridas = {
        "id", "nombre", "tipo", "area", "duracion_anios", "pension_mensual_min_soles_ref",
        "pension_mensual_max_soles_ref", "requisitos", "cursos_relacionados",
        "intereses_afines", "salidas_laborales",
    }
    faltan = requeridas - set(df.columns)
    if faltan:
        raise DataValidationError(f"Faltan columnas en el catálogo: {sorted(faltan)}")
    careers: list[Career] = []
    vistos: set[str] = set()
    for _, row in df.iterrows():
        cid = str(row["id"]).strip()
        if not cid or cid in vistos:
            raise DataValidationError(f"Identificador de carrera duplicado o vacío: {cid!r}")
        vistos.add(cid)
        minimo = _to_float(row["pension_mensual_min_soles_ref"], "costo_min", cid)
        maximo = _to_float(row["pension_mensual_max_soles_ref"], "costo_max", cid)
        if minimo < 0 or maximo < 0:
            raise DataValidationError(f"{cid}: costos negativos.")
        if minimo > maximo:
            raise DataValidationError(f"{cid}: costo mínimo > costo máximo.")
        careers.append(
            Career(
                id=cid,
                nombre=str(row["nombre"]).strip(),
                tipo=str(row["tipo"]).strip(),
                area=str(row["area"]).strip(),
                duracion_anios=int(_to_float(row["duracion_anios"], "duracion_anios", cid)),
                costo_min=minimo,
                costo_max=maximo,
                requisitos=tuple(x.strip() for x in str(row["requisitos"]).split(";") if x.strip()),
                cursos=tuple(split_labels(row["cursos_relacionados"])),
                intereses=frozenset(split_labels(row["intereses_afines"])),
                salidas=tuple(x.strip() for x in str(row["salidas_laborales"]).split(";") if x.strip()),
            )
        )
    if not careers:
        raise DataValidationError("El catálogo está vacío.")
    return careers


def load_profiles(path: Path | str) -> list[StudentProfile]:
    df = pd.read_csv(path, dtype=str, encoding="utf-8-sig", keep_default_na=False)
    grade_cols = [c for c in df.columns if c.startswith("nota_")]
    if not grade_cols:
        raise DataValidationError("No se encontraron columnas de notas ('nota_*').")
    profiles: list[StudentProfile] = []
    for _, row in df.iterrows():
        presupuesto_raw = str(row.get("presupuesto_mensual_soles", "")).strip()
        presupuesto = float(presupuesto_raw) if presupuesto_raw else None
        edad_raw = str(row.get("edad", "")).strip()
        notas = {c[len("nota_"):]: str(row[c]).strip().upper() for c in grade_cols if str(row[c]).strip()}
        profile = StudentProfile(
            id=str(row["id"]).strip(),
            edad=int(edad_raw) if edad_raw else None,
            grado=str(row.get("grado", "")).strip() or None,
            ciudad=str(row.get("ciudad", "")).strip() or None,
            intereses_declarados=labels_set(row.get("intereses", "")),
            fortalezas=labels_set(row.get("fortalezas", "")),
            notas=notas,
            presupuesto_mensual_soles=presupuesto,
            preferencia=str(row.get("preferencia", "")).strip(),
            preocupacion=str(row.get("preocupacion", "")).strip(),
        )
        profile.validate()
        profiles.append(profile)
    if not profiles:
        raise DataValidationError("No hay perfiles en el archivo.")
    return profiles




def load_catalog(data_dir: Path | str | None = None) -> Catalog:
    base = Path(data_dir) if data_dir else DEFAULT_DATA_DIR
    careers = load_careers(base / CAREERS_FILE)
    profiles = load_profiles(base / PROFILES_FILE)
    return Catalog(
        careers=careers,
        profiles=profiles,
        interest_vocabulary=sorted({label for c in careers for label in c.intereses}),
        strength_vocabulary=sorted({s for p in profiles for s in p.fortalezas}),
        course_vocabulary=sorted({curso for c in careers for curso in c.cursos}),
    )


def audit_course_mapping(catalog: Catalog) -> list[dict]:
    """Comprueba que cada curso del catálogo tenga columna de nota en los perfiles.

    Detecta desalineaciones por acentos, mayúsculas o espacios.
    """
    report = []
    for curso in catalog.course_vocabulary:
        sin_nota = [p.id for p in catalog.profiles if p.nota(curso) is None]
        report.append({"curso": curso, "perfiles_sin_nota": sin_nota, "coincide": not sin_nota})
    return report


def grade_value(profile: StudentProfile, curso: str,
                scheme: str = DEFAULT_GRADE_SCHEME) -> float | None:
    nota = profile.nota(curso)
    if nota is None:
        return None
    return GRADE_SCHEMES[scheme].get(nota)
