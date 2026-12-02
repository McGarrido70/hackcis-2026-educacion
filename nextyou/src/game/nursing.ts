export const patients=[
 ['Carmen','101','Pide que vuelvan a explicarle información que no recuerda completamente.','¿Podemos revisar la explicación con un material más claro?'],
 ['Mateo','102','Escuchó explicaciones distintas y quiere saber cuál debe consultar.','¿Quién puede aclarar las diferencias?'],
 ['Isabel','103','Durante la noche le costó descansar. No sabía cuándo podía comunicarlo.','¿Con quién puedo conversar sobre la habitación?'],
 ['Daniel','104','Su familia quiere hacer preguntas sobre cómo acompañarlo al regresar a casa.','¿Podemos acordar una conversación con mi autorización?']
];
export const categories=['Bienestar físico','Bienestar emocional','Comunicación','Entorno','Continuidad de cuidados'];
export const needs=[[1,2,4],[1,2,4],[0,1,3,4],[1,2,4]];
export const records=[
 ['Informe general','Resumen de actividades. Los pendientes de las habitaciones 103 y 104 no figuran en el informe.'],
 ['Registro de Carmen','Solicitud de orientación anotada. Falta una revisión por la supervisora.'],
 ['Registro de Mateo','Preguntas anotadas. Hay que confirmar qué información fue validada por el equipo.'],
 ['Registro de Isabel','No aparece su dificultad para descansar; Isabel la comunicó en la entrevista.'],
 ['Registro de Daniel','La solicitud de una reunión familiar está en su ficha, pero no pasó al informe general. Falta verificar su autorización.']
];
export const findings=[
 ['Carmen','Orientación anotada, pendiente de revisión','La orientación ya se completó'],
 ['Mateo','Preguntas registradas, aclaración pendiente','La interpretación quedó confirmada'],
 ['Isabel','Observación comunicada en la entrevista, ausente en su ficha','Dificultad ya registrada y atendida'],
 ['Daniel','Solicitud en su ficha, ausente del informe general','Autorización familiar confirmada']
];
export const care=[
 'Escuchar preocupaciones','Registrar observaciones','Coordinar aclaraciones con el equipo sanitario',
 'Revisar comodidad con la supervisora','Facilitar información previamente validada','Coordinar acompañamiento familiar autorizado',
 'Revisar actividades pendientes','Actualizar registros de seguimiento'
];
export const careLinks=[[0,2,4,6],[0,1,2,7],[0,1,3,7],[0,2,5,6]];
export const slots=[
 ['Revisar registros',10,'Estación de Enfermería'],['Escuchar dudas de un paciente',10,'Habitaciones 101–104'],
 ['Coordinar información con la supervisora',10,'Estación de Enfermería'],['Actualizar documentación',10,'Registro de cuidados'],
 ['Coordinar una reunión familiar',15,'Acompañamiento familiar'],['Revisar necesidades de comodidad',10,'Habitaciones 101–104'],
 ['Participar en una reunión del equipo',15,'Sala de coordinación']
] as const;
export const handoffCategories=['Situación','Antecedentes','Observaciones','Coordinación pendiente'];
export const handoff=[
 ['Mateo recibió explicaciones de varios profesionales.',1,false],
 ['Daniel solicita que su familia pueda hacer preguntas.',0,false],
 ['Isabel comunicó dificultades de descanso que no aparecen en su ficha.',2,false],
 ['Carmen pide que le expliquen otra vez la información que no recuerda.',0,false],
 ['Confirmar con el equipo qué material fue validado para Mateo.',3,true],
 ['Revisar con Daniel si autoriza una conversación y quién puede participar.',3,true],
 ['La ficha de Carmen ya incluía una solicitud de orientación.',1,false],
 ['Isabel indicó que no sabía cuándo podía conversar con el equipo.',2,false]
] as const;
export const education=[
 ['Carmen: Hay palabras que no entiendo.','Usar lenguaje sencillo y pedirle que explique lo que entendió','Pedir apoyo y usar materiales accesibles','Repetir las mismas palabras','Carmen puede aclarar dudas con sus propias palabras.','La supervisora selecciona un material adecuado.','Repetir la frase deja la misma barrera.'],
 ['Mateo: Entendí algo distinto de lo que me dijeron antes.','Registrar la duda y solicitar aclaración','Revisar la información validada con Elena','Confirmar una interpretación sin comprobarla','El equipo recibe una pregunta concreta.','Elena verifica cuál es la información vigente.','La duda podría convertirse en información incorrecta. Elena interviene.'],
 ['Gabriel: ¿Cómo podemos acompañar a Daniel?','Coordinar una conversación autorizada','Identificar preguntas y ofrecer material general aprobado','Compartir el registro sin verificar permiso','Daniel decide quién participa en la conversación.','Gabriel recibe información general mientras se verifica la autorización.','Elena protege la confidencialidad y detiene la entrega del registro.']
];
export const environment=[
 ['Iluminación ambiental',[0]],['Objetos personales organizados',[0,3]],['Circulación despejada',[1,3]],
 ['Señalización accesible',[1,4]],['Silla para acompañantes',[0]],['Materiales informativos',[4]],['Recurso para conversar en privado',[2,4]]
] as const;
export const roomMetrics=['Comodidad','Accesibilidad','Privacidad','Organización','Comunicación'];
export const budget=[
 ['Mejora de registros asistenciales',25,[0,5]],['Capacitación en comunicación sanitaria',20,[1,4]],
 ['Materiales educativos accesibles',15,[1,2,4]],['Coordinación de cambios de turno',20,[0,3]],
 ['Espacios de acompañamiento familiar',20,[2,4]],['Mejora de accesibilidad',25,[2]],
 ['Seguimiento de necesidades pendientes',15,[0,5]],['Apoyo a la coordinación interdisciplinaria',20,[3,5]]
] as const;
export const budgetMetrics=['Continuidad de cuidados','Calidad de comunicación','Accesibilidad','Coordinación','Participación del paciente','Seguimiento de necesidades'];
export const minutes=(values:string[])=>slots.reduce((sum,[name,cost])=>sum+(values.includes(name)?cost:0),0);
export const spent=(values:string[])=>budget.reduce((sum,[name,cost])=>sum+(values.includes(name)?cost:0),0);
export const reviews=['plan','turno','comunicacion'];
const links=(values:string[],options:number[][])=>values.length===options.length&&values.every((value,i)=>{
 const picks=value.split(',');
 return picks.length>=2&&new Set(picks).size===picks.length&&picks.every(pick=>options[i].some(option=>String(option)===pick));
});
export function validNursing(stage:string,values:string[]){
 const unique=new Set(values).size===values.length;
 switch(stage){
  case 'valoracion':return links(values,needs);
  case 'registros':return values.length===findings.length&&findings.every(([,answer],i)=>values[i]===answer);
  case 'plan':return links(values,careLinks);
  case 'turno':return unique&&values.length>=2&&values[0]==='Avisado a Elena'&&values.slice(1).every(v=>slots.some(([name])=>name===v))&&minutes(values)<=60;
  case 'comunicacion':return values.length===handoff.length&&handoff.every(([,category,verify],i)=>values[i]===category+':'+verify);
  case 'educacion':return values.length===3&&values.every(v=>['0','1','2'].includes(v));
  case 'entorno':return unique&&values.length>0&&values.every(v=>environment.some(([name])=>name===v));
  case 'presupuesto':return unique&&values.every(v=>budget.some(([name])=>name===v))&&spent(values)<=100;
  default:return false;
 }
}
export function coordinated(data:Record<string,string[]>,respectful:boolean){
 const schedule=data.turno??[];
 const funds=data.presupuesto??[];
 return respectful&&data.educacion?.every(v=>v!=='2')&&validNursing('valoracion',data.valoracion??[])&&
  validNursing('registros',data.registros??[])&&validNursing('comunicacion',data.comunicacion??[])&&
  data.plan?.[3]?.split(',').includes('5')&&schedule.includes('Coordinar información con la supervisora')&&
  schedule.includes('Actualizar documentación')&&funds.includes('Seguimiento de necesidades pendientes')&&
  funds.some(v=>v==='Coordinación de cambios de turno'||v==='Apoyo a la coordinación interdisciplinaria');
}
