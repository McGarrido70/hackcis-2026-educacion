# Rumbo — agente vocacional explicable (HACK[CIS] UNI 2026)

Agente de orientación vocacional para estudiantes de secundaria en Perú,
construido sobre el catálogo **Manantial**. El principio del proyecto es simple:
**Python calcula, el LLM conversa**. Las carreras, puntajes, costos y
requisitos siempre salen del motor determinista; el modelo de lenguaje elige
herramientas y redacta.

## Qué hace

- Recomienda carreras con **afinidad relativa 0-100** (no probabilidad), con
  desglose por intereses, rendimiento académico, fortalezas y preferencias.
- Hace **preguntas adaptativas** con ganancia de información (entropía) para
  desempatar, y acepta "no sé" sin penalizar.
- Evalúa **viabilidad económica** en un eje aparte: la plata no cambia la
  afinidad, y un costo mínimo 0 se rotula "0 referencial".
- Marca **evidencia débil** cuando el interés solo coincide por sinónimos, y esas
  tarjetas se publican como **alternativa exploratoria** (`es_alternativa_exploratoria`
  en el JSON y una nota del sistema en el texto).
- Expone todo por HTTP (FastAPI) y degrada a un turno determinista si el modelo
  falla, tarda o responde basura.

## Estado del prototipo

**Congelado en la versión 1.0.0** (2026-12-02) el motor estadístico, la API y los
prompts de seguridad. Sobre esa base se añadió la **fase de interfaz web**
(`frontend/`, servida en `/`) y dos reglas de conversación: la pregunta
adaptativa no se consume con una consulta paralela y el respaldo no repite las
tarjetas. Qué se puede tocar y cómo comprobarlo:
[`docs/CONGELAMIENTO.md`](docs/CONGELAMIENTO.md) §7.

Después se aplicaron dos rondas autorizadas, ninguna con cambios de fórmula
(§8.b y §9 del mismo documento): la primera corrigió el verificador (la
respuesta se recompone en vez de mostrar un aviso), el presupuesto escrito en
lenguaje libre y el comparador; la **ronda de auditoría previa al despliegue**
corrigió la atribución de intereses que el estudiante no declaró, permitió
retirar un interés negado, conservó el límite económico expresado sin cifra (sin
inventar un monto), bloqueó el almacenamiento del nombre del colegio y detectó
montos incompletos en el texto del modelo.

Informe de cierre con comandos, resultados y tabla de trazabilidad:
[`reports/informe_final.md`](reports/informe_final.md).
Para conectar el videojuego: [`docs/integracion_videojuego.md`](docs/integracion_videojuego.md).

## Estructura

```
recommender/   motor: carga de CSV, similitud, afinidad, costos, preguntas
agent/         bucle del agente, proveedores LLM, sesiones, herramientas, prompts
backend/       API FastAPI (schemas + endpoints) y servicio de la interfaz web
frontend/      interfaz de Rumbo en HTML/CSS/JS sin dependencias (se sirve en /)
analysis/      auditoría estadística, ablación, Monte Carlo, Pareto, validación humana
scripts/       auditorías, comparación M0/M1, escenarios M2, EDA, benchmarks, demo HTTP
tests/         311 pruebas (motor, agente, proveedores, API, verificación, interfaz)
reports/       metodología, auditoría estadística, EDA, comparación de modelos, figuras
docs/          contrato HTTP, metodología matemática, interfaz y guion de demo
data/          catálogo Manantial (carreras, perfiles de demo)
```

## Instalación

```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env    # ajusta si usas otro proveedor
```

