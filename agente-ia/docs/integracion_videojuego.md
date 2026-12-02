# Conectar el videojuego al backend «Rumbo»

Documento de integración para el equipo del videojuego. **Este repositorio no
incluye ni modifica el código del juego**: aquí solo queda preparada la
configuración y el contrato que el cliente debe consumir. Cualquier cambio en el
juego lo hace su equipo.

- Contrato detallado: `docs/api_contract.md` (campos, errores, ejemplos reales).
- Interfaz web propia del agente (independiente del juego):
  [`docs/frontend.md`](frontend.md) — se abre en `http://127.0.0.1:8000/`.
- Resumen ejecutivo de comandos: `README.md` §«Instalar, iniciar y demostrar».

## 1. Arrancar el backend

```powershell
# 1) Dependencias (una sola vez)
python -m pip install -r requirements.txt

# 2a) Modo demo SIN clave (todo determinista, LLM simulado declarado)
$env:LLM_PROVIDER='mock'
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000

# 2b) Modo demo CON LLM real (Groq)
$env:LLM_PROVIDER='openai'
$env:LLM_BASE_URL='https://api.groq.com/openai/v1'
$env:LLM_MODEL='openai/gpt-oss-120b'
$env:LLM_API_KEY=$env:GROQ_API_KEY      # la clave vive en la shell o en .env (ignorado por git)
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
```

Comprobación inmediata:

```powershell
curl.exe http://127.0.0.1:8000/health
```

`/health` responde `estado: ok`, el tamaño del catálogo (40 carreras, 10
perfiles) y `ssl.verificacion: activada`.

## 2. Ajustes pensados para el juego

| Variable | Valor para el juego | Para qué |
|---|---|---|
| `LLM_MODO_INTERACTIVO` | `1` | Activa el tope de espera por cuota del chat |
| `LLM_QUOTA_MAX_WAIT_INTERACTIVO` | `8` | Si el proveedor no libera cuota en 8 s, el turno se responde con el motor (nunca deja la pantalla colgada) |
| `LLM_FAST_PATH` | `1` | El motor calcula perfil, ranking y pregunta; el LLM cierra en 1 llamada |
| `LLM_TIMEOUT` | `120` | Tope por llamada individual al proveedor |

Importante para el equipo del juego: **8 s no es un tope de latencia total.**
Es solo el techo de la espera por cuota. La latencia total medida en modo
interactivo con LLM real está en `reports/results/latencia_interactiva.json`
(mediana 1.43 s, máximo 4.56 s en 10 turnos). Recomendación práctica: poner al
cliente un timeout de 30 s y tratar cualquier `modo` distinto de `llm` como
respuesta válida (viene con tarjetas del motor y un aviso de cuota legible).

CORS está abierto (`allow_origins=["*"]`), así que el juego puede correr en otro
puerto (Unity WebGL, navegador, itch.io local, etc.) sin tocar el backend. Para
una demo pública se puede restringir sin recompilar:

```powershell
$env:RUMBO_CORS_ORIGINS='https://mi-demo.example,http://localhost:5500'
```

Si se quiere cerrar el acceso con un código compartido (útil cuando la demo
queda expuesta en internet):

```powershell
$env:RUMBO_DEMO_TOKEN='clave-de-la-demo'
# el cliente envía la cabecera X-Rumbo-Token en cada petición a la API
```

`/`, `/static`, `/docs` y `/health` siguen abiertos para que el jurado pueda
entrar; el resto de endpoints responde `401` sin la cabecera.

## 3. Flujo mínimo de integración (4 llamadas)

1. `POST /session` con `{"profile_id": "P01"}` (o sin perfil para empezar vacío).
   Guardar `session_id`.
2. `POST /chat` con `{"session_id": "...", "message": "..."}`.
   Mostrar `respuesta`; pintar `recomendaciones` (cifras **solo** de ahí) y, si
   `pregunta_pendiente` no es `null`, sus `opciones` como botones.
