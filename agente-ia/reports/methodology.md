# Metodología

Sistema de orientación vocacional explicable para estudiantes de 5.° de
secundaria (HACK[CIS] UNI 2026). Documento de decisiones, fórmulas y límites.

## 1. Principio de diseño: separar cálculo de conversación

| Capa | Responsable | Qué puede hacer | Qué NO puede hacer |
|---|---|---|---|
| Motor (`recommender/`) | Python determinista | Calcular afinidad, viabilidad, preguntas, explicaciones | Inventar carreras o costos |
| Herramientas (`agent/tools.py`) | Python + LLM elige cuáles | Actualizar perfil, recomendar, comparar, simular presupuesto | Cambiar la fórmula de afinidad |
| LLM (`agent/llm_provider.py`) | Modelo de lenguaje | Redactar, elegir herramientas, pedir aclaraciones | Producir cifras, prometer admisión o empleo |

Si el proveedor de LLM falla, la API responde igual (modo
`determinista_por_fallo`): el producto nunca se queda sin recomendaciones.

## 2. Modelos de ranking

### M0 — baseline auditado (`m0_config()`)

Coincidencia **literal** de intereses + notas, pesos 70/30, sin umbral:
`afinidad = 100 × (0.7·intereses + 0.3·académico)`, con
`intereses = |intersección| / |intereses del estudiante|`.
Sirve para reproducir el punto de partida y verificar que el catálogo carga
igual (`tests/test_m0_reproduction.py`).

### M1 — híbrido explicable (`m1_config()`)

Cuatro componentes, pesos explícitos y **renormalización cuando falta un dato**:

```
afinidad = 100 × Σ(peso_k · componente_k) / Σ(peso_k)   para componentes disponibles
pesos: intereses 0.55 · académico 0.25 · fortalezas 0.10 · preferencias 0.10
```

- **Intereses (0.55)**: evidencia híbrida `(1 − 0.15)·recall_léxico + 0.15·coseno_caracteres`,
  con `recall_léxico = (|exactas| + 0.8·|léxicas| + 0.6·|grupo semántico|) / |intereses|`.
  Cada carrera se marca `fuerte` (literal), `moderada` (variante ortográfica) o
  `débil` (solo grupo semántico, requiere confirmación humana).
- **Académico (0.25)**: promedio de las notas de los cursos relacionados con la
  carrera, con cobertura registrada (cuántos cursos tenían nota).
- **Fortalezas (0.10)**: coincidencia de grupos semánticos entre fortalezas
  declaradas y los intereses de la carrera.
- **Preferencias (0.10)**: banderas explícitas (carrera corta, tipo de
  formación) interpretadas con reglas de texto, nunca con el LLM.
  **Corrección de la fase 3**: `Career.es_tecnico` comparaba `"tecnico" in
  normalize(tipo)`, y como `normalize` conserva la tilde, "Programa técnico" no
  contenía "tecnico": **ninguna carrera era técnica** y el criterio de tipo era
  constante. Ahora se compara con `normalize_ascii`. Prueba de regresión en
  `tests/test_auditoria_estadistica.py`; efecto medido en
  `reports/auditoria_estadistica.md` §1.2.
- **Filtro de candidatos**: sin evidencia de intereses (o por debajo de 0.05) la
  carrera **no se puntúa**; se informa como etiqueta sin mapear. Un interés
  inventado jamás produce un puntaje.

### Viabilidad económica (nunca dentro de la afinidad)

`evaluar_viabilidad()` clasifica en `rango cubierto`, `parcialmente cubierto`,
`por debajo del mínimo` o `información insuficiente`. El presupuesto **no resta
puntos**: se muestran dos dimensiones en paralelo. Un mínimo de 0 se rotula
"0 referencial" con la advertencia de que no garantiza gratuidad.

## 3. Preguntas adaptativas (M2)

Heurística de exploración basada en **entropía de Shannon**, no un modelo de
probabilidad vocacional:

1. El prior es uniforme sobre las carreras candidatas actuales.
2. Cada pregunta candidata divide ese conjunto según si la carrera contiene la
   etiqueta (o cumple la preferencia).
