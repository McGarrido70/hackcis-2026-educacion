# Congelamiento del prototipo «Rumbo» — versión 1.0.0

Fecha de congelamiento: **2026-12-02** (UTC).
Versión declarada por la API: `1.0.0` (campo `version` de `GET /health`).
Archivo de versión: `VERSION`.

Este documento fija qué se puede tocar y qué no hasta la entrega, y cómo
comprobarlo. Si algo de la lista «prohibido» cambia, **hay que re-auditar** y
volver a generar los artefactos de `reports/results/`.

## 1. Puerta de regresión (obligatoria)

```powershell
python -m pytest -q      # debe imprimir exactamente: 311 passed
```

- Si el número baja de 311 o hay fallos: **revertir** el cambio. Las 182 pruebas
  del congelamiento v1.0.0 siguen incluidas sin cambios; 27 son de la fase de
  interfaz (§7), 30 de la corrección de estilos, lenguaje natural y separación
  estudiante/jurado (§8), 31 del verificador, presupuesto y comparador (§8.b),
  16 de la ronda de auditoría previa al despliegue (§9) y 23 de la ronda de
  integridad del perfil (§11).
- **Este es el único número vigente.** Cualquier otra cifra de pruebas en este
  documento o en los informes (182, 209, 239, 270, 286) es **histórica** y
  describe la corrida de la fase correspondiente; no es la puerta de regresión.
- Si alguien añade pruebas (por ejemplo para validación humana real), el número
  sube; en ese caso actualizar `README.md`, `reports/methodology.md`,
  `docs/metodologia_matematica.md` y este documento.

## 2. Congelado (no modificar sin re-auditoría)

| Zona | Qué queda fijo |
|---|---|
| `recommender/` | fórmulas de afinidad, `Weights` (0.55/0.25/0.10/0.10), `umbral_evidencia = 0.05`, `MIN_GANANCIA_BITS = 0.05`, `es_tecnico`, viabilidad |
| `agent/` | prompts, bucle, subconjunto de herramientas, verificador de texto, flujo rápido |
| `backend/` | rutas, esquemas Pydantic, códigos de error |
| `analysis/` | métricas de auditoría (ablación, Monte Carlo, Pareto, preguntas, validación) |
| `scripts/` | comandos reproducibles de los informes |
| `tests/` | las 182 pruebas del congelamiento v1.0.0 y sus umbrales (+27 de la fase de interfaz, §7; +30 de la corrección de estilos y lenguaje natural, §8; +31 del verificador y el comparador, §8.b; +16 de la auditoría de entrega, §9; +25 de la integridad del perfil, §11) |
| `data/`, `manantial-*.csv` | catálogo y perfiles de demo |
| `reports/results/` | artefactos citados por los informes (no re-ejecutar y sobrescribir sin anotarlo) |

## 3. Permitido

- Corregir **erratas** de documentación (sin cambiar cifras ni conclusiones).
- Ajustar `.env` en local (nunca subirlo; ya está en `.gitignore`).
- Añadir notas o diapositivas que solo citen lo que ya está en
  `reports/informe_final.md` §10 (trazabilidad).
- Añadir pruebas nuevas (el número de pruebas puede subir, nunca bajar).

## 4. Prohibido hasta después de la entrega

- Cambiar pesos, umbrales, prompts, fórmulas o esquemas de la API.
- Re-ejecutar bancos con LLM y **sobrescribir** `llm_bench_matriz*.json`: los
  archivos `*_prefix_tecnico` y `*_postfix_tecnico` son la evidencia comparada.
- Regenerar `validacion_humana.csv` con valoraciones inventadas.
- Presentar cifras que no estén en la tabla de trazabilidad del informe final.

## 5. Cómo comprobar que el estado congelado es el correcto

```powershell
python -m pytest -q                                  # 311 passed
python scripts/verificaciones_finales.py             # 26.699 / 0.1926 / −0.4241 / 16.7996 bits; 14/40 técnicas
python scripts/pareto.py                             # P02 y P06 sin frontera en costo_min_registrado
python scripts/demo_contrato.py                      # flujo HTTP completo
```

Resultados esperados de las verificaciones finales (2026-12-02):

