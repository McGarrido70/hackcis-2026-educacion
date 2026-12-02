# Metodología matemática del motor vocacional

Documento de referencia de **todo** cálculo que el sistema muestra. Cada fórmula
está escrita como está implementada en `recommender/`, con sus variables,
escalas, umbrales, supuestos y límites. La sección 12 comprueba, punto por
punto, que la implementación coincide con lo documentado; si alguna vez deja de
coincidir, el artefacto indicado falla.

> Principio: el LLM no calcula nada. Todo número visible proviene de este
> documento (motor `recommender/`). El LLM elige herramientas y redacta.

## 1. Notación

| Símbolo | Significado | Tipo / rango |
|---|---|---|
| `I` | conjunto de intereses del estudiante usados para el ranking | `set[str]`, 0–n etiquetas normalizadas |
| `C_j` | conjunto de etiquetas de interés de la carrera `j` | `set[str]`, 2–3 etiquetas en el catálogo |
| `K_j` | cursos relacionados de la carrera `j` | `tuple[str]`, 1–2 cursos |
| `N` | notas del estudiante por curso | `dict[curso → {AD, A, B, C}]` |
| `F` | fortalezas declaradas del estudiante | `set[str]` |
| `p = (p_int, p_aca, p_for, p_pref)` | pesos configurados | `(0.55, 0.25, 0.10, 0.10)` |
| `u` | umbral de evidencia de intereses | `0.05` |
| `g(x)` | codificación ordinal de la nota `x` | ver §6 |
| `S_j` | afinidad de la carrera `j` | `[0, 100]` |

Normalización de texto (`recommender/preprocessing.py`): Unicode NFKC, casefold y
colapso de espacios (`normalize`); para comparar con lo que escribe el estudiante
se quitan además las tildes (`normalize_ascii`). Las etiquetas guardadas
conservan su forma original.

## 2. Evidencia de intereses `e_j`

Tres vías de evidencia, calculadas etiqueta por etiqueta:

- **literal** (`L_j`): `I ∩ C_j`.
- **léxica** (`X_j`): etiqueta del estudiante que no está en `C_j` pero tiene
  similitud léxica ≥ 0.8 con alguna etiqueta de `C_j`. La similitud
  (`label_similarity`) es 1.0 si son iguales, 0.8 si una contiene a la otra y 0.5
  si comparten prefijo de ≥ 5 caracteres; en otro caso 0.
- **grupo semántico** (`G_j`): etiqueta del estudiante que comparte al menos un
  grupo del diccionario controlado `SEMANTIC_GROUPS` con las etiquetas de la
  carrera. Cada etiqueta cuenta **una vez** (si ya fue literal o léxica, no se
  vuelve a contar), lo que evita doble contabilización dentro del componente.

Con `n = |I|` (etiquetas del estudiante, no de la carrera):

```
recall_híbrido = min(1, (|L_j| + 0.8·|X_j| + 0.6·|G_j|) / n)
cos_chars      = coseno(TF-IDF de caracteres 3–5-gramas de I, ídem de C_j)
e_j            = 0.85·recall_híbrido + 0.15·cos_chars          (método hybrid)
evidencia      = (|L_j| > 0) or (|X_j| > 0) or (|G_j| > 0)
```

Métodos alternativos implementados (usados en el estudio de ablación y en
`POST /sensitivity`, no en producción):

| `similitud` | `e_j` | `evidencia` |
|---|---|---|
| `exact` (M0) | `|L_j| / n` | `|L_j| > 0` |
| `jaccard` | `|I ∩ C_j| / |I ∪ C_j|` | `|L_j| > 0` |
| `cosine` | `|I ∩ C_j| / sqrt(|I|·|C_j|)` | `|L_j| > 0` |
| `lexicon` | `min(1, (|L_j| + 0.6·|G_j|)/n)` | `|L_j| + |G_j| > 0` |
| `tfidf` | `cos_chars` | `|L_j| + |X_j| > 0` o `cos_chars ≥ 0.35` |
| `hybrid` | `0.85·recall + 0.15·cos_chars` | ver arriba |

`cos_chars` se calcula con `TfidfVectorizer(analyzer="char_wb", ngram_range=(3,5),
sublinear_tf=True)` y similitud coseno, sin embeddings ni red.

**Escala**: `e_j ∈ [0, 1]`. **Umbral**: la carrera solo entra al ranking si
`evidencia = True` y `e_j ≥ u = 0.05`.

