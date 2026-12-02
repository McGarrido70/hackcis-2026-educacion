"""Auditoría matemática del motor: lo que la implementación hace de verdad.

Cada función devuelve datos crudos (nada de conclusiones inventadas). El informe
`reports/auditoria_estadistica.md` se escribe a partir de este JSON.
"""
from __future__ import annotations

from collections import Counter, defaultdict

from recommender.preprocessing import GRADE_SCHEMES
from recommender.scoring import ScoringEngine
from recommender.similarity import interest_evidence

from .comun import (
    cargar_catalogo, jaccard, matriz_componentes, mediana, motor, ranking_por_afinidad,
    spearman,
)

COMPONENTES = ("intereses", "academico", "fortalezas", "preferencias")


def _top(filas: list[dict], k: int = 3) -> list[dict]:
    return filas[:k]


def invariantes_aritmeticos(catalog) -> dict:
    """Verifica que el número publicado se reconstruye desde sus componentes.

    1. Σ(aporte_puntos) == puntaje_afinidad (renormalización bien aplicada).
    2. La evidencia híbrida == (1-0.15)·recall + 0.15·coseno de caracteres.
    """
    engine = motor()
    errores_suma: list[dict] = []
    errores_similitud: list[dict] = []
    filas_revisadas = 0
    for profile in catalog.profiles:
        ranking = engine.rank(profile)
        for row in ranking["ranking"]:
            filas_revisadas += 1
            suma = sum(v["aporte_puntos"] for v in row["descomposicion"].values()
                       if v["aporte_puntos"] is not None)
            # Tolerancia 1e-3: cada aporte se publica redondeado a 4 decimales, así
            # que la suma puede diferir del puntaje en ~2e-4 puntos (no es un error
            # de fórmula, es el redondeo del contrato de salida).
            if abs(suma - row["puntaje_afinidad"]) > 1e-3:
                errores_suma.append({"perfil": profile.id, "carrera": row["id"],
                                     "suma_aportes": round(suma, 4),
                                     "puntaje": row["puntaje_afinidad"]})
            ev = row["evidencia_intereses"]
            car = engine.catalog.by_id(row["id"])
            recalculo = interest_evidence(profile.intereses_para_ranking, car,
                                          method="hybrid", tfidf=engine.tfidf)
            recall = min(1.0, (len(recalculo.exact) + 0.8 * len(recalculo.lexical)
                               + 0.6 * len(recalculo.group_matches))
                         / max(1, len(profile.intereses_para_ranking)))
            esperado = (1 - 0.15) * recall + 0.15 * recalculo.char_cosine
            if abs(esperado - ev["score"]) > 1e-3:
                errores_similitud.append({"perfil": profile.id, "carrera": row["id"],
                                          "documentado": round(esperado, 4),
                                          "implementado": ev["score"]})
    return {
        "filas_revisadas": filas_revisadas,
        "errores_suma_aportes": errores_suma,
        "errores_formula_similitud": errores_similitud,
        "ok": not errores_suma and not errores_similitud,
    }


def redundancia_componentes(catalog) -> dict:
    """Coincidencia entre componentes (posible doble contabilización).

    Si dos componentes miden lo mismo, sumarlos con pesos separados cuenta la
    misma información dos veces. Se mide con Spearman sobre pares disponibles
    (no se imputan valores) y se cuenta la coincidencia estructural.
    """
    engine = motor()
    pares: dict[tuple[str, str], list[tuple[float, float]]] = defaultdict(list)
    top_con_fortalezas = 0
    top_con_ambos = 0
    reutiliza_diccionario = 0
    for profile in catalog.profiles:
        filas = matriz_componentes(engine, profile)
        elegibles = {k: v for k, v in filas.items() if v["elegible"]}
        for fila in elegibles.values():
            comp = fila["componentes"]
            for i, a in enumerate(COMPONENTES):
                for b in COMPONENTES[i + 1:]:
                    if comp[a] is not None and comp[b] is not None:
                        pares[(a, b)].append((comp[a], comp[b]))
        for fila in _top(ranking_por_afinidad(list(elegibles.values())), 3):
            comp = fila["componentes"]
            if comp["fortalezas"]:
                top_con_fortalezas += 1
                if comp["intereses"]:
                    top_con_ambos += 1
                    # El grupo semántico que sostiene la fortaleza sale del mismo
                    # diccionario que la evidencia de intereses.
                    if fila["grupos_semanticos_carrera"]:
                        reutiliza_diccionario += 1
    correlaciones = {}
    for (a, b), valores in pares.items():
        tau = spearman([v[0] for v in valores], [v[1] for v in valores])
        correlaciones[f"{a}~{b}"] = {
            "spearman": None if tau is None else round(tau, 4),
            "n": len(valores),
        }
    return {
        "correlaciones": correlaciones,
        "top3_con_fortalezas": top_con_fortalezas,
        "top3_con_fortalezas_e_intereses": top_con_ambos,
        "top3_fortalezas_via_mismo_diccionario": reutiliza_diccionario,
    }


