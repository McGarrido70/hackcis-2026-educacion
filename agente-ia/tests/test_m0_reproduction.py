"""Reproducción del baseline M0 (motor original) sobre el catálogo Manantial.

Referencias tomadas de scripts/audit_m0.py, que reimplementa el motor original
de forma independiente del paquete `recommender`.
"""
from __future__ import annotations

# Candidatos literales por perfil según el motor M0 auditado.
REFERENCIA_M0 = {"P01": 7, "P02": 9, "P03": 6, "P04": 2, "P05": 6,
                 "P06": 5, "P07": 6, "P08": 2, "P09": 3, "P10": 0}


def test_catalogo_completo(catalog):
    assert len(catalog.careers) == 40
    assert len(catalog.profiles) == 10


def test_m0_reproduce_candidatos_por_perfil(catalog, engine_m0):
    for perfil in catalog.profiles:
        resultado = engine_m0.rank(perfil)
        assert resultado["cantidad_candidatos"] == REFERENCIA_M0[perfil.id], perfil.id


def test_m0_top3_p01(catalog, engine_m0):
    perfil = catalog.profile_by_id("P01")
    top3 = [x["id"] for x in engine_m0.rank(perfil)["top"]]
    assert top3 == ["C01", "C02", "C03"]


def test_m0_cobertura_tres_candidatos(catalog, engine_m0):
    cubiertos = sum(1 for p in catalog.profiles
                    if engine_m0.rank(p)["hay_tres_recomendaciones"])
    assert cubiertos == 7  # P04, P08 y P10 no llegan a tres candidatos


def test_m0_p10_sin_candidatos(catalog, engine_m0):
    perfil = catalog.profile_by_id("P10")
    resultado = engine_m0.rank(perfil)
    assert resultado["cantidad_candidatos"] == 0
    assert resultado["hay_tres_recomendaciones"] is False
    assert resultado["top"] == []


def test_ranking_determinista(catalog, engine_m0):
    perfil = catalog.profile_by_id("P02")
    a = engine_m0.rank(perfil)
    b = engine_m0.rank(perfil)
    assert [x["id"] for x in a["top"]] == [x["id"] for x in b["top"]]
    assert [x["puntaje_afinidad"] for x in a["top"]] == [x["puntaje_afinidad"] for x in b["top"]]


def test_puntaje_declarado_no_probabilidad(catalog, engine_m0):
    perfil = catalog.profile_by_id("P01")
    resultado = engine_m0.rank(perfil)
    assert "no es probabilidad" in resultado["nota_puntaje"].lower()
    for fila in resultado["top"]:
        assert fila["es_probabilidad"] is False
        assert 0.0 <= fila["puntaje_afinidad"] <= 100.0
