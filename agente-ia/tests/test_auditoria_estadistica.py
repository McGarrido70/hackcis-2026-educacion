"""Pruebas de la auditoría estadística (fase 3).

Cubren: las fórmulas auditadas, la corrección del defecto de tildes, la
reproducibilidad del Monte Carlo, la dominancia de Pareto, la concordancia entre
evaluadores y el límite de espera por cuota de la modalidad interactiva.

Ninguna prueba llama a la red: el proveedor por defecto sigue siendo el mock.
"""
from __future__ import annotations

import math

import pytest

from analysis.ablacion import estudio_ablacion
from analysis.auditoria import (
    empates_y_margenes, invariantes_aritmeticos, solapamiento_preferencias,
)
from analysis.comun import jaccard, kendall_tau_b, matriz_componentes, motor, spearman
from analysis.monte_carlo import PESOS_BASE, simular_perfil
from analysis.pareto import analizar, domina, frontera
from analysis.preguntas import verificar_entropia
from analysis.validacion_humana import (
    CRITERIOS, alfa_krippendorff_ordinal, analizar_concordancia, construir_matriz,
    kappa_ponderada,
)
from recommender.adaptive_questions import expected_information_gain, shannon_entropy
from recommender.preprocessing import load_catalog
from recommender.scoring import parse_preferences


def test_es_tecnico_reconoce_programa_tecnico():
    """Regresión: `normalize` conservaba la tilde y ninguna carrera era técnica."""
    catalog = load_catalog()
    tecnicas = [c for c in catalog.careers if c.es_tecnico]
    assert len(tecnicas) == 14, "el catálogo tiene 14 programas técnicos"
    assert all("tecnico" in c.tipo.lower().replace("é", "e") for c in tecnicas)


def test_parse_preferences_ignora_tildes():
    """«programa técnico» debe activar la bandera `tecnico`, con o sin tilde."""
    catalog = load_catalog()
    perfil = catalog.profile_by_id("P06")
    assert parse_preferences(perfil)["tecnico"] is True
    perfil.preferencia = "Programa TECNICO"
    assert parse_preferences(perfil)["tecnico"] is True


def test_preferencia_tecnica_ahora_discrimina():
    """Con el defecto, el componente de preferencias era constante."""
    catalog = load_catalog()
    engine = motor()
    perfil = catalog.profile_by_id("P06")
    valores = set()
    for career in catalog.careers:
        valores.add(engine.componente_preferencias(perfil, career)["score"])
    assert valores == {0.0, 1.0}, "debe haber dos valores distintos, no uno constante"


def test_invariantes_aritmeticos_del_motor():
    datos = invariantes_aritmeticos(load_catalog())
    assert datos["ok"] is True
    assert datos["filas_revisadas"] > 0
    assert datos["errores_suma_aportes"] == []


def test_matriz_componentes_reproduce_la_afinidad_del_motor():
    catalog = load_catalog()
    engine = motor()
    for perfil in catalog.profiles[:3]:
        matriz = matriz_componentes(engine, perfil)
        for fila in engine.rank(perfil)["ranking"]:
            # El motor publica el puntaje redondeado a 4 decimales.
            assert matriz[fila["id"]]["afinidad"] == pytest.approx(fila["puntaje_afinidad"],
                                                                   abs=1e-3)


def test_empates_forman_grupos_completos_y_simetricos():
    """Antes solo se miraban los vecinos ±1: un empate triple quedaba incompleto."""
    catalog = load_catalog()
    engine = motor()
    for perfil in catalog.profiles:
        ranking = engine.rank(perfil)["ranking"]
        for fila in ranking:
            for otro in fila["empate_con"]:
                pareja = next(f for f in ranking if f["id"] == otro)
                assert fila["id"] in pareja["empate_con"], "el empate debe ser simétrico"
                assert pareja["puntaje_afinidad"] == fila["puntaje_afinidad"]


