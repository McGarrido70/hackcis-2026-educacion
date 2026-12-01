# Propuesta de Solución: **Rumbo** — Orientador Vocacional Explicable con IA

> **Evento:** HACK[CIS] UNI 2026 — Track Educación (Sponsor: **Manantial**)  
> **Equipo:** Equipo Express 2  
> **Rama de trabajo:** `andree`  
> **Fecha de elaboración:** 30 de noviembre de 2026  

---

## 1. Resumen Ejecutivo

**Rumbo** es un prototipo web conversacional en español diseñado para ayudar a estudiantes de **4.° y 5.° de secundaria (15 a 17 años)** y a **sus familias** a explorar caminos de formación (carreras universitarias y programas técnicos) de manera clara, transparente y sin sesgos.

A diferencia de los test vocacionales tradicionales —que arrojan etiquetas genéricas sin justificación— o de un chatbot genérico propenso a inventar datos, **Rumbo** combina:

1. **Un Motor de Scoring Determinista y Explicable (100 pts)** que cruza las respuestas del estudiante contra las **40 opciones reales del dataset oficial** (`data/manantial-carreras.csv`), garantizando trazabilidad total y cero alucinaciones.
2. **Un Agente Conversacional de IA (grounded al dataset)** que conversa en lenguaje cercano para un joven de 16 años, traduce cada puntaje en argumentos simples (*"¿Por qué encaja contigo?"*, *"Qué debes tener en cuenta"*, *"Primer paso esta semana"*) y permite simular escenarios en vivo.
3. **Un "Resumen para conversar en familia"** (ficha imprimible/exportable orientada a padres y apoderados) que responde directamente a sus dudas sobre **costo mensual real, oferta pública (S/ 0), duración, salidas laborales y cómo la carrera aprovecha las fortalezas del joven**.

---

## 2. Análisis del Reto, Usuarios, Restricciones y Sponsor (Manantial)

### 2.1 Problemática y Objetivo del Track
- **Problemática:** Muchos jóvenes terminan el colegio eligiendo carrera con poca información sobre sus propios intereses, los costos reales y el mercado laboral. Los test tradicionales entregan resultados genéricos sin explicar el *por qué*, lo que contribuye al cambio de carrera o abandono en el primer año.
- **Solución esperada:** Un prototipo web o chatbot con agente de IA que haga preguntas al estudiante, cruce sus respuestas con la base de carreras y explique cada recomendación en lenguaje simple, con **demo en vivo**.
- **Resultado mínimo por usuario:** Entregar **al menos 3 caminos posibles** (carreras universitarias o programas técnicos), cada uno con **requisitos, duración, costo referencial y salidas laborales**, explicando en palabras claras por qué encaja con el estudiante.

### 2.2 Usuarios Objetivo y Criterio del Sponsor
- **Usuarios primarios:** Estudiantes de 4.° y 5.° de secundaria (15–17 años), sin conocimientos técnicos.
- **Usuarios secundarios clave:** Sus familias (padres/apoderados), quienes suelen financiar los estudios y muchas veces influyen o generan presión en la decisión.
- **Criterio de evaluación de Manantial:** *Claridad y utilidad de las recomendaciones para un joven de 16 años y su familia: que se entienda por qué se recomienda cada camino.*

### 2.3 Alineación Estratégica con el Sponsor: Manantial (`manantial.pe`)
Manantial es una consultora peruana de tecnología (partner de **AWS, Google Cloud, Oracle y Anthropic/Claude**) enfocada en transformación digital mediante **Data Management** (*convertir datos en decisiones inteligentes*), **Observabilidad**, **FinOps** (*optimización y claridad de costos*), **Contact Center con IA** y programas de impulso al talento joven como **Manantial Trainees** y **AWS re/Start** (formación gratuita para empleabilidad cloud).

**Cómo reflejamos el ADN de Manantial sin sesgar la orientación:**
- **Datos para decisiones inteligentes:** Todo ranking se basa en evidencia verificable del CSV (notas, intereses, presupuesto, salidas), nunca en respuestas inventadas.
- **Mentalidad FinOps aplicada a la educación:** Transparencia total en costos mensuales referenciales, distinción explícita entre oferta pública (`S/ 0` de pensión) y privada, y alertas de costos ocultos (instrumental, insumos, mudanza).
- **Puente real al mercado TI (solo cuando aplica):** Únicamente cuando el sistema recomienda carreras del área **Tecnología** (`C01–C04`, `C27–C30`), se muestra una cápsula informativa sobre habilidades reales que hoy valoran empresas peruanas como Manantial (bases de datos, Linux, fundamentos cloud/AWS, inglés técnico intermedio, trabajo en equipo) y rutas de ingreso temprano (*AWS re/Start*, programas *Trainee*). Los perfiles de Salud, Arte, Industria o Sociales no se fuerzan hacia TI.

