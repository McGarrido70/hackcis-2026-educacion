import {element,type MobileUi} from './mobileUi.ts';
import {assembly,budget,cards,categories,dimensions,indicators,interviews,needs,places,projects,records,resources,total,validSocial} from './social.ts';

export function neighborhoodArt(selected:number[]=[],focus=-1){
 const canvas=element('canvas','','river-art');canvas.width=165;canvas.height=105;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Mapa pixel art de Nueva Esperanza');
 const ctx=canvas.getContext('2d');
 if(!ctx)return canvas;
 const rect=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 rect('#85ac78',0,0,165,105);
 for(const y of [35,70]){rect('#93786d',0,y,165,7);rect('#e5cdae',0,y+2,165,2);}
 for(const x of [57,92])rect('#b69985',x,0,5,105);
 for(let i=0;i<24;i++)rect('#497964',(i*37)%160,(i*19)%103,5,4);
 if(selected.length>1){
  ctx.strokeStyle='#273a63';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(places[selected[0]][2],places[selected[0]][3]);
  for(const n of selected.slice(1)){ctx.lineTo(places[n][2],places[n][3]);ctx.moveTo(places[selected[0]][2],places[selected[0]][3]);}
  ctx.stroke();
 }
 places.forEach(([,,x,y],i)=>{
  rect('#3c505a',x-9,y-6,19,16);rect('#f4d69e',x-8,y-4,17,12);
  rect(selected.includes(i)||i===focus?'#ffe286':i%2?'#ae6556':'#23776b',x-10,y-8,21,5);
  ctx.fillStyle='#24384c';ctx.font='bold 9px monospace';ctx.fillText(String(i+1),x-3,y+6);
 });
 for(const [x,y,c] of [[16,38,'#377386'],[82,74,'#a45c56'],[141,39,'#595479']] as const){
  rect('#774e3b',x,y-2,2,2);rect(c,x,y,2,3);rect('#373852',x,y+3,2,1);
 }
 return canvas;
}

