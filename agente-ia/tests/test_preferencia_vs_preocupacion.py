"""Regresión: una PREOCUPACIÓN no es una PREFERENCIA (defecto 2 de la auditoría).

`parse_preferences` concatenaba `preferencia` y `preocupacion`. En P01 el texto
«que la universidad sea muy cara» activaba la preferencia universitaria, de modo
que el 10 % del puntaje premiaba universidades y castigaba programas técnicos
justo en el perfil que pide «carrera corta para trabajar pronto».
"""
from __future__ import annotations

from recommender.preprocessing import StudentProfile
from recommender.scoring import parse_preferences


def test_p01_costo_universitario_no_activa_preferencia_universitaria(catalog):
    perfil = catalog.profile_by_id("P01")
    assert "muy cara" in perfil.preocupacion
    flags = parse_preferences(perfil)
    assert flags["universidad"] is False
    assert flags["tecnico"] is False
    assert flags["carrera_corta"] is True
    assert flags["preocupacion_costo"] is True


def test_preferencia_explicita_sigue_activando_universidad(catalog):
    perfil = catalog.profile_by_id("P02")
    assert parse_preferences(perfil)["universidad"] is True


def test_preferencia_explicita_sigue_activando_tecnico(catalog):
    perfil = catalog.profile_by_id("P06")
    assert parse_preferences(perfil)["tecnico"] is True


def test_preocupacion_no_activa_carrera_corta_ni_tecnico():
    perfil = StudentProfile(id="sintetico-preoc", preocupacion=(
        "que la universidad sea muy cara y que la carrera técnica no alcance"))
    flags = parse_preferences(perfil)
    assert flags["universidad"] is False
    assert flags["tecnico"] is False
    assert flags["carrera_corta"] is False
    assert flags["preocupacion_costo"] is True


def test_banderas_de_contexto_siguen_leyendo_la_preocupacion():
    perfil = StudentProfile(id="sintetico-contexto",
                            preocupacion="el costo de mudarse a otra ciudad")
    flags = parse_preferences(perfil)
    assert flags["cerca_casa"] is True
    assert flags["universidad"] is False


def test_componente_de_preferencias_de_p01_ya_no_penaliza_tecnicas(catalog, engine_m1):
    perfil = catalog.profile_by_id("P01")
    tecnicas = [c for c in catalog.careers if c.es_tecnico and c.duracion_anios <= 3]
    universidades = [c for c in catalog.careers if not c.es_tecnico and c.duracion_anios > 3]
    valor_tecnica = engine_m1.componente_preferencias(perfil, tecnicas[0])["score"]
    valor_universidad = engine_m1.componente_preferencias(perfil, universidades[0])["score"]
    # Solo puntúa «carrera corta»: la técnica de 3 años suma, la universidad larga no.
    assert valor_tecnica == 1.0
    assert valor_universidad == 0.0


def test_p01_prioriza_formacion_corta_en_el_top3(catalog, engine_m1):
    perfil = catalog.profile_by_id("P01")
    top = engine_m1.rank(perfil, top_k=3)["top"]
    assert [f["id"] for f in top] == ["C28", "C27", "C30"]
    assert all(f["duracion_anios"] <= 3 for f in top)
