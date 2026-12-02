# Auditoría estadística y validación científica (fase 3)

Sistema de orientación vocacional UNI 2026. Este informe audita **lo que el motor
calcula de verdad**, mide su estabilidad y su pertinencia, y documenta los límites
experimentales. Todos los números provienen de los scripts de `scripts/` sobre el
catálogo Manantial (40 carreras, 10 perfiles ficticios) y están en
`reports/results/`. No se reporta acierto ni significancia: no existe variable de
resultado observada.

## 0. Resumen ejecutivo: los cinco hallazgos para el jurado

1. **La aritmética publicada es reconstruible y se auditó fila por fila.** En las
   129 carreras puntuadas, `Σ aporte_puntos = puntaje_afinidad` y la evidencia de
   intereses coincide con su fórmula documentada (0 discrepancias). La auditoría
   encontró **un defecto real**: `Career.es_tecnico` comparaba con tilde, así que
   **ninguna de las 40 carreras era técnica** y la preferencia por formación
   técnica no discriminaba. Corregido, con prueba de regresión; efecto medido: en
   P06 (que pide "programa técnico") el top-3 pasa de `C32, C29, C08` a
   `C32, C29, C31`.
2. **La pertinencia tiene un costo visible: 5 de 30 recomendaciones del top-3 se
   sostienen solo en un grupo semántico** (P04 1, P08 1, P10 3). En **P10 las tres
   son débiles**: el perfil no tiene ninguna coincidencia literal y sus etiquetas
   ("música", "videos") solo se proyectan por el diccionario del equipo. Se
   propone presentarlas como *exploratorias* y pedir confirmación antes de
   tratarlas como recomendación firme; no se cambió el puntaje.
3. **La ablación muestra de dónde sale la cobertura y qué es decorativo.** Quitar
   la similitud semántica baja la cobertura de 10/10 a 7/10 perfiles con ≥3
   candidatas (Jaccard del top-3 0.78). Quitar fortalezas o preferencias deja el
   top-3 casi igual (Jaccard 0.90 y 0.82). La cobertura la sostiene la
   similitud, no los componentes de peso 0.10.
4. **El ranking es robusto en el top-1 y frágil en el orden del top-3.** 10 000
   simulaciones Dirichlet por perfil y κ: con la incertidumbre más alta (κ=50)
   el top-1 se conserva en ≥ 80 % de las simulaciones de cada perfil y el Jaccard
   medio del top-3 es 0.925; con κ=1000 sube a 0.997. Es robustez frente a pesos,
   **no** probabilidad de éxito.
5. **El cuello de botella de la experiencia no es el modelo, es la cuota.** En la
   corrida real de 10 perfiles con `qwen/qwen3.8-27b`, 8 turnos tardaron 1.7–2.5 s
   y 2 turnos 34 s y 58 s: todo el exceso fue espera por reinicio de cuota. Se
   implantó un **tope interactivo configurable (8 s)** separado del techo del
   benchmark (45–70 s): al superarse, el turno se responde con el motor y se avisa
   en el texto. El modelo sigue redactando cuando hay cuota.

Otros hallazgos (detallados abajo): doble contabilización estructural entre
intereses y fortalezas (Spearman 0.52; 30/30 del top-3 usan el mismo diccionario),
"carrera corta" y "técnico" son la **misma partición** del catálogo (Jaccard 1.0),
la ganancia de información esperada de las preguntas sobreestima en dos órdenes de
magnitud la realizada (26.7 bits vs 0.19 bits recortados; **−0.42 bits** si el
cambio de entropía se publica con signo), y 2 de 10 perfiles no tienen
ninguna carrera con costo mínimo registrado (frontera de Pareto vacía).

## 1. Auditoría matemática

Módulos inspeccionados: `recommender/preprocessing.py`, `similarity.py`,
`scoring.py`, `affordability.py`, `adaptive_questions.py`; informes
`reports/methodology.md`, `reports/resumen_estadistico.md`,
`reports/llm_comparison.md`. Fórmulas completas y notación en
`docs/metodologia_matematica.md`.

### 1.1 Verificación de fórmulas (artefacto: `auditoria_matematica.json → invariantes`)

| Comprobación | Resultado |
|---|---|
| Filas puntuadas revisadas | **129** (10 perfiles) |
| `Σ aporte_puntos == puntaje_afinidad` | **sin errores** (tolerancia 1e-3 por redondeo a 4 decimales) |
| `e_j == 0.85·recall + 0.15·cos_chars` recalculado | **sin errores** |
| Carreras técnicas detectadas | **14** (antes: 0; defecto corregido) |

### 1.2 Defectos y riesgos identificados

| # | Problema | Evidencia | Estado |
|---|---|---|---|
| 1 | **Comparación con tilde**: `es_tecnico` devolvía `False` para "Programa técnico"; el componente de preferencias era constante | `solapamiento_preferencias` mostraba `carreras_tecnicas: 0` | **Corregido** (`normalize_ascii`) + regresión |
| 2 | **Doble contabilización estructural** intereses ↔ fortalezas: ambos usan el mismo diccionario de grupos | Spearman 0.5246 (n=129); 30/30 del top-3 tienen fortalezas>0 vía ese diccionario | Documentado; no se reponderó sin validación humana |
| 3 | **Redundancia de criterios**: "carrera corta" y "técnico" son la misma partición en este catálogo | Jaccard 1.0 (14 = 14, intersección 14) | Documentado; el criterio de tipo no se aplica si piden ambos |
| 4 | **Ponderaciones arbitrarias** no validadas externamente | 0.55/0.25/0.10/0.10 sin fuente empírica | Cuantificado con Monte Carlo (§4) |
| 5 | **Sesgo por área**: afinidad media 60.5 (Negocios) vs 44.1 (Ingeniería); sobre-representación en top-3 de Servicios (índice 2.0) y sub-representación de Ingeniería (0.44) | `sesgo_area` | Documentado; depende de la composición del catálogo |
| 6 | **Sesgo por cantidad de etiquetas**: sin efecto sobre la afinidad media (Spearman −0.106), leve sobre la frecuencia en top-3 (+0.318) | `sesgo_etiquetas`; el catálogo tiene 2–3 etiquetas por carrera | Documentado como limitación del catálogo |
| 7 | **Cobertura académica sin varianza**: todos los pares (perfil, carrera) tienen cobertura 1.0 | `sesgo_cobertura_notas` (Spearman `null` por varianza cero; 30/30 del top-3 con cobertura alta) | Documentado |
| 8 | **Escala ordinal tratada como intervalo** (promedio de códigos) | Sensibilidad: `lineal` τ mediana 1.0 (0 cambios de top-3); `estricta` τ 0.9965, **1** perfil cambia el top-3, 0 el top-1 | Aceptado con evidencia de baja sensibilidad |
| 9 | **Inestabilidad de rankings**: 6 filas empatadas, 2 perfiles con margen top-1/top-2 < 1 punto (P01 0.23, P09 0.00); margen mediano 7.58 | `empates` | Publicado como `empate_con` (grupo completo) |
| 10 | **Similitud de caracteres**: separa evidencia real de parecido superficial (AUC 0.71), pero en coincidencias solo por grupo su media es 0.042 (aporta ≈0.006 puntos) y el **máximo sin evidencia es 0.3524, por encima del umbral 0.35** del método `tfidf` | `similitud_caracteres` | Con `tfidf` una pareja sin coincidencia literal ni de grupo califica como evidencia (no ocurre con `hybrid`, que exige literal/léxica/grupo) |

