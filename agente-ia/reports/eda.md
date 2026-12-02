# Análisis exploratorio del catálogo Manantial

Generado a partir de `data/manantial-carreras.csv` (40 carreras) y
`data/manantial-perfiles.csv` (10 perfiles ficticios de demo).
Reproducible con: `python scripts/eda_stats.py` (salida en
`reports/results/eda_resumen.json`) y `python scripts/audit_m0.py`.

## 1. Tamaño y composición

| Dimensión | Valor |
|---|---|
| Carreras en el catálogo | 40 |
| Perfiles de demo (ficticios) | 10 |
| Vocabulario de intereses derivado del catálogo | 49 etiquetas |
| Carreras universitarias | 26 |
| Programas técnicos | 14 |

Las dos ofertas están casi balanceadas, lo que permite comparar rutas cortas
(técnicas) y largas (universitarias) sin que una domine el ranking.

### Áreas

| Área | Carreras |
|---|---|
| Tecnología | 8 |
| Negocios | 8 |
| Ingeniería | 6 |
| Salud | 6 |
| Sociales y comunicación | 4 |
| Arte y diseño | 3 |
| Industria | 3 |
| Servicios | 2 |

### Duración

| Años | Carreras |
|---|---|
| 3 | 14 (todos los programas técnicos) |
| 5 | 24 |
| 6 | 1 |
| 7 | 1 |

## 2. Costos: el hallazgo que condiciona todo el diseño

| Métrica | Costo mínimo ref. | Costo máximo ref. |
|---|---|---|
| Mínimo | 0 | 700 |
| Mediana | 0 | 2000 |
| Máximo | 900 | 4500 |

**33 de 40 carreras tienen `pension_mensual_min_soles_ref = 0`.** Ese 0 no
significa "gratis": significa **dato no registrado** (probablemente universidad
pública o programa con costo variable). De ahí tres decisiones del sistema:

1. Nunca se muestra "gratuito": se muestra "0 referencial" con una nota
   explícita (`recommender/affordability.py`).
2. La viabilidad económica se clasifica en cuatro categorías
   (cubierto / parcial / por debajo / información insuficiente) y **nunca
   modifica el puntaje de afinidad**.
3. Toda tarjeta muestra el rango mínimo–máximo con la palabra "referencial",
   para que la familia verifique en la fuente.

## 3. Calidad de los datos

| Verificación | Resultado |
|---|---|
| Carreras sin requisitos | 0 |
| Carreras sin cursos relacionados | 0 |
| Carreras sin intereses afines | 0 |
| Carreras sin salidas laborales | 0 |
| Perfiles sin presupuesto declarado | 0 |
| Perfiles sin intereses declarados | 0 |
| IDs duplicados de carrera / perfil | 0 (validado al cargar) |
| Rangos de costo invertidos (min > max) | 0 (validado al cargar) |

Los campos de texto son multivaluados con `;` (`intereses_afines`,
`requisitos`, `salidas_laborales`), por lo que la normalización
(`recommender/preprocessing.py::split_labels`) deduplica conservando el orden y
evita que una etiqueta repetida pese doble.

### Notas de escala de notas

Los perfiles usan la escala peruana `AD / A / B / C` (20–16, 15–14, 13–11,
10–0). M0 la trataba como **ordinal uniforme** (`m0_uniforme`); M1 conserva esa
escala como esquema por defecto pero el motor permite cambiar de esquema
(`GRADE_SCHEMES`) sin tocar el resto del pipeline.

## 4. Los perfiles de demo

10 perfiles ficticios, uno por arquetipo (tecnología, salud, sociales,
negocios, arte, industria, servicios, indeciso). Se usan **solo** para
verificación de reproducibilidad (M0) y comparación (M1) — no son evidencia de
usuarios reales ni permiten afirmar precisión predictiva.

## 5. Limitaciones declaradas

- Catálogo pequeño (40 × 10): cualquier métrica de ranking tiene alta varianza.
- Intereses son etiquetas cortas, no texto largo: el TF-IDF de caracteres
  (`recommender/similarity.py`) sirve para tolerar variaciones ortográficas, no
  para "entender" lenguaje libre.
- Costos referenciales sin fecha de actualización ni fuente por fila.
- No hay variable de resultado (qué estudió finalmente el joven), por lo que
  **no se puede medir precisión real**: se reportan cobertura, estabilidad y
  explicabilidad, no accuracy.
