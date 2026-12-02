"""Proveedores LLM con una interfaz común y degradación controlada.

El agente NUNCA calcula puntajes: el LLM solo elige herramientas y explica
resultados que ya vienen del motor determinista. Todos los proveedores exponen
`chat(messages, tools)` y devuelven un `LLMResponse` normalizado.
"""
from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol

import httpx

from .http_client import configurar_ssl_sistema, info_ssl, post as http_post
from .quota import ControladorCuota
from .tokens import estimar_herramientas, estimar_mensajes, normalizar_uso

PROVEEDORES = ("ollama", "openai", "anthropic", "mock")

# Endpoint oficial de Groq: es compatible con /chat/completions de OpenAI, así
# que se usa el mismo adaptador. Se detecta por la URL para etiquetar el
# reporte sin agregar un proveedor nuevo.
GROQ_BASE_URL = "https://api.groq.com/openai/v1"

_DOTENV_CARGADO = False


def cargar_dotenv(ruta: Path | None = None) -> None:
    """Carga `.env` de la raíz del proyecto sin dependencias externas.

    Solo define variables que no existan ya en el entorno (una variable de
    shell siempre gana). Nunca imprime ni registra los valores.

    Debe llamarse al inicio de **cualquier** entrada (backend, scripts de
    diagnóstico, benchmarks): antes vivía solo dentro de `LLMConfig.from_env()`,
    por eso `scripts/groq_check.py` no veía las credenciales del archivo cuando
    construía su configuración a mano.
    """
    global _DOTENV_CARGADO
    if _DOTENV_CARGADO:
        return
    _DOTENV_CARGADO = True
    ruta = ruta or Path(__file__).resolve().parent.parent / ".env"
    if not ruta.exists():
        return
    try:
        lineas = ruta.read_text(encoding="utf-8-sig").splitlines()
    except OSError:
        return
    for linea in lineas:
        limpia = linea.strip()
        if not limpia or limpia.startswith("#") or "=" not in limpia:
            continue
        clave, valor = limpia.split("=", 1)
        clave = clave.strip()
        if clave.startswith("export "):
            clave = clave[len("export "):].strip()
        valor = valor.split(" #", 1)[0].strip().strip('"').strip("'")
        if clave and clave not in os.environ:
            os.environ[clave] = valor


# Compatibilidad con imports antiguos.
_cargar_dotenv = cargar_dotenv


class ProviderError(RuntimeError):
    """Error de red/configuración del proveedor. El agente debe degradar.

    Lleva metadatos para la auditoría de tokens y de cuota: una llamada que el
    proveedor rechaza por rate limit igual consumió la llamada anterior, así que
    el error debe poder informar cuánto se gastó y cuándo se puede reintentar.
    """

    def __init__(self, mensaje: str, *, tipo: str = "proveedor",
                 status_code: int | None = None, espera_s: float | None = None,
                 tokens_solicitados: int | None = None, uso: dict | None = None,
                 cuota: dict | None = None, peticiones: list[dict] | None = None,
                 reintentable: bool = False) -> None:
        super().__init__(mensaje)
        self.tipo = tipo
        self.status_code = status_code
        self.espera_s = espera_s
        self.tokens_solicitados = tokens_solicitados
        self.uso = uso or {}
        self.cuota = cuota or {}
        self.peticiones = peticiones or []
        self.reintentable = reintentable

    def to_dict(self) -> dict:
        return {"tipo": self.tipo, "status_code": self.status_code,
                "espera_s": self.espera_s, "tokens_solicitados": self.tokens_solicitados,
                "cuota": self.cuota, "reintentable": self.reintentable,
                "mensaje": str(self)}



