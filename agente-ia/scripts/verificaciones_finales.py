"""Verificaciones finales (fase 4) de tres preguntas concretas del jurado.

1. ¿Por qué la ganancia esperada de las preguntas (26.70 bits) es tan distinta de
   la realizada (0.19 bits)? Se auditan fórmulas, unidades, agregaciones y
   comparabilidad. NO se busca un resultado favorable: se busca la explicación
   correcta, aunque deje el indicador del producto mal parado.
2. ¿Por qué P02 y P06 no tienen candidatas en el escenario de costo mínimo?
3. ¿Cuántos programas técnicos quedan identificados tras corregir `es_tecnico`?

Todo se recalcula desde el motor real y se contrasta contra los artefactos ya
publicados (`preguntas_adaptativas.csv`, `pareto_resumen.json`). El script no
modifica el producto ni la metodología: solo mide.

Uso:
    python scripts/verificaciones_finales.py

Salidas:
    reports/results/verificaciones_finales.json
    reports/results/verificaciones_finales.csv (traza paso a paso de la tarea 1)
"""
from __future__ import annotations

import copy
import csv
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from analysis.comun import (  # noqa: E402
    RESULTADOS, cargar_catalogo, matriz_componentes, motor,
)
from analysis.preguntas import POLITICAS, responder  # noqa: E402
from recommender.adaptive_questions import (  # noqa: E402
    AdaptiveQuestionSelector, apply_answer, expected_information_gain,
    parse_type_answer, question_gain, shannon_entropy,
)
from recommender.preprocessing import normalize, normalize_ascii  # noqa: E402
from recommender.scoring import parse_preferences  # noqa: E402

N_CANDIDATOS_PREGUNTA = 8  # el mismo valor que usa AdaptiveQuestionSelector


def _h_prior(n: int) -> float:
    """Entropía (bits) de un prior uniforme sobre n candidatas."""
    return math.log2(n) if n > 1 else 0.0


def _redondeo(valor, cifras: int = 4):
    return None if valor is None else round(float(valor), cifras)


def _estado(engine, profile) -> dict:
    """Estado observable del perfil: candidatas, top-3, margen y empates."""
    filas = engine.rank(profile, top_k=3)["ranking"]
    top = filas[:3]
    puntajes = [f["puntaje_afinidad"] for f in top]
    return {
        "candidatas": len(filas),
        "top3": [f["id"] for f in top],
        "entropia_top3_bits": shannon_entropy(puntajes),
        "margen_top1_top2": (filas[0]["puntaje_afinidad"] - filas[1]["puntaje_afinidad"]
                             if len(filas) >= 2 else None),
        "empates": sum(1 for f in filas if f["empate_con"]),
    }


