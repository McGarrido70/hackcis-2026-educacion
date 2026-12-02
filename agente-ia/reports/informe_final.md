# Informe final — prototipo congelado (UNI 2026)

Fecha de cierre: **2026-12-02** (UTC). Alcance: auditoría, verificación e
integración de la fase 4 sobre el prototipo existente, **sin algoritmos nuevos
ni cambios de arquitectura**.

Artefactos de esta fase:

| Archivo | Contenido |
|---|---|
| `reports/informe_final.md` | este informe |
| `reports/results/verificaciones_finales.json` / `.csv` | tareas 1, 3 y 4 con traza paso a paso |
| `reports/results/flujos_multiturno_postfix.json` | tarea 6: 3 flujos, 10 turnos, LLM real |
| `reports/results/latencia_interactiva.json` | tarea 7: latencia total vs espera de cuota |
| `reports/results/llm_bench_matriz_postfix_tecnico.json` / `.csv` | tarea 5: regresión post-`es_tecnico` |
| `reports/results/llm_bench_matriz_prefix_tecnico.json` / `.csv` | tarea 5: benchmark anterior (congelado) |
| `docs/integracion_videojuego.md` | tarea 8: configuración para el equipo del juego |
| `docs/CONGELAMIENTO.md` | congelamiento y qué puede tocarse |
| `reports/results/pytest.txt` | corrida final de pruebas |
| `reports/auditoria_estadistica.md` §11 | detalle técnico de las tareas 1–4 |

---

## 1. Estado final en una página

- **Pruebas**: 182 aprobadas, 0 fallidas en la corrida de congelamiento
  (`python -m pytest -q`, 54.70 s); **209** tras añadir la fase de interfaz
  (§13), sin retirar ni relajar ninguna de las 182. El número **vigente** es
  **311** (182 + 27 de interfaz + 30 de la corrección visual + 31 del
  verificador/comparador + 16 de la auditoría de entrega + 24 de la integridad
  del perfil; ver `docs/CONGELAMIENTO.md` §1 y `reports/results/pytest.txt`).
- **Producto**: motor determinista (40 carreras, 10 perfiles de demo) + agente
  con LLM que solo elige herramientas y redacta; toda cifra sale del motor.
- **Defectos corregidos antes de congelar (auditoría independiente)**: cuatro, de
  interpretación y de declaración de dependencias, no de algoritmo (§3.5). No se
  añadió ninguna funcionalidad ni se cambió ningún peso, umbral ni fórmula.
- **Números que se pueden defender**: ver §9 (medidos) y §10 (trazabilidad).
- **Números que NO se pueden defender**: "26.70 bits de ganancia" (§3.1),
  cualquier accuracy predictiva, cualquier concordancia humana (§11).

---

## 2. Instalar, iniciar y demostrar (comandos exactos)

Requisitos: Windows 10/11 (probado con PowerShell), Python 3.11+ (probado con
3.14), sin dependencias de sistema.

### 2.1 Instalar

```powershell
cd "AGENTE IA"
python -m pip install -r requirements.txt
python -m pytest -q                     # 311 passed (ver §7)
```

### 2.2 Demo sin claves (modo declarado simulado)

```powershell
$env:LLM_PROVIDER='mock'
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
# en otra terminal:
python scripts/demo_contrato.py         # flujo HTTP completo + JSON de evidencia
```

`mock` **no es un LLM**: sirve para mostrar el contrato y para tests. En la demo
hay que anunciarlo como simulación.

### 2.3 Demo con LLM real (Groq, cuenta gratuita)

```powershell
$env:LLM_PROVIDER='openai'
$env:LLM_BASE_URL='https://api.groq.com/openai/v1'
$env:LLM_MODEL='openai/gpt-oss-120b'
$env:LLM_API_KEY=$env:GROQ_API_KEY        # o pegar GROQ_API_KEY en .env (ignorado por git)
python scripts/groq_check.py --live       # valida el adaptador y el contrato de herramientas
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
```

### 2.4 Recorrido de 5 minutos ante el jurado

```powershell
curl.exe http://127.0.0.1:8000/health
# 1) sesión
curl.exe -X POST http://127.0.0.1:8000/session -H "Content-Type: application/json" -d '{"profile_id":"P01"}'
# 2) turno conversacional (usar el session_id devuelto)
curl.exe -X POST http://127.0.0.1:8000/chat -H "Content-Type: application/json" -d '{"session_id":"<id>","message":"Me gustan las computadoras, no se si programar o armar redes"}'
# 3) evento del juego
curl.exe -X POST http://127.0.0.1:8000/game-event -H "Content-Type: application/json" -d '{"session_id":"<id>","intereses":["programar"]}'
```

Guía paso a paso con resultados esperados: `docs/demo.md`.
Interfaz interactiva de la API: `http://127.0.0.1:8000/docs`.

### 2.5 Reproducir los experimentos

