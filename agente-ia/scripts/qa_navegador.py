"""Verificación visual de la interfaz en Chrome real (headless), sin dependencias.

Abre `http://127.0.0.1:8000/`, mide estilos computados, escribe un mensaje en el
chat, cambia el tema, abre el modo jurado y comprueba el diseño móvil. Escribe un
JSON con todas las mediciones y, si se pide, capturas PNG.

Uso (con el backend levantado en otra consola):

    python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
    python scripts/qa_navegador.py                 # informe JSON
    python scripts/qa_navegador.py --capturas      # además, PNG en la carpeta

Requisitos: Google Chrome (o Edge Chromium) instalado. El script lo arranca en
modo headless con `--remote-debugging-port` y habla CDP por WebSocket con un
cliente mínimo incluido aquí (handshake y tramas RFC 6455 a mano).

Salida por defecto: `reports/results/qa_visual/navegador.json`.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

RAIZ = Path(__file__).resolve().parents[1]
SALIDA_POR_DEFECTO = RAIZ / "reports" / "results" / "qa_visual"
RUTAS_CHROME = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


class WS:
    """Cliente WebSocket mínimo suficiente para el protocolo DevTools."""

    def __init__(self, url: str):
        partes = urlparse(url)
        self.sock = socket.create_connection((partes.hostname, partes.port or 80), timeout=60)
        ruta = partes.path + (("?" + partes.query) if partes.query else "")
        clave = base64.b64encode(os.urandom(16)).decode()
        peticion = (
            f"GET {ruta} HTTP/1.1\r\nHost: {partes.hostname}:{partes.port}\r\n"
            "Upgrade: websocket\r\nConnection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {clave}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(peticion.encode())
        datos = b""
        while b"\r\n\r\n" not in datos:
            trozo = self.sock.recv(4096)
            if not trozo:
                raise RuntimeError("el navegador cerró el socket")
            datos += trozo
        cabecera, self.buffer = datos.split(b"\r\n\r\n", 1)
        if b" 101 " not in cabecera.split(b"\r\n")[0] + b" ":
            raise RuntimeError(cabecera.decode("latin-1"))
        self.contador = 0

    def _enviar_trama(self, opcode: int, carga: bytes) -> None:
        mascara = os.urandom(4)
        cabecera = bytearray([0x80 | opcode])
        largo = len(carga)
        if largo < 126:
            cabecera.append(0x80 | largo)
        elif largo < 65536:
            cabecera.append(0x80 | 126)
            cabecera += struct.pack(">H", largo)
        else:
            cabecera.append(0x80 | 127)
            cabecera += struct.pack(">Q", largo)
        cabecera += mascara
        cuerpo = bytes(b ^ mascara[i % 4] for i, b in enumerate(carga))
        self.sock.sendall(bytes(cabecera) + cuerpo)

    def _leer_exacto(self, n: int) -> bytes:
        while len(self.buffer) < n:
            trozo = self.sock.recv(65536)
            if not trozo:
                raise RuntimeError("conexión cerrada")
            self.buffer += trozo
        salida, self.buffer = self.buffer[:n], self.buffer[n:]
        return salida

    def _leer_mensaje(self) -> str:
        while True:
            primero, segundo = self._leer_exacto(2)
            opcode = primero & 0x0F
            largo = segundo & 0x7F
            if largo == 126:
                largo = struct.unpack(">H", self._leer_exacto(2))[0]
            elif largo == 127:
                largo = struct.unpack(">Q", self._leer_exacto(8))[0]
            carga = self._leer_exacto(largo)
            if opcode == 0x9:  # ping
                self._enviar_trama(0xA, carga)
                continue
            if opcode == 0x8:
                raise RuntimeError("el navegador cerró la sesión CDP")
            if opcode in (0x1, 0x2):
                return carga.decode("utf-8", "replace")

    def llamar(self, metodo: str, **params):
        self.contador += 1
        ident = self.contador
        self._enviar_trama(0x1, json.dumps({"id": ident, "method": metodo,
                                            "params": params}).encode())
        while True:
            mensaje = json.loads(self._leer_mensaje())
            if mensaje.get("id") == ident:
                if "error" in mensaje:
                    raise RuntimeError(f"{metodo}: {mensaje['error']}")
                return mensaje.get("result", {})

    def evaluar(self, expresion: str, esperar: bool = False):
        parametros = {"expression": expresion, "returnByValue": True}
        if esperar:
            parametros["awaitPromise"] = True
        resultado = self.llamar("Runtime.evaluate", **parametros)
        if resultado.get("exceptionDetails"):
            raise RuntimeError(json.dumps(resultado["exceptionDetails"])[:600])
        return resultado["result"].get("value")


def objetivo(puerto: int) -> str:
    for _ in range(80):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/json/list",
                                        timeout=2) as respuesta:
                destinos = json.load(respuesta)
            for destino in destinos:
                if destino.get("type") == "page":
                    return destino["webSocketDebuggerUrl"]
        except Exception:
            pass
        time.sleep(0.25)
    raise RuntimeError("el navegador no expone /json/list; ¿arrancó con --remote-debugging-port?")


BIENVENIDA = """(() => {
  const s = (sel) => document.querySelector(sel);
  const cs = (sel) => getComputedStyle(s(sel));
  const caja = (sel) => { const r = s(sel).getBoundingClientRect();
    return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; };
  return {
    hoja_cargada: [...document.styleSheets].some(h => (h.href || '').includes('styles.css')),
    reglas: [...document.styleSheets].reduce((n, h) => { try { return n + h.cssRules.length; }
      catch (e) { return n; } }, 0),
    cabecera_posicion: cs('.barra').position,
    marca_gradiente: cs('.marca-icono').backgroundImage.slice(0, 32),
    boton_radio: cs('#btn-comenzar').borderRadius,
    bienvenida_display: cs('.bienvenida').display,
    bienvenida_columnas: cs('.bienvenida').gridTemplateColumns,
    texto_caja: caja('.bienvenida-texto'),
    perfiles_caja: caja('.bienvenida-perfiles'),
    chips: document.querySelectorAll('.perfil-chip').length,
    ancho: document.documentElement.clientWidth,
    desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth
  };
})()"""

EXPERIENCIA = """(() => {
  const s = (sel) => document.querySelector(sel);
  const cs = (sel) => getComputedStyle(s(sel));
  const caja = (sel) => { const r = s(sel).getBoundingClientRect();
    return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; };
  const chat = caja('.columna-chat'); const panel = caja('.columna-panel');
  return {
    experiencia_visible: !s('#experiencia').hasAttribute('hidden'),
    rejilla_display: cs('.rejilla').display,
    chat: chat, panel: panel,
    panel_a_la_derecha: panel.x >= chat.x + chat.w - 4,
    alto_igual: Math.abs(chat.h - panel.h) <= 1,
    chat_overflow: cs('.chat').overflowY,
    alto_textarea: Math.round(s('#entrada').getBoundingClientRect().height),
    ancho_textarea: Math.round(s('#entrada').getBoundingClientRect().width),
    textarea_radio: cs('#entrada').borderRadius,
    boton_enviar: Math.round(s('#btn-enviar').getBoundingClientRect().width),
    burbujas: document.querySelectorAll('.mensaje').length,
    burbuja_fondo: cs('.mensaje.rumbo .burbuja').backgroundColor,
    burbuja_radio: cs('.mensaje.rumbo .burbuja').borderRadius,
    pestanas: document.querySelectorAll('.pestana').length,
    vacio_visible: !s('#vacio-tarjetas').hasAttribute('hidden')
  };
})()"""

CONVERSACION = """(() => {
  const s = (sel) => document.querySelector(sel);
  const texto = s('#chat').innerText;
  const tarjetas = [...document.querySelectorAll('.tarjeta')];
  const barra = document.querySelector('.barra-afinidad');
  const estudiante = document.querySelector('.mensaje.estudiante .burbuja');
  const datos = (t, etiqueta) => {
    const fila = [...t.querySelectorAll('.dato')].find((d) =>
      (d.textContent || '').toLowerCase().startsWith(etiqueta.toLowerCase()));
    return fila ? fila.querySelector('span').textContent : null;
  };
  const c30 = tarjetas.find((t) => t.innerText.includes('Diseño y Desarrollo Web'));
  return {
    burbujas: document.querySelectorAll('.mensaje').length,
    estudiante: document.querySelectorAll('.mensaje.estudiante').length,
    rumbo: document.querySelectorAll('.mensaje.rumbo').length,
    estudiante_fondo: estudiante ? getComputedStyle(estudiante).backgroundImage.slice(0, 40) : null,
    notas_en_chat: /nota del sistema/i.test(texto),
    ids_tecnicos: /\\(C\\d{2}\\)/.test(texto),
    tarjetas: tarjetas.length,
    barra_alto: barra ? Math.round(barra.getBoundingClientRect().height) : 0,
    tarjeta_radio: tarjetas.length ? getComputedStyle(tarjetas[0]).borderRadius : null,
    presupuesto: (s('#perfil-contenido').innerText.match(/S\\/\\s?[\\d.,]+ al mes/) || [null])[0],
    tipos: tarjetas.map((t) => t.querySelector('.insignia').innerText),
    evidencia: tarjetas.length ? datos(tarjetas[0], 'TUS INTERESES') : null,
    viabilidad_c30: c30 ? datos(c30, 'VIABILIDAD ECONÓMICA') : null,
    duracion_c30: c30 ? datos(c30, 'DURACIÓN') : null,
    etiquetas_tecnicas: /información insuficiente|evidencia de intereses fuerte/i.test(texto),
    extracto: texto.slice(-320)
  };
})()"""

COMPARACION = """(() => {
  const s = (sel) => document.querySelector(sel);
  const panel = s('#comparacion-resultado');
  const tarjetas = [...panel.querySelectorAll('.comparacion-carta')];
  const texto = panel.innerText;
  return {
    tarjetas: tarjetas.length,
    boton_amplia: Boolean(panel.querySelector('.boton-principal')),
    tabla_en_panel: Boolean(panel.querySelector('table.comparacion')),
    tipos: [...panel.querySelectorAll('.comparacion-carta .insignia')].map((e) => e.innerText),
    tiene_requisitos: /Requisitos\\s*\\S/.test(texto) && !/no registra requisitos/i.test(texto),
    tiene_salidas: /Salidas laborales\\s*\\S/.test(texto) && !/no registra salidas/i.test(texto),
    sin_dato: /sin dato/i.test(texto),
    viabilidad: [...panel.querySelectorAll('.comparacion-carta')].map((t) => {
      const fila = [...t.querySelectorAll('.dato')].find((d) =>
        (d.textContent || '').toLowerCase().startsWith('viabilidad'));
      return fila ? fila.querySelector('span').textContent : null;
    }),
    extracto: texto.slice(0, 320)
  };
})()"""

AMPLIO = """(() => {
  const d = document.getElementById('dialogo-comparar');
  const cuerpo = document.getElementById('dialogo-comparar-cuerpo');
  const tabla = cuerpo.querySelector('table.comparacion');
  return {
    abierto: d.open,
    ancho_dialogo: Math.round(d.getBoundingClientRect().width),
    tabla: Boolean(tabla),
    filas: tabla ? tabla.querySelectorAll('tbody tr').length : 0,
    tipos: tabla ? [...tabla.querySelectorAll('tbody tr')]
      .find((f) => f.innerText.startsWith('Tipo')).innerText : null,
    extracto: cuerpo.innerText.slice(0, 320)
  };
})()"""


OSCURO = """(() => ({
  tema: document.documentElement.dataset.tema,
  fondo: getComputedStyle(document.body).backgroundColor,
  tarjeta: getComputedStyle(document.querySelector('.tarjeta')).backgroundColor,
  texto: getComputedStyle(document.body).color,
  scrollbar: getComputedStyle(document.documentElement).scrollbarColor,
  boton_secundario: getComputedStyle(document.querySelector('.boton-secundario')).color
}))()"""

JURADO = """(() => {
  const j = document.getElementById('jurado');
  return {
    visible: !j.hasAttribute('hidden'),
    bloques: document.querySelectorAll('.jurado-bloque').length,
    tiene_notas: /notas del sistema/i.test(j.innerText),
    tiene_verificacion: /verificación y ajustes/i.test(j.innerText)
  };
})()"""

MOVIL = """(() => {
  const caja = (sel) => { const e = document.querySelector(sel); if (!e) return null;
    const r = e.getBoundingClientRect();
    return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; };
  const chat = caja('.columna-chat'); const panel = caja('.columna-panel');
  return {
    ancho: document.documentElement.clientWidth,
    desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    media_720: window.matchMedia('(max-width: 720px)').matches,
    chat: chat, panel: panel,
    panel_debajo: panel.y > chat.y,
    compositor_visible: caja('.compositor').y < window.innerHeight,
    alto_textarea: Math.round(document.querySelector('#entrada').getBoundingClientRect().height)
  };
})()"""


def ruta_navegador() -> str:
    for ruta in RUTAS_CHROME:
        if Path(ruta).is_file():
            return ruta
    raise SystemExit("No se encontró Chrome ni Edge. Instala uno para esta verificación.")


def arrancar_navegador(puerto: int, carpeta_perfil: Path) -> subprocess.Popen:
    argumentos = [
        ruta_navegador(), "--headless=new", f"--remote-debugging-port={puerto}",
        f"--user-data-dir={carpeta_perfil}", "--no-first-run",
        "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars",
        "about:blank",
    ]
    return subprocess.Popen(argumentos, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def capturar(cliente: WS, destino: Path, nombre: str) -> None:
    datos = cliente.llamar("Page.captureScreenshot", format="png")
    (destino / nombre).write_bytes(base64.b64decode(datos["data"]))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    parser.add_argument("--puerto-cdp", type=int, default=9222)
    parser.add_argument("--capturas", action="store_true",
                        help="guardar capturas PNG junto al informe")
    parser.add_argument("--salida", type=Path, default=SALIDA_POR_DEFECTO)
    opciones = parser.parse_args()

    opciones.salida.mkdir(parents=True, exist_ok=True)
    perfil = Path(tempfile.mkdtemp(prefix="rumbo_qa_"))
    navegador = arrancar_navegador(opciones.puerto_cdp, perfil)
    informe: dict = {"url": opciones.url, "medidas": {}}
    try:
        cliente = WS(objetivo(opciones.puerto_cdp))
        cliente.llamar("Page.enable")
        cliente.llamar("Runtime.enable")

        cliente.llamar("Emulation.setDeviceMetricsOverride", width=1440, height=1000,
                       deviceScaleFactor=1, mobile=False)
        cliente.llamar("Page.navigate", url=opciones.url + "/")
        time.sleep(3)
        cliente.evaluar("localStorage.clear(); sessionStorage.clear(); true")
        cliente.llamar("Page.navigate", url=opciones.url + "/")
        time.sleep(4)
        informe["medidas"]["bienvenida"] = cliente.evaluar(BIENVENIDA)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "01_bienvenida.png")

        cliente.evaluar("document.getElementById('btn-comenzar').click()")
        time.sleep(2.5)
        informe["medidas"]["experiencia"] = cliente.evaluar(EXPERIENCIA)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "02_experiencia.png")

        cliente.evaluar("""(() => {
          const e = document.getElementById('entrada');
          e.value = 'Me gustaría aprender a programar';
          document.getElementById('formulario-chat').requestSubmit();
          return true;
        })()""")
        time.sleep(6)

        # Presupuesto escrito en lenguaje libre: debe registrarse y actualizar
        # la viabilidad de las tarjetas (C30, mínimo referencial S/ 350).
        cliente.evaluar("""(() => {
          const e = document.getElementById('entrada');
          e.value = 'mi presupuesto destino aprox 200 soles';
          document.getElementById('formulario-chat').requestSubmit();
          return true;
        })()""")
        time.sleep(6)
        informe["medidas"]["conversacion"] = cliente.evaluar(CONVERSACION)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "03_conversacion.png")

        # Comparador: tarjetas en el panel y tabla completa en el diálogo.
        cliente.evaluar("compararSeleccion(['C30', 'C28'])", esperar=True)
        cliente.evaluar("cambiarPestana('panel-comparar')")
        time.sleep(1.2)
        informe["medidas"]["comparacion"] = cliente.evaluar(COMPARACION)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "04_comparador.png")
        cliente.evaluar(
            "document.querySelector('#comparacion-resultado .boton-principal').click()")
        time.sleep(1.2)
        informe["medidas"]["comparacion_amplia"] = cliente.evaluar(AMPLIO)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "05_comparador_amplio.png")
        cliente.evaluar("document.getElementById('btn-cerrar-comparacion').click()")
        time.sleep(0.5)

        cliente.evaluar("document.getElementById('btn-tema').click()")
        time.sleep(0.9)
        informe["medidas"]["oscuro"] = cliente.evaluar(OSCURO)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "06_oscuro.png")
        cliente.evaluar("document.getElementById('btn-tema').click()")
        time.sleep(0.5)

        cliente.evaluar("document.getElementById('btn-jurado').click()")
        time.sleep(1.3)
        informe["medidas"]["jurado"] = cliente.evaluar(JURADO)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "07_jurado.png")
        cliente.evaluar("document.getElementById('btn-jurado').click()")
        time.sleep(0.5)

        cliente.llamar("Emulation.setDeviceMetricsOverride", width=390, height=844,
                       deviceScaleFactor=2, mobile=True)
        cliente.evaluar("window.scrollTo(0, 0)")
        time.sleep(1.3)
        informe["medidas"]["movil"] = cliente.evaluar(MOVIL)
        if opciones.capturas:
            capturar(cliente, opciones.salida, "08_movil.png")
    finally:
        navegador.terminate()
        try:
            navegador.wait(timeout=10)
        except subprocess.TimeoutExpired:  # pragma: no cover
            navegador.kill()

    destino = opciones.salida / "navegador.json"
    destino.write_text(json.dumps(informe, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(informe["medidas"], ensure_ascii=False, indent=1))
    print(f"\nInforme: {destino}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