### 2.4 Cumplimiento de las 4 Restricciones Obligatorias

| Restricción del reto | Cómo la garantiza **Rumbo** |
| :--- | :--- |
| **1. Solo herramientas gratuitas o con crédito educativo** | Stack 100 % free-tier: Next.js + Tailwind en Vercel Hobby (`$0`), CSV en memoria sin BD de pago (`$0`), LLM via **Google Gemini API Free Tier** (`gemini-2.5-flash`) o **Groq Free Tier** (`llama-3.3-70b-versatile`) con fallback determinista local. |
| **2. Interfaz en español** | Toda la UI, prompts del sistema, explicaciones, badges, fichas familiares y mensajes de error están redactados en español peruano cercano y sin tecnicismos. |
| **3. No usar datos reales de menores** | Sin login, sin cuentas, sin base de datos ni almacenamiento de PII (nombre, DNI, colegio, correo). El modo demo carga los **10 perfiles ficticios (`P01–P10`)** y el modo exploración trabaja en sesión efímera anónima (edad/grado/intereses/notas en rango `AD/A/B/C`). |
| **4. La herramienta orienta, no decide** | Lenguaje no prescriptivo (*"3 caminos que encajan contigo"*), aviso permanente visible en pantalla, presentación de pros/alertas de cada opción y preguntas sugeridas para decidir junto con la familia. |

---

## 3. Análisis de los Datos del Reto

Los archivos oficiales se encuentran en el repositorio bajo [`data/manantial-carreras.csv`](../data/manantial-carreras.csv) y [`data/manantial-perfiles.csv`](../data/manantial-perfiles.csv), junto con el video oficial de presentación del reto ([`docs/media/manantial-reto.mp4`](./media/manantial-reto.mp4), 2:47 min), donde Manantial Tecnológico refuerza sus pilares de *"Tecnología con propósito"*, *"¿Se entiende por qué?"*, *"Claridad y utilidad para jóvenes y familias"*, *"La herramienta orienta, no decide"* y la oportunidad de aprender sobre IA y nube.

### 3.0 Evidencia Visual del Video Oficial del Reto

| Captura (timestamp) | Mensaje clave de Manantial | Cómo responde **Rumbo** |
| :--- | :--- | :--- |
| ![Tecnología con propósito](./media/frames/01-tecnologia-con-proposito.png)<br>`00:23` | **Tecnología con propósito** | IA aplicada a reducir deserción vocacional y dar visibilidad financiera real a jóvenes peruanos. |
| ![Recomendaciones que expliquen por qué](./media/frames/02-recomendaciones-por-que.png)<br>`00:57` | **Recomendaciones que expliquen por qué** | Desglose visual de puntaje (Intereses, Cursos, Presupuesto, Modalidad) y bloque *"¿Por qué encaja contigo?"*. |
| ![Al menos 3 caminos posibles](./media/frames/03-tres-caminos-posibles.png)<br>`01:22` | **Al menos 3 caminos posibles** | Siempre entrega Top 3 diversificado (universitarias + técnicas) más un *Camino Puente* cuando aplica. |
| ![Requisitos, duración y salidas laborales](./media/frames/04-requisitos-duracion-salidas.png)<br>`01:29` | **Requisitos · duración · salidas laborales** | Tarjetas con pensión en `S/`, badge *"Oferta pública S/ 0"*, requisitos exactos y alertas de costos ocultos. |
| ![La herramienta orienta, no decide](./media/frames/05-orienta-no-decide.png)<br>`02:17` | **La herramienta orienta, no decide** | Pill ético permanente, tono no prescriptivo y alertas honestas para decidir con criterio propio. |
| ![Claridad y utilidad para jóvenes y familias](./media/frames/06-claridad-jovenes-familias.png)<br>`02:26` | **Claridad y utilidad para jóvenes y familias** | Doble vista **Vista Joven** / **Vista Familia** con ficha imprimible/PDF pensada para padres. |