@dataclass
class LLMConfig:
    provider: str = "mock"
    model: str = "qwen3:1.7b"
    api_key: str | None = None
    base_url: str = "http://localhost:11434"
    timeout: float = 120.0
    max_tool_calls: int = 4
    max_tool_executions: int = 4
    temperature: float = 0.2
    # Límites y coste por turno: evitan respuestas largas y gasto accidental.
    max_tokens: int = 512
    reasoning_effort: str | None = None
    # Contexto enviado al modelo: historial corto + topes de tamaño por mensaje.
    historial_mensajes: int = 6
    max_tool_chars: int = 2500
    reintentos: int = 2
    # Optimización de contexto y de flujo (ver reportes de tokens).
    presupuesto_tokens: int = 4000      # tope estimado por petición (prompt)
    espera_maxima_cuota_s: float = 20.0  # techo global (benchmark / corridas largas)
    # Techo de la modalidad INTERACTIVA (chat de la API): mucho menor que el del
    # benchmark, porque una persona está esperando. Si el reinicio de cuota está
    # más lejos, se responde con el motor determinista y se avisa en el texto.
    espera_maxima_cuota_interactiva_s: float = 8.0
    # Si es False, el agente no aplica el tope interactivo (lo usan los bancos de
    # prueba, que sí pueden esperar la ventana de cuota completa).
    espera_interactiva_activa: bool = True
    herramientas_por_etapa: bool = True  # enviar solo herramientas relevantes
    compactar_resultados: bool = True    # resultados de herramientas sin campos internos
    flujo_rapido: bool = True            # operaciones deterministas antes del LLM
    max_herramientas_llm: int = 3        # herramientas distintas por turno
    forzar_herramienta_terminal: bool = True  # con una sola tool, se exige llamarla

    @classmethod
    def from_env(cls) -> "LLMConfig":
        # El SSL del sistema se configura antes de cualquier llamada de red.
        configurar_ssl_sistema()
        cargar_dotenv()
        proveedor = os.getenv("LLM_PROVIDER", "").strip().lower()
        if not proveedor:
            proveedor = "mock"
        if proveedor not in PROVEEDORES:
            raise ProviderError(
                f"LLM_PROVIDER={proveedor!r} no soportado. Use uno de {PROVEEDORES}."
            )
        base_defecto = {
            "ollama": "http://localhost:11434",
            "openai": "https://api.openai.com/v1",
            "anthropic": "https://api.anthropic.com",
            "mock": "",
        }[proveedor]
        razonamiento = (os.getenv("LLM_REASONING_EFFORT") or "").strip().lower() or None
        return cls(
            provider=proveedor,
            model=os.getenv("LLM_MODEL", "qwen3:1.7b" if proveedor == "ollama" else "gpt-4o-mini"),
            api_key=os.getenv("LLM_API_KEY") or os.getenv("GROQ_API_KEY") or None,
            base_url=os.getenv("LLM_BASE_URL", base_defecto).rstrip("/"),
            timeout=float(os.getenv("LLM_TIMEOUT", "120")),
            max_tool_calls=int(os.getenv("LLM_MAX_TOOL_CALLS", "4")),
            max_tool_executions=int(os.getenv("LLM_MAX_TOOL_EXECUTIONS", "4")),
            temperature=float(os.getenv("LLM_TEMPERATURE", "0.2")),
            max_tokens=int(os.getenv("LLM_MAX_TOKENS", "512")),
            reasoning_effort=razonamiento,
            historial_mensajes=int(os.getenv("LLM_HISTORY_MESSAGES", "4")),
            max_tool_chars=int(os.getenv("LLM_MAX_TOOL_CHARS", "2500")),
            reintentos=int(os.getenv("LLM_RETRIES", "2")),
            presupuesto_tokens=int(os.getenv("LLM_TOKEN_BUDGET", "4000")),
            espera_maxima_cuota_s=float(os.getenv("LLM_QUOTA_MAX_WAIT", "20")),
            espera_maxima_cuota_interactiva_s=float(
                os.getenv("LLM_QUOTA_MAX_WAIT_INTERACTIVO", "8")),
            espera_interactiva_activa=(os.getenv("LLM_MODO_INTERACTIVO", "1").strip().lower()
                                       not in {"0", "false", "no", "off"}),
            herramientas_por_etapa=(os.getenv("LLM_TOOL_SUBSET", "1").strip().lower()
                                    not in {"0", "false", "no", "off"}),
            compactar_resultados=(os.getenv("LLM_COMPACT_RESULTS", "1").strip().lower()
                                  not in {"0", "false", "no", "off"}),
            flujo_rapido=(os.getenv("LLM_FAST_PATH", "1").strip().lower()
                          not in {"0", "false", "no", "off"}),
            max_herramientas_llm=int(os.getenv("LLM_MAX_TOOLS_SENT", "3")),
            forzar_herramienta_terminal=(os.getenv("LLM_FORCE_TERMINAL_TOOL", "1").strip().lower()
                                         not in {"0", "false", "no", "off"}),
        )

    @property
    def espera_interactiva_efectiva_s(self) -> float:
        """Tope real del modo interactivo: nunca mayor que el techo global."""
        return min(self.espera_maxima_cuota_s, self.espera_maxima_cuota_interactiva_s)

    @property
    def es_groq(self) -> bool:
        return "groq.com" in (self.base_url or "").lower()

    @property
    def etiqueta_proveedor(self) -> str:
        """Nombre legible para reportes: distingue Groq del resto de compatibles."""
        return "groq" if self.es_groq else self.provider

    def to_dict(self) -> dict:
        return {
            "provider": self.provider,
            "proveedor_etiqueta": self.etiqueta_proveedor,
            "model": self.model,
            "base_url": self.base_url,
            "timeout": self.timeout,
            "max_tool_calls": self.max_tool_calls,
            "max_tool_executions": self.max_tool_executions,
            "max_tokens": self.max_tokens,
            "reasoning_effort": self.reasoning_effort,
            "historial_mensajes": self.historial_mensajes,
            "presupuesto_tokens": self.presupuesto_tokens,
            "espera_maxima_cuota_s": self.espera_maxima_cuota_s,
            "espera_maxima_cuota_interactiva_s": self.espera_maxima_cuota_interactiva_s,
            "espera_interactiva_efectiva_s": self.espera_interactiva_efectiva_s,
            "espera_interactiva_activa": self.espera_interactiva_activa,
            "herramientas_por_etapa": self.herramientas_por_etapa,
            "compactar_resultados": self.compactar_resultados,
            "flujo_rapido": self.flujo_rapido,
            "max_herramientas_llm": self.max_herramientas_llm,
            "api_key_configurada": bool(self.api_key),
            "ssl": info_ssl(),
        }


