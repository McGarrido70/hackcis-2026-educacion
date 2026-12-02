export const devices=['Router','Switch','Punto de acceso','Servidor','Computadora','Dispositivo móvil','Almacenamiento','Protección de red'];
export const functions=['Comunicar redes','Conectar equipos locales','Ofrecer conectividad inalámbrica','Proporcionar servicios','Usar aplicaciones desde un escritorio','Usar aplicaciones en movilidad','Conservar información','Supervisar y proteger comunicaciones'];
export const scenarios=[
 ['Oficina pequeña','PC 1','PC 2','PC 3','PC 4','Switch','Servidor'],
 ['Negocio conectado','PC','Móvil','Punto de acceso','Switch','Servidor','Almacenamiento'],
 ['Instituciones conectadas','Oficina A','Oficina B','Router A','Router B','Servidor','Almacenamiento']
];
export const topologies={
 Estrella:['0:1','0:2','0:3','0:4'],
 Bus:['0:1','0:2','0:3','0:4'],
 Anillo:['0:1','1:2','2:3','3:4','0:4'],
 Malla:['0:1','0:2','0:3','0:4','1:2','1:3','1:4','2:3','2:4','3:4']
};
export const edge=(a:number,b:number)=>[a,b].sort((x,y)=>x-y).join(':');
export function reachable(links:string[],start:number,disabled=-1){
 const seen=new Set<number>(),queue=start===disabled?[]:[start];
 for(const node of queue){
  if(seen.has(node))continue;
  seen.add(node);
  for(const link of links){
   const [a,b]=link.split(':').map(Number);
   if(a===node&&b!==disabled&&!seen.has(b))queue.push(b);
   if(b===node&&a!==disabled&&!seen.has(a))queue.push(a);
  }
 }
 return seen;
}
export const diagnostics=[
 ['PC sin conexión','Consultar conexiones','El esquema muestra que la PC quedó sin enlace al switch.'],
 ['Servidor operativo, aplicación no disponible','Revisar dependencias','El servicio requiere una ruta autorizada al almacenamiento.'],
 ['Dos oficinas usan servicios distintos','Comparar configuraciones','Las oficinas dependen de recursos diferentes en este ejercicio.'],
 ['Interrupción en un enlace','Comprobar estado','El enlace figura como inactivo desde el mantenimiento.'],
 ['Servicio local inaccesible desde otra institución','Consultar documentación','La ruta de acceso externo autorizado quedó pendiente de validar.']
];
export const diagnosticTools=['Comprobar estado','Consultar conexiones','Revisar dependencias','Comparar configuraciones','Consultar documentación','Solicitar revisión'];
export const docs=[
 ['Infraestructura original','Aplicación y almacenamiento compartían infraestructura local.'],
 ['Proyecto de migración','Se trasladaron aplicaciones al entorno de nube ficticio.'],
 ['Registro de modificaciones','Se cambiaron enlaces sin cerrar todas las comprobaciones.'],
 ['Inventario de dependencias','Mercado Digital necesita aplicación, almacenamiento y conectividad autorizada.'],
 ['Diagrama parcial','El servidor figura en la nube, pero el enlace al archivo local está pendiente.']
];
export const cloudModels=['IaaS','PaaS','SaaS'];
export const cloudNeeds=['Configurar recursos virtuales propios','Construir aplicaciones en una plataforma administrada','Usar una aplicación administrada'];
export const resources=[
 ['Máquina básica',15,40,'Procesamiento educativo'],['Máquina ampliada',30,100,'Mayor procesamiento'],
 ['Base de datos',20,110,'Registros estructurados'],['Almacenamiento',10,140,'Archivos de ejemplo'],
 ['Monitoreo',10,0,'Indicadores del simulador'],['Copias verificadas',15,0,'Recuperación'],
 ['Distribuidor',15,130,'Reparto de solicitudes'],['Conectividad',10,140,'Ruta entre servicios']
] as const;
export const cost=(picks:number[])=>picks.reduce((sum,id)=>sum+resources[id][1],0);
export function capacity(picks:number[],event='Normal'){
 const machines=picks.filter(id=>id===0||id===1).map(id=>resources[id][2]).sort((a,b)=>b-a);
 if(event==='Máquina fuera')machines.shift();
 const compute=picks.includes(6)?machines.reduce((sum,n)=>sum+n,0):machines[0]??0;
 const data=event==='Mantenimiento'?picks.includes(2)&&picks.includes(3)?60:0:picks.includes(2)?110:picks.includes(3)?140:0;
 return picks.includes(7)?Math.min(compute,data,picks.includes(6)?130:140):0;
}
export function loadCycle(picks:number[], demand:number,event='Normal'){
 const available=capacity(picks,event),processed=Math.min(available,demand);
 return {available,processed,pending:demand-processed,utilization:available?Math.round(processed/available*100):0};
}
export const ready=(picks:number[])=>capacity(picks)>0&&picks.includes(4)&&picks.includes(5);
export const events=['Normal','Máquina fuera','Demanda alta','Mantenimiento'];
export const institutions=['Tienda de Rosa','PixelWorks','Centro Médico Horizonte','Municipalidad','Colegio Horizonte','Instituto Nexus','Centinela','Atlas'];
export const services=['Pedidos','Prototipos','Agenda ficticia','Documentos','Actividades','Análisis','Registro de alertas','Monitoreo'];
export function verified(picks:number[],index:number){
 return ready(picks)&&capacity(picks)>=[20,40,60,40,20,60,40,20][index]&&(index!==2||picks.includes(2));
}
export const copies=[['Actual','06:30','Archivo de pedidos · diferencias abiertas'],['Pendiente','05:50','Copia previa sin verificar'],['Verificada','05:00','Referencia comprobada, lista para propuesta supervisada']];
export const security=[
 ['Solicitan permisos administrativos ajenos a sus tareas.','Limitar los permisos a sus funciones','Consultar al responsable','Conceder todos los permisos'],
 ['Una aplicación necesita almacenamiento.','Documentar la comunicación autorizada','Probar la dependencia en el ejercicio','Permitir cualquier conexión'],
 ['Piden datos personales para la demostración.','Usar datos ficticios','Revisar finalidad y autorización','Copiar los datos disponibles']
];
export const extras=['topologias','monitoreo','copias','seguridad'];
export const revisions=['red','centro','carga','disponibilidad','monitoreo','copias','seguridad','ciudad'];
export function validCloud(stage:string,v:string[],data:Record<string,string[]>){
 const exact=(values:string[])=>v.length===values.length&&v.every((x,i)=>x===values[i]);
 const picks=data.centro?.map(Number)??[];
 switch(stage){
  case 'dispositivos':return exact(functions);
  case 'red':return /^[0-2]$/.test(v[0])&&new Set(v.slice(1)).size===v.length-1&&v.slice(1).every(x=>/^[0-5]:[0-5]$/.test(x)&&x[0]<x[2])&&reachable(v.slice(1),0).size===6;
  case 'topologias':return v.length===2&&Object.hasOwn(topologies,v[0])&&v[1]==='Mantenimiento y dependencias';
  case 'diagnostico':return exact(diagnostics.map(row=>row[1]));
  case 'archivo':return exact(docs.map(row=>row[0]));
  case 'nube':return exact(cloudModels);
  case 'centro':return v.length>0&&new Set(v).size===v.length&&v.every(x=>/^[0-7]$/.test(x))&&cost(v.map(Number))<=100&&capacity(v.map(Number))>0;
  case 'carga':return exact(['20','60','120']);
  case 'disponibilidad':return exact(events.slice(1));
  case 'monitoreo':return exact(['Investigar capacidad','Revisar recursos alternativos','Confirmar dependencias']);
  case 'copias':return v.length===1&&copies.some(row=>row[0]===v[0]);
  case 'seguridad':return v.length===3&&v.every(x=>['0','1','2'].includes(x));
  case 'ciudad':return v.length===8&&v.every((x,i)=>x===(verified(picks,i)?'Verificado':'En pruebas'));
  default:return false;
 }
}
export function cloudReady(data:Record<string,string[]>){
 const picks=data.centro?.map(Number)??[];
 return ready(picks)&&capacity(picks)>=60&&validCloud('carga',data.carga??[],data)&&validCloud('disponibilidad',data.disponibilidad??[],data)&&
  validCloud('ciudad',data.ciudad??[],data)&&data.ciudad.filter(x=>x==='Verificado').length>=6&&
  (!data.copias||data.copias[0]==='Verificada')&&!data.seguridad?.includes('2');
}
