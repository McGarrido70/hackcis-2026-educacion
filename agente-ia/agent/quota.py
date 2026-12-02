"""Control de cuota del proveedor (pensado para Groq, sirve para cualquier API).

Groq aplica los límites **por organización y por modelo**; las cabeceras
`x-ratelimit-*` son la única fuente fiable del estado real:

    x-ratelimit-limit-tokens / -remaining-tokens / -reset-tokens
    x-ratelimit-limit-requests / -remaining-requests / -reset-requests

Y el cuerpo del 429 trae el detalle exacto:

    Rate limit reached for model `X` in organization `org_...` on tokens per
    minute (TPM): Limit 8000, Used 5658, Requested 3166. Please try again in 6.18s.

Estrategia (nunca evade límites ni activa facturación):
1. Presupuesto preventivo: antes de enviar se estima el coste de la petición.
2. Si no cabe en la cuota restante, primero se intenta **compactar** el contexto
   (lo hace el agente) y, si el reinicio está cerca, se **espera** ese tiempo.
3. Si la espera supera el máximo razonable, se usa el **respaldo determinista**.
4. Ante un 429 se respeta `retry-after` / `x-ratelimit-reset-tokens` y nunca se
   reintenta de inmediato la misma petición sobredimensionada.

Referencia: https://console.groq.com/docs/rate-limits
"""
from __future__ import annotations

import re
import time
from dataclasses import dataclass, field
from typing import Any, Callable

_DURACION = re.compile(r"(?:(?P<m>[\d.]+)m)?(?:(?P<s>[\d.]+)s)?")
_LIMITE = re.compile(r"Limit\s+(?P<limite>\d+),\s*Used\s+(?P<usado>\d+),\s*"
                     r"Requested\s+(?P<solicitado>\d+)")
_REINTENTO = re.compile(r"try again in\s+(?P<valor>[\d.]+)\s*(?P<unidad>ms|s|m)")


def duracion_a_segundos(valor: Any) -> float | None:
    """Convierte '6.18s', '350ms', '1m2.5s' o un número a segundos."""
    if valor is None:
        return None
    if isinstance(valor, (int, float)):
        return float(valor)
    texto = str(valor).strip().lower()
    if not texto:
        return None
    if texto.endswith("ms"):
        try:
            return float(texto[:-2]) / 1000
        except ValueError:
            return None
    coincidencia = _DURACION.fullmatch(texto)
    if coincidencia is None:
        return None
    minutos = float(coincidencia.group("m") or 0)
    segundos = float(coincidencia.group("s") or 0)
    if not coincidencia.group("m") and not coincidencia.group("s"):
        return None
    return minutos * 60 + segundos


def _entero(valor: Any) -> int | None:
    try:
        return int(str(valor).strip())
    except (TypeError, ValueError):
        return None


@dataclass
class EstadoCuota:
    """Último estado conocido de la cuota (una entrada por modelo)."""

    limite_tokens: int | None = None
    restantes_tokens: int | None = None
    reset_tokens_s: float | None = None
    limite_peticiones: int | None = None
    restantes_peticiones: int | None = None
    reset_peticiones_s: float | None = None
    usado_en_429: int | None = None
    solicitado_en_429: int | None = None
    actualizado: float = 0.0

    def vigente(self, ahora: float) -> "EstadoCuota":
        """Aplica el reinicio de ventana si ya pasó (los límites son por minuto)."""
        if self.reset_tokens_s is not None and self.actualizado:
            if ahora - self.actualizado >= self.reset_tokens_s:
                # La ventana se reinició: se asume la cuota completa de nuevo.
                self.restantes_tokens = self.limite_tokens
                self.reset_tokens_s = None
        return self

    def to_dict(self) -> dict:
        return {
            "limite_tokens": self.limite_tokens,
            "restantes_tokens": self.restantes_tokens,
            "reset_tokens_s": self.reset_tokens_s,
            "limite_peticiones": self.limite_peticiones,
            "restantes_peticiones": self.restantes_peticiones,
            "reset_peticiones_s": self.reset_peticiones_s,
            "usado_en_429": self.usado_en_429,
            "solicitado_en_429": self.solicitado_en_429,
        }


@dataclass
class Decision:
    """Qué debe hacer el llamador antes de enviar la petición."""

    accion: str  # "enviar" | "esperar" | "compactar" | "respaldo"
    espera_s: float = 0.0
    motivo: str = ""
    cuota: dict = field(default_factory=dict)

    @property
    def permitido(self) -> bool:
        return self.accion == "enviar"

    def to_dict(self) -> dict:
        return {"accion": self.accion, "espera_s": round(self.espera_s, 2),
                "motivo": self.motivo}



