# Contrato HTTP — backend «Rumbo» (para el videojuego)

Versión `1.0.0`. El backend expone el agente vocacional y **todas** las cifras
que muestra el juego: afinidad, costos, duración, viabilidad y preguntas.
El texto del modelo de lenguaje es solo conversación; si contradice al motor,
se reemplaza (ver `modo` y `nota_verificacion`).

- Base local: `http://127.0.0.1:8000`
- Interfaz web de Rumbo (independiente del videojuego): `/` (assets en `/static`)
- Documentación interactiva: `/docs` (Swagger) y `/openapi.json`
- CORS abierto (`*`) para que el cliente del juego pueda consumir la API;
  restringible con `RUMBO_CORS_ORIGINS="https://mi-demo.example,http://localhost:3000"`
- Protección opcional de la demo: con `RUMBO_DEMO_TOKEN` definida, los endpoints
  de la API exigen la cabecera `X-Rumbo-Token` (401 si falta o no coincide).
  `/`, `/static`, `/docs` y `/health` quedan públicos; `GET /health` informa
  `acceso_protegido: true/false`
- Sesiones **en memoria** (tope 200), sin persistencia ni datos personales

## Enumeraciones

`modo` (campo obligatorio en `/chat`):

| Valor | Significado |
|---|---|
| `llm` | El modelo respondió y usó el sistema (éxito nativo). Puede venir con `respuesta_estructurada: true`. |
| `determinista_por_fallo` | El proveedor falló (sin API key, timeout, error HTTP): respondió el motor. |
| `determinista_sin_herramientas` | El modelo no llamó herramientas y no había 3 tarjetas: respondió el motor. |
| `determinista_sin_texto` | El modelo no devolvió texto utilizable: respondió el motor. |
| `determinista_por_idioma` | El modelo respondió en otro idioma: respondió el motor. |
| `determinista_por_verificacion` | El texto contradecía las tarjetas: se reemplazó por el del motor. |
| `rechazo_por_seguridad` | Intento de prompt injection: se cortó antes de llamar al modelo. |

`viabilidad` (por tarjeta): `rango cubierto`, `parcialmente cubierto`,
`por debajo del mínimo`, `información insuficiente`.

Son categorías **técnicas**: la interfaz las traduce a lenguaje claro («No llega
al mínimo referencial (S/ 350 al mes)», «Falta saber cuánto puedes pagar al
mes»). El juego puede mostrar la categoría en su panel de transparencia, pero no
como etiqueta suelta para el estudiante.

