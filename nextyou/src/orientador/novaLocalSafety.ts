const interests={
 programación:/program|software|codigo|videojueg/i,
 economía:/econom|negocio|finanz/i,
 arte:/dibuj|pint|arte|disen/i,
 ciencia:/cienci|experiment|investig/i,
 deporte:/deport|futbol|balonc/i,
 lectura:/leer|lectura|libro/i,
 ambiente:/ambient|naturaleza|recic/i,
 comunicación:/comunic|escri|periodis/i
};
export function safeTopics(value:unknown){
 const normalized=String(Array.isArray(value)?value.join(' '):'').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 return Object.entries(interests).filter(([,pattern])=>pattern.test(normalized)).map(([tag])=>tag).slice(0,4);
}
const words=new Set(('a para programar programas necesitas prefieres aprender tiempo libre que tipo de actividad actividades tarea tareas proyecto proyectos idea ideas tema temas problema problemas futuro meta metas te gusta gustan interesa interesan interesaria disfrutas prefieres quieres deseas aprender explorar investigar crear mejorar practicar desarrollar resolver comprender probar estudiar trabajar descubrir hacer realizar tienes experiencia habilidad habilidades talento talentos fortaleza fortalezas sientes facil dificil cual cuales como por cuando donde con en el la los las un una unos unas tu tus para y o del al mas menos mejor sueles parte ejemplo relacion relaciona relacionado relacionada mundo personas equipos equipo herramientas tecnologia numeros naturaleza comunidad sociedad conocimientos escuela materias materia colegio escuela asignatura asignaturas programas estudios carrera carreras tecnica tecnico universitaria universidad aspecto aspectos opcion opciones preocupa preocupan preocupa presupuesto mensual soles dedicar consideras cuentas estimas disponibles posibilidad posibilidades aproximado gustaria conocimientos actividad favorita favoritas ayuda ayudan aprender gustaria poder puedes podrias elegir eleccion esperas disfrute tiempo libre entorno recursos se da bien sobre entre ejemplificar destacar resuelves utilizas usas aporta ayuda haces música porqué gusta gustaría te gustaría enfocar orientar interés '+Object.keys(interests).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/));
export function safeQuestion(value:unknown){
 if(typeof value!=='string')return null;
 const question=value.trim();
 if(question.length<15||question.length>170||!/^¿[a-záéíóúñü ,]+\?$/i.test(question))return null;
 const tokens=question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]+/g)??[];
 return tokens.every(word=>words.has(word))?question:null;
}

