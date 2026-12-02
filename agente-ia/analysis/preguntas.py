"""Evaluación de las preguntas adaptativas (M2) con escenarios SINTÉTICOS.

Las respuestas NO son de estudiantes: se generan con tres políticas explícitas
(circular, "no sé" y rechazo). Sirven para auditar la mecánica (entropía,
ganancia esperada vs. realizada, efecto en el ranking), no para afirmar mejoras
de precisión. Todo escenario se rotula como `sintetico_declarado`.
"""
from __future__ import annotations

import math

from recommender.adaptive_questions import (
    AdaptiveQuestionSelector, apply_answer, expected_information_gain, shannon_entropy,
)

from .comun import cargar_catalogo, jaccard, kendall_tau_b, matriz_componentes, motor

POLITICAS = ("afin", "no_se", "rechazo")
MAX_PASOS = 6


def _entropia_candidatos(n: int) -> float:
    """Entropía (bits) del prior uniforme sobre n candidatas."""
    return math.log2(n) if n > 1 else 0.0


def _estado(engine, profile) -> dict:
    ranking = engine.rank(profile, top_k=3)
    filas = ranking["ranking"]
    top = filas[:3]
    puntajes = [f["puntaje_afinidad"] for f in top]
    return {
        "candidatas": len(filas),
        "top3": [f["id"] for f in top],
        "afinidad_top3": puntajes,
        "entropia_top3_bits": round(shannon_entropy(puntajes), 4),
        "margen_top1_top2": (round(filas[0]["puntaje_afinidad"] - filas[1]["puntaje_afinidad"], 4)
                             if len(filas) >= 2 else None),
        "empates": sum(1 for f in filas if f["empate_con"]),
        "fuerte_en_top3": sum(1 for f in top if f["nivel_evidencia_intereses"] == "fuerte"),
        "orden_completo": {f["id"]: f["puntaje_afinidad"] for f in filas},
    }


def responder(question: dict, politica: str, engine, profile) -> str:
    """Respuesta sintética según la política declarada."""
    if politica == "no_se":
        return "No estoy seguro/a"
    if politica == "rechazo":
        return "No, no me interesa"
    qid = question.get("id", "")
    if question.get("tipo") == "interes":
        etiqueta = qid.split(":", 1)[1]
        top1 = engine.rank(profile, top_k=1)["top"]
        intereses = (top1[0]["intereses_coincidentes"] if top1 else []) or []
        carrera = engine.catalog.by_id(top1[0]["id"]) if top1 else None
        objetivo = set(carrera.intereses) if carrera else set()
        return "Sí, me interesa" if etiqueta in objetivo else "No, no me interesa"
    if qid == "preferencia:tipo":
        return "ambos"
    if qid == "preferencia:duracion":
        return "trabajar pronto"
    if qid == "presupuesto:rango":
        return "entre 900 y 1500"
    return "Me gusta programar, dibujar y ayudar a personas"