| Comprobación | Valor esperado |
|---|---|
| Ganancia esperada (política `afin`) | 26.699 bits |
| Ganancia realizada (recortada en 0) | 0.1926 bits |
| Cambio firmado de entropía de candidatas (política `afin`) | **−0.4241 bits** |
| Techo de filtro | 16.7996 bits |
| Programas técnicos | 14 / 40 |
| P02 / P06 elegibles con costo mínimo no registrado | 13/13 y 12/12 |
| Tarjetas exploratorias en el top-3 de los 10 perfiles | 5 / 30 |
| Turnos del flujo multi-turno cerrados por el LLM | 7 / 10 |
| Latencia total mediana (modo interactivo) | 1.476 s |

## 6. Correcciones aplicadas justo antes de congelar (v1.0.0)

Cuatro defectos detectados por la auditoría independiente, corregidos **sin**
tocar pesos, umbrales, fórmulas de afinidad ni prompts:

| # | Defecto | Corrección | Prueba |
|---|---|---|---|
| 1 | `parse_budget_answer` leía «800,50» como 80050 y «S/ 1.200» como 1.2, y no distinguía techo de monto exacto | `normalizar_numero_es` + `parse_budget_answer_detallado` con `tipo_limite`, cotas y nota | `tests/test_parseo_presupuesto.py` |
| 2 | `parse_preferences` leía la `preocupacion` como preferencia (P01: «que la universidad sea muy cara») | Solo `preferencia` activa preferencias que puntúan; `preocupacion` alimenta banderas de contexto | `tests/test_preferencia_vs_preocupacion.py` |
| 3 | `matplotlib` y `pandas` no estaban declarados en `requirements.txt` | Ambas dependencias declaradas | `tests/test_dependencias.py` |
| 4 | El cambio de entropía se recortaba en 0 y ocultaba los aumentos del conjunto | Campo firmado `cambio_entropia_candidatas_bits` (total `afin`: −0.4241 bits) | `tests/test_entropia_firmada.py` |

Los artefactos anteriores a estas correcciones se conservan sin sobrescribir en
`reports/results/historial/pref_fix/` (con `README.md`). Los vigentes en
`reports/results/` ya están regenerados con la build congelada.

## 7. Fase de interfaz web (autorizada, post-congelamiento)

Objetivo: entregar una interfaz propia del agente, independiente del videojuego,
sin tocar el motor estadístico. **No** se modificaron pesos (0.55/0.25/0.10/0.10),
`umbral_evidencia = 0.05`, `MIN_GANCIA_BITS = 0.05`, `es_tecnico`, las fórmulas de
afinidad/viabilidad, los esquemas de respuesta ni las reglas de seguridad.

| Zona | Cambio | Prueba |
|---|---|---|
| `frontend/` (nuevo) | Interfaz completa en HTML/CSS/JS sin dependencias, servida en `/` | `tests/test_frontend.py` |
| `backend/api.py` | Monta `/static`, entrega `/`, CORS configurable y `RUMBO_DEMO_TOKEN` opcional | `tests/test_frontend.py` |
| `backend/schemas.py` | `HealthResponse.acceso_protegido` (campo aditivo) | `tests/test_frontend.py` |
| `recommender/adaptive_questions.py` | `parece_consulta` y `es_respuesta_a_pregunta`: una consulta paralela no consume la pregunta pendiente | `tests/test_pregunta_no_consumida.py` |
| `agent/agent.py` | El chat solo aplica la respuesta cuando corresponde; el respaldo determinista ya no repite nombres ni puntajes de las tarjetas | `tests/test_persona_rumbo.py`, `tests/test_pregunta_no_consumida.py` |
| `agent/prompts.py` | Personalidad (cercanía, autonomía, incertidumbre, ejemplos cotidianos) y regla de atender primero la consulta directa. Se conservan todas las reglas de FUENTE DE VERDAD y LÍMITES | `tests/test_persona_rumbo.py` |

Efectos medibles (sin cambiar ninguna cifra estadística):

- Pruebas: **182 → 209** (27 nuevas), 0 fallos.
- System prompt: 502 → **761 tokens estimados**
  (`reports/results/auditoria_tokens.json`, regenerado); totales por llamada
  +259 tokens y muy por debajo del presupuesto de 4 000.
- Las cifras del motor (26.699 / 0.1926 / −0.4241 / 16.7996 bits, 14/40 técnicas,
  5/30 exploratorias, Pareto P02/P06) **no cambian**: verificación obligatoria con
  `python scripts/verificaciones_finales.py`.