### 3.1 Hallazgos sobre el Catálogo de Carreras (`manantial-carreras.csv`)
- **Total de opciones:** **40** (`C01` a `C40`).
  - **26 Carreras universitarias** (5 a 7 años: 24 de 5 años, `C21 Derecho` de 6 años y `C11 Medicina Humana` de 7 años).
  - **14 Programas técnicos** (todos de **3 años**).
- **Distribución en 8 áreas:**
  - `Tecnología` (8): 4 universitarias (`C01–C04`) + 4 técnicas (`C27–C30`).
  - `Negocios` (8): 5 universitarias (`C16–C20`) + 3 técnicas (`C36–C38`).
  - `Ingeniería` (6): todas universitarias (`C05–C10`).
  - `Salud` (6): 5 universitarias (`C11–C15`) + 1 técnica (`C34`).
  - `Sociales y comunicación` (4): todas universitarias (`C21–C24`).
  - `Arte y diseño` (3): 2 universitarias (`C25–C26`) + 1 técnica (`C39`).
  - `Industria` (3): todas técnicas (`C31–C33`).
  - `Servicios` (2): todas técnicas (`C35`, `C40`).
- **Oferta pública vs. privada (`pension_mensual_min_soles_ref`):**
  - **33 opciones tienen `min = 0`**, lo que indica existencia de oferta pública sin pensión (clave para presupuestos ajustados de S/ 300 a S/ 600).
  - **7 opciones solo muestran oferta privada (`min > 0`):** `C03 Ingeniería de Software` (S/ 900–2500), `C04 Ciberseguridad` (S/ 900–2400), `C19 Marketing` (S/ 700–2400), `C20 Negocios Internacionales` (S/ 700–2500), `C26 Diseño Gráfico` (S/ 600–2300), `C30 Diseño y Desarrollo Web` (S/ 350–900) y `C39 Marketing Digital y Publicidad` (S/ 350–1100).
- **Requisitos especiales y costos ocultos críticos para explicar a familias:**
  - **Examen de admisión muy competitivo y 7 años:** `C11 Medicina Humana`.
  - **Prueba de aptitud:** `C25 Arquitectura`, `C26 Diseño Gráfico` (algunas instituciones).
  - **Examen médico para prácticas:** `C10 Ingeniería de Minas`, `C34 Enfermería Técnica`.
  - **Costos adicionales fuera de pensión:** `C14 Odontología` (*costo de instrumental*), `C35 Gastronomía` (*costo de insumos y uniforme*).
- **Alineación exacta con cursos escolares (CNEB):** El campo `cursos_relacionados` usa exactamente los **7 cursos** presentes en los perfiles: `Matemática`, `Comunicación`, `Ciencia y Tecnología`, `Ciencias Sociales`, `Inglés`, `Arte y Cultura` y `Educación para el Trabajo`.

### 3.2 Análisis de los 10 Perfiles Ficticios (`manantial-perfiles.csv`) y Casos Borde