## 3. Nivel de evidencia (lo que se le dice al estudiante)

```
fuerte    si |L_j| > 0
moderada  si |L_j| = 0 y |X_j| > 0
débil     si |L_j| = |X_j| = 0 y |G_j| > 0
```

`solo_grupo_semantico` (campo `evidencia_semantica_debil`) es `True` cuando
`|L_j| = 0` y hay evidencia léxica o de grupo. La respuesta incluye una
advertencia distinta para cada caso (grupo semántico vs. variante ortográfica):
es una **propuesta metodológica del equipo**, no un instrumento validado.

## 4. Componentes y agregación

| Componente | Definición | Escala | Disponible cuando |
|---|---|---|---|
| `intereses` | `e_j` (§2) | [0, 1] | siempre (si no, la carrera se filtra) |
| `academico` | media de `g(nota)` sobre `K_j ∩ dom(N)` | [0, 1] | hay ≥ 1 nota de un curso relacionado |
| `fortalezas` | `|grupos(F) ∩ grupos(C_j)| / |grupos(F)|` | [0, 1] | ≥ 1 fortaleza con grupo asignado |
| `preferencias` | media de criterios binarios (§7) | {0, 0.5, 1} | hay ≥ 1 criterio verificable |

```
S_j = 100 · Σ_{k ∈ D_j} p_k·c_k(j) / Σ_{k ∈ D_j} p_k        con D_j = componentes disponibles
```

La renormalización es la decisión clave: si falta un componente, su peso se
reparte entre los presentes en vez de contarlo como 0 (que penalizaría al
estudiante por un dato que no dio). El motor publica `peso_efectivo` y
`aporte_puntos` por componente, y la suma de aportes reconstruye `S_j`
(comprobado en `analysis/auditoria.py::invariantes_aritmeticos`).

**Orden**: `S_j` descendente y, a igualdad exacta, por `id` ascendente. Los
empates se publican como grupo completo (`empate_con` contiene todas las carreras
con el mismo puntaje, no solo las vecinas).

## 5. Filtro de candidatura (reglas deterministas)

Una carrera **no se puntúa** si:

1. está en `profile.descartes` (decisión explícita del estudiante), o
2. todas sus etiquetas de interés fueron rechazadas
   (`C_j ⊆ intereses_descartados`), o
3. no hay evidencia de intereses, o `e_j < u`.

Un rechazo **parcial** no elimina la carrera: se conserva la evidencia restante.
Consecuencia (medida en el informe): las preguntas adaptativas casi nunca reducen
el número de candidatas, porque los perfiles son multiactividad.

## 6. Escala académica

```
g_AD = 1.0 ; g_A = 2/3 ; g_B = 1/3 ; g_C = 0        (esquema m0_uniforme, producción)
lineal:   AD 1.0 · A 0.75 · B 0.50 · C 0.25         (análisis de sensibilidad)
estricta: AD 1.0 · A 0.60 · B 0.20 · C 0.00         (análisis de sensibilidad)
```

`academico_j = media aritmética de g(nota)` sobre los cursos relacionados con
nota; `notas_cobertura = |K_j ∩ dom(N)| / |K_j|`.

**Supuesto fuerte**: se promedian códigos ordinales como si la distancia entre
AD y A fuera la misma que entre B y C. Es una decisión operativa, no
psicométrica; el análisis de sensibilidad (`reports/resultados/ablacion.csv` y
`auditoria_matematica.json → escala_ordinal`) muestra cuánto cambia el ranking con
los otros dos esquemas.

**Dato del catálogo**: cada carrera tiene 1–2 cursos relacionados y todos los
perfiles tienen nota en los 7 cursos del catálogo, así que `notas_cobertura = 1`
en todos los pares (perfil, carrera). La cobertura documentada no discrimina en
estos datos; se conserva porque con datos reales sí puede faltar.

## 7. Preferencias declaradas (`parse_preferences`)

Se interpretan reglas de texto sobre dos campos que el prototipo guarda por
motivos distintos:

- `preferencia`: lo que el estudiante **pide**. Es el único texto que puede
  activar preferencias que puntúan.
- `preocupacion`: lo que le **preocupa** (costo, mudanza, presión familiar).
  Nunca se lee como preferencia; solo alimenta banderas de contexto.

Todo se normaliza sin tildes y se compara por subcadena. Es una **heurística de
lenguaje**, no una inferencia clínica.