3. La ganancia es `H(prior) − E[H(post)]` en bits; se pregunta primero la de
   mayor ganancia.
4. Reglas de parada (`termination_reason`), en este orden: se alcanzó
   `MAX_PREGUNTAS` (`limite_de_preguntas`); el ranking ya es estable —3
   candidatas, sin empate en el top-1 y margen ≥ 10 puntos, con al menos 2
   preguntas hechas— (`ranking_estable`); el estudiante respondió "no sé" 3
   veces (`estudiante_no_brinda_mas_informacion`).
5. Si ya hay 3 recomendaciones solo se pregunta cuando la ganancia ≥ 0.15 bits;
   si no hay suficientes candidatas se acepta desde 0.05 bits
   (`no_hay_preguntas_con_ganancia_suficiente` en caso contrario).
6. Ante empate del top-1, se sigue preguntando (desempatar es el objetivo).

Las respuestas se interpretan **determinísticamente** (`classify_answer`,
`parse_budget_answer`, `parse_type_answer`, `apply_answer`): "no sé" y "prefiero
no responder" **no** penalizan; una etiqueta repetida no se duplica; un interés
desconocido se guarda como etiqueta sin mapear y no afecta el ranking. La
comparación ignora tildes y mayúsculas (`normalize_ascii`), porque el estudiante
escribe "tecnico", "musica" o "diseno".

**Corrección posterior (documentada)**: `classify_answer` buscaba `"si"` como
subcadena, así que "¿Qué opinas de mi **si**tuación?" o "**Si**gue igual mi
afinidad?" se registraban como "sí" y **agregaban intereses que el estudiante
no declaró** (detectado en la prueba de contrato HTTP). Ahora se exige límite
de palabra (`\b(si|claro|obvio|definitivamente)\b`) y se descarta la frase si
contiene una negación ("no"). El cambio **no** toca afinidades, pesos ni
umbrales: corrige una lectura errónea de la respuesta y tiene prueba de
regresión (`tests/test_adaptive_questions.py`).


## 4. Agente con herramientas

- 9 herramientas en `agent/tools.py` (`actualizar_perfil`,
  `recomendar_carreras`, `siguiente_pregunta`, `consultar_carrera`,
  `comparar_carreras`, `evaluar_costos`, `analizar_sensibilidad`,
  `registrar_evento_juego`, `presentar_respuesta`), con validación Pydantic.
- Esquemas nativos por proveedor (`openai_tools()` formato `function` —usado por
  Ollama, OpenAI y **Groq**—, `anthropic_tools()` con `input_schema`).
- **Respuesta estructurada** (`presentar_respuesta`): el LLM entrega
  `mensaje` (texto sin cifras) + `carreras` (ids + evidencias autorizadas:
  `intereses`, `academico`, `fortalezas`, `preferencias`, `viabilidad`,
  `catalogo`). El backend valida cada id contra el catálogo, descarta ids
  inexistentes o sin evidencia (dejando aviso en `avisos`) y **escribe**
  nombres, afinidad, costos, duración y viabilidad desde el motor. Las cifras
  que el modelo escriba en `mensaje` se eliminan (`_sin_cifras`): por
  construcción, un número del LLM no llega a la pantalla. Si el modelo usa la
  herramienta, el turno termina ahí (no hay vuelta extra).
- Bucle acotado por `LLM_MAX_TOOL_CALLS` (iteraciones), `LLM_MAX_TOOL_EXECUTIONS`
  (herramientas ejecutadas por turno) y deduplicación por firma: las llamadas
  repetidas u omitidas quedan registradas con `omitida` para trazabilidad.
- **Rescate de llamadas en texto**: si un modelo pequeño escribe
  `{"name": ..., "arguments": ...}` en vez de usar `tool_calls`, se valida
  contra `TOOL_SPECS` y solo entonces se ejecuta.
- **Degradación**: `ProviderError`, timeout o 429 agotado → turno determinista.
  Se reporta `modo` (`llm`, `determinista_por_fallo`,
  `determinista_sin_herramientas`, `determinista_sin_texto`,
  `determinista_por_idioma`, `determinista_por_verificacion`,
  `rechazo_por_seguridad`) y `error_llm`.
