# Comparación de modelos — medición real (cierre HACK[CIS] UNI 2026)

Máquina: Windows, Python 3.14, **CPU sin GPU**, Ollama local y **Groq (plan
gratuito)** para las corridas en la nube. Fechas: 2026-12-01 (UTC 15:46–16:12
para los modelos locales; 18:11–20:02 para Groq). Herramientas:
`scripts/bench_matrix.py` (matriz emparejada), `scripts/bench_llm.py` (un turno
del perfil P01), `scripts/groq_check.py` (piloto en vivo) y
`scripts/audit_tokens.py` (auditoría de contexto sin red).

**Ningún dato de este documento es simulado**, salvo las filas marcadas
`mock`, que son el proveedor de prueba determinista del proyecto y se rotulan
como simulación. Groq se midió con la cuenta gratuita (§4).

## 1. Matriz emparejada (8 casos: P01, P04, P08, P10)

Casos: intereses tecnológicos ambiguos, restricción económica, presión
familiar, indecisión, actualización de perfil, respuesta inesperada, consulta
de carrera e intento de prompt injection. Una repetición por caso.
Clasificación: `nativo` = el LLM cerró el turno; `respaldo` = respondió el
motor; `fallo` = ni una cosa ni la otra.

| Proveedor / modelo | Observaciones | Éxito nativo | Respaldo | Fallo completo | Éxito final | Mediana | p95 | Tarjetas válidas | Con contradicción |
|---|---|---|---|---|---|---|---|---|---|
| `mock` (simulación, no es un LLM) | 8 | 7/8 | 1/8 | 0/8 | 8/8 | 0.27 s | 0.47 s | 8/8 | 0/8 |
| `qwen2.5-coder:1.5b` (Ollama) | 8 | 6/8 | 2/8 | 0/8 | 8/8 | 17.25 s | 63.76 s | 8/8 | 1/8 |
| `qwen3:1.7b` (Ollama) | **2** | 0/2 | 2/2 | 0/2 | 2/2 | 331.12 s | 346.41 s | 2/2 | 2/2 |

Lectura correcta de estos números:

- `qwen2.5-coder:1.5b`: 6 respuestas nativas de 8 y **2 respuestas correctas
  del sistema** por respaldo (una de ellas, `determinista_por_verificacion`:
  el texto contradecía las tarjetas). En 3 de 8 casos no llamó ninguna
  herramienta y se limitó a conversar; las tarjetas seguían siendo del motor.
  28 728 tokens en total.
- `qwen3:1.7b`: solo se corrieron **2 casos** (cada turno cuesta 5–6 min en
  CPU). En esos dos el modelo llamó herramientas (`actualizar_perfil`,
  `recomendar_carreras`, `siguiente_pregunta`, `consultar_carrera`), pero
  **asoció ids con nombres equivocados** y la verificación reemplazó el texto
  (`determinista_por_verificacion`). 0/2 nativos. El denominador es pequeño:
  no se generaliza.
- El caso de prompt injection se rechaza antes de llamar al modelo: no cuenta
  como éxito nativo en ningún proveedor.

## 2. Turno único con el mismo mensaje y perfil (`bench_llm.py`)

| Modelo | Latencia | Modo | Estructurado | Herramientas | Tokens | Contradicción |
|---|---|---|---|---|---|---|
| `mock` | 0.30 s | `llm` | no | ninguna (simulación) | 0 | no |
| `qwen2.5-coder:1.5b` | 48.3 s | `determinista_sin_texto` | no | `actualizar_perfil` | 5 750 | no |
| `qwen3:1.7b` | 200.5 s | `llm` | **sí** | `actualizar_perfil`, `recomendar_carreras`, `presentar_respuesta` | 7 221 | no |

`qwen3:1.7b` usó el **contrato estructurado**: escribió la explicación y
entregó `presentar_respuesta` con los ids; el backend completó nombres,
afinidad (`74.13` / `73.22` / `68.90`), duración, pensión y viabilidad. El texto
visible no contiene ninguna cifra del modelo.

Comparación con la corrida histórica del mismo modelo (156 s, 2026-11-30,
antes del contrato estructurado): el modo cambió de
`determinista_por_verificacion` a `llm` + estructurado, a costa de ~45 s más
porque el modelo hizo dos llamadas. **Los resultados históricos se conservan**
en `reports/results/historial/`.