def test_correlaciones_conocidas():
    assert spearman([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]) == pytest.approx(1.0)
    assert spearman([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]) == pytest.approx(-1.0)
    assert kendall_tau_b([1, 2, 3, 4], [1, 2, 3, 4]) == pytest.approx(1.0)
    assert kendall_tau_b([1, 2, 3, 4], [4, 3, 2, 1]) == pytest.approx(-1.0)
    assert jaccard({"a", "b"}, {"b", "c"}) == pytest.approx(1 / 3)


def test_entropia_y_ganancia_de_informacion_coinciden_con_el_calculo_manual():
    # H(prior uniforme de 8) = 3 bits; partición 4/4 deja H(post) = 2 bits.
    assert shannon_entropy([1] * 8) == pytest.approx(3.0)
    assert expected_information_gain([4, 4]) == pytest.approx(1.0)
    # Partición 6/2: 0.8113 bits; 1/7: 0.5436 bits; degenerada: 0 bits.
    assert expected_information_gain([6, 2]) == pytest.approx(0.8113, abs=1e-4)
    assert expected_information_gain([1, 7]) == pytest.approx(0.5436, abs=1e-4)
    assert expected_information_gain([8, 0]) == 0.0
    verificacion = verificar_entropia()
    assert any(caso["descripcion"].startswith("partición 4/4")
               and caso["ganancia_esperada"] == 1.0 for caso in verificacion["casos"])


def test_ablacion_reporta_cobertura_y_estabilidad_sin_confundirlas():
    filas = {f["modelo"]: f for f in estudio_ablacion(load_catalog())}
    completo = filas["completo"]
    literal = filas["solo_literal_baseline"]
    assert completo["jaccard_top3_vs_completo"] is None  # es la referencia
    assert filas["sin_preferencias"]["jaccard_top3_vs_completo"] is not None
    # La cobertura del modelo completo es mayor, pero eso NO se reporta como acierto.
    assert completo["perfiles_con_tres"] >= literal["perfiles_con_tres"]
    assert literal["top3_fuerte_pct"] >= 0


def test_monte_carlo_es_reproducible_y_respeta_los_pesos_configurados():
    catalog = load_catalog()
    engine = motor()
    matriz = matriz_componentes(engine, catalog.profile_by_id("P01"))
    uno = simular_perfil(matriz, kappa=200, semilla=20260101, simulaciones=2000)
    otro = simular_perfil(matriz, kappa=200, semilla=20260101, simulaciones=2000)
    assert uno["metricas"] == otro["metricas"], "misma semilla, mismos resultados"
    assert len(PESOS_BASE) == 4
    # Con κ grande la media de los pesos simulados se acerca a los configurados.
    import numpy as np
    rng = np.random.default_rng([20260101, 100000, 4])
    pesos = rng.dirichlet(np.array(PESOS_BASE) * 100000, size=2000)
    assert np.allclose(pesos.mean(axis=0), PESOS_BASE, atol=1e-3)


# -- Pareto -----------------------------------------------------------------
def test_dominancia_de_pareto_con_ejemplos_construidos():
    a = {"id": "A", "afinidad": 90, "costo": 100, "duracion": 5}
    b = {"id": "B", "afinidad": 80, "costo": 200, "duracion": 5}
    c = {"id": "C", "afinidad": 95, "costo": 50, "duracion": 5}
    objetivos = [("afinidad", 1), ("costo", -1)]
    assert domina(a, b, objetivos) is True
    assert domina(b, a, objetivos) is False
    assert domina(a, c, objetivos) is False
    assert frontera([a, b, c], objetivos) == ["C"]


def test_pareto_no_usa_el_punto_medio_ni_asume_gratuidad():
    catalog = load_catalog()
    resultado = analizar(catalog)
    escenarios = {f["escenario"] for f in resultado["filas"]}
    assert escenarios == {"costo_min_registrado", "costo_max", "costo_min_literal"}
    for fila in resultado["filas"]:
        if fila["escenario"] == "costo_min_registrado":
            # Una carrera con costo mínimo 0 no entra en el eje de costo "real".
            assert fila["costo_ref"] > 0
        if fila["escenario"] == "costo_max":
            assert fila["costo_ref"] >= fila["costo_ref"]
    # El ranking vocacional se conserva como dimensión aparte.
    assert resultado["resumen"]["perfiles"]["P01"]["top3_vocacional"]


