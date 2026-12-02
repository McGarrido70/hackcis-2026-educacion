export const parts=[
 ['Procesador','Ejecuta instrucciones'],['RAM','Guarda datos temporales'],['Placa base','Comunica los componentes'],
 ['SSD','Almacena archivos en memoria persistente'],['HDD','Almacena archivos en discos'],['Tarjeta gráfica','Procesa imágenes'],
 ['Fuente','Suministra energía'],['Refrigeración','Ayuda a controlar la temperatura'],['Tarjeta de red','Permite comunicarse con una red compatible']
];
export const profiles=['Oficina administrativa','Estudio creativo','Estudio de programación'];
export const equipment=[
 ['Procesador básico',15,0],['Procesador intermedio',25,0],['Procesador avanzado',35,0],['RAM básica',10,1],['RAM ampliada',20,1],
 ['HDD',10,2],['SSD',20,2],['Gráfica básica',10,3],['Gráfica ampliada',25,3],['Conjunto base',25,4]
] as const;
export const spend=(list:number[])=>list.reduce((sum,i)=>sum+equipment[i][1],0);
export function compatible(list:number[]){
 return list.every(i=>Number.isInteger(i)&&i>=0&&i<equipment.length)&&list.length===5&&
  new Set(list.map(i=>equipment[i][2])).size===5&&spend(list)<=100;
}
export const suitable=(profile:number,list:number[])=>compatible(list)&&
 (profile===0||profile===1&&list.includes(8)||profile===2&&list.includes(4)&&(list.includes(6)||list.includes(1)||list.includes(2)));
