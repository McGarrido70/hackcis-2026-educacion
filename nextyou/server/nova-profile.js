import {readFile} from 'node:fs/promises';
import {loadCareers,loadSamples,subjects} from '../src/orientador/model.ts';

export const fields={
 edad:'Edad',grado:'Grado',ciudad:'Ciudad',intereses:'Intereses',fortalezas:'Fortalezas',
 ...Object.fromEntries(subjects.map(s=>['nota_'+s,s])),
 presupuesto_mensual_soles:'Presupuesto mensual',preferencia:'Preferencia educativa',preocupacion:'Preocupación'
};
const groups=[['edad','grado','ciudad'],['intereses'],['fortalezas'],subjects.map(s=>'nota_'+s),['preferencia','preocupacion'],['presupuesto_mensual_soles']];
let catalog;
export const datasets=()=>catalog??=Promise.all(['carreras','perfiles'].map(name=>readFile(new URL('../src/orientador/data/manantial-'+name+'.csv',import.meta.url),'utf8'))).then(([careers,profiles])=>({careers:loadCareers(careers),profiles:loadSamples(profiles)}));
export function extractProfile(sample){
 return Object.fromEntries(Object.keys(fields).map(key=>{
  const value=sample[key];
  if(value===null||value===undefined||Array.isArray(value)&&!value.length)return [key,null];
  if(key.startsWith('nota_')&&!['AD','A','B','C'].includes(value))throw Error('Invalid grade');
  if(['edad','presupuesto_mensual_soles'].includes(key)&&(!Number.isFinite(value)||value<0))throw Error('Invalid numeric field');
  return [key,value];
 }));
}
export function memoryFor(profile,turns){
 const facts={},skipped=[];
 for(const {field,reveal} of turns){
  if(reveal)facts[field]=profile[field];else skipped.push(field);
 }
 const asked=new Set(turns.map(turn=>turn.field));
 const remaining=groups.flat().filter(key=>!asked.has(key));
 return {facts,skipped,remaining};
}
const words=x=>new Set(String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]{4,}/g)??[]);
export function evaluateCareers(facts,careers){
 const interest=words(facts.intereses??[]),strength=words(facts.fortalezas??[]);
 const overlap=(tokens,items)=>items.filter(item=>[...words(item)].some(w=>tokens.has(w)));
 return careers.map(career=>{
  const min=career.pension_mensual_min_soles_ref,max=career.pension_mensual_max_soles_ref,budget=facts.presupuesto_mensual_soles;
  const affordability=budget==null||min==null?'Sin datos suficientes':min===0?'Puede haber opciones públicas sin pensión. Verifica admisión y costos adicionales.':budget<min?'La referencia mínima supera el presupuesto declarado.':max!=null&&budget>=max?'El presupuesto cubre el rango de pensión de referencia.':'El presupuesto cubre parte del rango de referencia.';
  return {career,affordability,interest:overlap(interest,[career.area,...career.intereses_afines]),strength:overlap(strength,career.salidas_laborales),grades:career.cursos_relacionados.flatMap(subject=>facts['nota_'+subject]?[{subject,grade:facts['nota_'+subject]}]:[])};
 });
}
const phrase=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
export function validateRecommendations(output,facts,evaluated){
 const rows=output?.recommendations;
 if(!Array.isArray(rows)||rows.length!==3||new Set(rows.map(row=>row?.careerId)).size!==3)throw Error('Invalid recommendations');
 return rows.map(row=>{
  const match=evaluated.find(item=>item.career.id===row.careerId);
  if(!match||!phrase(row.reason,500)||!phrase(row.develop,280)||!Array.isArray(row.evidence)||!row.evidence.length||row.evidence.length>4||
   !row.evidence.every(field=>['intereses','fortalezas','preferencia','preocupacion',...subjects.map(s=>'nota_'+s)].includes(field)&&facts[field]!=null)||
   !Array.isArray(row.catalogEvidence)||!row.catalogEvidence.length||row.catalogEvidence.length>4||
   !row.catalogEvidence.every(value=>[match.career.area,match.career.tipo,...match.career.intereses_afines,...match.career.salidas_laborales,...match.career.cursos_relacionados].includes(value)))throw Error('Invalid evidence');
  return {careerId:row.careerId,reason:row.reason,develop:row.develop,affordability:match.affordability,
   evidence:[...new Set(row.evidence)].map(key=>({label:fields[key],value:facts[key]})), catalogEvidence:[...new Set(row.catalogEvidence)]};
 });
}
