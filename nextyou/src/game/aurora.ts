export const systems=['Mecánico','Electrónico','Energético','Seguridad','Información'];
export const parts=[
 ['Motor','Representa el origen del movimiento',2],['Transmisión','Representa cómo se transmite la potencia',0],['Ruedas','Representan el contacto con la superficie',0],
 ['Suspensión','Contribuye a la estabilidad y comodidad',0],['Dirección','Permite orientar el vehículo',0],['Frenado','Ayuda a reducir el movimiento',3],
 ['Refrigeración','Ayuda a mantener condiciones térmicas',0],['Batería','Almacena energía',2],['Sensores','Representan condiciones observadas',1],
 ['Unidad de control','Interpreta señales y coordina funciones conceptuales',1],['Tablero','Comunica el estado del prototipo',4],['Carrocería','Da forma al vehículo y protege su interior',3]
] as const;
export const vehicles=[
 ['Nova Classic','Combustión interna','Combustible','Motor térmico y transmisión','Documentación del sistema térmico'],
 ['Aurora Hybrid','Híbrida','Combustible y energía eléctrica','Propulsión térmica y eléctrica','Historial de ambas fuentes de energía'],
 ['Aurora Electric','Eléctrica','Energía eléctrica','Batería y motor eléctrico','Evaluación profesional del sistema energético']
];
export const sensors=['Temperatura','Velocidad','Posición','Proximidad','Presión','Identificación'];
export const questions=['Consultar condición térmica','Reconocer el movimiento virtual','Avisar si hay un objeto cerca'];
export const sensorAnswers=['Temperatura','Velocidad','Proximidad'];
export const docs=[
 ['Aurora 1.0','Abril · Primer prototipo mecánico. Movimiento evaluado en una escena aislada.'],
 ['Aurora 2.0','Junio · Incorporación de sensores. Evaluación electrónica por separado.'],
 ['Aurora 3.0','Agosto · Nuevo tablero. Todavía usa referencias de una versión anterior.'],
 ['Pruebas individuales','20 pruebas virtuales: 13 sin observaciones y 7 para revisión.'],
 ['Integración pendiente','Los informes mezclan versiones y condiciones. Falta una evaluación conjunta.']
];
export const logTypes=['Información disponible','Información insuficiente','Inconsistencia documental','Evaluación especializada pendiente','Resultado virtual verificado'];
export const logs=[
 ['AUR-101','Falta una lectura en la ficha.',1],['AUR-202','Tablero 3.0 y referencia 2.0.',2],['AUR-303','El mismo resultado aparece dos veces.',2],
 ['AUR-404','El indicador figura como no disponible.',1],['AUR-505','No hay evaluación conjunta.',3]
] as const;
export const dashboards=[
 ['Coherente','Energía disponible · Temperatura estable · Movimiento virtual registrado · Archivo 3.0','Registrar lo observado'],
 ['Contradictoria','Tablero 3.0 · Lectura etiquetada 2.0 · Revisión pendiente','Comparar versiones'],
 ['Incompleta','Energía sin lectura · Movimiento no documentado · Archivo parcial','Informar que falta evidencia']
];
export const bodies=['Compacta','Deportiva','Familiar','Utilitaria'];
export const priorities=['Comodidad','Eficiencia conceptual','Capacidad de transporte','Experiencia del usuario','Facilidad de mantenimiento','Diseño visual'];
export const profiles=['Rosa · pedidos del barrio','Diego · traslados familiares','Valeria · exhibición educativa'];
export const tests=['Entorno urbano','Transporte de productos','Demostración tecnológica'];
export const maintenance=['Historial','Documentación','Evaluación programada','Observaciones','Recomendaciones del fabricante','Seguimiento','Comunicación','Trabajos documentados'];
export const intervals=['Prevención','Incidencia','Seguimiento','Actualización documental'];
export const workshop=[
 ['Diagnóstico virtual',25],['Laboratorio electrónico',25],['Inventario',20],['Capacitación',20],['Documentación',15],['Atención al cliente',15],['Prevención',20],['Pruebas conceptuales',30]
] as const;
export const furniture=['Estaciones de trabajo','Computadoras','Estanterías','Exhibición','Recepción'];
export const colors=['Rojo','Azul','Naranja','Gris','Blanco','Amarillo'];
export const extras=['tecnologias','usuarios','taller','mantenimiento','casos'];
export const revisions=['diseno','pruebas','diagnostico','tablero','atencion','taller',...extras];
export const cost=(v:string[])=>workshop.reduce((sum,[name,price])=>sum+(v.includes(name)?price:0),0);
export const fit=(profile:number,body:string,priority:string)=>[
 ['Compacta','Utilitaria'].includes(body)&&['Capacidad de transporte','Facilidad de mantenimiento','Eficiencia conceptual'].includes(priority),
 ['Familiar','Compacta'].includes(body)&&priority==='Comodidad',
 ['Deportiva','Compacta'].includes(body)&&['Diseño visual','Experiencia del usuario','Eficiencia conceptual'].includes(priority)
][profile]??false;
export function trial(design:string[],index:number){
 const [name,body,technology,,,,,,,priority,profile]=design;
 const configured=validAurora('diseno',design),suitable=fit(index,body,priority);
 return {name,configured,suitable,verified:configured&&suitable,selected:Number(profile)===index,technology};
}
export const cases=[
 ['Rosa','Registro de suspensión incompleto','Pedir evaluación profesional'],
 ['Diego','El tablero y el historial usan versiones distintas','Comparar los dos registros'],
 ['Aurora','Las evaluaciones por separado están disponibles','Mantener pendiente la evaluación conjunta']
];
export const service=[
 ['La información es insuficiente','Explicar la evaluación pendiente','Pedir revisión especializada','Inventar una causa'],
 ['Presión comercial','Mostrar solo lo verificado','Proponer una demostración virtual','Afirmar que todo está comprobado'],
 ['Diferencias documentales','Separar registros y avisar','Solicitar revisión conjunta','Ignorar las diferencias']
];
export function validAurora(stage:string,v:string[]){
 const exact=(a:readonly string[])=>v.length===a.length&&v.every((x,i)=>x===a[i]);
 switch(stage){
 case 'componentes':return exact(parts.map(row=>row[1]));
 case 'sistemas':return exact(parts.map(row=>systems[row[2]]));
 case 'tecnologias':return exact(vehicles.map(row=>row[1]));
 case 'sensores':return exact(sensorAnswers);
 case 'archivo':return exact(docs.map(row=>row[0]));
 case 'diagnostico':return exact(logs.map(row=>logTypes[row[2]]));
 case 'tablero':return exact(dashboards.map(row=>row[2]));
 case 'diseno':return v.length===11&&!!v[0]?.trim()&&v[0].length<=32&&bodies.includes(v[1])&&vehicles.some(row=>row[1]===v[2])&&
  colors.includes(v[3])&&colors.includes(v[4])&&['Urbanas','Clásicas'].includes(v[5])&&['Rectas','Dobles'].includes(v[6])&&
  ['Claro','Oscuro'].includes(v[7])&&['◆','✦','▣'].includes(v[8])&&priorities.includes(v[9])&&/^[0-2]$/.test(v[10]);
 case 'usuarios':return v.length===3&&v.every(x=>bodies.includes(x));
 case 'pruebas':return exact(tests);
 case 'casos':return exact(cases.map(row=>row[2]));
 case 'mantenimiento':return v.length===8&&v.every(x=>intervals.includes(x))&&new Set(v).size>=2;
 case 'atencion':return v.length===3&&v.every(x=>/^[0-2]$/.test(x));
 case 'taller':return v.length>=5&&!!v[0]?.trim()&&v[0].length<=32&&colors.includes(v[1])&&new Set(v.slice(2)).size===v.length-2&&
  v.filter(x=>furniture.includes(x)).length>=2&&cost(v.slice(2))<=100&&v.slice(2).every(x=>furniture.includes(x)||workshop.some(row=>row[0]===x));
 default:return false;
 }
}
export function auroraReady(data:Record<string,string[]>){
 const design=data.diseno??[];
 return ['diagnostico','tablero','pruebas','atencion'].every(stage=>validAurora(stage,data[stage]??[]))&&
  trial(design,Number(design[10])).verified&&data.atencion.every(x=>x!=='2');
}