def evaluar_politica(catalog, engine, profile, politica: str) -> dict:
    selector = AdaptiveQuestionSelector(catalog, engine)
    pasos = []
    for _ in range(MAX_PASOS):
        seleccion = selector.select(profile)
        pregunta = seleccion.get("pregunta")
        if not pregunta:
            motivo = seleccion.get("motivo_fin")
            break
        antes = _estado(engine, profile)
        respuesta = responder(pregunta, politica, engine, profile)
        aplicado = apply_answer(profile, pregunta, respuesta, catalog)
        despues = _estado(engine, profile)
        comunes = [i for i in antes["orden_completo"] if i in despues["orden_completo"]]
        tau = kendall_tau_b([antes["orden_completo"][i] for i in comunes],
                            [despues["orden_completo"][i] for i in comunes])
        # Cambio FIRMADO de la entropía del conjunto de candidatas
        # (log2 n antes - log2 n después). Es negativo cuando la respuesta
        # AMPLÍA el conjunto (caso posible: aceptar un interés activa carreras
        # que no tenían evidencia suficiente). Se publica tal cual, sin recortar.
        cambio_entropia = (_entropia_candidatos(antes["candidatas"])
                           - _entropia_candidatos(despues["candidatas"]))
        pasos.append({
            "pregunta_id": pregunta["id"],
            "tipo": pregunta.get("tipo"),
            "ganancia_esperada_bits": pregunta.get("ganancia_informacion_bits"),
            # Métrica histórica: reducción de entropía recortada en 0. Se
            # conserva para comparar con los CSV ya publicados, pero NO es el
            # cambio de entropía: ver `cambio_entropia_candidatas_bits`.
            "ganancia_realizada_bits": round(max(0.0, cambio_entropia), 4),
            "cambio_entropia_candidatas_bits": round(cambio_entropia, 4),
            "respuesta_sintetica": respuesta,
            "clase_respuesta": aplicado.get("cambios", {}).get("clase_respuesta"),
            "candidatas_antes": antes["candidatas"],
            "candidatas_despues": despues["candidatas"],
            "jaccard_top3": round(jaccard(antes["top3"], despues["top3"]), 4),
            "tau_ranking": None if tau is None else round(tau, 4),
            "empates_antes": antes["empates"],
            "empates_despues": despues["empates"],
            "margen_antes": antes["margen_top1_top2"],
            "margen_despues": despues["margen_top1_top2"],
            "entropia_top3_antes": antes["entropia_top3_bits"],
            "entropia_top3_despues": despues["entropia_top3_bits"],
            "fuerte_en_top3_antes": antes["fuerte_en_top3"],
            "fuerte_en_top3_despues": despues["fuerte_en_top3"],
        })
    else:
        motivo = "corte_por_max_pasos"
    return {"pasos": pasos, "motivo_fin": motivo}


def verificar_entropia() -> dict:
    """Comprobaciones analíticas de las funciones de entropía del módulo M2.

    Se comparan con valores calculados a mano; si alguno no coincide, la
    "ganancia de información" del producto no sería la que dice ser.
    """
    casos = [
        {"descripcion": "prior uniforme sobre 8 candidatas", "n": 8,
         "entropia_bits": round(_entropia_candidatos(8), 4),
         "shannon_implementada": round(shannon_entropy([1] * 8), 4)},
        {"descripcion": "partición 4/4", "sizes": [4, 4],
         "ganancia_esperada": round(expected_information_gain([4, 4]), 4)},
        {"descripcion": "partición 6/2", "sizes": [6, 2],
         "ganancia_esperada": round(expected_information_gain([6, 2]), 4)},
        {"descripcion": "partición 1/7", "sizes": [1, 7],
         "ganancia_esperada": round(expected_information_gain([1, 7]), 4)},
        {"descripcion": "partición degenerada (todo en un lado)", "sizes": [8, 0],
         "ganancia_esperada": round(expected_information_gain([8, 0]), 4)},
        {"descripcion": "distribución sesgada [0.9,0.05,0.05]",
         "entropia_bits": round(shannon_entropy([0.9, 0.05, 0.05]), 4)},
    ]
    return {
        "casos": casos,
        "supuestos": [
            "Prior uniforme sobre las carreras candidatas actuales.",
            "Cada pregunta es una partición binaria (la carrera contiene la etiqueta o no).",
            "La ganancia es la información mutua entre la partición y el prior uniforme.",
            "Las respuestas 'no sé' y 'prefiero no responder' NO entran en el cálculo: la "
            "ganancia esperada supone que el estudiante responde sí/no, así que sobreestima "
            "la utilidad cuando el estudiante no colabora.",
            "La ganancia realizada es el CAMBIO FIRMADO de entropía del conjunto de "
            "candidatas (log2 n antes - log2 n después). Puede ser negativa: aceptar un "
            "interés puede activar carreras que antes no tenían evidencia suficiente. La "
            "columna `ganancia_realizada_bits` conserva el recorte en 0 de las corridas "
            "anteriores; `cambio_entropia_candidatas_bits` publica el valor sin recortar.",
        ],
        "limitacion": ("La entropía se calcula sobre afinidades del top-3 en la métrica "
                       "'entropia_top3_bits' y sobre el conjunto de candidatas en la ganancia. "
                       "Ninguna de las dos es una distribución de probabilidad vocacional."),
    }