3. Para cada elección del jugador en el juego: `POST /game-event` con
   `{"session_id": "...", "intereses": [...], "carrera_elegida": "C28"}`.
   El backend registra esos intereses como evidencia `juego` y devuelve el
   `estado` actualizado.
4. `POST /session/{id}/reset` al terminar la partida.

## 4. Cliente de referencia (JavaScript, sin dependencias)

```js
const BASE = "http://127.0.0.1:8000";

async function crearSesion(profileId = null) {
  const r = await fetch(`${BASE}/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile_id: profileId }),
  });
  return (await r.json()).session_id;
}

async function enviarMensaje(sessionId, message) {
  const r = await fetch(`${BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, message }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  return {
    texto: data.respuesta,
    tarjetas: data.recomendaciones.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      afinidad: c.puntaje_afinidad,          // 0-100, NO es probabilidad
      evidencia: c.nivel_evidencia_intereses, // fuerte | moderada | debil
      exploratoria: c.es_alternativa_exploratoria, // pintar como «para explorar»
      costo: [c.pension_minima_ref, c.pension_maxima_ref],
      viabilidad: c.viabilidad,
    })),
    pregunta: data.pregunta_pendiente,       // { id, pregunta, opciones }
    modo: data.modo,                         // "llm" | "determinista_por_*"
    avisoCuota: data.aviso_cuota,            // mostrar como aviso, no como error
  };
}
```

Reglas de oro para el cliente:

1. **Nunca** leer cifras del texto libre: los puntajes y costos salen de
   `recomendaciones`.
2. Si `pregunta_pendiente` existe, enviar la respuesta como texto en el
   siguiente `/chat` (el backend la interpreta de forma determinista; no hace
   falta un formato especial).
3. `modo != "llm"` es una respuesta válida del respaldo; mostrarla igual.
4. `es_alternativa_exploratoria: true` es una etiqueta de transparencia
   (coincidencia por grupo semántico, no literal): conviene un distintivo.

## 5. Checklist de aceptación (5 minutos)

| Paso | Comando/acción | Resultado esperado |
|---|---|---|
| 1 | `curl.exe http://127.0.0.1:8000/health` | `estado: ok`, 40 carreras |
| 2 | `POST /session` con `profile_id: P01` | `session_id` y `estado.recomendaciones` de 3 tarjetas |
| 3 | `POST /chat` con «Me gustan las computadoras…» | `recomendaciones` con `puntaje_afinidad` numérico y `pregunta_pendiente.id` |
| 4 | `POST /game-event` con `{"intereses": ["programar"]}` | `estado.perfil.intereses` incluye `programar` con origen `juego` |
| 5 | `POST /session/{id}/reset` | perfil vacío y sin avisos |

Script que hace exactamente esto y guarda la evidencia:
`python scripts/demo_contrato.py` (genera `reports/results/api_flow_demo*.json`).

## 6. Interfaz web de referencia (reutilizable)

`http://127.0.0.1:8000/` sirve una interfaz completa del agente en HTML, CSS y
JavaScript sin dependencias (ver [`docs/frontend.md`](frontend.md)):

- **Pantalla de bienvenida** con perfiles ficticios y reinicio.
- **Chat** con burbujas, indicador de escritura, bloqueo de doble envío y botones
  con las opciones reales de `pregunta_pendiente`.
- **Tarjetas** con afinidad, intereses, duración, pensión, viabilidad y la
  insignia de alternativa exploratoria.
- **Panel de perfil**, **comparación** de 2–3 carreras con simulador de
  presupuesto y un **modo jurado** con latencia, tokens, herramientas y modo.

El equipo del juego puede: (a) enlazar o embeber esa página, (b) copiar
`frontend/styles.css` y las funciones `agregarMensaje`, `tarjetaNodo` y
`renderizarPregunta` de `frontend/app.js` en su propio cliente, o (c) seguir
consumiendo la API como en §4. **Este repositorio no modifica el videojuego**:
la interfaz es un cliente independiente del mismo backend.

