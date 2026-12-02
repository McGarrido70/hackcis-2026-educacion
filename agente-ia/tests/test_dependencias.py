"""Regresión: dependencias declaradas (defecto 3 de la auditoría).

`analysis/graficos.py` importa matplotlib y `recommender/preprocessing.py`
importa pandas, pero ninguno estaba en `requirements.txt`: en un entorno limpio
las figuras y las pruebas fallaban con ModuleNotFoundError.
"""
from __future__ import annotations

from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def _requisitos() -> dict[str, str]:
    lineas = (RAIZ / "requirements.txt").read_text(encoding="utf-8").splitlines()
    pares = {}
    for linea in lineas:
        limpia = linea.split("#", 1)[0].strip()
        if not limpia:
            continue
        nombre = limpia.split(">=")[0].split("==")[0].split("[")[0].strip().lower()
        pares[nombre] = limpia
    return pares


def test_matplotlib_esta_declarado():
    assert "matplotlib" in _requisitos(), "las figuras del informe no se reproducen sin matplotlib"


def test_pandas_esta_declarado():
    assert "pandas" in _requisitos(), "el cargador de catálogo usa pandas"


def test_las_dependencias_del_codigo_estan_declaradas():
    """Todo import de terceros usado por el producto debe estar en requirements."""
    # nombre de import -> nombre del paquete declarado
    terceros = {"matplotlib": "matplotlib", "numpy": "numpy", "pandas": "pandas",
                "sklearn": "scikit-learn", "fastapi": "fastapi", "pydantic": "pydantic",
                "httpx": "httpx", "uvicorn": "uvicorn", "truststore": "truststore",
                "pytest": "pytest"}
    declaradas = set(_requisitos())
    usadas = set()
    for ruta in list((RAIZ / "analysis").glob("*.py")) \
            + list((RAIZ / "recommender").glob("*.py")) \
            + list((RAIZ / "agent").glob("*.py")) + list((RAIZ / "backend").glob("*.py")):
        for linea in ruta.read_text(encoding="utf-8").splitlines():
            trozos = linea.split()
            if not trozos:
                continue
            if trozos[0] == "import" and len(trozos) > 1:
                usadas.add(trozos[1].split(".")[0].replace(",", ""))
            elif trozos[0] == "from" and len(trozos) > 1:
                usadas.add(trozos[1].split(".")[0])
    faltantes = {terceros[m] for m in usadas & set(terceros)} - declaradas
    assert not faltantes, f"dependencias usadas y no declaradas: {sorted(faltantes)}"