def evaluar_todo(catalog=None) -> dict:
    """Corre las tres políticas sintéticas sobre los diez perfiles."""
    import copy

    catalog = catalog or cargar_catalogo()
    engine = motor()
    filas: list[dict] = []
    resumen = {"politicas": {}, "verificacion_entropia": verificar_entropia()}
    for politica in POLITICAS:
        escenarios = []
        for profile in catalog.profiles:
            copia = copy.deepcopy(profile)
            resultado = evaluar_politica(catalog, engine, copia, politica)
            inicial = _estado(engine, profile)
            final = _estado(engine, copia)
            escenarios.append({
                "perfil": profile.id,
                "politica": politica,
                "preguntas": len(resultado["pasos"]),
                "motivo_fin": resultado["motivo_fin"],
                "top3_inicial": inicial["top3"],
                "top3_final": final["top3"],
                "jaccard_top3_final_vs_inicial": round(
                    jaccard(inicial["top3"], final["top3"]), 4),
                "pasos_que_cambian_top3": sum(1 for p in resultado["pasos"]
                                              if p["jaccard_top3"] < 1),
                "empates_inicial": inicial["empates"],
                "empates_final": final["empates"],
                "candidatas_inicial": inicial["candidatas"],
                "candidatas_final": final["candidatas"],
                "margen_inicial": inicial["margen_top1_top2"],
                "margen_final": final["margen_top1_top2"],
                "fuerte_en_top3_inicial": inicial["fuerte_en_top3"],
                "fuerte_en_top3_final": final["fuerte_en_top3"],
                "ganancia_esperada_total_bits": round(
                    sum(p["ganancia_esperada_bits"] or 0 for p in resultado["pasos"]), 4),
                "ganancia_realizada_total_bits": round(
                    sum(p["ganancia_realizada_bits"] for p in resultado["pasos"]), 4),
                "cambio_entropia_candidatas_total_bits": round(
                    sum(p["cambio_entropia_candidatas_bits"] for p in resultado["pasos"]), 4),
            })
            for numero, paso in enumerate(resultado["pasos"], start=1):
                filas.append({"perfil": profile.id, "politica": politica,
                              "paso": numero, "escenario": "sintetico_declarado", **paso})
        resumen["politicas"][politica] = {
            "escenarios": escenarios,
            "preguntas_totales": sum(e["preguntas"] for e in escenarios),
            "perfiles_con_cambio_de_top3": sum(
                1 for e in escenarios if e["jaccard_top3_final_vs_inicial"] < 1),
            "reduccion_de_candidatas_total": sum(
                e["candidatas_inicial"] - e["candidatas_final"] for e in escenarios),
            "reduccion_de_empates_total": sum(
                e["empates_inicial"] - e["empates_final"] for e in escenarios),
            "ganancia_esperada_total_bits": round(
                sum(e["ganancia_esperada_total_bits"] for e in escenarios), 4),
            "ganancia_realizada_total_bits": round(
                sum(e["ganancia_realizada_total_bits"] for e in escenarios), 4),
            "cambio_entropia_candidatas_total_bits": round(
                sum(e["cambio_entropia_candidatas_total_bits"] for e in escenarios), 4),
            "pasos_con_cambio_de_entropia_negativo": sum(
                1 for p in filas if p["politica"] == politica
                and p["cambio_entropia_candidatas_bits"] < 0),
            "mejora_de_margen_total": round(sum(
                (e["margen_final"] or 0) - (e["margen_inicial"] or 0) for e in escenarios), 4),
        }
    return {"filas": filas, "resumen": resumen}
