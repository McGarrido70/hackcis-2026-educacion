# Resumen estadístico comparativo (datos reales del repositorio)

Fuente: `reports/results/m0_vs_m1.json`, `reports/results/m2_escenarios_sinteticos.json`
y `reports/results/eda_resumen.json`, generados por `scripts/compare_m0_m1.py`,
`scripts/run_m2_scenarios.py` y `scripts/eda_stats.py` sobre el catálogo
Manantial (40 carreras, 10 perfiles de demo). **No hay estudiantes reales en
ningún cálculo de este documento.**

## 1. M0 vs M1 (cobertura, ranking y evidencia)

| Indicador | M0 (baseline 70/30 literal) | M1 (híbrido explicable) |
|---|---|---|
| Perfiles con ≥3 candidatas | **7/10** | **10/10** |
| Candidatas por perfil (min–mediana–max) | 0–5.5–9 | 9–13–16 |
| Top-3 idéntico entre modelos | — | **2/10** perfiles (P07, P09) |
| Recomendaciones con evidencia débil en el top-3 | no aplica (solo literal) | **5 de 30** (P04 1, P08 1, P10 3) |
| Afinidad del top-1 | — | 42.12 – 96.30 (escala 0-100) |

Qué mejora M1 y con qué evidencia:

1. **Cobertura**: M0 dejaba a P10 sin ninguna candidata (0) y a P04/P08 con 2;
   M1 devuelve siempre 9–16 candidatas. Evidencia: `M0_n` vs `M1_n` del JSON.
2. **Reordenamiento**: en 8 de 10 perfiles cambia el top-3 (solo P07 y P09
   coinciden). M0 ordena casi solo por coincidencia literal + notas; M1 incorpora
   fortalezas y preferencias, por eso P05 pasa de `C16,C36,C35` a `C36,C35,C16` y
   P04 suma `C22` (tercera candidata) donde M0 solo tenía dos.
3. **Costo de esa cobertura**: 5 de las 30 recomendaciones del top-3 se apoyan
   en evidencia **débil** (coincidencia por grupo semántico, no literal). Se
   marcan con `nivel_evidencia_intereses = "debil"` y el agente debe pedir
   confirmación. No son errores ocultos: están rotuladas.
4. **Estabilidad**: el motor es determinista, así que la misma entrada produce
   el mismo ranking (no hay varianza entre corridas que reportar). La
   "estabilidad" que sí se puede medir es **sensibilidad a los pesos**, que se
   expone en `POST /sensitivity` (recalcula con otros pesos y devuelve
   `cambios_de_orden`, `se_mantiene_top1`). No es una validación de calidad.

## 2. M2: preguntas adaptativas (escenarios sintéticos)

4 escenarios (P01, P04, P08, P10) × 5 respuestas sintéticas cada uno:

| Indicador | Valor observado |
|---|---|
| Preguntas realizadas | 14 en total (5, 2, 2, 5 por escenario) |
| Ganancia de información | 0.5436 – 1.0 bits (mediana 0.8113) |
| Motivos de parada | 2 × `limite_de_preguntas`, 2 × `ranking_estable` |
| Escenarios donde cambia el top-3 | 2/4 |
| Escenarios donde baja el número de candidatas | **0/4** |
| Entropía del top-3 (inicial → final) | P01 1.5831 → 1.5824 bits |

Cómo se calcula (ver `recommender/adaptive_questions.py`):

- Prior **uniforme** sobre las carreras candidatas actuales.
- Cada pregunta candidata es una partición binaria (¿la carrera contiene la
  etiqueta / cumple la preferencia?).
- Ganancia = `H(prior) − E[H(post)]` en bits; se pregunta primero la mayor.
- Parada: límite de preguntas, ranking estable (3 candidatas, sin empate en el
  top-1, margen ≥ 10 puntos y ≥ 2 preguntas) o el estudiante respondió "no sé"
  3 veces. Con 3 recomendaciones se exige ganancia ≥ 0.15 bits; si faltan
  candidatas, ≥ 0.05 bits.

