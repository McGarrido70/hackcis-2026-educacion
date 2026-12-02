import { reviewPlan, type ReviewPlan } from './civilPlan.ts';
import { element, type MobileUi } from './mobileUi.ts';

export function reviewScreen(ui:MobileUi,plan:ReviewPlan,submit:(stages:Record<string,number>)=>void,back:()=>void){
  const panel=ui.screen(plan.title,'quest-overlay economic-screen');
  panel.append(element('p','Asigna una etapa a cada tarea. Las tareas de una misma etapa pueden realizarse en paralelo. La apertura depende de las evaluaciones y autorizaciones profesionales.'));
  const stages:Record<string,number>={};
  const status=element('p');
  status.setAttribute('role','status');
  for(const task of plan.tasks){
    const label=element('label',task.title,'case-board-row');
    const select=element('select');
    select.add(new Option('Elegir etapa',''));
    plan.stages.forEach((stage,index)=>select.add(new Option(stage,String(index))));
    select.addEventListener('change',()=>{
      if(select.value==='')delete stages[task.id];else stages[task.id]=Number(select.value);
      if(status.textContent)status.textContent=reviewPlan(plan,stages);
    });
    label.append(select);
    panel.append(element('p',task.detail),label);
  }
  panel.append(status,ui.button({label:'Guardar plan de revisión',action:()=>{
    status.textContent=reviewPlan(plan,stages);
    if(!status.textContent)submit({...stages});
  }},'mobile-primary'),ui.button({label:'Volver',action:back}));
}

export function bridgeIllustration(){
  const canvas=element('canvas','','civil-bridge');
  canvas.width=180;canvas.height=84;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Puente Horizonte sobre el río, con la ciudad, maquinaria y trabajadores al fondo');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const draw=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  draw('#91bcd1',0,0,180,84);draw('#ffe0a1',137,7,14,13);
  for(let i=0;i<12;i++){
    const h=10+(i*13)%27;
    draw(i%2?'#55748a':'#677c92',i*15,46-h,12,h);
    draw('#c6d5ce',i*15+3,50-h,3,4);
  }
  draw('#5c8f93',0,46,180,38);draw('#427f9e',0,56,180,28);
  for(let i=0;i<15;i++)draw('#83b9c4',(i*31)%178,61+(i%5)*4,6+i%5,1);
  draw('#52576c',0,45,180,11);draw('#e2e5de',0,44,180,3);
  for(const x of [50,124]){
    draw('#e4e3d8',x,14,5,66);draw('#8c929b',x+5,14,2,66);
    ctx.strokeStyle='#e8eee1';
    for(const reach of [-32,-20,-9,12,24,37]){
      ctx.beginPath();ctx.moveTo(x+3,22);ctx.lineTo(x+reach,44);ctx.stroke();
    }
  }
  draw('#d59b3d',8,39,17,7);draw('#cf8b29',16,29,4,12);draw('#cf8b29',19,28,17,3);
  for(const x of [39,99,148,161]){
    draw('#ffdf7c',x,37,4,2);draw('#e18b4a',x,39,4,4);draw('#253b51',x,43,4,2);
  }
  return canvas;
}