| ID | Edad / Grado / Ciudad | Intereses y Fortalezas | Notas clave (`AD`/`C`) | Presupuesto | Preferencia y Preocupación | Reto de diseño que exige este perfil |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P01** | 16 · 5.° · Lima | Tecnología, programar, videojuegos / Lógica, paciencia | **Mat: AD**; Com, CyT, Ing: A | S/ 800 | Carrera corta para trabajar pronto / Universidad muy cara | Priorizar `C27` (3 años, S/ 0–900) y `C30` (3 años, S/ 350–900), mostrando también puente público en `C01` (S/ 0). |
| **P02** | 15 · 4.° · Arequipa | Salud, ayudar a personas, deporte / Empatía, constancia | **CyT: AD**; Com, CS, EPT: A | S/ 1500 | Universidad / No saber si aguantará carrera larga | Mostrar `C15 Nutrición` y `C12 Enfermería` (5 años) frente a `C11 Medicina` (7 años + muy competitiva), e incluir `C34` (3 años) como plan B sin estrés. |
| **P03** | 17 · 5.° · Trujillo | Dibujar, diseño, redes sociales / Creatividad, com. visual | **Arte: AD**; **Mat: C**; Com, CS, EPT: A | S/ 600 | Algo creativo con salida laboral / Que en casa piensen que el arte no da trabajo | **Caso estrella para Vista Familia:** evitar `C25 Arquitectura` (pide Matemática y aptitud) y destacar `C39 Marketing Digital` (S/ 350–1100), `C30 Diseño Web` (S/ 350–900) y `C26 Diseño Gráfico` (alerta de pensión mínima S/ 600). |
| **P04** | 16 · 5.° · Cusco | Idiomas, viajar, atender personas / Sociabilidad, inglés | **CS: AD, Ing: AD**; Com, Arte: A | S/ 500 | Estudiar cerca de casa / Costo de mudarse | Priorizar `C40 Turismo y Hotelería` (pública S/ 0, alta demanda en Cusco) y `C22`/`C23`, advirtiendo que `C20 Negocios Int.` parte en S/ 700. |
| **P05** | 16 · 5.° · Piura | Negocios, emprender, liderar / Organización, iniciativa | **EPT: AD**; Mat, Com, CS: A | S/ 1200 | Trabajar y estudiar a la vez / Elegir mal y perder dinero | Combinar carreras técnicas cortas/flexibles (`C36 Adm. técnica`, `C38 Logística`) con `C16 Administración` o `C06 Ing. Industrial` (pública S/ 0), explicando retorno rápido. |
| **P06** | 15 · 4.° · Huancayo | Máquinas, reparar equipos, autos / Trabajo manual, resolver problemas | **EPT: AD**; **Com: C, Ing: C** | S/ 400 | Programa técnico / Que su rendimiento en letras no alcance | **Caso clave de equidad:** no castigar su `C` en Comunicación/Inglés; las carreras técnicas `C32 Mecatrónica Automotriz`, `C31 Electrónica` y `C29 Soporte TI` piden `CyT`, `EPT` o `Mat` (`B`/`AD`) y tienen opción pública `S/ 0`. |
| **P07** | 17 · 5.° · Iquitos | Medio ambiente, naturaleza, investigar / Curiosidad, observación | **CyT: AD**; Mat, Com, CS: A | S/ 900 | Universidad pública / Que no haya la carrera en su ciudad | Recomendar `C09 Ing. Ambiental` (pública S/ 0), `C02 Ciencia de Datos` y `C10`/`C07` con nota explícita de verificar oferta presencial/regional en Loreto (UNAP u otras). |
| **P08** | 16 · 5.° · Chiclayo | Debatir, leer, sociedad / Argumentación, redacción | **Com: AD, CS: AD**; Ing: A | S/ 1800 | Universidad / **Presión familiar por estudiar Medicina** | **Caso estrella de orientación:** respetar al joven sin invalidar a sus padres; recomendar `C21 Derecho`, `C22 Ciencias de la Comunicación` y `C13 Psicología` (que conecta "ayudar a personas" con sus `AD` en Com/CS) y explicar por qué `C11` no alinea con sus intereses ni con su `B` en CyT. |
| **P09** | 17 · 5.° · Puno | Números, orden, analizar / Cálculo, responsabilidad | **Mat: AD**; CyT, CS, EPT: A; **Ing, Arte: C** | S/ 300 | Opción pública o con beca / No poder pagar pensión | Filtrar fuertemente por `min = 0`: `C17 Contabilidad` (pide Mat, no pide Inglés), `C37 Contabilidad técnica` (3 años, S/ 0) y `C18 Economía` (pide Mat y CS, S/ 0). Evitar opciones que exigen Inglés (`C01`, `C20`) por su `C`. |
| **P10** | 15 · 4.° · Lima | Música, videos, varias cosas / Creatividad, curiosidad | **Arte: A**; todo lo demás **B** | S/ 1000 | Todavía no sabe / Sentir que todos ya decidieron menos él o ella | **Caso anti-ansiedad:** validar que en 4.° de secundaria es normal explorar; ofrecer 3 caminos amplios y combinables (`C22 Ciencias de la Comunicación`, `C39 Marketing Digital`, `C30 Diseño y Desarrollo Web`) con pasos exploratorios sin presión. |

---

## 4. Propuesta de Solución: **Rumbo** (Arquitectura Híbrida Explicable)