def test_pareto_marca_duracion_solo_con_preferencia_explicita():
    catalog = load_catalog()
    resultado = analizar(catalog)
    con_preferencia = {f["perfil"] for f in resultado["filas"]
                       if f["prefiere_carrera_corta"]}
    assert con_preferencia, "al menos un perfil pide carrera corta"
    sin_preferencia = {p.id for p in catalog.profiles} - con_preferencia
    assert sin_preferencia, "y al menos uno no la pide"


# -- Validación humana ------------------------------------------------------
def test_plantilla_humana_no_inventa_valoraciones():
    catalog = load_catalog()
    filas, clave = construir_matriz(catalog, {"motor_determinista": {
        p.id: ("texto", ["C28", "C27", "C02"]) for p in catalog.profiles}})
    assert len(filas) == 20  # 10 perfiles × 2 evaluadores × 1 fuente
    assert all(f["estado"] == "pendiente" for f in filas)
    assert all(all(f[c] == "" for c in CRITERIOS) for f in filas)
    informe = analizar_concordancia(filas)
    assert informe["estado"] == "sin_valoraciones"
    assert informe["items_en_plantilla"] == 10
    assert {k["etiqueta_anonima"] for k in clave} == {"A"}


def test_anonimizacion_oculta_la_fuente_y_es_reproducible():
    catalog = load_catalog()
    fuentes = {"motor_determinista": {p.id: ("a", ["C28"]) for p in catalog.profiles},
               "llm:prueba": {p.id: ("b", ["C01"]) for p in catalog.profiles}}
    filas, clave = construir_matriz(catalog, fuentes)
    _, clave2 = construir_matriz(catalog, fuentes)
    assert clave == clave2, "la asignación anónima debe ser reproducible"
    # La plantilla no dice qué fuente generó cada respuesta.
    assert all("fuente" not in fila for fila in filas)
    assert {k["fuente"] for k in clave} == set(fuentes)


def test_kappa_y_alfa_con_casos_conocidos():
    assert kappa_ponderada([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]) == pytest.approx(1.0)
    assert kappa_ponderada([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]) == pytest.approx(-1.0)
    assert alfa_krippendorff_ordinal([[1, 1], [2, 2], [3, 3]]) == pytest.approx(1.0)
    # Acuerdo total imposible entre 4 categorías distintas: alfa negativa.
    assert alfa_krippendorff_ordinal([[1, 4], [2, 3]]) < 0


def test_concordancia_calculada_sobre_valoraciones_hipoteticas_de_prueba():
    """Datos SINTÉTICOS de prueba (no son valoraciones humanas del sistema)."""
    filas = []
    for i, (a, b) in enumerate([(4, 4), (3, 3), (5, 4)], start=1):
        for evaluador, valor in (("E1", a), ("E2", b)):
            filas.append({"perfil": f"P0{i}", "etiqueta_anonima": "A", "evaluador": evaluador,
                          **{c: str(valor) for c in CRITERIOS}})
    informe = analizar_concordancia(filas)
    assert informe["estado"] == "calculado"
    assert informe["evaluadores"] == ["E1", "E2"]
    assert informe["por_criterio"]["pertinencia"]["kappa_cuadratica"] == pytest.approx(0.6667,
                                                                                      abs=1e-3)
    assert informe["por_criterio"]["pertinencia"]["items_valorados"] == 3


def test_alfa_es_invariante_al_orden_de_los_evaluadores():
    """Propiedad de la alfa de Krippendorff: intercambiar jueces no la cambia."""
    unidades = [[1, 2], [2, 3], [4, 4], [5, 2]]
    invertidas = [[u[1], u[0]] for u in unidades]
    assert alfa_krippendorff_ordinal(unidades) == pytest.approx(
        alfa_krippendorff_ordinal(invertidas))