```powershell
python scripts/verificaciones_finales.py     # tareas 1, 3 y 4 (sin red)
python scripts/auditoria_estadistica.py
python scripts/ablacion.py
python scripts/monte_carlo.py                # 10 000 sims × 3 κ × 10 perfiles
python scripts/pareto.py
python scripts/preguntas_adaptativas.py
python scripts/validacion_humana.py          # plantilla vacía (no inventa valoraciones)
python scripts/traza_autonomia.py
python scripts/flujos_multiturno.py --pause 45 --pause-turno 20   # gasta cuota
python scripts/bench_matrix.py --provider groq --model qwen/qwen3.8-27b --reps 1 --pause 15
python -m pytest -q                          # 311 pruebas
```

### 2.5 Interfaz web (fase de experiencia de usuario)

```powershell
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
# Estudiante:      http://127.0.0.1:8000/
# Desarrolladores: http://127.0.0.1:8000/docs
python -m pytest -q tests/test_frontend.py tests/test_pregunta_no_consumida.py tests/test_persona_rumbo.py
```

La interfaz (`frontend/`, sin dependencias ni CDN) consume los endpoints reales:
bienvenida con perfiles ficticios, chat con las opciones de la pregunta
adaptativa, tarjetas del motor, panel de perfil, comparación con simulador de
presupuesto y «modo jurado» plegable. Detalle: `docs/frontend.md` y §13.

---

## 3. Las cuatro verificaciones de contenido del jurado

Detalle completo, con tablas y trazas: `reports/auditoria_estadistica.md` §11 y
`reports/results/verificaciones_finales.json`.

### 3.1 Ganancia esperada 26.70 bits vs realizada 0.19 bits

**Respuesta corta: no son comparables y el informe anterior no debió ponerlas en
la misma frase.** Las fórmulas son correctas (6/6 comprobaciones manuales); lo
que falla es la comparabilidad. El replay reproduce las 99 filas publicadas con
**0 discrepancias**.

| Causa | Evidencia |
|---|---|
| Miden objetos distintos: "qué carrera" vs "cuántas candidatas quedan" | 32/35 pasos no cambian el número de candidatas; 2 lo bajan, 1 lo sube |
| Aceptar intereses puede **ampliar** el conjunto elegible | Δ candidatas total **+6** (P01: 15 → 23); cambio firmado de entropía **−0.42 bits** |
| La ganancia esperada **no es aditiva** (prior uniforme nuevo por pregunta) | 26.70 bits vs **techo de filtro medido 16.80 bits** = **1.59×** |
| El "no sé" cobra esperanza y no paga realidad | `no_se`: 21.27 bits esperados → **0.00** realizados |
| El beneficio está en el orden, no en el filtrado | margen top-1/top-2 **+16.09** puntos; 2/10 top-3 distintos |
| El cambio de entropía se recorta en 0 y pierde el signo | Total firmado **−0.4241 bits** (1 de 35 pasos negativo) frente a 0.1926 recortados |

Qué se dice en la presentación: **"la heurística puntúa cada pregunta con hasta
3 bits sobre las 8 mejores candidatas; el efecto medido es +16.09 puntos de
margen y 2/10 cambios de top-3 en escenarios sintéticos; no se reporta como
información acumulada"**. Los 26.70 bits se presentan como **suma de
heurísticas**, nunca como ganancia obtenida.

### 3.2 Las cinco recomendaciones con evidencia débil

Están identificadas en tres capas y con prueba automática:

| Capa | Cómo |
|---|---|
| JSON | `es_alternativa_exploratoria: true` en cada tarjeta (motor, `/chat` y `estado`) |
| Texto del agente | marca «alternativa exploratoria» en la lista + **nota del sistema** escrita por el backend |
| Prueba | `tests/test_evidencia_exploratoria.py` (5 pruebas; 5/30 tarjetas en P04, P08, P10) |

Verificado además con LLM real: en P08 y P10 la nota aparece en la respuesta; en
el turno de P08 donde el propio modelo ya las llamó "alternativas exploratorias",
la nota se omite para no duplicar.

### 3.3 P02 y P06 sin candidatas en costo mínimo

**No es un error de cálculo.** 33 de las 40 carreras tienen `costo_min = 0` **y
`costo_max > 0`**: es un mínimo **no registrado**, no gratuidad. En P02 las
**13/13** elegibles caen en ese grupo; en P06 las **12/12**. El escenario
principal excluye del eje de costo a esas carreras, así que la frontera queda
vacía por construcción. Los escenarios alternativos sí tienen frontera:

| Perfil | Frontera `costo_max` | Frontera `costo_min_literal` |
|---|---|---|
| P02 | C12 (S/ 1800), C34 (S/ 700) | solo C12 (las 13 quedan "gratis") |
| P06 | C32 (S/ 1100), C29 (S/ 700) | solo C32 |

Acción recomendada al patrocinador: registrar la pensión mínima de las 33
carreras. El código no debe imputar el 0.

### 3.4 Programas técnicos tras corregir `es_tecnico`