| Bandera | Disparadores | Criterio que activa |
|---|---|---|
| `carrera_corta` | `preferencia` contiene "carrera corta", "corto", "pronto", "trabajar pronto", "trabajar y estudiar" | 1.0 si `duracion_anios ≤ 3`, si no 0.0 |
| `universidad` | `preferencia` contiene "universidad"/"universitaria" o `preferencias_tipo ∋ universitario` | 1.0 si la carrera **no** es técnica |
| `tecnico` | `preferencia` contiene "tecnico", "programa tecnico", "tecnica" o `preferencias_tipo ∋ tecnico` | 1.0 si la carrera **es** técnica |
| `cerca_casa`, `publica_beca` | `preferencia + preocupacion` | **no** puntúan (contexto) |
| `no_sabe` | `preferencia` | **no** puntúa (contexto) |
| `preocupacion_costo` | `preocupacion` contiene "cara", "caro", "costo", "pagar", "pension", "dinero", "plata" | **no** puntúa (contexto) |

`preferencias_j = media de los criterios activos` (si no hay criterios → `None`).
Si el estudiante pide universidad **y** técnica a la vez, el criterio de tipo no
se aplica (no discrimina).

**Corrección documentada (v1.0.0)**: antes el texto de las dos columnas se
concatenaba, así que una preocupación económica activaba una preferencia. En P01
«que la universidad sea muy cara» activaba `universidad` y el 10 % del puntaje
premiaba universidades y castigaba técnicas en el perfil que pide «carrera corta
para trabajar pronto» (top-3 `C28, C02, C01` → `C28, C27, C30`). Regresión:
`tests/test_preferencia_vs_preocupacion.py`.

**Corrección documentada (anterior)**: `Career.es_tecnico` comparaba `"tecnico" in
normalize(tipo)`; como `normalize` conserva la tilde, `"Programa técnico"` no
contenía `"tecnico"` y **ninguna de las 40 carreras era técnica**. El componente
de preferencias quedaba constante (1.0 para todas) y la preferencia por formación
técnica no tenía efecto. Ahora se compara con `normalize_ascii`. Regresión:
`tests/test_auditoria_estadistica.py::test_es_tecnico_reconoce_programa_tecnico`.

## 8. Fortalezas

Cada fortaleza declarada se mapea a grupos de interés (`STRENGTH_GROUPS`); las
transversales ("paciencia", "constancia", "responsabilidad") **no** se mapean
porque no hay correspondencia defendible con carreras concretas.

```
grupos(F)  = ⋃_{f ∈ F} STRENGTH_GROUPS[f]            (solo fortalezas mapeadas)
fortalezas_j = |grupos(F) ∩ grupos(C_j)| / |grupos(F)|
```

Denominador = grupos del **estudiante** (no de la carrera): mide qué proporción de
sus fortalezas está respaldada por la carrera. `sin_mapeo` informa las fortalezas
que no entraron.

## 9. Viabilidad económica (nunca dentro de `S_j`)

```
cubierto      si presupuesto ≥ costo_max
parcial       si costo_min ≤ presupuesto < costo_max
por_debajo    si presupuesto < costo_min
insuficiente  si no hay presupuesto
```

`costo_min == 0` se reporta como **"0 referencial"**, no como gratuidad (33 de 40
carreras del catálogo lo tienen). El presupuesto **no resta puntos**: afinidad y
viabilidad son dimensiones paralelas y el ranking no depende del dinero.

## 10. Preguntas adaptativas (M2)

```
H(w)        = -Σ_i (w_i/Σw) · log2(w_i/Σw)                 (entropía de Shannon, bits)
ganancia(q) = H(prior) - E[H(post)] = log2(n) - Σ_k (s_k/n)·log2(s_k)
```

con `prior` uniforme sobre las `n` carreras candidatas actuales y `s_k` el tamaño
de cada bloque de la partición binaria que induce la pregunta. Equivale a la
información mutua entre la partición y el prior uniforme.

Reglas (`AdaptiveQuestionSelector`): se pregunta primero la mayor ganancia; con 3
recomendaciones se exige `ganancia ≥ 0.15` bits, si faltan candidatas `≥ 0.05`;
parada por `limite_de_preguntas` (5), `ranking_estable` (3 candidatas, sin empate
en el top-1, margen ≥ 10 puntos y ≥ 2 preguntas) o
`estudiante_no_brinda_mas_informacion` (3 respuestas "no sé").

**Supuestos y límites** (auditados en `reports/auditoria_estadistica.md` §6):

