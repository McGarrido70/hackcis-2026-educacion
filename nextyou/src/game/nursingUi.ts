import {element,type MobileUi} from './mobileUi.ts';
import {budget,budgetMetrics,care,careLinks,categories,education,environment,findings,handoff,handoffCategories,minutes,needs,patients,records,roomMetrics,slots,spent,validNursing} from './nursing.ts';

export function nursingArt(view:number,picks:string[]=[]){
 const canvas=element('canvas','','river-art');canvas.width=160;canvas.height=80;
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label',view===0?'Centro Médico Horizonte al amanecer':'Estación y habitación del Centro Médico Horizonte');
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 if(view===0){
  rect(0,0,160,80,'#91b6d2');rect(0,44,160,36,'#e7c6a5');rect(106,13,17,17,'#ffe3a3');
  rect(16,24,125,49,'#406680');rect(19,27,119,43,'#e3eee7');
  for(let i=0;i<7;i++){rect(25+i*16,35,10,10,'#77aab5');rect(25+i*16,51,10,8,'#b3d7d1');}
  rect(72,52,19,18,'#366981');rect(77,54,4,6,'#bee1dc');rect(84,54,4,6,'#bee1dc');
  rect(0,71,160,9,'#619084');
 }else{
  rect(0,0,160,80,picks.includes(environment[0][0])?'#f9edcd':'#d5e8e2');rect(0,53,160,27,'#9fbfc1');
  rect(14,13,28,23,'#547a91');rect(17,16,22,17,'#b2d9df');rect(27,16,2,17,'#eef8ee');
  rect(115,10,15,14,'#577c85');rect(117,12,11,10,'#fff2d5');
  const hand=view===2?7:view===3?2:5;
  rect(122,14,1,5,'#415976');rect(122,18,hand,1,'#415976');
  rect(24,47,65,15,'#597987');rect(25,45,62,11,'#d6e9e4');rect(31,42,17,8,'#fff3df');
  rect(49,46,36,9,'#69b2b2');rect(24,57,4,10,'#597987');rect(85,57,4,10,'#597987');
  rect(105,41,39,15,'#6d8f9e');rect(108,39,33,7,'#d5b58e');
  for(let i=0;i<3;i++){
   rect(110+i*9,40,7,5,'#fff5e1');rect(111+i*9,41,view===2&&i===1?1:4,1,'#6997a1');
  }
  if(picks.includes(environment[4][0])){rect(96,59,10,11,'#376e7b');rect(96,66,14,4,'#65a29b');}
  if(picks.includes(environment[6][0]))rect(93,25,4,25,'#9d8ab6');
  if(picks.includes(environment[2][0]))rect(36,71,105,2,'#e9f5e8');
  if(picks.includes(environment[1][0]))rect(108,49,10,5,'#d9ad81');
  if(picks.includes(environment[3][0]))rect(54,23,12,6,'#3b8f83');
  if(picks.includes(environment[5][0]))rect(134,36,6,4,'#fff4c6');
 }
 return canvas;
}

