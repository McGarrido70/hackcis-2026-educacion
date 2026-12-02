import { fresh, load, persist } from '../game/state.ts';
import type { StudentProfile } from './model.ts';

import {missionRegistry} from './missionRegistry.ts';
export {missionRegistry} from './missionRegistry.ts';

export const inQuest=()=>new URLSearchParams(location.search).has('mision');
export function launchMission(id:string,profile:Pick<StudentProfile,'avatar'|'apodo'>,recommended:string[],demo=false,original=false,appearance?:import("./appearance.ts").Appearance,origin="carreras"){
  if(!Object.hasOwn(missionRegistry,id))return;
  const url=new URL(location.href);
  url.search='';
  url.searchParams.set('juego','1');url.searchParams.set('mision',id);url.searchParams.set('origen',origin);
  if(original)url.searchParams.set('caso','original');
  const story=original?'original':missionRegistry[id].story;
  if(demo)url.searchParams.set('demo','1');
  const previous=load(demo,story);
  persist({
    ...(previous??{...fresh(profile.avatar),map:original?'street' as const:'office' as const,x:original?384:121,y:original?273:496}),
    avatar:profile.avatar,appearance:appearance??previous?.appearance,alias:profile.apodo,careerId:id,recommendationIds:recommended
  },demo,story);
  location.assign(url);
}
export function returnToQuest(destination='1'){
  const url=new URL(location.href);
  url.search='';url.hash='';url.searchParams.set('regreso',destination);
  location.assign(url);
}
