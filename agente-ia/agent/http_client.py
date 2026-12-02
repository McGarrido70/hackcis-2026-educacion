"""Cliente HTTP y contexto SSL centralizados.

Problema que resuelve: en Windows con antivirus, proxy corporativo o inspección
TLS, el almacén de certificados de Python (`certifi`) no contiene la CA raíz que
firma los certificados del equipo, y `httpx` falla con
`CERTIFICATE_VERIFY_FAILED: self-signed certificate in certificate chain`.
La solución correcta **no** es desactivar la verificación, sino usar el almacén
de certificados del sistema operativo mediante `truststore`.

Reglas:
- La verificación de certificados está SIEMPRE activa.
- Nunca se desactiva la verificación en este proyecto (hay una prueba que lo
  comprueba recorriendo el código).
- Si `truststore` no está instalado, se sigue usando el almacén de Python
  (`certifi`); el sistema funciona, solo deja de confiar en las CAs del SO.
- No se registran claves de API ni cabeceras de autorización.

Referencias:
    https://www.python-httpx.org/advanced/ssl/
    https://truststore.readthedocs.io/
"""
from __future__ import annotations

import os
import threading
from typing import Any

import httpx

_SSL_CONFIGURADO = False
_SSL_INFO: dict[str, Any] = {
    "verificacion": "activada",
    "fuente": "python",
    "detalle": "almacén de certificados de Python (certifi)",
}
_LOCK = threading.Lock()


def _ssl_activo_por_entorno() -> bool:
    """`LLM_SSL_SISTEMA=0` desactiva el uso del almacén del SO (nunca la verificación)."""
    return (os.getenv("LLM_SSL_SISTEMA", "1") or "1").strip().lower() not in {
        "0", "false", "no", "off"}


def configurar_ssl_sistema() -> dict[str, Any]:
    """Inyecta las CAs del sistema operativo en `ssl` (idempotente).

    Debe ejecutarse antes de crear cualquier cliente TLS. Se llama al importar
    este módulo, así que backend FastAPI, adaptadores LLM, benchmarks y scripts
    de diagnóstico comparten la misma configuración.
    """
    global _SSL_CONFIGURADO, _SSL_INFO
    with _LOCK:
        if _SSL_CONFIGURADO:
            return dict(_SSL_INFO)
        _SSL_CONFIGURADO = True
        if not _ssl_activo_por_entorno():
            _SSL_INFO = {"verificacion": "activada", "fuente": "python",
                         "detalle": "LLM_SSL_SISTEMA=0: se usa el almacén de Python"}
            return dict(_SSL_INFO)
        try:
            import truststore

            truststore.inject_into_ssl()
            _SSL_INFO = {
                "verificacion": "activada",
                "fuente": "sistema",
                "detalle": "almacén de certificados del sistema operativo (truststore)",
                "truststore": getattr(truststore, "__version__", "instalado"),
            }
        except ImportError:
            _SSL_INFO = {
                "verificacion": "activada",
                "fuente": "python",
                "detalle": ("truststore no instalado: se usa el almacén de Python. "
                            "Instala `truststore` si el equipo inspecciona TLS."),
            }
        except Exception as exc:  # nunca impedir el arranque por el almacén del SO
            _SSL_INFO = {
                "verificacion": "activada",
                "fuente": "python",
                "detalle": f"no se pudo inyectar el almacén del SO ({type(exc).__name__}); "
                           "se usa el de Python",
            }
        return dict(_SSL_INFO)


def info_ssl() -> dict[str, Any]:
    """Estado actual del contexto SSL (para `/health` y reportes)."""
    return dict(_SSL_INFO)


def crear_cliente(timeout: float | None = None,
                  headers: dict[str, str] | None = None,
                  base_url: str | None = None) -> httpx.Client:
    """Crea un `httpx.Client` con verificación de certificados activada.

    Centraliza la creación de clientes: ningún módulo debe construir su propio
    `httpx.Client` con parámetros TLS distintos. `verify=True` es explícito para
    que quede claro que la verificación no es opcional.
    """
    configurar_ssl_sistema()
    kwargs: dict[str, Any] = {
        "verify": True,
        "follow_redirects": True,
        "timeout": timeout if timeout is not None else 60.0,
    }
    if headers:
        kwargs["headers"] = headers
    if base_url:
        kwargs["base_url"] = base_url
    return httpx.Client(**kwargs)


def post(url: str, payload: Any = None, *, headers: dict[str, str] | None = None,
         timeout: float | None = None) -> httpx.Response:
    """POST JSON con la configuración TLS del proyecto.

    Se mantiene como función (y no como cliente persistente) para que el
    adaptador LLM sea fácil de probar con dobles de prueba y para no compartir
    estado de conexión entre hilos del backend.
    """
    configurar_ssl_sistema()
    return httpx.post(url, json=payload, headers=headers,
                      timeout=timeout if timeout is not None else 60.0)


def get(url: str, *, headers: dict[str, str] | None = None,
        timeout: float | None = None) -> httpx.Response:
    """GET con la misma configuración TLS que `post`."""
    configurar_ssl_sistema()
    return httpx.get(url, headers=headers,
                     timeout=timeout if timeout is not None else 30.0)


# Al importar el módulo se configura el SSL: cualquier entrada (uvicorn, script,
# notebook, test) hereda la misma política sin tener que recordarlo.
configurar_ssl_sistema()