**14/40** programas técnicos (C27–C40) y 26/40 carreras universitarias, que
coincide **exactamente** con la columna `tipo` del catálogo. El defecto queda
reproducido en una línea: `"tecnico" in normalize("Programa técnico")` es
`False`; con `normalize_ascii` es `True`. Efecto medido en P06 (prefiere
técnico): el componente de preferencias vale **1.0** en C27 y **0.0** en C01.

### 3.5 Los cuatro defectos de la auditoría independiente (corregidos antes de congelar)

| # | Defecto | Antes | Ahora | Prueba |
|---|---|---|---|---|
| 1 | Lectura del presupuesto | `"800,50"` → **80050**; `"S/ 1.200"` → **1.2**; un techo se registraba como monto exacto | `800.5`, `1200.0`; `parse_budget_answer_detallado` devuelve `tipo_limite` (`exacto`/`inferior`/`superior`/`rango`), cotas y una nota distinta para cada caso | `tests/test_parseo_presupuesto.py` (20) |
| 2 | Preocupación leída como preferencia | `parse_preferences` concatenaba `preferencia + preocupacion`: en P01 «que la universidad sea muy cara» activaba la preferencia universitaria y el 10 % del puntaje castigaba a las técnicas | Solo `preferencia` activa preferencias que puntúan; `preocupacion` alimenta banderas de contexto que no puntúan. P01: top-3 **C28, C27, C30**; margen 0.23 → **0.91**; 0 empates | `tests/test_preferencia_vs_preocupacion.py` (7) |
| 3 | Dependencias no declaradas | `analysis/graficos.py` importa `matplotlib` y `recommender/preprocessing.py` importa `pandas`, ninguno en `requirements.txt`: las figuras no se reproducían en un entorno limpio | `requirements.txt` declara `matplotlib>=3.8` y `pandas>=2.1`; prueba que verifica que todo import de terceros esté declarado | `tests/test_dependencias.py` (3) |
| 4 | Cambio de entropía recortado en 0 | Un paso que **ampliaba** el conjunto de candidatas se reportaba como 0.00 bits y el signo se perdía | Columna firmada `cambio_entropia_candidatas_bits` en CSV, JSON y agregados; total `afin` **−0.4241 bits** (P01, paso 5: 15 → 23) | `tests/test_entropia_firmada.py` (3) |

Ninguno de los cuatro cambios toca pesos, umbrales, fórmulas de afinidad ni
prompts; no se añadió funcionalidad. Los artefactos anteriores quedan en
`reports/results/historial/pref_fix/` y los informes §3.1, §4.2, §6.2 y §11.1,
las tablas de Pareto/Monte Carlo y las figuras se regeneraron con esta build
(`reports/results/pytest.txt` mostraba **182 passed** en ese momento; la corrida
vigente del proyecto está en el mismo archivo con **311 passed**, §7).

Humo HTTP sobre la build congelada (proveedor `mock`, `TestClient`):
`GET /health` → 200 con `version: 1.0.0`; `POST /session` → 200 con
`session_id`; `POST /chat` → 200 con **C28 74.1311 / C27 73.2207 / C30 66.0824**,
`es_alternativa_exploratoria` en las tres tarjetas, `pregunta_pendiente` y
`aviso_cuota` presente en el contrato. El parseo del presupuesto se comprueba en
`tests/test_parseo_presupuesto.py`, no por HTTP, porque los perfiles de demo ya
traen presupuesto cargado.

---

## 4. Otras tres verificaciones del jurado

### 4.1 Regresión de Qwen por Groq después de la corrección

Banco de 8 casos, mismo modelo (`qwen/qwen3.8-27b`), archivos separados
(`*_prefix_tecnico` y `*_postfix_tecnico`):

| Métrica | Antes | Después |
|---|---|---|
| Éxito nativo | 7/8 | **7/8** |
| Éxito final | 8/8 | **8/8** |
| Tarjetas fieles al catálogo | 8/8 | **8/8** |
| Latencia mediana | 2.45 s | **2.40 s** |
| Tokens totales | 19 114 | **19 172** |
| Calidad aceptable del mensaje | 6/8 | 4/8 |

Cambio de tarjetas en esa medición: en P01 la técnica C27 salió del top-3 al
corregir `es_tecnico` (C28, C27, C02 → C28, C02, C01). **Ojo**: ese efecto se
revirtió con la corrección §3.5, porque el texto que entonces se leía como
"prefiere universidad" era en realidad la **preocupación** «que la universidad
sea muy cara». Con la build congelada, P01 tiene top-3 **C28, C27, C30**
(`pareto_resumen.json`, `api_flow_demo.json`). Honestidad sobre dos cifras:
(a) el p95 previo de 59.27 s fue **espera de cuota**, no lentitud (los mismos
casos ahora tardan 5 s); (b) la caída de "calidad aceptable" es **variabilidad
del texto del modelo** (la calidad se mide antes de que el backend añada su
nota; `agent.py:1190`), no un efecto del cambio de código.