### 4.1 Por qué un Enfoque Híbrido (Motor Determinista + Agente IA)
Un chatbot puro con LLM suele inventar carreras que no están en el CSV, equivocarse en los montos de pensión o cambiar sus recomendaciones ante la misma entrada. **Rumbo** separa responsabilidades:
- **El Motor Determinista (código puro en TypeScript)** calcula la afinidad exacta contra las 40 filas de `manantial-carreras.csv`, produce puntajes desglosados por criterio y detecta alertas (presupuesto, cursos débiles, duración, costos ocultos).
- **El Agente de IA (LLM)** conduce la conversación amigable en español, extrae los intereses/preferencias del diálogo libre y redacta las explicaciones personalizadas **exclusivamente** usando los datos verificados que entrega el motor. Si la API externa falla en vivo, un generador de plantillas explicables garantiza que la demo nunca se caiga.

### 4.2 Flujo de Experiencia de Usuario

```mermaid
flowchart TD
    A["Inicio en español: Elige cómo explorar"] --> B["Modo Demo: Perfiles Ficticios P01-P10"]
    A --> C["Modo Guiado Anónimo: 4 a 6 preguntas"]
    B --> D["Motor de Scoring Explicable sobre 40 carreras CSV"]
    C -->|"Chips + texto libre (sin PII)"| E["Agente IA extrae perfil estructurado"]
    E --> D
    D --> F["Top 3 Caminos Recomendados + Opcion Puente"]
    F --> G["Vista Joven: Por que encaja, requisitos, S/ y salidas"]
    F --> H["Vista Familia: Ficha imprimible para padres"]
    F --> I["Chat de seguimiento: Comparar o simular escenarios"]
    G --> J{"Area Tecnologia?"}
    J -->|"Si"| K["Puente al mercado real: Habilidades y Manantial/AWS re-Start"]
    J -->|"No"| L["Primer paso esta semana acorde al area"]
```

### 4.3 Funcionalidades Clave
1. **Selector de Perfiles Ficticios (`P01–P10`) + Exploración Guiada Anónima:**
   - En un clic el jurado puede probar cualquier perfil complejo (`P03`, `P08`, `P10`) y ver sus datos cargados con transparencia.
   - En el modo guiado, el agente hace máximo 5–6 preguntas conversacionales (qué le gusta hacer, cómo le va en los 7 cursos usando `AD/A/B/C`, presupuesto familiar aproximado, preferencia de duración y mayor preocupación), sin pedir nombre real ni datos personales.
2. **Tarjetas de los 3 Caminos Posibles (mínimo garantizado):**
   - Cada tarjeta muestra de forma visual y sin jerga:
     - **Tipo y Duración:** Carrera universitaria (5–7 años) o Programa técnico (3 años), más etiqueta de afinidad (ej. *"Encaje muy alto"*).
     - **Costo Referencial Mensual:** Rango exacto en soles del CSV + badge verde **"Oferta pública disponible (S/ 0 pensión)"** cuando `min = 0`, o aviso claro si solo hay oferta privada, más alertas de costos extra (*instrumental*, *insumos*).
     - **Requisitos de Ingreso y Salidas Laborales:** Traducidos a ejemplos cotidianos (qué hace alguien que trabaja en eso).
     - **"¿Por qué encaja contigo?":** Cita explícita de sus intereses y sus cursos con nota `AD`/`A`.
     - **"Qué debes tener en cuenta" y "Primer paso esta semana":** Advertencias honestas (p. ej. si tiene `B` o `C` en un curso pedido, o competencia de admisión) y una acción concreta gratuita para explorar la carrera hoy.
   - **Camino Puente (Bonus):** Cuando el joven quiere trabajar pronto o tiene presupuesto bajo, se sugiere cómo un programa técnico de 3 años (`C27`, `C36`, `C37`) puede servir luego para convalidar o financiar una carrera universitaria (`C01`, `C16`, `C17`).
3. **Feature Diferenciadora — "Resumen para conversar en familia":**
   - Un botón genera una ficha limpia y lista para imprimir/guardar en PDF pensada para mamá, papá o apoderados.
   - Responde en lenguaje directo: *¿Cuánto cuesta al mes? ¿Cuántos años dura? ¿En qué puede trabajar? ¿Cómo aprovecha las fortalezas reales del estudiante? ¿Cómo responde a la preocupación principal (ej. "el arte sí tiene salida digital" en P03, o "por qué Derecho/Psicología encajan mejor que Medicina" en P08)?*
4. **Chat de Seguimiento y Simulación ("¿Qué pasa si...? ")**:
   - Permite preguntar en lenguaje natural: *"¿Qué cambia si solo busco universidad pública?"*, *"¿Cuál tiene salida laboral más rápida?"* o *"Ayúdame a explicarle esta opción a mis padres"*.

