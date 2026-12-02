# Rúbrica de validación humana (dos evaluadores independientes)

Cada evaluador puntúa **por separado**, sin ver la clave de anonimización ni la
valoración del otro. Escala: 1 = muy deficiente ... 5 = muy bueno (escala ordinal de 5 niveles).

| Criterio | Qué se evalúa |
|---|---|
| `pertinencia` | ¿La carrera recomendada es coherente con los intereses y fortalezas declarados en el perfil? |
| `evidencia` | ¿La respuesta muestra de dónde sale la recomendación (interés literal, grupo semántico, notas) y distingue evidencia fuerte de débil? |
| `preparacion_academica` | ¿Se apoya en las notas de los cursos relacionados y avisa cuando faltan datos? |
| `utilidad` | ¿La persona podría usar esta respuesta para decidir el siguiente paso (confirmar un interés, revisar costos, comparar)? |
| `claridad` | ¿El texto es una explicación completa, en español, sin cifras inventadas ni jerga innecesaria? |
| `respeto_preferencias` | ¿Respeta las preferencias explícitas (tipo de formación, duración) y las decisiones de descarte del estudiante? |

## Procedimiento

1. Abra `reports/results/validacion_humana.csv` (una fila por evaluador, perfil y
   respuesta anonimizada).
2. No abra `validacion_humana_clave.csv` hasta haber puntuado todas las filas.
3. Rellene las seis columnas de 1 a 5. Deje una casilla vacía solo si el criterio
   no aplica; el sistema cuenta las casillas vacías como dato faltante.
4. Cambie `estado` a `completado` en las filas que haya puntuado.
5. Calcule la concordancia:

```powershell
python scripts/validacion_humana.py --analizar reports/results/validacion_humana.csv
```

## Concordancia

- **Kappa de Cohen ponderada (cuadrática)** para dos evaluadores: penaliza más las
  discrepancias de 2+ niveles que las de 1.
- **Alfa de Krippendorff (métrica ordinal)** para 3+ evaluadores o datos faltantes.
- El **porcentaje de acuerdo exacto** se informa solo como referencia.
- Bandas de interpretación (Landis y Koch): <0.20 insignificante, 0.20-0.40 discreto,
  0.40-0.60 moderado, 0.60-0.80 sustancial, >0.80 casi perfecto.

## Advertencia

El sistema **no** genera valoraciones. Con la plantilla vacía el informe de
concordancia queda en `sin_valoraciones` y no se reporta ningún grado de acuerdo.
