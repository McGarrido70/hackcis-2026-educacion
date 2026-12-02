import {synonyms} from './rumboTerms.ts';
import type { RecommendationService } from './service.ts';
const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=(s:string)=>normalize(s).match(/[a-z]{4,}/g)??[];
const tokens=(items:string[])=>new Set(items.flatMap(item=>{const source=normalize(item);return [...words(source),...Object.entries(synonyms).filter(([term])=>source.includes(term)).flatMap(([,related])=>related.flatMap(words))];}));
const matches=(items:string[],known:Set<string>)=>items.filter(item=>words(item).some(word=>known.has(word)));
export const localRecommendations:RecommendationService={
 async recommend(profile,catalog){
  const interests=tokens(profile.intereses),strengths=tokens(profile.fortalezas);
  const work=tokens([profile.actividadesPreferidas??'']);
  const goals=tokens([profile.expectativas??'',String(profile.respuestasAdicionales.profesionInicial??'')]);
  const scored=catalog.map(career=>{
   const jobs=career.salidas_laborales;
   const interest=matches([...career.intereses_afines,career.area],interests);
   const strength=matches([...career.intereses_afines,...jobs],strengths);
   const activities=matches(jobs,work);
   const aspirations=matches([career.nombre,...jobs],goals);
   const subjects=career.cursos_relacionados.filter(subject=>profile.materiasFavoritas.some(s=>normalize(s)===normalize(subject)));
   const strongGrades=career.cursos_relacionados.filter(subject=>['AD','A'].includes(String(profile['nota_'+subject as keyof typeof profile])));
   const study=[...new Set([...subjects,...strongGrades])];
   const preferred=normalize(profile.preferencia??'');
   const type=normalize(career.tipo);
   const signals=[[interest.length,30,interests.size],[strength.length,25,strengths.size],[activities.length,20,work.size],[study.length,15,study.length],[aspirations.length,10,goals.size]];
   const preferredType=(preferred.includes('tecnica')||preferred.includes('corta'))&&type.includes('tecnico')||preferred.includes('universitaria')&&type.includes('universitaria');
   const order=signals.reduce((total,[n,weight,present])=>total+(present?Math.min(n,3)*weight:0),0)+Number(preferredType)*12;
   const reason=interest.length?'Puedes explorar actividades relacionadas con '+interest.join(', ')+'.':
    strength.length?'Compara las fortalezas que mencionaste con actividades como '+strength.join(', ')+'.':
    activities.length?'Entre sus salidas laborales encontrarás '+activities.join(', ')+'.':
    aspirations.length?'El catálogo incluye opciones relacionadas con tus metas: '+aspirations.join(', ')+'.':
    study.length?'Incluye materias que valoras o en las que reportaste calificaciones destacadas: '+study.join(', ')+'.':'Es una opción para comparar en el catálogo.';
   return {careerId:career.id,reason,order,matchedStrengths:profile.fortalezas.filter(p=>matches([...career.intereses_afines,...jobs],tokens([p])).length>0)};
  });
  return scored.sort((a,b)=>b.order-a.order).slice(0,3);
 }
};
// Kept for the legacy test and demo fixtures.
export const mockRecommendations=localRecommendations;
