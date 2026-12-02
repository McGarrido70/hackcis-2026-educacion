"""Regresión de la hoja de estilos: estructura, cobertura y entrega real.

Motivo: la interfaz se vio sin estilos en el navegador aunque las pruebas
pasaban, porque `styles.css` tenía un bloque `.saltar` sin cerrar que absorbía
~550 líneas. Contar llaves no bastaba: el archivo estaba «balanceado» pero mal
estructurado. Estas pruebas parsean el archivo de verdad y comprueban que cada
clase usada por el HTML y el JavaScript tiene una regla.
"""
from __future__ import annotations

import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.api import app

RAIZ = Path(__file__).resolve().parents[1]
FRONTEND = RAIZ / "frontend"
CSS = FRONTEND / "styles.css"
HTML = FRONTEND / "index.html"
JS = FRONTEND / "app.js"

# Clases de estado que el JavaScript añade en tiempo de ejecución.
CLASES_DE_ESTADO = {"offline", "activa", "info", "error", "tecnico", "universitario",
                    "exploratoria", "ok", "alerta", "vacio-chip", "grande"}


@pytest.fixture(scope="module")
def cliente():
    return TestClient(app)


def _sin_comentarios_ni_textos(texto: str) -> str:
    """Quita comentarios y literales de cadena para poder analizar llaves."""
    salida = []
    indice = 0
    total = len(texto)
    while indice < total:
        if texto.startswith("/*", indice):
            fin = texto.find("*/", indice + 2)
            indice = total if fin == -1 else fin + 2
            salida.append(" ")
            continue
        caracter = texto[indice]
        if caracter in "\"'":
            comilla = caracter
            indice += 1
            while indice < total and texto[indice] != comilla:
                indice += 2 if texto[indice] == "\\" else 1
            indice += 1
            salida.append("''")
            continue
        salida.append(caracter)
        indice += 1
    return "".join(salida)


def _bloques(css: str) -> list[str]:
    """Preámbulos de todos los bloques, en orden de apertura."""
    preambulos = []
    actual: list[str] = []
    for caracter in css:
        if caracter == "{":
            preambulos.append("".join(actual).strip())
            actual = []
        elif caracter == "}":
            actual = []
        else:
            actual.append(caracter)
    return preambulos


def test_la_hoja_de_estilos_esta_balanceada():
    css = _sin_comentarios_ni_textos(CSS.read_text(encoding="utf-8"))
    assert css.count("{") == css.count("}"), "hay bloques sin cerrar"
    profundidad = 0
    for caracter in css:
        profundidad += 1 if caracter == "{" else -1 if caracter == "}" else 0
        assert profundidad >= 0, "llave de cierre sobrante"


def test_ninguna_regla_queda_dentro_de_otra_regla():
    """El fallo original: `.barra` quedaba anidada dentro de `.saltar`."""
    css = _sin_comentarios_ni_textos(CSS.read_text(encoding="utf-8"))
    pila: list[str] = []
    actual: list[str] = []
    for caracter in css:
        if caracter == "{":
            preambulo = "".join(actual).strip()
            actual = []
            es_at_regla = preambulo.startswith("@")
            if pila and pila[-1] == "regla":
                raise AssertionError(
                    f"regla anidada dentro de otra regla: {preambulo[:60]!r}")
            pila.append("at" if es_at_regla else "regla")
        elif caracter == "}":
            actual = []
            if pila:
                pila.pop()
        else:
            actual.append(caracter)
    assert pila == [], "quedaron bloques abiertos"


def test_los_selectores_del_encabezado_y_de_la_barra_no_se_pisan():
    css = CSS.read_text(encoding="utf-8")
    # `.barra` es la cabecera; la barra de afinidad tiene su propio nombre.
    assert re.search(r"^\.barra\s*\{", css, flags=re.MULTILINE)
    assert re.search(r"^\.barra-afinidad\s*\{", css, flags=re.MULTILINE)
    js = JS.read_text(encoding="utf-8")
    assert 'clase: "barra"' not in js
    assert 'clase: "barra-afinidad"' in js


def _clases_del_css(css: str) -> set[str]:
    css = _sin_comentarios_ni_textos(css)
    clases: set[str] = set()
    for preambulo in _bloques(css):
        clases.update(re.findall(r"\.([A-Za-z_][\w-]*)", preambulo))
    return clases


def _clases_usadas() -> set[str]:
    usadas = set()
    for valor in re.findall(r'class="([^"]+)"', HTML.read_text(encoding="utf-8")):
        usadas.update(valor.split())
    js = JS.read_text(encoding="utf-8")
    for valor in re.findall(r'clase:\s*(?:"([^"]+)"|`([^`]+)`)', js):
        for trozo in re.split(r"\$\{[^}]*\}", valor[0] or valor[1]):
            usadas.update(t for t in trozo.split() if re.fullmatch(r"[A-Za-z_][\w-]*", t))
    for valor in re.findall(r"className\s*=\s*`([^`]+)`", js):
        for trozo in re.split(r"\$\{[^}]*\}", valor):
            usadas.update(t for t in trozo.split() if re.fullmatch(r"[A-Za-z_][\w-]*", t))
    return usadas - CLASES_DE_ESTADO


def test_toda_clase_usada_tiene_estilos():
    definidas = _clases_del_css(CSS.read_text(encoding="utf-8"))
    faltan = sorted(_clases_usadas() - definidas)
    assert not faltan, f"clases sin regla CSS: {faltan}"


def test_el_servidor_entrega_el_css_correcto(cliente):
    respuesta = cliente.get("/static/styles.css")
    assert respuesta.status_code == 200
    assert respuesta.headers["content-type"].startswith("text/css")
    assert respuesta.content == CSS.read_bytes()
    cuerpo = CSS.read_text(encoding="utf-8")
    # Reglas que el usuario echaba de menos en pantalla.
    for regla in (".burbuja", ".compositor textarea", ".tarjeta", ".mensaje.estudiante",
                  ".rejilla", ".barra-afinidad", ".dialogo"):
        assert regla in cuerpo, regla
    assert cuerpo.count("{") == cuerpo.count("}")


def test_el_html_enlaza_la_hoja_y_el_script_locales():
    html = HTML.read_text(encoding="utf-8")
    assert 'href="/static/styles.css"' in html
    assert 'src="/static/app.js"' in html
    assert 'class="barra-interior"' in html


def test_las_barras_de_desplazamiento_siguen_el_tema():
    """En modo oscuro las barras quedaban blancas dentro del comparador."""
    css = CSS.read_text(encoding="utf-8")
    assert "--scroll-pulgar" in css
    assert "scrollbar-color: var(--scroll-pulgar)" in css
    assert "::-webkit-scrollbar-thumb" in css
    assert 'color-scheme: dark' in css


def test_el_dialogo_de_comparacion_es_amplio():
    css = CSS.read_text(encoding="utf-8")
    assert ".dialogo-comparar" in css
    assert re.search(r"\.dialogo-comparar\s*\{[^}]*width:\s*min\(1120px", css, flags=re.S)
    assert ".comparacion-cartas" in css
    assert ".comparacion-carta" in css
