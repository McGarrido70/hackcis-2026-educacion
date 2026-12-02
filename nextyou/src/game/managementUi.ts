import { areas,categories,deals,history,managementMetrics,months,problems,projects,swot } from './management.ts';
import { soles } from './accountingUi.ts';
import { element,type MobileUi } from './mobileUi.ts';

export function auroraArt(busy:boolean,brand=false){
 const canvas=element('canvas','','river-art aurora-scene');
 canvas.width=160;canvas.height=72;
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label',brand?'Diseño preliminar de Proyecto Identidad':busy?'Aurora en una jornada de mucha actividad':'Oficina actual con pedidos pendientes');
 const ctx=canvas.getContext('2d');
 if(!ctx)return canvas;
 const box=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 box('#263b53',0,0,160,72);box('#ac997c',0,44,160,28);
 box('#51646c',12,11,61,29);box('#badfcf',15,14,55,22);
 for(let x=20;x<67;x+=13)box('#dfbc71',x,17,7,8);
 box('#654c4b',93,11,48,35);box('#fff0cf',96,14,42,29);
 if(brand){
  box('#5d688e',102,19,12,16);box('#c98568',118,19,14,16);
 }else for(let i=0;i<6;i++)box('#2e7269',99+i*6,22+(busy?-1:1)*i*2,5,4);
 for(const x of busy?[20,51,78,110,142]:[39,111]){
  box('#d1a17a',x,41,5,5);box('#56778d',x-1,46,7,10);box('#303752',x,56,5,7);
 }
 for(let i=0;i<(busy?4:9);i++)box('#f0dcaa',6+i%5*8,65-Math.floor(i/5)*4,7,3);
 return canvas;
}

