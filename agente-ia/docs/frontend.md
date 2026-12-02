# Interfaz web de Rumbo (fase de experiencia de usuario)

Aplicación web independiente del videojuego: se sirve desde el mismo backend
FastAPI y consume **los endpoints reales** (no hay datos simulados ni
recomendaciones estáticas).

```powershell
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
# Estudiante:      http://127.0.0.1:8000/
# Desarrolladores: http://127.0.0.1:8000/docs
```

- Archivos: `frontend/index.html`, `frontend/styles.css`, `frontend/app.js`,
  `frontend/favicon.svg`. HTML, CSS y JavaScript sin dependencias ni CDN.
- `backend/api.py` monta `frontend/` en `/static` y entrega `index.html` en `/`.
- Si `frontend/` no existe, `/` responde 404 y la API sigue funcionando igual.

## 1. Identidad visual

| Elemento | Valor |
|---|---|
| Índigo (acción primaria) | `#4f46e5` |
| Violeta (acento) | `#7c3aed` |
| Turquesa (confianza, datos) | `#0d9488` |
| Fondo claro | `#f5f6fc` con halos radiales suaves |
| Tinta | `#141a2f` (texto), `#4a5271` (secundario), `#6b7392` (tenue) |
| Radios | 22 px tarjetas, 14 px bloques, botones tipo píldora |
| Tipografía | pila del sistema (`Segoe UI Variable`, `Segoe UI`, system-ui) |
| Ancho de contenido | `--ancho: 1320px`, centrado con `margin: 0 auto` |

- Modo oscuro opcional (`data-tema="oscuro"`), respeta `prefers-color-scheme`
  en la primera visita y se guarda en `localStorage`.
- Animaciones cortas (aparición de burbujas, barra de afinidad) desactivadas
  automáticamente con `prefers-reduced-motion`; también hay variantes para
  `prefers-contrast: more` e impresión.
- Distribución: cabecera sticky con `.barra-interior` centrada; chat a la
  izquierda (`.columna-chat`) y panel de recomendaciones a la derecha
  (`.columna-panel`, sticky). En ≤1080 px pasan a una columna y en ≤720 px el
  chat ocupa la altura del viewport (`100dvh − 84px`) con el compositor siempre
  visible, al estilo de una aplicación de mensajería.
- Accesibilidad: enlace «Saltar al chat», `role="log"` con `aria-live` en la
  conversación, `:focus-visible` visible, contraste AA, navegación por teclado
  (Enter envía, Shift+Enter salta de línea, `Tab` recorre tarjetas y pestañas).

### 1.1 Estructura de la hoja de estilos

`frontend/styles.css` es un único archivo comentado por secciones (tokens, base,
barra, botones, bienvenida, experiencia, chat, compositor, panel, tarjetas,
perfil, comparación, jurado, diálogos, pie, animaciones y responsive).

Dos reglas de mantenimiento que ahora se comprueban automáticamente en
`tests/test_frontend_estilos.py`:

1. **Ningún bloque puede anidarse dentro de otro.** Un `.saltar {` sin cerrar
   absorbía ~550 líneas: el archivo estaba «balanceado» pero casi todo el CSS se
   descartaba. La prueba parsea el archivo, no cuenta llaves.
2. **`.barra` es la cabecera.** La barra de afinidad se llama `.barra-afinidad`
   para no heredar `position: sticky` ni el relleno de la cabecera.

La prueba también verifica que **todas** las clases usadas en `index.html` y en
las plantillas de `app.js` tengan al menos una regla, y que
`GET /static/styles.css` responda `200` con `Content-Type: text/css` y sirva
exactamente el archivo del repositorio.

## 2. Pantallas