- Las respuestas "no sé"/"prefiero no responder" **no** entran en la ganancia: la
  fórmula supone que el estudiante responde sí/no, así que sobreestima la
  utilidad cuando no colabora.
- La ganancia se calcula sobre el conjunto de candidatas; el efecto real en el
  ranking puede ser nulo (la partición no elimina candidatas).
- **Cambio de entropía firmado**: la métrica publicada es
  `ΔH = log2(n_antes) − log2(n_después)`, sin recortar. Es **negativa** cuando la
  respuesta amplía el conjunto (aceptar un interés activa carreras sin evidencia
  previa). En la corrida sintética de la política `afin` vale **−0.4241 bits**
  en total, aunque la reducción recortada (`ganancia_realizada_bits`, métrica
  histórica) valga 0.1926 bits: 1 de 35 pasos aumenta el conjunto (P01, 15 → 23
  candidatas). Presentar solo el valor recortado oculta ese efecto.
- Ninguna de las dos entropías es una probabilidad vocacional calibrada.

## 11. Interpretación de `S_j`

- Escala 0–100 **relativa al catálogo**, no probabilidad ni percentil nacional.
- `S_j` depende del conjunto de candidatas: al agregar intereses, `e_j` cambia
  porque el denominador es `n = |I|`. Dos perfiles con el mismo puntaje no son
  comparables entre sí.
- Los componentes no son ortogonales: intereses y fortalezas comparten el mismo
  diccionario de grupos semánticos, y el académico se apoya en cursos que el
  catálogo eligió por relación con los intereses (Spearman medidas en el informe).

## 12. Verificación documentación ↔ implementación

| Afirmación de este documento | Artefacto que la comprueba |
|---|---|
| `Σ aporte_puntos = puntaje_afinidad` | `analysis/auditoria.py::invariantes_aritmeticos` (129 filas, tolerancia 1e-3 por redondeo a 4 decimales) |
| `e_j = 0.85·recall + 0.15·cos_chars` | ídem, `errores_formula_similitud = []` |
| Los empates son grupos completos y simétricos | `tests/test_auditoria_estadistica.py::test_empates_forman_grupos_completos_y_simetricos` |
| La preferencia técnica discrimina | `test_es_tecnico_reconoce_programa_tecnico`, `test_preferencia_tecnica_ahora_discrimina` |
| `H(uniforme 8) = 3 bits`, `ganancia(4/4) = 1 bit` | `test_entropia_y_ganancia_de_informacion_coinciden_con_el_calculo_manual` |
| El catálogo aporta 14 carreras técnicas | `test_es_tecnico_reconoce_programa_tecnico` |
| `S_j` se reproduce desde los componentes | `test_matriz_componentes_reproduce_la_afinidad_del_motor` |
| Pareto sin punto medio y sin gratuidad | `test_pareto_no_usa_el_punto_medio_ni_asume_gratuidad` |
| La plantilla humana no inventa valoraciones | `test_plantilla_humana_no_inventa_valoraciones` |

## 13. Límites declarados

1. No hay variable de resultado ("qué estudió y cómo le fue"): **no** se reporta
   accuracy, precisión predictiva ni significancia de un efecto educativo.
2. Los perfiles P01–P10 son ficticios; los escenarios de preguntas son sintéticos
   y están rotulados como tales.
3. Los grupos semánticos y `STRENGTH_GROUPS` son una propuesta del equipo; toda
   coincidencia no literal se marca como evidencia débil y pide confirmación.
4. Los costos son referenciales y sin fuente por fila.
5. El Monte Carlo evalúa sensibilidad a los **pesos**, no al conjunto de
   candidatas ni a los datos de entrada.
6. La validación humana está preparada pero **no ejecutada**: la plantilla viaja
   vacía y el informe de concordancia queda en `sin_valoraciones`.

## 14. Reproducir

```powershell
python scripts/auditoria_estadistica.py   # -> auditoria_matematica.json, evidencia_debil.csv
python scripts/ablacion.py                # -> ablacion.csv + figura
python scripts/monte_carlo.py             # -> monte_carlo.csv + 2 figuras
python scripts/pareto.py                  # -> pareto.csv + 3 figuras
python scripts/preguntas_adaptativas.py   # -> preguntas_adaptativas.csv
python scripts/validacion_humana.py       # -> plantilla + rúbrica (sin valoraciones)
python -m pytest -q                       # 311 pruebas
```