**Interpretación honesta**: los puntos 2, 3 y 6 no son "errores de fórmula" sino
**decisiones de modelado** que reparten la misma señal en dos componentes. Se
cuantifican y se dejan como están porque reponderarlas sin validación humana
sería sustituir un supuesto por otro; lo que sí se corrigió fue el defecto 1, que
anulaba un criterio por completo.

## 2. Auditoría de pertinencia: las cinco recomendaciones con evidencia débil

Artefacto: `reports/results/evidencia_debil.csv` (una fila por caso, con aportes
por componente, etiquetas que activaron la coincidencia y alternativas con
evidencia fuerte en la misma área).

| Perfil | Pos. | Carrera | Afinidad | Etiquetas que activaron la coincidencia | Componentes (int/acad/fort/pref) |
|---|---|---|---|---|---|
| P04 | 3 | C22 Ciencias de la Comunicación | 57.30 | `atender personas`, `idiomas`, `viajar` → `movilidad_global` | 0.513 / 0.667 / 0.667 / — |
| P08 | 3 | C24 Trabajo Social | 73.33 | `debatir`, `leer`, `sociedad` → `social_legal` | 0.515 / 1.000 / 1.000 / 1.000 |
| P10 | 1 | C30 Diseño y Desarrollo Web (técnica) | 42.12 | `música` → `creatividad_diseno`; `videos` → `creatividad_diseno`, `tecnologia_digital` | 0.341 / 0.500 / 0.667 / — |
| P10 | 2 | C22 Ciencias de la Comunicación | 40.26 | `música`, `videos` → `creatividad_diseno` | 0.371 / 0.500 / 0.333 / — |
| P10 | 3 | C35 Gastronomía (técnica) | 38.71 | `música`, `videos` → `creatividad_diseno` | 0.346 / 0.500 / 0.333 / — |

Por qué fueron seleccionadas:

- **P04**: sus intereses son de movilidad global (`idiomas`, `viajar`,
  `atender personas`); C22 comparte el grupo porque "contar historias" también
  pertenece a `movilidad_global`. No hay ninguna etiqueta literal en común.
- **P08**: `debatir/leer/sociedad` caen en `social_legal`, el mismo grupo de
  Derecho (C21, afinidad 90.32) y Trabajo Social (C24). C24 entra por el grupo,
  no por etiqueta; su afinidad alta (73.33) la produce el resto de componentes.
- **P10**: el perfil **no tiene coincidencias literales con el catálogo**; solo
  aporta dos etiquetas extra ("música", "videos") que el diccionario proyecta.
  Por eso *todo* su top-3 es débil y con afinidad baja (38–42).

Tratamiento propuesto (implementado como **rotulado**, no como cambio de puntaje):

1. Las carreras `debil` viajan en la tarjeta con
   `nivel_evidencia_intereses = "debil"` y una advertencia explícita que distingue
   coincidencia por grupo semántico de variante ortográfica (antes ambas compartían
   el mismo texto).
2. El agente propone una pregunta de confirmación de intereses de las carreras del
   top-3 antes de tratarlas como recomendación firme. Medido: P10 recibe
   `interes:diseño` (ganancia 1.0 bits), P04 y P08 reciben
   `interes:ayudar a personas` (0.95 bits). La pregunta no reemplaza el rótulo:
   ambos mecanismos se muestran juntos.
3. En el informe y en la demo se presentan como **alternativas exploratorias**:
   P10 no debe leerse como "estas tres carreras son tu vocación", sino como
   "no tengo evidencia literal; exploremos estas tres etiquetas".
4. **No** se subió el umbral ni se descartaron carreras para "mejorar" la
   cobertura: P10 conserva sus tres candidatas rotuladas.

Costo de esta decisión: la cobertura sigue siendo 10/10 con ≥3 candidatas, pero
5/30 del top-3 son exploratorias. Se prefiere cobertura rotulada a cobertura
aparente.

## 3. Estudio de ablación

Artefacto: `reports/results/ablacion.csv` + `reports/figures/ablacion_componentes.png`.
Cada variante se recalcula con el mismo motor; solo cambia similitud, pesos
(un 0 elimina el componente y el resto se renormaliza) o umbral.