| Pantalla | Qué muestra | Datos |
|---|---|---|
| Bienvenida | Nombre, eslogan «Descubre tu propio camino», qué hace el orientador, botón **Comenzar mi aventura**, 10 perfiles ficticios y reinicio | `GET /profiles` |
| Chat | Burbujas estudiante/agente, indicador «Rumbo está pensando…», bloqueo de envíos duplicados, autoscroll, errores amables | `POST /session`, `POST /chat` |
| Pregunta pendiente | Texto de la pregunta del motor y un botón por cada opción real | `pregunta_pendiente.opciones` |
| Tarjetas | Nombre, tipo, área, afinidad + barra, intereses coincidentes, duración, pensión referencial, viabilidad, insignia «Alternativa para explorar», acciones | `recomendaciones` |
| Mi perfil | Intereses, fortalezas, preferencias, presupuesto, preocupación declarada, carreras exploradas y preguntas respondidas | `estado.perfil` |
| Comparar | 2–3 carreras como **tarjetas comparativas** en el panel (tipo, duración, costos, viabilidad, requisitos, salidas) y botón **Ver comparación amplia** que abre un diálogo de hasta 1120 px con la tabla completa; en móvil, solo tarjetas | `POST /compare`, `POST /simulate-budget` |
| Modo jurado | Proveedor, modelo, latencia, tokens, herramientas, modo/flujo, pregunta adaptativa y respaldo | `GET /health`, `POST /chat` |

Detalles de producto implementados:

- **Las tarjetas respetan el orden del motor.** La interfaz no reordena ni
  recalcula nada; solo pinta `recomendaciones` en el orden recibido.
- La afinidad se rotula «Afinidad relativa (0–100)» y nunca como porcentaje de
  éxito. La viabilidad económica es una fila aparte.
- Los intereses coincidentes, la duración y las pensiones se muestran en la
  tarjeta; la **burbuja del chat no repite esas cifras** (cuando la respuesta es
  estructurada se oculta el bloque «Datos oficiales del catálogo…» y los códigos
  internos `(C28)` se filtran antes de pintar).
- Un costo mínimo 0 se escribe «0 referencial, no es gratuidad».
- El simulador de presupuesto vuelve a comparar tras `POST /simulate-budget` y
  muestra «la afinidad se mantiene igual», con las cifras de la API.
- **Lenguaje para el estudiante**: «información insuficiente» se sustituye por
  qué falta («Falta saber cuánto puedes pagar al mes»); «evidencia de intereses
  fuerte» por «Coincide con varios de tus intereses»; la afinidad se explica
  siempre como relativa (0–100), nunca como probabilidad de éxito.
- **Tipo de programa**: se decide con `tipo_normalizado` del motor (o con
  `Career.es_tecnico`); si el catálogo no distingue el tipo se escribe «Tipo no
  registrado», nunca «Universitario» por defecto.
- **Comparador legible**: el panel derecho no pinta una tabla que se corta; pinta
  tarjetas y ofrece la tabla completa en el diálogo `#dialogo-comparar`. Los
  requisitos y salidas que falten en `/compare` se leen de `GET /careers` (misma
  fuente verificada), sin inventar datos.
- **Barras de desplazamiento y contraste**: `scrollbar-color` y
  `::-webkit-scrollbar-*` siguen las variables del tema; en oscuro los botones
  secundarios y mini suben de contraste.

### 2.1 Registro del estudiante y registro del jurado

La misma respuesta del backend se pinta de dos formas distintas:

| Texto | Dónde se ve |
|---|---|
| Mensaje del modelo, pregunta pendiente, tarjetas, avisos en lenguaje natural | Chat del estudiante |
| «Nota del sistema: …», `modo`, `flujo`, calidad, tokens, latencia, ganancia de información | Modo jurado |

`app.js` separa el texto con `separarNotas()`: los párrafos que empiezan por
«Nota del sistema» **no** se pintan en la burbuja; se guardan en
`estado.notasTecnicas` y aparecen en el bloque «Notas del sistema (ocultas al
estudiante)» del modo jurado. Además, `respuesta` conserva la nota íntegra para
que sea auditable desde `/docs` y en los informes.

El aviso que sí lee el estudiante se redacta con `avisoParaEstudiante()` a
partir de los datos estructurados (`es_alternativa_exploratoria`,
`nota_verificacion`), nunca copiando el texto técnico. Así se mantienen las
advertencias que afectan a la decisión (evidencia insuficiente, cifras del
motor) sin jerga interna. La regla de CSS `.burbuja .nota-sistema` es una red de
seguridad adicional. Se comprueba en `tests/test_estudiante_vs_jurado.py`.