### 4.2 Flujos de varios turnos con LLM real (P01, P08, P10)

`reports/results/flujos_multiturno_postfix.json` — 3 conversaciones, 10 turnos,
modelo `openai/gpt-oss-120b`, modo interactivo. Resumen por turno:

| Perfil | Turno | Modo | Herramientas | Cambio efectivo del perfil | Pregunta adaptativa | Tarjetas |
|---|---|---|---|---|---|---|
| P01 | 1 | `llm`/rápido | actualizar_perfil, recomendar, siguiente, presentar | +`armar cosas`, +`redes` | `interes:crear aplicaciones` | C28, C02, C01 (fuerte) |
| P01 | 2 | `llm`/rápido | actualizar_perfil, recomendar, siguiente, presentar | +`crear aplicaciones` | `interes:datos` | C28, C03, C27 |
| P01 | 3 | `determinista_sin_texto` | — | marca `interes:datos` como preguntada | `interes:investigar` | C28, C03, C27 |
| P08 | 1 | `llm`/rápido | actualizar_perfil, recomendar, siguiente, presentar | +`dibujar` | `interes:ayudar a personas` | C21 (fuerte), C24 y C13 (**exploratorias**) |
| P08 | 2 | `llm`/rápido | recomendar, siguiente, presentar | descarta `ayudar a personas` | `interes:investigar` | C21, C24, C13 |
| P08 | 3 | `llm`/bucle | **consultar_carrera** (C21) | marca `interes:investigar` | — | C21, C24, C13 |
| P10 | 1 | `llm`/bucle | siguiente, presentar | sin cambios | `interes:diseño` | C30, C22, C35 (**las 3 exploratorias**) |
| P10 | 2 | `determinista_por_cuota` | recomendar | +`diseño` | `interes:creatividad` | C30, C26, C25 |
| P10 | 3 | `determinista_por_cuota` | recomendar | +`creatividad` | `interes:construcción` | C26, C30, C22 |
| P10 | 4 | `llm`/rápido | recomendar, siguiente, presentar | marca `interes:construcción` | `interes:dibujar` | C26, C30, C22 |

> Medición real del 01/12/2026, **build previa** al arreglo §3.5. Los modos, las
> herramientas y las latencias no dependen del orden de las tarjetas; las
> tarjetas de P01 sí: con la build congelada el primer turno entrega
> **C28 74.13, C27 73.22, C30 66.08** (`api_flow_demo.json`, regenerado con el
> mismo escenario). P08 y P10 no cambian.

Lectura:

1. **7/10 turnos los cerró el LLM**; 1 turno el modelo no devolvió texto
   utilizable (`determinista_sin_texto`) y 2 cayeron en respaldo por cuota
   (`determinista_por_cuota`). En los tres casos el flujo **no se rompió**: las
   tarjetas son del motor y el perfil se actualizó igual.
2. **Las modificaciones del perfil son las declaradas por el estudiante**: solo
   se añaden etiquetas que aparecen en su mensaje o que confirma al responder la
   pregunta pendiente; no se inventan intereses ni presupuesto.
3. **La pregunta adaptativa se mantiene** y cambia con las respuestas
   (`crear aplicaciones` → `datos` → `investigar`; `diseño` → `creatividad` →
   `construcción` → `dibujar`).
4. **Las tarjetas exploratorias se rotulan** en P08 y P10 y la nota del sistema
   aparece cuando corresponde.

### 4.3 Latencia total del modo interactivo (y el malentendido de los 8 s)

`reports/results/latencia_interactiva.json` (10 turnos, Groq, `gpt-oss-120b`):

| Medida | Valor |
|---|---|
| Latencia total (reloj de pared) | mediana **1.476 s**, mínimo 0.424 s, **máximo 4.227 s** |
| Latencia dentro del LLM | mediana **1.114 s**, máximo 1.520 s |
| Espera por cuota | **0.000 s** en los 10 turnos |
| Tope interactivo vigente | **8.0 s** (`limite_cuota_s.activo_s`) |
| Timeout por llamada | 120 s (`LLM_TIMEOUT`) |

**Los 8 s no son un tope de latencia total.** Son el techo de la *espera por
cuota*: si el proveedor responde 429 y su reinicio está a más de 8 s, el turno
se contesta con el motor en ~0.4 s (medido en P10, turnos 2 y 3) en lugar de
dejar la pantalla bloqueada. La latencia total está acotada por el timeout de
cada llamada (120 s) y por el número de llamadas del turno (1 en flujo rápido),
no por los 8 s.

---

## 5. Integración con el videojuego (sin tocar su código)

Guía completa: **`docs/integracion_videojuego.md`**. Resumen de lo que queda
preparado:

| Pieza | Estado |
|---|---|
| Backend escuchando en `127.0.0.1:8000` con CORS `*` | listo, sin cambios |
| Contrato HTTP de 14 endpoints | documentado en `docs/api_contract.md` |
| Campos que el juego debe leer (`recomendaciones`, `pregunta_pendiente`, `modo`, `aviso_cuota`, `es_alternativa_exploratoria`) | documentados |
| Cliente JavaScript de referencia (fetch, sin dependencias) | en la guía §4 |
| Checklist de aceptación de 5 pasos | en la guía §5 |
| Ajustes de cuota para no bloquear la pantalla | `LLM_MODO_INTERACTIVO=1`, `LLM_QUOTA_MAX_WAIT_INTERACTIVO=8` |
| Timeout recomendado en el cliente | 30 s |

Lo único que el equipo del juego debe hacer en su repositorio es apuntar su capa
de red a la URL del backend y mapear cinco campos. **No se modificó ni un archivo
del videojuego**: en este repositorio no hay código del juego.

---

## 6. Higiene del repositorio (claves, `.env`, datos)

Comprobaciones ejecutadas el 2026-12-02 sobre todo el árbol (excluyendo solo el
propio `.env`, que se revisa aparte):

| Comprobación | Resultado |
|---|---|
| Patrones de claves (`gsk_…`, `sk-…`, `sk-ant-…`, `AKIA…`, `xoxb-…`) en archivos versionables | **0 coincidencias** |
| Correos electrónicos o teléfonos en el árbol | **0 coincidencias** |
| Archivos `.env*` presentes | `.env` (local, con claves reales) y `.env.example` (plantilla) |
| `.env` en `.gitignore` | **sí** (primera regla: `# Entornos y secretos` → `.env`) |
| Repositorio git | **no hay `.git`** en la carpeta entregada (nada fue commiteado) |
| Datos personales | los 10 perfiles son ficticios: `P01…P10` con edad, grado, ciudad e intereses; **sin nombres, DNI, correos ni teléfonos** |
| Salidas con credenciales | `groq_check.json` solo guarda `api_key_configurada: true/false`, nunca la clave |

Acciones tomadas: ninguna clave se escribió en código, informes ni resultados.
Si el equipo sube esto a un repositorio: **`.env` no debe subirse** (ya está
ignorado) y conviene rotar la clave usada en las pruebas porque estuvo en el
disco local durante el desarrollo.

---

## 7. Pruebas: corrida final

Corrida vigente (ronda de integridad del perfil, `reports/results/pytest.txt`):

```text
python -m pytest -q
311 passed, 1 warning in 89.12s
```

Corrida histórica del congelamiento v1.0.0 (§3.5), conservada como referencia:

```text
python -m pytest -q
182 passed, 1 warning in 54.70s
```

El único warning es de Starlette (`httpx` deprecado en `TestClient`), no del
proyecto. Las 182 pruebas cubren: motor y reproducción del baseline, agente y
herramientas, proveedores LLM y contrato, API HTTP, verificación de texto,
auditoría estadística (22), preguntas adaptativas, optimización de contexto,
**evidencia exploratoria (5)** y las **33 regresiones de los cuatro defectos de
la auditoría independiente** (§3.5): `test_parseo_presupuesto.py` (20),
`test_preferencia_vs_preocupacion.py` (7), `test_dependencias.py` (3) y
`test_entropia_firmada.py` (3).

Evidencia guardada: `reports/results/pytest.txt`.

Con la fase de interfaz (§13) la misma puerta pasó a **209 passed** (las 182
anteriores sin cambios + 27 nuevas). Las rondas posteriores documentadas en
`docs/CONGELAMIENTO.md` §8, §8.b, §9 y §11 añadieron 30, 31, 16 y 24 pruebas: el
número vigente es **311 passed**, sin retirar ni relajar ninguna anterior (en §9
se actualizó una sola expectativa, explicada allí). Los tiempos cambian entre
máquinas; lo que importa es el número de aprobadas y la ausencia de fallos.

---

## 8. Qué es medido, qué es simulado y qué es limitación

| Tipo | Qué entra aquí | De dónde sale |
|---|---|---|
| **Medido con LLM real** | modos, herramientas, tarjetas, latencias, tokens, calidad del texto, flujos de varios turnos | `groq_check.json`, `llm_bench_matriz*_tecnico.json`, `flujos_multiturno_postfix.json`, `latencia_interactiva.json`, `traza_autonomia_live.json` |
| **Medido sin LLM (motor determinista)** | afinidades, márgenes, Jaccard de top-3, candidatas, fronteras de Pareto, conteos del catálogo | `pareto.csv`, `ablacion.csv`, `auditoria_matematica.json`, `verificaciones_finales.json` |
| **Simulado y declarado** | 10 000 simulaciones de pesos (Dirichlet), 3 políticas sintéticas de respuesta a preguntas | `monte_carlo*.json/csv`, `preguntas_adaptativas*.csv`, campo `escenario: sintetico_declarado` |
| **Simulación de LLM (no es un LLM)** | todo lo corrido con `LLM_PROVIDER=mock` | `api_flow_demo.json`, `traza_autonomia_mock.json`; se anuncia como simulación |
| **Pendiente / no existe** | validación humana, accuracy predictiva, datos reales de estudiantes, videojuego conectado | `validacion_humana_concordancia.json` = `sin_valoraciones` |

