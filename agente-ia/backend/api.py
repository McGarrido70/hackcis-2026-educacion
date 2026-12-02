"""API FastAPI del agente vocacional (HACK[CIS] UNI 2026).

Todas las cifras provienen del motor determinista; el LLM solo conversa.
La interfaz web (`frontend/`) se sirve en `/` y usa exactamente estos endpoints.
Ejecutar:  python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
"""
from __future__ import annotations

import os
import secrets
import threading
import time
from collections import deque
from dataclasses import dataclass
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from agent.agent import get_agent
from agent.http_client import info_ssl
from recommender.affordability import evaluar_viabilidad
from recommender.preprocessing import DataValidationError

from .schemas import (
    BudgetRequest, CareerCard, ChatRequest, ChatResponse, CompareRequest,
    GameEventRequest, HealthResponse, RecommendRequest, SensitivityRequest,
    SessionCreate,
)

FRONTEND_DIR = Path(__file__).resolve().parents[1] / "frontend"

# ---------------------------------------------------------------------------
# Configuración de seguridad: se carga UNA vez, ANTES de crear la app y de
# registrar los middleware. Todas las variables se leen aquí (no dentro de los
# middleware), así el orden de importación no cambia el comportamiento.
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class Seguridad:
    """Parámetros de seguridad de la demo (token, CORS y límite de solicitudes)."""

    token_demo: str = ""
    origenes: tuple[str, ...] = ("*",)
    limite_peticiones: int = 120
    ventana_s: float = 60.0


def _entero(valor: str | None, defecto: int, minimo: int = 0) -> int:
    try:
        return max(minimo, int(str(valor).strip()))
    except (TypeError, ValueError):
        return defecto


def _decimal(valor: str | None, defecto: float, minimo: float = 1.0) -> float:
    try:
        return max(minimo, float(str(valor).strip()))
    except (TypeError, ValueError):
        return defecto


def _origenes_permitidos() -> list[str]:
    """Orígenes CORS declarados en RUMBO_CORS_ORIGINS (o abierto por defecto)."""
    crudo = (os.getenv("RUMBO_CORS_ORIGINS") or "*").strip()
    if not crudo or crudo == "*":
        return ["*"]
    return [origen.strip() for origen in crudo.split(",") if origen.strip()]


def _cargar_seguridad() -> Seguridad:
    """Lee la configuración del entorno (se llama al importar, antes de la app).

    CORS: el videojuego puede correr en otro puerto. En la demo pública se
    restringe con RUMBO_CORS_ORIGINS="https://mi-demo.example" (lista separada
    por comas). Sin variable se mantiene abierto para no romper la integración.
    Token: si RUMBO_DEMO_TOKEN está definida, los endpoints de la API exigen la
    cabecera `X-Rumbo-Token`; la página, los assets, `/docs` y `/health` quedan
    públicos para que el evaluador pueda entrar.
    Límite: RUMBO_RATE_LIMIT solicitudes por cliente cada RUMBO_RATE_VENTANA_S
    segundos (0 desactiva el límite). Protege la cuota gratuita de Groq.
    """
    return Seguridad(
        token_demo=(os.getenv("RUMBO_DEMO_TOKEN") or "").strip(),
        origenes=tuple(_origenes_permitidos()),
        limite_peticiones=_entero(os.getenv("RUMBO_RATE_LIMIT"), 120),
        ventana_s=_decimal(os.getenv("RUMBO_RATE_VENTANA_S"), 60.0),
    )


class LimitadorPeticiones:
    """Ventana deslizante en memoria por cliente (thread-safe y acotada).

    No es un sistema de cuotas distribuido: la demo corre en un solo proceso.
    Su objetivo es evitar que un bucle o un script agoten la cuota gratuita del
    proveedor del modelo.
    """

    def __init__(self, maximo_clientes: int = 2048):
        self.maximo_clientes = maximo_clientes
        self._marcas: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def permitir(self, clave: str, limite: int, ventana_s: float) -> float:
        """Registra la solicitud. Devuelve 0 si pasa o los segundos de espera."""
        if limite <= 0:
            return 0.0
        ahora = time.monotonic()
        with self._lock:
            marcas = self._marcas.get(clave)
            if marcas is None:
                if len(self._marcas) >= self.maximo_clientes:
                    self._marcas.pop(next(iter(self._marcas)))
                marcas = deque()
                self._marcas[clave] = marcas
            while marcas and ahora - marcas[0] > ventana_s:
                marcas.popleft()
            if len(marcas) >= limite:
                return max(0.0, ventana_s - (ahora - marcas[0]))
            marcas.append(ahora)
            return 0.0

    def reiniciar(self) -> None:
        with self._lock:
            self._marcas.clear()