export function nursingScreen(ui:MobileUi,stage:string,old:string[],submit:(answer:string[])=>void,back:()=>void){
 const titles:Record<string,string>={valoracion:'Valoración integral',registros:'Los registros incompletos',plan:'Plan supervisado de cuidados',turno:'Tablero del turno',comunicacion:'Informe del cambio de turno',educacion:'Educación para la salud',entorno:'Entorno de cuidado',presupuesto:'Recursos para el próximo turno'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  field.add(new Option('Selecciona',''));
  for(const option of options)field.add(new Option(option,option));
  field.value=initial;row.append(field);parent.append(row);return field;
 };
 const checks=(parent:HTMLElement,options:readonly string[],selected:()=>boolean[],refresh:()=>void)=>{
  return options.map((label,i)=>{
   const row=element('label',label,'case-board-row'),field=element('input');field.type='checkbox';
   field.checked=!!selected()[i];field.addEventListener('change',refresh);
   row.prepend(field);parent.append(row);return field;
  });
 };
 const metrics=(parent:HTMLElement,names:readonly string[],active:(i:number)=>boolean)=>{
  parent.replaceChildren(...names.map((name,i)=>element('p',name+' · '+(active(i)?'Contemplado en el ejercicio':'Pendiente de incluir'))));
 };
 let values=()=>[] as string[];
 let beforeSave=()=>true;
 if(stage==='valoracion'||stage==='plan'){
  const plan=stage==='plan';
  panel.append(element('p',plan?'Elena supervisa estas actividades. Asigna al menos dos acciones por persona.':'Elena: Cada persona puede comunicar necesidades de varias categorías. Relaciona al menos dos con cada observación.'));
  const summary=element('section');
  const fields:HTMLInputElement[][]=[];
  patients.forEach(([name,room,observation,question],i)=>{
   const group=element('fieldset');group.append(element('legend',name+' · Habitación '+room),element('p',observation),element('p',question),
    element('small',['Revisar con Elena qué información debe aclararse.','Verificar con el equipo qué explicación fue validada.','Consultar con Elena cómo registrar y revisar el entorno.','Confirmar con Daniel si autoriza una conversación familiar.'][i]));
   fields.push(checks(group,plan?care:categories,()=> (plan?care:categories).map((_,n)=>old[i]?.split(',').includes(String(n))),()=>{
    const selected=fields[i].flatMap((input,n)=>input.checked?[n]:[]);
    status.textContent=selected.some(n=>!(plan?careLinks:needs)[i].includes(n))?'Revisa la relación con lo que '+name+' comunicó.':'Selección actualizada para '+name+'.';
    if(plan)update();
   }));
   panel.append(group);
  });
  values=()=>fields.map(row=>row.flatMap((input,n)=>input.checked?[n]:[]).join(','));
  const update=()=>{
   const used=values().flatMap(row=>row.split(','));
   metrics(summary,['Continuidad de cuidados','Comunicación','Bienestar','Organización','Coordinación profesional'],i=>[[6,7],[0,4],[3],[1,7],[2,5]][i].some(n=>used.includes(String(n))));
  };
  if(plan){panel.append(summary);update();}
 }else if(stage==='registros'){
  const read=new Set<number>(),detail=element('article');
  records.forEach(([title,body],i)=>panel.append(button(title,()=>{
   read.add(i);detail.replaceChildren(element('h3',title),element('p',body));
   status.textContent=read.size+' / 5 fichas consultadas';
  })));
  panel.append(detail);
  const fields=findings.map(([name,...options],i)=>{
   panel.append(element('p','Entrevista · '+patients[i][2]));
   return select(panel,'Hallazgo de '+name,options);
  });
  values=()=>fields.map(field=>field.value);
  beforeSave=()=>{if(read.size===records.length)return true;status.textContent='Consulta las cinco fichas.';return false;};
 }else if(stage==='turno'){
  panel.append(element('p','Organiza 60 minutos virtuales. Habitaciones 101–104, estación, registro, coordinación y acompañamiento familiar.'));
  const schedule=old.slice(1),timeline=element('ol'),clock=element('p');
  let notified=old[0]==='Avisado a Elena';
  const alert=button('Comunicar de inmediato a Elena',()=>{
   notified=true;alert.disabled=true;status.textContent='Elena recibió el aviso y asume la valoración. El aviso no consume minutos del ejercicio.';update();
  });
  alert.disabled=notified;
  panel.append(element('p','Durante el turno, Isabel pide que un profesional valore un cambio que acaba de notar.'),alert,clock,timeline);
  const buttons=slots.map(([name,cost,place])=>button(name+' · '+cost+' min · '+place,()=>{
   if(minutes(schedule)+cost<=60)schedule.push(name);
   update();
  }));
  const update=()=>{
   clock.textContent=minutes(schedule)+' / 60 minutos · '+(schedule.includes(slots[3][0])?'Actualización de registros prevista':'Actualización de registros pendiente');
   buttons.forEach((control,i)=>{control.disabled=!notified||schedule.includes(slots[i][0])||minutes(schedule)+slots[i][1]>60;});
   timeline.replaceChildren(...schedule.map((name,i)=>{
    const row=element('li',name);
    row.append(button('Quitar '+name,()=>{schedule.splice(i,1);update();}));return row;
   }));
  };
  panel.append(...buttons);update();values=()=>notified?['Avisado a Elena',...schedule]:[];
 }else if(stage==='comunicacion'){
  panel.append(element('p','Camila: Distingue qué sabemos, quién lo comunicó y qué debe verificar el siguiente equipo.'));
  const rows=handoff.map(([label],i)=>{
   const group=element('fieldset'),[category,verify]=old[i]?.split(':')??[];
   group.append(element('legend',label));panel.append(group);
   const type=select(group,'Categoría',handoffCategories,category===undefined?'':handoffCategories[Number(category)]);
   const [review]=checks(group,['Necesita verificación profesional'],()=>[verify==='true'],()=>{});
   return {type,review};
  });
  values=()=>rows.map(({type,review})=>handoffCategories.indexOf(type.value)+':'+review.checked);
  beforeSave=()=>{
   if(!validNursing(stage,values())){status.textContent='Revisa especialmente las tarjetas de material validado y autorización familiar.';return false;}
   const report=rows.map(({type},i)=>type.value+' · '+handoff[i][0]).sort((a,b)=>handoffCategories.indexOf(a.split(' · ')[0])-handoffCategories.indexOf(b.split(' · ')[0]));
   if(confirm.textContent==='Guardar informe')return true;
   preview.replaceChildren(element('h3','Informe para el relevo'),...report.map(line=>element('p',line)));
   confirm.textContent='Guardar informe';return false;
  };
  panel.addEventListener('change',()=>{preview.replaceChildren();confirm.textContent='Revisar informe';});
 }else if(stage==='educacion'){
  const choices:string[]=[],detail=element('section');let turn=0;
  const show=()=>{
   const [question,...options]=education[turn];
   detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+question));
   options.slice(0,3).forEach((option,i)=>detail.append(button(option,()=>{
    choices[turn]=String(i);status.textContent=options[i+3];advance.disabled=false;
   })));
  };
  const advance=button('Continuar',()=>{
   turn++;
   if(turn===education.length){submit(choices);return;}
   advance.disabled=true;status.textContent='';show();
  });
  advance.disabled=true;show();panel.append(detail,status,advance,button('Volver',back));return;
 }else{
  const picks=[...old],summary=element('section'),art=element('div');
  summary.setAttribute('aria-live','polite');
  const budgetStage=stage==='presupuesto';
  const options=budgetStage?budget.map(([name,cost,tags])=>({name,cost,tags})):environment.map(([name,tags])=>({name,cost:0,tags}));
  const controls=options.map(({name,cost})=>button(name,()=>{
   const i=picks.indexOf(name);
   if(i>=0)picks.splice(i,1);else if(spent(picks)+cost<=100)picks.push(name);
   update();
  }));
  const update=()=>{
   const total=spent(picks);
   controls.forEach((control,i)=>{
    const {name,cost}=options[i],selected=picks.includes(name);
    control.disabled=!selected&&total+cost>100;
    control.textContent=(selected?'✓ ':'')+name+(budgetStage?' · '+cost:'');
    control.setAttribute('aria-pressed',String(selected));
   });
   metrics(summary,budgetStage?budgetMetrics:roomMetrics,i=>options.some(({name,tags})=>picks.includes(name)&&tags.some(tag=>tag===i)));
   if(budgetStage)summary.prepend(element('h3',total+' / 100 unidades'));
   else art.replaceChildren(nursingArt(1,picks));
  };
  panel.append(element('p',budgetStage?'Usa el presupuesto ficticio para apoyar el trabajo del próximo equipo. Los indicadores muestran prioridades del ejercicio.':'Organiza el espacio para facilitar la comodidad, la comunicación y la privacidad.'),art,...controls,summary);
  update();values=()=>picks;
 }
 const preview=element('section');
 const confirm=button(stage==='comunicacion'?'Revisar informe':'Guardar y volver',()=>{
  if(!beforeSave())return;
  const answer=values();
  if(validNursing(stage,answer))submit(answer);
  else status.textContent=stage==='turno'?'Comunica la situación a Elena y asigna al menos una actividad.':'Revisa las opciones para completar la actividad.';
 });
 panel.append(preview,status,confirm,button('Volver',back));
}