export function managementScreen(ui:MobileUi,stage:string,initial:string[],submit:(values:string[])=>void,back:()=>void){
 const panel=ui.screen({organigrama:'Organigrama de Aurora',historia:'Expansión empresarial',foda:'Análisis FODA',recursos:'Administra los recursos',meses:'Tres meses en Aurora',negociacion:'Mesa de negociación'}[stage]??'Aurora','quest-overlay economic-screen');
 const feedback=element('p');feedback.setAttribute('role','status');
 const add=(label:string,action:()=>void)=>panel.append(ui.button({label,action}));
 if(stage==='organigrama'){
  const current=element('p');const diagram=element('div','','signal-cells');
  const visited=new Set<string>();
  for(const [id,name,body] of areas)diagram.append(ui.button({label:name,action:()=>{visited.add(id);current.textContent=body;}}));
  panel.append(element('p','Gerencia coordina las decisiones ↔ Finanzas · Ventas · Operaciones · Recursos Humanos'),element('div','','signal-route'),diagram,current);
  const answers=problems.map(([name,expected])=>{
   const box=element('fieldset');box.append(element('legend',name));
   const inputs=areas.map(([id,title])=>{
    const label=element('label','', 'aurora-choice'),input=element('input');input.type='checkbox';input.value=id;
    label.append(input,element('span',title));box.append(label);return input;
   });
   panel.append(box);
   return ()=>inputs.filter(input=>input.checked).map(input=>input.value).sort().join(',')===[...expected].sort().join(',');
  });
  add('Guardar diagnóstico',()=>{
   const index=answers.findIndex(check=>!check());
   if(visited.size!==areas.length)feedback.textContent='Consulta las cinco áreas antes de guardar.';
   else if(index>=0)feedback.textContent='Revisa las áreas que comparten este problema: '+problems[index][0]+'.';
   else submit([]);
  });
 }else if(stage==='historia'){
  panel.append(element('p','Millones de soles. El valor de 2026 es una proyección anual basada en los resultados mensuales.'));
  const details=element('div','','accounting-bars');const seen=new Set<number>();
  const years=element('div','','signal-cells');
  for(const [year,income,cost] of history)years.append(ui.button({label:String(year),action:()=>{
   seen.add(year);
   details.replaceChildren(...[['Ingresos',income],['Costos',cost],['Resultado',Math.round((income-cost)*100)/100]].map(([label,n])=>{
    const row=element('div');const value=Number(n),bar=element('span');bar.style.width=Math.abs(value)/3.6*100+'%';bar.classList.toggle('mining-loss',value<0);
    row.append(element('p',label+' · '+(value<0?'−':'')+'S/ '+Math.abs(value).toLocaleString('es-PE')+' millones'),bar);return row;
   }));
  }}));
  panel.append(years,details);
  add('Guardar informe histórico',()=>{if(seen.size!==history.length)feedback.textContent='Consulta los cinco años.';else submit([]);});
 }else if(stage==='foda'){
  const summary=element('div','','signal-cells');const values:string[]=Array(swot.length).fill('');
  const refresh=()=>{
   summary.replaceChildren(...Object.entries(categories).map(([key,name])=>{
    const quadrant=element('section','','editorial-source');quadrant.append(element('h2',name));
    for(const [i,[card,category]] of swot.entries())if(category===key&&values[i]===key)quadrant.append(element('p',card));
    return quadrant;
   }));
  };
  for(const [i,[name,key]] of swot.entries()){
   const label=element('label',name,'case-board-row'),select=element('select');
   select.add(new Option('Clasificar',''));for(const [id,title] of Object.entries(categories))select.add(new Option(title,id));
   select.addEventListener('change',()=>{
    values[i]=select.value;
    feedback.textContent=select.value===key?'Correcto: '+name+' corresponde a '+categories[key as keyof typeof categories]+'.':'Distingue si el factor es interno o externo y si favorece o perjudica a Aurora.';
    refresh();
   });label.append(select);panel.append(label);
  }
  refresh();panel.append(summary);add('Guardar FODA',()=>{if(swot.some(([,key],i)=>values[i]!==key))feedback.textContent='Completa o corrige las tarjetas pendientes.';else submit(values);});
 }else if(stage==='recursos'){
  const chosen=new Set(initial),buttons=new Map<string,HTMLButtonElement>();
  const indicators=element('p');
  const render=()=>{
   const active=projects.filter(p=>chosen.has(p.id)),spent=active.reduce((sum,p)=>sum+p.cost,0);
   indicators.textContent='Utilizado: '+spent+' · Restante: '+(100-spent)+' · '+['Rentabilidad potencial','Clientes','Eficiencia','Bienestar','Coordinación'].map((name,i)=>name+': '+(active.some(p=>p.gains[i]>0)?'apoyo previsto':'sin apoyo directo')).join(' · ');
   for(const p of projects){const button=buttons.get(p.id)!;button.disabled=!chosen.has(p.id)&&spent+p.cost>100;button.setAttribute('aria-pressed',String(chosen.has(p.id)));}
  };
  panel.append(element('p','Presupuesto ficticio. Los indicadores representan efectos educativos, sujetos a evaluación.'));
  for(const p of projects){const button=ui.button({label:p.title+' · '+p.cost,action:()=>{if(chosen.has(p.id))chosen.delete(p.id);else chosen.add(p.id);render();}});buttons.set(p.id,button);panel.append(button,element('p',p.body));}
  render();panel.append(indicators);add('Guardar proyectos',()=>submit([...chosen]));
 }else if(stage==='meses'){
  const choices:number[]=[];const dashboard=element('dl','','accounting-data'),turn=element('section');
  const render=()=>{
   const [income,cost,clients,staff,deliveries,stock]=managementMetrics(initial,choices);
   dashboard.replaceChildren(...[['Ingresos',soles(income*1000)],['Gastos',soles(cost*1000)],['Resultado',soles((income-cost)*1000)],['Clientes',clients+'/100'],['Bienestar',staff+'/100'],['Entregas puntuales',deliveries+' %'],['Inventario acumulado',stock+'/100']].flatMap(([k,v])=>[element('dt',k),element('dd',v)]));
   turn.replaceChildren();
   const month=months[choices.length];
   if(!month){turn.append(ui.button({label:'Guardar simulación',action:()=>submit(choices.map(String))},'mobile-primary'));return;}
   turn.append(element('h2',month.title));
   month.choices.forEach(([label,consequence],i)=>turn.append(ui.button({label,action:()=>{choices.push(i);feedback.textContent=consequence;render();}})));
  };
  panel.append(element('p','Tres meses ficticios. Las decisiones afectan varias áreas a la vez.'),dashboard,turn);
  add('Reiniciar los tres meses',()=>{choices.length=0;feedback.textContent='';render();});render();
 }else{
  for(const [,title,body] of deals)panel.append(element('h2',title),element('p',body));
  const choice=element('select'),evidence=element('select');
  choice.setAttribute('aria-label','Preferencia');evidence.setAttribute('aria-label','Evidencia que respalda la preferencia');
  choice.add(new Option('Elegir alternativa',''));evidence.add(new Option('Elegir evidencia',''));
  for(const [id,title] of deals)choice.add(new Option(title,id));
  for(const [id,title] of [['finanzas','Estado financiero'],['operaciones','Informe de operaciones'],['clima','Clima organizacional'],['comercial','Informe comercial'],['foda','Análisis FODA']])evidence.add(new Option(title,id));
  panel.append(choice,evidence);add('Guardar preferencia',()=>{if(choice.value&&evidence.value)submit([choice.value,evidence.value]);else feedback.textContent='Elige una alternativa y la evidencia que la respalda.';});
 }
 panel.append(feedback,ui.button({label:'Volver',action:back}));
}