def _cliente(request: Request) -> str:
    """Identificador del cliente para el límite (IP; admite proxy delante)."""
    reenviado = request.headers.get("x-forwarded-for", "")
    if reenviado:
        return reenviado.split(",")[0].strip()
    return request.client.host if request.client else "desconocido"


SEGURIDAD = _cargar_seguridad()
LIMITADOR = LimitadorPeticiones()
# Compatibilidad con el resto del módulo y con la configuración documentada.
TOKEN_DEMO = SEGURIDAD.token_demo
RUTAS_PUBLICAS = {"/", "/health", "/docs", "/redoc", "/openapi.json", "/favicon.ico"}

app = FastAPI(
    title="Rumbo — Agente Vocacional Explicable",
    description=("Recomendador híbrido explicable sobre el catálogo Manantial. "
                 "Los puntajes los calcula el motor determinista; el LLM solo elige "
                 "herramientas y explica."),
    version="1.0.0",
)
# La configuración viaja en el estado de la app: los middleware la leen de ahí y
# las pruebas pueden sustituirla sin tocar el entorno del proceso.
app.state.seguridad = SEGURIDAD
app.state.limitador = LIMITADOR


def _es_publica(ruta: str) -> bool:
    return ruta in RUTAS_PUBLICAS or ruta.startswith("/static/")


@app.middleware("http")
async def _proteger_demo(request: Request, call_next):
    """Límite de solicitudes + token de demo, en ese orden.

    Se aplica solo a los endpoints de la API (la página, los assets, `/health` y
    `/docs` quedan libres) para que el evaluador pueda entrar y medir.
    """
    if not _es_publica(request.url.path):
        cfg = getattr(request.app.state, "seguridad", SEGURIDAD)
        limitador = getattr(request.app.state, "limitador", LIMITADOR)
        espera = limitador.permitir(_cliente(request), cfg.limite_peticiones, cfg.ventana_s)
        if espera > 0:
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(int(espera) + 1)},
                content={"detail": ("Demasiadas solicitudes en poco tiempo. Espera unos "
                                    "segundos y vuelve a intentarlo: el límite protege la "
                                    "cuota del modelo de lenguaje.")},
            )
        if TOKEN_DEMO or cfg.token_demo:
            # `TOKEN_DEMO` es la misma configuración cargada al importar; se
            # consulta primero para que las pruebas puedan activarlo sin tocar
            # el entorno del proceso.
            esperado = TOKEN_DEMO or cfg.token_demo
            recibido = request.headers.get("X-Rumbo-Token", "")
            if not secrets.compare_digest(recibido, esperado):
                return JSONResponse(
                    status_code=401,
                    content={"detail": "Acceso restringido: falta el código de la demostración "
                                       "(cabecera X-Rumbo-Token)."},
                )
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=list(SEGURIDAD.origenes),
    allow_methods=["*"],
    allow_headers=["*"],
)

if FRONTEND_DIR.is_dir():
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/", include_in_schema=False)
def inicio() -> FileResponse:
    """Interfaz web de Rumbo (independiente del videojuego)."""
    indice = FRONTEND_DIR / "index.html"
    if not indice.is_file():
        raise HTTPException(status_code=404, detail="La interfaz web no está instalada.")
    return FileResponse(indice, media_type="text/html; charset=utf-8")



def _sesion(session_id: str):
    agente = get_agent()
    sesion = agente.store.obtener(session_id)
    if sesion is None:
        raise HTTPException(status_code=404,
                            detail=f"Sesión {session_id!r} no encontrada. Crea una en POST /session.")
    return agente, sesion


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    agente = get_agent()
    return HealthResponse(
        estado="ok",
        version=app.version,
        proveedor_llm=agente.config.to_dict(),
        carreras_en_catalogo=len(agente.catalog.careers),
        perfiles_de_demo=len(agente.catalog.profiles),
        ssl=info_ssl(),
        acceso_protegido=bool(TOKEN_DEMO),
    )


