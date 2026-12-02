import type { Avatar } from '../game/state.ts';
import { list, number, readCsv } from './csv.ts';

export const subjects=['Matemática','Comunicación','Ciencia y Tecnología','Ciencias Sociales','Inglés','Arte y Cultura','Educación para el Trabajo'] as const;
export type Subject=typeof subjects[number];
export type Grade='AD'|'A'|'B'|'C';
export type StudentProfile={
  id:string; edad:number|null; grado:string|null; ciudad:string|null; intereses:string[]; fortalezas:string[];
  presupuesto_mensual_soles:number|null; presupuestoReferencial:string|null; preferencia:string|null; preocupacion:string|null;
  avatar:Avatar; apodo:string; materiasFavoritas:Subject[]; expectativas:string|null; actividadesPreferidas:string|null;
  respuestasAdicionales:Record<string,string|string[]|null>;
} & Record<`nota_${Subject}`,Grade|null>;
export type Career={id:string;nombre:string;tipo:string;area:string;duracion_anios:number|null;
  pension_mensual_min_soles_ref:number|null;pension_mensual_max_soles_ref:number|null;
  requisitos:string[];cursos_relacionados:string[];intereses_afines:string[];salidas_laborales:string[];};
export const notes=(value:(subject:Subject)=>string|undefined)=>Object.fromEntries(subjects.map(subject=>{
  const note=value(subject);
  return ['nota_'+subject,note&&['AD','A','B','C'].includes(note)?note:null];
})) as Record<`nota_${Subject}`,Grade|null>;
export function loadCareers(source:string):Career[]{
  return readCsv(source).map(c=>({
    id:c.id,nombre:c.nombre,tipo:c.tipo,area:c.area,duracion_anios:number(c.duracion_anios),
    pension_mensual_min_soles_ref:number(c.pension_mensual_min_soles_ref),pension_mensual_max_soles_ref:number(c.pension_mensual_max_soles_ref),
    requisitos:list(c.requisitos),cursos_relacionados:list(c.cursos_relacionados),intereses_afines:list(c.intereses_afines),salidas_laborales:list(c.salidas_laborales)
  }));
}
export function loadSamples(source:string):StudentProfile[]{
  return readCsv(source).map(p=>({
    id:p.id,edad:number(p.edad),grado:p.grado||null,ciudad:p.ciudad||null,intereses:list(p.intereses),fortalezas:list(p.fortalezas),
    ...notes(s=>p['nota_'+s]),presupuesto_mensual_soles:number(p.presupuesto_mensual_soles),presupuestoReferencial:null,
    preferencia:p.preferencia||null,preocupacion:p.preocupacion||null,avatar:'iris',apodo:'Aventurero '+p.id,
    materiasFavoritas:[],expectativas:null,actividadesPreferidas:null,respuestasAdicionales:{}
  }));
}