- Nueva evidencia HTTP real: `reports/results/ui_smoke_groq.json` (dos turnos con
  Groq `openai/gpt-oss-120b`, `modo: llm`, tarjetas del motor, comparación y
  presupuesto). Los artefactos anteriores siguen en `reports/results/`.

Comprobación rápida de la interfaz:

```powershell
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000
# abrir http://127.0.0.1:8000/ y conversar; /docs sigue disponible
python -m pytest -q tests/test_frontend.py tests/test_pregunta_no_consumida.py tests/test_persona_rumbo.py
```

## 8. Corrección visual y conversacional (autorizada, post-congelamiento)

Motivo: la interfaz aparecía **sin estilos** en el navegador aunque las 209
pruebas pasaban. La causa era estructural, no de contenido: en
`frontend/styles.css` el bloque `.saltar {` no se cerraba hasta el final del
archivo, de modo que el navegador descartaba ~550 líneas por recuperación de
errores (el fondo del `body` sí se aplicaba porque estaba antes del fallo).
El archivo estaba «balanceado» en número de llaves, así que ninguna comprobación
superficial lo detectaba. Además, la clase `.barra` se usaba para la cabecera y
para la barra de afinidad.

| Zona | Cambio | Prueba |
|---|---|---|
| `frontend/styles.css` | Reescritura completa y válida: tokens, cabecera sticky centrada, rejilla chat/panel, burbujas diferenciadas, compositor amplio, tarjetas, estados vacíos, modo oscuro y responsive (1080/720/420 px). Barra de afinidad renombrada a `.barra-afinidad` | `tests/test_frontend_estilos.py` |
| `frontend/index.html` | Contenedor `.barra-interior`, placeholder del compositor que no se corta en móvil | `tests/test_frontend_estilos.py` |
| `frontend/app.js` | `separarNotas()` saca las notas técnicas del chat y las lleva al jurado; `avisoParaEstudiante()` redacta el aviso natural; no repite la pregunta pendiente; re-sincroniza el scroll al aparecer la pregunta o redimensionar | `tests/test_estudiante_vs_jurado.py` |
| `recommender/adaptive_questions.py` | `VARIANTES_INTERES`, negaciones por cláusula (`etiquetas_en_texto`) y dudas (`etiquetas_dudosas`); una interrogación que abre con «qué/cuál/cuánto…» cuenta como consulta | `tests/test_intereses_naturales.py`, `tests/test_pregunta_no_consumida.py` |
| `agent/agent.py` | `_extraer_dudosos` / `_registrar_dudosos`: las menciones con duda se guardan como inferidas y **no** puntúan | `tests/test_intereses_naturales.py` |

Efectos medibles:

- Pruebas: **209 → 239** (30 nuevas), 0 fallos. Las 209 anteriores se conservan
  sin cambios de expectativas.
- Ninguna fórmula, peso, umbral, prompt ni esquema de la API cambió: la
  verificación estadística (`26.699 / 0.1926 / −0.4241 / 16.7996 bits`, 14/40
  técnicas, Pareto P02/P06) sigue vigente.
- Verificación visual con Chrome headless real (CDP): 237 reglas CSS aplicadas,
  rejilla 812+420 px en escritorio, sin desborde en 390×844, modo oscuro y modo
  jurado operativos. Detalle en `docs/frontend.md` §8.
- Prueba real con Groq (`openai/gpt-oss-120b`): dos turnos en `modo: llm`
  (1 659 ms / 1 989 ms) con el interés «programar» registrado desde «Me gustaría
  aprender a programar».

Comprobación rápida:

```powershell
python -m pytest -q tests/test_frontend_estilos.py tests/test_intereses_naturales.py tests/test_estudiante_vs_jurado.py
python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000   # abrir http://127.0.0.1:8000/
python scripts/qa_navegador.py --capturas                        # medición real en Chrome headless
```

## 8.b Ronda de auditoría: verificador, presupuesto y comparador

Motivo: en una conversación real con Qwen aparecieron tres fallos que las
pruebas no cubrían. No se tocó ninguna fórmula, peso, umbral, Monte Carlo,
Pareto ni la verificación estadística (`26.699 / 0.1926 / −0.4241 / 16.7996`).

