export const groups=[
 ['Incisivos','Parte frontal de ambas arcadas; ayudan a cortar.'],['Caninos','A cada lado de los incisivos; ayudan a desgarrar.'],
 ['Premolares','Entre caninos y molares; ayudan a triturar.'],['Molares','Parte posterior; sus superficies ayudan a moler.'],
 ['Encías','Rodean los dientes y protegen los tejidos subyacentes.']
];
export const structures=[
 ['Corona','Parte anatómica recubierta por esmalte.'],['Raíz','Parte que se aloja en el hueso de soporte.'],
 ['Esmalte','Capa mineralizada que recubre la corona.'],['Dentina','Tejido que constituye gran parte del diente y rodea la pulpa.'],
 ['Pulpa dental','Tejido interno con vasos sanguíneos y nervios.'],['Cemento','Tejido que recubre la superficie de la raíz.'],
 ['Tejidos de soporte','Incluyen encía, ligamento periodontal, cemento y hueso alveolar.']
];
export const matches=[
 ['Ayudan a cortar en la parte frontal','Incisivos'],['Parte que se aloja en el hueso','Raíz'],
 ['Recubre la corona','Esmalte'],['Contiene vasos y nervios','Pulpa dental'],['Recubre la superficie de la raíz','Cemento']
];
export const instruments=[
 ['Espejo dental','Apoya la observación indirecta.',0],['Sonda periodontal','Instrumento de evaluación usado por personal capacitado.',0],
 ['Pinza odontológica','Facilita la organización de materiales del consultorio.',2],['Lámpara de exploración','Ilumina el área de trabajo.',2],
 ['Bandeja','Organiza los materiales del consultorio.',2],['Modelos y carteles','Sirven para explicar conceptos.',3],
 ['Elementos de protección personal','Apoyan las medidas de protección del equipo.',1]
] as const;
export const toolCategories=['Instrumental de observación','Materiales de protección','Equipamiento del consultorio','Materiales educativos'];
export const files=[
 ['Registro de citas','120 pacientes registrados. 90 primeras consultas. De 90 seguimientos programados, 45 asistieron y 45 quedaron pendientes.'],
 ['Encuesta de satisfacción','Algunas personas querían saber cómo sería su revisión antes de confirmar.'],
 ['Registro de preguntas','Hay 18 solicitudes de orientación pendientes. Varias preguntas quedaron en notas separadas.'],
 ['Informe comunitario','Los horarios, el transporte y los costos dificultaron algunas visitas.'],
 ['Proyecto Sonrisas de Horizonte','Prevención, orientación previa, materiales accesibles, coordinación vecinal, seguimiento y espacios de preguntas. Buena parte del programa quedó sin implementar.']
] as const;
export const recordCategories=['Información disponible','Observación pendiente de evaluación','Necesidad de orientación','Seguimiento profesional','Requiere verificación'];
export const cases=[
 ['Mateo',['Solicita saber cómo será su consulta.',2],['El esquema marca una observación en el incisivo superior derecho para revisión profesional.',1],['Tiene seguimiento programado.',3]],
 ['Carmen',['La ficha contiene un registro odontológico previo.',0],['Solicita una cita compatible con el transporte disponible.',3],['Todavía no se confirma un nuevo horario.',4]],
 ['Rosa',['Solicita orientación preventiva para el barrio.',2],['Se señaló una característica en el molar inferior izquierdo para evaluación profesional.',1],['Falta confirmar la fuente de una recomendación que encontró.',4]]
] as const;
export const observationCategories=['Estructura anatómica','Observación visual','Registro anterior','Requiere evaluación profesional'];
export const observations=[
 ['Corona en el modelo habitual',0],['Zona de color sobre la superficie del esquema',1],['Marca de color sin causa identificada',3],
 ['Restauración indicada en una ficha previa',2],['Distintos contornos entre incisivo y molar',0]
] as const;
export const encounters=[
 ['Mateo: Me preocupa no saber qué sucederá.','Escuchar y coordinar una explicación previa','Preguntar qué quiere saber y respetar su decisión','Prometer que no habrá molestias','Mateo puede preparar sus preguntas.','Mateo decide qué información necesita.','Alejandro aclara que no corresponde garantizar cómo se sentirá.'],
 ['Carmen: No comprendo algunas palabras.','Usar materiales claros con apoyo de Sofía','Preguntar qué necesita aclarar','Repetir exactamente lo mismo','Carmen encuentra otra manera de consultar la información.','Carmen identifica la palabra que necesitaba aclarar.','La misma explicación deja su duda abierta.'],
 ['Un familiar pide consultar un registro privado.','Verificar la autorización del paciente','Consultar al supervisor qué se puede compartir','Entregar el registro sin confirmar permiso','La persona decide qué información autoriza compartir.','Alejandro verifica el alcance de la autorización.','Alejandro detiene la entrega y protege el registro.']
];
export const formats=['Cartel educativo','Presentación comunitaria','Taller interactivo'];
export const titles=['Sonrisas de Horizonte','Una consulta con preguntas','Cuidado bucal en comunidad'];
export const visuals=['Arcadas y anatomía','Calendario y transporte','Conversación con el equipo'];
export const materials=[
 ['Higiene cotidiana','Consulta materiales de higiene revisados por el equipo.'],['Revisiones odontológicas','Si tienes preguntas sobre una revisión, compártelas antes de la cita.'],
 ['Anatomía dental','Explora las estructuras y sus funciones en el modelo.'],['Hábitos de cuidado','Conversa con el equipo sobre dudas de cuidado cotidiano.'],
 ['Alimentación variada','Valeria invita a explorar alimentos y costumbres del barrio.'],['Fuentes confiables','Comprueba la autoría y consulta con el equipo si la información se contradice.'],
 ['Comunicación con profesionales','Puedes pedir una explicación clara antes de decidir.']
];
export const budget=[
 ['Talleres de educación bucal',20,[2,4]],['Materiales educativos accesibles',15,[0,1]],['Orientación previa a consultas',20,[1,3]],
 ['Coordinación de horarios y citas',20,[0,3]],['Actividades comunitarias',25,[0,2,4]],['Seguimiento de pacientes',20,[3,5]],
 ['Capacitación en comunicación sanitaria',25,[1,5]],['Evaluación del programa',15,[4,5]]
] as const;
export const metrics=['Accesibilidad','Claridad de la información','Participación comunitaria','Continuidad de atención','Prevención','Coordinación profesional'];
export const toolStages=['anatomia','instrumental','observaciones','odontograma','prevencion','presupuesto'];
export const dentalCost=(items:string[])=>budget.reduce((sum,[name,cost])=>sum+(items.includes(name)?cost:0),0);
const exact=(a:string[],b:string[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function validDental(stage:string,values:string[]){
 switch(stage){
  case 'anatomia':return exact(values,matches.map(([,answer])=>answer));
  case 'instrumental':return exact(values,instruments.map(([,,tag])=>String(tag)));
  case 'archivo':return values.length===files.length&&files.every(([name])=>values.includes(name));
  case 'odontograma':return exact(values,cases.flatMap(([, ...cards])=>cards.map(([,tag])=>String(tag))));
  case 'observaciones':return exact(values,observations.map(([,tag])=>String(tag)));
  case 'comunicacion':return values.length===3&&values.every(v=>['0','1','2'].includes(v));
  case 'prevencion':return values.length===4&&formats.includes(values[0])&&titles.includes(values[1])&&visuals.includes(values[2])&&materials.some(([topic])=>topic===values[3]);
  case 'presupuesto':return new Set(values).size===values.length&&dentalCost(values)<=100&&values.every(v=>budget.some(([name])=>name===v));
  default:return false;
 }
}
export function dentalCoherent(choices:Record<string,string[]>,respect:boolean){
 const funds=choices.presupuesto;
 return respect&&['anatomia','odontograma','prevencion'].every(stage=>validDental(stage,choices[stage]??[]))&&
  validDental('comunicacion',choices.comunicacion??[])&&choices.comunicacion.every(v=>v!=='2')&&
  (!funds||funds.some(v=>budget.slice(0,3).some(([name])=>name===v))&&funds.some(v=>v===budget[3][0]||v===budget[5][0]));
}