Requiere Python 3.11+. Para el modo local con modelo: tener
[Ollama](https://ollama.com) corriendo y `ollama pull qwen3:1.7b`.

## Configuración (`.env` o variables de entorno)

El proyecto lee `.env` de la raíz si existe (las variables de la shell tienen
prioridad). Nunca subas claves al repositorio: `.env` está en `.gitignore`.

| Variable | Valores | Default |
|---|---|---|
| `LLM_PROVIDER` | `mock`, `ollama`, `openai`, `anthropic` | `mock` |
| `LLM_MODEL` | nombre del modelo | `qwen3:1.7b` (ollama) / `gpt-4o-mini` |
| `LLM_BASE_URL` | endpoint del proveedor | el del proveedor |
| `LLM_API_KEY` | clave (no se usa en `ollama`) | vacío |
| `LLM_TIMEOUT` | segundos | `120` |
| `LLM_MAX_TOOL_CALLS` | iteraciones del bucle | `4` |
| `LLM_MAX_TOOL_EXECUTIONS` | herramientas ejecutadas por turno | `4` |
| `LLM_TEMPERATURE` | 0–2 | `0.2` |
| `LLM_MAX_TOKENS` | tope de salida | `512` |
| `LLM_HISTORY_MESSAGES` | mensajes de contexto | `6` |
| `LLM_MAX_TOOL_CHARS` | recorte de resultados al modelo | `2500` |
| `LLM_REASONING_EFFORT` | `low`/`medium`/`high` (modelos gpt-oss) | vacío |
| `LLM_RETRIES` | reintentos ante 429 / tool call inválido | `2` |
| `LLM_QUOTA_MAX_WAIT` | segundos máximos de espera cuando el proveedor responde 429 (techo de banco) | `20` |
| `LLM_QUOTA_MAX_WAIT_INTERACTIVO` | techo de espera en el chat; si la cuota no llega, se responde con el motor y se avisa | `8` |
| `LLM_MODO_INTERACTIVO` | `0` desactiva el tope interactivo (lo usan los benchmarks) | `1` |
| `LLM_FAST_PATH` | `0` desactiva el flujo rápido (1 llamada al LLM por turno) | `1` |
| `LLM_FORCE_TERMINAL_TOOL` | `0` desactiva forzar `presentar_respuesta` cuando queda una sola herramienta | `1` |
| `LLM_TOOL_SUBSET` | `0` envía siempre las 9 herramientas al modelo | `1` |
| `LLM_MAX_TOOLS_SENT` | tope de herramientas por llamada | `3` |
| `LLM_COMPACT_RESULTS` | `0` envía los resultados de herramientas completos | `1` |
| `LLM_SSL_SISTEMA` | `0` usa el almacén de Python en vez del SO (**nunca** desactiva la verificación) | `1` |

### SSL / certificados

`agent/http_client.py` inyecta el almacén de certificados del sistema
operativo con [`truststore`](https://truststore.readthedocs.io/) al importarse,
así que backend, adaptadores, benchmarks y scripts comparten la misma política:
**la verificación de certificados está siempre activa** (hay una prueba que
recorre `agent/` y `scripts/` para impedir `verify=False`). Sin `truststore`
el sistema sigue funcionando con el almacén de Python (`certifi`), pero en
equipos con antivirus o proxy que inspecciona TLS aparecerá
`CERTIFICATE_VERIFY_FAILED`; en ese caso instala `truststore` (está en
`requirements.txt`). El estado se expone en `GET /health` y en
`scripts/groq_check.py`.

### Groq (compatible OpenAI, plan gratuito)

```powershell
$env:LLM_PROVIDER='openai'
$env:LLM_BASE_URL='https://api.groq.com/openai/v1'
$env:LLM_MODEL='qwen/qwen3.8-27b'        # o openai/gpt-oss-120b, openai/gpt-oss-20b
$env:LLM_API_KEY=$env:GROQ_API_KEY       # gsk_... (console.groq.com/keys)
python scripts/groq_check.py             # valida el contrato sin red
python scripts/groq_check.py --live      # prueba real (requiere clave)
```

Los scripts cargan `.env` antes de leer credenciales, así que también sirve
pegar `GROQ_API_KEY=gsk_...` en `.env` (ignorado por git). Medición real de los
tres modelos, 8 casos cada uno: `qwen/qwen3.8-27b` 7/8 nativo y 1 796
tokens/turno; `openai/gpt-oss-120b` 6/8 y 2 451; `openai/gpt-oss-20b` 4/8 con 3
respaldos por verificación. Detalle en
[`reports/llm_comparison.md`](reports/llm_comparison.md).

`LLM_PROVIDER=mock` no necesita red ni claves: sirve para pruebas y para
mostrar el contrato completo de la API. **No es un LLM**: en la demo debe
anunciarse como simulación.


## Correr

```powershell
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
# Interfaz para el estudiante:  http://127.0.0.1:8000/
# API para desarrolladores:     http://127.0.0.1:8000/docs
python -m pytest -q                          # 311 pruebas
python scripts/compare_m0_m1.py              # cobertura M0 vs M1
python scripts/run_m2_scenarios.py           # escenario sintético de preguntas
python scripts/bench_llm.py ollama qwen2.5-coder:1.5b    # latencia y modo por modelo
python scripts/bench_matrix.py --provider mock --reps 1  # matriz emparejada de 8 casos
python scripts/demo_contrato.py              # flujo HTTP completo (sesión nueva)
python scripts/audit_tokens.py               # auditoría del contexto por llamada (sin red)
```

### Interfaz web (`/`)

`frontend/` es una interfaz completa del agente que **no depende del videojuego**
y consume los endpoints reales: pantalla de bienvenida con perfiles ficticios,
chat con las opciones de la pregunta adaptativa, tarjetas del motor, panel de
perfil, comparación con simulador de presupuesto y un «modo jurado» plegable con
latencia, tokens y modo reales. HTML, CSS y JavaScript sin dependencias ni CDN.

- Guía de la interfaz, seguridad y reutilización: [`docs/frontend.md`](docs/frontend.md).
- La clave del proveedor **nunca** llega al navegador; el texto se pinta con
  `textContent` (sin XSS) y `/docs` sigue disponible.
- Para una demo expuesta: `RUMBO_CORS_ORIGINS='https://mi-demo.example'` y
  `RUMBO_DEMO_TOKEN='clave'` (cabecera `X-Rumbo-Token`).
- Límite de solicitudes por cliente: `RUMBO_RATE_LIMIT` cada
  `RUMBO_RATE_VENTANA_S` segundos (120 cada 60 s por defecto; `0` lo desactiva).
  Responde `429` con `Retry-After` y protege la cuota del proveedor; `/`,
  `/static`, `/health` y `/docs` no se limitan.

Análisis estadístico reproducible (fase 3, sin red salvo `--con-llm`):

```powershell
python scripts/auditoria_estadistica.py      # fórmulas + los 5 casos de evidencia débil
python scripts/ablacion.py                   # ablación de componentes
python scripts/monte_carlo.py                # 10 000 simulaciones Dirichlet por perfil y κ
python scripts/pareto.py                     # frontera afinidad × costo × duración
python scripts/preguntas_adaptativas.py      # evaluación sintética de preguntas
python scripts/validacion_humana.py          # plantilla anónima + rúbrica (vacía)
python scripts/traza_autonomia.py            # traza LLM vs reglas (offline)
```

Verificaciones de cierre (fase 4):

```powershell
python scripts/verificaciones_finales.py     # brecha de ganancia, Pareto P02/P06, técnicos (sin red)
python scripts/flujos_multiturno.py --pause 45 --pause-turno 20   # P01/P08/P10 con LLM real (gasta cuota)
python scripts/bench_matrix.py --provider groq --model qwen/qwen3.8-27b --reps 1 --pause 15
```


## Demo en 5 pasos

1. `POST /session` con `{"profile_id": "P01"}` → devuelve `session_id`.
2. `POST /chat` con `{"session_id": ..., "message": "me gusta programar y hacer videos"}`.
   Mirar `recomendaciones` (tarjetas del motor), `modo` y `herramienta_llamadas`.
3. Responder la `pregunta_pendiente` en el siguiente `/chat`: se interpreta de
   forma determinista (sin tildes, sin duplicar etiquetas).
4. `POST /simulate-budget` con `{"session_id": ..., "presupuesto_mensual_soles": 900}`
   para ver que la afinidad **no** cambia y sí cambia la viabilidad.
5. `POST /compare` con `{"session_id": ..., "career_ids": ["C28", "C27"]}` para
   comparar dos carreras lado a lado.

Swagger en `/docs` permite hacer todo esto sin escribir código. Otros endpoints:
`/careers`, `/profiles`, `/recommend`, `/sensitivity`, `/game-event`, `/tools`.

## Garantías y límites

- `modo` declara el camino real: `llm`, `determinista_por_fallo`,
  `determinista_sin_herramientas`, `determinista_sin_texto`,
  `determinista_por_idioma`, `determinista_por_verificacion` o
  `rechazo_por_seguridad`.
- **Contrato estructurado** (`presentar_respuesta`): el LLM devuelve ids del
  catálogo + evidencias autorizadas y el backend escribe nombres, afinidad,
  costos y duración. Las cifras que el modelo escriba se descartan
  (`_sin_cifras`). `respuesta_estructurada: true` indica que se usó.
- `nota_verificacion` avisa si el texto del modelo contradice a las tarjetas
  (otra moneda, gratuidad, afinidad/costo/duración inventados, becas, promesas,
  nombre cambiado, monto incompleto o afirmaciones sobre un colegio nombrado).
  Si es grave, la respuesta visible pasa a ser la del motor: el aviso queda en
  `nota_verificacion`, `estado.avisos` y `verificacion`, nunca en la burbuja.
- **Intereses**: solo se registran los que el estudiante escribe o confirma. Lo
  que propone el modelo se informa en `avisos` (`intereses_no_confirmados`) y no
  puntúa; una negación posterior retira el interés (`ajustes` →
  `intereses_retirados`) y lo deja en `intereses_descartados`.
- **Límite económico sin cifra**: «solo puedo pagar el pasaje y poco más» se
  guarda como `restriccion_economica = "ajustada"` con la frase del estudiante.
  `presupuesto_mensual_soles` sigue en `null`: no se inventa un monto ni se
  altera la viabilidad.
- **Datos identificables**: no se pide ni se guarda el nombre del colegio; si el
  modelo lo menciona para afirmar algo (becas, costos, admisión), el verificador
  recompone la respuesta.
- `tiempos_ms` y `tokens` permiten auditar la latencia y el costo de cada
  turno. `tokens` suma también `reasoning_tokens` cuando el modelo razona.
- `peticiones_llm` audita **cada** llamada al modelo: herramientas enviadas,
  `tokens_estimados` (system prompt, perfil, historial, mensaje, herramientas,
  resultados del motor), `tokens_reales` del proveedor y latencia. Sirve para
  saber qué parte del contexto pesa, no para adivinar.
- `flujo` dice qué camino tomó el turno (`rapido`, `bucle`, `respaldo`,
  `seguridad`) y `calidad_respuesta` si el texto del modelo se aceptó
  (`aceptable`), se reemplazó por el texto del motor
  (`reemplazado_por_calidad`) o el motor tampoco pudo completarlo
  (`determinista_incompleto`). Un mensaje que es un fragmento («Videos») nunca
  llega al usuario.
- `cuota` expone el estado reconstruido de las cabeceras `x-ratelimit-*` y las
  esperas aplicadas. El chat espera como máximo `LLM_QUOTA_MAX_WAIT_INTERACTIVO`
  (8 s por defecto) y el banco hasta `LLM_QUOTA_MAX_WAIT`; si la cuota no alcanza,
  el turno se responde con el motor, `modo = determinista_por_cuota`, y se añade
  `aviso_cuota` al texto con `limite_cuota_s` en la respuesta. El banco lo
  clasifica como `respaldo_por_cuota`, **no** como fallo del modelo.
- No es un test psicométrico validado ni un diagnóstico; no predice admisión,
  becas ni sueldos.
- Los costos son referenciales y deben verificarse en cada institución.
- Sesiones en memoria (tope 200), sin persistencia: solo perfiles ficticios.
- Groq medido con la cuenta gratuita (8 casos por modelo, una repetición):
  `qwen/qwen3.8-27b` 7/8 nativo, `openai/gpt-oss-120b` 6/8, `openai/gpt-oss-20b`
  4/8; 0 fallos de modelo o conectividad en los tres. El p95 de latencia
  incluye esperas de cuota; la latencia del modelo es 1.6–2.2 s de mediana. Ver
  `reports/llm_comparison.md`. Esa matriz se midió antes de la corrección de
  `es_tecnico` que documenta `reports/auditoria_estadistica.md` §1.2 (afecta solo
  al componente de preferencias, no a la latencia ni a las herramientas).

Detalle metodológico en [`reports/methodology.md`](reports/methodology.md),
**auditoría estadística de la fase 3 en
[`reports/auditoria_estadistica.md`](reports/auditoria_estadistica.md)** y
**metodología matemática formal en
[`docs/metodologia_matematica.md`](docs/metodologia_matematica.md)**; resumen
estadístico en [`reports/resumen_estadistico.md`](reports/resumen_estadistico.md),
comparación de modelos en [`reports/llm_comparison.md`](reports/llm_comparison.md)
y análisis del catálogo en [`reports/eda.md`](reports/eda.md). El contrato para
el videojuego está en [`docs/api_contract.md`](docs/api_contract.md), la rúbrica de
validación humana en
[`reports/rubrica_validacion_humana.md`](reports/rubrica_validacion_humana.md) y el
guion de demo en [`docs/demo.md`](docs/demo.md).