| Zona | Cambio | Prueba |
|---|---|---|
| `agent/agent.py` | El aviso de verificación **no se muestra** al estudiante: la respuesta se recompone con los datos del motor (sin otra llamada al LLM) y el detalle queda en `nota_verificacion`, `estado.avisos` y `verificacion` | `tests/test_verificacion_texto.py`, `tests/test_agent_chat.py` |
| `recommender/adaptive_questions.py` | `parse_budget_in_message`: presupuesto en lenguaje libre con contexto de dinero, cotas y rechazo de duraciones, ids, eco del catálogo e ingresos esperados | `tests/test_parseo_presupuesto.py` |
| `agent/agent.py` + `agent/tools.py` | El presupuesto escrito se registra de forma determinista (`ajustes[]`), también si el modelo llama a `evaluar_costos`; `actualizar_perfil` ya no acepta un monto que el estudiante no dijo | `tests/test_presupuesto_conversacional.py` |
| `agent/tools.py` | `/compare` devuelve `tipo_normalizado`, `requisitos` y `salidas_laborales` del catálogo y `viabilidad` con el presupuesto registrado | `tests/test_comparador.py` |
| `frontend/app.js` + `styles.css` | Comparador en tarjetas dentro del panel y tabla completa en un diálogo de 1120 px; en móvil solo tarjetas; tipo sin valor por defecto; lenguaje natural para viabilidad y evidencia; barras y botones temáticos | `tests/test_frontend.py`, `tests/test_frontend_estilos.py` |
| `scripts/qa_navegador.py` | Mide además el presupuesto en el chat, el comparador, el diálogo amplio, la igualdad de alturas y las barras de tema; guarda ocho PNG | `reports/results/qa_visual/navegador.json` |

Efectos medibles de esta ronda:

- Pruebas: **270** (31 nuevas), 0 fallos; las 239 anteriores se conservan
  (solo se actualizó la expectativa del aviso visible, por decisión de producto).
- Qwen real (`qwen/qwen3.8-27b`): «mi presupuesto destino aprox 200 soles» deja
  S/ 200 en el perfil, C30 pasa a «por debajo del mínimo referencial» (mínimo
  S/ 350) y la afinidad no cambia; 1 llamada por turno.
- Chrome real: 265 reglas CSS aplicadas, panel y chat a 810 px, diálogo de
  1120 px, `Tipo = Técnico` en C30, sin «sin dato», scrollbar oscuro
  `rgb(65, 76, 128)`.

## 9. Ronda de auditoría previa al despliegue (autorizada)

Motivo: antes de publicar se revisó el comportamiento con seis preguntas de
auditoría. **No se añadió ninguna funcionalidad, no se rediseñó el frontend y no
se cambió ninguna fórmula estadística** (pesos, umbrales, Monte Carlo, Pareto y
la verificación `26.699 / 0.1926 / −0.4241 / 16.7996` siguen igual).

| # | Hallazgo real | Corrección | Prueba |
|---|---|---|---|
| 1 | El estudiante declaraba «diseño gráfico, datos y programación»; el motor los registraba, pero responder «sí» a la pregunta pendiente «¿te interesa *construir*?» registraba **construir** aunque el estudiante hablara de otros intereses | `apply_answer` registra solo las etiquetas que el estudiante nombró; si nombra otras, la pregunta queda pendiente (`pregunta_no_respondida`) | `tests/test_auditoria_entrega.py` |
| 2 | La declaración solo se aplicaba si el LLM llamaba a `actualizar_perfil`; en un turno con tres recomendaciones podía perderse, y el filtro de confirmación usaba coincidencia por raíz («programa» confirmaba «programar») | `_aplicar_intereses_declarados` en Python en cada turno; `actualizar_perfil` compara contra el mismo extractor de intereses (respeta negaciones y variantes) | `tests/test_auditoria_entrega.py` |
| 3 | Una negación posterior solo impedía volver a registrar el interés: el anterior seguía puntuando | `etiquetas_negadas` + `StudentProfile.remove_interests`: el interés sale del perfil y queda en `intereses_descartados`. Una **duda** («no sé si programar») no retira nada | `tests/test_auditoria_entrega.py` |
| 4 | «Solo puedo pagar el pasaje y poco más» no dejaba rastro económico (se perdía el contexto) | `detectar_restriccion_economica` guarda `restriccion_economica = "ajustada"` y la frase del estudiante **sin monto**: `presupuesto_mensual_soles` sigue en `None` y la viabilidad no cambia | `tests/test_auditoria_entrega.py` |
| 5 | `actualizar_perfil` guardaba «colegio Trilce de Surco» en `preferencia`/`preocupacion`, y el verificador aceptaba «en el colegio X dan becas» | `institucion_mencionada` bloquea el almacenamiento y `_verificar_instituciones` marca como grave cualquier afirmación sobre una institución nombrada; el prompt prohíbe pedir el nombre del colegio | `tests/test_auditoria_entrega.py` |
| 6 | «Su pensión está entre y mensuales» pasaba el control de calidad (14 palabras) y llegaba al estudiante | `_verificar_frases_incompletas`: montos anunciados sin cifra (`entre … y …`, `de soles`, `S/`) → respuesta recompuesta con los datos del motor | `tests/test_auditoria_entrega.py` |