@dataclass
class ToolCall:
    id: str
    name: str
    arguments: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {"id": self.id, "name": self.name, "arguments": self.arguments}


@dataclass
class LLMResponse:
    content: str = ""
    tool_calls: list[ToolCall] = field(default_factory=list)
    proveedor: str = ""
    modelo: str = ""
    error: str | None = None
    usage: dict[str, int] = field(default_factory=dict)
    # Una entrada por petición HTTP (incluye reintentos): permite auditar tokens,
    # latencia y cuota de cada llamada individual, no solo el agregado del turno.
    peticiones: list[dict] = field(default_factory=list)
    latencia_ms: float = 0.0

    def to_dict(self) -> dict:
        return {
            "contenido": self.content,
            "tool_calls": [t.to_dict() for t in self.tool_calls],
            "proveedor": self.proveedor,
            "modelo": self.modelo,
            "error": self.error,
            "tokens": self.usage,
            "peticiones": self.peticiones,
            "latencia_ms": self.latencia_ms,
        }



class LLMProvider(Protocol):
    config: LLMConfig

    def chat(self, messages: list[dict], tools: list[dict] | None = None) -> LLMResponse:
        ...


def _dump(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False)


class OllamaProvider:
    """Ollama nativo (/api/chat). Sin API key; útil para demo local."""

    # Habilita el flujo determinista + una llamada (ver `VocationalAgent`).
    soporta_flujo_rapido = True

    def __init__(self, config: LLMConfig):
        self.config = config

    def chat(self, messages: list[dict], tools: list[dict] | None = None) -> LLMResponse:
        payload: dict[str, Any] = {
            "model": self.config.model,
            "messages": [m for m in messages if m.get("role") != "tool"],
            "stream": False,
            "options": {"temperature": self.config.temperature},
        }
        # Los mensajes de herramienta se reinyectan como texto para Ollama.
        normalizados = []
        for m in messages:
            if m.get("role") == "tool":
                normalizados.append({
                    "role": "tool",
                    "content": f"Resultado de {m.get('name', 'herramienta')}: {m.get('content', '')}",
                })
            elif m.get("role") == "assistant" and m.get("tool_calls"):
                llamadas = ", ".join(
                    f"{c.name}({_dump(c.arguments)})" for c in m["tool_calls"]
                )
                normalizados.append({"role": "assistant",
                                     "content": (m.get("content") or "") + f"\n[herramientas: {llamadas}]"})
            else:
                normalizados.append({"role": m["role"], "content": m.get("content", "")})
        payload["messages"] = normalizados
        if tools:
            payload["tools"] = tools
        try:
            r = http_post(f"{self.config.base_url}/api/chat", payload,
                          timeout=self.config.timeout)
            r.raise_for_status()
            data = r.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise ProviderError(f"Ollama no respondió correctamente: {exc}",
                                tipo="red") from exc
        msg = data.get("message", {})
        llamadas = []
        for i, call in enumerate(msg.get("tool_calls") or []):
            fn = call.get("function", {})
            args = fn.get("arguments") or {}
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except json.JSONDecodeError:
                    args = {}
            llamadas.append(ToolCall(id=call.get("id") or f"ollama-{i}",
                                     name=fn.get("name", ""), arguments=args))
        return LLMResponse(content=msg.get("content") or "", tool_calls=llamadas,
                           proveedor="ollama", modelo=self.config.model,
                           usage={"prompt_tokens": int(data.get("prompt_eval_count") or 0),
                                  "completion_tokens": int(data.get("eval_count") or 0),
                                  "total_tokens": int((data.get("prompt_eval_count") or 0)
                                                      + (data.get("eval_count") or 0))})


