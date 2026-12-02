"""Interfaz web de Rumbo: se sirve desde FastAPI y no expone secretos.

Estas pruebas fijan el contrato de la fase de interfaz: `/` entrega la app,
`/docs` sigue disponible para desarrolladores y el frontend no contiene claves,
endpoints inventados ni HTML dinámico (riesgo de XSS).
"""
from __future__ import annotations

import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import backend.api as api_module
from backend.api import app

RAIZ = Path(__file__).resolve().parents[1]
FRONTEND = RAIZ / "frontend"


@pytest.fixture(scope="module")
def cliente():
    return TestClient(app)


def test_la_raiz_sirve_la_interfaz(cliente):
    respuesta = cliente.get("/")
    assert respuesta.status_code == 200
    assert "text/html" in respuesta.headers["content-type"]
    cuerpo = respuesta.text
    assert "Rumbo" in cuerpo
    assert "Descubre tu propio" in cuerpo
    assert "Comenzar mi aventura" in cuerpo


def test_docs_sigue_disponible_para_desarrolladores(cliente):
    assert cliente.get("/docs").status_code == 200
    assert cliente.get("/openapi.json").status_code == 200


@pytest.mark.parametrize("nombre", ["index.html", "styles.css", "app.js", "favicon.svg"])
def test_assets_se_sirven_desde_static(cliente, nombre):
    respuesta = cliente.get(f"/static/{nombre}")
    assert respuesta.status_code == 200
    assert len(respuesta.content) == len((FRONTEND / nombre).read_bytes())


def test_la_interfaz_no_depende_de_cdn():
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    assert not re.search(r'<script[^>]+src="https?://', html)
    assert not re.search(r'<link[^>]+href="https?://', html)


def test_el_frontend_no_contiene_claves_ni_endpoints_externos():
    for nombre in ("index.html", "app.js", "styles.css"):
        texto = (FRONTEND / nombre).read_text(encoding="utf-8")
        for prohibido in ("gsk_", "GROQ_API_KEY", "LLM_API_KEY", "api.groq.com",
                          "Authorization", "Bearer "):
            assert prohibido not in texto, f"{nombre} contiene {prohibido!r}"


def test_el_renderizado_usa_textcontent_no_innerhtml():
    js = (FRONTEND / "app.js").read_text(encoding="utf-8")
    assert "innerHTML" not in js
    assert "insertAdjacentHTML" not in js
    assert "textContent" in js


def test_los_endpoints_del_frontend_existen():
    js = (FRONTEND / "app.js").read_text(encoding="utf-8")
    rutas = set(re.findall(r'api\(\s*[`"](/[a-z\-]+)', js))
    esperadas = {"/health", "/profiles", "/careers", "/session", "/chat",
                 "/compare", "/simulate-budget"}
    assert esperadas <= rutas, f"faltan rutas en el frontend: {esperadas - rutas}"
    declaradas = {getattr(ruta, "path", "") for ruta in app.routes}
    for ruta in esperadas:
        assert any(declarada.startswith(ruta) for declarada in declaradas), ruta


def test_health_reporta_el_estado_del_acceso(cliente):
    cuerpo = cliente.get("/health").json()
    assert cuerpo["estado"] == "ok"
    assert cuerpo["acceso_protegido"] is False


def test_la_demo_se_puede_proteger_con_token(cliente, monkeypatch):
    monkeypatch.setattr(api_module, "TOKEN_DEMO", "clave-de-prueba")
    assert cliente.get("/").status_code == 200
    assert cliente.get("/static/app.js").status_code == 200
    assert cliente.get("/health").status_code == 200
    assert cliente.get("/health").json()["acceso_protegido"] is True

    sin_codigo = cliente.post("/session", json={})
    assert sin_codigo.status_code == 401
    assert "X-Rumbo-Token" in sin_codigo.json()["detail"]

    con_codigo = cliente.post("/session", json={},
                              headers={"X-Rumbo-Token": "clave-de-prueba"})
    assert con_codigo.status_code == 200
    assert con_codigo.json()["session_id"]


def test_cors_se_puede_restringir_por_entorno(monkeypatch):
    monkeypatch.setenv("RUMBO_CORS_ORIGINS", "https://demo.example, http://localhost:3000")
    assert api_module._origenes_permitidos() == ["https://demo.example",
                                                "http://localhost:3000"]
    monkeypatch.delenv("RUMBO_CORS_ORIGINS")
    assert api_module._origenes_permitidos() == ["*"]


def test_la_interfaz_no_pide_datos_personales():
    html = (FRONTEND / "index.html").read_text(encoding="utf-8").lower()
    assert "no pedimos nombres, dni, teléfonos ni datos personales" in html
    assert 'type="email"' not in html
    assert 'type="tel"' not in html
    assert 'autocomplete="off"' in html


def test_el_comparador_no_asume_universitario():
    """Un programa técnico se etiquetaba «Universitario» por defecto."""
    js = (FRONTEND / "app.js").read_text(encoding="utf-8")
    assert 'carrera.tipo === "tecnico" ? "Técnico" : "Universitario"' not in js
    assert "function tipoPrograma" in js
    assert "Tipo no registrado" in js
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    assert 'id="dialogo-comparar"' in html
    assert 'id="dialogo-comparar-cuerpo"' in html
    assert "comparacion-cartas" in js


def test_el_frontend_no_muestra_etiquetas_tecnicas_al_estudiante():
    js = (FRONTEND / "app.js").read_text(encoding="utf-8")
    assert '"información insuficiente"' not in js
    assert "Falta saber cuánto puedes pagar al mes" in js
    assert "Coincide con varios de tus intereses" in js
    assert "no coincidían del todo" not in js


def test_los_respaldo_de_catalogo_se_leen_del_catalogo():
    """Si /compare no trae requisitos, se leen de /careers (sin inventar)."""
    js = (FRONTEND / "app.js").read_text(encoding="utf-8")
    assert "function filasComparacion" in js
    assert "base.requisitos" in js
    assert "base.salidas_laborales" in js