Además se corrigió un defecto de base que hacía que la negación se extendiera a
toda la frase: `_normalizar_texto` borraba la puntuación **antes** de partir en
cláusulas, así que «no me interesa programar, ahora prefiero el diseño» se leía
como una sola cláusula negada.

Efectos medibles de esta ronda (reproducidos en esta máquina):

- Pruebas: **270 → 286** (16 nuevas), 0 fallos. Se actualizó **una** expectativa
  existente: `tests/test_estudiante_vs_jurado.py` pedía alternativas
  exploratorias en un turno que declaraba «me gusta programar»; ahora ese interés
  sí se registra (la evidencia pasa a `fuerte`) y el test ejecuta el mismo caso
  con un turno sin intereses nuevos, que es el que el aviso del frontend cubre.
- `python scripts/verificaciones_finales.py`: `26.699 / 0.1926 / −0.4241 /
  16.7996` bits, 14/40 técnicas, P02 13/13, P06 12/12, `discrepancias_csv = 0`.
  Sin cambios, como corresponde: no se tocó ninguna fórmula.
- Reproducción de los seis puntos antes/después: la conversación de declaración
  ya no añade el interés de la pregunta (el top-3 queda en Diseño y Desarrollo
  Web, Ingeniería de Software y Desarrollo de Software), la negación retira
  `programar`, el presupuesto cualitativo queda como `ajustada` sin monto, el
  nombre del colegio no se almacena y las dos respuestas defectuosas del modelo
  se sustituyen por texto del motor (`modo = determinista_por_verificacion`).

Comprobación rápida:

```powershell
python -m pytest -q tests/test_auditoria_entrega.py tests/test_intereses_naturales.py tests/test_verificacion_texto.py
python -m pytest -q      # 311 passed
```

## 10. Revisión de exposición para el despliegue

Revisado antes de publicar el repositorio (no se cambió el diseño de seguridad):

| Punto | Estado | Detalle |
|---|---|---|
| Credenciales | Correcto | Las claves viven solo en `.env` (ignorado por `.gitignore`); el código lee `LLM_API_KEY`/`GROQ_API_KEY` del entorno y **nunca** las imprime ni las envía al navegador. No hay claves escritas en el código, los scripts ni los informes |
| Acceso | Opcional por configuración | `RUMBO_DEMO_TOKEN` activa la cabecera `X-Rumbo-Token` con comparación en tiempo constante (`secrets.compare_digest`); `/`, `/health`, `/docs` y `/static` quedan públicos a propósito |
| CORS | Configurable | `RUMBO_CORS_ORIGINS` limita los orígenes; sin la variable queda abierto para no romper la integración con el videojuego |
| Límites de solicitudes | Configurables | Desde §11 hay límite por cliente (`RUMBO_RATE_LIMIT` cada `RUMBO_RATE_VENTANA_S` segundos, 120/60 s por defecto; `429` con `Retry-After`); `/`, `/static`, `/health` y `/docs` no se limitan. Además el bucle limita herramientas por turno (`LLM_MAX_TOOL_CALLS`), tokens (`LLM_MAX_TOKENS`), contexto (`presupuesto_tokens`), sesiones en memoria (200, FIFO) e historial (40 mensajes); la cuota del proveedor se respeta con espera acotada (`LLM_QUOTA_MAX_WAIT*`). En un despliegue multi-worker conviene sumar el límite del proxy |
| Datos personales | Minimizados | Sesiones en memoria sin persistencia, sin DNI/teléfono/dirección; desde §9 tampoco se guarda el nombre del colegio ni se afirma nada sobre una institución concreta, y desde §11 el nombre se sustituye por `[institución no guardada]` antes de guardar el historial y antes de enviar el mensaje al proveedor |
| Archivos publicados | Revisados | Se publican `reports/results/` (incluye `qa_visual/`), `data/` y la documentación; no se publican `.env`, `.venv/`, `__pycache__/`, `.pytest_cache/` ni archivos temporales de auditoría |