Regla de redacción usada en todo el material: ningún resultado simulado se
presenta como medición, y ningún resultado medido se presenta como validación
externa.

---

## 9. Los cinco resultados más defendibles ante el jurado

### 9.1 Fidelidad de las cifras: el LLM nunca inventa números (medido)

- **Afirmación**: todas las cifras que ve el estudiante las calcula el motor;
  el modelo solo elige ids y redacta.
- **Evidencia**: 8/8 casos con tarjetas idénticas al motor en la regresión
  post-fix; 10/10 turnos de los flujos multi-turno con tarjetas del motor;
  `_verificar_texto` reemplaza el texto si contradice las tarjetas
  (`reports/results/llm_bench_matriz_postfix_tecnico.json` → `fidelidad_catalogo`;
  `tests/test_agent_chat.py`, `tests/test_verificacion_texto.py`).
- **Límite**: la fidelidad se comprueba contra el motor, no contra la realidad
  de las carreras.

### 9.2 Las preguntas adaptativas desempatan, no filtran (medido en escenarios sintéticos)

- **Afirmación**: con respuestas cooperativas el margen top-1/top-2 crece
  **+16.09 puntos** y 2 de 10 perfiles cambian el top-3; el número de candidatas
  no baja (incluso sube +6, con un cambio firmado de entropía de **−0.42 bits**).
- **Evidencia**: `preguntas_adaptativas_resumen.json`, `verificaciones_finales.json`,
  `reports/auditoria_estadistica.md` §6 y §11.1.
- **Límite**: respuestas sintéticas; la política `afin` es circular; no se mide
  comprensión ni satisfacción.

### 9.3 El sistema soporta cuota gratuita sin romperse (medido)

- **Afirmación**: con 429 del proveedor, el turno se responde con el motor en
  ~0.4 s, con las mismas tarjetas y aviso explícito; 7/10 turnos los cerró el
  LLM en los flujos finales.
- **Evidencia**: `flujos_multiturno_postfix.json` (2 respaldos por cuota, 1 por
  falta de texto, 7 nativos), `latencia_interactiva.json`,
  `tests/test_optimizacion_contexto.py`.
- **Límite**: depende del plan gratuito; las tasas varían con la cuota del día.

### 9.4 Las recomendaciones con evidencia débil están rotuladas (medido)

- **Afirmación**: 5 de las 30 tarjetas del top-3 se apoyan en coincidencia por
  grupo semántico y se publican como **alternativa exploratoria**, en el JSON y
  en el texto (nota del sistema escrita por el backend).
- **Evidencia**: `tests/test_evidencia_exploratoria.py`,
  `reports/results/evidencia_debil.csv`, flujos de P08 y P10.
- **Límite**: la etiqueta dice *por qué* la evidencia es débil, no cuánto.

### 9.5 El ranking es estable frente a los pesos (simulación declarada)

- **Afirmación**: con 10 000 simulaciones Dirichlet por perfil y concentración
  κ ∈ {50, 200, 1000}, el top-3 coincide con el ranking base en Jaccard medio
  **0.925 / 0.967 / 0.997** (el mínimo por perfil es 0.825 en κ = 50: P01, cuyo
  top-3 ahora está formado por tres programas técnicos de 3 años muy próximos).
- **Evidencia**: `monte_carlo_resumen.json` (semilla 20260101),
  `reports/figures/monte_carlo_estabilidad_por_perfil.png`.
- **Límite**: es robustez frente a **pesos**, no probabilidad de éxito
  profesional ni de admisión.

---

## 10. Trazabilidad: cada afirmación de la presentación y su respaldo