**Limitación honesta y visible**: en estos 4 escenarios las preguntas **no**
redujeron el número de candidatas (0/4). La razón es la regla de rechazo: una
carrera deja de ser candidata solo si el estudiante rechaza *todas* sus
etiquetas de interés; con perfiles multiactividad, rechazar una etiqueta no
elimina carreras. La pregunta sirvió para reordenar el top-3 (2/4), no para
descartar. Es un resultado mecánico, no una falla: debe presentarse así.

## 3. Catálogo (EDA)

| Indicador | Valor |
|---|---|
| Carreras / perfiles de demo | 40 / 10 |
| Vocabulario de intereses | 49 etiquetas |
| Tipo | 26 universitarias, 14 técnicas |
| Áreas | Tecnología 8, Negocios 8, Ingeniería 6, Salud 6, Sociales 4, Arte 3, Industria 3, Servicios 2 |
| Duración | 3 años (14), 5 años (24), 6 años (1), 7 años (1) |
| Pensión mínima referencial | min 0, mediana 0, max 900 |
| Pensión máxima referencial | min 700, mediana 2000, max 4500 |
| Carreras con mínimo 0 | 33/40 (se rotula "0 referencial") |
| Filas incompletas (sin intereses, requisitos, cursos o salidas) | 0 |
| Perfiles sin presupuesto / sin intereses | 0 / 0 |

Consecuencia para el jurado: el catálogo es pequeño y limpio, pero el
`costo_min = 0` en 33 de 40 carreras obliga a **no** interpretarlo como
gratuidad; por eso la verificación del texto marca la palabra "gratis" como
contradicción grave.

## 4. Cómo están construidas las métricas (para poder auditarlas)

- **Similitud de intereses**: `(1 − 0.15)·recall_léxico + 0.15·coseno_caracteres`.
  El recall léxico es `(|exactas| + 0.8·|léxicas| + 0.6·|grupo semántico|) / |intereses del estudiante|`.
  El coseno se calcula con TF-IDF de **caracteres** (3–5 gramas) entre las
  etiquetas del estudiante y las de la carrera. No se usan embeddings ni LLM:
  es reproducible sin GPU y sin red.
- **Pesos**: intereses 0.55, académico 0.25, fortalezas 0.10, preferencias 0.10.
  Se **renormalizan** cuando falta un componente:
  `afinidad = 100 × Σ(p_k·c_k)/Σ(p_k)`. Consecuencia: con solo intereses, la
  afinidad es directamente el score de intereses; al agregar notas, cambia.
- **Evidencia**: `fuerte` (etiqueta literal), `moderada` (variante léxica),
  `debil` (solo grupo semántico). El umbral de candidatura es 0.05.
- **Incertidumbre**: no hay intervalos de confianza ni probabilidades. La
  entropía de las preguntas es una heurística de exploración sobre el conjunto
  de candidatas, no una distribución de probabilidad vocacional.

## 5. Lo que NO se puede afirmar (y por qué)

1. **No hay accuracy ni precisión predictiva**: no existe variable de resultado
   ("qué estudió y cómo le fue"). Cualquier cifra de acierto sería inventada.
2. **Los escenarios M2 son sintéticos**: las respuestas ("sí", "no", "no sé")
   las escribió el equipo, no estudiantes. Sirven para mostrar la mecánica.
3. **No hay validación con orientadores**: los grupos semánticos y la
   clasificación de preferencias son una propuesta del equipo; un orientador
   debería revisarlos (sobre todo las 5 recomendaciones con evidencia débil).
4. **Costos referenciales sin fuente por fila**: no hay fecha ni enlace
   institucional; la familia debe verificar en cada institución.
5. **Un solo equipo y un solo entorno**: los tiempos de LLM (17 s a 346 s) son
   de CPU sin GPU; no representan un servidor con aceleración.
6. **Perfiles ficticios**: P01–P10 están en el CSV del patrocinador y no
   corresponden a menores reales.

## 6. Reproducir

```powershell
python scripts/audit_m0.py            # auditoría del baseline
python scripts/compare_m0_m1.py       # -> m0_vs_m1.json
python scripts/run_m2_scenarios.py    # -> m2_escenarios_sinteticos.json
python scripts/eda_stats.py           # -> eda_resumen.json
```

