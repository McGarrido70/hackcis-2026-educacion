import type { Avatar } from '../game/state.ts';
import { number } from './csv.ts';
import { notes, subjects } from './model.ts';
import type { StudentProfile, Subject } from './model.ts';

export const chapters=['Tu historia','Tus intereses','Tus habilidades','Tu experiencia académica','Tus posibilidades y preferencias','Tu futuro'];
export const chapterLead=[
  'Antes de salir, ubiquémonos un poco.',
  'Ahora quiero conocer lo que haces por gusto.',
  'Ya tenemos algunas pistas. Pensemos en lo que se te da bien.',
  'Miremos ahora tu experiencia en el colegio.',
  'También importa qué opciones tienes a tu alcance.',
  'Casi estamos. Imagina por un momento el siguiente paso.'
];
type Question={key:string;chapter:number;text:string;kind:'single'|'multi'|'text'|'grades';options?:readonly string[];extra?:'text'|'budget'|'age';optional?:boolean};
export const questions:Question[]=[
  {key:'age',chapter:0,text:'¿Qué edad tienes?',kind:'single',options:['15','16','17','Otra edad','Prefiero no responder'],extra:'age'},
  {key:'grade',chapter:0,text:'¿En qué grado de secundaria estás?',kind:'single',options:['Tercero','Cuarto','Quinto','Secundaria terminada','Otro']},
  {key:'city',chapter:0,text:'¿En qué ciudad estudias?',kind:'single',options:['Lima','Arequipa','Cusco','Trujillo','Chiclayo','Piura','Huancayo','Iquitos','Otra ciudad'],extra:'text',optional:true},
  {key:'interests',chapter:1,text:'¿Qué actividades disfrutas realizar?',kind:'multi',options:['Programar y utilizar tecnología','Resolver problemas matemáticos','Investigar y experimentar','Debatir y defender ideas','Escribir y comunicar','Dibujar y diseñar','Crear videos y contenido','Ayudar a otras personas','Organizar actividades','Emprender y hacer negocios','Reparar máquinas','Cuidar el medio ambiente','Aprender idiomas','Cocinar y preparar alimentos','Otras actividades'],optional:true},
  {key:'activities',chapter:1,text:'¿Qué actividades realizarías incluso si no fueran una tarea del colegio?',kind:'text',optional:true},
  {key:'curiosity',chapter:1,text:'¿Qué temas despiertan más tu curiosidad?',kind:'multi',options:['Tecnología','Ciencia','Salud','Justicia','Arte y diseño','Negocios','Medio ambiente','Comunicación','Educación'],extra:'text',optional:true},
  {key:'strengths',chapter:2,text:'¿Qué consideras que haces especialmente bien?',kind:'multi',options:['Comunicación','Argumentación','Creatividad','Pensamiento lógico','Resolución de problemas','Liderazgo','Organización','Empatía','Paciencia','Trabajo en equipo','Investigación','Habilidades manuales','Otras'],optional:true},
  {key:'work',chapter:2,text:'¿Qué tipo de actividades prefieres?',kind:'single',options:['Trabajar con personas','Trabajar con números','Trabajar con tecnología','Trabajar con ideas','Trabajar con herramientas','Crear productos o contenidos','Una combinación de varias'],optional:true},
  {key:'proud',chapter:2,text:'Cuéntame alguna actividad o proyecto del que te sientas orgulloso.',kind:'text',optional:true},
  {key:'grades',chapter:3,text:'¿Cómo te va en estas materias?',kind:'grades',optional:true},
  {key:'favorites',chapter:3,text:'¿Cuáles son tus materias favoritas, independientemente de tus calificaciones?',kind:'multi',options:subjects,optional:true},
  {key:'budget',chapter:4,text:'¿Cuál sería tu presupuesto mensual aproximado para estudiar?',kind:'single',options:['Hasta S/300','S/301 a S/600','S/601 a S/1,000','S/1,001 a S/2,000','Más de S/2,000','Todavía no lo sé','Prefiero no responder'],extra:'budget',optional:true},
  {key:'preference',chapter:4,text:'¿Qué tipo de estudios prefieres?',kind:'single',options:['Carrera universitaria','Carrera técnica','Carrera corta para trabajar pronto','Cualquiera de las anteriores','Todavía no lo sé']},
  {key:'priority',chapter:5,text:'¿Qué es lo más importante para ti al elegir una profesión?',kind:'single',options:['Disfrutar lo que hago','Ayudar a otras personas','Tener estabilidad laboral','Desarrollar mi creatividad','Emprender','Aprender constantemente','Tener oportunidades económicas','Otras razones'],optional:true},
  {key:'worry',chapter:5,text:'¿Qué es lo que más te preocupa al elegir una carrera?',kind:'single',options:['El costo de estudiar','La dificultad de los estudios','No encontrar trabajo','Elegir una carrera equivocada','La presión familiar','No conocer suficientemente las profesiones','Otra preocupación','Ninguna por el momento'],optional:true},
  {key:'career',chapter:5,text:'¿Hay alguna profesión que actualmente te interese explorar?',kind:'text',optional:true}
];
export type Answers=Record<string,string|string[]>;
export type Draft={avatar:Avatar;alias:string;step:number;answers:Answers;position?:{x:number;y:number}};
export function profileFrom(draft:Draft):StudentProfile{
  const a=draft.answers;
  const str=(key:string)=>typeof a[key]==='string'?(a[key] as string).trim()||null:null;
  const names=(key:string)=>Array.isArray(a[key])?a[key] as string[]:[];
  const choice=(key:string,unknown:string[])=>{const value=str(key);return value&&!unknown.includes(value)?value:null;};
  return {
    id:'local',avatar:draft.avatar,apodo:draft.alias,edad:number(str('age')==='Otra edad'?str('age-extra'):str('age')),
    grado:str('grade'),ciudad:str('city-extra')??choice('city',['Otra ciudad']),intereses:names('interests'),fortalezas:names('strengths'),
    ...notes(s=>str('grades-'+s)??undefined),presupuesto_mensual_soles:number(str('budget-extra')),
    presupuestoReferencial:choice('budget',['Todavía no lo sé','Prefiero no responder']),
    preferencia:choice('preference',['Todavía no lo sé','Cualquiera de las anteriores']),preocupacion:choice('worry',['Ninguna por el momento']),
    materiasFavoritas:names('favorites').filter((s):s is Subject=>subjects.includes(s as Subject)),
    expectativas:str('priority'),actividadesPreferidas:str('work'),respuestasAdicionales:{
      actividadLibre:str('activities'),curiosidad:names('curiosity'),otraCuriosidad:str('curiosity-extra'),proyecto:str('proud'),profesionInicial:str('career')
    }
  };
}