# ---------------------------------------------------------------------------
# TAREA 1: brecha entre ganancia esperada y realizada
# ---------------------------------------------------------------------------
def _replay(engine, catalog, profile, politica: str) -> dict:
    """Repite la corrida de `analysis.preguntas` guardando la partición real.

    La partición (qué candidatas caen dentro/fuera de la etiqueta) no viaja al
    CSV publicado; sin ella no se puede calcular el contrafactual de filtro. Se
    reproduce la misma secuencia (selector + respuesta sintética + apply_answer)
    para tenerla, y luego se contrasta contra el CSV.
    """
    selector = AdaptiveQuestionSelector(catalog, engine)
    carreras = {c.id: c for c in catalog.careers}
    pasos = []
    for _ in range(6):
        seleccion = selector.select(profile)
        pregunta = seleccion.get("pregunta")
        if not pregunta:
            return {"pasos": pasos, "motivo_fin": seleccion.get("motivo_fin")}
        antes = _estado(engine, profile)
        respuesta = responder(pregunta, politica, engine, profile)
        aplicado = apply_answer(profile, pregunta, respuesta, catalog)
        despues = _estado(engine, profile)

        consideradas = pregunta.get("candidatos_considerados") or []
        etiqueta = (pregunta["id"].split(":", 1)[1]
                    if pregunta.get("tipo") == "interes" and ":" in pregunta["id"] else None)
        dentro = fuera = None
        if etiqueta is not None:
            dentro = [c for c in consideradas if etiqueta in carreras[c].intereses]
            fuera = [c for c in consideradas if etiqueta not in carreras[c].intereses]
        clase = aplicado.get("cambios", {}).get("clase_respuesta")
        cambio_entropia = _h_prior(antes["candidatas"]) - _h_prior(despues["candidatas"])
        pasos.append({
            "pregunta_id": pregunta["id"],
            "tipo": pregunta.get("tipo"),
            "ganancia_esperada_bits": pregunta.get("ganancia_informacion_bits"),
            "ganancia_realizada_bits": _redondeo(max(0.0, cambio_entropia)),
            "cambio_entropia_candidatas_bits": _redondeo(cambio_entropia),
            "clase_respuesta": clase,
            "candidatas_antes": antes["candidatas"],
            "candidatas_despues": despues["candidatas"],
            "consideradas": len(consideradas),
            "dentro": len(dentro) if dentro is not None else None,
            "fuera": len(fuera) if fuera is not None else None,
            "entropia_top3_antes": _redondeo(antes["entropia_top3_bits"]),
            "entropia_top3_despues": _redondeo(despues["entropia_top3_bits"]),
            "margen_antes": _redondeo(antes["margen_top1_top2"]),
            "margen_despues": _redondeo(despues["margen_top1_top2"]),
            "top3_antes": antes["top3"],
            "top3_despues": despues["top3"],
        })
    return {"pasos": pasos, "motivo_fin": "corte_por_max_pasos"}


def _techo_filtro(engine, catalog, profile, politica: str) -> dict:
    """Máximo de bits que se obtendrían si cada respuesta se usara como FILTRO.

    Es el techo comparable con una ganancia acumulada: se parte del conjunto de
    candidatas elegibles y cada respuesta sí/no reduce el conjunto al lado
    consistente. La entropía del conjunto se mide con prior uniforme, igual que
    la ganancia esperada del producto. Si el producto no filtra, su ganancia
    realizada no puede alcanzar este techo: esa es la comparación honesta que
    faltaba en el informe anterior.
    """
    selector = AdaptiveQuestionSelector(catalog, engine)
    carreras = {c.id: c for c in catalog.careers}
    elegibles = {cid for cid, f in matriz_componentes(engine, profile).items() if f["elegible"]}
    conjunto = set(elegibles)
    aplicadas = 0
    colapso = False
    for _ in range(6):
        seleccion = selector.select(profile)
        pregunta = seleccion.get("pregunta")
        if not pregunta:
            break
        respuesta = responder(pregunta, politica, engine, profile)
        clase = apply_answer(profile, pregunta, respuesta,
                             catalog)["cambios"].get("clase_respuesta")
        if (pregunta.get("tipo") == "interes" and ":" in pregunta["id"]
                and clase in {"si", "no", "ambas"}):
            etiqueta = pregunta["id"].split(":", 1)[1]
            dentro = {c for c in conjunto if etiqueta in carreras[c].intereses}
            conjunto = (conjunto - dentro) if clase == "no" else dentro
            aplicadas += 1
            if not conjunto:
                colapso = True
                break
    techo = max(0.0, _h_prior(len(elegibles)) - _h_prior(len(conjunto)))
    return {"elegibles_iniciales": len(elegibles), "filtros_aplicados": aplicadas,
            "supervivientes": len(conjunto), "colapsa": colapso,
            "techo_filtro_bits": _redondeo(techo)}


def _leer_csv_preguntas() -> dict:
    ruta = RESULTADOS / "preguntas_adaptativas.csv"
    if not ruta.exists():
        return {}
    with ruta.open(encoding="utf-8-sig", newline="") as fh:
        return {(f["perfil"], f["politica"], int(f["paso"])): f
                for f in csv.DictReader(fh)}