export const categories=['Hardware','Software','Configuración','Conectividad','Información insuficiente'];
export const symptoms=[
 ['Una aplicación dejó de responder',[1,4],'Puede ser la aplicación o el entorno. Revisa qué más funciona.'],
 ['El monitor no muestra información',[0,2,4],'Una pantalla vacía también puede deberse a la configuración de salida.'],
 ['La computadora está lenta',[0,1,4],'Compara memoria, procesamiento y almacenamiento antes de concluir.'],
 ['La impresora no recibe documentos',[1,2,3,4],'Revisa destino, cola y conectividad por separado.'],
 ['Un archivo no abre',[1,2,4],'Comprueba el formato, la aplicación y el estado del archivo.'],
 ['Un dispositivo no aparece',[0,2,3,4],'Distingue reconocimiento, configuración y conexión.']
] as const;
export const files=[
 ['Viernes · Plan de actualización','La actualización común se preparó para varias oficinas.'],
 ['Sábado · Registro de aplicaciones','Se actualizaron aplicaciones, pero algunas conservaron versiones anteriores.'],
 ['Domingo · Registro de impresoras','Cambió la configuración de varias impresoras.'],
 ['Inventario de dispositivos','Los equipos tienen características y configuraciones distintas.'],
 ['Lunes · Informe de compatibilidad','Las pruebas cubrieron pocos equipos. La coincidencia temporal orienta la investigación, pero cada caso requiere evidencias.']
];
export const webEvidence=[
 ['Estado','Aplicación institucional disponible en el laboratorio ficticio.'],
 ['Ubicación anterior','Marcador Oficina › Trámites antiguos · 404.'],
 ['Documentación','Ubicación oficial del ejercicio: Oficina › Trámites vigentes.'],
 ['Actualizaciones','La última versión movió el recurso.'],
 ['Recursos disponibles','Trámites vigentes, calendario y ayuda.'],
 ['Accesos directos','Algunos equipos conservan el marcador anterior.']
];
export const webActions=['Actualizar marcador con la ubicación documentada','Derivar a desarrollo para revisar la navegación','Reemplazar computadora'];
export const resolveWeb=(choice:string)=>choice===webActions[0]?'Verificado':choice===webActions[1]?'Derivado':'Pendiente';
export const printCases=[
 ['Destino equivocado','Seleccionar Impresora Mercado','Cola de Oficina en lugar de Mercado'],
 ['Solicitud pendiente','Revisar solicitud y reanudar la cola','Un comprobante pendiente de revisión'],
 ['Configuración incompatible','Elegir configuración aprobada','La versión de ejemplo no coincide con la aprobada']
];
export const printReady=(answers:string[])=>printCases.every(([,expected],i)=>answers[i]===expected);
export const performance=[
 ['Equipo A',48,91,47,'Revisar aplicaciones activas'],
 ['Equipo B',94,51,45,'Consultar tareas programadas'],
 ['Equipo C',44,46,7,'Revisar temporales ficticios']
] as const;
export function readings(i:number,action:string){
 const [,cpu,ram,space,expected]=performance[i],match=action===expected;
 return {cpu:cpu-(match&&i===1?38:0),ram:ram-(match&&i===0?31:0),space:space+(match&&i===2?24:0)};
}
export const tickets=[
 ['001','Clara','Recurso institucional no encontrado','Aplicaciones','Varias oficinas','Marcador anterior y documentación','Lucía'],
 ['002','Rosa','Impresora sin respuesta','Periféricos','Una tienda','Destino, solicitud y versión aprobada','Mateo'],
 ['003','Gabriel','Computadora lenta','Rendimiento','Una persona','Indicadores del escritorio','Mateo'],
 ['004','Rosa','Guía para utilizar la aplicación','Orientación','Una persona','Entrevista de uso','Andrea'],
 ['005','Sara','Periférico sin reconocer','Periféricos','Una persona','Inventario pendiente','Mateo'],
 ['006','Pablo','Recuperar un archivo de ejemplo','Archivos','Una persona','Copia pendiente de revisar','Lucía'],
 ['007','Clara','Revisar compatibilidad','Aplicaciones','Varias oficinas','Prueba de compatibilidad parcial','Lucía'],
 ['008','Elisa','Oficina sin conexión a un servicio','Conectividad','Una oficina','Infraestructura general disponible','Hugo']
];
export const states=['Recibido','En diagnóstico','En revisión','Resuelto','Derivado a un especialista'];
export function ticketStateAllowed(index:number,state:string,data:Record<string,string[]>){
 if(!states.includes(state))return false;
 if(state!=='Resuelto')return true;
 return index===0&&resolveWeb(data.web?.[0])==='Verificado'||index===1&&printReady(data.impresora??[])||index===2&&!!data.rendimiento;
}
export const desk=['Cerrar tareas de demostración','Mover temporales ficticios a papelera','Aplicar versión 2.1 aprobada'];
export const maintenance=['Actualizaciones aprobadas','Copias de seguridad','Documentación','Estado físico conceptual','Almacenamiento','Compatibilidad','Dispositivos','Orientación a usuarios','Registro de incidencias'];
export const workshop=[
 ['Diagnóstico',25],['Inventario',25],['Gestión de solicitudes',20],['Capacitación',20],['Documentación',15],['Equipos de reemplazo',30],['Mantenimiento conceptual',20],['Prevención',20]
] as const;
export const furniture=['Mesa de trabajo','Estantería','Computadora','Atención a usuarios','Panel de solicitudes','Almacén'];
export const workshopCost=(v:string[])=>workshop.reduce((sum,[name,cost])=>sum+(v.includes(name)?cost:0),0);
export const conversation=[
 ['Gabriel: Nadie me explica qué ocurre.','Escuchar y explicar qué revisarás','Informar el estado y ofrecer una alternativa autorizada','Culpar al usuario','Gabriel aporta un ejemplo.','Gabriel puede planificar su trabajo.','Todavía falta entender la solicitud.'],
 ['Rosa: No entiendo los términos.','Explicar con palabras sencillas','Mostrar una demostración ficticia','Repetir los términos técnicos','Rosa entiende el mensaje.','Rosa practica con el comprobante de ejemplo.','Rosa sigue sin saber qué hacer.'],
 ['Piden información privada de otro trabajador.','Explicar que requiere autorización','Derivar al responsable autorizado','Facilitar el acceso','Se protege el alcance.','El equipo autorizado revisa la solicitud.','Andrea detiene el acceso.']
];
export const reportSections=['Problema observado','Información del usuario','Evidencias','Hipótesis','Comprobación','Solución aplicada','Verificación','Recomendación','Estado'];
export const extras=['ensamblaje','escritorio','rendimiento','mantenimiento','taller'];
export const revisions=['ensamblaje','escritorio','web','impresora','tickets','usuario','informes','mantenimiento','taller'];
export function supportValid(stage:string,v:string[],data:Record<string,string[]>){
 const same=(a:readonly string[])=>v.length===a.length&&v.every((x,i)=>x===a[i]);
 switch(stage){
 case 'hardware':return same(parts.map(row=>row[1]));
 case 'ensamblaje':return /^[0-2]$/.test(v[0])&&compatible(v.slice(1).map(Number));
 case 'diagnostico':return v.length===6&&symptoms.every(([,tags],i)=>v[i]===tags.join(','));
 case 'escritorio':return same(desk);
 case 'archivo':return same(files.map(row=>row[0]));
 case 'web':return v.length===1&&webActions.includes(v[0]);
 case 'impresora':return v.length===3&&printReady(v);
 case 'rendimiento':return same(performance.map(row=>row[4]));
 case 'tickets':return v.length===16&&v.slice(0,8).every((state,i)=>ticketStateAllowed(i,state,data))&&
  v.slice(8).every((priority,i)=>priority===(i===0||i>=6?'Alta':'Normal'));
 case 'usuario':return v.length===3&&v.every(x=>['0','1','2'].includes(x));
 case 'mantenimiento':return v.length===9&&v.every(x=>['Semanal','Mensual'].includes(x))&&new Set(v).size===2;
 case 'taller':return new Set(v).size===v.length&&v.filter(x=>furniture.includes(x)).length>=2&&workshopCost(v)<=100&&v.every(x=>furniture.includes(x)||workshop.some(row=>row[0]===x));
 case 'informes':return same(['404',resolveWeb(data.web?.[0]),'Impresión',printReady(data.impresora??[])?'Verificado':'Pendiente']);
 default:return false;
 }
}
export function supportReady(data:Record<string,string[]>){
 return resolveWeb(data.web?.[0])==='Verificado'&&printReady(data.impresora??[])&&data.tickets?.slice(0,2).every(x=>x==='Resuelto')&&
  data.usuario?.every(x=>x!=='2')&&supportValid('informes',data.informes??[],data);
}
