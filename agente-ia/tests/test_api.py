"""Contratos HTTP de la API FastAPI (proveedor mock, sin red)."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.api import app


@pytest.fixture(scope="module")
def cliente():
    return TestClient(app)


def test_health(cliente):
    r = cliente.get("/health")
    assert r.status_code == 200
    cuerpo = r.json()
    assert cuerpo["estado"] == "ok"
    assert cuerpo["carreras_en_catalogo"] == 40
    assert cuerpo["perfiles_de_demo"] == 10
    assert cuerpo["proveedor_llm"]["max_tool_calls"] >= 1


def test_careers_y_detalle(cliente, catalog):
    r = cliente.get("/careers")
    assert r.status_code == 200
    assert len(r.json()) == len(catalog.careers)
    detalle = cliente.get("/careers/C30")
    assert detalle.status_code == 200
    assert detalle.json()["id"] == "C30"
    assert cliente.get("/careers/NO-EXISTE").status_code == 404


def test_filtro_por_tipo(cliente):
    r = cliente.get("/careers", params={"tipo": "tecnico"})
    assert r.status_code == 200
    assert all(c["tipo"] == "tecnico" for c in r.json())


def test_profiles_disponibles(cliente):
    r = cliente.get("/profiles")
    assert r.status_code == 200
    assert {p["id"] for p in r.json()} >= {"P01", "P10"}


def test_sesion_y_chat(cliente):
    creada = cliente.post("/session", json={"profile_id": "P01"})
    assert creada.status_code == 200
    sid = creada.json()["session_id"]
    chat = cliente.post("/chat", json={"session_id": sid, "message": "recomiéndame carreras"})
    assert chat.status_code == 200
    cuerpo = chat.json()
    assert cuerpo["session_id"] == sid
    assert cuerpo["recomendaciones"]
    assert cuerpo["modo"] in {"llm", "determinista_sin_herramientas"}
    estado = cliente.get(f"/session/{sid}")
    assert estado.status_code == 200
    assert estado.json()["session_id"] == sid


def test_chat_validacion_de_entrada(cliente):
    assert cliente.post("/chat", json={"message": ""}).status_code == 422
    assert cliente.post("/chat", json={"message": "hola", "session_id": "x" * 80}).status_code == 422


def test_sesion_inexistente(cliente):
    assert cliente.get("/session/no-existe").status_code == 404
    assert cliente.post("/simulate-budget",
                        json={"session_id": "no-existe",
                              "presupuesto_mensual_soles": 500}).status_code == 404


def test_recomendar_desde_perfil(cliente):
    r = cliente.post("/recommend", json={"profile_id": "P02", "top_k": 3})
    assert r.status_code == 200
    assert len(r.json()["recomendaciones"]) == 3
    assert cliente.post("/recommend", json={"profile_id": "P99"}).status_code == 404
    assert cliente.post("/recommend", json={"top_k": 99}).status_code == 422


def test_comparar_y_presupuesto(cliente):
    sid = cliente.post("/session", json={"profile_id": "P05"}).json()["session_id"]
    comparacion = cliente.post("/compare", json={"session_id": sid,
                                                 "career_ids": ["C16", "C36"]})
    assert comparacion.status_code == 200
    assert len(comparacion.json()["carreras"]) == 2
    assert cliente.post("/compare", json={"session_id": sid,
                                          "career_ids": ["C16", "ZZZ"]}).status_code == 404
    presupuesto = cliente.post("/simulate-budget",
                               json={"session_id": sid, "presupuesto_mensual_soles": 300})
    assert presupuesto.status_code == 200
    assert presupuesto.json()["afinidad_modificada"] is False


def test_sensibilidad_y_pesos_invalidos(cliente):
    sid = cliente.post("/session", json={"profile_id": "P01"}).json()["session_id"]
    r = cliente.post("/sensitivity", json={"session_id": sid, "intereses_peso": 1.0})
    assert r.status_code == 200
    normalizado = r.json()["pesos_alternativos"]["normalizado"]
    assert abs(sum(normalizado.values()) - 1) < 1e-3
    assert r.json()["top_base"], "debe informar el ranking base"
    malo = cliente.post("/sensitivity", json={"session_id": sid, "intereses_peso": 2})
    assert malo.status_code == 422


def test_evento_de_juego(cliente):
    sid = cliente.post("/session", json={}).json()["session_id"]
    r = cliente.post("/game-event", json={"session_id": sid,
                                          "intereses": ["diseño", "astrologia"],
                                          "mision": "mision-1"})
    assert r.status_code == 200
    cuerpo = r.json()
    assert cuerpo["evento"]["intereses_ignorados"] == ["astrologia"]
    assert "diseño" in cuerpo["estado"]["perfil"]["intereses_juego"]


def test_tools_serializables(cliente):
    r = cliente.get("/tools")
    assert r.status_code == 200
    nombres = {t["name"] for t in r.json()}
    assert {"recomendar_carreras", "evaluar_costos", "siguiente_pregunta",
            "presentar_respuesta"} <= nombres
    assert all("parameters" in t for t in r.json())


def test_chat_expone_tiempos_y_contrato_al_juego(cliente):
    sid = cliente.post("/session", json={"profile_id": "P01"}).json()["session_id"]
    cuerpo = cliente.post("/chat", json={"session_id": sid,
                                         "message": "me gusta programar"}).json()
    # Contrato acordado con el videojuego: todo lo que necesita la pantalla.
    for campo in ("respuesta", "recomendaciones", "pregunta_pendiente",
                  "estado", "modo", "proveedor", "nota_verificacion",
                  "respuesta_estructurada", "tiempos_ms", "tokens"):
        assert campo in cuerpo, f"falta {campo} en /chat"
    assert cuerpo["tiempos_ms"]["total_ms"] > 0
    assert cuerpo["estado"]["perfil"]["intereses"]