## 11. Ronda de integridad del perfil (autorizada, cierre de auditoría)

Motivo: una auditoría independiente del ZIP `AGENTE IA(2)` reprodujo una
conversación de ocho turnos desde un perfil vacío y encontró que el perfil podía
recibir intereses que el estudiante **no** declaró. **No se añadió ninguna
funcionalidad, no se rediseñó el frontend y no se cambió ninguna fórmula**
(pesos, umbrales, Monte Carlo, Pareto y la verificación
`26.699 / 0.1926 / −0.4241 / 16.7996` siguen igual).

### 11.1 Conversación de ocho turnos (antes → después)

Los turnos son los del informe: diseño gráfico, datos, organización de datos,
«no tengo mucha economía», «podría gastar para el pasaje y poco más», programar,
«soy del colegio Trilce», «a ver, dime» y «sí, los códigos son lo mío».

| Medición | Antes | Después |
|---|---|---|
| `intereses_declarados` | construcción, creatividad, dibujar, diseño | diseño, datos, negocios, programar |
| `presupuesto_mensual_soles` | `None` | `None` (no se inventa) |
| `restriccion_economica` | `None` | `"ajustada"` + frase del estudiante |
| Pregunta pendiente | podía quedar sobre una etiqueta ya declarada | nunca pregunta por una etiqueta resuelta |

La causa era una sola: `es_respuesta_a_pregunta` aceptaba cualquier respuesta
clasificada como afirmativa o negativa sin mirar **a qué** pregunta respondía.



### 11.2 Qué cambió (solo lectura del texto y qué se escribe)

| # | Hallazgo | Corrección | Prueba |
|---|---|---|---|
| 1 | «Sí» afirmaba cualquier pregunta pendiente: responder «sí» a «¿te interesa construir?» registraba *construir* aunque el estudiante hablara de diseño | `es_respuesta_a_pregunta` exige que el contenido mencione (afirme, niegue o dude) la etiqueta preguntada; solo el texto exacto de una opción de `pregunta_pendiente.opciones` se aplica sin más | `tests/test_integridad_perfil.py` |
| 2 | «No me gusta dibujar» descartaba la pregunta sobre *programar* | Igual que (1): una negación solo retira lo que se negó; si es otra etiqueta, la pregunta queda pendiente (`pregunta_no_respondida`) | `tests/test_integridad_perfil.py` |
| 3 | «Quizás programar» se registraba como interés confirmado | `_RE_DUDA_FUERTE`: la duda va a `intereses_inferidos_pendientes` (fuera del ranking) y se informa en `ajustes` (`intereses_dudosos`) | `tests/test_integridad_perfil.py` |
| 4 | «Mis padres quieren que estudie medicina» registraba *salud* como interés propio | `etiquetas_de_terceros` + aviso: se informa la preferencia del tercero, no se escribe en el perfil | `tests/test_integridad_perfil.py` |
| 5 | «¿Qué carreras hay con matemática?» registraba *números* | Los segmentos interrogativos se descartan antes de extraer etiquetas (una consulta no es una declaración) | `tests/test_integridad_perfil.py` |
| 6 | Un rechazo podía dejar el interés en `intereses_declarados`; una confirmación posterior no limpiaba los descartes | `apply_answer` solo descarta la etiqueta negada; `add_interests(source="declarado")` retira la etiqueta de `intereses_descartados` | `tests/test_integridad_perfil.py` |
| 7 | `actualizar_perfil` aceptaba notas, preferencias y preocupaciones que el estudiante no mencionó | `_dicho_por_el_estudiante`: al menos la mitad de las palabras significativas del valor deben aparecer en el texto del estudiante; si no, se avisa y no se registra | `tests/test_integridad_perfil.py` |
| 8 | «Su pensión está entre y mensuales» superaba el control de calidad | `_verificar_frases_incompletas` amplía los patrones (monto anunciado sin cifra tras pensión/mensualidad/costo/rango/monto); la respuesta se recompone con datos del motor, sin llamadas extra al LLM | `tests/test_auditoria_entrega.py`, `tests/test_integridad_perfil.py` |
| 9 | El nombre del colegio quedaba en el historial y viajaba al proveedor | `redactar_instituciones`: el mensaje se sustituye por `[institución no guardada]` antes de guardarse y antes de enviarse | `tests/test_integridad_perfil.py` |
| 10 | No había límite de solicitudes: un bucle podía agotar la cuota de Groq | `LimitadorPeticiones` (ventana deslizante por cliente) en un middleware; `RUMBO_RATE_LIMIT` / `RUMBO_RATE_VENTANA_S` (120 cada 60 s por defecto, 0 desactiva) y `429` con `Retry-After` | `tests/test_integridad_perfil.py` |
| 11 | La configuración de seguridad se leía dentro de los middleware | `Seguridad` se construye al importar (antes de crear la app) y viaja en `app.state.seguridad`; los middleware ya no leen el entorno por solicitud | `tests/test_frontend.py` |
| 12 | Sin trazabilidad del mensaje que originaba cada cambio | Cada elemento de `ajustes` lleva `origen` y `origen_texto` (fragmento del mensaje, máx. 160 caracteres) | `tests/test_integridad_perfil.py` |

