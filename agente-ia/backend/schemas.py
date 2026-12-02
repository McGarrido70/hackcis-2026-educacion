"""Esquemas HTTP (Pydantic v2) del backend del agente vocacional."""
from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    estado: str
    version: str
    proveedor_llm: dict[str, Any]
    carreras_en_catalogo: int
    perfiles_de_demo: int
    # Estado del contexto TLS: siempre `verificacion: activada`; `fuente` dice si
    # se usan las CAs del sistema (truststore) o las de Python.
    ssl: dict[str, Any] = Field(default_factory=dict)
    # True cuando la demo exige el código de acceso (RUMBO_DEMO_TOKEN).
    acceso_protegido: bool = False


class CareerCard(BaseModel):
    id: str
    nombre: str
    tipo: str
    area: str
    duracion_anios: float
    pension_minima_ref: float
    pension_maxima_ref: float
    requisitos: list[str]
    salidas_laborales: list[str]


class SessionCreate(BaseModel):
    session_id: str | None = Field(default=None, max_length=40)
    profile_id: str | None = Field(default=None, max_length=10,
                                   description="Perfil de demo del CSV (P01..P10).")


class ChatRequest(BaseModel):
    session_id: str | None = Field(default=None, max_length=40)
    message: str = Field(min_length=1, max_length=2000)
    profile_id: str | None = Field(default=None, max_length=10)


class ChatResponse(BaseModel):
    session_id: str
    respuesta: str
    recomendaciones: list[dict]
    pregunta_pendiente: dict | None
    herramienta_llamadas: list[dict]
    modo: str
    proveedor: str | None
    modelo: str | None
    error_llm: str | None
    nota_verificacion: str | None = None
    verificacion: dict[str, Any] | None = Field(
        default=None,
        description=("Auditoría de la verificación factual: qué inconsistencia se detectó "
                     "(`detectado`, `graves`) y cómo se corrigió (`correccion`). No se "
                     "muestra como aviso al estudiante; es material del modo jurado."))
    ajustes: list[dict[str, Any]] = Field(
        default_factory=list,
        description=("Cambios deterministas aplicados al perfil en este turno "
                     "(por ejemplo, el presupuesto escrito en el chat)."))
    respuesta_estructurada: bool = False
    tiempos_ms: dict[str, Any] = Field(default_factory=dict,
                                       description="Desglose de latencia del turno en milisegundos.")
    tokens: dict[str, int] = Field(default_factory=dict,
                                   description="Tokens informados por el proveedor (si los da).")
    peticiones_llm: list[dict] = Field(
        default_factory=list,
        description=("Auditoría por llamada: tokens estimados por parte (prompt, herramientas, "
                     "historial, perfil, mensaje, resultados) y tokens reales del proveedor."))
    tokens_por_llamada: list[int] = Field(
        default_factory=list, description="Tokens reales de cada llamada del turno.")
    cuota: dict[str, Any] | None = Field(
        default=None, description="Estado de cuota del proveedor (cabeceras x-ratelimit-*).")
    limite_cuota_s: dict[str, Any] | None = Field(
        default=None,
        description=("Tope de espera por cuota: `interactivo_s` (chat), `benchmark_s` "
                     "(corridas de banco) y `activo_s` (vigente en este turno)."))
    aviso_cuota: str | None = Field(
        default=None,
        description="Texto transparente cuando el turno se responde con el motor por cuota.")
    calidad_respuesta: dict[str, Any] = Field(
        default_factory=dict,
        description="Evaluación objetiva del mensaje (frases completas, pertinencia, reemplazo).")
    flujo: str = Field(default="bucle",
                       description="`rapido` (determinista + 1 llamada), `bucle`, `respaldo` o `seguridad`.")
    estado: dict



class GameEventRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=40)
    intereses: list[str] = Field(default_factory=list, max_length=10)
    carrera_elegida: str | None = Field(default=None, max_length=20)
    mision: str | None = Field(default=None, max_length=80)


class RecommendRequest(BaseModel):
    session_id: str | None = Field(default=None, max_length=40)
    profile_id: str | None = Field(default=None, max_length=10)
    top_k: int = Field(default=3, ge=1, le=10)


class CompareRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=40)
    career_ids: list[str] = Field(min_length=2, max_length=4)


class BudgetRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=40)
    presupuesto_mensual_soles: float = Field(ge=0, le=100_000)


class SensitivityRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=40)
    intereses_peso: float | None = Field(default=None, ge=0, le=1)
    academico_peso: float | None = Field(default=None, ge=0, le=1)
    fortalezas_peso: float | None = Field(default=None, ge=0, le=1)
    preferencias_peso: float | None = Field(default=None, ge=0, le=1)
    top_k: int = Field(default=3, ge=1, le=10)


class ErrorResponse(BaseModel):
    detalle: str