### 2.2 Cómo se leen los intereses del estudiante

`recommender/adaptive_questions.py` reconoce, además de la etiqueta literal del
catálogo, un léxico acotado de formas naturales (`VARIANTES_INTERES`):

- «Me gustaría aprender a programar» → `programar`
- «Me llama la atención la programación» → `programar`
- «Quiero dedicarme a crear aplicaciones» → `crear aplicaciones`
- «Me gusta diseñar páginas» → `diseño`
- «Me interesa aprender sobre computadoras» → `tecnología`
- «Disfruto resolver problemas matemáticos» → `resolver problemas`, `números`

El léxico **no cambia ninguna fórmula**: solo traduce palabras a las etiquetas
que ya usa el motor. Tres salvaguardas:

1. **Negaciones.** «No me gusta programar» no registra nada, y una negación solo
   afecta a su propia cláusula («no me gusta programar, pero sí diseñar» deja
   `diseño`).
2. **Dudas.** «No sé si programar o armar redes» no declara intereses: se guardan
   como `intereses_inferidos_pendientes`, que **no puntúan**, y el panel «Mi
   perfil» los muestra como «Por confirmar».
3. **Consultas.** Una pregunta («¿qué carreras hay con matemática?») nunca se
   interpreta como respuesta a la pregunta pendiente.

Se comprueba en `tests/test_intereses_naturales.py`.

## 3. Sesión y estado en el navegador

| Clave | Dónde | Para qué |
|---|---|---|
| `rumbo.sesion` | `localStorage` | `session_id` aleatorio (`crypto.randomUUID`), se conserva al navegar y recargar |
| `rumbo.perfil` | `localStorage` | Perfil de demo elegido (P01…P10) |
| `rumbo.historial` | `sessionStorage` | Últimos 40 mensajes para repintar la conversación tras recargar |
| `rumbo.exploradas` | `sessionStorage` | Fichas abiertas en esta sesión |
| `rumbo.tema` | `localStorage` | Modo claro/oscuro |
| `rumbo.codigo` | `sessionStorage` | Código de acceso de la demo (si está activo); nunca se escribe en el HTML |

Si el backend reinicia y la sesión ya no existe (`404`), la interfaz crea una
sesión nueva y reintenta el mensaje una sola vez, avisando al estudiante. La
interfaz **no inventa** estado: el perfil, las tarjetas y la pregunta pendiente
siempre vienen de `GET /session/{id}` o de `POST /chat`.

## 4. Preguntas adaptativas en lenguaje natural

La pregunta la redacta el motor (`siguiente_pregunta`); el LLM no la inventa.
La interfaz muestra `pregunta_pendiente.pregunta` y un botón por cada opción de
`pregunta_pendiente.opciones`; al pulsar, envía **el texto de la opción** como
mensaje normal del siguiente `/chat`.

- El backend interpreta la respuesta de forma determinista (`apply_answer`), así
  que la intención estadística y el identificador (`interes:…`,
  `preferencia:…`, `presupuesto:rango`) se conservan aunque la pregunta se
  reformule.
- El estudiante puede escribir libremente: si el texto **no** es una respuesta
  (por ejemplo «¿cuánto cuesta C28?»), la pregunta **no se consume** ni se
  registra como «no sé»; se atiende la consulta y la pregunta sigue disponible.
  Se comprueba en `tests/test_pregunta_no_consumida.py`.
- La ganancia heurística de información (`ganancia_informacion_bits`) solo se
  muestra en el modo jurado: no es una probabilidad de vocación.

## 5. Modo jurado

Panel plegable y oculto por defecto (botón «Modo jurado»). Todos los valores
salen de la API:

| Grupo | Origen |
|---|---|
| Proveedor, modelo, endpoint, clave configurada, SSL, catálogo | `GET /health` |
| Modo (`llm` / `determinista_*`), flujo, calidad, verificación | `POST /chat` |
| Latencia (`tiempos_ms`), tokens (`tokens`, `tokens_por_llamada`) | `POST /chat` |
| Herramientas ejecutadas y ofrecidas (`herramienta_llamadas`, `peticiones_llm`) | `POST /chat` |
| Pregunta adaptativa e identificador + ganancia | `pregunta_pendiente` |
| Respaldo (`error_llm`, `aviso_cuota`) | `POST /chat` |
| Notas del sistema que el chat no muestra | párrafos «Nota del sistema: …» de `respuesta` |