def tarea1(catalog, engine) -> dict:
    publicado = _leer_csv_preguntas()
    traza: list[dict] = []
    por_politica: dict[str, dict] = {}
    discrepancias: list[str] = []

    for politica in POLITICAS:
        esperada = realizada = 0.0
        cambio_entropia_total = 0.0
        perfiles = []
        for profile in catalog.profiles:
            copia = copy.deepcopy(profile)
            corrida = _replay(engine, catalog, copia, politica)
            techo = _techo_filtro(engine, catalog, copy.deepcopy(profile), politica)
            suma_esperada = sum(p["ganancia_esperada_bits"] or 0 for p in corrida["pasos"])
            suma_realizada = sum(p["ganancia_realizada_bits"] for p in corrida["pasos"])
            suma_cambio_entropia = sum(p["cambio_entropia_candidatas_bits"]
                                       for p in corrida["pasos"])
            inicial = _estado(engine, profile)
            final = _estado(engine, copia)
            perfiles.append({
                "perfil": profile.id,
                "preguntas": len(corrida["pasos"]),
                "motivo_fin": corrida["motivo_fin"],
                "esperada_suma_bits": _redondeo(suma_esperada),
                "realizada_suma_bits": _redondeo(suma_realizada),
                "cambio_entropia_suma_bits": _redondeo(suma_cambio_entropia),
                "techo_pregunta_bits": _redondeo(_h_prior(N_CANDIDATOS_PREGUNTA)),
                "techo_filtro_bits": techo["techo_filtro_bits"],
                "filtros_aplicados": techo["filtros_aplicados"],
                "supervivientes_si_filtrara": techo["supervivientes"],
                "filtro_colapsa": techo["colapsa"],
                "candidatas_inicial": inicial["candidatas"],
                "candidatas_final": final["candidatas"],
                "delta_candidatas": final["candidatas"] - inicial["candidatas"],
                "margen_delta": _redondeo((final["margen_top1_top2"] or 0)
                                          - (inicial["margen_top1_top2"] or 0)),
                "entropia_top3_delta": _redondeo(final["entropia_top3_bits"]
                                                 - inicial["entropia_top3_bits"]),
                "top3_cambia": inicial["top3"] != final["top3"],
                "clases_respuesta": {c: sum(1 for p in corrida["pasos"]
                                            if p["clase_respuesta"] == c)
                                     for c in sorted({p["clase_respuesta"]
                                                      for p in corrida["pasos"]})},
            })
            for numero, paso in enumerate(corrida["pasos"], start=1):
                traza.append({"perfil": profile.id, "politica": politica, "paso": numero, **paso})
                clave = (profile.id, politica, numero)
                if clave in publicado:
                    fila = publicado[clave]
                    for campo in ("ganancia_esperada_bits", "ganancia_realizada_bits",
                                  "candidatas_antes", "candidatas_despues"):
                        if abs(float(fila[campo]) - float(paso[campo])) > 1e-6:
                            discrepancias.append(
                                f"{clave}: {campo} csv={fila[campo]} replay={paso[campo]}")
            esperada += suma_esperada
            realizada += suma_realizada
            cambio_entropia_total += suma_cambio_entropia

        por_politica[politica] = {
            "preguntas": sum(p["preguntas"] for p in perfiles),
            "esperada_suma_bits": _redondeo(esperada),
            "realizada_suma_bits": _redondeo(realizada),
            "cambio_entropia_suma_bits": _redondeo(cambio_entropia_total),
            "techo_filtro_bits_suma": _redondeo(sum(p["techo_filtro_bits"] for p in perfiles)),
            "perfiles": perfiles,
        }

    afin = por_politica["afin"]
    perfiles_afin = afin["perfiles"]
    pasos_afin = [p for p in traza if p["politica"] == "afin"]
    sin_cambio = sum(1 for p in pasos_afin if p["candidatas_antes"] == p["candidatas_despues"])
    crecen = sum(1 for p in pasos_afin if p["candidatas_despues"] > p["candidatas_antes"])
    decrecen = sum(1 for p in pasos_afin if p["candidatas_despues"] < p["candidatas_antes"])
    no_info = {"no_se", "prefiero_no", "desconocido"}
    pasos_no_info = [p for p in pasos_afin if p["clase_respuesta"] in no_info]
    techo_total = afin["techo_filtro_bits_suma"]
    esperada_total = afin["esperada_suma_bits"]

    causas = [
        {
            "id": "c1_objeto_de_la_medida",
            "titulo": "Las dos cifras miden objetos distintos",
            "detalle": ("La ganancia esperada mide información sobre QUÉ CARRERA es la correcta "
                        "bajo un prior uniforme sobre las candidatas de la pregunta. La ganancia "
                        "realizada implementada mide cuánto se redujo el NÚMERO de candidatas "
                        "elegibles. Una pregunta que reordena sin eliminar tiene ganancia "
                        "realizada 0 por construcción, aunque cambie el top-3."),
            "evidencia": {"pasos_afin": len(pasos_afin),
                          "pasos_sin_cambio_de_candidatas": sin_cambio,
                          "pasos_que_reducen": decrecen, "pasos_que_aumentan": crecen},
        },
        {
            "id": "c2_el_conjunto_puede_crecer",
            "titulo": "Responder intereses puede AMPLIAR el conjunto elegible",
            "detalle": ("Una carrera entra al ranking solo si su evidencia de intereses supera el "
                        "umbral. Añadir intereses activa carreras que antes no eran candidatas, "
                        "así que el conjunto puede crecer y la 'reducción' ser negativa. Por eso "
                        "la suma de candidatas de la política `afin` es negativa aunque su "
                        "ganancia realizada sea positiva."),
            "evidencia": {"delta_candidatas_total_afin": sum(p["delta_candidatas"]
                                                             for p in perfiles_afin),
                          "cambio_entropia_total_afin_bits": afin[
                              "cambio_entropia_suma_bits"],
                          "pasos_afin_con_cambio_negativo": sum(
                              1 for p in pasos_afin
                              if p["cambio_entropia_candidatas_bits"] < 0),
                          "perfiles_que_crecen": [p["perfil"] for p in perfiles_afin
                                                  if p["delta_candidatas"] > 0]},
        },
        {
            "id": "c3_no_aditividad",
            "titulo": "La ganancia esperada NO es aditiva",
            "detalle": ("Cada pregunta se puntúa con un prior uniforme nuevo sobre las 8 mejores "
                        "candidatas de ese momento (máximo 3 bits por pregunta). Sumar esas "
                        "ganancias como información acumulada sobre la misma variable infla el "
                        "total: la misma incertidumbre se cuenta varias veces. El techo realista "
                        "es la reducción de entropía que un filtro lograría con esas mismas "
                        "respuestas."),
            "evidencia": {"techo_por_pregunta_bits": round(_h_prior(N_CANDIDATOS_PREGUNTA), 4),
                          "esperada_suma_afin": esperada_total,
                          "techo_filtro_afin": techo_total,
                          "esperada_sobre_techo_filtro": (round(esperada_total / techo_total, 2)
                                                          if techo_total else None),
                          "esperada_sobre_techo_por_pregunta": round(
                              esperada_total / (_h_prior(N_CANDIDATOS_PREGUNTA)
                                                * len(perfiles_afin)), 3)},
        },
        {
            "id": "c4_respuestas_no_informativas",
            "titulo": "El 'no sé' cobra esperanza y no paga realidad",
            "detalle": ("La ganancia esperada supone una respuesta sí/no cooperativa. Si el "
                        "estudiante responde 'no estoy seguro/a' no se actualiza nada, pero la "
                        "ganancia esperada de esa pregunta ya se había contado. Con la política "
                        "todo 'no sé' se suman "
                        f"{_redondeo(por_politica['no_se']['esperada_suma_bits']):.2f} bits "
                        "esperados, no se aplica ningún filtro y el cambio de entropía es 0.00."),
            "evidencia": {"pasos_afin_con_respuesta_no_informativa": len(pasos_no_info),
                          "esperada_de_esos_pasos_bits": _redondeo(
                              sum(p["ganancia_esperada_bits"] or 0 for p in pasos_no_info)),
                          "politica_no_se_esperada_bits": por_politica["no_se"][
                              "esperada_suma_bits"],
                          "politica_no_se_realizada_bits": por_politica["no_se"][
                              "realizada_suma_bits"],
                          "politica_no_se_techo_filtro_bits": por_politica["no_se"][
                              "techo_filtro_bits_suma"]},
        },
        {
            "id": "c5_beneficio_real_esta_en_el_orden",
            "titulo": "El beneficio medido del producto está en el ORDEN, no en el filtrado",
            "detalle": ("Con la política `afin` el margen top-1/top-2 crece y el top-3 cambia en "
                        "algunos perfiles. Esa es la mejora visible para el estudiante; en bits "
                        "de reducción de candidatas no se ve porque el producto no descarta "
                        "carreras por una sola etiqueta."),
            "evidencia": {"margen_delta_total": _redondeo(sum(p["margen_delta"] or 0
                                                              for p in perfiles_afin)),
                          "perfiles_con_top3_distinto": sum(1 for p in perfiles_afin
                                                            if p["top3_cambia"]),
                          "entropia_top3_delta_total": _redondeo(
                              sum(p["entropia_top3_delta"] or 0 for p in perfiles_afin))},
        },
    ]

    formulas = [
        {"descripcion": "H(prior uniforme, 8 candidatas)",
         "calculado_a_mano": 3.0, "implementado": round(_h_prior(8), 4)},
        {"descripcion": "Ganancia esperada partición 4/4",
         "calculado_a_mano": 1.0, "implementado": round(expected_information_gain([4, 4]), 4)},
        {"descripcion": "Ganancia esperada partición 6/2",
         "calculado_a_mano": round(3 - (6 / 8) * math.log2(6) - (2 / 8) * math.log2(2), 4),
         "implementado": round(expected_information_gain([6, 2]), 4)},
        {"descripcion": "Ganancia esperada partición degenerada 8/0",
         "calculado_a_mano": 0.0, "implementado": round(expected_information_gain([8, 0]), 4)},
        {"descripcion": "Ganancia realizada = log2(15) - log2(12)",
         "calculado_a_mano": round(math.log2(15) - math.log2(12), 4),
         "implementado": round(_h_prior(15) - _h_prior(12), 4)},
        {"descripcion": "question_gain sobre 8 candidatas con la etiqueta en 3",
         "calculado_a_mano": round(expected_information_gain([3, 5]), 4),
         "implementado": round(question_gain([f"C{i:02d}" for i in range(1, 9)],
                                             [[f"C{i:02d}" for i in range(1, 4)],
                                              [f"C{i:02d}" for i in range(4, 9)]]), 4)},
    ]

    return {
        "resumen": {
            "esperada_total_afin_bits": esperada_total,
            "realizada_total_afin_bits": afin["realizada_suma_bits"],
            "cambio_entropia_total_afin_bits": afin["cambio_entropia_suma_bits"],
            "techo_filtro_total_afin_bits": techo_total,
            "preguntas_afin": afin["preguntas"],
            "conclusion": (
                f"{esperada_total:.2f} bits esperados y "
                f"{afin['realizada_suma_bits']:.2f} bits de reducción recortada no son "
                "comparables: el primero es una suma de heurísticas de exploración no "
                "aditivas; el segundo mide reducción del conjunto de candidatas, que el "
                "producto no hace por diseño. El cambio firmado de entropía "
                f"({afin['cambio_entropia_suma_bits']:.2f} bits) es la lectura correcta e "
                "incluye los pasos en los que el conjunto CRECE. La comparación correcta "
                "es contra el techo de filtro y contra el efecto en el orden (margen y "
                "top-3)."),
        },
        "formulas_verificadas": formulas,
        "causas": causas,
        "por_politica": por_politica,
        "integridad_vs_csv_publicado": {"discrepancias": discrepancias,
                                        "filas_comparadas": len(publicado)},
        "traza": traza,
    }