class OpenAICompatibleProvider:
    """Cualquier endpoint compatible con /chat/completions.

    Sirve para OpenAI, Groq (`LLM_BASE_URL=https://api.groq.com/openai/v1`),
    vLLM y LM Studio. Reglas de compatibilidad aplicadas:
    - no se envía `messages[].name` (Groq lo rechaza con 400);
    - se usa `max_completion_tokens` (OpenAI) y se omite en otros endpoints;
    - `reasoning_effort` solo si se configuró explícitamente (modelos gpt-oss);
    - 429/5xx => reintento con `retry-after`; 400 `failed_generation` (tool call
      inválido, documentado por Groq) => reintento con temperatura más baja.
    """

    def __init__(self, config: LLMConfig):
        self.config = config
        # Una sola instancia por proveedor: la cuota es de la organización/modelo.
        self.cuota = ControladorCuota(espera_maxima_s=config.espera_maxima_cuota_s)
        self.ultimas_peticiones: list[dict] = []
        # Habilita el flujo determinista + una llamada (ver `VocationalAgent`).
        self.soporta_flujo_rapido = True
        # Se apaga sola si un modelo no soporta `tool_choice` forzado.
        self.forzar = config.forzar_herramienta_terminal

    # -- límite de espera interactivo ---------------------------------------
    def modo_interactivo(self, activo: bool = True) -> float:
        """Ajusta el tope de espera por cuota y devuelve el vigente.

        En la modalidad interactiva el tope es
        `min(LLM_QUOTA_MAX_WAIT, LLM_QUOTA_MAX_WAIT_INTERACTIVO)`; al desactivarlo
        vuelve al techo global que usa el benchmark. Así una corrida de banco
        puede esperar la ventana de cuota sin que el chat deje a la persona
        esperando casi un minuto.
        """
        tope = (self.config.espera_interactiva_efectiva_s if activo
                else self.config.espera_maxima_cuota_s)
        self.cuota.fijar_tope(tope)
        return self.cuota.espera_maxima_s

    @property
    def limites_cuota(self) -> dict:
        return {
            "interactivo_s": self.config.espera_interactiva_efectiva_s,
            "benchmark_s": self.config.espera_maxima_cuota_s,
            "activo_s": self.cuota.espera_maxima_s,
        }


    def _headers(self) -> dict:
        h = {"Content-Type": "application/json"}
        if self.config.api_key:
            h["Authorization"] = f"Bearer {self.config.api_key}"
        return h


    def construir_payload(self, messages: list[dict],
                          tools: list[dict] | None = None) -> dict[str, Any]:
        """Traduce el historial interno al formato OpenAI/Groq (testeable offline)."""
        payload: dict[str, Any] = {
            "model": self.config.model,
            "messages": [],
            "temperature": self.config.temperature,
        }
        if self.config.max_tokens > 0:
            payload["max_completion_tokens"] = self.config.max_tokens
        if self.config.reasoning_effort:
            payload["reasoning_effort"] = self.config.reasoning_effort
        for m in messages:
            if m.get("role") == "assistant" and m.get("tool_calls"):
                payload["messages"].append({
                    "role": "assistant",
                    "content": m.get("content") or None,
                    "tool_calls": [{
                        "id": c.id, "type": "function",
                        "function": {"name": c.name, "arguments": _dump(c.arguments)},
                    } for c in m["tool_calls"]],
                })
            elif m.get("role") == "tool":
                payload["messages"].append({
                    "role": "tool", "tool_call_id": m.get("tool_call_id", ""),
                    "content": m.get("content", ""),
                })
            else:
                payload["messages"].append({"role": m["role"], "content": m.get("content", "")})
        if tools:
            payload["tools"] = tools
            # Con una sola herramienta (cierre estructurado) se fuerza la llamada:
            # el modelo redacta el mensaje, pero la forma la garantiza el sistema.
            if len(tools) == 1 and self.config.forzar_herramienta_terminal and self.forzar:
                nombre = (tools[0].get("function") or {}).get("name")
                payload["tool_choice"] = {"type": "function",
                                          "function": {"name": nombre}}
            else:
                payload["tool_choice"] = "auto"
        return payload

    def _estimar_peticion(self, payload: dict[str, Any]) -> dict[str, int]:
        """Coste estimado del payload que se va a enviar (prompt + salida)."""
        mensajes = estimar_mensajes(payload.get("messages") or [])
        herramientas = estimar_herramientas(payload.get("tools"))
        return {"mensajes": mensajes, "herramientas": herramientas,
                "total_estimado": mensajes + herramientas}

    def _post(self, url: str, payload: dict[str, Any]) -> dict:
        """POST con presupuesto preventivo, cuota y auditoría por petición."""
        self.ultimas_peticiones = []
        estimado = self._estimar_peticion(payload)
        salida = int(payload.get("max_completion_tokens") or self.config.max_tokens or 0)
        if (self.config.es_groq and self.config.presupuesto_tokens > 0
                and estimado["total_estimado"] > self.config.presupuesto_tokens):
            raise ProviderError(
                f"Presupuesto de tokens excedido: {estimado['total_estimado']} > "
                f"{self.config.presupuesto_tokens}. Se compacta el contexto.",
                tipo="presupuesto", tokens_solicitados=estimado["total_estimado"],
                peticiones=list(self.ultimas_peticiones))
        ultimo = "sin respuesta"
        self.ultima_espera_ms = 0.0
        uso_acumulado = {"prompt_tokens": 0, "completion_tokens": 0,
                         "reasoning_tokens": 0, "total_tokens": 0}
        for intento in range(self.config.reintentos + 1):
            decision = self.cuota.evaluar(estimado["total_estimado"], salida)
            if decision.accion == "esperar":
                # La espera por cuota NO es latencia del modelo: se mide aparte.
                self.ultima_espera_ms += self.cuota.esperar(decision.espera_s) * 1000
            elif decision.accion in {"compactar", "respaldo"}:
                raise ProviderError(
                    f"Cuota del proveedor insuficiente: {decision.motivo}",
                    tipo="cuota", tokens_solicitados=estimado["total_estimado"],
                    cuota=self.cuota.resumen(),
                    peticiones=list(self.ultimas_peticiones), reintentable=True)
            inicio = time.perf_counter()
            try:
                r = http_post(url, payload, headers=self._headers(),
                              timeout=self.config.timeout)
            except httpx.HTTPError as exc:
                self.ultimas_peticiones.append({
                    "intento": intento + 1, "status": None,
                    "latencia_ms": round((time.perf_counter() - inicio) * 1000, 2),
                    "tokens_estimados": estimado, "tokens_reales": {},
                    "error": f"{type(exc).__name__}"})
                raise ProviderError(
                    f"Proveedor compatible OpenAI falló: {exc}", tipo="red",
                    peticiones=list(self.ultimas_peticiones),
                    reintentable=isinstance(exc, httpx.TransportError)) from exc
            latencia_ms = round((time.perf_counter() - inicio) * 1000, 2)
            self.cuota.registrar_cabeceras(r.headers)
            cuerpo: dict | None = None
            if r.status_code < 400:
                try:
                    cuerpo = r.json()
                except ValueError:
                    cuerpo = None
            uso = normalizar_uso((cuerpo or {}).get("usage"))
            for clave in uso:
                uso_acumulado[clave] += uso.get(clave, 0)
            peticion = {
                "intento": intento + 1, "status": r.status_code, "latencia_ms": latencia_ms,
                "tokens_estimados": estimado, "tokens_reales": uso,
                "cuota": self.cuota.estado.to_dict(), "error": None,
                "max_completion_tokens": salida,
            }
            self.ultimas_peticiones.append(peticion)

            if r.status_code == 429 or r.status_code >= 500:
                ultimo = f"HTTP {r.status_code}"
                peticion["error"] = ultimo
                espera = self.cuota.registrar_429(cuerpo or (r.text or ""), r.headers)
                # Nunca se reintenta de inmediato una petición sobredimensionada:
                # se respeta la ventana de recuperación de la cuota.
                if intento < self.config.reintentos and espera <= self.config.espera_maxima_cuota_s:
                    self.ultima_espera_ms += self.cuota.esperar(espera) * 1000
                    continue
                raise ProviderError(
                    f"Proveedor compatible OpenAI falló ({r.status_code}): "
                    f"{_dump((cuerpo or {}).get('error') or ultimo)[:300]}",
                    tipo="cuota" if r.status_code == 429 else "http",
                    status_code=r.status_code, espera_s=espera,
                    tokens_solicitados=estimado["total_estimado"], uso=uso_acumulado,
                    cuota=self.cuota.resumen(), peticiones=list(self.ultimas_peticiones),
                    reintentable=True)
            if r.status_code == 400:
                # Groq devuelve 400 con `failed_generation` si el tool call no es
                # JSON válido; reintentar con menos temperatura lo estabiliza.
                try:
                    cuerpo400 = r.json()
                except ValueError:
                    cuerpo400 = {}
                error = cuerpo400.get("error") if isinstance(cuerpo400, dict) else None
                mensaje_error = str((error or {}).get("message") or "")
                peticion["error"] = ("tool_call_invalido: " + mensaje_error)[:300] or "HTTP 400"
                no_ofrecida = "not in request.tools" in mensaje_error
                if self.forzar and (no_ofrecida or "tool" in mensaje_error.lower()):
                    # La exigencia de tool_choice puede romper a modelos pequeños:
                    # se relaja y se reintenta (auto-reparación del adaptador).
                    self.forzar = False
                elif no_ofrecida:
                    # El modelo quiere una herramienta que no se le ofreció:
                    # insistir con la misma petición no sirve; el agente debe
                    # reintentar con el conjunto de herramientas relevante.
                    raise ProviderError(
                        f"El modelo pidió una herramienta no ofrecida: {mensaje_error[:200]}",
                        tipo="herramienta_no_ofrecida", status_code=400,
                        tokens_solicitados=estimado["total_estimado"], uso=uso_acumulado,
                        peticiones=list(self.ultimas_peticiones))
                if intento < self.config.reintentos:
                    if isinstance(error, dict) and "failed_generation" in error:
                        ultimo = "tool_call_invalido"
                        actual = float(payload.get("temperature", 0.2))
                        payload["temperature"] = max(round(actual - 0.2, 2), 0.2)
                    continue
            try:
                r.raise_for_status()
                return cuerpo if cuerpo is not None else r.json()
            except (httpx.HTTPStatusError, ValueError) as exc:
                detalle = ""
                try:
                    detalle = json.dumps(r.json())[:300]
                except ValueError:
                    detalle = (r.text or "")[:300]
                raise ProviderError(
                    f"Proveedor compatible OpenAI falló ({r.status_code}): {detalle or exc}",
                    tipo="http", status_code=r.status_code,
                    tokens_solicitados=estimado["total_estimado"], uso=uso_acumulado,
                    peticiones=list(self.ultimas_peticiones)) from exc
        raise ProviderError(f"Proveedor compatible OpenAI sin respuesta válida: {ultimo}",
                            tipo="http", uso=uso_acumulado,
                            peticiones=list(self.ultimas_peticiones), reintentable=True)


    def chat(self, messages: list[dict], tools: list[dict] | None = None) -> LLMResponse:
        payload = self.construir_payload(messages, tools)
        inicio = time.perf_counter()
        data = self._post(f"{self.config.base_url}/chat/completions", payload)
        latencia = round((time.perf_counter() - inicio) * 1000, 2)
        neta = round(max(0.0, latencia - float(getattr(self, "ultima_espera_ms", 0.0))), 2)
        choice = (data.get("choices") or [{}])[0].get("message", {})
        llamadas = []
        for i, call in enumerate(choice.get("tool_calls") or []):
            fn = call.get("function", {})
            try:
                args = json.loads(fn.get("arguments") or "{}")
            except json.JSONDecodeError:
                args = {}
            llamadas.append(ToolCall(id=call.get("id") or f"openai-{i}",
                                     name=fn.get("name", ""), arguments=args))
        return LLMResponse(
            content=choice.get("content") or "", tool_calls=llamadas,
            proveedor=self.config.etiqueta_proveedor, modelo=self.config.model,
            usage=normalizar_uso(data.get("usage")),
            peticiones=list(self.ultimas_peticiones), latencia_ms=neta,
        )


