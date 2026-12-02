export type Levels=[number,number,number];
export type Mechanics={
  model:string;lab:string;budget:string;award:string;limit:number;
  components:{title:string;body:string}[];
  programs:{id:string;title:string;cost:number;hypothesis:string;detail:string}[];
};

export function mechanicalModel([load,thermal,compatibility]:Levels){
  const heat=Math.max(0,load-thermal);
  const mismatch=Math.max(0,load-compatibility);
  return {performance:load,stability:Math.max(0,2-heat-mismatch),
    efficiency:Math.max(0,2-(load===0?1:0)-heat-mismatch),
    temperature:Math.min(2,Math.max(0,1+load-thermal)),vibration:Math.min(2,mismatch)};
}

export function adequateTrials(trials:Levels[]){
  return trials.some(trial=>trial[0]===2&&mechanicalModel(trial).stability===2)&&
    trials.some(trial=>trial[0]===2&&mechanicalModel(trial).stability<2);
}

