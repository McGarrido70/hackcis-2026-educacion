export const requirements=['Registrar citas','Consultar información autorizada','Actualizar registros','Mostrar notificaciones','Generar reportes','Buscar información','Proteger la privacidad','Mantener una interfaz accesible','Responder dentro de tiempos aceptables','Conservar la consistencia de la información','Facilitar el mantenimiento','Permitir el crecimiento de la aplicación'];
export const precise=['Responder en menos de 2 segundos en 9 de 10 consultas del conjunto ficticio','Funcionar lo más rápido posible','Cargar bien en cualquier circunstancia'];
export const versions=[
 ['1.0','Marzo de 2022','Citas y calendario separados','citas, calendario','Creación y consulta de citas'],
 ['2.0','Noviembre de 2022','Nuevas instituciones y perfiles','perfiles, instituciones','Registro de perfiles ficticios'],
 ['3.0','Octubre de 2023','Las pantallas empezaron a compartir reglas','agenda, panel','Consulta individual de horarios'],
 ['4.0','Mayo de 2024','Integración acelerada. Se aplazó separar módulos.','panel, reportes, citas','Pruebas parciales de integración'],
 ['4.8.2','Octubre de 2024','Documentación incompleta. Se aplazó revisar la propuesta de reestructuración.','agenda, reportes, avisos','82 correctas de 100']
];
export const modules=['Interfaz de usuario','Lógica de negocio','Gestión de datos','Identidad y permisos','Notificaciones','Integraciones'];
export const responsibilities=['Presenta información e interacciones','Aplica las reglas del programa','Almacena y recupera registros','Resuelve qué acceso está autorizado','Gestiona los avisos','Coordina el intercambio con otros servicios'];
export const allowed=['0:1','1:2','1:3','1:4','1:5','4:5'];
export const initialLinks=['0:1','0:2','3:0','2:4','1:2'];
export const layouts=['Entrada','Núcleo','Apoyo'];
export const architectureReady=(links:string[])=>links.every(link=>allowed.includes(link))&&['0:1','1:2','1:3'].every(link=>links.includes(link));
export const coding=[
 ['Registro ficticio','alias, grupo',['Comprobar todos los campos','Comprobar solo el alias','Confirmar siempre'],0],
 ['Organización de citas','horario, agenda',['Continuar cuando el horario está libre','Continuar cuando está ocupado','Confirmar cualquier horario'],0],
 ['Cálculo de materiales','cantidad, precio',['Sumar cantidad y precio','Multiplicar cantidad por precio'],1]
] as const;
export const debugging=[
 ['Operación incorrecta','total = cantidad + precio','23','60',['Sumar','Multiplicar'],1],
 ['Condición incorrecta','si espacios == 0: continuar','Con 2 espacios: bloqueado','Con 2 espacios: continuar',['Comprobar espacios iguales a cero','Comprobar espacios mayores que cero'],1],
 ['Actualización duplicada','guardar → guardar → confirmar','2 registros','1 registro',['Guardar dos veces','Guardar una vez'],1],
 ['Información incompleta','mostrar dato','Campo vacío','Mensaje si falta; dato cuando existe',['Mostrar siempre','Validar primero y mostrar un mensaje'],1]
] as const;
export function execute(stage:string,index:number,block:string,sample=0){
 const option=Number(block);
 if(stage==='codigo'){
  if(index===0)return (option===0?sample===0:option===1?sample!==2:true)?'Registro confirmado':'Falta completar un campo';
  if(index===1)return (option===0?sample===0:option===1?sample===1:true)?'Horario disponible. Puedes continuar.':'Horario ocupado. Consulta otra opción.';
  return option===1?'60':'23';
 }
 return option===1?debugging[index][3]:debugging[index][2];
}
export const tests=[
 ['Registro completo','Unitaria'],['Registro incompleto','Unitaria'],['Horario disponible','Interfaz'],['Horario ocupado','Interfaz'],
 ['Cálculo de materiales','Regresión'],['Prevención de duplicados','Regresión'],['Visualización de datos','Integración'],['Comunicación entre módulos','Integración']
];
export function testResults(data:Record<string,string[]>){
 const code=data.codigo??[],debug=data.depurar??[];
 return [execute('codigo',0,code[0])==='Registro confirmado'&&!!code[0],
  code[0]==='0',code[1]==='0'||code[1]==='2',code[1]==='0',code[2]==='1'&&debug[0]==='1',
  debug[2]==='1',debug[3]==='1',debug[1]==='1'&&architectureReady(data.arquitectura?.slice(6)??[])];
}
export const changes=['Corregir operación matemática','Validar información incompleta','Actualizar arquitectura'];
export const projects=[
 ['Horizonte Salud','Consultar horarios','Registrar solicitudes','Mostrar confirmaciones','Consultar información autorizada'],
 ['Horizonte Educación','Consultar actividades','Organizar horarios','Registrar avances','Mostrar recursos educativos'],
 ['Horizonte Comunidad','Consultar eventos','Registrar participación','Mostrar información','Organizar solicitudes']
];
export const colors=['Cian','Violeta','Menta'],icons=['◆','✦','▣'],homes=['Inicio con resumen','Inicio con accesos'],navigation=['Menú superior','Menú inferior'];
export const tasks=['Actualizar requisitos','Corregir errores','Mejorar arquitectura','Revisar interfaces','Actualizar documentación','Ejecutar pruebas','Revisar privacidad','Preparar lanzamiento'];
export const columns=['Pendiente','En desarrollo','En revisión','En pruebas','Completado'];
export const capacity=[
 ['Corrección de errores',25,[0,5]],['Reestructuración del software',35,[1,5]],['Pruebas automatizadas',20,[0,2]],
 ['Documentación',15,[1,5]],['Mejoras de interfaz',20,[3]],['Revisión de privacidad',20,[0,4]],
 ['Seguimiento de requisitos',15,[1,3]],['Planificación de lanzamiento',10,[4]]
] as const;
export const indicators=['Calidad','Mantenibilidad','Cobertura de pruebas','Experiencia de usuario','Preparación del lanzamiento','Trabajo previsto sobre deuda técnica'];
export const spent=(picks:string[])=>capacity.reduce((sum,[name,cost])=>sum+(picks.includes(name)?cost:0),0);
export const editable=['codigo','depurar','arquitectura'];
export function validSoftware(stage:string,v:string[],data:Record<string,string[]>){
 switch(stage){
  case 'requisitos':return v.length===13&&v.slice(0,12).every((x,i)=>x===(i<6?'Funcional':'No funcional'))&&v[12]===precise[0];
  case 'codigo':case 'depurar':{
   const options=stage==='codigo'?coding.map(x=>x[2]):debugging.map(x=>x[4]);
   return v.length===options.length&&v.every((x,i)=>options[i].some((_,n)=>String(n)===x));
  }
  case 'repositorio':return v.length===versions.length&&versions.every(([id])=>v.includes(id));
  case 'arquitectura':return v.length>=7&&v.slice(0,6).every(x=>layouts.includes(x))&&new Set(v.slice(6)).size===v.length-6&&v.slice(6).every(x=>/^([0-5]):([0-5])$/.test(x)&&x[0]!==x[2]);
  case 'pruebas':return v.length===tests.length&&v.every((x,i)=>x===String(testResults(data)[i]));
  case 'versiones':return v.length===4&&v[0]==='desarrollo'&&v.slice(1).every(x=>!!x.trim()&&x.length<=100);
  case 'prototipo':{
   const p=projects.find(x=>x[0]===v[0]);
   return !!p&&v.length===8&&!!v[1]?.trim()&&v[1].length<=36&&colors.includes(v[2])&&icons.includes(v[3])&&homes.includes(v[4])&&navigation.includes(v[5])&&v[6]!==v[7]&&v.slice(6).every(x=>p.slice(1).includes(x));
  }
  case 'kanban':return v.length>=8&&v.slice(0,8).every(x=>columns.includes(x))&&new Set(v.slice(8)).size===v.length-8&&v.slice(8).every(x=>capacity.some(([label])=>label===x))&&spent(v.slice(8))<=100;
  default:return false;
 }
}
export function softwareReady(data:Record<string,string[]>){
 const plan=data.kanban??[];
 return testResults(data).every(Boolean)&&validSoftware('pruebas',data.pruebas??[],data)&&
 validSoftware('requisitos',data.requisitos??[],data)&&validSoftware('versiones',data.versiones??[],data)&&
 validSoftware('prototipo',data.prototipo??[],data)&&plan[5]==='Completado'&&plan[6]==='Completado'&&plan.includes('Revisión de privacidad');
}