### 11.3 Efectos medibles (reproducidos en esta máquina)

- Pruebas: **286 → 311** (25 nuevas), 0 fallos. Ninguna prueba anterior se
  retiró ni se relajó.
- `python scripts/verificaciones_finales.py`: `26.699 / 0.1926 / −0.4241 /
  16.7996` bits, 14/40 técnicas, P02 13/13, P06 12/12, `discrepancias_csv = 0`.
  Sin cambios, como corresponde: no se tocó ninguna fórmula.
- La conversación de ocho turnos deja de añadir *construcción*, *creatividad* y
  *dibujar*; el presupuesto sigue en `None` y la preocupación económica queda como
  `restriccion_economica = "ajustada"`.
- La afirmación sobre instituciones, los montos incompletos y las cifras que no
  están en las tarjetas siguen sustituyéndose por texto del motor
  (`modo = determinista_por_verificacion`, `llamadas_extra_al_llm = 0`).
- **Corrida con el proveedor real (Qwen en Groq)**, misma conversación:
  `reports/results/integridad_perfil_qwen.json` (reproducible con
  `python scripts/repro_integridad_perfil.py`). Turnos 1–2 con `modo = llm`;
  turno 3 `determinista_por_verificacion` (el texto del modelo no pasó la
  verificación factual y la respuesta se recompuso con datos del motor); turnos
  4–8 `determinista_por_cuota` (la cuota gratuita de la clave se agotó y el
  respaldo determinista respondió, como está diseñado). El perfil final fue el
  mismo que con `mock`: diseño, datos, negocios y programar;
  `presupuesto_mensual_soles = null`, `restriccion_economica = "ajustada"` y
  ninguna de las etiquetas prohibidas. La evidencia no se maquilla: cada turno
  registra su `modo` real y su error si lo hubo.

Comprobación rápida:

```powershell
python -m pytest -q tests/test_integridad_perfil.py
python -m pytest -q      # 311 passed
python scripts/verificaciones_finales.py
```

### 11.4 Limitaciones que siguen vigentes (declaradas, no ocultas)

- **El extractor es léxico, no un modelo semántico**: reconoce etiquetas del
  catálogo, sus variantes acotadas (`VARIANTES_INTERES`) y un conjunto explícito
  de marcas de duda, negación e institución. Una paráfrasis creativa no se
  registra: es preferible no registrar a inventar.
- **El límite de solicitudes es por proceso**: con varios workers o detrás de
  varios nodos, cada uno lleva su conteo. Para una demo pública conviene además
  el límite del proxy.
- **La redacción de datos personales cubre instituciones nombradas**, no
  cualquier PII escrita libremente (nombres de personas, teléfonos). El prompt
  prohíbe pedirla y el perfil no tiene campos para ella.
- **La verificación de Groq en vivo** depende de la clave y de la cuota del
  momento; la corrida reproducible de la puerta de regresión es la de `mock`.