# ---------------------------------------------------------------------------
# TAREA 3: P02 y P06 sin candidatas en costo_min_registrado
# ---------------------------------------------------------------------------
def tarea3(catalog, engine) -> dict:
    catalogo = {c.id: c for c in catalog.careers}
    sin_min = [c.id for c in catalog.careers if c.costo_min == 0]
    con_max = [cid for cid in sin_min if catalogo[cid].costo_max > 0]
    detalle = {}
    for pid in ("P02", "P06"):
        profile = catalog.profile_by_id(pid)
        matriz = matriz_componentes(engine, profile)
        elegibles = [f for f in matriz.values() if f["elegible"]]
        elegibles.sort(key=lambda f: -f["afinidad"])
        detalle[pid] = {
            "presupuesto_declarado": profile.presupuesto_mensual_soles,
            "intereses": sorted(profile.intereses),
            "elegibles": len(elegibles),
            "elegibles_con_costo_min_cero": sum(1 for f in elegibles if f["costo_min"] == 0),
            "carreras": [{"id": f["id"], "nombre": f["nombre"], "tipo": f["tipo"],
                          "costo_min": f["costo_min"], "costo_max": f["costo_max"]}
                         for f in elegibles],
        }

    pareto = json.loads((RESULTADOS / "pareto_resumen.json").read_text(encoding="utf-8"))
    filas_pareto = []
    with (RESULTADOS / "pareto.csv").open(encoding="utf-8-sig", newline="") as fh:
        for fila in csv.DictReader(fh):
            if fila["perfil"] in {"P02", "P06"}:
                filas_pareto.append(fila)
    literal = [{"perfil": f["perfil"], "carrera": f["carrera"], "costo_ref": f["costo_ref"],
                "afinidad": f["afinidad"], "no_dominado": f["no_dominado"]}
               for f in filas_pareto if f["escenario"] == "costo_min_literal"]
    maximo = [{"perfil": f["perfil"], "carrera": f["carrera"], "costo_ref": f["costo_ref"],
               "afinidad": f["afinidad"], "no_dominado": f["no_dominado"]}
              for f in filas_pareto if f["escenario"] == "costo_max"]

    return {
        "catalogo": {
            "carreras": len(catalog.careers),
            "con_costo_min_cero": len(sin_min),
            "de_esas_con_costo_max_positivo": len(con_max),
            "lectura": ("costo_min = 0 con costo_max > 0 no es gratuidad: es un mínimo no "
                        "registrado. La regla del escenario principal es no inventar ese dato."),
            "ids": sin_min,
        },
        "perfiles": detalle,
        "fronteras_publicadas": {pid: pareto["perfiles"][pid]["frontera"]
                                 for pid in ("P02", "P06")},
        "candidatas_publicadas": {pid: pareto["perfiles"][pid]["candidatas"]
                                  for pid in ("P02", "P06")},
        "elegibles_publicadas": {pid: pareto["perfiles"][pid]["elegibles"]
                                 for pid in ("P02", "P06")},
        "escenario_literal": literal,
        "escenario_costo_max": maximo,
        "explicacion": ("En P02 las 13 carreras con evidencia suficiente tienen costo mínimo no "
                        "registrado; en P06 las 12. El escenario principal excluye del eje de "
                        "costo a toda carrera con mínimo no registrado, así que no queda ninguna "
                        "candidata que graficar. No es un error del cálculo: es el resultado de "
                        "no imputar un costo. Los escenarios alternativos sí tienen frontera y "
                        "muestran el efecto perverso de tomar el 0 al pie de la letra."),
    }