---

## 5. Diseño del Motor de Scoring Explicable (100 puntos)

Cada una de las 40 carreras (`C01–C40`) recibe un puntaje transparente `0–100` desglosado en 5 componentes:

| Componente | Peso | Regla de cálculo y lógica de equidad |
| :--- | :---: | :--- |
| **1. Afinidad de intereses** | **35 pts** | Coincidencia semántica entre intereses del estudiante y `intereses_afines` + `salidas_laborales` mediante un diccionario normalizado en español (ej. `"videojuegos" -> programar, crear aplicaciones`; `"redes sociales" -> creatividad, medios`; `"autos" -> máquinas, reparar equipos`). |
| **2. Fortaleza académica** | **25 pts** | Promedio ponderado **solo sobre los cursos que la carrera lista en `cursos_relacionados`** (`AD=4, A=3, B=2, C=1`). **Regla clave:** si un estudiante tiene `C` en Comunicación o Inglés (como `P06` o `P09`), **no se le penaliza** en carreras que no requieren esos cursos. Si tiene `C` en un curso requerido, se resta puntaje y se genera una alerta constructiva. |
| **3. Viabilidad económica** | **20 pts** | Compara `presupuesto_mensual_soles` contra `pension_mensual_min_soles_ref` y `max`: si `min == 0` y el presupuesto es bajo o prefiere pública, obtiene puntaje máximo (`20/20`) destacando la vía pública; si `min > presupuesto`, penaliza fuerte y alerta al usuario. |
| **4. Preferencia de duración y modalidad** | **15 pts** | Alinea `preferencia` (*carrera corta/técnica/trabajar pronto* -> favorece 3 años; *universidad* -> favorece 5–7 años; *no sabe* -> puntaje neutro para mostrar variedad). |
| **5. Diversidad y manejo de preocupación** | **5 pts + guardrails** | Evita devolver 3 opciones idénticas cuando el estudiante está indeciso (`P10`, promoviendo al menos 2 áreas o combinar técnica + universitaria) y activa advertencias específicas según `preocupacion` (ej. duración de 7 años en `P02`, mudanza en `P04`, oferta regional en `P07`). |

### 5.1 Validación Esperada en Perfiles Críticos

| Perfil | Top 3 Caminos Esperados (`ID + Nombre`) | Enfoque clave que muestra Rumbo |
| :--- | :--- | :--- |
| **P01** (Lima, S/ 800, carrera corta TI) | `C27 Desarrollo de Software`, `C30 Diseño y Desarrollo Web`, `C01 Ingeniería de Sistemas` (vía pública S/ 0) | Muestra 2 programas técnicos de 3 años dentro del presupuesto + 1 carrera universitaria pública (`S/ 0`) y cápsula de habilidades reales TI (Manantial). |
| **P03** (Trujillo, S/ 600, Arte `AD`, Mat `C`) | `C39 Marketing Digital y Publicidad`, `C30 Diseño y Desarrollo Web`, `C26 Diseño Gráfico` | Descarta `C25 Arquitectura` (pide Matemática), prioriza salidas digitales empleables y genera ficha familiar demostrando demanda laboral real. |
| **P06** (Huancayo, S/ 400, EPT `AD`, Com/Ing `C`) | `C32 Mecatrónica Automotriz`, `C31 Electrónica y Automatización Industrial`, `C29 Soporte de TI` | Todas técnicas de 3 años con opción pública `S/ 0` y sin barrera por sus notas en letras; lenguaje práctico y directo. |
| **P08** (Chiclayo, S/ 1800, Com/CS `AD`, presión por Medicina) | `C21 Derecho`, `C22 Ciencias de la Comunicación`, `C13 Psicología` | Empatiza con la presión familiar, explica con datos por qué `C11` (7 años, CyT) no coincide con sus fortalezas y arma argumentos respetuosos para conversar en casa. |
| **P10** (Lima, 15 años, indeciso, notas `B`, Arte `A`) | `C22 Ciencias de la Comunicación`, `C39 Marketing Digital y Publicidad`, `C30 Diseño y Desarrollo Web` | Tono libre de ansiedad (*"tienes tiempo para explorar"*), mezcla opciones universitarias y técnicas en torno a su creatividad visual/audiovisual. |

---