El panel **no** expone la clave: `api_key_configurada` es un booleano.

## 6. Seguridad

- **Sin claves en el navegador.** La clave del proveedor vive solo en `.env` del
  servidor; el JavaScript nunca la recibe. `tests/test_frontend.py` falla si
  aparece `gsk_`, `GROQ_API_KEY`, `LLM_API_KEY`, `api.groq.com`, `Authorization`
  o `Bearer` en los archivos del frontend.
- **XSS.** Todo el texto dinámico (mensajes del estudiante y del modelo) se
  inserta con `textContent`; no se usa `innerHTML` ni `insertAdjacentHTML`
  (verificado por prueba). Los enlaces externos del pie usan `rel="noopener"`.
- **SSL.** Las llamadas al proveedor mantienen la verificación TLS del backend
  (`GET /health` → `ssl.verificacion: activada`).
- **CORS restringible.** `RUMBO_CORS_ORIGINS="https://demo.example,http://localhost:3000"`
  limita los orígenes; sin la variable se mantiene `*` para la integración con
  el videojuego.
- **Acceso de demostración.** `RUMBO_DEMO_TOKEN="clave"` exige la cabecera
  `X-Rumbo-Token` en los endpoints de la API. `/`, `/static`, `/docs` y `/health`
  siguen públicos para que el jurado pueda entrar; el frontend pide el código y
  lo guarda solo en `sessionStorage`.
- **Menores.** El prototipo usa perfiles ficticios y evaluación con adultos. No
  se piden nombres, DNI, teléfonos ni datos de terceros, y la conversación no se
  persiste en disco (sesiones en memoria, tope 200).

## 7. Reutilizar la interfaz desde el videojuego

Tres opciones, de menor a mayor acoplamiento:

1. **Enlace o iframe** a `http://127.0.0.1:8000/` desde el menú del juego. Coste
   cero; útil para la demo del jurado.
2. **Reutilizar componentes**: copiar `frontend/styles.css` y las funciones
   `agregarMensaje`, `tarjetaNodo` y `renderizarPregunta` de `app.js` dentro del
   cliente del juego, apuntando a la misma API. No requieren frameworks.
3. **Consumir la API directamente** con el cliente de referencia de
   [`docs/integracion_videojuego.md`](integracion_videojuego.md) §4.

Reglas que el cliente debe respetar (valen para el juego y para cualquier UI):

- Las cifras salen **solo** de `recomendaciones` y de `estado.perfil`; nunca se
  leen del texto libre.
- `modo != "llm"` es una respuesta válida: mostrar `respuesta` y las tarjetas, y
  `aviso_cuota` como aviso, no como error.
- No reordenar las tarjetas ni recalcular afinidades.
- Si `pregunta_pendiente` existe, ofrecer sus `opciones` como botones y aceptar
  texto libre.

## 8. Limitaciones conocidas y verificación real

### 8.1 Verificación en un navegador de verdad

La fase anterior se validó solo con pruebas HTTP y de contrato, y así pasó un
fallo que se veía en el navegador: `styles.css` tenía un bloque sin cerrar y la
mayoría de las reglas se descartaban. Ahora la comprobación se hace con **Chrome
headless real** mediante el protocolo DevTools:

```powershell
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
python scripts/qa_navegador.py --capturas   # informe + PNG en reports/results/qa_visual/
```

`scripts/qa_navegador.py` no necesita dependencias: arranca Chrome (o Edge) con
`--headless=new --remote-debugging-port`, habla CDP por WebSocket con un cliente
mínimo incluido y mide estilos computados, escribe un mensaje real en el chat,
cambia el tema, abre el modo jurado y cambia a 390×844.

Última corrida (Chrome headless real, 1440×1000 y 390×844):

