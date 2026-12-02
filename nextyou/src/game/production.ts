export type Production={
  inspection:string;design:string;award:string;limit:number;
  options?:string[];
  stages:{id:string;title:string;capacity:number}[];
  upgrades:{id:string;title:string;cost:number;stage?:string;capacity?:number;quality?:boolean;storage?:boolean;wellbeing?:boolean;detail:string}[];
};

export function productionModel(process:Production,ids:string[]){
  const upgrades=process.upgrades.filter(upgrade=>ids.includes(upgrade.id));
  const stages=process.stages.map(stage=>({
    ...stage,capacity:upgrades.find(upgrade=>upgrade.stage===stage.id)?.capacity??stage.capacity
  }));
  const capacity=Math.min(...stages.map(stage=>stage.capacity));
  const bottlenecks=stages.filter(stage=>stage.capacity===capacity);
  const cost=upgrades.reduce((sum,upgrade)=>sum+upgrade.cost,0);
  const storage=upgrades.some(upgrade=>upgrade.storage);
  const queue=Math.max(...stages.map((stage,index)=>index?Math.max(0,stages[index-1].capacity-stage.capacity):0));
  return {stages,capacity,bottlenecks,cost,valid:upgrades.length===ids.length&&cost<=process.limit,
    quality:upgrades.some(upgrade=>upgrade.quality),wellbeing:upgrades.some(upgrade=>upgrade.wellbeing),
    accumulation:(storage?(queue>250?'Moderada':'Baja'):queue>250?'Alta':queue?'Moderada':'Baja') as 'Alta'|'Moderada'|'Baja'};
}

