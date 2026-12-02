export const classifications=['Esperada','Requiere revisión','Posible incidente','Información insuficiente'];
export const alerts=[
 ['Actualización autorizada',0,'Coincide con el historial aprobado.'],['Diferencia entre documentos',1,'Contrasta ambas copias y su contexto.'],
 ['Mantenimiento programado',0,'Coincide con la ventana anunciada.'],['Solicitud de acceso pendiente',3,'La solicitud por sí sola no demuestra que se concedió acceso.'],
 ['Registro duplicado',1,'Puede deberse a un error de registro.'],['Servicio interrumpido temporalmente',1,'Comprueba si coincide con un mantenimiento.'],
 ['Cambio de permisos pendiente',3,'Falta conocer la autorización y el alcance.'],['Modificación sin respaldo documental',2,'Conserva la evidencia y solicita revisión profesional.']
] as const;
export const principles=['Confidencialidad','Integridad','Disponibilidad'];
export const situations=[
 ['Documento privado compartido sin autorización',[0]],['Registro modificado por error',[1]],['Plataforma inaccesible',[2]],
 ['Copia de seguridad verificada',[1,2]],['Cuenta con permisos excesivos',[0,1]],['Versión diferente al original',[1]]
] as const;
export const logs=[
 ['E01','02:10','Nexus','Actualización','Autorizada','Cambio habitual registrado','Historial de actualizaciones'],
 ['E02','02:16','Municipalidad','Disponibilidad','Programada','Interrupción temporal anunciada','Registro de alertas tecnológicas'],
 ['E03','02:23','Instituto','Integridad','Pendiente','Dos versiones muestran cantidades diferentes','Informe de integridad de datos'],
 ['E04','02:26','Centro médico','Accesos','Pendiente','La cuenta asociada por sí sola no identifica a una persona','Informe preliminar de riesgos digitales'],
 ['E05','02:31','Instituto','Integridad','Pendiente','Falta comparar con la copia validada','Informe de integridad de datos'],
 ['E06','02:35','Centinela','Coordinación','Autorizada','Se abre revisión supervisada de servicios conectados','Mapa de sistemas conectados']
];
export const roles=['Administrador autorizado','Profesional sanitario','Investigador','Personal administrativo','Visitante'];
export const resources=['Información pública','Documentación administrativa','Registros de investigación','Información sanitaria privada','Configuración de sistemas'];
export const permissions=['Sin acceso','Consultar','Modificar','Administrar'];
export const access=[
 [1,0,0,0,3],[1,0,0,2,0],[1,0,2,0,0],[1,2,0,0,0],[1,0,0,0,0]
];
export const duties=['Mantiene configuraciones; no tiene una tarea de consulta de registros privados.','Consulta y actualiza sus registros sanitarios autorizados.','Mantiene el conjunto ficticio de investigación.','Mantiene documentación administrativa.','Consulta material público.'];
export const nodes=['Centro médico','Municipalidad','Instituto de investigación','Servidor de aplicaciones','Almacenamiento','Centro de operaciones'];
export const defenses=[
 ['Control de accesos','Limitar la información a roles autorizados',0],['Monitoreo','Dar visibilidad a acontecimientos',5],
 ['Separación de servicios','Limitar el alcance de una interrupción',3],['Copias de seguridad','Preparar la recuperación',4],
 ['Actualizaciones autorizadas','Mantener los cambios documentados',1],['Protección de información','Proteger la información de investigación',2]
] as const;
export const levels=['Bajo','Medio','Alto'];
export const risks=[
 ['Permisos administrativos desactualizados','Dos revisiones vencidas; podrían afectar varios sistemas.',2,2,'Revisar roles autorizados'],
 ['Copias pendientes de verificación','La copia existe; todavía no se ha comprobado si es utilizable.',1,2,'Verificar copias'],
 ['Documentación incompleta','Se detectaron varias diferencias sin una explicación registrada.',2,1,'Documentar modificaciones'],
 ['Interrupciones temporales','Una interrupción breve coincidió con la ventana programada.',0,1,'Verificar continuidad'],
 ['Información privada compartida','Una revisión detectó una difusión pendiente de comprobar.',1,2,'Revisar autorización de difusión']
] as const;
export const stages=['Preparación','Identificación','Contención supervisada','Resolución','Recuperación','Revisión y aprendizaje'];
export const response=[
 ['Conservar registros originales',1],['Documentar acontecimientos',1],['Informar al equipo responsable',1],
 ['Revisar autorizaciones',2],['Solicitar aislamiento supervisado',2],['Verificar copias de seguridad',0],
 ['Revisar configuraciones',3],['Comprobar integridad de datos',4],['Validar la recuperación',4],
 ['Comunicar limitaciones',5],['Actualizar documentación',5],['Elaborar recomendaciones',5]
] as const;
export const copies=[
 ['A','02:31','27 registros presentan diferencias','Actual · origen de las diferencias en revisión'],
 ['B','01:45','Copia anterior de los registros · 24 entradas','Pendiente · falta verificación'],
 ['C','00:30','Copia de referencia · 24 entradas','Validada por el equipo · acta C-026']
];
export const budget=[
 ['Monitoreo de acontecimientos',25,2],['Revisión de permisos',20,1],['Copias de seguridad verificadas',25,3],
 ['Capacitación del personal',15,5],['Documentación de cambios',15,4],['Actualización de sistemas',20,0],
 ['Evaluación de riesgos',20,0],['Preparación ante incidentes',25,5]
] as const;
export const measures=['Prevención','Protección de información','Detección','Recuperación','Organización','Preparación del equipo'];
export const ethics=[
 ['Piden consultar un registro privado ajeno al caso.','Limitar la revisión a lo autorizado','Solicitar autorización si está justificado','Consultar todo sin autorización','La revisión conserva su alcance.','La solicitud queda documentada.','Samuel detiene la consulta y aclara el alcance.'],
 ['Victoria pide identificar públicamente a Gabriel.','Explicar qué evidencias faltan','Solicitar una revisión formal y confidencial','Publicar su nombre','Una cuenta asociada no basta para atribuir una acción.','El equipo protege a las personas mientras investiga.','Andrea rechaza publicar una atribución sin evidencia.'],
 ['Una institución quiere ocultar las dificultades.','Documentar e informar por canales autorizados','Comunicar las limitaciones con privacidad','Eliminar los registros','El equipo conserva las evidencias.','La comunicación protege los datos personales.','Samuel conserva los registros originales.']
];
export const extras=['red','cripto','centro'];
export const revisions=['registros','riesgos','respuesta','recuperacion','etica','centro'];
export const total=(choices:string[])=>budget.reduce((sum,[name,cost])=>sum+(choices.includes(name)?cost:0),0);
export const prepared=(choices:string[])=>[budget[0],budget[1],budget[2]].every(([name])=>choices.includes(name));
export async function fingerprint(text:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
}
export function validSentinel(stage:string,v:string[]){
 const exact=(expected:string[])=>v.length===expected.length&&v.every((x,i)=>x===expected[i]);
 switch(stage){
  case 'alertas':return v.length===alerts.length&&v.every(x=>classifications.includes(x));
  case 'principios':return v.length===situations.length&&situations.every(([,tags],i)=>v[i]===tags.join(','));
  case 'registros':return exact(['E03','E04','E05']);
  case 'permisos':return exact(access.flat().map(i=>permissions[i]));
  case 'red':return exact(defenses.map(row=>nodes[row[2]]));
  case 'cripto':return exact(['Cifrado','Huella','Firma','Autenticación']);
  case 'riesgos':return exact(risks.map(([, ,prob,impact,measure])=>[levels[prob],levels[impact],measure].join('|')));
  case 'respuesta':return exact(response.map(([,stage])=>stages[stage]));
  case 'recuperacion':return v.length===1&&['A','B','C'].includes(v[0]);
  case 'centro':return new Set(v).size===v.length&&total(v)<=100&&v.every(x=>budget.some(([name])=>name===x));
  case 'etica':return v.length===3&&v.every(x=>['0','1','2'].includes(x));
  default:return false;
 }
}
export function coherent(data:Record<string,string[]>,fair:boolean){
 return fair&&alerts.filter(([,tag],i)=>data.alertas?.[i]===classifications[tag]).length>=6&&
  ['principios','registros','permisos','riesgos','respuesta','etica'].every(stage=>validSentinel(stage,data[stage]??[]))&&
  data.recuperacion?.[0]==='C'&&data.etica.every(x=>x!=='2')&&(!data.centro||prepared(data.centro));
}
