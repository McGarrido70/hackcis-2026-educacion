export const shelves=['Protección personal','Higiene','Comodidad','Observación asistencial','Organización','Uso clínico supervisado'];
export const materials=[
 ['Guantes',0],['Mascarillas',0],['Batas',0],['Gasas',5],['Vendas',5],['Termómetros',3],['Tensiómetros',3],['Ropa de cama',2],['Almohadas',2],['Toallas',1],['Materiales de higiene',1],['Recipientes',4],['Registros',4],['Carritos',4],['Identificadores',4]
] as const;
export const carts=[['Preparación','Ropa de cama','Almohadas','Recipientes'],['Orientación','Materiales informativos','Registros','Tarjeta de comunicación'],['Apoyo autorizado','Batas','Identificadores','Recipientes']];
export const furniture=['Cama','Mesa auxiliar','Silla','Cortina','Almohada','Ropa de cama','Información','Pertenencias','Comunicación','Recipiente'];
export const colors=['Menta','Turquesa','Violeta'];
export function validRoom(v:string[]){
 const cells=v.slice(1);
 return colors.includes(v[0])&&cells.length===16&&cells.every(x=>!x||furniture.includes(x))&&
  new Set(cells.filter(Boolean)).size===cells.filter(Boolean).length&&[1,5,9,13].every(i=>!cells[i])&&
  ['Cama','Cortina','Comunicación','Almohada','Ropa de cama'].every(x=>cells.includes(x));
}
export const hygiene=[['Material sin identificación','Marcar pendiente y consultar','Usarlo sin confirmar'],['Habitación por preparar','Organizar tareas autorizadas','Improvisar otras tareas'],['Observación de higiene','Avisar al equipo responsable','Omitir la observación']];
export const docs=[
 ['Mañana','Mateo pide saber cómo solicitar ayuda.'],['Tarde','Queda pendiente coordinar acompañamiento autorizado.'],['Noche','Habitación 07: se conversó con Carmen; faltan detalles.'],['Solicitud de Carmen','Pide explicaciones más pausadas y conversar sobre acompañamiento.'],['Continuidad pendiente','Las observaciones verbales todavía están dispersas.']
];
export const needs=['Comodidad','Higiene','Comunicación','Orientación','Privacidad','Acompañamiento','Accesibilidad','Evaluación profesional pendiente'];
export const situations=[
 ['Pide explicaciones más sencillas',2],['Pide conversar en privado',4],['Familiar consulta sobre acompañamiento autorizado',5],['No sabe cómo pedir asistencia',3],
 ['La habitación necesita organización',0],['Quiere contar una preocupación',2],['Observación reservada para evaluación profesional',7],['Pregunta por las actividades previstas',3]
] as const;
export const tasks=[
 ['Conversar con un paciente',10,'05'],['Organizar materiales',10,'Estación'],['Preparar una habitación',15,'07'],['Registrar observaciones',10,'Estación'],
 ['Orientar a un paciente',10,'05'],['Coordinar con Elena',10,'Estación'],['Revisar solicitudes pendientes',5,'06'],['Comunicar información autorizada',10,'08']
] as const;
export const notice='Comunicado de inmediato a Elena';
export const minutes=(v:string[])=>tasks.reduce((sum,[name,time])=>sum+(v.includes(name)?time:0),0);
export const instruments=[['Termómetro','Temperatura'],['Tensiómetro','Presión arterial'],['Pulsioxímetro','Información sobre oxigenación'],['Reloj','Tiempo'],['Registro asistencial','Observaciones documentadas']];
export const conversations=[
 ['Mateo pregunta qué está previsto.','Escuchar y consultar información autorizada','Ayudarle a contactar al responsable','Negar información','Mateo sabe a quién acudir.','Mateo puede hacer sus preguntas.','Elena retoma la conversación.'],
 ['Isabel solicita privacidad.','Respetar la solicitud y avisar al equipo','Coordinar un espacio apropiado','Compartir sin autorización','Isabel decide cuándo conversar.','El equipo reserva un espacio.','Elena protege la privacidad de la conversación.'],
 ['Carmen pide explicaciones más pausadas.','Usar palabras sencillas y verificar comprensión','Pedir apoyo para aclarar dudas','Repetir sin atender sus dudas','Carmen puede explicar qué entendió.','Elena ayuda a aclarar las preguntas.','La duda sigue abierta.']
];
export const recordStates=['Completada','Pendiente','Observación registrada','Por verificar','Comunicada a Elena'];
export function handoff(turn:string[]){
 return [
 ['Habitación identificada: 07',2],['Solicitud de Carmen: explicaciones pausadas',2],['Preparación de la habitación',turn.includes(tasks[2][0])?0:1],
 ['Preferencia de comunicación',2],['Solicitud de privacidad de Isabel',2],['Autorización para hablar con el acompañante',3],
 ['Observación que requiere evaluación profesional',turn[0]===notice?4:1],['Seguimiento del acompañamiento',1]
 ] as const;
}
export const stock=[['Ropa de cama',20],['Almohadas',12],['Materiales informativos',30],['Elementos de organización',15],['Materiales de protección',40],['Toallas',18]] as const;
export const requests=[['05',2,3],['06',5,2],['07',0,4],['07',1,2],['08',3,2],['08',4,4]] as const;
export function deliver(ids:string[],id:string){
 const index=requests.findIndex((_,i)=>String(i)===id),request=requests[index];
 if(!request||ids.includes(id)||inventory(ids)[request[1]]<request[2])return ids;
 return [...ids,id];
}
export function inventory(ids:string[]){
 return stock.map(([,amount],i)=>amount-requests.reduce((used,[,item,count],n)=>used+(item===i&&ids.includes(String(n))?count:0),0));
}
export const budget=[['Comodidad',20],['Privacidad',20],['Información accesible',15],['Acompañantes',20],['Pertenencias',10],['Comunicación',25],['Accesibilidad',25],['Decoración',10]] as const;
export const cost=(v:string[])=>budget.reduce((sum,[name,price])=>sum+(v.includes(name)?price:0),0);
export const roles=['Médico','Enfermero','Técnico','Trabajo Social','Nutrición','Psicología','Administración'];
export const referrals=[
 ['Observación que requiere evaluación',[0,1]],['Apoyo para organizar una habitación',[1,2]],['Coordinar acompañamiento familiar',[1,3]],
 ['Pregunta de alimentación',[1,4]],['Solicitud de escucha especializada',[1,5]],['Consultar horarios institucionales',[2,6]]
] as const;
export const extras=['carrito','bioseguridad','instrumentos','almacen','personalizar','coordinacion'];
export const revisions=['habitacion','turno','atencion','relevo',...extras];
export function validCare(stage:string,v:string[],data:Record<string,string[]>){
 const exact=(a:readonly string[])=>v.length===a.length&&v.every((x,i)=>x===a[i]);
 const unique=new Set(v).size===v.length;
 switch(stage){
 case 'materiales':return exact(materials.map(([,i])=>shelves[i]));
 case 'carrito':return exact(carts.map(([, ...items])=>[...items].sort().join('|')));
 case 'habitacion':return validRoom(v);
 case 'bioseguridad':return exact(hygiene.map(row=>row[1]));
 case 'archivo':return exact(docs.map(row=>row[0]));
 case 'necesidades':return v.length===8&&situations.every(([,i],n)=>{
  const values=v[n].split('|');return values.includes(needs[i])&&new Set(values).size===values.length&&values.every(x=>needs.includes(x))&&(n===6||!values.includes(needs[7]));
 });
 case 'turno':return unique&&v[0]===notice&&v.length>=2&&minutes(v)<=60&&v.slice(1).every(x=>tasks.some(([name])=>name===x));
 case 'instrumentos':return exact([...instruments.map(row=>row[1]),'Comunicar a Elena']);
 case 'atencion':return v.length===3&&v.every(x=>/^[0-2]$/.test(x));
 case 'relevo':return exact(handoff(data.turno??[]).map(([,i])=>recordStates[i]));
 case 'almacen':return unique&&v.length>=3&&v.every(x=>/^[0-5]$/.test(x))&&inventory(v).every(x=>x>=0);
 case 'personalizar':return colors.includes(v[0])&&new Set(v.slice(1)).size===v.length-1&&cost(v.slice(1))<=100&&v.slice(1).every(x=>budget.some(([name])=>name===x));
 case 'coordinacion':return v.length===referrals.length&&referrals.every(([,ids],i)=>v[i].split('|').every(role=>ids.some(n=>roles[n]===role)));
 default:return false;
 }
}
export function careReady(data:Record<string,string[]>){
 return ['materiales','habitacion','necesidades','turno','atencion','relevo'].every(stage=>validCare(stage,data[stage]??[],data))&&
 data.turno.includes(tasks[3][0])&&data.turno.includes(tasks[5][0])&&data.atencion.every(v=>v!=='2');
}