export function socialScreen(ui:MobileUi,stage:string,stored:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,portraits:()=>HTMLElement){
 const titles:Record<string,string>={entrevista:'Entrevista social',archivo:'Archivo comunitario',mapa:'Mapa de Nueva Esperanza',diagnostico:'Diagnóstico participativo',proyecto:'Diseña una intervención',presupuesto:'Presupuesto comunitario',asamblea:'Asamblea vecinal',evaluacion:'Evalúa el proyecto'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const select=(parent:HTMLElement,label:string,options:readonly string[])=>{
  const row=element('label',label,'case-board-row'),input=element('select');
  input.add(new Option('Elige una opción',''));
  for(const option of options)input.add(new Option(option,option));
  row.append(input);parent.append(row);return input;
 };
 let values=()=>[] as string[];
 let finish='Guardar y volver';
 let afterValidation=(answer:string[])=>submit(answer);
 if(stage==='entrevista'||stage==='asamblea'){
  const answers:string[]=[];
  const scenes=stage==='entrevista'?interviews:assembly;
  if(stage==='asamblea'){
   const [name,objective,participants,first,second,partner,resource,indicator]=stored.proyecto;
   const plan=projects.find(p=>p.name===name);
   panel.append(portraits(),element('h3',name),element('p',plan?.evidence),element('p',objective),
    element('p','Participantes · '+participants),element('p','Actividades · '+first+' y '+second),
    element('p','Colaboración · Centro Comunitario Nueva Esperanza y '+partner),
    element('p','Recursos · '+resource),element('p','Seguimiento · '+indicator),
    element('p','Presupuesto · '+total(stored.presupuesto)+' / 100 · '+(stored.presupuesto.join(', ')||'Sin asignaciones')));
  }else panel.append(element('p','Mariana: Escucha lo que cada persona quiera compartir. También queremos conocer sus propuestas.'));
  const detail=element('section');let turn=0;
  const render=()=>{
   const [prompt,...options]=scenes[turn];
   detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+prompt));
   options.slice(0,3).forEach((label,i)=>detail.append(button(label,()=>{
    answers[turn]=String(i);status.textContent=options[i+3];advance.disabled=false;
   })));
  };
  const advance=button('Siguiente situación',()=>{
   turn++;
   if(turn===scenes.length){submit(answers);return;}
   status.textContent='';advance.disabled=true;
   if(turn===2)advance.textContent='Guardar respuestas';
   render();
  });
  advance.disabled=true;render();panel.append(detail,status,advance,button('Volver',back));return;
 }
 if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  records.forEach(([title,body],i)=>panel.append(button(title,()=>{
   if(i===4&&seen.size<4){status.textContent='Contrasta primero los otros cuatro registros.';return;}
   seen.add(title);detail.replaceChildren(element('h3',title),element('p',body));
   if(i===4&&!matchMedia('(prefers-reduced-motion: reduce)').matches)detail.animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:280});
   status.textContent=i===4?'Nueva evidencia · Propuesta comunitaria olvidada':seen.size+' / 5 documentos revisados';
  })));
  panel.append(detail);values=()=>[...seen];
 }else if(stage==='mapa'){
  const need=select(panel,'Necesidad',needs.map(([name])=>name));
  need.options[0].disabled=true;need.selectedIndex=1;
  const links=needs.map(()=>new Set<number>());
  const map=element('div'),description=element('p'),locations=element('div');
  let focus=0;
  const current=()=>links[need.selectedIndex-1];
  const link=button('Vincular ubicación',()=>{
   const allowed:readonly number[]=needs[need.selectedIndex-1][1];
   if(!allowed.includes(focus)){status.textContent='Busca una ubicación con recursos adecuados a esta necesidad.';return;}
   if(current().has(focus))current().delete(focus);else current().add(focus);
   refresh();
  });
  const refresh=()=>{
   const art=neighborhoodArt([...current()],focus);
   art.addEventListener('click',event=>{
    const bounds=art.getBoundingClientRect();
    const x=(event.clientX-bounds.left)*art.width/bounds.width;
    const y=(event.clientY-bounds.top)*art.height/bounds.height;
    const location=places.findIndex(([,,px,py])=>Math.abs(x-px)<=11&&Math.abs(y-py)<=11);
    if(location>=0){focus=location;refresh();}
   });
   map.replaceChildren(art);
   description.textContent=places[focus][0]+' · '+places[focus][1];
   link.textContent=current().has(focus)?'Quitar vínculo':'Vincular ubicación';
   status.textContent='Vínculos · '+([...current()].map(i=>places[i][0]).join(', ')||'Elige dos recursos para esta necesidad.');
  };
  need.addEventListener('change',refresh);
  places.forEach(([name],i)=>locations.append(button((i+1)+'. '+name,()=>{focus=i;refresh();})));
  panel.append(map,description,locations,link);refresh();
  values=()=>links.map(set=>[...set].join(','));
 }else if(stage==='diagnostico'){
  const fields=cards.map(([label,category,why])=>{
   const input=select(panel,label,categories),feedback=element('small');
   panel.append(feedback);
   input.addEventListener('change',()=>{feedback.textContent=input.value===categories[category]?why:'Revisa la categoría. '+why;});
   return input;
  });
  values=()=>fields.map(field=>String(categories.indexOf(field.value)));
 }else if(stage==='proyecto'){
  const chosen=select(panel,'Proyecto prioritario',projects.map(project=>project.name));
  const editor=element('section');panel.append(editor);
  let fields:HTMLSelectElement[]=[];
  chosen.addEventListener('change',()=>{
   editor.replaceChildren();fields=[];
   const p=projects.find(project=>project.name===chosen.value);
   if(!p)return;
   editor.append(element('p',p.evidence),element('p','Propuesta vecinal · Horarios flexibles, apoyo cercano y coordinación.'));
   fields=[select(editor,'Objetivo principal',[p.objective]),select(editor,'Participantes',p.participants),
    select(editor,'Primera actividad',p.activities),select(editor,'Segunda actividad',p.activities),
    select(editor,'Institución colaboradora',p.partners.map(i=>places[i][0])),
    select(editor,'Recursos necesarios',resources),select(editor,'Indicador de seguimiento',[p.outcome])];
  });
  values=()=>[chosen.value,...fields.map(field=>field.value)];
 }else if(stage==='presupuesto'){
  const picks:string[]=[];
  const summary=element('section');summary.setAttribute('aria-live','polite');
  const actions=budget.map(([name,cost])=>button(name,()=>{
   const i=picks.indexOf(name);
   if(i>=0)picks.splice(i,1);else if(total(picks)+cost<=100)picks.push(name);
   refresh();
  }));
  const refresh=()=>{
   const spent=total(picks);
   actions.forEach((action,i)=>{
    const [name,cost]=budget[i],selected=picks.includes(name);
    action.textContent=(selected?'✓ ':'')+name+' · '+cost;
    action.setAttribute('aria-pressed',String(selected));action.disabled=!selected&&spent+cost>100;
   });
   summary.replaceChildren(element('h3',spent+' / 100 unidades'),...dimensions.map((label,i)=>{
    const coverage=budget.filter(([name,,tags])=>picks.includes(name)&&tags.some(tag=>tag===i)).length;
    return element('p',label+' · '+(coverage===0?'Sin apoyo asignado':coverage===1?'Un apoyo asignado':'Varios apoyos asignados'));
   }));
  };
  panel.append(element('p','Mariana: Acordemos prioridades con el barrio. El tablero muestra apoyos asignados en el ejercicio.'),summary,...actions);
  refresh();values=()=>picks;
 }else if(stage==='evaluacion'){
  const project=projects.find(p=>p.name===stored.proyecto?.[0]);
  if(!project){panel.append(button('Volver',back));return;}
  panel.append(element('p',project.name),element('p','Contar actividades ayuda a saber qué se hizo. Los cambios duraderos requieren más tiempo y dependen también de otras iniciativas.'));
  const fields=indicators.map((options,i)=>select(panel,['Ejecución','Resultados','Impacto a largo plazo'][i],options));
  values=()=>fields.map(field=>field.value);finish='Consultar resultados ficticios';
  const output=element('section');panel.append(output);
  let reviewed=false;
  afterValidation=answer=>{
   if(reviewed){submit(answer);return;}
   output.replaceChildren(element('h3','Tablero de seguimiento · Datos ficticios'),element('p','Avances · '+project.advance),
    element('p','Dificultades · '+project.difficulty),element('p',project.voice),
    element('p','Recomendación · '+(answer[1]===project.outcome?'Mantén este indicador y contrástalo en próximas asambleas.':'Considera medir también: '+project.outcome+'.')));
   reviewed=true;confirm.textContent='Guardar y volver';
  };
  fields.forEach(field=>field.addEventListener('change',()=>{reviewed=false;output.replaceChildren();confirm.textContent=finish;}));
 }
 const confirm=button(finish,()=>{
  const answer=values();
  if(validSocial(stage,answer,stored)){status.textContent='';afterValidation(answer);}
  else status.textContent=stage==='mapa'?'Vincula al menos dos recursos con cada una de las seis necesidades.':'Completa o revisa las selecciones de esta actividad.';
 });
 panel.append(status,confirm,button('Volver',back));
}