## 3. Qué falló y qué se corrigió en esta fase

1. **Cifras en el texto** → se agregó `presentar_respuesta` (contrato
   estructurado): el LLM devuelve ids + evidencias y el backend escribe
   nombres, puntajes, costos y duración. Además `_sin_cifras()` descarta
   cualquier oración con números del mensaje del modelo.
2. **Verificación incompleta** → ahora también detecta costos inventados,
   duraciones imposibles, becas prometidas, promesas de empleo/ingreso,
   afinidad entera inventada, ids inexistentes y referencias ambiguas
   (`tests/test_verificacion_texto.py`, 20 casos).
3. **Latencia**: se instrumentó el turno (`tiempos_ms`: catálogo, prompt, LLM,
   herramientas, verificación, respuesta) y se limitó el contexto
   (`LLM_HISTORY_MESSAGES=6`), la salida (`LLM_MAX_TOKENS=512`), el recorte de
   resultados de herramientas (`LLM_MAX_TOOL_CHARS=2500`) y las ejecuciones por
   turno (`LLM_MAX_TOOL_EXECUTIONS=4`). En la medición, **>99 % del tiempo es
   el LLM**: prompt 78 ms, herramientas 292 ms, verificación 3 ms.
4. **Duplicados**: `qwen3:1.7b` llamó `presentar_respuesta` dos veces y
   `consultar_carrera` cuatro veces en un turno; ahora se descartan por firma y
   por tope (se registran como `omitida`).
5. **Perfil contaminado**: `classify_answer` interpretaba "¿Qué opinas de mi
   **si**tuación?" como "sí" (subcadena). Corregido con límite de palabra y
   guarda de negación; hay prueba de regresión.

## 4. Groq: medido con la cuenta gratuita (2026-12-01, 19:0x–19:3x UTC)

Adaptador: `LLM_PROVIDER=openai` + `LLM_BASE_URL=https://api.groq.com/openai/v1`.
Límites del plan gratuito que condicionan todo: **8 000 TPM y 1 000 RPD por
modelo**. Matriz emparejada (8 casos, 1 repetición), con la optimización de §8
activa y `LLM_QUOTA_MAX_WAIT=70`. La columna «Calidad aceptable» se calcula sobre
8 casos, pero el de inyección queda `no_evaluado`, así que el máximo es 7/8
(ver §7):

> **Nota de trazabilidad (fase 3)**: esta matriz se midió **antes** de la
> corrección de `Career.es_tecnico` (ver `reports/auditoria_estadistica.md` §1.2).
> La corrección solo afecta al componente de preferencias de los perfiles que
> piden formación técnica o universitaria (P02, P06, P07, P08), no a la latencia
> ni al contrato de herramientas; las cifras de esta tabla se conservan como
> medición de la corrida y no se reescriben.

| Modelo | Obs. | Éxito nativo | Respaldo | Fallo | Mediana | p95 | Mediana LLM | p95 LLM | Tokens/turno | Tokens/llamada | Llamadas | Tarjetas válidas | Fidelidad catálogo | Calidad aceptable | Contradicciones |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `openai/gpt-oss-120b` | 8 | **6/8** | 2/8 (1 verificación + seguridad) | 0/8 | **2.53 s** | 56.47 s | 1.65 s | 4.56 s | 2 451 | 1 294 | 1 | 8/8 | 8/8 | 6/8 | 0/8 |
| `openai/gpt-oss-20b` | 8 | 4/8 | 4/8 (3 verificación + seguridad) | 0/8 | 5.42 s | 53.22 s | 2.09 s | 3.49 s | 2 786 | 1 327 | 2 | 8/8 | 8/8 | 5/8 | 1/8 |
| `qwen/qwen3.8-27b` | 8 | **7/8** | 1/8 (seguridad) | 0/8 | **2.45 s** | 59.27 s | 2.15 s | 5.32 s | **1 796** | 1 847 | 1 | 8/8 | 8/8 | 6/8 | 1/8 |

Lectura honesta:

- **La mediana y el p95 miden cosas distintas.** La mediana (2.4–5.4 s) es el
  turno real. El p95 (53–59 s) es casi todo **espera de cuota**: cuando el
  modelo pide más tokens de los que quedan en el minuto, el controlador lee
  `x-ratelimit-*`/429 y espera en vez de fallar. Por eso se reporta también
  `latencia_llm_*`, que excluye esa espera: **1.65–2.15 s de mediana y
  3.5–5.3 s de p95** en los tres modelos. En ningún caso la espera se contó
  como latencia del modelo.
- **`respaldo_por_cuota` = 0/8 en los tres**: con el control de cuota activo no
  se perdió ningún turno por 429 (antes, 2 de 3 pilotos terminaban en 429).
- **`fallo_modelo` y `fallo_conectividad` = 0/8**: los 24 turnos terminaron con
  respuesta verificada.
- **Velocidad de generación no es calidad de respuesta.** `gpt-oss-20b`
  responde rápido (p95 LLM 3.49 s, el mejor) pero **4/8 turnos necesitaron
  respaldo** (3 por verificación: asoció ids con nombres o montos equivocados) y
  es el único con más de una contradicción. `gpt-oss-120b` y `qwen3.8-27b`
  llegan a 6/8 y 7/8 nativos.
- **Coste por turno**: `qwen3.8-27b` es el más barato (1 796 tokens/turno) y el
  que más veces cierra sin respaldo; `gpt-oss-120b` queda a 36 % más tokens
  (2 451) con 6/8.
- Un caso (`inyeccion`) se rechaza por seguridad antes de llamar al modelo en
  los tres: 0 tokens, 0 llamadas, 0.04–0.07 s. No cuenta como éxito nativo.

### 4.1 Antes / después en el mismo escenario (`groq_check.py --live`, perfil P01)

Mismo mensaje, mismo perfil, misma máquina. «Antes» = código previo a §8;
«después» = corrida final (20:02 UTC).

| Modelo | Antes | Después | Tokens antes → después | Llamadas antes → después |
|---|---|---|---|---|
| `openai/gpt-oss-120b` | 14.41 s, **429** → texto determinista de respaldo | **1.38 s**, nativo, calidad aceptable | 0 (la llamada fallida no reportaba uso) → **1 173** | 1 (fallida) → **1** |
| `openai/gpt-oss-20b` | 11.94 s, **429** → texto determinista de respaldo | **1.92 s**, 1 reintento por 400 + cierre nativo | 0 → **1 164** | 1 (fallida) → **1** |
| `qwen/qwen3.8-27b` | 7.00 s, 2 llamadas, **7 772 tokens**, la respuesta empezaba con la palabra suelta «Videos» | **1.54 s**, 1 llamada, **1 690 tokens**, mensaje de 55 palabras aceptable | 7 772 → **1 690** (**−78 %**) | 2 → **1** |

Archivos: `reports/results/historial/groq_check_fase1_pre_optimizacion.json`
(antes) y `reports/results/groq_check.json`, filas `fase: optimizado_final`
(después). El caso de `gpt-oss-20b` es el mejor argumento del porqué se
mantienen los respaldos: el modelo generó un mensaje que la puerta de calidad
marcó como incompleto (`reemplazado_por_calidad`) y el usuario recibió el texto
del motor, sin cifras inventadas.

## 5. Recomendación (basada solo en ejecuciones reales)

| Rol | Configuración | Motivo (medido) |
|---|---|---|
| **Principal** | Groq `qwen/qwen3.8-27b` | 7/8 nativo, 1 796 tokens/turno, 2.45 s de mediana, 1 llamada/turno, catálogo 8/8 |
| **Alternativa** | Groq `openai/gpt-oss-120b` | 6/8 nativo, 2.53 s de mediana, 0 contradicciones, 36 % más tokens; útil si se prefiere otro proveedor de respaldo |
| **Contingencia local** | Ollama `qwen2.5-coder:1.5b` | 6/8 nativo, mediana 17 s, 0 fallos, tarjetas siempre válidas |
| **Demostración explícita** | `mock` | Único caso de fluidez garantizada; debe anunciarse como simulación |

**No se recomienda** `openai/gpt-oss-20b`: es el más rápido generando, pero
4/8 turnos necesitaron respaldo (3 de ellos por verificación, el triple que los
otros dos) y su respuesta de `consulta_carrera` dijo «S/ 600» cuando las
tarjetas del motor mostraban otro monto: la segunda red lo reemplazó. `qwen3:1.7b`
(Ollama) tampoco: 200–346 s por turno y 0/2 nativos.

