export const records=[
 ['Capacitación laboral','La asistencia cayó cuando los talleres coincidieron con turnos de trabajo. Desde algunos sectores se requieren dos buses.'],
 ['Centro de actividades','Hay un salón equipado, pero hace meses se publicó el último calendario de actividades.'],
 ['Orientación educativa','Los materiales sobre becas e institutos están disponibles en la biblioteca. Pocas familias conocen el catálogo.'],
 ['Coordinación institucional','Dos organizaciones ofrecieron talleres similares la misma semana. Ninguna tenía acceso al calendario de la otra.'],
 ['Propuesta vecinal Nueva Esperanza','Hace tres años los vecinos propusieron horarios flexibles, actividades vecinales, orientación educativa cercana, capacitación laboral, coordinación institucional y recuperar espacios comunitarios.']
] as const;

export const places=[
 ['Centro comunitario','Salón y equipo de orientación. Horario limitado. Puede coordinar turnos y asambleas.',24,22],
 ['Colegio','Docentes y materiales. La atención coincide con clases. Puede organizar jornadas con la biblioteca.',76,23],
 ['Centro de salud','Orientación sobre servicios. Hay esperas en horas punta. Puede coordinar derivaciones.',131,21],
 ['Mercado','Comerciantes con experiencia. Los turnos dificultan asistir. Pueden codiseñar talleres.',35,53],
 ['Parque','Espacio para reuniones y actividades. Iluminación limitada. Puede acoger encuentros diurnos.',102,55],
 ['Oficina municipal','Registro y orientación sobre servicios. Los trámites en línea generan barreras. Puede ofrecer atención presencial.',145,56],
 ['Centro de capacitación','Talleres y equipos. Transporte limitado. Puede ofrecer turnos flexibles.',44,86],
 ['Biblioteca','Materiales de estudio y becas. Escasa difusión. Puede compartir una cartelera con el colegio.',117,85]
] as const;

export const needs=[
 ['Orientación educativa',[0,1,7]],['Capacitación laboral',[0,3,6]],['Acceso a servicios',[0,2,5]],
 ['Participación comunitaria',[0,3,4,7]],['Acompañamiento a adultos mayores',[0,2,4,7]],['Coordinación institucional',[0,1,2,5,6,7]]
] as const;

export const categories=['Necesidades identificadas','Barreras de acceso','Recursos comunitarios','Propuestas de la comunidad'];
export const cards=[
 ['Horarios incompatibles',1,'Los turnos impiden aprovechar una actividad disponible.'],
 ['Transporte limitado',1,'El traslado condiciona el acceso incluso si el servicio existe.'],
 ['Centro comunitario disponible',2,'Hay un espacio que los vecinos pueden usar para organizarse.'],
 ['Comerciantes con experiencia',2,'El conocimiento local puede sostener actividades.'],
 ['Estudiantes que buscan orientación',0,'Lucía y sus compañeros necesitan información para decidir.'],
 ['Biblioteca con materiales',2,'El barrio ya dispone de información para difundir.'],
 ['Actividades organizadas por vecinos',3,'La idea surge de la propuesta vecinal.'],
 ['Falta de coordinación institucional',1,'La duplicación dificulta aprovechar los recursos.']
] as const;

export const projects=[
 {name:'Puentes hacia la educación',objective:'Mejorar el acceso a información y oportunidades educativas',evidence:'Lucía necesita orientación sobre becas e institutos.',participants:['Estudiantes','Familias y estudiantes'],activities:['Orientación vocacional','Información sobre becas','Acompañamiento educativo','Coordinación con instituciones','Jornadas informativas'],partners:[0,1,7],outcome:'Participantes que accedieron a información relevante',advance:'Estudiantes consultaron opciones y pidieron más sesiones de orientación.',difficulty:'Algunas familias todavía no conocen los horarios.',voice:'Lucía: Me ayudó comparar opciones. Quisiera que mi familia pueda venir.'},
 {name:'Nuevas oportunidades laborales',objective:'Facilitar el acceso a capacitación y oportunidades laborales',evidence:'Miguel y Rosa describieron barreras de horario y transporte.',participants:['Personas que buscan empleo','Trabajadores y comerciantes'],activities:['Habilidades laborales','Orientación sobre empleo','Capacitación en horarios flexibles','Coordinación con comercios locales','Ferias informativas'],partners:[0,3,6],outcome:'Barreras de acceso identificadas y atendidas',advance:'Vecinos probaron un segundo turno de capacitación.',difficulty:'El traslado sigue siendo difícil desde algunos sectores.',voice:'Miguel: El nuevo horario me ayuda. Todavía debo coordinar el transporte.'},
 {name:'Una comunidad conectada',objective:'Fortalecer la participación y organización comunitaria',evidence:'Carmen propone recuperar encuentros donde los vecinos compartan lo que saben.',participants:['Vecinos de distintas edades','Organizaciones vecinales'],activities:['Reuniones vecinales','Actividades intergeneracionales','Recuperación de espacios','Talleres culturales','Coordinación entre organizaciones'],partners:[0,4,5,7],outcome:'Continuidad de las actividades',advance:'Vecinos de distintas edades prepararon una agenda compartida.',difficulty:'Todavía falta acordar quién abrirá los espacios fuera del horario habitual.',voice:'Carmen: Podemos turnarnos para organizar los encuentros.'}
];

