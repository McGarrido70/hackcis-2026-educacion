"""Regresión: cambio FIRMADO de entropía (defecto 4 de la auditoría).

`ganancia_realizada_bits` recorta en 0 la variación de entropía, de modo que un
paso que AUMENTA el número de candidatas (aceptar un interés activa carreras sin
evidencia previa) se reportaba como 0.00 y el signo se perdía. Ahora el paso
publica `cambio_entropia_candidatas_bits` sin recortar y los agregados suman ese
valor firmado.
"""
from __future__ import annotations

import math

from analysis.preguntas import _entropia_candidatos, evaluar_politica, evaluar_todo


def test_entropia_crece_con_el_numero_de_candidatas():
    assert _entropia_candidatos(15) < _entropia_candidatos(23)
    assert _entropia_candidatos(1) == 0.0


def test_cambio_firmado_es_negativo_cuando_el_conjunto_crece(catalog, engine_m1):
    """P01 crece de 15 a 23 candidatas al aceptar intereses: el signo debe verse."""
    perfil = catalog.profile_by_id("P01")
    import copy
    corrida = evaluar_politica(catalog, engine_m1, copy.deepcopy(perfil), "afin")
    claves = ("cambio_entropia_candidatas_bits", "ganancia_realizada_bits",
              "candidatas_antes", "candidatas_despues")
    for paso in corrida["pasos"]:
        assert set(claves) <= set(paso)
        delta = (_entropia_candidatos(paso["candidatas_antes"])
                 - _entropia_candidatos(paso["candidatas_despues"]))
        assert abs(paso["cambio_entropia_candidatas_bits"] - delta) < 1e-4
        assert paso["ganancia_realizada_bits"] == max(0.0,
                                                      paso["cambio_entropia_candidatas_bits"])
    crecen = [p for p in corrida["pasos"]
              if p["candidatas_despues"] > p["candidatas_antes"]]
    assert crecen, "el escenario sintético debe incluir al menos un paso que amplía el conjunto"
    for paso in crecen:
        assert paso["cambio_entropia_candidatas_bits"] < 0


def test_los_agregados_suman_el_cambio_firmado(catalog):
    resultado = evaluar_todo(catalog)
    for politica, datos in resultado["resumen"]["politicas"].items():
        suma = sum(e["cambio_entropia_candidatas_total_bits"] for e in datos["escenarios"])
        assert abs(datos["cambio_entropia_candidatas_total_bits"] - round(suma, 4)) < 1e-6
        assert datos["pasos_con_cambio_de_entropia_negativo"] >= 0
        for escenario in datos["escenarios"]:
            assert escenario["cambio_entropia_candidatas_total_bits"] <= \
                escenario["ganancia_realizada_total_bits"] + 1e-9