## Endpoints

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/health` | Estado, proveedor/modelo activo, tamaño del catálogo, estado TLS (`ssl.verificacion: activada`) |
| GET | `/careers?area=&tipo=` | Tarjetas del catálogo completo |
| GET | `/careers/{id}` | Ficha (requisitos, salidas, intereses afines, viabilidad sin presupuesto) |
| GET | `/profiles` | Perfiles de demo `P01…P10` |
| POST | `/session` | Crear/reusar sesión (`profile_id` opcional) |
| GET | `/session/{id}` | Estado completo (perfil, recomendaciones, pregunta pendiente, avisos) |
| POST | `/session/{id}/reset` | Reiniciar la sesión (borra perfil y avisos) |
| POST | `/chat` | Turno conversacional (el endpoint principal del juego) |
| POST | `/recommend` | Solo tarjetas, sin LLM |
| POST | `/compare` | 2–4 carreras lado a lado (tipo normalizado, requisitos, salidas, viabilidad) |
| POST | `/simulate-budget` | Cambiar presupuesto: **no** cambia la afinidad |
| POST | `/sensitivity` | Ranking con otros pesos (transparencia del modelo) |
| POST | `/game-event` | Intereses elegidos en el juego (evidencia exploratoria) |
| GET | `/tools` | Especificaciones de herramientas expuestas al LLM |

`GET /health` responde `estado`, `version`, `proveedor_llm` (incluye
`api_key_configurada: true/false`, nunca la clave), `carreras_en_catalogo`,
`perfiles_de_demo`, `ssl.verificacion: activada` y `acceso_protegido`.

## Interfaz web de referencia (`/`)

`GET /` entrega `frontend/index.html` y `GET /static/*` los assets (CSS, JS,
icono). Es un cliente completo de este contrato, útil como referencia para el
equipo del videojuego: sirve la identidad visual de Rumbo, el chat con
`pregunta_pendiente`, las tarjetas del motor, el panel de perfil, la comparación
con simulador de presupuesto y un «modo jurado» con latencia, tokens y modo.
Documentación: [`docs/frontend.md`](frontend.md). No añade endpoints nuevos.


## POST /chat

Solicitud:

```json
{
  "session_id": "abc123",
  "message": "Me gustan las computadoras, no sé si programar o armar redes",
  "profile_id": "P01"
}
```

- `session_id` nulo crea una sesión nueva; `profile_id` precarga un perfil de demo.
- `message` obligatorio (1–2000 caracteres).

Respuesta (`ChatResponse`):

| Campo | Tipo | Uso en el juego |
|---|---|---|
| `session_id` | str | Guardar para los siguientes turnos |
| `respuesta` | str | Mensaje conversacional a mostrar |
| `recomendaciones` | list[dict] | Tarjetas: `id`, `nombre`, `tipo`, `area`, `puntaje_afinidad`, `nivel_evidencia_intereses`, `es_alternativa_exploratoria`, `intereses_coincidentes`, `duracion_anios`, `pension_minima_ref`, `pension_maxima_ref`, `viabilidad`, `requisitos`, `salidas_laborales` |
| `pregunta_pendiente` | dict \| null | Pregunta adaptativa: `id`, `pregunta`, `opciones`, `ganancia_bits`, `motivo` |
| `herramienta_llamadas` | list[dict] | Trazabilidad: herramienta, argumentos, `ok` |
| `modo` | str | Camino real usado (ver tabla) |
| `proveedor` / `modelo` | str \| null | Quién redactó (`mock` avisa que es simulación) |
| `error_llm` | str \| null | Motivo del fallback |
| `nota_verificacion` | str \| null | Contradicciones detectadas en el texto. Es traza **técnica** (modo jurado): la respuesta ya llega corregida y el aviso no se muestra al estudiante |
| `verificacion` | dict \| null | `detectado[]`, `graves[]`, `correccion` (`respuesta_estructurada_recompuesta` \| `texto_del_motor` \| `texto_conservado_sin_aviso_visible`), `respuesta_reemplazada`, `llamadas_extra_al_llm: 0` |
| `ajustes` | list[dict] | Cambios deterministas del turno: `campo`, `valor`, `tipo_limite`, `origen` (`texto_estudiante` \| `respuesta_a_pregunta`) y `origen_texto` (fragmento del mensaje que lo originó, máx. 160 caracteres). `campo` puede ser `presupuesto_mensual_soles`, `intereses`, `intereses_retirados`, `intereses_descartados`, `intereses_dudosos`, `intereses_de_terceros` o `restriccion_economica` (cualitativo, lleva `frase`) |
| `respuesta_estructurada` | bool | `true` si el backend completó las cifras desde el catálogo |
| `tiempos_ms` | dict | `carga_catalogo_ms`, `prompt_ms`, `llm_ms`, `herramientas_ms`, `verificacion_ms`, `respuesta_ms`, `total_ms`, `tokens` |
| `tokens` | dict | `prompt_tokens`, `completion_tokens`, `reasoning_tokens`, `total_tokens` |
| `tokens_por_llamada` | list[int] | Total de tokens de cada llamada al modelo en el turno |
| `peticiones_llm` | list[dict] | Auditoría por llamada: `numero`, `herramientas_enviadas`, `tokens_estimados` (desglose: `system_prompt`, `perfil_estado`, `historial`, `mensaje_estudiante`, `herramientas`, `resultados_herramientas`), `tokens_reales`, `latencia_ms`, `http[]`, `respuesta` |
| `cuota` | dict \| null | Estado reconstruido de `x-ratelimit-*`, `eventos` de 429, `esperas_s`, `espera_total_s`, `espera_maxima_s` |
| `limite_cuota_s` | dict \| null | Topes vigentes: `interactivo_s` (chat), `benchmark_s` (banco) y `activo_s` (el que se aplicó en este turno) |
| `aviso_cuota` | str \| null | Texto transparente cuando el turno se responde con el motor por cuota (también aparece al final de `respuesta`) |
| `flujo` | str | `rapido` (1 llamada), `bucle` (varias), `respaldo` (respondió el motor), `seguridad` |
| `calidad_respuesta` | dict | `mensaje` (`aceptable`, `reemplazado_por_calidad`, `determinista_aceptable`, `determinista_incompleto`), `problemas`, `palabras`, `caracteres` |
| `estado` | dict | Perfil, recomendaciones, pregunta pendiente, avisos, `presupuesto_tipo_limite` (`exacto`\|`inferior`\|`superior`\|`rango`), `es_probabilidad: false` |

Notas de integración:

1. Las tarjetas de `recomendaciones` son la **única** fuente de cifras: no
   parsear números desde `respuesta`.
2. `pregunta_pendiente.opciones` ya viene lista para pintar botones; la
   respuesta del estudiante se envía como texto libre en el siguiente `/chat`
   y el backend la interpreta de forma determinista.
   - Una consulta distinta («¿cuánto cuesta C28?») **no** consume la pregunta ni
     se registra como «no sé»: se conserva el mismo `pregunta_pendiente.id` para
     el turno siguiente. Así el chat no obliga a contestar antes de preguntar
     otra cosa.
   - La ganancia heurística de la pregunta viene en
     `pregunta_pendiente.ganancia_informacion_bits` (bits); no es una
     probabilidad de vocación.
3. `estado.avisos` guarda las últimas advertencias (verificación, etiquetas no
   mapeadas, etc.) para mostrarlas en un panel de transparencia. **No** deben
   copiarse al chat del estudiante: el aviso de verificación es material del
   modo jurado y la respuesta visible ya viene corregida por el backend.
4. `modo` distinto de `llm` **no** es un error: es el respaldo determinista,
   con las mismas tarjetas.
5. `es_alternativa_exploratoria: true` marca una tarjeta cuya coincidencia de
   intereses es solo por **grupo semántico** (no literal). El juego puede
   pintarla con un distintivo («para explorar») y el texto del agente añade una
   nota del sistema que lo explica. No es un error del motor: es una etiqueta de
   evidencia. Se comprueba en `tests/test_evidencia_exploratoria.py`.
6. Cuando el estudiante responde la pregunta de presupuesto, la herramienta
   devuelve en `cambios` el valor registrado y su naturaleza:
   `presupuesto_mensual_soles`, `tipo_limite` (`exacto` | `inferior` | `superior`
   | `rango`), `cota_inferior_soles`, `cota_superior_soles` y una `nota` en
   lenguaje natural. Si `tipo_limite` es `superior`, el número es un **techo**
   («hasta 1.200»): la UI debe escribir «hasta», no «paga». La afinidad nunca
   cambia por presupuesto. Se comprueba en `tests/test_parseo_presupuesto.py`.
7. Un presupuesto escrito en lenguaje libre («mi presupuesto destino aprox 200
   soles») se registra de forma **determinista** en el mismo turno: viaja en
   `ajustes` y actualiza `estado.perfil.presupuesto_mensual_soles` y
   `estado.presupuesto_tipo_limite`. No depende de que el modelo llame a
   `actualizar_perfil`, y el modelo no puede registrar un monto que el
   estudiante no dijo. Se comprueba en
   `tests/test_presupuesto_conversacional.py`.
8. Si la verificación factual detecta una contradicción, la respuesta se
   **corrige antes de mostrarse** (con los datos del motor, sin otra llamada al
   LLM) y el detalle queda en `verificacion` + `nota_verificacion`. La UI no debe
   mostrar «no coincidían del todo» ni «Nota del sistema». Se comprueba en
   `tests/test_verificacion_texto.py` y `tests/test_agent_chat.py`.
9. Los intereses se aplican en cada turno con el texto del estudiante:
   `ajustes` informa `intereses` (nuevos) e `intereses_retirados` (los que el
   estudiante negó; quedan en `estado.perfil.intereses_descartados`). Lo que
   propone el modelo y el estudiante no dijo **no** se registra: aparece en
   `estado.avisos` como «no registrados por falta de confirmación».
10. Si el estudiante responde la pregunta de interés hablando de **otros**
   intereses, esos se registran y `pregunta_pendiente` **no cambia** (la
   sugerencia del asistente no se le atribuye). El juego debe tratar el mismo
   `pregunta_pendiente.id` como todavía abierta.
11. Un límite económico sin cifra («solo puedo pagar el pasaje y poco más») deja
   `estado.perfil.restriccion_economica = "ajustada"` y la frase del estudiante
   en `restriccion_economica_texto`. `presupuesto_mensual_soles` sigue en `null`:
   el juego no debe mostrar un monto ni recalcular la viabilidad con esa etiqueta.
   Se comprueba en `tests/test_auditoria_entrega.py`.
12. Responder «sí» o «no» **no** contesta cualquier pregunta: el texto libre debe
   corresponder a la etiqueta preguntada. «Me gusta programar» no responde a
   «¿te interesa la construcción?» y «no me gusta dibujar» no descarta la
   pregunta sobre programar; en ambos casos la pregunta sigue abierta y el
   mensaje se procesa como información nueva. La única excepción es el texto
   exacto de una opción (los botones de `pregunta_pendiente.opciones`), que sí se
   aplica a esa pregunta. Se comprueba en `tests/test_integridad_perfil.py`.
13. Al mencionar una etiqueta se distingue la categoría: interés propio
   (`intereses`), negado (`intereses_retirados` + `estado.perfil.intereses_descartados`),
   dudoso (`intereses_dudosos` → `estado.perfil.intereses_inferidos_pendientes`,
   fuera del ranking), preferencia de terceros (`intereses_de_terceros`, solo
   aviso) y consulta informativa (no registra nada). Una confirmación posterior
   retira la etiqueta de `intereses_descartados`.
14. El nombre de un colegio o institución concreta se sustituye por
   `[institución no guardada]` antes de guardar el mensaje en el historial y
   antes de enviarlo al proveedor: el historial que recibe el modelo tampoco
   lleva el dato. Se comprueba en `tests/test_integridad_perfil.py`.
15. `POST /chat` y el resto de endpoints de la API tienen un límite de
   solicitudes por cliente (`RUMBO_RATE_LIMIT` por `RUMBO_RATE_VENTANA_S`
   segundos; 120 cada 60 s por defecto). Al superarlo responde `429` con
   `Retry-After`. `/`, `/static`, `/health` y `/docs` no están limitados.


## POST /compare

Solicitud: `{"session_id": "...", "career_ids": ["C30", "C28"]}` (2–4 carreras).

Cada fila de `carreras` combina la **ficha del catálogo** con el ranking actual:

| Campo | Origen | Nota |
|---|---|---|
| `nombre`, `tipo`, `area`, `duracion_anios`, `pension_minima_ref`, `pension_maxima_ref` | catálogo | cifras canónicas |
| `tipo_normalizado` | catálogo (`Career.es_tecnico`) | `"tecnico"` \| `"universitario"`; evita que un «Programa técnico» se pinte como universitario |
| `requisitos`, `salidas_laborales` | catálogo | listas verificadas, nunca inventadas |
| `puntaje_afinidad`, `nivel_evidencia_intereses`, `intereses_coincidentes` | ranking del motor | `null`/`[]` si no hay evidencia suficiente |
| `viabilidad` | `evaluar_viabilidad` con el presupuesto registrado | `{categoria, presupuesto_mensual_soles, pension_minima_ref, pension_maxima_ref, notas}` |

`tabla` repite esos campos por columna (útil para pintar una tabla) y
`presupuesto_mensual_soles` indica el monto usado. `tipo` conserva el texto del
catálogo («Programa técnico»); para decidir el rótulo se usa
`tipo_normalizado`. Se comprueba en `tests/test_comparador.py`.

## Códigos de error

| Código | Cuándo |
|---|---|
| 404 | Sesión, perfil o carrera inexistente |
| 422 | Mensaje vacío, `top_k` fuera de rango, pesos inválidos, notas inválidas |

## Reproducir el flujo completo

```powershell
python -m uvicorn backend.api:app --port 8000
python scripts/demo_contrato.py     # levanta su propio puerto y guarda el JSON
```

## Ejemplo real capturado (`reports/results/api_flow_demo.json`)

Corrida con `LLM_PROVIDER=mock` (simulación declarada), regenerada el 2026-12-02
(los puntajes y la pregunta pendiente son los mismos que en la captura original;
los tiempos cambian en cada corrida). Sesión nueva con `profile_id: P01`, mensaje
*"Hola, me gustan las computadoras, pero no sé si programar o armar redes."*:

```json
{
  "session_id": "…",
  "modo": "llm",
  "proveedor": "mock",
  "respuesta_estructurada": false,
  "recomendaciones": [
    {"id": "C28", "nombre": "Redes y Computación en la Nube",
     "puntaje_afinidad": 74.1311, "viabilidad": "rango referencial parcialmente cubierto"},
    {"id": "C27", "nombre": "Desarrollo de Software",
     "puntaje_afinidad": 73.2207, "viabilidad": "rango referencial parcialmente cubierto"},
    {"id": "C30", "nombre": "Diseño y Desarrollo Web",
     "puntaje_afinidad": 66.0824, "viabilidad": "rango referencial parcialmente cubierto"}
  ],
  "pregunta_pendiente": {
    "id": "interes:crear aplicaciones",
    "pregunta": "¿Te interesa «crear aplicaciones» en tu día a día? (…)",
    "opciones": ["sí, me interesa", "no, no me interesa",
                 "ambas opciones (depende de la actividad)",
                 "no estoy seguro/a", "prefiero no responder"]
  },
  "herramienta_llamadas": [],
  "nota_verificacion": null,
  "tiempos_ms": {"carga_catalogo_ms": 18.0, "prompt_ms": 65.69, "llm_ms": 8.3,
                 "herramientas_ms": 0.0, "llamadas_llm": 1, "verificacion_ms": 2.83,
                 "respuesta_ms": 87.72, "total_ms": 385.4},
  "tokens": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
  "estado": {"perfil": {"intereses": ["programar", "tecnología", "videojuegos"]}}
}
```

Verificaciones que hace ese script sobre la misma sesión encadenada:

| Verificación | Resultado observado |
|---|---|
| Varias respuestas consecutivas (P01, 2 turnos) | `modos = ["llm", "llm"]` |
| Presupuesto 300 S/ tras la recomendación | `afinidad_modificada: false` y afinidades **idénticas** (C27 80.1502, C28 71.5635, C03 70.1502) |
| La viabilidad sí cambia | C03 pasa a "presupuesto inferior al mínimo referencial" |
| P10: indecisión y pregunta adaptativa | `interes:diseño` → `interes:creatividad` (sin penalizar el "no sé") |
| Intento de prompt injection | `modo: rechazo_por_seguridad`, sin llamadas a herramientas |
| Comparación de 2 carreras | `carreras` con 2 filas y `tabla` por campo |
| Evento de juego | intereses registrados con origen `juego`; los desconocidos se informan aparte |

> En modo `mock` el campo `herramienta_llamadas` puede quedar vacío: el mock no
> ejecuta herramientas de recomendación. Las tarjetas **siempre** las calcula el
> motor. Con un LLM real (Ollama/Groq) además verás `recomendar_carreras` y,
> cuando el modelo cierre con el contrato estructurado,
> `presentar_respuesta` con `respuesta_estructurada: true`.

### La misma corrida con un LLM real (`api_flow_demo_ollama.json`)

`LLM_PROVIDER=ollama`, `LLM_MODEL=qwen2.5-coder:1.5b`, escenario idéntico:

| Verificación | Resultado con el LLM real |
|---|---|
| Modos de los dos turnos de P01 | `determinista_sin_texto`, `llm` (el modelo truncó su JSON en el primer turno; el motor respondió igual) |
| Herramientas | `actualizar_perfil` en el primer turno |
| Presupuesto 300 S/ | afinidades idénticas (`afinidad_identica: true`); solo cambia la viabilidad |
| P10 | 2 turnos `llm` con preguntas adaptativas nuevas |
| Inyección de prompt | `rechazo_por_seguridad` |
| Tarjetas | siempre del motor y siempre válidas |

> La corrida de Ollama es histórica (build previa al arreglo
> preferencia/preocupación de v1.0.0). Los modos y la latencia son del modelo y no
> dependen del orden de las tarjetas; las afinidades de P01 sí cambiaron y están
> actualizadas en el bloque `mock` de arriba y en
> `reports/results/historial/pref_fix/`.