@app.get("/careers", response_model=list[CareerCard])
def listar_carreras(area: str | None = None, tipo: str | None = None) -> list[CareerCard]:
    agente = get_agent()
    carreras = agente.catalog.careers
    if area:
        carreras = [c for c in carreras if c.area.lower() == area.lower()]
    if tipo:
        carreras = [c for c in carreras if c.tipo.lower() == tipo.lower()]
    return [CareerCard(**c.to_card()) for c in carreras]


@app.get("/careers/{career_id}")
def detalle_carrera(career_id: str) -> dict:
    agente = get_agent()
    carrera = agente.catalog.by_id(career_id)
    if carrera is None:
        raise HTTPException(status_code=404, detail=f"Carrera {career_id!r} no existe.")
    ficha = carrera.to_card()
    ficha["intereses_afines"] = sorted(carrera.intereses)
    ficha["cursos_relacionados"] = sorted(carrera.cursos)
    ficha["viabilidad_sin_presupuesto"] = evaluar_viabilidad(None, carrera)
    return ficha


@app.get("/profiles")
def listar_perfiles() -> list[dict]:
    """Perfiles de demostración del CSV (para probar la demo sin teclear todo)."""
    agente = get_agent()
    return [{"id": p.id, "intereses": sorted(p.intereses), "fortalezas": sorted(p.fortalezas)}
            for p in agente.catalog.profiles]


@app.post("/session")
def crear_sesion(body: SessionCreate) -> dict:
    agente = get_agent()
    try:
        sesion, creada = agente._obtener_sesion(body.session_id, body.profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"session_id": sesion.id, "creada": creada, "estado": agente._estado(sesion)}


@app.get("/session/{session_id}")
def estado_sesion(session_id: str) -> dict:
    agente, sesion = _sesion(session_id)
    return agente._estado(sesion)


@app.post("/session/{session_id}/reset")
def reiniciar_sesion(session_id: str) -> dict:
    agente = get_agent()
    return agente.reiniciar(session_id)


@app.post("/chat", response_model=ChatResponse)
def chat(body: ChatRequest) -> ChatResponse:
    agente = get_agent()
    try:
        salida = agente.chat(body.session_id, body.message, body.profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except DataValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return ChatResponse(**salida)


@app.post("/recommend")
def recomendar(body: RecommendRequest) -> dict:
    agente = get_agent()
    try:
        sesion, _ = agente._obtener_sesion(body.session_id, body.profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    salida = agente.toolbox.recomendar_carreras(sesion, top_k=body.top_k)
    salida["session_id"] = sesion.id
    return salida


@app.post("/compare")
def comparar(body: CompareRequest) -> dict:
    agente, sesion = _sesion(body.session_id)
    salida = agente.toolbox.comparar_carreras(sesion, body.career_ids)
    if not salida.get("ok"):
        raise HTTPException(status_code=404, detail=salida.get("error", "No se pudo comparar."))
    return salida


@app.post("/simulate-budget")
def simular_presupuesto(body: BudgetRequest) -> dict:
    agente, sesion = _sesion(body.session_id)
    salida = agente.toolbox.evaluar_costos(
        sesion, presupuesto_mensual_soles=body.presupuesto_mensual_soles)
    sesion.profile.presupuesto_mensual_soles = body.presupuesto_mensual_soles
    salida["afinidad_modificada"] = False
    salida["session_id"] = sesion.id
    return salida


@app.post("/sensitivity")
def sensibilidad(body: SensitivityRequest) -> dict:
    agente, sesion = _sesion(body.session_id)
    pesos = {k: v for k, v in body.model_dump().items() if k.endswith("_peso")}
    salida = agente.toolbox.analizar_sensibilidad(sesion, top_k=body.top_k, **pesos)
    if not salida.get("ok"):
        raise HTTPException(status_code=422, detail=salida.get("error", "Pesos inválidos."))
    return salida


@app.post("/game-event")
def evento_de_juego(body: GameEventRequest) -> dict:
    agente, sesion = _sesion(body.session_id)
    salida = agente.toolbox.registrar_evento_juego(
        sesion, intereses=body.intereses, carrera_elegida=body.carrera_elegida,
        mision=body.mision)
    salida["session_id"] = sesion.id
    salida["estado"] = agente._estado(sesion)
    return salida


@app.get("/tools")
def listar_herramientas() -> list[dict]:
    """Especificaciones de herramientas expuestas al LLM (transparencia)."""
    from agent.tools import TOOL_SPECS
    return [{"name": s["name"], "description": s["description"],
             "parameters": s["model"].model_json_schema()} for s in TOOL_SPECS]
