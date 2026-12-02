"""Flujos conversacionales de varios turnos con LLM real (fase 4, tareas 6 y 7).

Recorre conversaciones completas de P01, P08 y P10 y registra, turno por turno:
herramientas solicitadas y ejecutadas, cambios efectivos del perfil, pregunta
adaptativa pendiente, tarjetas del motor y desglose de latencia.

Diferencia explícitamente (tarea 7):
  * `latencia_total_s`   -> lo que espera el estudiante (reloj de pared).
  * `latencia_llm_s`     -> tiempo dentro del proveedor (suma de llamadas).
  * `espera_cuota_s`     -> espera por límite de cuota (tope 8 s en interactivo).
El tope de 8 s NO es un tope de latencia total: es solo el techo de la espera
por cuota. Se registran los tres valores para no confundirlos.

Los resultados se guardan en un archivo propio de la fase (`postfix_tecnico`)
para no mezclarlos con los benchmarks anteriores a la corrección de `es_tecnico`.

Uso:
    python scripts/flujos_multiturno.py                 # Groq con el modelo del .env
    python scripts/flujos_multiturno.py --provider mock  # ensayo sin red
"""
from __future__ import annotations

import argparse
import json
import os
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from agent.agent import VocationalAgent  # noqa: E402
from agent.http_client import configurar_ssl_sistema, info_ssl  # noqa: E402
from agent.llm_provider import (  # noqa: E402
    GROQ_BASE_URL, LLMConfig, MockProvider, build_provider, cargar_dotenv,
)

FLUJOS: list[dict] = [
    {
        "perfil": "P01",
        "descripcion": "Intereses tecnológicos ambiguos: elegir entre programar y armar redes.",
        "mensajes": [
            "Me gustan las computadoras y armar cosas, pero no sé si programar o armar redes.",
            "Sí, me interesa programar.",
            "¿Qué diferencia hay entre C28 y C02?",
        ],
    },
    {
        "perfil": "P08",
        "descripcion": "Presión familiar por ingeniería civil frente al interés por el arte.",
        "mensajes": [
            "Mi papá quiere que sea ingeniero civil, pero a mí me gusta dibujar y el arte.",
            "No, no me interesa la gestión de proyectos.",
            "¿Cuánto cuesta C21 y qué requisitos pide?",
        ],
    },
    {
        "perfil": "P10",
        "descripcion": "Indecisión vocacional: explorar varias áreas antes de decidir.",
        "mensajes": [
            "No sé qué estudiar, me gustan varias cosas y nadie me orienta.",
            "Sí, me interesa diseñar.",
            "Me gustaría empezar a trabajar pronto.",
            "¿Qué carreras me recomiendas con eso?",
        ],
    },
]

CAMPOS_PERFIL = ("intereses", "intereses_descartados", "preferencias_tipo",
                 "preguntas_realizadas", "presupuesto_mensual_soles", "preferencia")


def _config(provider: str, modelo: str | None) -> LLMConfig:
    cargar_dotenv()
    configurar_ssl_sistema()
    cfg = LLMConfig.from_env()
    if provider == "groq":
        cfg.provider = "openai"
        cfg.base_url = GROQ_BASE_URL
        cfg.api_key = os.getenv("GROQ_API_KEY") or os.getenv("LLM_API_KEY")
        cfg.model = modelo or os.getenv("LLM_MODEL") or "openai/gpt-oss-120b"
    elif modelo:
        cfg.model = modelo
    # Modo interactivo: el mismo tope de espera de cuota que usa la API.
    cfg.espera_interactiva_activa = True
    return cfg


def _perfil_resumido(session) -> dict:
    datos = session.profile.to_dict()
    return {k: datos.get(k) for k in CAMPOS_PERFIL}


def _diff(antes: dict, despues: dict) -> dict:
    cambios = {}
    for campo in CAMPOS_PERFIL:
        if antes.get(campo) != despues.get(campo):
            cambios[campo] = {"antes": antes.get(campo), "despues": despues.get(campo)}
    return cambios

def correr_flujo(agente: VocationalAgent, flujo: dict, pausa_turno: float = 0.0) -> dict:
    # La sesión se crea ANTES del primer turno para que el diff del turno 1 se
    # mida contra el perfil inicial real (no contra None): si no, los valores
    # precargados del CSV aparecerían como "cambios" del agente.
    sesion_inicial, _ = agente._obtener_sesion(None, flujo["perfil"])
    session_id = sesion_inicial.id
    antes = _perfil_resumido(sesion_inicial)
    turnos = []
    for numero, mensaje in enumerate(flujo["mensajes"], start=1):
        if pausa_turno and numero > 1:
            # La cuota gratuita de Groq es por minuto: sin pausa, el segundo turno
            # puede no caber y el turno se responde con el motor (respaldo honesto,
            # pero no es lo que se quiere medir aquí).
            time.sleep(pausa_turno)
        inicio = time.perf_counter()
        salida = agente.chat(session_id, mensaje, profile_id=flujo["perfil"])
        latencia = time.perf_counter() - inicio
        session_id = salida["session_id"]
        session = agente.store.obtener(session_id)
        despues = _perfil_resumido(session)
        tiempos = salida.get("tiempos_ms") or {}
        llamadas = salida["herramienta_llamadas"]
        turnos.append({
            "turno": numero,
            "mensaje": mensaje,
            "latencia_total_s": round(latencia, 3),
            "latencia_llm_s": round(float(tiempos.get("llm_ms") or 0) / 1000, 3),
            "espera_cuota_s": round(float(tiempos.get("espera_cuota_ms") or 0) / 1000, 3),
            "modo": salida["modo"],
            "flujo": salida.get("flujo"),
            "limite_cuota_s": salida.get("limite_cuota_s"),
            "aviso_cuota": salida.get("aviso_cuota"),
            "herramientas_solicitadas": [c["herramienta"] for c in llamadas],
            "herramientas_ok": all(c.get("ok") for c in llamadas) if llamadas else None,
            "argumentos": [c.get("argumentos") for c in llamadas],
            "cambios_de_perfil": _diff(antes, despues),
            "perfil_despues": despues,
            "pregunta_pendiente": (salida.get("pregunta_pendiente") or {}).get("id"),
            "pregunta_texto": (salida.get("pregunta_pendiente") or {}).get("pregunta"),
            "tarjetas": [{"id": c["id"], "afinidad": c["puntaje_afinidad"],
                          "evidencia": c["nivel_evidencia_intereses"],
                          "exploratoria": c["es_alternativa_exploratoria"]}
                         for c in salida["recomendaciones"]],
            "tokens": salida.get("tokens"),
            "llamadas_llm": len(salida.get("peticiones_llm") or []),
            "calidad": (salida.get("calidad_respuesta") or {}).get("mensaje"),
            "nota_verificacion": salida.get("nota_verificacion"),
            "error_llm": salida.get("error_llm"),
            "respuesta": salida["respuesta"],
        })
        antes = despues
    return {"perfil": flujo["perfil"], "descripcion": flujo["descripcion"], "turnos": turnos}


