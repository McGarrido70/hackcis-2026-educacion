"""Ejecuta pytest y guarda el resultado en UTF-8 (`reports/results/pytest.txt`).

PowerShell 5 redirige stdout en UTF-16, lo que rompe el archivo de evidencia; este
script captura la salida como texto UTF-8 para que el informe sea legible.

Uso:
    python scripts/run_tests.py
"""
from __future__ import annotations

import datetime
import platform
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DESTINO = ROOT / "reports" / "results" / "pytest.txt"


def main() -> int:
    resultado = subprocess.run([sys.executable, "-m", "pytest", "-q"],
                               cwd=ROOT, capture_output=True, text=True,
                               encoding="utf-8", errors="replace")
    salida = (resultado.stdout or "") + (resultado.stderr or "")
    cabecera = (f"# pytest -q | {datetime.datetime.now().isoformat(timespec='seconds')} | "
                f"Python {platform.python_version()} | {platform.system()} | "
                f"exit={resultado.returncode}\n")
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    DESTINO.write_text(cabecera + salida, encoding="utf-8")
    lineas = [l for l in salida.strip().splitlines() if l.strip()]
    print(lineas[-1] if lineas else "sin salida")
    print(f"Guardado en {DESTINO}")
    return resultado.returncode


if __name__ == "__main__":
    raise SystemExit(main())