- **Verificación factual** (`_verificar_texto`): moneda distinta a soles,
  gratuidad, afinidad decimal **o entera** inventada, costo que no coincide con
  ninguna tarjeta (±12 % o S/ 20), duración imposible, beca prometida,
  promesa de empleo/ingreso, id inexistente, nombre cambiado para un id y
  referencias ambiguas ("esa carrera"). Los problemas **graves** reemplazan el
  texto visible por el del motor (`determinista_por_verificacion`); los leves
  solo agregan aviso. `nota_verificacion` viaja en la API y el incidente queda
  en `avisos`. La verificación es una red de seguridad: la garantía principal
  es el contrato estructurado.
- **Latencia instrumentada**: `tiempos_ms` desglosa carga de catálogo, prompt,
  LLM, herramientas, verificación, construcción de respuesta y total; `tokens`
  informa lo que reporta el proveedor. Se recorta el contexto
  (`LLM_HISTORY_MESSAGES=6`), la salida (`LLM_MAX_TOKENS=512`) y cada resultado
  de herramienta enviado al modelo (`LLM_MAX_TOOL_CHARS=2500`). Medición real:
  >99 % del turno es espera del LLM; prompt ≈ 78 ms, herramientas ≈ 292 ms,
  verificación ≈ 3 ms.
- **Tarjetas reutilizadas**: el ranking se calcula una vez por turno y se
  reutiliza para tarjetas y estado (`engine.cards(..., ranking=...)`).
- **Reintentos del proveedor compatible OpenAI**: 429/5xx respeta
  `retry-after`; 400 con `failed_generation` (tool call inválido, documentado
  por Groq) reintenta con temperatura más baja.
- **Seguridad**: heurística de inyección de prompt (ES/EN) que corta el turno
  antes de llamar al modelo; el system prompt prohíbe revelar instrucciones,
  inventar cifras y prometer admisión, becas o sueldos.


## 5. Evaluación

| Qué se mide | Cómo | Resultado |
|---|---|---|
| Reproducibilidad del baseline | `tests/test_m0_reproduction.py` | M0 recalculado idéntico |
| Cobertura (≥3 candidatos) | `scripts/compare_m0_m1.py` | M0 7/10 · M1 10/10 |
| Estabilidad del top-3 | mismo script | 2/10 coinciden exactamente (el resto reordena por fortalezas/preferencias) |
| Evidencia débil en el top-3 | `M1_n_debil` | 5 de 30 recomendaciones (P04 1, P08 1, P10 3) |
| Mecánica de preguntas | `scripts/run_m2_scenarios.py` (**sintético**) | 14 preguntas, ganancia 0.54–1.0 bits, top-3 cambia en 2/4 |
| Comportamiento del LLM | `scripts/bench_llm.py` (**medido**) | ver `reports/llm_comparison.md` |
| Matriz emparejada 8 casos | `scripts/bench_matrix.py` (**medido**) | qwen2.5-coder 6/8 nativo, mediana 17.25 s |
| Contratos de API y agente | `pytest -q` | **311 tests** en verde (182 del congelamiento + 27 de interfaz + 30 + 31 + 16 + 25 de las rondas posteriores; el desglose por fase está en `docs/CONGELAMIENTO.md`) |
| Auditoría matemática (fórmulas, sesgos, evidencia débil) | `scripts/auditoria_estadistica.py` | ver `reports/auditoria_estadistica.md` |
| Ablación de componentes | `scripts/ablacion.py` | cobertura 10/10 con semántica vs 7/10 sin ella |
| Robustez frente a pesos | `scripts/monte_carlo.py` (10 000 × 3 κ) | top-1 conservado ≥ 80 % (κ=50) |
| Frontera afinidad × costo | `scripts/pareto.py` | 2 de 10 perfiles sin costo mínimo registrado |
| Contrato HTTP del juego | `scripts/demo_contrato.py` | sesión completa P01/P10 + presupuesto sin cambiar afinidad |