def resumir_latencia(flujos: list[dict]) -> dict:
    turnos = [t for f in flujos for t in f["turnos"]]
    totales = [t["latencia_total_s"] for t in turnos]
    llm = [t["latencia_llm_s"] for t in turnos]
    cuota = [t["espera_cuota_s"] for t in turnos]
    return {
        "turnos_medidos": len(turnos),
        "latencia_total_s": {"mediana": round(statistics.median(totales), 3),
                             "maxima": round(max(totales), 3),
                             "minima": round(min(totales), 3)},
        "latencia_llm_s": {"mediana": round(statistics.median(llm), 3),
                           "maxima": round(max(llm), 3)},
        "espera_cuota_s": {"total": round(sum(cuota), 3), "maxima": round(max(cuota), 3),
                           "turnos_con_espera": sum(1 for c in cuota if c > 0)},
        "tope_interactivo_observado_s": sorted({(t["limite_cuota_s"] or {}).get("activo_s")
                                               for t in turnos},
                                              key=lambda v: (v is None, v)),
        "lectura": ("`espera_cuota_s` es solo la espera por límite de cuota del proveedor. "
                    "`latencia_total_s` incluye red, modelo, herramientas y verificación; no "
                    "está acotada por el tope de 8 s. El tope de 120 s de LLM_TIMEOUT sí acota "
                    "cada llamada individual."),
    }

def main() -> int:
    parser = argparse.ArgumentParser(description="Flujos de varios turnos con LLM real")
    parser.add_argument("--provider", default="groq", choices=("groq", "mock", "ollama"))
    parser.add_argument("--model", default=None)
    parser.add_argument("--pause", type=float, default=3.0)
    parser.add_argument("--pause-turno", type=float, default=1.0,
                        help="segundos entre turnos (la cuota de Groq es por minuto)")
    args = parser.parse_args()

    config = _config(args.provider, args.model)
    if args.provider == "groq" and not config.api_key:
        print("Sin GROQ_API_KEY/LLM_API_KEY: no se ejecuta (no se inventan resultados).")
        return 2
    proveedor = MockProvider(config) if args.provider == "mock" else build_provider(config)
    agente = VocationalAgent(config=config, provider=proveedor)

    flujos = []
    for indice, flujo in enumerate(FLUJOS):
        print(f"[{flujo['perfil']}] {flujo['descripcion']}", flush=True)
        resultado = correr_flujo(agente, flujo, pausa_turno=args.pause_turno)
        flujos.append(resultado)
        for turno in resultado["turnos"]:
            print(json.dumps({"perfil": resultado["perfil"], "turno": turno["turno"],
                              "latencia_total_s": turno["latencia_total_s"],
                              "modo": turno["modo"],
                              "herramientas": turno["herramientas_solicitadas"],
                              "pregunta": turno["pregunta_pendiente"],
                              "tarjetas": [c["id"] for c in turno["tarjetas"]]},
                             ensure_ascii=False), flush=True)
        if args.pause and indice < len(FLUJOS) - 1:
            time.sleep(args.pause)

    resumen = resumir_latencia(flujos)
    salida = {
        "fase": "postfix_tecnico",
        "fecha_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "proveedor": args.provider,
        "modelo": config.model,
        "base_url": config.base_url,
        "ssl": info_ssl(),
        "ajustes": {
            "fast_path": os.getenv("LLM_FAST_PATH"),
            "modo_interactivo": os.getenv("LLM_MODO_INTERACTIVO"),
            "espera_maxima_cuota_s": config.espera_maxima_cuota_s,
            "espera_interactiva_activa": config.espera_interactiva_activa,
            "timeout_s": config.timeout,
        },
        "latencia": resumen,
        "flujos": flujos,
    }
    destino = ROOT / "reports" / "results" / (
        "flujos_multiturno_postfix.json" if args.provider == "groq"
        else f"flujos_multiturno_{args.provider}.json")
    destino.write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")
    if args.provider == "groq":
        (ROOT / "reports" / "results" / "latencia_interactiva.json").write_text(
            json.dumps({"fase": salida["fase"], "fecha_utc": salida["fecha_utc"],
                        "proveedor": args.provider, "modelo": config.model,
                        "ajustes": salida["ajustes"], **resumen},
                       ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(resumen, ensure_ascii=False, indent=2))
    print(f"\nGuardado en {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