| # | Afirmación que se dice en la presentación | Archivo / experimento / prueba que la respalda |
|---|---|---|
| 1 | «40 carreras, 10 perfiles de demo, 14 programas técnicos» | `manantial-carreras.csv`, `manantial-perfiles.csv`, `verificaciones_finales.json → t4_programas_tecnicos` |
| 2 | «El motor es determinista y reproducible: misma entrada, mismo ranking» | `tests/test_m0_reproduction.py`, `tests/test_scoring_m2.py`, `scripts/compare_m0_m1.py` |
| 3 | «Todas las cifras las calcula el motor; el LLM solo redacta» | `fidelidad_catalogo: 8/8` en `llm_bench_matriz_postfix_tecnico.json`; `agent/agent.py` (verificación); `tests/test_verificacion_texto.py` |
| 4 | «Si el modelo contradice al motor, se reemplaza» | `modo: determinista_por_verificacion` en `api_flow_demo*.json`; `tests/test_agent_chat.py` |
| 5 | «Cada recomendación muestra su evidencia (fuerte / moderada / débil)» | `nivel_evidencia_intereses` en `reports/results/api_flow_demo.json`; `reports/results/evidencia_debil.csv` |
| 6 | «Las 5 recomendaciones débiles se marcan como alternativa exploratoria» | `tests/test_evidencia_exploratoria.py`; `reports/results/flujos_multiturno_postfix.json` (P08, P10) |
| 7 | «Las preguntas adaptativas suben el margen +16.09 puntos y cambian 2/10 top-3» | `preguntas_adaptativas_resumen.json`; `verificaciones_finales.json`; `reports/auditoria_estadistica.md` §6.2 y §11.1 |
| 8 | «La heurística de preguntas no se reporta como bits ganados» | `reports/auditoria_estadistica.md` §11.1; `verificaciones_finales.json → t1_brecha_ganancia` |
| 9 | «Sin similitud semántica la cobertura cae de 10/10 a 7/10» | `reports/results/ablacion.csv` (`ablacion_metadatos.json`) |
| 10 | «El top-3 es robusto a los pesos (Jaccard 0.925–0.997)» | `reports/results/monte_carlo_resumen.json` (semilla 20260101) |
| 11 | «La frontera de Pareto separa afinidad y costo; no reordena la afinidad» | `reports/results/pareto.csv`, `pareto_resumen.json`; `reports/auditoria_estadistica.md` §5 |
| 12 | «P02 y P06 no tienen frontera de costo mínimo porque el catálogo no registra ese dato» | `verificaciones_finales.json → t3_pareto_sin_candidatas` (33/40 sin mínimo) |
| 13 | «Con LLM real el agente usa herramientas y cierra el turno» | `llm_bench_matriz_postfix_tecnico.json` (7/8 nativo), `flujos_multiturno_postfix.json` (7/10) |
| 14 | «Con cuota agotada responde el motor, sin romper el flujo» | `flujos_multiturno_postfix.json` (P10 t2–t3), `aviso_cuota` en `docs/api_contract.md` |
| 15 | «La latencia interactiva es de ~1.5 s de mediana y no la limita el tope de 8 s» | `reports/results/latencia_interactiva.json` |
| 16 | «La API está lista para el videojuego» | `docs/api_contract.md`, `docs/integracion_videojuego.md`, `scripts/demo_contrato.py`, `backend/api.py` |
| 17 | «El proyecto pasa 311 pruebas» | `reports/results/pytest.txt`; `python -m pytest -q`. Las 182 del congelamiento v1.0.0 siguen incluidas (histórico en §7) |
| 18 | «No hay claves ni datos personales en el repositorio» | §6 de este informe; `.gitignore`; auditoría de patrones del 2026-12-02 |
| 19 | «La validación humana está preparada pero vacía» | `validacion_humana.csv` (40 filas = 20 ítems × 2 evaluadores, todas `pendiente`), `validacion_humana_concordancia.json` = `sin_valoraciones`, `reports/rubrica_validacion_humana.md` |

Regla para el jurado: si una diapositiva no está en esta tabla, **no se
presenta**.

---

## 11. Limitaciones y funcionalidades pendientes

### 11.1 Limitaciones medidas (no defectos ocultos)

| # | Limitación | Evidencia | Por qué quedó así |
|---|---|---|---|
| L1 | Un turno fuera de tema **consume** la pregunta adaptativa pendiente | `flujos_multiturno_postfix.json`: P01 t3 («¿Qué diferencia hay entre C28 y C02?») marca `interes:datos` como preguntada sin respuesta informativa | Corregirlo cambia el flujo y el contrato de `preguntas_realizadas`; queda documentado |
| L2 | `calidad_respuesta` marca `determinista_incompleto` al texto del motor que termina con la pregunta entre paréntesis | 3/10 turnos (`determinista_sin_texto`, 2 `determinista_por_cuota`) | Artefacto del verificador (busca `.`, `!`, `?` al final), no del texto visible |
| L3 | La calidad del mensaje del modelo varía entre corridas (4–6 de 8 aceptables) | `llm_bench_matriz_prefix_tecnico.json` vs `..._postfix_tecnico.json` | Variabilidad del proveedor con `temperature=0.2`; el respaldo cubre el caso |
| L4 | 33 de 40 carreras no tienen pensión mínima registrada | `verificaciones_finales.json → t3` | Depende del patrocinador; imputar el 0 sería inventar datos |
| L5 | Sin validación humana: κ y α implementados, cero valoraciones | `validacion_humana_concordancia.json` | No se inventan valoraciones (regla del jurado) |
| L6 | Sin accuracy predictiva posible | `reports/auditoria_estadistica.md` §10.3 | No existe variable de resultado observada |
| L7 | Una corrida por caso en los bancos con LLM | `llm_bench_matriz*.json` (`repeticiones: 1`) | Cuota gratuita; Monte Carlo sí es reproducible bit a bit |

### 11.2 Pendientes explícitos (no se presentan como hechos)

1. Corregir L1 (pregunta consumida por un turno fuera de tema).
2. Conectar el videojuego real y registrar una partida completa.
3. Validación humana con la rúbrica ya escrita (40 filas preparadas).
4. Recortar las descripciones de las 9 herramientas (−200/−300 tokens por
   llamada) y re-medir.