def solapamiento_preferencias(catalog) -> dict:
    """«Carrera corta» y «tipo técnico» pueden ser el mismo criterio.

    Si todas las carreras de 3 años son técnicas, pedir "carrera corta" y pedir
    "técnico" puntúa la MISMA partición dos veces.
    """
    cortas = {c.id for c in catalog.careers if c.duracion_anios <= 3}
    tecnicas = {c.id for c in catalog.careers if c.es_tecnico}
    return {
        "carreras_cortas": len(cortas),
        "carreras_tecnicas": len(tecnicas),
        "interseccion": len(cortas & tecnicas),
        "jaccard": round(jaccard(cortas, tecnicas), 4),
        "son_la_misma_particion": cortas == tecnicas,
    }


def sesgo_por_etiquetas(catalog) -> dict:
    """¿Las carreras con más etiquetas aparecen más? (sesgo por cantidad)."""
    engine = motor()
    por_carrera: dict[str, dict] = {}
    apariciones_top3 = Counter()
    apariciones_top1 = Counter()
    afinidades: dict[str, list[float]] = defaultdict(list)
    for profile in catalog.profiles:
        filas = matriz_componentes(engine, profile)
        elegibles = [f for f in filas.values() if f["elegible"]]
        orden = ranking_por_afinidad(elegibles)
        for fila in orden:
            afinidades[fila["id"]].append(fila["afinidad"])
        for fila in _top(orden, 3):
            apariciones_top3[fila["id"]] += 1
        if orden:
            apariciones_top1[orden[0]["id"]] += 1
    for career in catalog.careers:
        por_carrera[career.id] = {
            "nombre": career.nombre,
            "area": career.area,
            "n_etiquetas": len(career.intereses),
            "n_cursos": len(career.cursos),
            "afinidad_media": (round(sum(afinidades[career.id]) / len(afinidades[career.id]), 4)
                               if afinidades[career.id] else None),
            "veces_top3": apariciones_top3[career.id],
            "veces_top1": apariciones_top1[career.id],
            "elegible_en_perfiles": len(afinidades[career.id]),
        }
    filas = [f for f in por_carrera.values() if f["afinidad_media"] is not None]
    etiquetas = [f["n_etiquetas"] for f in filas]
    medias = [f["afinidad_media"] for f in filas]
    tops = [f["veces_top3"] for f in filas]
    cubos: dict[str, list[float]] = defaultdict(list)
    for f in filas:
        clave = "1-3" if f["n_etiquetas"] <= 3 else ("4-5" if f["n_etiquetas"] <= 5 else "6+")
        cubos[clave].append(f["afinidad_media"])
    tau_af = spearman(etiquetas, medias)
    tau_top = spearman(etiquetas, tops)
    return {
        "por_carrera": por_carrera,
        "spearman_etiquetas_afinidad": None if tau_af is None else round(tau_af, 4),
        "spearman_etiquetas_top3": None if tau_top is None else round(tau_top, 4),
        "afinidad_media_por_cubo_etiquetas": {
            k: {"n": len(v), "media": round(sum(v) / len(v), 4)} for k, v in cubos.items()},
    }


