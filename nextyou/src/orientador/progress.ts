import type { Draft } from './interview.ts';
import type { StudentProfile } from './model.ts';
import type { Recommendation } from './service.ts';
export type Journal={favorite:string[];explored:string[];likes:string;reflection:string;selected:string|null};
export type Adventure={version?:2;rumbo?:import("./rumboUi.ts").RumboMemory;localChat?:{question:string;answer:string}[];nova?:import("./novaUi.ts").NovaProgress;appearance?:import("./appearance.ts").Appearance;draft:Draft;profile?:StudentProfile;recommendations:Recommendation[];journal:Journal;phase:'nickname'|'avatar'|'intro'|'greeting'|'nova'|'interview'|'profile'|'recommendations'};
const key='vocaquest-v1';
export const blank=():Adventure=>({draft:{avatar:'iris',alias:'',step:0,answers:{}},recommendations:[],
  journal:{favorite:[],explored:[],likes:'',reflection:'',selected:null},phase:'avatar'});
export function readAdventure():Adventure|null{
  try{const value=JSON.parse(localStorage.getItem(key)??'null');return value?.draft?.answers&&value?.journal?value:null;}
  catch{return null;}
}
export function writeAdventure(state:Adventure){
  try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}
}
export function eraseAdventure(){try{localStorage.removeItem(key);}catch{/* Storage unavailable. */}}