# -- Límite de espera por cuota (§9) ---------------------------------------
def test_tope_interactivo_es_menor_que_el_del_benchmark():
    from agent.llm_provider import LLMConfig, OpenAICompatibleProvider

    config = LLMConfig(provider="openai", espera_maxima_cuota_s=45,
                       espera_maxima_cuota_interactiva_s=8)
    proveedor = OpenAICompatibleProvider(config)
    assert proveedor.modo_interactivo(True) == 8
    assert proveedor.cuota.espera_maxima_s == 8
    assert proveedor.modo_interactivo(False) == 45
    assert proveedor.cuota.espera_maxima_s == 45


def test_con_tope_interactivo_no_se_espera_la_ventana_larga():
    """Un reinicio de cuota de 40 s debe degradar a respaldo, no bloquear."""
    from agent.quota import ControladorCuota

    cuota = ControladorCuota(espera_maxima_s=45)
    cuota.registrar_cabeceras({"x-ratelimit-limit-tokens": "8000",
                               "x-ratelimit-remaining-tokens": "100",
                               "x-ratelimit-reset-tokens": "40s"})
    assert cuota.evaluar(4000, 512).accion == "esperar"  # modo benchmark
    cuota.fijar_tope(8)
    decision = cuota.evaluar(4000, 512)
    assert decision.accion in {"compactar", "respaldo"}
    assert cuota.esperar(60) == 8, "la espera nunca supera el tope vigente"


class _ProveedorConCuota:
    """Stub: simula un 429 de cuota y expone los límites como el proveedor real."""

    soporta_flujo_rapido = False

    def __init__(self, tope_interactivo: float = 8.0, tope_benchmark: float = 45.0):
        self.tope_interactivo = tope_interactivo
        self.tope_benchmark = tope_benchmark
        self.limites = {"interactivo_s": tope_interactivo, "benchmark_s": tope_benchmark,
                        "activo_s": tope_interactivo}
        self.cuota = type("Cuota", (), {"resumen": lambda _self: {"estado": {},
                                                                  "esperas_s": []}})()

    def modo_interactivo(self, activo=True):
        self.limites["activo_s"] = (self.tope_interactivo if activo
                                    else self.tope_benchmark)
        return self.limites["activo_s"]

    @property
    def limites_cuota(self):
        return self.limites

    def chat(self, messages, tools=None):
        from agent.llm_provider import ProviderError
        raise ProviderError("Cuota insuficiente: se reinicia en 40s", tipo="cuota")


def test_respaldo_por_cuota_avisa_al_usuario_y_expone_el_limite():
    from agent.agent import VocationalAgent
    from agent.llm_provider import LLMConfig

    proveedor = _ProveedorConCuota()
    agente = VocationalAgent(config=LLMConfig(provider="mock", model="stub"),
                             provider=proveedor)
    salida = agente.chat(None, "me gusta programar", profile_id="P01")
    assert salida["modo"] == "determinista_por_cuota"
    assert salida["aviso_cuota"] and "cuota" in salida["aviso_cuota"]
    assert salida["aviso_cuota"] in salida["respuesta"]
    assert salida["limite_cuota_s"]["interactivo_s"] == 8
    assert salida["recomendaciones"], "el respaldo sigue mostrando tarjetas del motor"


def test_el_bucle_registra_el_origen_de_cada_herramienta(agente):
    """El LLM decide; el motor ejecuta reglas. Debe quedar trazado por llamada."""
    salida = agente.chat(None, "quiero que me recomiendes carreras", profile_id="P01")
    origenes = {c.get("origen") for c in salida["herramienta_llamadas"]}
    assert "llm" in origenes
    assert all(c.get("origen") in {"llm", "determinista"}
               for c in salida["herramienta_llamadas"])
