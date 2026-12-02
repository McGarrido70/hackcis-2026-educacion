import {missionRegistry} from '../orientador/missionRegistry.ts';

export const avatars = ['iris','leo','sol','nico'] as const;
export type Avatar = typeof avatars[number];
export type Ending = 'favorable' | 'pending' | 'unresolved';
export type Save = {
  appearance?:import("../orientador/appearance.ts").Appearance;
  priorExploration?:{explored:boolean;completed:boolean;activities:string[];projects:string[]};
  tourismChoices?:Record<string,string[]>;
  digitalChoices?:Record<string,string[]>;
  logisticsChoices?:Record<string,string[]>;
  balanceChoices?:Record<string,string[]>;
  enterpriseChoices?:Record<string,string[]>;
  gastroChoices?:Record<string,string[]>;
  careChoices?:Record<string,string[]>;
  energyChoices?:Record<string,string[]>;
  auroraChoices?:Record<string,string[]>;
  automationChoices?:Record<string,string[]>;
  webChoices?:Record<string,string[]>;
  supportChoices?:Record<string,string[]>;
  cloudChoices?:Record<string,string[]>;
  market?:import('./marketApp.ts').Market;
  marketChoices?:Record<string,string[]>;
  sentinelChoices?:Record<string,string[]>;
  dataChoices?:Record<string,string[]>;
  softwareChoices?:Record<string,string[]>;
  dentalChoices?:Record<string,string[]>;
  nutritionChoices?:Record<string,string[]>;
  nursingChoices?:Record<string,string[]>;
  socialChoices?:Record<string,string[]>;
  educationChoices?:Record<string,string[]>;
  tradeChoices?:Record<string,string[]>;
  graphicDesign?:import('./graphic.ts').Design;
  mix?:string[];
  brand?:string[];
  ad?:string[];
  marketingBudget?:string[];
  managementProjects?:string[];
  managementMonths?:number[];
  managementDeal?:string;
  managementEvidence?:string;
  miningBudget?:string[];
  miningPlan?:string[];
  riverNetwork?:string[];
  riverMeasures?:string[];
  signalBoard?:import('./electronics.ts').ModuleBoard;
  mechanicalTrials?:import('./mechanics.ts').Levels[];
  mechanicalBudget?:string[];
  improvements?:string[];
  reviewStages?:Record<string,number>;
  design?:string[]; architectureInterests?:string[];
  avatar: Avatar; alias?: string; careerId?: string; recommendationIds?: string[]; map?: 'street' | 'office'; x: number; y: number; mission: number; evidence: string[];
  decisions: string[]; flags?:string[]; inspected?:string[]; links?:Record<string,string>; allocations?:Record<string,number>; introSeen?:boolean; notices?:string[]; strategy: number; opening: number; ending?: string;
};
const key = 'primer-dia-derecho-v1';
const slot=(demo:boolean, story:string)=>key+(story==='original'?'':'-'+story)+(demo?'-demo':'');
export function currentStory(){
  const params=typeof location==='undefined'?undefined:new URLSearchParams(location.search);
  const career=params?.get('mision');
  if(career&&career!=='C21'&&Object.hasOwn(missionRegistry,career))return missionRegistry[career].story;
  const requested=params?.get('caso');
  if(requested==='original')return 'original';
  return requested==='anterior'?'expediente-027':missionRegistry.C21.story;
}
const playingDemo = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');
export const fresh = (avatar: Avatar): Save => ({
  avatar, x: 177, y: 416, mission: 0, evidence: [], decisions: [], strategy: -1, opening: -1
});
export function load(demo = playingDemo(), story = currentStory()): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(slot(demo,story)) ?? 'null') as Save | null;
    return s && avatars.includes(s.avatar) && Number.isInteger(s.mission) &&
      s.mission >= 0 && Number.isFinite(s.x) && Number.isFinite(s.y) &&
      Array.isArray(s.evidence) && Array.isArray(s.decisions) ? s : null;
  } catch { return null; }
}
export function persist(save: Save, demo = playingDemo(), story = currentStory()) {
  try { localStorage.setItem(slot(demo,story), JSON.stringify(save)); return true; }
  catch { return false; }
}
export function collect(save: Save, id: string): Save {
  const evidence = [...new Set([...save.evidence, id])];
  return { ...save, evidence, mission: save.mission === 3 && evidence.length >= 4 ? 4 : save.mission };
}
export function resolve(save: Save, choice: number): Ending {
  if (choice === 2 || (save.strategy === 2 && save.opening === 2)) return 'unresolved';
  if (save.evidence.length === 4 && save.strategy !== 2 && save.opening !== 2 &&
      (choice === 0 ? save.evidence.includes('chat') : save.opening === 1 && save.strategy === 1)) return 'favorable';
  return 'pending';
}

export function eraseStory(story:string,demo=playingDemo()){
  try{localStorage.removeItem(slot(demo,story));return true;}catch{return false;}
}
export function eraseSave(){try{for(const story of ['original','expediente-027',...Object.values(missionRegistry).map(entry=>entry.story)])for(const demo of [false,true])localStorage.removeItem(slot(demo,story));}catch{/* Storage unavailable. */}}