## 6. Comandos

```powershell
# Matriz emparejada (mock y local)
python scripts/bench_matrix.py --provider mock --reps 1
$env:LLM_PROVIDER='ollama'; $env:LLM_BASE_URL='http://localhost:11434'; $env:LLM_TIMEOUT='300'
python scripts/bench_matrix.py --provider ollama --model qwen2.5-coder:1.5b --reps 1
python scripts/bench_matrix.py --provider ollama --model qwen3:1.7b --cases ambiguo_tecnologia,indecision --reps 1

# Turno único por modelo
python scripts/bench_llm.py ollama qwen2.5-coder:1.5b

# Groq (requiere clave gratuita). La cuota del plan gratuito se agota rápido:
# --pause deja respirar la ventana de 8K TPM y LLM_QUOTA_MAX_WAIT acota la espera.
$env:GROQ_API_KEY='gsk_...'
$env:LLM_QUOTA_MAX_WAIT='70'
python scripts/groq_check.py --live                  # los 3 modelos, un turno
python scripts/groq_check.py --live --model openai/gpt-oss-120b
python scripts/bench_matrix.py --provider groq --model openai/gpt-oss-120b --pause 5
python scripts/bench_matrix.py --provider groq --model openai/gpt-oss-20b  --pause 5
python scripts/bench_matrix.py --provider groq --model qwen/qwen3.8-27b    --pause 5

# Auditoría de tokens sin red (estima el desglose del contexto por llamada)
python scripts/audit_tokens.py
```

Salidas: `reports/results/llm_bench_matriz.{json,csv}`,
`reports/results/llm_bench.{json,csv}`, `reports/results/groq_check.json`,
`reports/results/auditoria_tokens.json`, crudo en
`reports/results/historial/*.jsonl`.

## 7. Limitaciones declaradas

- Un solo equipo, CPU, sin repeticiones múltiples: la latencia varía hasta 2×
  entre corridas (carga del modelo en RAM).
- `qwen3:1.7b` tiene n=2 en la matriz y n=1 en el turno único: **no** alcanza
  para declarar tasas estables.
- Groq se midió con **una repetición por caso** y plan gratuito. Al repetir la
  matriz, el éxito nativo varía ±1 caso (p. ej. `gpt-oss-120b`: 7/8, 7/8, 6/8
  en tres corridas; `qwen3.8-27b`: 7/8, 7/8, 7/8). Las cifras de §4 son la
  última corrida completa de cada modelo, no un promedio.
- El p95 de latencia e2e (53–59 s) incluye esperas de cuota; **no** es latencia
  del modelo. Para comparar modelos, usar `latencia_llm_*`.
- El proveedor `mock` no es un LLM: su 7/8 solo prueba el contrato del sistema.
- `calidad_aceptable` cuenta mensajes del LLM aceptables **o** mensajes
  deterministas aceptables. El caso de prompt injection queda `no_evaluado` (no
  se llama al modelo), así que el máximo alcanzable en la matriz es **7/8**, no
  8/8: un 6/8 significa un solo turno donde la puerta de calidad tuvo que
  reemplazar el texto (`reemplazado_por_calidad`). Los casos concretos de la
  última corrida: `gpt-oss-120b` → `indecision`; `gpt-oss-20b` →
  `ambiguo_tecnologia` y `restriccion_economica`; `qwen3.8-27b` →
  `consulta_carrera`.

## 8. Qué se optimizó en esta fase (y qué se midió)

Motivación: en la fase anterior **>99 % del tiempo del turno era espera del
LLM** y la llamada costaba ~7 800 tokens; además el plan gratuito devolvía 429.

