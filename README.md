# Rumbo + NextYou — Orientación Vocacional Explicable

> **HACK[CIS] UNI 2026 · Track Educación** (Reto **Manantial**)  
> Experiencia gamificada e inteligente para que estudiantes de 4.° y 5.° de secundaria en Perú (junto con sus familias) descubran y comparen caminos reales de estudio sin presiones ni sesgos.

- **Videojuego interactivo (NextYou):** [https://11-three-pi.vercel.app/](https://11-three-pi.vercel.app/)
- **Orientador vocacional web (Rumbo):** [https://rumbo-orientador-ia.rumbo-edu.workers.dev/](https://rumbo-orientador-ia.rumbo-edu.workers.dev/)

---

## Previsualización

### 1. Videojuego interactivo — [NextYou](https://11-three-pi.vercel.app/)
Experiencia pixel-art donde el estudiante conversa con **Nova**, explora profesiones y desbloquea su perfil vocacional de forma inmersiva.

![NextYou — Pantalla principal](docs/preview/00-nextyou-inicio.png)

![NextYou — Experiencia interactiva con Nova](docs/preview/00-nextyou-experiencia.png)

---

### 2. Orientador vocacional explicable — [Rumbo](https://rumbo-orientador-ia.rumbo-edu.workers.dev/)
Complemento web para transformar esa exploración en decisiones claras junto con la familia: tarjetas estilo deslizable, comparativa transparente del Top 3, costos referenciales en `S/` y enlace directo para profundizar en **NextYou**.

![Explorar carreras y acceso a NextYou](docs/preview/01-explorar.png)

![Comparativa transparente Top 3](docs/preview/02-comparar.png)

![Chat orientador Rumbo](docs/preview/03-chat.png)

---

## ¿Qué problema resuelve la solución?

- **Orienta, nunca decide:** muestra 3 caminos compatibles (`Top 3`) explicando el puntaje paso a paso (intereses, notas MINEDU `AD/A/B/C` con equivalencia vigesimal, presupuesto mensual en `S/` y preferencia).
- **Cero datos reales de menores (0 PII):** incluye 10 perfiles ficticios listos para probar (`P01–P10`) y guardado local en el navegador sin exponer identidad real.
- **Catálogo real verificado (`40` opciones `C01–C40`):** carreras universitarias, programas técnicos y rutas públicas sin pensión (`S/ 0`).

| Módulo | Qué aporta al estudiante y su familia |
| :--- | :--- |
| **Videojuego NextYou** | Narrativa interactiva pixel-art con Nova y exploración de profesiones para conectar con el estudiante. |
| **Explorar (Tinder vocacional)** | Descubrimiento rápido por tarjetas con botón de preguntar, pasar o guardar para armar el Top 3. |
| **Comparar (Top 3)** | Desglose numérico transparente (`Intereses /35`, `Notas /25`, `Presupuesto /20`, `Preferencia /15`). |
| **Vista Familia** | Resumen pensado para conversar en casa con costos referenciales y exportación limpia para imprimir o guardar en PDF. |
| **Chat Rumbo** | Respuestas concretas y estructuradas sobre carreras, pensiones y conversación familiar, con filtros de seguridad. |
| **App instalable (PWA)** | Botón **Instalar app** desde el navegador en móvil o escritorio sin ocupar espacio adicional. |