5. Registrar la pensión mínima faltante de 33 carreras en el catálogo.

---

## 12. Congelamiento del prototipo

A partir de esta fecha el prototipo queda **congelado** (detalle operativo en
`docs/CONGELAMIENTO.md`):

- **Versión**: `1.0.0` (la que informa `GET /health`).
- **Congelado**: `recommender/`, `agent/`, `backend/`, `analysis/`, `scripts/`,
  `tests/`, los artefactos de `reports/results/` y los pesos, umbrales y prompts.
- **Permitido**: corregir erratas de documentación, ajustar `.env` local, añadir
  notas de demo.
- **Prohibido sin re-auditoría**: tocar fórmulas, pesos (`Weights`), umbrales
  (`umbral_evidencia`, `MIN_GANANCIA_BITS`), prompts, esquemas de la API o los
  CSV del catálogo.
- **Puerta de regresión**: `python -m pytest -q` debe dar **311 passed**
  (182 del congelamiento + 27 de la fase de interfaz + 30 de la corrección
  visual + 31 del verificador/comparador + 16 de la auditoría de entrega + 24 de
  la integridad del perfil; ver `docs/CONGELAMIENTO.md` §1). Si da menos, se
  revierte el cambio.

---

## 13. Fase de interfaz web (autorizada, posterior al congelamiento)

Se añadió una interfaz propia del agente, independiente del videojuego, **sin
tocar pesos, umbrales, fórmulas ni esquemas**. Detalle operativo:
`docs/CONGELAMIENTO.md` §7; guía de uso: `docs/frontend.md`.

### 13.1 Qué se construyó

| Zona | Contenido |
|---|---|
| `frontend/` | `index.html`, `styles.css`, `app.js`, `favicon.svg`: bienvenida, chat, tarjetas, perfil, comparación, simulador y modo jurado. HTML/CSS/JS sin dependencias ni CDN |
| `backend/api.py` | `GET /` y `/static/*`; CORS configurable (`RUMBO_CORS_ORIGINS`) y acceso opcional (`RUMBO_DEMO_TOKEN` → cabecera `X-Rumbo-Token`) |
| `backend/schemas.py` | `HealthResponse.acceso_protegido` (campo aditivo) |
| Conversación | Una consulta paralela ya **no** consume la pregunta adaptativa ni se registra como «no sé» (`es_respuesta_a_pregunta`) |
| Respaldo | El texto determinista ya no repite nombres ni puntajes de las tarjetas; explica y devuelve la pregunta |
| Prompt | Personalidad (cercanía, autonomía, incertidumbre, ejemplos cotidianos) + regla de atender primero la consulta directa; se conservan FUENTE DE VERDAD y LÍMITES |

### 13.2 Resultados verificados

| Comprobación | Resultado |
|---|---|
| `python -m pytest -q` | **209 passed** en esta fase (1 warning de Starlette/httpx); el número vigente es **311** (`docs/CONGELAMIENTO.md` §1) |
| Pruebas nuevas | 27: `test_frontend.py` (14), `test_pregunta_no_consumida.py` (5), `test_persona_rumbo.py` (8) |
| `scripts/verificaciones_finales.py` | 26.699 / 0.1926 / **−0.4241** / 16.7996 bits; 14/40 técnicas; P02 13/13; P06 12/12; `discrepancias_csv = 0` |
| Turnos reales con Groq | `reports/results/ui_smoke_groq.json`: 2 turnos `modo: llm` (`rapido` 1 279 ms / `bucle` 2 159 ms desde el cliente), 1 403 y 3 194 tokens, tarjetas del motor |
| Presupuesto | `afinidad_modificada: false` y afinidades idénticas al recomparar |
| Frontend | Sin claves, sin `innerHTML`, sin CDN; `/docs` sigue disponible |
| System prompt | 502 → 761 tokens estimados (`reports/results/auditoria_tokens.json`) |

### 13.3 Lo que NO cambió

- Pesos `0.55/0.25/0.10/0.10`, `umbral_evidencia = 0.05`, `MIN_GANANCIA_BITS = 0.05`,
  `es_tecnico`, afinidad, viabilidad y política de preguntas.
- Las cifras estadísticas del §3 y del §9, y los artefactos históricos de
  `reports/results/` (los nuevos se añaden, no se sobrescriben).
- El contrato HTTP del videojuego: la interfaz no añade endpoints ni campos
  obligatorios.

### 13.4 Limitaciones de esta fase

- Las sesiones siguen en memoria; al reiniciar el backend la interfaz detecta el
  `404` y reinicia la conversación.
- No se pudo ejecutar un navegador headless en este entorno: la validación de la
  interfaz es por contrato HTTP, pruebas automatizadas y revisión del código
  (`esprima` valida la sintaxis de `app.js`).
- El código de acceso es una barrera compartida para la demo, no autenticación
  de usuarios.