| Variante | Perfiles con ≥3 | Candidatas (media) | Top-3 fuerte | Top-3 débil | Perfiles con empate top-1 | Filas empatadas | Áreas distintas en top-3 | Jaccard vs completo | τ media del ranking |
|---|---|---|---|---|---|---|---|---|---|
| **completo** (híbrido 0.55/0.25/0.10/0.10) | 10/10 | 12.9 | 83.3 % | 16.7 % | 1 | 4 | 1.9 | — | — |
| sin similitud semántica (`exact`) | 7/10 | 4.6 | 83.3 % | 0 % | 3 | 22 | 1.5 | 0.783 | 0.825 |
| sin académico | 10/10 | 12.9 | 83.3 % | 16.7 % | 1 | 6 | 1.8 | 0.850 | 0.874 |
| sin fortalezas | 10/10 | 12.9 | 83.3 % | 16.7 % | 1 | 4 | 1.9 | 0.900 | 0.943 |
| sin preferencias | 10/10 | 12.9 | 83.3 % | 16.7 % | 1 | 8 | 2.0 | 0.820 | 0.890 |
| solo literal (M0 0.70/0.30) | 7/10 | 4.6 | 83.3 % | 0 % | 4 | 28 | 1.6 | 0.583 | 0.593 |
| solo semántico (grupos) | 10/10 | 12.8 | 80.0 % | 20.0 % | 3 | 82 | 1.9 | 0.870 | 0.945 |
| solo caracteres (TF-IDF) | 7/10 | 4.8 | 83.3 % | 3.3 % | 1 | 2 | 1.6 | 0.783 | 0.861 |

Lectura correcta de la tabla:

- **Cobertura ≠ precisión.** Que `completo` tenga 12.9 candidatas medias no dice
  que acierte más: dice que filtra menos. `solo literal` es el más restrictivo y
  no por eso el más exacto.
- El **único componente que cambia la cobertura** es la similitud semántica
  (7→10 perfiles con ≥3). Los grupos semánticos y el coseno de caracteres son
  redundantes entre sí para la cobertura (12.8 vs 12.9 candidatas).
- **Fortalezas y preferencias mueven el orden, no la cobertura**: Jaccard 0.90
  (≈10 % de las posiciones del top-3 cambian) y τ media 0.94/0.92. Su peso
  (0.10 + 0.10) es consistente con ese efecto acotado.
- Quitar el académico cambia el 20 % del top-3 (Jaccard 0.80, τ 0.857): es el
  segundo componente en impacto, coherente con su peso 0.25.
- Los métodos menos exigentes generan **más empates** (22–83 filas frente a 6 del
  modelo completo): al no usar el coseno de caracteres, más carreras empatan. El
  `empate_con` corregido los reporta completos.
- La diversidad de áreas en el top-3 baja con los métodos restrictivos (1.5–1.6
  frente a 1.9): filtrar más concentra las recomendaciones en menos áreas.

## 4. Simulación Monte Carlo de pesos

Artefactos: `reports/results/monte_carlo.csv` (387 filas: 3 κ × 10 perfiles ×
candidatas), `monte_carlo_resumen.json` y
`reports/figures/monte_carlo_*.png`.

### 4.1 Diseño y por qué estos parámetros

Los pesos son proporciones no negativas que suman 1; la familia natural sobre ese
símplex es **Dirichlet**, centrada en los pesos configurados con `α = κ·w₀`:

```
E[w_k] = w₀_k                            (los pesos simulados promedian los configurados)
SD[w_k] = sqrt(w₀_k·(1−w₀_k)/(κ+1))
κ = 50    → SD(intereses) ≈ 0.069   "no estamos seguros de los pesos"
κ = 200   → SD ≈ 0.035              escenario intermedio
κ = 1000  → SD ≈ 0.016              control de perturbación mínima
10 000 simulaciones por perfil y κ, semilla 20260101 (reproducible)
```

κ controla una sola cosa —cuánta incertidumbre hay sobre la decisión de
ponderación— y por eso se reportan tres niveles en lugar de un número elegido a
dedo. La simulación usa la **misma** fórmula de agregación (renormalización
incluida): la matriz de componentes se calcula una vez por perfil y solo cambian
los pesos.

**Lo que NO mide**: no varía el conjunto de candidatas (el filtro no depende de los
pesos), no varía los datos de entrada y no dice nada sobre acierto vocacional. Las
frecuencias son robustez frente a pesos alternativos.

### 4.2 Resultados

| κ | Jaccard medio del top-3 | Peor perfil (Jaccard) | P(top-1 conservado) mínima | Interpretación |
|---|---|---|---|---|
| 50 | **0.925** | 0.825 (P01) | 0.800 (P02) | el orden del top-3 es sensible; el top-1 casi siempre se mantiene |
| 200 | 0.967 | 0.891 (P08) | 0.985 (P02) | muy estable |
| 1000 | 0.997 | 0.979 (P08) | 1.000 (P01) | perturbación mínima, ranking prácticamente idéntico |

- **Estabilidad por perfil**: los 10 perfiles tienen Jaccard ≥ 0.825 incluso en el
  escenario más incierto; el peor caso pasó a ser **P01**, cuyo top-3 con la build
  congelada son tres programas técnicos de 3 años (`C28`, `C27`, `C30`) muy
  próximos entre sí: al perturbar los pesos, el segundo y el tercer puesto
  intercambian. P09 (dos carreras casi empatadas en el ranking original) sigue en
  0.89+ para κ ≥ 200.
- **Sensibilidad por carrera** (`monte_carlo_resumen.json → por_kappa`): las
  carreras que más se mueven son las de afinidad intermedia; las que aparecen en
  el top-3 con `freq_top3 = 0.5` en κ=200 lo hacen en la mitad de las
  simulaciones, es decir, su presencia depende del peso elegido.
- **Los empates desaparecen** con pesos continuos: los 6 empates del ranking
  original se rompen con cualquier perturbación. Consecuencia honesta: el
  desempate por `id` del motor es una decisión arbitraria que solo importa cuando
  el margen es exactamente 0 (P09).
- **Heatmap** (`monte_carlo_heatmap_top3_kappa200.png`): frecuencia de aparición en
  el top-3 por perfil y carrera; las columnas oscuras son carreras que aparecen
  para casi todos los perfiles y las celdas aisladas son recomendaciones
  dependientes del peso.

## 5. Optimización multiobjetivo (frontera de Pareto)

Artefactos: `reports/results/pareto.csv` (282 filas), `pareto_resumen.json` y
`reports/figures/pareto_*.png`.

### 5.1 Reglas aplicadas

