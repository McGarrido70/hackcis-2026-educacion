"""Reglas del motor M1/M2: evidencia, descartes y separación de la economía."""
from __future__ import annotations

import copy

import pytest

from recommender.preprocessing import DataValidationError, StudentProfile


def _carrera_con_dos_intereses(catalog):
    for c in catalog.careers:
        if len(c.intereses) >= 2:
            return c
    pytest.skip("El catálogo no tiene carreras con dos etiquetas de interés.")


def test_m1_mejora_cobertura(catalog, engine_m0, engine_m1):
    for pid in ("P04", "P08"):
        perfil = catalog.profile_by_id(pid)
        assert engine_m0.rank(perfil)["hay_tres_recomendaciones"] is False
        assert engine_m1.rank(perfil)["hay_tres_recomendaciones"] is True


def test_p10_evidencia_debil(catalog, engine_m1):
    perfil = catalog.profile_by_id("P10")
    resultado = engine_m1.rank(perfil)
    assert resultado["hay_tres_recomendaciones"] is True
    for fila in resultado["top"]:
        assert fila["nivel_evidencia_intereses"] == "debil"
        assert fila["evidencia_semantica_debil"] is True


def test_sin_intereses_no_hay_candidatos(catalog, engine_m1):
    perfil = StudentProfile(id="sintetico-sin-intereses")
    resultado = engine_m1.rank(perfil)
    assert resultado["cantidad_candidatos"] == 0
    assert resultado["hay_tres_recomendaciones"] is False


def test_etiquetas_fuera_del_catalogo_no_puntuan(catalog, engine_m1):
    perfil = StudentProfile(id="sintetico-astrologia",
                            intereses_declarados={"astrologia", "volar en globo"})
    resultado = engine_m1.rank(perfil)
    assert resultado["cantidad_candidatos"] == 0
    assert catalog.unknown_interest_labels(perfil.intereses) == ["astrologia", "volar en globo"]


def test_descarte_total_elimina_carrera(catalog, engine_m1):
    carrera = _carrera_con_dos_intereses(catalog)
    perfil = StudentProfile(id="sintetico-descarte",
                            intereses_declarados=set(carrera.intereses))
    ids_antes = [x["id"] for x in engine_m1.rank(perfil)["ranking"]]
    assert carrera.id in ids_antes

    perfil.descartes = set()
    perfil.intereses_descartados = set(carrera.intereses)
    ids_despues = [x["id"] for x in engine_m1.rank(perfil)["ranking"]]
    assert carrera.id not in ids_despues


def test_descarte_parcial_mantiene_carrera(catalog, engine_m1):
    carrera = _carrera_con_dos_intereses(catalog)
    perfil = StudentProfile(id="sintetico-descarte-parcial",
                            intereses_declarados=set(carrera.intereses))
    perfil.intereses_descartados = {sorted(carrera.intereses)[0]}
    ids = [x["id"] for x in engine_m1.rank(perfil)["ranking"]]
    assert carrera.id in ids


def test_presupuesto_no_altera_afinidad(catalog, engine_m1):
    base = catalog.profile_by_id("P01")
    perfil = copy.deepcopy(base)
    perfil.presupuesto_mensual_soles = None
    sin_presupuesto = {x["id"]: x["puntaje_afinidad"]
                       for x in engine_m1.rank(perfil)["ranking"]}
    perfil.presupuesto_mensual_soles = 3_000.0
    con_presupuesto = {x["id"]: x["puntaje_afinidad"]
                       for x in engine_m1.rank(perfil)["ranking"]}
    assert sin_presupuesto == con_presupuesto
    assert all(x["es_probabilidad"] is False for x in engine_m1.rank(perfil)["top"])


def test_nota_invalida_falla(catalog, engine_m1):
    perfil = StudentProfile(id="sintetico-nota", notas={"matemática": "Z"})
    with pytest.raises(DataValidationError):
        engine_m1.rank(perfil)


def test_presupuesto_negativo_falla(catalog, engine_m1):
    perfil = StudentProfile(id="sintetico-presupuesto",
                            intereses_declarados={"tecnología"},
                            presupuesto_mensual_soles=-10)
    with pytest.raises(DataValidationError):
        engine_m1.rank(perfil)


def test_edad_fuera_de_rango_falla(catalog, engine_m1):
    perfil = StudentProfile(id="sintetico-edad", edad=40)
    with pytest.raises(DataValidationError):
        engine_m1.rank(perfil)