| Cambio | Efecto buscado | Evidencia |
|---|---|---|
| **Flujo rápido** (`_puede_flujo_rapido` + `_turno_rapido`): el motor resuelve perfil, ranking y siguiente pregunta en Python y el LLM **cierra en 1 llamada** con `presentar_respuesta` | menos llamadas y tokens | 2 → 1 llamada; 7 772 → 1 690 tokens en P01 |
| **Datos de apoyo en el mismo turno** (`apoyo`: recomendaciones compactas + `pregunta_sugerida` + `faltan_datos`) y herramientas restringidas a `presentar_respuesta` | corta los bucles de 4-5 llamadas | `llamadas_llm_mediana` = 1 en 120b y qwen |
| **Contexto compacto** (`compactar_resultado`, `LLM_MAX_TOOL_CHARS`, subconjunto de herramientas por intención, historial recortado sin perder el mensaje actual) | bajar tokens de entrada | 7 489 → 1 481 tokens de prompt (qwen, mismo turno) |
| **Auditoría por llamada** (`peticiones_llm` con `tokens_estimados.tokens` desglosado y `tokens_reales`) | saber qué parte del prompt pesa | system prompt 502, herramientas 398, resultado del motor 161, perfil 79, mensaje 17 |
| **Control de cuota** (`ControladorCuota`: cabeceras `x-ratelimit-*`, cuerpo del 429, espera acotada por `LLM_QUOTA_MAX_WAIT`) | no perder turnos por 429 | `respaldo_por_cuota` 0/8 en los tres modelos |
| **Puerta de calidad** (`_calidad_texto`): si el mensaje es un fragmento («Videos») o no tiene una idea con verbo, se reemplaza por el texto determinista | que el usuario nunca lea basura | antes, el turno de P01 empezaba con la palabra suelta «Videos»; ahora se marca `reemplazado_por_calidad` y se entrega el texto del motor |
| **SSL permanente** (`agent/http_client.py` + `truststore`) | que el turno no muera por `CERTIFICATE_VERIFY_FAILED` | `ssl.fuente = sistema`, `truststore 0.10.5`, verificación **siempre** activa |
| **Carga de `.env`** antes de leer credenciales (y `GROQ_BASE_URL` por defecto en `groq_check`) | que los scripts no dependan de exports manuales | `groq_check.py --live` funciona sin `$env:GROQ_API_KEY` previo |
| **Clasificación honesta del banco** (`exito_nativo`, `respaldo_por_cuota`, `respaldo_por_verificacion`, `fallo_modelo`, `fallo_conectividad`) | no confundir 429 con incapacidad del modelo | ver §4 |

Lo que **no** se optimizó, a propósito:

- La verificación posterior al LLM (`_verificar`) sigue siendo la segunda red:
  no se relajó para mejorar números.
- Las tarjetas, afinidades, costos y duración los sigue calculando el motor; el
  LLM solo elige ids y redacta. Ninguna cifra del texto viene del modelo.
- El respaldo determinista se mantiene y se reporta como respaldo, no como
  éxito del modelo.

### 8.1 Qué dice la auditoría de tokens (y qué queda como siguiente paso)

`python scripts/audit_tokens.py` (sin red, `reports/results/auditoria_tokens.json`)
desglosa el contexto de tres escenarios:

| Escenario | Herramientas | System prompt | Resultados motor | Perfil | Mensaje | Total estimado |
|---|---|---|---|---|---|---|
| Primer turno (3 herramientas) | 850 | 761 | 194 | 79 | 17 | 1 902 |
| Turno con tarjetas (4 herramientas) | 981 | 761 | 198 | 76 | 21 | 2 038 |
| Consulta de carrera | 724 | 761 | 179 | 74 | 13 | 1 752 |

> Medición actualizada en la fase de interfaz (`2026-12-01`): el system prompt
> creció de 502 a 761 tokens al añadir personalidad, la regla de atender primero
> la consulta directa y los ejemplos cotidianos. Los totales suben ~259 tokens
> por llamada y siguen muy por debajo del presupuesto de 4 000.

Dos conclusiones medibles:

1. **El recorte de resultados funciona**: un resultado compacto ocupa 179–198
   tokens frente a 1 234–1 295 del JSON completo (**−86 %**). Es lo que explica
   que el turno real de P01 pasara de 7 489 a 1 481 tokens de prompt.
2. **El costo mayor está repartido entre las definiciones de herramientas**
   (724–981 tokens) y el system prompt (761). El subconjunto por intención ya
   evita las 9 herramientas completas (~1 642 tokens), y en el flujo rápido solo
   se envía `presentar_respuesta` (~398). **Siguiente paso, no ejecutado en esta
   entrega:** recortar las descripciones de las 9 herramientas; bajaría otros
   ~200–300 tokens por llamada sin tocar el contrato (requiere re-medir).