## 6. Arquitectura Técnica y Stack 100 % Gratuito

```mermaid
flowchart LR
    UI["Frontend Next.js + Tailwind (Vercel Free)"] --> API["API Routes (Next.js App Router)"]
    API --> CSV["Loader en memoria: data/*.csv (40 carreras, 10 perfiles)"]
    API --> Engine["Motor de Scoring Explicable + Guardrails"]
    API --> LLM["Capa LLMProvider (Gemini Free / Groq Free / Fallback Local)"]
    Engine --> Out["JSON estructurado: Top 3 + Desglose + Ficha Familiar"]
    LLM --> Out
```

### 6.1 Stack Tecnológico (Costo S/ 0)
- **Frontend & Backend:** **Next.js (App Router) + TypeScript + Tailwind CSS** en un único despliegue gratuito en **Vercel (Hobby Plan)**.
- **Persistencia:** **Sin base de datos** — `manantial-carreras.csv` y `manantial-perfiles.csv` se leen en memoria en el servidor; el estado de sesión vive únicamente en el cliente (privacidad por diseño para menores).
- **Agente de IA (`LLMProvider` desacoplado):**
  - **Opción primaria:** Google **Gemini API Free Tier** (`gemini-2.5-flash`) con salida JSON estructurada.
  - **Alternativa gratuita:** **Groq Free Tier** (`llama-3.3-70b-versatile`) o **Claude (Anthropic)** en caso de contar con crédito educativo.
  - **Resiliencia en vivo:** Si falla la red o se alcanza un rate-limit durante la presentación, el backend activa automáticamente un **generador explicable local** basado en los factores reales del motor para no interrumpir la demo.

### 6.2 Estructura Propuesta del Proyecto

```text
hackcis-2026-educacion/
├── data/
│   ├── manantial-carreras.csv       # Base oficial de 40 carreras/programas
│   └── manantial-perfiles.csv       # 10 perfiles ficticios de apoyo
├── docs/
│   └── PROPUESTA_SOLUCION.md        # Este documento de análisis y propuesta
└── src/                             # (Siguiente paso: implementación del MVP)
    ├── lib/
    │   ├── csvLoader.ts             # Parser y tipos de Carrera / Perfil
    │   ├── scoringEngine.ts         # Motor explicable (100 pts + diccionario sinónimos)
    │   ├── llmProvider.ts           # Adaptador Gemini / Groq / Fallback determinista
    │   └── guardrails.ts            # Validación estricta de IDs C01-C40 y anti-PII
    ├── app/
    │   ├── page.tsx                 # Landing + Selector Demo (P01-P10) / Chat Guiado
    │   └── api/
    │       ├── recommend/route.ts   # Cruza perfil -> Top 3 + explicación IA
    │       └── chat/route.ts        # Seguimiento y simulador "¿y si...?"
    └── components/
        ├── ChatFlow.tsx             # Conversación adaptativa con chips rápidos
        ├── CareerCard.tsx           # Tarjeta explicable (costos, por qué, alertas, paso)
        ├── FamilySummary.tsx        # Vista imprimible "Resumen para conversar en familia"
        └── TechBridgeCard.tsx       # Cápsula mercado real TI (referencia Manantial)
```

### 6.3 Guardrails de Privacidad, Ética y Precisión
- **Validación estricta de groundedness:** Toda recomendación devuelta por el LLM debe corresponder a un `id` válido en `C01–C40`; las cifras de duración y pensión se inyectan directamente desde el CSV, nunca desde el modelo.
- **Anti-PII:** El prompt y la UI bloquean o advierten no ingresar nombres completos, teléfonos, direcciones ni nombres de colegios.
- **Disclaimer visible:** *"Rumbo es una herramienta de orientación educativa basada en datos referenciales; no decide por ti ni reemplaza la conversación con tu familia y docentes."*

---

## 7. Plan de Ejecución (Sprint hasta Miércoles 2 de diciembre, 4:00 p. m.)