class ControladorCuota:
    """Presupuesto preventivo y espera respetuosa de los límites del proveedor."""

    def __init__(self, margen_tokens: int = 150, espera_maxima_s: float | None = None,
                 reloj: Callable[[], float] | None = None,
                 dormir: Callable[[float], None] | None = None,
                 umbral_compactar: int = 1200):
        self.margen_tokens = int(margen_tokens)
        self.espera_maxima_s = float(espera_maxima_s if espera_maxima_s is not None else 20.0)
        self.umbral_compactar = int(umbral_compactar)
        # Se resuelven en tiempo de ejecución para que los tests puedan sustituir
        # `time.sleep` y para no congelar el reloj al importar el módulo.
        self._reloj = reloj or time.monotonic
        self._dormir = dormir or time.sleep
        self.estado = EstadoCuota()
        self.eventos: list[dict] = []
        self.esperas_s: list[float] = []

    # -- lectura de respuestas ---------------------------------------------
    def registrar_cabeceras(self, headers: Any) -> None:
        """Actualiza el estado con las cabeceras `x-ratelimit-*`."""
        if not headers:
            return
        obtener = headers.get if hasattr(headers, "get") else (lambda *_: None)
        estado = self.estado
        limite = _entero(obtener("x-ratelimit-limit-tokens"))
        restantes = _entero(obtener("x-ratelimit-remaining-tokens"))
        reset = duracion_a_segundos(obtener("x-ratelimit-reset-tokens"))
        if limite is not None:
            estado.limite_tokens = limite
        if restantes is not None:
            estado.restantes_tokens = restantes
        if reset is not None:
            estado.reset_tokens_s = reset
        limite_p = _entero(obtener("x-ratelimit-limit-requests"))
        restantes_p = _entero(obtener("x-ratelimit-remaining-requests"))
        reset_p = duracion_a_segundos(obtener("x-ratelimit-reset-requests"))
        if limite_p is not None:
            estado.limite_peticiones = limite_p
        if restantes_p is not None:
            estado.restantes_peticiones = restantes_p
        if reset_p is not None:
            estado.reset_peticiones_s = reset_p
        estado.actualizado = self._reloj()

    def registrar_429(self, cuerpo: str | dict | None, headers: Any = None) -> float:
        """Registra un rechazo por cuota y devuelve la espera sugerida en segundos."""
        texto = cuerpo if isinstance(cuerpo, str) else ""
        if isinstance(cuerpo, dict):
            error = cuerpo.get("error")
            if isinstance(error, dict):
                texto = str(error.get("message") or "")
            else:
                texto = str(cuerpo)
        estado = self.estado
        coincidencia = _LIMITE.search(texto)
        if coincidencia:
            estado.limite_tokens = int(coincidencia.group("limite"))
            estado.usado_en_429 = int(coincidencia.group("usado"))
            estado.solicitado_en_429 = int(coincidencia.group("solicitado"))
            estado.restantes_tokens = max(0, estado.limite_tokens - estado.usado_en_429)
        espera = 1.0
        reintento = _REINTENTO.search(texto)
        if reintento:
            valor = float(reintento.group("valor"))
            espera = valor / 1000 if reintento.group("unidad") == "ms" else (
                valor * 60 if reintento.group("unidad") == "m" else valor)
        self.registrar_cabeceras(headers)
        if headers is not None and hasattr(headers, "get"):
            cabecera = duracion_a_segundos(headers.get("retry-after"))
            if cabecera is not None:
                espera = cabecera
        espera = max(espera, estado.reset_tokens_s or 0.0, 0.5)
        estado.actualizado = self._reloj()
        self.eventos.append({"tipo": "429", "espera_s": round(espera, 2),
                             "limite_tokens": estado.limite_tokens,
                             "usado": estado.usado_en_429,
                             "solicitado": estado.solicitado_en_429})
        return espera

    # -- decisión previa ---------------------------------------------------
    def evaluar(self, tokens_estimados: int, tokens_salida: int = 0) -> Decision:
        """Decide si conviene enviar, esperar, compactar o usar el respaldo."""
        ahora = self._reloj()
        estado = self.estado.vigente(ahora)
        necesidad = int(tokens_estimados) + int(tokens_salida)
        if estado.restantes_tokens is None:
            return Decision("enviar", motivo="cuota desconocida: se usa el presupuesto local")
        disponible = estado.restantes_tokens - self.margen_tokens
        if necesidad <= disponible:
            return Decision("enviar", motivo=f"cabe en la cuota ({necesidad} <= {disponible})")
        espera = estado.reset_tokens_s
        if espera is not None and espera <= self.espera_maxima_s:
            return Decision("esperar", espera_s=espera + 0.25,
                            motivo=(f"la cuota se reinicia en {espera:.1f}s; "
                                    f"se necesita {necesidad} y quedan {disponible}"))
        if necesidad > self.umbral_compactar:
            return Decision("compactar",
                            motivo=(f"la petición ({necesidad}) no cabe en la cuota restante "
                                    f"({disponible}) y el reinicio está lejos"))
        return Decision("respaldo", motivo=("cuota insuficiente incluso con contexto compacto: "
                                            "se usa el respaldo determinista autorizado"))

    def fijar_tope(self, segundos: float | None) -> float:
        """Cambia el tope de espera en caliente (interactivo vs. benchmark).

        La modalidad interactiva necesita un tope mucho menor que la corrida de
        banco: nadie debe esperar cerca de un minuto frente a la pantalla. El
        controlador es el mismo objeto por proveedor, así que el agente ajusta
        el tope al inicio de cada turno y lo restaura al terminar.
        """
        if segundos is not None:
            self.espera_maxima_s = max(0.0, float(segundos))
        return self.espera_maxima_s

    def esperar(self, segundos: float) -> float:
        """Espera acotada por `espera_maxima_s` (nunca bloquea indefinidamente)."""
        pausa = max(0.0, min(float(segundos), self.espera_maxima_s))
        if pausa > 0:
            self._dormir(pausa)
            self.esperas_s.append(round(pausa, 2))
            self.estado.actualizado = self._reloj()
        return pausa

    def resumen(self) -> dict:
        return {
            "estado": self.estado.to_dict(),
            "eventos": self.eventos[-10:],
            "esperas_s": self.esperas_s,
            "espera_total_s": round(sum(self.esperas_s), 2),
            "margen_tokens": self.margen_tokens,
            "espera_maxima_s": self.espera_maxima_s,
            "nota": ("Límites por organización y por modelo; el estado se reconstruye con "
                     "las cabeceras x-ratelimit-* de cada respuesta."),
        }
