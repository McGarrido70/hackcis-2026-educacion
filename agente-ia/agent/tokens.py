"""Auditoría de consumo de tokens por llamada al LLM.

Dos fuentes de verdad, siempre separadas:
- **estimado**: lo que el sistema calcula antes de enviar (descomposición por
  partes: system prompt, herramientas, historial, perfil, mensaje del estudiante
  y resultados de herramientas). Sirve para el presupuesto preventivo.
- **real**: `usage` que devuelve el proveedor (incluye tokens de razonamiento
  cuando el proveedor los informa, p. ej. Groq con modelos gpt-oss).

La estimación es un modelo de caracteres, no un tokenizador: se calibra con las
mediciones reales (`calibrar`) y el factor se reporta junto a los resultados para
no presentar una estimación como si fuera una medición del proveedor.
"""
from __future__ import annotations

import json
import re
from typing import Any

# Caracteres por token observados en español con modelos BPE (gpt-oss/qwen):
# ~3.6 es una media conservadora para texto instructivo en español.
FACTOR_CARACTERES_POR_TOKEN = 3.6

_CALIBRACION: dict[str, float] = {}


def estimar_tokens(texto: str | None) -> int:
    """Estimación de tokens de un texto (0 si está vacío)."""
    if not texto:
        return 0
    limpio = re.sub(r"\s+", " ", str(texto)).strip()
    if not limpio:
        return 0
    return max(1, int(round(len(limpio) / FACTOR_CARACTERES_POR_TOKEN)))


def _tokens_json(obj: Any) -> int:
    return estimar_tokens(json.dumps(obj, ensure_ascii=False))


def estimar_herramientas(tools: list[dict] | None) -> int:
    """Tokens estimados del bloque de definiciones de herramientas."""
    if not tools:
        return 0
    # El JSON de esquemas es verboso (llaves, comillas, nombres repetidos): se
    # estima sobre el serializado real, que es lo que viaja en el payload.
    return _tokens_json(tools)


def estimar_mensajes(messages: list[dict] | None) -> int:
    """Tokens estimados de una lista de mensajes del payload."""
    total = 0
    for m in messages or []:
        total += estimar_tokens(m.get("content") or "")
        if m.get("tool_calls"):
            total += _tokens_json([c.to_dict() if hasattr(c, "to_dict") else c
                                   for c in m["tool_calls"]])
        total += 4  # envoltorio por mensaje (role + separadores)
    return total


def desglose(partes: dict[str, Any]) -> dict[str, Any]:
    """Descompone el prompt estimado en sus partes y calcula porcentajes.

    `partes` admite textos (se estiman) o enteros (ya estimados). Devuelve el
    detalle ordenado de mayor a menor consumo y el total.
    """
    detalle: dict[str, int] = {}
    for clave, valor in partes.items():
        detalle[clave] = int(valor) if isinstance(valor, int) else estimar_tokens(valor)
    total = sum(detalle.values())
    proporcion = {k: (round(v / total, 4) if total else 0.0) for k, v in detalle.items()}
    ordenado = dict(sorted(detalle.items(), key=lambda kv: kv[1], reverse=True))
    return {"tokens": ordenado, "total_estimado": total, "proporcion": proporcion}


def normalizar_uso(usage: dict | None) -> dict[str, int]:
    """Normaliza el `usage` del proveedor, incluidos tokens de razonamiento.

    Groq devuelve `completion_tokens_details.reasoning_tokens` en los modelos
    gpt-oss; si no viene, se informa 0 (no se inventa).
    """
    uso = usage or {}
    detalles = uso.get("completion_tokens_details") or {}
    razonamiento = int(detalles.get("reasoning_tokens") or 0)
    prompt = int(uso.get("prompt_tokens") or 0)
    completion = int(uso.get("completion_tokens") or 0)
    total = int(uso.get("total_tokens") or (prompt + completion))
    return {"prompt_tokens": prompt, "completion_tokens": completion,
            "reasoning_tokens": razonamiento, "total_tokens": total}


def calibrar(estimado: int, real: int, etiqueta: str = "global") -> float | None:
    """Guarda la razón caracteres/token observada para reportes honestos."""
    if estimado <= 0 or real <= 0:
        return None
    razon = round(real / estimado, 3)
    _CALIBRACION[etiqueta] = razon
    return razon


def calibracion() -> dict[str, float]:
    return dict(_CALIBRACION)


def resumen_peticiones(peticiones: list[dict] | None) -> dict[str, Any]:
    """Agrega el consumo de todas las peticiones de un turno.

    Separa tokens reales de estimados y tokens de llamadas fallidas (una llamada
    que el proveedor rechaza por cuota igual consumió la anterior: se cuenta).
    """
    peticiones = peticiones or []
    reales = [p.get("tokens_reales") or {} for p in peticiones]
    estimados = [p.get("tokens_estimados") or {} for p in peticiones]
    con_error = [p for p in peticiones if p.get("error")]
    return {
        "llamadas": len(peticiones),
        "llamadas_con_error": len(con_error),
        "prompt_tokens": sum(int(u.get("prompt_tokens") or 0) for u in reales),
        "completion_tokens": sum(int(u.get("completion_tokens") or 0) for u in reales),
        "reasoning_tokens": sum(int(u.get("reasoning_tokens") or 0) for u in reales),
        "total_tokens": sum(int(u.get("total_tokens") or 0) for u in reales),
        "total_estimado": sum(int(e.get("total_estimado") or 0) for e in estimados),
        "tokens_por_llamada": [int(u.get("total_tokens") or 0) for u in reales],
        "estimado_por_llamada": [int(e.get("total_estimado") or 0) for e in estimados],
        "calibracion": calibracion(),
    }