class AnthropicProvider:
    """API de Anthropic (/v1/messages), con system separado y bloques tool_use."""

    def __init__(self, config: LLMConfig):
        self.config = config

    def _headers(self) -> dict:
        h = {"Content-Type": "application/json", "anthropic-version": "2023-06-01"}
        if self.config.api_key:
            h["x-api-key"] = self.config.api_key
        return h

    def chat(self, messages: list[dict], tools: list[dict] | None = None) -> LLMResponse:
        system = "\n\n".join(m["content"] for m in messages if m.get("role") == "system")
        cuerpo: list[dict] = []
        for m in messages:
            if m.get("role") == "system":
                continue
            if m.get("role") == "assistant" and m.get("tool_calls"):
                bloques = []
                if m.get("content"):
                    bloques.append({"type": "text", "text": m["content"]})
                for c in m["tool_calls"]:
                    bloques.append({"type": "tool_use", "id": c.id, "name": c.name,
                                    "input": c.arguments})
                cuerpo.append({"role": "assistant", "content": bloques})
            elif m.get("role") == "tool":
                cuerpo.append({"role": "user", "content": [{
                    "type": "tool_result", "tool_use_id": m.get("tool_call_id", ""),
                    "content": m.get("content", ""),
                }]})
            else:
                cuerpo.append({"role": m["role"], "content": m.get("content", "")})
        payload: dict[str, Any] = {
            "model": self.config.model, "max_tokens": self.config.max_tokens or 800,
            "temperature": self.config.temperature, "messages": cuerpo,
        }
        if system:
            payload["system"] = system
        if tools:
            payload["tools"] = tools
        try:
            r = http_post(f"{self.config.base_url}/v1/messages", payload,
                          headers=self._headers(), timeout=self.config.timeout)
            r.raise_for_status()
            data = r.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise ProviderError(f"Anthropic falló: {exc}", tipo="red") from exc
        texto, llamadas = [], []
        for i, bloque in enumerate(data.get("content") or []):
            if bloque.get("type") == "text":
                texto.append(bloque.get("text", ""))
            elif bloque.get("type") == "tool_use":
                llamadas.append(ToolCall(id=bloque.get("id") or f"anthropic-{i}",
                                         name=bloque.get("name", ""),
                                         arguments=bloque.get("input") or {}))
        uso = data.get("usage") or {}
        return LLMResponse(content="\n".join(t for t in texto if t), tool_calls=llamadas,
                           proveedor="anthropic", modelo=self.config.model,
                           usage={"prompt_tokens": int(uso.get("input_tokens") or 0),
                                  "completion_tokens": int(uso.get("output_tokens") or 0),
                                  "total_tokens": int((uso.get("input_tokens") or 0)
                                                      + (uso.get("output_tokens") or 0))})