def sesgo_por_area(catalog) -> dict:
    """Concentración del top-3 por área del catálogo."""
    engine = motor()
    apariciones = Counter()
    afinidades: dict[str, list[float]] = defaultdict(list)
    total_top3 = 0
    for profile in catalog.profiles:
        filas = [f for f in matriz_componentes(engine, profile).values() if f["elegible"]]
        orden = ranking_por_afinidad(filas)
        for fila in orden:
            afinidades[fila["area"]].append(fila["afinidad"])
        for fila in _top(orden, 3):
            apariciones[fila["area"]] += 1
            total_top3 += 1
    carreras_por_area = Counter(c.area for c in catalog.careers)
    areas = sorted(carreras_por_area)
    # Oportunidad esperada si el área fuera irrelevante: 3 puestos por perfil
    # repartidos proporcionalmente al tamaño del área.
    esperado = {a: 3 * len(catalog.profiles) * carreras_por_area[a] / len(catalog.careers)
                for a in areas}
    return {
        "carreras_por_area": dict(carreras_por_area),
        "apariciones_top3": {a: apariciones[a] for a in areas},
        "esperado_si_neutro": {a: round(esperado[a], 2) for a in areas},
        "indice_sobrerrepresentacion": {
            a: (None if esperado[a] == 0 else round(apariciones[a] / esperado[a], 4))
            for a in areas},
        "afinidad_media_por_area": {
            a: {"n": len(v), "media": round(sum(v) / len(v), 4)}
            for a, v in sorted(afinidades.items())},
        "total_top3": total_top3,
    }


def sesgo_por_cobertura_de_notas(catalog, engine: ScoringEngine | None = None) -> dict:
    """¿Influye cuántas notas tenemos en el puntaje? (cobertura académica)."""
    engine = engine or motor()
    pares = []
    top3_alta = top3_baja = 0
    for profile in catalog.profiles:
        filas = [f for f in matriz_componentes(engine, profile).values() if f["elegible"]]
        orden = ranking_por_afinidad(filas)
        top = {f["id"] for f in _top(orden, 3)}
        for fila in filas:
            car = engine.catalog.by_id(fila["id"])
            cobertura = (sum(1 for c in car.cursos if profile.nota(c))
                         / len(car.cursos)) if car.cursos else 0.0
            if fila["componentes"]["academico"] is not None:
                pares.append((cobertura, fila["afinidad"]))
            if fila["id"] in top:
                if cobertura >= 0.5:
                    top3_alta += 1
                else:
                    top3_baja += 1
    tau = spearman([p[0] for p in pares], [p[1] for p in pares])
    return {
        "spearman_cobertura_afinidad": None if tau is None else round(tau, 4),
        "n_pares": len(pares),
        "top3_con_cobertura_alta": top3_alta,
        "top3_con_cobertura_baja": top3_baja,
    }


def sensibilidad_escala_ordinal(catalog) -> dict:
    """El esquema de notas es una decisión: ¿cambia el ranking?"""
    resultados: dict[str, dict[str, list[tuple[str, float]]]] = {}
    for esquema in GRADE_SCHEMES:
        engine = motor(grade_scheme=esquema)
        por_perfil = {}
        for profile in catalog.profiles:
            orden = ranking_por_afinidad(
                [f for f in matriz_componentes(engine, profile).values() if f["elegible"]])
            por_perfil[profile.id] = [(f["id"], f["afinidad"]) for f in orden]
        resultados[esquema] = por_perfil
    base = resultados["m0_uniforme"]
    comparaciones = {}
    for esquema, por_perfil in resultados.items():
        if esquema == "m0_uniforme":
            continue
        taus, cambios_top3, cambios_top1 = [], 0, 0
        for pid, filas in por_perfil.items():
            mapa_base = {cid: af for cid, af in base[pid]}
            ids = [cid for cid, _ in filas if cid in mapa_base]
            tau = spearman([af for cid, af in filas if cid in mapa_base],
                           [mapa_base[cid] for cid in ids])
            if tau is not None:
                taus.append(tau)
            if [c for c, _ in filas[:3]] != [c for c, _ in base[pid][:3]]:
                cambios_top3 += 1
            if filas and base[pid] and filas[0][0] != base[pid][0][0]:
                cambios_top1 += 1
        comparaciones[esquema] = {
            "tau_mediana_vs_m0_uniforme": round(mediana(taus), 4) if taus else None,
            "tau_minimo": round(min(taus), 4) if taus else None,
            "perfiles_con_top3_distinto": cambios_top3,
            "perfiles_con_top1_distinto": cambios_top1,
        }
    return {"perfiles": len(catalog.profiles), "comparaciones": comparaciones}