export const budget=[
 ['Orientación educativa',20,[3]],['Capacitación laboral',25,[3]],['Accesibilidad y transporte comunitario',20,[0,3]],
 ['Recuperación de espacios comunitarios',25,[1,4]],['Actividades intergeneracionales',15,[1]],['Coordinación institucional',15,[2,4]],
 ['Materiales y comunicación comunitaria',10,[0,1]],['Seguimiento y evaluación',15,[4,5]]
] as const;
export const dimensions=['Accesibilidad','Participación comunitaria','Coordinación institucional','Cobertura de necesidades','Sostenibilidad','Capacidad de seguimiento'];
export const total=(picks:string[])=>budget.reduce((sum,[name,cost])=>sum+(picks.includes(name)?cost:0),0);
export const indicators=[
 ['Talleres realizados','Actividades organizadas','Recursos utilizados','Instituciones participantes'],
 ['Personas que completaron actividades','Participantes que accedieron a información relevante','Barreras de acceso identificadas y atendidas','Continuidad de las actividades'],
 ['Mejora del acceso a oportunidades','Fortalecimiento de redes comunitarias','Participación sostenida','Cambios en condiciones sociales']
];
export const resources=['Espacios y materiales','Personal y horarios','Difusión y transporte'];

export const interviews=[
 ['Una vecina no puede asistir al programa.','Preguntar qué dificulta su asistencia','Explorar horarios o modalidades accesibles','Suponer que no le interesa','Identificas una barrera sin presuponerla.','La vecina propone un turno que sí podría usar.','La barrera queda sin explorar.'],
 ['Un vecino prefiere no responder una pregunta personal.','Respetar su decisión y cambiar de tema','Explicar el propósito y dejarle decidir','Insistir para que responda','La entrevista continúa respetando su límite.','El vecino puede decidir con información y sin presión.','Insistir erosiona la confianza. Mariana detiene la pregunta.'],
 ['Una vecina propone actividades basadas en conocimientos locales.','Explorar cómo podría organizarse','Facilitar una reunión para sumar aportes','Descartar la idea por su origen','Reconoces un recurso existente.','El barrio reúne personas interesadas y conocimientos distintos.','La propuesta queda fuera sin ser evaluada.']
];
export const assembly=[
 ['Rosa necesita horarios compatibles con el trabajo.','Consultar y adaptar los horarios','Acordar distintas modalidades con los vecinos','Mantener el horario original','Rosa ofrece consultar los turnos del mercado.','La asamblea propone probar dos modalidades.','Algunos vecinos anticipan que seguirán sin poder asistir.'],
 ['Victoria ofrece recursos de Grupo Meridian.','Acordar responsabilidades y seguimiento transparente','Consultar a la comunidad antes de confirmar','Aceptar todas las condiciones de inmediato','El acuerdo tendrá responsables y seguimiento público.','Victoria acepta volver con una propuesta revisada.','Mariana pide suspender el acuerdo hasta consultar sus condiciones.'],
 ['Carmen pide espacio para otras prioridades.','Explicar la prioridad y acordar etapas posteriores','Coordinar recursos y actividades complementarias','Descartar las demás necesidades','La asamblea deja las siguientes etapas registradas.','Carmen propone compartir espacios y materiales.','Varias propuestas quedan pendientes sin una ruta de seguimiento.']
];

export function validSocial(stage:string,values:string[],stored:Record<string,string[]>){
 const unique=new Set(values).size===values.length;
 const project=projects.find(p=>p.name===values[0]);
 const current=projects.find(p=>p.name===stored.proyecto?.[0]);
 switch(stage){
  case 'entrevista':case 'asamblea':return values.length===3&&values.every(v=>['0','1','2'].includes(v));
  case 'archivo':return unique&&values.length===records.length&&records.every(([title])=>values.includes(title));
  case 'mapa':return values.length===needs.length&&needs.every(([,allowed],i)=>{
   const links=values[i].split(',');return links.length>=2&&new Set(links).size===links.length&&links.every(link=>allowed.some(n=>String(n)===link));
  });
  case 'diagnostico':return values.length===cards.length&&cards.every((card,i)=>values[i]===String(card[1]));
  case 'proyecto':return values.length===8&&!!project&&values[1]===project.objective&&project.participants.includes(values[2])&&values[3]!==values[4]&&
   project.activities.includes(values[3])&&project.activities.includes(values[4])&&project.partners.some(i=>places[i][0]===values[5])&&resources.includes(values[6])&&values[7]===project.outcome;
  case 'presupuesto':return unique&&values.every(v=>budget.some(([name])=>name===v))&&total(values)<=100;
  case 'evaluacion':return values.length===3&&values.every((v,i)=>indicators[i].includes(v))&&!!current;
  default:return false;
 }
}
