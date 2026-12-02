import { productionModel, type Production } from './production.ts';
import { element, type MobileUi } from './mobileUi.ts';

export function flow(title:string,model:ReturnType<typeof productionModel>){
  const group=element('section','','factory-preview');
  const list=element('ol','','factory-flow');
  for(const [index,stage] of model.stages.entries()){
    const limited=model.bottlenecks.includes(stage);
    const row=element('li','','factory-stage'+(limited?' factory-bottleneck':''));
    const belt=element('span','','factory-belt');
    belt.setAttribute('aria-hidden','true');
    const queued=limited&&index>0?{Alta:5,Moderada:3,Baja:2}[model.accumulation]:1;
    for(let i=0;i<queued;i++)belt.append(element('i'));
    row.append(element('strong',stage.title),element('span',stage.capacity.toLocaleString('es-PE')+' unidades/día'),belt);
    list.append(row);
  }
  group.append(element('h2',title),list,element('p','Límite teórico: '+model.capacity+' unidades/día. Etapas limitantes: '+model.bottlenecks.map(stage=>stage.title).join(', ')+'.'),
    element('p','Acumulación: '+model.accumulation+'. Calidad: '+(model.quality?'menos reprocesos previstos en el modelo':'sin cambios')+'. Bienestar: '+(model.wellbeing?'incluye capacitación y apoyo':'sin medidas adicionales')+'.'));
  return group;
}

export function productionScreen(ui:MobileUi,process:Production,inspection:boolean,initial:string[],actions:{
  inspect:(id:string)=>void;submit:(ids:string[])=>void;back:()=>void;
}){
  const panel=ui.screen(inspection?'Diagrama de producción':'Rediseña la fábrica','quest-overlay factory-screen');
  const baseline=productionModel(process,[]);
  if(inspection){
    panel.append(flow('Proceso original',baseline),element('p','¿Qué etapa tiene la menor capacidad diaria?'));
    const status=element('p');status.setAttribute('role','status');
    for(const stage of process.stages.filter(stage=>!process.options||process.options.includes(stage.id))){
      panel.append(ui.button({label:stage.title,action:()=>{
        if(baseline.bottlenecks.includes(stage))actions.inspect(stage.id);
        else status.textContent='Compara las capacidades. Si una etapa recibe más de lo que puede procesar, las cajas esperan antes de ella.';
      }}));
    }
    panel.append(status,ui.button({label:'Volver',action:actions.back}));
    return;
  }
  panel.append(element('p','Combina mejoras dentro del presupuesto. El modelo estima capacidad teórica antes de pérdidas. La comparación no predice entregas reales.'));
  const selected=new Set(initial);
  const controls=new Map<string,HTMLButtonElement>();
  const status=element('p');status.setAttribute('role','status');
  const preview=element('div','','factory-comparison');
  const save=ui.button({label:'Guardar propuesta',action:()=>actions.submit([...selected])},'mobile-primary');
  function update(){
    const model=productionModel(process,[...selected]);
    status.textContent='Presupuesto utilizado: '+model.cost+' de '+process.limit+' · Restante: '+(process.limit-model.cost);
    for(const upgrade of process.upgrades){
      const button=controls.get(upgrade.id)!;
      const active=selected.has(upgrade.id);
      button.setAttribute('aria-pressed',String(active));
      button.disabled=!active&&model.cost+upgrade.cost>process.limit;
    }
    preview.replaceChildren(flow('Propuesta actual',model));
    save.disabled=true;
  }
  panel.append(status);
  for(const upgrade of process.upgrades){
    const button=ui.button({label:upgrade.title+' · '+upgrade.cost+' unidades',action:()=>{
      if(selected.has(upgrade.id))selected.delete(upgrade.id);else selected.add(upgrade.id);
      update();
    }});
    controls.set(upgrade.id,button);
    panel.append(button,element('p',upgrade.detail));
  }
  panel.append(ui.button({label:'Ejecutar antes y después',action:()=>{
    const model=productionModel(process,[...selected]);
    preview.replaceChildren(flow('Antes',baseline),flow('Después',model));
    save.disabled=!model.valid;
    preview.scrollIntoView({block:'nearest'});
  }}),preview,save,ui.button({label:'Volver',action:actions.back}));
  update();
}

export function factoryIllustration(routes=false){
  const canvas=element('canvas','','civil-bridge');
  canvas.width=168;canvas.height=77;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',routes?'Mapa ilustrado de las rutas de distribución':'Fábrica iluminada con cintas y trabajadores');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const r=(fill:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
  r('#213350',0,0,168,77);
  if(routes){
    r('#56716a',7,7,154,63);
    for(let i=0;i<4;i++){r('#c8bb8d',23+i*34,9,4,59);r('#c8bb8d',8,15+i*15,150,3);}
    r('#79acf1',96,7,6,63);r('#ffce77',44,31,84,3);r('#ffce77',124,30,4,30);
    for(const [x,y] of [[44,31],[124,57],[80,46]])r('#f18561',x-2,y-2,7,7);
  }else{
    r('#59617a',0,17,168,22);r('#f5ca82',133,11,13,11);
    r('#344458',10,28,148,48);r('#677389',16,33,136,39);
    for(let i=0;i<6;i++)r('#ffd78d',22+i*21,37,14,14);
    r('#29374d',10,59,148,8);
    for(let i=0;i<9;i++){r('#c59257',14+i*15,51-(i%3)*2,10,8);r('#f2b96d',14+i*15,51-(i%3)*2,10,2);}
    for(const x of [40,91,144]){r('#ffdf70',x,57,5,3);r('#f18544',x,60,5,8);r('#24304b',x,68,5,5);}
  }
  return canvas;
}