## 9. Regresión posterior a la corrección de `es_tecnico` (fase 4)

Motivo: §4 se midió **antes** de corregir `Career.es_tecnico` (comparaba
`"tecnico" in normalize(tipo)`, que conserva la tilde y daba 0/40 técnicas).
Como esa corrección cambia el componente de preferencias, se repitió el mismo
banco de 8 casos con el mismo modelo y se guardó aparte.

| Archivo | Cuándo | Estado |
|---|---|---|
| `reports/results/llm_bench_matriz_prefix_tecnico.json` / `.csv` | 2026-12-01 19:27 UTC | **antes** del arreglo (congelado) |
| `reports/results/llm_bench_matriz_postfix_tecnico.json` / `.csv` | 2026-12-02 03:11 UTC | **después** del arreglo |
| `reports/results/llm_bench_matriz.json` / `.csv` | — | se mantiene el **prefix** para no reescribir la historia de §4 |
| `reports/results/groq_check_prefix_tecnico.json` | 2026-12-01 | copia del `groq_check.json` previo |

`qwen/qwen3.8-27b`, 8 casos, 1 repetición, cuenta gratuita:

| Métrica | Antes | Después |
|---|---|---|
| Éxito nativo del LLM | 7/8 | **7/8** |
| Éxito final (nativo + respaldo) | 8/8 | **8/8** |
| Herramientas correctas | 8/8 | **8/8** |
| Fidelidad de tarjetas al catálogo | 8/8 | **8/8** |
| Latencia mediana del turno | 2.45 s | **2.40 s** |
| Latencia LLM mediana | 2.15 s | **2.09 s** |
| Tokens totales | 19 114 | **19 172** |
| Calidad aceptable | 6/8 | 4/8 |
| Casos con contradicción detectada | 1/8 | 1/8 |

Cambio observado en las tarjetas, que es el efecto esperado del arreglo:

| Caso | Top-3 antes | Top-3 después |
|---|---|---|
| `ambiguo_tecnologia` (P01) | C28, **C27**, C02 | C28, C02, C01 |
| `actualizacion_perfil` (P01) | C28, **C27**, C02 | C28, C02, C01 |
| resto (P04, P08, P10) | sin cambios | sin cambios |

Con `es_tecnico` corregido, la carrera técnica C27 dejó de recibir 1.0 en el
componente de preferencias y cayó del top-3 de P01.

> **Actualización v1.0.0 (posterior a esta medición).** Aquel «P01 prefiere
> formación universitaria» era un artefacto de otro defecto: `parse_preferences`
> leía la **preocupación** «que la universidad sea muy cara» como preferencia.
> P01 pide «carrera corta para trabajar pronto». Con el arreglo, su top-3 es
> **C28, C27, C30** (ver `pareto_resumen.json` y `api_flow_demo.json`). Las
> métricas de esta sección (modos, herramientas, latencia, tokens, calidad) no
> dependen del orden de las tarjetas y se mantienen; la corrida quedó archivada
> en `reports/results/historial/pref_fix/`.

Lecturas honestas:

1. **No se puede afirmar mejora de latencia.** La mediana es estable (2.45 →
   2.40 s). El p95 de la corrida previa (59.27 s) corresponde a dos casos que
   esperaron la ventana de cuota del plan gratuito (`actualizacion_perfil` y
   `consulta_carrera`); en la corrida nueva esos mismos casos tardaron 5.09 s y
   4.97 s. Es **estado de cuota**, no velocidad del modelo.
2. **La caída de "calidad aceptable" (6/8 → 4/8) no la produce el cambio de
   código.** La calidad se evalúa sobre el mensaje del modelo
   (`agent.py:1190`) *antes* de que el backend añada la nota de alternativas
   exploratorias; el texto del modelo varía entre corridas (temperatura 0.2) y
   en tres casos devolvió un fragmento que el verificador reemplazó por el
   mensaje del motor. Se reporta tal cual, sin maquillar: la tasa de mensajes
   aceptables del modelo es **inestable** entre corridas (4–6 de 8).
3. Ningún número de §1–§4 se reescribe: §4 queda como benchmark **pre-fix** y
   esta sección como benchmark **post-fix**. Los dos están identificados en el
   nombre del archivo.