def empates_y_margenes(catalog) -> dict:
    """Empates reales y proximidad del top-1: inestabilidad potencial."""
    engine = motor()
    por_perfil = {}
    total_empates = 0
    margenes = []
    for profile in catalog.profiles:
        ranking = engine.rank(profile)
        filas = ranking["ranking"]
        grupos = Counter(round(f["puntaje_afinidad"], 9) for f in filas)
        empates = sum(1 for f in filas if f["empate_con"])
        total_empates += empates
        margen = (round(filas[0]["puntaje_afinidad"] - filas[1]["puntaje_afinidad"], 4)
                  if len(filas) >= 2 else None)
        margenes.append(margen)
        por_perfil[profile.id] = {
            "candidatas": len(filas),
            "empates": empates,
            "grupos_con_empate": sum(1 for v in grupos.values() if v > 1),
            "margen_top1_top2": margen,
            "top1": filas[0]["id"] if filas else None,
            "top1_afinidad": filas[0]["puntaje_afinidad"] if filas else None,
        }
    usables = [m for m in margenes if m is not None]
    return {
        "por_perfil": por_perfil,
        "total_filas_empatadas": total_empates,
        "margen_mediana": round(mediana(usables), 4) if usables else None,
        "margen_minimo": round(min(usables), 4) if usables else None,
        "perfiles_margen_menor_1_punto": sum(1 for m in usables if m < 1),
    }


def similitud_de_caracteres(catalog) -> dict:
    """¿El coseno de caracteres distingue evidencia real de parecido superficial?

    Se compara el coseno en carreras con evidencia literal, con evidencia léxica,
    con evidencia de grupo y sin evidencia. Si el coseno no separa estos grupos,
    aportarle 0.15 de peso es una decisión estética, no informativa.
    """
    engine = motor()
    grupos: dict[str, list[float]] = defaultdict(list)
    mejor_sin_evidencia = []
    for profile in catalog.profiles:
        for career in catalog.careers:
            ev = interest_evidence(profile.intereses_para_ranking, career,
                                   method="hybrid", tfidf=engine.tfidf)
            if ev.exact:
                grupos["literal"].append(ev.char_cosine)
            elif ev.lexical:
                grupos["lexica"].append(ev.char_cosine)
            elif ev.group_matches:
                grupos["grupo_semantico"].append(ev.char_cosine)
            else:
                grupos["sin_evidencia"].append(ev.char_cosine)
                if ev.char_cosine > 0:
                    mejor_sin_evidencia.append(round(ev.char_cosine, 4))
    resumen = {k: {"n": len(v), "media": round(sum(v) / len(v), 4),
                   "max": round(max(v), 4) if v else None}
               for k, v in grupos.items()}
    # AUC simple: probabilidad de que una pareja CON evidencia supere a una SIN
    # evidencia (comparaciones directas, sin supuestos de normalidad).
    con = grupos["literal"] + grupos["lexica"] + grupos["grupo_semantico"]
    sin = grupos["sin_evidencia"]
    if con and sin:
        gana = sum(1 for a in con for b in sin if a > b)
        empata = sum(1 for a in con for b in sin if a == b)
        auc = (gana + 0.5 * empata) / (len(con) * len(sin))
    else:
        auc = None
    return {
        "por_tipo_evidencia": resumen,
        "auc_con_vs_sin_evidencia": None if auc is None else round(auc, 4),
        "sin_evidencia_mejor_coseno": max(mejor_sin_evidencia) if mejor_sin_evidencia else None,
        "nota": ("Un AUC cercano a 0.5 significa que el coseno de caracteres no separa "
                 "evidencia real de parecido superficial."),
    }


