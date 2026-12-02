"""Validación humana: genera la plantilla anónima y calcula concordancia.

Uso:
    python scripts/validacion_humana.py                 # plantilla + rúbrica (sin LLM)
    python scripts/validacion_humana.py --con-llm qwen/qwen3.8-27b
    python scripts/validacion_humana.py --analizar reports/results/validacion_humana.csv

Nunca escribe valoraciones: la matriz sale con las casillas vacías y
`estado = pendiente` hasta que dos personas la llenen.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.comun import RESULTADOS, cargar_catalogo, escribir_csv, escribir_json, motor  # noqa: E402
from analysis.validacion_humana import (  # noqa: E402
    CRITERIOS, ESCALA, RUBRICA, analizar_concordancia, construir_matriz,
    leer_valoraciones, _texto_determinista,
)

CAMPOS = ["evaluador", "perfil", "etiqueta_anonima", "texto_presentado",
          "carrera_1", "carrera_2", "carrera_3", *CRITERIOS, "comentario", "estado"]
CAMPOS_CLAVE = ["perfil", "etiqueta_anonima", "fuente", "carreras"]
MENSAJE = "Hola, ¿qué carreras me recomiendas según mi perfil?"
RUTA_LLM = RESULTADOS / "validacion_humana_llm.json"


def fuentes_motor(catalog) -> dict[str, dict[str, tuple[str, list[str]]]]:
    engine = motor()
    return {"motor_determinista": {p.id: _texto_determinista(engine, p)
                                   for p in catalog.profiles}}


def generar_con_llm(modelo: str) -> dict:
    """Corre el agente real sobre los diez perfiles y guarda las respuestas.

    No se ejecuta en los tests: gasta cuota del proveedor. Las respuestas son
    reales del modelo indicado; si una llamada falla, se registra el modo de
    respaldo tal como lo reporta el agente (no se inventa texto).
    """
    from agent.agent import VocationalAgent
    from agent.llm_provider import LLMConfig, build_provider, cargar_dotenv, configurar_ssl_sistema

    cargar_dotenv()
    configurar_ssl_sistema()
    config = LLMConfig.from_env()
    config.model = modelo
    config.provider = "openai" if "/" in modelo and config.provider != "ollama" else config.provider
    # Generación offline del material de evaluación: puede esperar la cuota.
    config.espera_interactiva_activa = False
    agente = VocationalAgent(config=config, provider=build_provider(config))
    respuestas = {}
    for profile in agente.catalog.profiles:
        inicio = time.perf_counter()
        salida = agente.chat(None, MENSAJE, profile_id=profile.id)
        respuestas[profile.id] = {
            "texto": salida["respuesta"],
            "ids": [c["id"] for c in salida["recomendaciones"]],
            "modo": salida["modo"],
            "flujo": salida["flujo"],
            "modelo": salida["modelo"],
            "latencia_s": round(time.perf_counter() - inicio, 2),
            "tokens": salida["tokens"],
        }
        print(f"  {profile.id}: modo={salida['modo']} "
              f"ids={[c['id'] for c in salida['recomendaciones']]}")
    datos = {"modelo": modelo, "mensaje": MENSAJE, "perfiles": respuestas}
    escribir_json(RUTA_LLM, datos)
    return datos


def fuentes_llm(datos: dict) -> dict[str, dict[str, tuple[str, list[str]]]]:
    fuente = f"llm:{datos.get('modelo', 'desconocido')}"
    return {fuente: {pid: (d["texto"], d["ids"]) for pid, d in datos["perfiles"].items()}}


def escribir_rubrica() -> Path:
    lineas = [
        "# Rúbrica de validación humana (dos evaluadores independientes)",
        "",
        "Cada evaluador puntúa **por separado**, sin ver la clave de anonimización ni la",
        "valoración del otro. Escala: " + ESCALA + ".",
        "",
        "| Criterio | Qué se evalúa |",
        "|---|---|",
    ]
    for criterio, texto in RUBRICA.items():
        lineas.append(f"| `{criterio}` | {texto} |")
    lineas += [
        "",
        "## Procedimiento",
        "",
        "1. Abra `reports/results/validacion_humana.csv` (una fila por evaluador, perfil y",
        "   respuesta anonimizada).",
        "2. No abra `validacion_humana_clave.csv` hasta haber puntuado todas las filas.",
        "3. Rellene las seis columnas de 1 a 5. Deje una casilla vacía solo si el criterio",
        "   no aplica; el sistema cuenta las casillas vacías como dato faltante.",
        "4. Cambie `estado` a `completado` en las filas que haya puntuado.",
        "5. Calcule la concordancia:",
        "",
        "```powershell",
        "python scripts/validacion_humana.py --analizar reports/results/validacion_humana.csv",
        "```",
        "",
        "## Concordancia",
        "",
        "- **Kappa de Cohen ponderada (cuadrática)** para dos evaluadores: penaliza más las",
        "  discrepancias de 2+ niveles que las de 1.",
        "- **Alfa de Krippendorff (métrica ordinal)** para 3+ evaluadores o datos faltantes.",
        "- El **porcentaje de acuerdo exacto** se informa solo como referencia.",
        "- Bandas de interpretación (Landis y Koch): <0.20 insignificante, 0.20-0.40 discreto,",
        "  0.40-0.60 moderado, 0.60-0.80 sustancial, >0.80 casi perfecto.",
        "",
        "## Advertencia",
        "",
        "El sistema **no** genera valoraciones. Con la plantilla vacía el informe de",
        "concordancia queda en `sin_valoraciones` y no se reporta ningún grado de acuerdo.",
    ]
    ruta = ROOT / "reports" / "rubrica_validacion_humana.md"
    ruta.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    return ruta


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Plantilla y concordancia de validación humana")
    parser.add_argument("--con-llm", metavar="MODELO", default=None,
                        help="Genera respuestas reales del modelo indicado (gasta cuota).")
    parser.add_argument("--analizar", metavar="CSV", default=None,
                        help="Calcula concordancia sobre una plantilla ya llenada.")
    args = parser.parse_args(argv)

    if args.analizar:
        filas = leer_valoraciones(args.analizar)
        informe = analizar_concordancia(filas)
        ruta = escribir_json(RESULTADOS / "validacion_humana_concordancia.json", informe)
        print(json.dumps(informe, ensure_ascii=False, indent=2))
        print(f"JSON: {ruta}")
        return 0

    catalog = cargar_catalogo()
    fuentes = dict(fuentes_motor(catalog))
    if args.con_llm:
        print(f"Generando respuestas reales con {args.con_llm} (gasta cuota)...")
        fuentes.update(fuentes_llm(generar_con_llm(args.con_llm)))
    elif RUTA_LLM.exists():
        datos = json.loads(RUTA_LLM.read_text(encoding="utf-8"))
        fuentes.update(fuentes_llm(datos))
        print(f"Se reutilizan las respuestas guardadas de {datos.get('modelo')}")

    filas, clave = construir_matriz(catalog, fuentes)
    ruta_csv = escribir_csv(RESULTADOS / "validacion_humana.csv", filas, CAMPOS)
    ruta_clave = escribir_csv(RESULTADOS / "validacion_humana_clave.csv", clave, CAMPOS_CLAVE)
    ruta_rubrica = escribir_rubrica()
    informe = analizar_concordancia(filas)
    escribir_json(RESULTADOS / "validacion_humana_concordancia.json", informe)
    print(f"Filas de la plantilla: {len(filas)} ({len(fuentes)} fuente(s), "
          f"{len(catalog.profiles)} perfiles, 2 evaluadores)")
    print(f"CSV:     {ruta_csv}")
    print(f"Clave:   {ruta_clave}")
    print(f"Rúbrica: {ruta_rubrica}")
    print(f"Estado de concordancia: {informe['estado']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
