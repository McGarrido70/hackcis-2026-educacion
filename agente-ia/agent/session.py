"""Sesiones aisladas en memoria: cada estudiante tiene su propio perfil.

No se persiste nada en disco ni se comparte perfil entre sesiones. El
almacenamiento es en memoria (suficiente para la demo) y con tope de sesiones
para evitar crecimiento sin límite.
"""
from __future__ import annotations

import threading
import uuid
from collections import OrderedDict
from dataclasses import dataclass, field
from datetime import datetime, timezone

from recommender.preprocessing import StudentProfile

MAX_SESIONES = 200
MAX_HISTORIAL = 40


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


@dataclass
class Session:
    id: str
    profile: StudentProfile
    creada: str = field(default_factory=_ahora)
    actualizada: str = field(default_factory=_ahora)
    historial: list[dict] = field(default_factory=list)
    pregunta_pendiente: dict | None = None
    ultimo_ranking: dict | None = None
    eventos_juego: list[dict] = field(default_factory=list)
    herramienta_llamadas: list[dict] = field(default_factory=list)
    avisos: list[str] = field(default_factory=list)
    # Naturaleza del presupuesto registrado: "exacto", "superior" (techo),
    # "inferior" (piso) o "rango". La UI debe escribir «hasta» cuando es un techo.
    presupuesto_tipo_limite: str | None = None

    def agregar_mensaje(self, role: str, content: str) -> None:
        self.historial.append({"role": role, "content": content, "ts": _ahora()})
        if len(self.historial) > MAX_HISTORIAL:
            del self.historial[:-MAX_HISTORIAL]
        self.actualizada = _ahora()

    def ultimos_mensajes(self, n: int = 10) -> list[dict]:
        return [{"role": m["role"], "content": m["content"]} for m in self.historial[-n:]]

    def estado_publico(self) -> dict:
        return {
            "session_id": self.id,
            "perfil": self.profile.to_dict(),
            "pregunta_pendiente": self.pregunta_pendiente,
            "eventos_juego": self.eventos_juego[-10:],
            "avisos": self.avisos[-5:],
            "creada": self.creada,
            "actualizada": self.actualizada,
        }


class SessionStore:
    """Almacén thread-safe con expulsión FIFO de la sesión más antigua."""

    def __init__(self, max_sesiones: int = MAX_SESIONES):
        self.max_sesiones = max_sesiones
        self._sesiones: OrderedDict[str, Session] = OrderedDict()
        self._lock = threading.Lock()

    def obtener(self, session_id: str) -> Session | None:
        with self._lock:
            sesion = self._sesiones.get(session_id)
            if sesion is not None:
                self._sesiones.move_to_end(session_id)
            return sesion

    def crear(self, session_id: str | None = None,
              profile: StudentProfile | None = None) -> Session:
        sid = session_id or uuid.uuid4().hex[:12]
        with self._lock:
            if sid in self._sesiones:
                return self._sesiones[sid]
            perfil = profile or StudentProfile()
            if perfil.id is None:
                perfil.id = sid
            sesion = Session(id=sid, profile=perfil)
            self._sesiones[sid] = sesion
            while len(self._sesiones) > self.max_sesiones:
                self._sesiones.popitem(last=False)
            return sesion

    def obtener_o_crear(self, session_id: str | None = None,
                        profile: StudentProfile | None = None) -> tuple[Session, bool]:
        if session_id:
            existente = self.obtener(session_id)
            if existente is not None:
                return existente, False
        return self.crear(session_id, profile), True

    def reiniciar(self, session_id: str) -> Session:
        with self._lock:
            self._sesiones.pop(session_id, None)
        return self.crear(session_id)

    def eliminar(self, session_id: str) -> bool:
        with self._lock:
            return self._sesiones.pop(session_id, None) is not None

    def __len__(self) -> int:
        with self._lock:
            return len(self._sesiones)
