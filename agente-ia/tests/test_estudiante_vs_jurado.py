"""Modo estudiante vs. modo jurado: las trazas técnicas no entran al chat.

La interfaz del estudiante mostraba «Nota del sistema: El texto usa referencias
ambiguas…». Ese texto es una traza de auditoría: debe vivir en el modo jurado.

Regla de esta fase:
- la API sigue devolviendo la nota en `respuesta` (contrato congelado y
  auditable desde `/docs`);
- el frontend separa esa nota del texto visible y, en su lugar, redacta un
  aviso en lenguaje natural a partir de los datos estructurados;
- las advertencias relevantes (evidencia insuficiente, cifras del motor) se
  mantienen, solo cambia el registro.
"""
from __future__ import annotations

import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.api import app

RAIZ = Path(__file__).resolve().parents[1]
JS = (RAIZ / "frontend" / "app.js").read_text(encoding="utf-8")
CSS = (RAIZ / "frontend" / "styles.css").read_text(encoding="utf-8")
HTML = (RAIZ / "frontend" / "index.html").read_text(encoding="utf-8")

MARCA = re.compile(r"^\s*nota del sistema\s*:", re.IGNORECASE)


@pytest.fixture(scope="module")
def cliente():
    return TestClient(app)


def separar_como_el_frontend(texto: str) -> tuple[str, list[str]]:
    """Replica en Python la separación que hace `separarNotas` en app.js."""
    visibles, notas = [], []
    for bloque in re.split(r"\n{2,}", texto or ""):
        bloque = bloque.strip()
        if not bloque:
            continue
        if MARCA.match(bloque):
            notas.append(MARCA.sub("", bloque).strip())
        else:
            visibles.append(bloque)
    return "\n\n".join(visibles), notas


def test_la_api_sigue_exponiendo_la_nota_para_auditoria(cliente):
    datos = cliente.post("/chat", json={"message": "me gusta programar",
                                        "profile_id": "P10"}).json()
    visible, notas = separar_como_el_frontend(datos["respuesta"])
    assert "nota del sistema" not in visible.lower()
    if "nota del sistema" in datos["respuesta"].lower():
        assert notas, "si hay nota, la separación debe encontrarla"
        assert "nota_verificacion" in datos


def test_el_estudiante_recibe_datos_estructurados_para_el_aviso(cliente):
    """El aviso natural se construye con tarjetas, no copiando la nota técnica.

    El turno no declara intereses nuevos a propósito: si el estudiante dice «me
    gusta programar», el motor pasa a evidencia fuerte (correcto, pero deja de
    haber alternativas exploratorias). Este test verifica el caso exploratorio,
    que es el que el aviso del frontend debe cubrir.
    """
    datos = cliente.post("/chat", json={"message": "no sé qué estudiar todavía",
                                        "profile_id": "P10"}).json()
    exploratorias = [t for t in datos["recomendaciones"]
                     if t.get("es_alternativa_exploratoria")]
    assert exploratorias, "P10 debe producir alternativas exploratorias"
    for tarjeta in exploratorias:
        assert tarjeta.get("nombre"), "el aviso necesita el nombre de la carrera"


def test_app_js_separa_las_notas_del_texto_visible():
    assert "function separarNotas" in JS
    assert "const MARCA_NOTA" in JS
    assert "separarNotas(limpio).visible" in JS
    # Las notas nunca se pintan en la burbuja del estudiante.
    assert "nota-sistema" not in JS
    assert "esNota" not in JS


def test_app_js_redacta_un_aviso_natural():
    assert "function avisoParaEstudiante" in JS
    assert "avisoEstudiante: avisoParaEstudiante(datos)" in JS
    assert "clase: \"aviso-estudiante\"" in JS
    # El aviso cubre las dos advertencias relevantes.
    assert "es_alternativa_exploratoria" in JS
    assert "nota_verificacion" in JS
    assert "alternativa para explorar" in JS


def test_app_js_muestra_las_notas_en_el_modo_jurado():
    assert "Notas del sistema (ocultas al estudiante)" in JS
    assert "clase: \"nota-tecnica\"" in JS
    assert "estado.notasTecnicas" in JS


def test_el_css_oculta_cualquier_nota_que_se_colará():
    assert ".burbuja .nota-sistema { display: none; }" in CSS
    assert ".aviso-estudiante" in CSS
    assert ".nota-tecnica" in CSS


def test_el_modo_jurado_es_accesible_desde_la_cabecera():
    assert 'id="btn-jurado"' in HTML
    assert 'aria-controls="jurado"' in HTML
    assert "Modo jurado" in HTML
