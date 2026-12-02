import type {Career} from './model.ts';
import {missionRegistry} from './bridge.ts';
import {load,type Save} from '../game/state.ts';
const projectStages=['itinerario','paquete','festival','decoracion','folleto','publicacion','video','campana','rutas','almacen','diseño','local','menu','propuesta'];
export function exploration(save?:Save|null){
 const progress=save?.priorExploration;
 const projects=Object.keys(save?.tourismChoices??save?.digitalChoices??save?.logisticsChoices??save?.enterpriseChoices??save?.gastroChoices??{})
  .filter(key=>projectStages.includes(key));
 if(save?.graphicDesign||save?.design)projects.push('diseño');
 return {explored:!!progress?.explored||!!save&&(save.mission>0||!!save.introSeen||!!save.ending),
  completed:!!progress?.completed||!!save?.ending,
  activities:[...new Set([...(progress?.activities??[]),...(save?.evidence??[])])],
  projects:[...new Set([...(progress?.projects??[]),...projects])]};
}
export function museumProgress(careers:Career[],demo=false){
 const entries=careers.flatMap(career=>{
  const mission=missionRegistry[career.id];
  if(!mission)return [];
  const record=exploration(load(demo,mission.story));
  return [{career,mission,explored:record.explored,completed:record.completed,activities:record.activities.length,projects:record.projects.length}];
 });
 const completed=entries.filter(entry=>entry.completed).length;
 return {entries,completed,explored:entries.filter(entry=>entry.explored||entry.completed).length,pending:entries.length-completed,
  activities:entries.reduce((total,entry)=>total+entry.activities,0),projects:entries.reduce((total,entry)=>total+entry.projects,0)};
}