| Comprobación | Medición |
|---|---|
| Hoja de estilos aplicada | `styles.css` cargada, **265** reglas en `document.styleSheets` |
| Cabecera | `position: sticky`, marca con degradado índigo→violeta |
| Botón principal | radio `999px`, degradado índigo→violeta→turquesa |
| Rejilla chat/panel | 812 px + 420 px, panel a la derecha (`x = 926`), **misma altura** (810 px ambos) |
| Compositor | textarea 708×54 px, radio 18 px, botón 54 px |
| Conversación | 5 burbujas (2 estudiante / 3 rumbo), 3 tarjetas, barra de afinidad 8 px, sin notas del sistema ni ids `(C28)` |
| Presupuesto en el chat | «destino aprox 200 soles» → perfil **S/ 200 al mes**; C30 «No llega al mínimo referencial (S/ 350 al mes)»; duración «3 años» |
| Etiquetas al estudiante | «Coincide con varios de tus intereses»; sin «información insuficiente» ni «evidencia fuerte» |
| Comparador en el panel | 2 tarjetas, tipo **Técnico** en C30/C28, requisitos y salidas del catálogo, **sin** «sin dato», sin tabla cortada |
| Comparación amplia | diálogo abierto de **1120 px** con tabla de 9 filas y `Tipo = Técnico` en ambas columnas |
| Modo oscuro | `data-tema="oscuro"`, fondo `rgb(11, 15, 30)`, texto `rgb(241, 243, 252)`, scrollbar `rgb(65, 76, 128)` sobre `rgb(16, 21, 42)`, botón secundario claro |
| Modo jurado | 9 bloques, incluye «Notas del sistema (ocultas al estudiante)» y «Verificación y ajustes del turno» |
| Móvil 390×844 | sin desborde horizontal, panel debajo del chat, compositor visible |

### 8.2 Prueba real con Groq

Dos turnos con `openai/gpt-oss-120b` (clave en `.env`, SSL activada):

- «Me gustaría aprender a programar» → `modo: llm`, intereses
  `["programar"]`, 1 659 ms, 1 396 tokens, C30/C03/C27 como tarjetas.
- «¿Cuánto cuesta C28?» → `modo: llm`, 1 989 ms, 3 082 tokens; la consulta
  **no** consumió la pregunta pendiente.

Limitación observada en esa corrida: el modelo puede redactar la prosa con
huecos («entre y mensuales») aunque la tarjeta lleve las cifras correctas. La
verificación automática no lo marcó como grave porque no inventa un número; la
interfaz muestra igualmente la ficha con los datos del motor.

### 8.2.1 Corrida de esta ronda (`qwen/qwen3.8-27b` en Groq)

Dos turnos con el proveedor real (`LLM_PROVIDER=openai`, SSL del sistema):

- «Me gustan las computadoras, el diseño y programar» → `modo: llm`, 1 llamada,
  1 951 ms, 1 950 tokens, intereses `["diseño", "programar"]`; C30/C03/C27 con
  viabilidad «información insuficiente» (aún sin presupuesto).
- «mi presupuesto destino aprox 200 soles» → **S/ 200 registrados** por la vía
  determinista (`ajustes[]`, `origen: texto_estudiante`), 1 llamada, 2 557 ms,
  2 471 tokens. C30 y C03 pasan a «presupuesto inferior al mínimo referencial» y
  C27 a «parcialmente cubierto». La afinidad no cambia, no se muestra «Nota del
  sistema» y no hay llamadas extra al modelo.

El primer intento se lanzó con `LLM_PROVIDER=mock` heredado del entorno y se
descartó: devolvía el texto del mock. La comprobación se repitió con el
proveedor real antes de dar estas cifras por válidas.

### 8.3 Otras limitaciones

- Las sesiones viven en memoria: reiniciar el backend invalida los
  `session_id` (la interfaz lo detecta y reinicia la conversación).
- El modo oscuro no se probó con un lector de pantalla real; sí con contraste
  calculado y navegación por teclado.
- No hay autenticación de usuarios: el código de demostración es una barrera de
  acceso compartida, no un sistema de cuentas.
- Las capturas y el informe de la última corrida quedan en
  `reports/results/qa_visual/` (`navegador.json` + ocho PNG) y se regeneran con
  `python scripts/qa_navegador.py --capturas`.

