export const archive=['Cuadernos escolares','Fotografías de proyectos','Evaluaciones anteriores','Materiales científicos','Archivo de experiencias educativas'];
export const themes=[
 ['El agua y el medioambiente','Explicar cómo las actividades humanas pueden cambiar la calidad del agua.','¿Qué cambio observarías río abajo?',['Comparar estaciones y explicar posibles relaciones','Atribuir todos los cambios a una sola actividad','Clasificar la calidad solo por el color']],
 ['Matemáticas en la vida cotidiana','Aplicar porcentajes en una compra ficticia.','Un producto cuesta S/ 100 y tiene 20 % de descuento. ¿Cuál es el precio final?',['S/ 80','S/ 20','S/ 120']],
 ['Comunicación y creatividad','Organizar información para comunicar una idea claramente.','¿Cómo prepararías un cartel de la feria escolar?',['Titular claro, imagen relacionada y fecha visible','Tres titulares que compiten entre sí','Imagen sin fecha ni lugar']]
] as const;
export const activities=[
 ['Explicación guiada',10,'Introduce conceptos y ejemplos.'],['Pregunta inicial',5,'Explora conocimientos previos.'],
 ['Experimento conceptual',15,'Permite observar relaciones en un entorno digital seguro.'],['Trabajo colaborativo',15,'Comparte ideas y resuelve problemas en equipo.'],
 ['Actividad individual',10,'Da tiempo para comprobar la comprensión.'],['Representación gráfica',10,'Organiza y comunica información.'],
 ['Proyecto práctico',20,'Aplica conocimientos en un contexto.'],['Evaluación formativa',5,'Identifica avances y dificultades.'],['Reflexión final',5,'Revisa lo aprendido.']
] as const;
export const situations=[
 ['Mateo: ¿Para qué nos sirve aprender esto?','Explicar una aplicación cotidiana','Invitar a proponer usos y orientar sus ideas','Decir que saldrá en la evaluación','La clase relaciona el contenido con una situación conocida.','Varias personas aportan ejemplos y tú ayudas a conectarlos.','La pregunta sobre el propósito queda abierta.'],
 ['Valentina: Todavía no comprendo esta parte.','Explicar con otro ejemplo','Dar una actividad guiada y comprobar qué falta','Continuar de inmediato','Valentina encuentra otra manera de seguir la explicación.','Identificas qué paso necesita más acompañamiento.','La dificultad puede reaparecer en la siguiente tarea.'],
 ['Diego: Tenemos ideas distintas y no sabemos cómo empezar.','Ayudar a distribuir responsabilidades','Comparar ideas y acordar una estrategia','Resolver toda la tarea por el grupo','Cada integrante tiene una tarea clara.','El grupo explica y prueba un plan común.','El grupo recibe una respuesta, pero pierde la oportunidad de construirla.']
] as const;
export const layouts=['Filas tradicionales','Grupos colaborativos','Semicírculo'];
export const supports=['Instrucciones escritas','Explicación oral','Material gráfico','Ejemplos guiados','Tiempo adicional','Distintas formas de participar','Niveles de apoyo'];
export const works=[
 ['Mateo','Comprende el concepto y necesita ordenar su explicación.','Pide que ponga sus ideas en orden y justifique la relación.'],
 ['Lucía','Su esquema es claro. Todavía falta explicar algunas relaciones.','Pídele que describa qué significan dos conexiones del esquema.'],
 ['Adrián','Aplica el concepto a su proyecto, pero omite parte de la evidencia.','Pregunta qué evidencia respalda su decisión de diseño.'],
 ['Valentina','Su respuesta escrita demuestra comprensión.','Reconoce la explicación escrita e invítala a elegir cómo compartirla.'],
 ['Diego','Propone una solución en grupo. Falta justificar decisiones.','Pide al grupo que compare dos soluciones y justifique su elección.']
] as const;
export const resources=[
 ['Materiales educativos',20,'Disponibilidad de materiales'],['Capacitación docente',25,'Desarrollo docente'],['Recursos de accesibilidad',20,'Accesibilidad'],
 ['Biblioteca y lectura',15,'Diversidad'],['Laboratorio de proyectos',30,'Participación'],['Herramientas tecnológicas',25,'Disponibilidad de materiales'],
 ['Acompañamiento educativo',20,'Participación'],['Evaluación y seguimiento',15,'Seguimiento']
] as const;
export const moments=['Inicio','Desarrollo','Cierre'];
export function minutes(plan:string[]){
 return activities.reduce((sum,[,duration],i)=>sum+(moments.includes(plan[i+1])?duration:0),0);
}
export function coherentLesson(plan:string[]){
 return minutes(plan)<=45&&moments.every(moment=>plan.includes(moment))&&plan[2]==='Inicio'&&
  [3,4,5,6,7].some(i=>plan[i]==='Desarrollo')&&(plan[8]==='Cierre'||plan[9]==='Cierre');
}
export function resourceCost(picks:string[]){
 return resources.reduce((sum,[name,cost])=>sum+(picks.includes(name)?cost:0),0);
}