Desglose estadístico completo (M0 vs M1, M2, EDA y límites) en
`reports/resumen_estadistico.md`. **Auditoría de la fase 3** (fórmulas, sesgos,
ablación, Monte Carlo, Pareto, validación humana preparada) en
`reports/auditoria_estadistica.md`, con la especificación formal en
`docs/metodologia_matematica.md`.

**Lo que no se puede afirmar**: no existe variable de resultado ("qué estudió
finalmente"), por lo que no se reporta *accuracy* ni precisión predictiva. Los
escenarios de M2 son sintéticos y están rotulados como tales.

## 6. Reproducibilidad

```powershell
python -m pytest -q                        # 311 tests
python scripts/audit_m0.py                 # auditoría del baseline
python scripts/compare_m0_m1.py            # cobertura y estabilidad M0 vs M1
python scripts/run_m2_scenarios.py         # escenario sintético M2
python scripts/eda_stats.py                # resumen del catálogo
python scripts/auditoria_estadistica.py    # auditoría matemática y de pertinencia
python scripts/ablacion.py                 # ablación de componentes
python scripts/monte_carlo.py              # 10 000 simulaciones Dirichlet por perfil y κ
python scripts/pareto.py                   # frontera afinidad × costo × duración
python scripts/preguntas_adaptativas.py    # evaluación sintética de preguntas
python scripts/validacion_humana.py        # plantilla anónima + rúbrica (vacía)
python scripts/bench_llm.py ollama qwen3:1.7b   # latencia y modo real del LLM
python scripts/bench_matrix.py --provider mock --reps 1   # matriz de 8 casos
python scripts/groq_check.py               # contrato Groq (offline)
python scripts/demo_contrato.py            # flujo HTTP completo del juego
python -m uvicorn backend.api:app --reload # API en http://127.0.0.1:8000/docs
```


## 7. Límites éticos y de alcance

- No es un diagnóstico vocacional ni un test psicométrico validado.
- El puntaje es **afinidad relativa 0-100**, explícitamente no probabilidad.
- Los grupos semánticos son una propuesta del equipo sujeta a revisión de un
  orientador humano; toda coincidencia no literal se marca como evidencia débil.
- Los costos son referenciales, sin fecha ni fuente por fila: la familia debe
  verificar en la institución.
- Datos de menores: el demo solo usa perfiles ficticios; las sesiones viven en
  memoria del proceso y no se persisten.
- Los guardas del texto (`_es_otro_idioma`, `_verificar_texto`) son heurísticas,
  no un juez semántico. La detección de idioma usa palabras funcionales español
  vs. inglés: un texto mixto o muy corto puede clasificarse mal, y el turno cae
  al texto del motor (pierde naturalidad, no exactitud). `_verificar_nombres`
  compara el nombre de la tarjeta con una vecindad textual y acepta el prefijo
  de dos palabras, así que un modelo que escriba "C28" y mencione el nombre
  correcto lejos de ese id puede recibir una nota de más. Se prefirió ese falso
  positivo a dejar pasar un id con nombre cambiado; en ambos casos las tarjetas
  —no el texto— siguen siendo la fuente de las cifras.
- **Groq está implementado pero no medido**: no había `GROQ_API_KEY` en el
  entorno de desarrollo. `scripts/groq_check.py` valida el contrato offline
  (payload, herramientas, reintentos) y deja el comando exacto para la corrida
  real. No se reportan latencias ni tasas de Groq.
- **El contrato estructurado depende del modelo**: si el modelo no llama a
  `presentar_respuesta`, se aplica la verificación por regex (más frágil, por
  eso se conserva). Medido: `qwen3:1.7b` la usó en 1 de 3 turnos; por eso el
  respaldo determinista sigue siendo parte del producto, no un parche.
- **Muestras pequeñas**: `qwen3:1.7b` tiene n=2 en la matriz y n=1 en el turno
  único; `qwen2.5-coder:1.5b`, 8 y 1. No se declara un ganador definitivo.
- **Pregunta pendiente**: cualquier mensaje del estudiante mientras hay una
  pregunta abierta se interpreta como respuesta (determinista). Tras la
  corrección, una frase neutra queda como "desconocido" y no altera el perfil,
  pero el juego debería priorizar los botones de `opciones` para evitar
  ambigüedad.