class MockProvider:
    """Proveedor offline determinista: permite probar el bucle sin red ni API keys.

    No pretende imitar a un LLM real; solo verifica el contrato de herramientas.
    """

    def __init__(self, config: LLMConfig | None = None):
        self.config = config or LLMConfig(provider="mock", model="mock-deterministico")
        self.llamadas = 0

    def chat(self, messages: list[dict], tools: list[dict] | None = None) -> LLMResponse:
        self.llamadas += 1
        if any(m.get("role") == "tool" for m in messages):
            return LLMResponse(
                content=("Revisa las tarjetas: los porcentajes los calculó el motor determinista, "
                         "no este texto. Si algo no coincide con lo que me contaste, dímelo y "
                         "lo corregimos."),
                proveedor="mock", modelo=self.config.model,
            )
        usuario = next((m.get("content", "") for m in reversed(messages)
                        if m.get("role") == "user"), "").lower()
        usuario = usuario.replace("á", "a").replace("é", "e").replace("í", "i") \
                         .replace("ó", "o").replace("ú", "u")
        if "recomien" in usuario or "recomend" in usuario:
            return LLMResponse(content="", proveedor="mock", modelo=self.config.model,
                               tool_calls=[ToolCall("mock-1", "recomendar_carreras", {"top_k": 3})])
        if "pregunta" in usuario:
            return LLMResponse(content="", proveedor="mock", modelo=self.config.model,
                               tool_calls=[ToolCall("mock-2", "siguiente_pregunta", {})])
        if "cuesta" in usuario or "costo" in usuario or "pensión" in usuario:
            return LLMResponse(content="", proveedor="mock", modelo=self.config.model,
                               tool_calls=[ToolCall("mock-3", "evaluar_costos", {})])
        return LLMResponse(
            content=("Soy un asistente vocacional de prueba (modo offline). Cuéntame qué "
                     "actividades disfrutas y te muestro carreras del catálogo Manantial."),
            proveedor="mock", modelo=self.config.model,
        )


def build_provider(config: LLMConfig | None = None) -> LLMProvider:
    config = config or LLMConfig.from_env()
    if config.provider == "ollama":
        return OllamaProvider(config)
    if config.provider == "openai":
        return OpenAICompatibleProvider(config)
    if config.provider == "anthropic":
        return AnthropicProvider(config)
    return MockProvider(config)