# ---------------------------------------------------------------------------
# TAREA 4: programas técnicos identificados
# ---------------------------------------------------------------------------
def tarea4(catalog, engine) -> dict:
    tecnicas = [c for c in catalog.careers if c.es_tecnico]
    universidades = [c for c in catalog.careers if not c.es_tecnico]
    tipos: dict[str, int] = {}
    for c in catalog.careers:
        tipos[c.tipo] = tipos.get(c.tipo, 0) + 1

    profile = catalog.profile_by_id("P06")
    flags = parse_preferences(profile)
    ejemplo_tecnica = tecnicas[0]
    ejemplo_universitaria = universidades[0]
    pref_tecnica = engine.componente_preferencias(profile, ejemplo_tecnica)
    pref_universitaria = engine.componente_preferencias(profile, ejemplo_universitaria)

    return {
        "total_carreras": len(catalog.careers),
        "tecnicas_identificadas": len(tecnicas),
        "universitarias_identificadas": len(universidades),
        "distribucion_por_tipo_declarado": tipos,
        "ids_tecnicas": [c.id for c in tecnicas],
        "nombres_tecnicas": [f"{c.id} {c.nombre}" for c in tecnicas],
        "demostracion_del_defecto": {
            "tipo_crudo": ejemplo_tecnica.tipo,
            "normalize_conserva_tilde": normalize(ejemplo_tecnica.tipo),
            "contiene_tecnico_sin_tilde": "tecnico" in normalize(ejemplo_tecnica.tipo),
            "normalize_ascii": normalize_ascii(ejemplo_tecnica.tipo),
            "contiene_tecnico_con_normalize_ascii": "tecnico" in normalize_ascii(
                ejemplo_tecnica.tipo),
            "lectura": ("Con `normalize` la comparación daba False para «Programa técnico»: "
                        "0 de 40 carreras técnicas y componente de preferencias constante. Con "
                        "`normalize_ascii` da True."),
        },
        "efecto_en_preferencias": {
            "perfil": profile.id,
            "preferencias_tipo": sorted(profile.preferencias_tipo),
            "flags": {k: v for k, v in flags.items() if v},
            "carrera_tecnica": ejemplo_tecnica.id,
            "score_componente_tecnica": pref_tecnica["score"],
            "carrera_universitaria": ejemplo_universitaria.id,
            "score_componente_universitaria": pref_universitaria["score"],
        },
        "verificacion_parseo_respuesta": {
            "entrada": "quiero un programa técnico",
            "salida": sorted(parse_type_answer("quiero un programa técnico")),
        },
    }