- Objetivos: **maximizar afinidad** y **minimizar costo referencial**; la
  **duración** solo entra como tercer objetivo cuando el estudiante pidió
  explícitamente terminar antes (`carrera_corta`: P01, que pide "carrera corta
  para trabajar pronto"). Sin esa preferencia, la duración es informativa.
- Se evalúan **escenarios separados**: `costo_min_registrado`, `costo_max` y
  `costo_min_literal` (este último solo para mostrar el efecto de leer el 0 como
  gratis).
- **Nunca se usa el punto medio** del rango y **nunca** se asume que
  `costo_min = 0` es gratuidad: en el escenario principal esas carreras quedan
  fuera del eje de costo y se cuentan como excluidas.
- El **ranking vocacional se conserva aparte**: una carrera puede ser top-1
  vocacional y estar dominada en costo; el CSV trae `rango_afinidad`,
  `en_top3_vocacional` y `delta_*_vs_max`.

### 5.2 Resultados

| Perfil | Top-3 vocacional | Frontera (costo mínimo registrado) | Candidatas con costo mínimo registrado | Excluidas por `costo_min = 0` |
|---|---|---|---|---|
| P01 | C28, C27, C30 | C30 | 6 | 9 |
| P02 | C12, C11, C15 | **vacía** | 0 | 13 |
| P03 | C26, C39, C19 | C26, C39 | 4 | 5 |
| P04 | C40, C20, C22 | C20 | 1 | 11 |
| P05 | C36, C35, C16 | C20 | 2 | 8 |
| P06 | C32, C29, C31 | **vacía** | 0 | 12 |
| P07 | C09, C02, C10 | C04 | 1 | 12 |
| P08 | C21, C18, C24 | C04 | 1 | 13 |
| P09 | C17, C37, C18 | C20 | 3 | 13 |
| P10 | C30, C22, C35 | C30 | 6 | 9 |

Hallazgos:

1. **La información de costo mínimo está casi ausente**: 33 de 40 carreras tienen
   `costo_min = 0`; en 8 de 10 perfiles quedan 1–6 candidatas comparables y en
   **P02 y P06 ninguna** (13 y 12 candidatas elegibles, todas con costo mínimo 0).
   Cualquier "recomendación por presupuesto" sobre el costo mínimo sería ficción:
   el sistema lo dice en lugar de inventarlo.
2. Por eso el escenario útil es el de **costo máximo** (todas las carreras tienen
   dato): ahí sí hay fronteras con 1–4 elementos y aparecen los compromisos
   reales (afinidad alta con pensión alta vs. afinidad menor con pensión menor).
3. **El ranking vocacional y el económico no coinciden**: en P01 el top-1
   vocacional (C28) está en la frontera de costo máximo, pero su frontera de
   costo mínimo son dos técnicas de menor afinidad (C03, C30). Ese es exactamente
   el compromiso que la familia debe ver.
4. El escenario `costo_min_literal` está en el CSV **para exhibir el error**:
   convierte a 33 carreras en "gratuitas" y hace que dominen a todas por costo.
   No se usa para recomendar.

## 6. Evaluación de preguntas adaptativas

Artefactos: `reports/results/preguntas_adaptativas.csv` (99 pasos),
`preguntas_adaptativas_resumen.json` (incluye la auditoría de la entropía).

### 6.1 Auditoría de la función de entropía

`verificacion_entropia` compara la implementación con valores calculados a mano:

| Caso | Valor | Comprobación |
|---|---|---|
| `H(uniforme 8)` | 3.0 bits | coincide con `shannon_entropy` |
| ganancia partición 4/4 | 1.0 bit | coincide con el cálculo manual |
| ganancia partición 6/2 | 0.8113 bits | coincide |
| ganancia partición 1/7 | 0.5436 bits | coincide |
| partición degenerada (8/0) | 0.0 bits | no se pregunta |
| `H([0.9, 0.05, 0.05])` | 0.5690 bits | coincide |

Supuestos documentados (y sus consecuencias): prior uniforme sobre las candidatas,
partición binaria por etiqueta, y **las respuestas "no sé"/"prefiero no responder"
no entran en el cálculo**. Esto último implica que la ganancia esperada supone
colaboración; se midió su efecto con la política `no_se`.

### 6.2 Escenarios sintéticos (rotulados como tales)

Tres políticas de respuesta generadas por regla, sobre los 10 perfiles:

| Política | Preguntas | Perfiles donde cambia el top-3 | Δ candidatas | Δ empates | Ganancia esperada | Ganancia **realizada** (recortada en 0) | ΔH **firmado** de candidatas | Δ margen top-1/top-2 |
|---|---|---|---|---|---|---|---|---|
| `afin` (responde según la carrera top-1) | 35 | 2/10 | **+6** | 0 | 26.70 bits | **0.19 bits** | **−0.42 bits** | **+16.09** |
| `no_se` (siempre "no estoy seguro/a") | 26 | 0/10 | 0 | 0 | 21.27 bits | **0.00 bits** | 0.00 bits | 0.00 |
| `rechazo` (siempre "no me interesa") | 38 | 0/10 | −4 | 0 | 28.33 bits | **0.47 bits** | +0.47 bits | 0.00 |

Lectura:

1. **La ganancia esperada sobreestima la realizada en dos órdenes de magnitud**
   (26.70 vs 0.19 bits). Motivo: la partición no elimina candidatas porque el
   filtro solo descarta una carrera si se rechazan *todas* sus etiquetas, y los
   perfiles son multiactividad. La fórmula describe la partición, no el efecto.
   **Las dos cifras no son comparables entre sí: la auditoría completa de la
   brecha, con el techo de filtro medido (16.80 bits), está en §11.1.**
1b. **El cambio de entropía se publica con signo.** La columna «realizada»
   recorta en 0 y por eso no puede contar los pasos que **amplían** el conjunto;
   `cambio_entropia_candidatas_bits` sí. Con la política `afin` el total firmado
   es **−0.42 bits** (1 de 35 pasos, P01, 15 → 23 candidatas): responder puede
   *aumentar* la incertidumbre, y el informe debe decirlo en vez de mostrar 0.00.
2. **Las preguntas sí afinan la decisión**: con la política `afin` el margen entre
   top-1 y top-2 crece **+16.09 puntos** en total y 2 de 10 perfiles cambian el
   top-3. Ese es el beneficio real: desempatar, no reducir.
3. **Aceptar intereses puede aumentar candidatas** (+6): agregar etiquetas amplía
   el numerador de `e_j` y admite carreras nuevas. No es un error; es la mecánica.
4. **Cuando el estudiante no colabora, la ganancia realizada es 0 y el motor se
   detiene por `estudiante_no_brinda_mas_informacion`** (26 preguntas antes de
   parar): no se insiste indefinidamente.
5. No se fuerza la reducción de candidatas: 0 de 10 perfiles reducen con la
   política `afin` y el sistema lo reporta como resultado, no como fallo.

### 6.3 Límites del experimento

- Las respuestas son sintéticas y las escribió una regla, no estudiantes.
- La política `afin` usa la carrera top-1 del propio motor (razonamiento
  circular): sirve para medir mecánica, no para estimar satisfacción.
- No se mide si la pregunta fue *comprensible* para un adolescente; eso requiere
  la validación humana de §7.

## 7. Validación humana

Artefactos: `reports/results/validacion_humana.csv` (plantilla),
`validacion_humana_clave.csv` (clave de anonimización),
`validacion_humana_concordancia.json`, `reports/rubrica_validacion_humana.md`.

### 7.1 Qué se entrega

| Elemento | Estado |
|---|---|
| Plantilla de evaluación | **40 filas** = 10 perfiles × 2 fuentes × 2 evaluadores |
| Fuentes anonimizadas | `motor_determinista` y `llm:qwen/qwen3.8-27b`, etiquetadas **A/B** por perfil con orden barajado (semilla fija 20260101) |
| Texto a evaluar | respuesta completa de cada fuente (texto + hasta 3 carreras) |
| Criterios | `pertinencia`, `evidencia`, `preparacion_academica`, `utilidad`, `claridad`, `respeto_preferencias` (1–5) |
| Valoraciones | **vacías**: `estado = pendiente` en las 40 filas |
| Concordancia | `{"estado": "sin_valoraciones"}` — no se calcula nada hasta que haya datos |

La clave (`validacion_humana_clave.csv`) es el único archivo que dice qué fuente
generó cada respuesta; debe permanecer cerrada hasta terminar de puntuar. La
anonimización oculta también el modelo, no solo el orden.

### 7.2 Medidas de concordancia preparadas

| Medida | Cuándo se usa | Implementación |
|---|---|---|
| Kappa de Cohen **ponderada (cuadrática)** | 2 evaluadores por ítem, escala ordinal 1–5 | `analysis/validacion_humana.py::kappa_ponderada` |
| **Alfa de Krippendorff (métrica ordinal)** | 3+ evaluadores o datos faltantes | `alfa_krippendorff_ordinal` |
| Acuerdo exacto (%) y diferencia media absoluta | referencia descriptiva | `analizar_concordancia` |

Bandas de interpretación (Landis y Koch) documentadas en la rúbrica. Las dos
medidas están probadas con casos conocidos (perfecta = 1, opuesta = −1) y la alfa
con la propiedad de invariancia al orden de los evaluadores.

### 7.3 Por qué no hay resultados de concordancia

No se generaron valoraciones automáticas: sería inventar datos humanos. El
informe queda explícitamente en `sin_valoraciones` y esa es la respuesta correcta
mientras no haya dos personas que puntúen.

## 8. Auditoría de autonomía del agente

Artefactos: `reports/results/traza_autonomia_live.json` (4 turnos reales con
`qwen/qwen3.8-27b`), `traza_autonomia_mock.json` (offline) y
`validacion_humana_llm.json` (10 perfiles reales).

### 8.1 Separación de responsabilidades

| Capa | Quién decide | Evidencia en la traza |
|---|---|---|
| Decisiones del LLM | `presentar_respuesta` y sus argumentos (qué carreras citar, cómo explicarlas); en el bucle también `consultar_carrera` | `decisiones_del_llm` con `origen = "llm"` |
| Reglas deterministas | `actualizar_perfil` (extracción de etiquetas), `recomendar_carreras`, `siguiente_pregunta` en el flujo rápido | `reglas_deterministas` con `origen = "determinista"` |
| Herramientas ejecutadas | `toolbox.execute` con validación Pydantic | `herramientas_ejecutadas` |
| Resultados calculados | afinidad, costos, viabilidad y tarjetas | `tarjetas_del_motor` |
| Redacción final | mensaje del modelo validado por la puerta de calidad; si falla, texto del motor | `calidad` y `texto_final` |

### 8.2 Evidencia real (4 turnos)

| Turno | Mensaje | Flujo | Herramientas elegidas por el LLM | Herramientas del motor | Llamadas |
|---|---|---|---|---|---|
| 1 | "me gusta programar y resolver problemas…" | rápido | `presentar_respuesta` | `actualizar_perfil`, `recomendar_carreras`, `siguiente_pregunta` | 1 |
| 2 | "Sí, me interesa crear aplicaciones" | rápido | `presentar_respuesta` | ídem | 1 |
| 3 | "¿De qué trata C28 y cuánto cuesta al mes?" | **bucle** | **`consultar_carrera` + `presentar_respuesta`** | — | 2 |
| 4 | P04: "Me gustan los idiomas y viajar…" | rápido | `presentar_respuesta` | `actualizar_perfil`, `recomendar_carreras`, `siguiente_pregunta` | 1 |

Conclusiones:

1. **La restricción a `presentar_respuesta` no eliminó la capacidad de elegir
   herramientas.** El turno 3 (consulta específica de carrera + costo) salió del
   flujo rápido y el modelo eligió `consultar_carrera` y luego cerró con
   `presentar_respuesta`; las herramientas ofrecidas fueron
   `recomendar_carreras, consultar_carrera, evaluar_costos, presentar_respuesta`.
2. **El agente sigue actualizando el perfil y adaptando preguntas** (turnos 1, 2 y
   4) aunque esas operaciones ya no las decida el LLM: son reglas deterministas
   visibles en la traza, no efectos ocultos.
3. **En los 10 perfiles reales, la elección estructurada del modelo coincidió con
   el top-3 del motor (10/10)**. El modelo conserva libertad (los argumentos y el
   texto son suyos) pero no contradice al motor, que es el objetivo del diseño.
4. **La puerta de calidad actuó en 3 de 4 turnos** del trazo (`reemplazado_por_calidad`):
   el modelo cerró con "…", con una frase sin punto final o con dos palabras. El
   bloque estructurado (tarjetas + mensaje del contrato) se conservó; solo se
   sustituyó la introducción por la del motor. **Hallazgo**: el criterio "termina
   en frase completa" es demasiado estricto para el mensaje terminal, porque el
   motor añade después la pregunta pendiente. Propuesta (no aplicada para no
   alterar la puerta validada en la fase 2): permitir que el mensaje del contrato
   termine en "?" o ":".

### 8.3 Eficiencia conservada

- Turnos 1, 2 y 4: **1 llamada** al LLM, 1.4–1.9 s de latencia del modelo,
  1 660–1 710 tokens totales.
- Turno 3 (necesitaba datos concretos): 2 llamadas, 2.1 s y 3 478 tokens (una
  consulta específica cuesta el doble de contexto, y aun así son 2.5 s).
- No hay bucles reintroducidos: `LLM_MAX_TOOL_CALLS=4`, `LLM_MAX_TOOL_EXECUTIONS=4`,
  `LLM_MAX_TOOLS_SENT=3` y deduplicación por firma siguen activos, y la traza
  muestra `herramientas_omitidas` cuando corresponde.

## 9. Control de latencia: espera por cuota

### 9.1 Lo que se implantó

| Parámetro | Para qué | Valor por defecto |
|---|---|---|
| `LLM_QUOTA_MAX_WAIT` | techo de espera en corridas de banco/diagnóstico | 20 s (el benchmark usa 45–70 s) |
| `LLM_QUOTA_MAX_WAIT_INTERACTIVO` | techo de espera del **chat** | **8 s** |
| `LLM_MODO_INTERACTIVO` | `0` desactiva el tope interactivo (lo usan los bancos) | `1` |

El tope efectivo del modo interactivo es
`min(LLM_QUOTA_MAX_WAIT, LLM_QUOTA_MAX_WAIT_INTERACTIVO)`; el agente lo fija al
construirse y lo reafirma en cada turno
(`agent/agent.py::_aplicar_modo_interactivo`, `agent/quota.py::fijar_tope`).

Comportamiento cuando la cuota no alcanza:

1. Si el reinicio está dentro del tope → espera acotada y reintenta.
2. Si está más lejos → **no espera**: responde con el motor determinista
   (`modo = determinista_por_cuota`), devuelve las mismas tarjetas calculadas y
   añade un **aviso transparente** en el texto (`aviso_cuota`), además de
   `limite_cuota_s = {interactivo_s, benchmark_s, activo_s}` en la respuesta.
3. El aviso informa el motivo y cuánto conviene esperar antes de reintentar, sin
   bloquear la interfaz.

### 9.2 Evidencia

- **Medición real de la espera**: 2 de los 10 turnos del material de validación
  tardaron 34.1 s y 58.5 s con tokens normales (~1 690): el exceso fue espera de
  cuota, no latencia del modelo (1.4–2.1 s). Esa corrida usó el techo de banco a
  propósito; en modo interactivo esos turnos habrían caído al respaldo en 8 s.
- **Trazas**: `traza_autonomia_live.json` guarda `limite_cuota_s`,
  `espera_cuota_ms` y `llm_ms` separados por turno. En los cuatro turnos la espera
  fue ~0.05–0.1 s porque la cuota estaba disponible.
- **Pruebas**: `test_tope_interactivo_es_menor_que_el_del_benchmark`,
  `test_con_tope_interactivo_no_se_espera_la_ventana_larga` (un reinicio de 40 s
  degrada a respaldo en vez de bloquear) y
  `test_respaldo_por_cuota_avisa_al_usuario_y_expone_el_limite`.

### 9.3 Lo que ya estaba y se conserva

`tiempos_ms.espera_cuota_ms` separa la espera de la latencia del modelo
(`latencia_ms` del proveedor ya la excluye), y el `ControladorCuota` respeta
`retry-after` / `x-ratelimit-reset-tokens`. La novedad de esta fase es que la
modalidad interactiva tiene su **propio** techo, distinto del de benchmark.

## 10. Entregables, reproducibilidad y límites

### 10.1 Entregables generados

| Archivo | Contenido |
|---|---|
| `reports/auditoria_estadistica.md` | este informe |
| `docs/metodologia_matematica.md` | fórmulas, variables, escalas, umbrales, supuestos |
| `reports/results/ablacion.csv` (+ `ablacion_metadatos.json`) | 8 variantes × 20 métricas |
| `reports/results/monte_carlo.csv` (+ `monte_carlo_resumen.json`) | 387 filas, 10 000 sims × 3 κ × 10 perfiles |
| `reports/results/pareto.csv` (+ `pareto_resumen.json`) | 282 filas, 3 escenarios de costo |
| `reports/results/preguntas_adaptativas.csv` (+ `..._resumen.json`) | 99 pasos, 3 políticas sintéticas |
| `reports/results/validacion_humana.csv` + `validacion_humana_clave.csv` | plantilla anónima vacía + clave |
| `reports/results/auditoria_matematica.json` + `evidencia_debil.csv` | auditoría de fórmulas y los 5 casos débiles |
| `reports/results/traza_autonomia_{live,mock}.json` | trazas de decisión por turno |
| `reports/results/validacion_humana_llm.json` | 10 respuestas reales de `qwen/qwen3.8-27b` |
| `reports/figures/*.png` | heatmap y estabilidad de Monte Carlo, 3 mapas de Pareto, ablación |
| `analysis/` | código reutilizable y testeable de todo lo anterior |
| `scripts/{auditoria_estadistica,ablacion,monte_carlo,pareto,preguntas_adaptativas,validacion_humana,traza_autonomia}.py` | scripts reproducibles |
| `tests/test_auditoria_estadistica.py` | 22 pruebas de esta fase (total del proyecto: **182**) |

### 10.2 Reproducir

```powershell
python scripts/auditoria_estadistica.py
python scripts/ablacion.py
python scripts/monte_carlo.py
python scripts/pareto.py
python scripts/preguntas_adaptativas.py
python scripts/validacion_humana.py          # plantilla vacía (sin LLM)
python scripts/traza_autonomia.py            # traza offline
python -m pytest -q                          # 311 pruebas (182 en esta fase)
```

La corrida con LLM real (`--con-llm qwen/qwen3.8-27b`) gasta cuota del proveedor;
sus resultados ya están guardados y los scripts los reutilizan sin volver a
llamar al modelo.

### 10.3 Lo que este informe NO afirma

1. **No hay accuracy, precisión predictiva ni significancia estadística**: no
   existe variable de resultado ("qué estudió y cómo le fue"). Cualquier cifra de
   acierto sería inventada.
2. Las frecuencias de Monte Carlo son **robustez frente a pesos**, no probabilidad
   de éxito profesional ni de admisión.
3. Los escenarios de preguntas son **sintéticos** y están rotulados; la política
   `afin` es circular por construcción.
4. **No hay validación humana**: la plantilla está vacía y la concordancia queda en
   `sin_valoraciones`.
5. Los costos son referenciales y sin fuente por fila; 33 de 40 carreras no tienen
   costo mínimo registrado.
6. Una sola corrida por caso en los análisis: los números de Monte Carlo sí son
   reproducibles bit a bit (semilla fija), pero los resultados de LLM dependen del
   proveedor y de la cuota del momento.
7. El catálogo es pequeño (40 carreras, 10 perfiles ficticios, 2–3 etiquetas por
   carrera): los sesgos medidos (§1.2) están acotados por ese tamaño y no se
   extrapolan.

## 11. Verificaciones finales de la fase 4

Artefactos: `reports/results/verificaciones_finales.json` (todo el detalle) y
`verificaciones_finales.csv` (traza paso a paso de §11.1).
Script reproducible: `python scripts/verificaciones_finales.py` (no usa red).

### 11.1 La brecha 26.70 vs 0.19 bits: auditoría completa

Se repitió la corrida de §6 registrando la **partición real** de cada pregunta
(qué candidatas caen dentro/fuera de la etiqueta), que no viajaba al CSV. El
replay reproduce las **99 filas publicadas con 0 discrepancias** (tolerancia
1e-6 en ganancia esperada, realizada y candidatas antes/después), así que lo que
sigue se calcula sobre los mismos datos del informe anterior.

Fórmulas verificadas contra cálculo manual (`formulas_verificadas`):

| Comprobación | Manual | Implementado |
|---|---|---|
| `H(uniforme, 8)` | 3.0 | 3.0 |
| `IG` partición 4/4 | 1.0 | 1.0 |
| `IG` partición 6/2 | 0.8113 | 0.8113 |
| `IG` partición 8/0 | 0.0 | 0.0 |
| realizada `log2(15) − log2(12)` | 0.3219 | 0.3219 |
| `question_gain` con la etiqueta en 3 de 8 | 0.9544 | 0.9544 |

Las fórmulas están bien implementadas. El problema **no es de cálculo, es de
comparabilidad**. Cinco causas, cuantificadas:

| # | Causa | Evidencia medida (política `afin`) |
|---|---|---|
| 1 | **Miden objetos distintos**: la esperada es información sobre *qué carrera* (partición del conjunto); la realizada es reducción del *número* de candidatas | 32 de 35 pasos no cambian el número de candidatas; 2 lo reducen; 1 lo aumenta |
| 2 | **Responder intereses puede AMPLIAR el conjunto** (una carrera entra al ranking si supera el umbral de evidencia) | Δ candidatas total **+6** (P01: 15 → 23); cambio firmado de entropía **−0.4241 bits** por ese único paso (P01, paso 5: **−0.6167 bits**) |
| 3 | **La esperada no es aditiva**: cada pregunta se puntúa con un prior uniforme nuevo sobre las 8 mejores (máx. 3 bits) y luego se suman | 26.70 bits vs **techo de filtro real 16.80 bits** ⇒ la suma es **1.59×** lo que un filtro podría lograr con esas mismas respuestas |
| 4 | **El "no sé" cobra esperanza y no paga realidad** | Política `no_se`: 21.27 bits esperados → **0.00** realizados, 0 filtros aplicables y ΔH firmado **0.00** |
| 5 | **El beneficio del producto está en el orden, no en el filtrado** | Δ margen top-1/top-2 **+16.09** puntos, 2/10 perfiles cambian el top-3, Δ entropía del top-3 **−0.0115** bits (prácticamente plana) |
| 6 | **El recorte en 0 ocultaba el signo** | Suma firmada **−0.4241 bits** vs 0.1926 bits recortados: sin el signo, el informe no puede decir que responder *amplió* el conjunto 15 → 23 en P01 |

Qué se puede afirmar sin forzar el resultado:

- **26.70 bits no es información obtenida.** Es la suma de heurísticas de
  exploración por pregunta; presentarla como ganancia acumulada sería un error.
- **0.19 bits no es "lo que se logró".** Mide una reducción de candidatas que el
  producto no persigue por diseño (no descarta una carrera por una sola
  etiqueta). Tampoco es el cambio de entropía: el valor firmado es **−0.42 bits**.
- La comparación válida es **26.70 (heurística) vs 16.80 (techo de filtro con las
  mismas respuestas) vs 0.19 recortado / −0.42 firmado (efecto real en el
  conjunto)**, y la mejora observable para el estudiante: **+16.09 puntos de
  margen** y 2/10 top-3.
- El techo de filtro es además un contrafactual, no una recomendación: filtrar
  por una etiqueta eliminaría carreras que el perfil podría querer explorar.

Consecuencia para el material de la presentación: no se cita "26.70 bits de
ganancia". Se cita "la heurística de selección puntúa cada pregunta con hasta
3 bits sobre las 8 mejores candidatas; el efecto medido es +16.09 puntos de
margen y 2/10 cambios de top-3 en escenarios sintéticos; el cambio firmado de
entropía del conjunto de candidatas es −0.42 bits porque una respuesta puede
ampliarlo".

### 11.2 Por qué P02 y P06 no tienen candidatas en costo mínimo

| Dato | Valor |
|---|---|
| Carreras del catálogo con `costo_min = 0` | **33 / 40** |
| De esas, con `costo_max > 0` (mínimo **no registrado**, no gratuidad) | **33 / 33** |
| P02: elegibles con evidencia suficiente | 13, **las 13 con mínimo no registrado** |
| P06: elegibles con evidencia suficiente | 12, **las 12 con mínimo no registrado** |

El escenario principal (`costo_min_registrado`) excluye del eje de costo toda
carrera con mínimo no registrado; si el 100 % de las elegibles de un perfil cae
en ese grupo, el escenario queda **vacío por construcción**. No es un error de
cálculo ni un filtro de presupuesto: `elegible` depende solo de la evidencia de
intereses (`analysis/comun.py::matriz_componentes`).

Los escenarios alternativos sí tienen frontera y muestran por qué no se imputa
el 0:

| Perfil | `costo_max` (frontera) | `costo_min_literal` (0 al pie de la letra) |
|---|---|---|
| P02 | C12 (S/ 1800, 87.45), C34 (S/ 700, 81.61) | solo C12; las 13 quedan "gratis" y el costo deja de discriminar |
| P06 | C32 (S/ 1100, 85.00), C29 (S/ 700, 69.44) | solo C32 |

Recomendación al patrocinador (no al código): registrar la pensión mínima de las
33 carreras. Mientras falte, el sistema informa "costo no registrado" en lugar
de inventarlo.

### 11.3 Programas técnicos identificados (tras corregir `es_tecnico`)

| Comprobación | Resultado |
|---|---|
| Programas técnicos | **14 / 40** (C27–C40) |
| Carreras universitarias | 26 / 40 |
| Distribución declarada del catálogo | `Programa técnico: 14`, `Carrera universitaria: 26` (coincide exactamente) |
| Defecto reproducido | `normalize("Programa técnico")` = `"programa técnico"` → `"tecnico" in ...` = **False** |
| Corrección | `normalize_ascii("Programa técnico")` = `"programa tecnico"` → **True** |
| Efecto en el motor (P06, prefiere técnico) | componente de preferencias **1.0** en C27 (técnica) vs **0.0** en C01 (universitaria) |
| Parseo de la respuesta del estudiante | `parse_type_answer("quiero un programa técnico")` → `{"tecnico"}` |

Antes de la corrección las 40 carreras daban `es_tecnico = False`: el componente
de preferencias era constante (1.0 para todas si el perfil pedía universidad,
0.0 para todas si pedía técnico) y no aportaba información.

### 11.4 Alternativas exploratorias: etiqueta explícita en JSON y en el texto

Los cinco casos de §2 ahora viajan rotulados en las tres capas:

| Capa | Campo/efecto |
|---|---|
| Motor (`engine.cards`) | `es_alternativa_exploratoria: true` (booleano por tarjeta) |
| Respuesta HTTP | dentro de `recomendaciones` y de `estado.recomendaciones` |
| Texto del agente | marca en la lista y **nota del sistema** al final si hay tarjetas débiles, escrita por el backend (no por el LLM) |

Verificación real con Groq (`openai/gpt-oss-120b`, flujos de P08 y P10): la nota
aparece cuando hay tarjetas débiles y se omite cuando el propio modelo ya las
llamó "alternativas exploratorias". Contrato fijado en
`tests/test_evidencia_exploratoria.py` (5 pruebas): 5/30 tarjetas débiles en
P04, P08 y P10.

> **No confundir con el banco de §11.1 ni con `reports/llm_comparison.md` §9.**
> Son tres experimentos distintos: (a) este §11.4 usa `openai/gpt-oss-120b` en
> Groq para comprobar el **texto** y la nota del sistema; (b) el
> `llm_comparison.md` §9 es el banco de 8 casos sobre el mismo proveedor con
> `qwen/qwen3.8-27b`, antes y después del arreglo de `es_tecnico`; (c) las
> cifras de bits de §6 y §11.1 no usan ningún LLM (motor determinista).

### 11.5 Defectos de la auditoría independiente y su corrección (cierre v1.0.0)

| # | Defecto | Estado | Corrección y prueba |
|---|---|---|---|
| 1 | `parse_budget_answer("800,50")` → 80050 y `("S/ 1.200")` → 1.2; no distinguía techo de monto exacto | **corregido** | `normalizar_numero_es` (coma decimal / punto de miles documentados) + `parse_budget_answer_detallado` con `tipo_limite` `exacto`/`inferior`/`superior`/`rango`; `apply_answer` publica `tipo_limite`, cotas y nota en `cambios`. Pruebas: `tests/test_parseo_presupuesto.py` (20) |
| 2 | `parse_preferences` concatenaba `preferencia` y `preocupacion`: en P01 «que la universidad sea muy cara» activaba la preferencia universitaria | **corregido** | Solo `preferencia` activa preferencias que puntúan; `preocupacion` alimenta banderas de contexto (`preocupacion_costo`, `cerca_casa`, `publica_beca`). Efecto: P01 top-3 `C28, C02, C01` → `C28, C27, C30`, margen top-1/top-2 0.23 → 0.91 puntos y 0 empates. Pruebas: `tests/test_preferencia_vs_preocupacion.py` (7) |
| 3 | `matplotlib` no estaba en `requirements.txt` (tampoco `pandas`), así que las figuras no se reproducían en un entorno limpio | **corregido** | `requirements.txt` declara `matplotlib>=3.8` y `pandas>=2.1`. Pruebas: `tests/test_dependencias.py` (3, incluida la comprobación de que todo import de terceros está declarado) |
| 4 | El cambio de entropía se recortaba en 0 y ocultaba los aumentos del conjunto de candidatas | **corregido** | Nueva columna `cambio_entropia_candidatas_bits` (firmada) en el CSV, los JSON y los agregados por perfil y política; `ganancia_realizada_bits` se conserva como métrica histórica recortada. Total `afin`: **−0.4241 bits** (P01, paso 5, 15 → 23). Pruebas: `tests/test_entropia_firmada.py` (3) |

Artefactos previos al arreglo, conservados sin sobrescribir:
`reports/results/historial/pref_fix/` (con su `README.md`). Los informes de §6,
§6.2, §11.1 y las figuras de Monte Carlo y Pareto se regeneraron con la build
corregida; el número de pruebas pasó de **149** a **182**.