| Fase | Ventana estimada | Entregables clave |
| :--- | :--- | :--- |
| **Fase 1 · Base y Motor** | Lun 30 nov (noche) – Mar 1 dic (mañana) | Scaffold Next.js + Tailwind, `csvLoader.ts`, `scoringEngine.ts` con diccionario de sinónimos y tests unitarios sobre `P01–P10`. |
| **Fase 2 · Agente IA y APIs** | Mar 1 dic (tarde) | `llmProvider.ts` (Gemini Free + fallback local), endpoints `/api/recommend` y `/api/chat`, validación estricta de IDs y tono juvenil/familiar. |
| **Fase 3 · UI Joven + Vista Familia** | Mar 1 dic (noche) – Mié 2 dic (mañana) | Chat guiado con chips, selector rápido `P01–P10`, `CareerCard`, `FamilySummary` imprimible (`window.print()` estilizado) y `TechBridgeCard`. |
| **Fase 4 · QA, Deploy y Pitch** | Mié 2 dic (tarde, antes de 4:00 p. m.) | Pruebas de extremo a extremo con los 10 perfiles, deploy en Vercel, verificación de fallback sin API key y ensayo de demo en 3–4 minutos. |

**Reparto sugerido (equipo de 2 a 4 personas):**
- *Backend / Scoring & IA:* `csvLoader`, `scoringEngine`, `llmProvider`, endpoints y pruebas con `P01–P10`.
- *Frontend / UX Joven & Familia:* Flujo conversacional, tarjetas de caminos, ficha imprimible familiar y diseño responsive móvil-first.
- *Datos, Copy & Pitch:* Refinar diccionario de sinónimos, redacción empática en español para 15–17 años, verificación de restricciones y guion de demo.

---

## 8. Guion Sugerido para Demo en Vivo (3 a 4 minutos)

1. **El problema en 20 s:** *"Un joven de 16 años hoy recibe un test que le dice 'eres creativo', pero su familia tiene miedo de que no consiga trabajo o no pueda pagar la pensión."*
2. **Caso 1 — Perfil `P03` (Trujillo, 17 años, Arte `AD`, Mat `C`, S/ 600):** Mostrar cómo **Rumbo** descarta Arquitectura, propone 3 caminos digitales empleables (`C39`, `C30`, `C26`) explicando el *por qué* en lenguaje simple, y abrir **1 clic en "Resumen para conversar en familia"** para mostrarle al jurado cómo se resuelve la preocupación de los padres con costos y salidas claras.
3. **Caso 2 — Perfil `P08` (Chiclayo, presión familiar por Medicina) o exploración en vivo del jurado:** Mostrar cómo el chat maneja la presión familiar sin confrontación, o pedirle al jurado que responda 4 clics en vivo para demostrar que no recolecta datos personales, recomienda al instante y permite preguntar *"¿y si prefiero opción pública?"*.
4. **Cierre (15 s):** Resumir cumplimiento estricto (100 % gratis, español, 0 datos de menores, grounded a las 40 carreras, puente a habilidades reales cuando aplica TI) y recordar que **Rumbo orienta, el estudiante y su familia deciden**.

---

## 9. Demo Interactiva del Prototipo (`demo/index.html`)

En la carpeta [`demo/`](../demo/index.html) se incluye un prototipo funcional **zero-build** (sin dependencias ni servidor obligatorio) listo para probar ahora mismo y validar las reglas de negocio de esta propuesta sobre los **40 programas reales** y los **10 perfiles ficticios**:

- **Cómo abrirlo al instante:** hacer doble clic en [`demo/index.html`](../demo/index.html) (funciona directo vía `file://`) o servir la raíz con `npx serve .` / `python -m http.server` y abrir `/demo/`.
- **Qué incluye:**
  - [`demo/data.js`](../demo/data.js): catálogo exacto de las 40 carreras (`C01–C40`) y los 10 perfiles (`P01–P10`) generados desde los CSV oficiales.
  - [`demo/scoring.js`](../demo/scoring.js): motor determinista explicable (100 pts en 4 ejes + guardrails), generador de ficha familiar, asistente de seguimiento (`"¿Y si solo busco opción pública?"`, `"¿Cuál es más rápida para trabajar?"`, `"¿Cómo hablo con mis papás?"`) y soporte opcional para **Google Gemini API Free Tier** con fallback automático local.
  - [`demo/index.html`](../demo/index.html), [`demo/styles.css`](../demo/styles.css) y [`demo/app.js`](../demo/app.js): interfaz completa en español con **Perfiles Demo (`P01–P10`)**, **Explorar desde cero** (anónimo, sin PII), **Vista Joven**, **Vista Familia** imprimible (`window.print()`), **Camino Puente** y **Referencia del mercado TI (Manantial)** cuando corresponde.