# ---------------------------------------------------------------------------
def main() -> int:
    catalog = cargar_catalogo()
    engine = motor()
    print("Tarea 1: brecha de ganancia esperada vs realizada...", flush=True)
    r1 = tarea1(catalog, engine)
    print(f"  esperada(afin)={r1['resumen']['esperada_total_afin_bits']} bits  "
          f"realizada={r1['resumen']['realizada_total_afin_bits']} bits  "
          f"cambio_firmado={r1['resumen']['cambio_entropia_total_afin_bits']} bits  "
          f"techo_filtro={r1['resumen']['techo_filtro_total_afin_bits']} bits  "
          f"discrepancias_csv={len(r1['integridad_vs_csv_publicado']['discrepancias'])}")
    print("Tarea 3: Pareto de P02 y P06...", flush=True)
    r3 = tarea3(catalog, engine)
    for pid, datos in r3["perfiles"].items():
        print(f"  {pid}: elegibles={datos['elegibles']} con costo_min=0="
              f"{datos['elegibles_con_costo_min_cero']}")
    print("Tarea 4: programas técnicos...", flush=True)
    r4 = tarea4(catalog, engine)
    print(f"  técnicas={r4['tecnicas_identificadas']}/{r4['total_carreras']}")

    salida = {
        "fecha_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "t1_brecha_ganancia": r1,
        "t3_pareto_sin_candidatas": r3,
        "t4_programas_tecnicos": r4,
    }
    destino = RESULTADOS / "verificaciones_finales.json"
    destino.write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")

    campos = ["perfil", "politica", "paso", "pregunta_id", "tipo", "clase_respuesta",
              "ganancia_esperada_bits", "ganancia_realizada_bits",
              "cambio_entropia_candidatas_bits", "consideradas", "dentro",
              "fuera", "candidatas_antes", "candidatas_despues", "entropia_top3_antes",
              "entropia_top3_despues", "margen_antes", "margen_despues",
              "top3_antes", "top3_despues"]
    ruta_csv = RESULTADOS / "verificaciones_finales.csv"
    with ruta_csv.open("w", newline="", encoding="utf-8-sig") as fh:
        escritor = csv.DictWriter(fh, fieldnames=campos, extrasaction="ignore")
        escritor.writeheader()
        for fila in r1["traza"]:
            escritor.writerow({**fila,
                               "top3_antes": ";".join(fila["top3_antes"]),
                               "top3_despues": ";".join(fila["top3_despues"])})
    print(f"\nJSON: {destino}")
    print(f"CSV:  {ruta_csv}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())






