export type ReviewPlan={
  mission:string;
  title:string;
  stages:string[];
  tasks:{id:string;title:string;detail:string;after?:string[]}[];
};

export function reviewPlan(plan:ReviewPlan,stages:Record<string,number>){
  for(const task of plan.tasks){
    const stage=stages[task.id];
    if(!Number.isInteger(stage)||stage<0||stage>=plan.stages.length)
      return 'Asigna una etapa a cada tarea.';
  }
  for(const task of plan.tasks){
    for(const id of task.after??[]){
      if(stages[id]>=stages[task.id]){
        const prerequisite=plan.tasks.find(candidate=>candidate.id===id);
        return task.title+' debe ir después de '+(prerequisite?.title??id)+'.';
      }
    }
  }
  return '';
}

