export type SignalActivity={
  model:string;editor:string;lab:string;award:string;
  steps:{title:string;body:string}[];
  modules:{id:string;title:string;kind:string;icon:string}[];
  scenarios:{title:string;clue:string;answer:number;feedback:string}[];
};
export type ModuleBoard={cells:string[];links:[number,number][]};
export type SignalLevels=[number,number,number];

export function functionalChain(config:SignalActivity,board:ModuleBoard){
  const kinds=board.cells.map(id=>config.modules.find(module=>module.id===id)?.kind);
  let positions=kinds.flatMap((kind,index)=>kind==='sensor'?[index]:[]);
  for(const kind of ['conditioning','processing','communication','display']){
    positions=board.links.filter(([from,to])=>positions.includes(from)&&kinds[to]===kind).map(([,to])=>to);
  }
  return positions.length>0;
}
export function signalReadings([quality,compatibility,processing]:SignalLevels){
  return [Math.min(quality,compatibility,processing),Math.min(compatibility,processing),processing,Math.min(quality,compatibility),processing] as const;
}