def recomendaciones_evidencia_debil(catalog) -> list[dict]:
    """Cada recomendación del top-3 sostenida solo por grupo semántico.

    Devuelve la trazabilidad completa (puntuación por componente, etiquetas que
    activaron la coincidencia, alternativas con evidencia fuerte en la misma
    área) y el tratamiento propuesto. No se cambia ningún puntaje.
    """
    engine = motor()
    filas: list[dict] = []
    for profile in catalog.profiles:
        ranking = engine.rank(profile, top_k=3)
        for posicion, row in enumerate(ranking["top"], start=1):
            if not row["evidencia_semantica_debil"]:
                continue
            ev = row["evidencia_intereses"]
            # Alternativas con evidencia literal ya calculadas para el perfil.
            fuertes = [f for f in ranking["ranking"]
                       if f["nivel_evidencia_intereses"] == "fuerte"
                       and f["area"] == row["area"]][:3]
            filas.append({
                "perfil": profile.id,
                "posicion": posicion,
                "carrera": row["id"],
                "nombre": row["nombre"],
                "area": row["area"],
                "puntaje_afinidad": row["puntaje_afinidad"],
                "nivel_evidencia": row["nivel_evidencia_intereses"],
                "intereses_estudiante": sorted(profile.intereses_para_ranking),
                "intereses_carrera": sorted(engine.catalog.by_id(row["id"]).intereses),
                "coincidencias_literales": ev["coincidencias_literales"],
                "coincidencias_lexicas": ev["coincidencias_lexicas"],
                "coincidencias_por_grupo": [
                    f"{g['etiqueta_estudiante']}->{','.join(g['grupos'])}"
                    for g in ev["coincidencias_por_grupo_semantico"]],
                "similitud_caracteres": ev["similitud_caracteres"],
                "componentes": {k: v["valor"] for k, v in row["descomposicion"].items()},
                "aportes": {k: v["aporte_puntos"] for k, v in row["descomposicion"].items()},
                "intereses_no_cubiertos": row["intereses_no_cubiertos"],
                "alternativas_evidencia_fuerte_misma_area": [
                    {"id": f["id"], "nombre": f["nombre"],
                     "puntaje": f["puntaje_afinidad"]} for f in fuertes],
                "tratamiento_propuesto": (
                    "Presentar como alternativa exploratoria rotulada: pedir al estudiante "
                    "que confirme la etiqueta que activó la coincidencia antes de subirla "
                    "al top-3 definitivo."),
            })
    return filas


def auditar(catalog=None) -> dict:
    """Ejecuta la auditoría completa y devuelve el JSON del informe."""
    catalog = catalog or cargar_catalogo()
    debiles = recomendaciones_evidencia_debil(catalog)
    return {
        "catalogo": {
            "carreras": len(catalog.careers),
            "perfiles": len(catalog.profiles),
            "etiquetas_de_interes": len(catalog.interest_vocabulary),
            "cursos": len(catalog.course_vocabulary),
        },
        "invariantes": invariantes_aritmeticos(catalog),
        "redundancia": redundancia_componentes(catalog),
        "solapamiento_preferencias": solapamiento_preferencias(catalog),
        "sesgo_etiquetas": sesgo_por_etiquetas(catalog),
        "sesgo_area": sesgo_por_area(catalog),
        "sesgo_cobertura_notas": sesgo_por_cobertura_de_notas(catalog),
        "escala_ordinal": sensibilidad_escala_ordinal(catalog),
        "empates": empates_y_margenes(catalog),
        "similitud_caracteres": similitud_de_caracteres(catalog),
        "evidencia_debil": {
            "total_top3": 3 * len(catalog.profiles),
            "casos": len(debiles),
            "filas": debiles,
        },
    }
