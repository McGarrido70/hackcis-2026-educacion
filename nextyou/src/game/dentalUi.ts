import {element,type MobileUi} from './mobileUi.ts';
import {graphicPreview} from './graphicUi.ts';
import {budget,cases,dentalCost,encounters,files,formats,groups,instruments,materials,matches,metrics,observationCategories,observations,recordCategories,structures,titles,toolCategories,toolStages,validDental,visuals} from './dental.ts';

const palette=['#59a9ae','#77bbba','#a68fc3','#7dacc7','#d79cae','#b993c8','#8abaaf'];
export function dentalArt(view:'arch'|'section'|'desk'|'clinic'|'digital',selected=-1,zoom=1,variant=0){
 const canvas=element('canvas','','river-art dental-art');canvas.width=160;canvas.height=90;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',view==='arch'?'Esquema de las dos arcadas dentales':view==='section'?'Corte anatómico esquemático':view==='desk'?'Ilustración del instrumental':view==='digital'?'Boceto de Historia Digital Horizonte':'Consultorio odontológico ilustrado');
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 r(0,0,160,90,'#d6ece7');
 ctx.translate(80,45);ctx.scale(zoom,zoom);ctx.translate(-80,-45);
 if(view==='arch'){
  for(const y of [19,58]){
   r(9,y-5,142,22,selected===32?'#e4ae83':'#d69caf');
   for(let i=0;i<16;i++){
    const x=12+i*9,dy=Math.floor(Math.abs(7.5-i)/3)*3;
    const row=y===19?0:16;
    const offset=Math.abs(7.5-i);
    const group=offset<2?0:offset<3?1:offset<5?2:3;
    r(x,y+dy,7,13,selected===row+i?'#aa783b':'#618a96');
    r(x+1,y+dy+1,5,10,selected===row+i?'#ffdf89':variant===group+1?palette[group]:'#fff3df');
   }
  }
 }else if(view==='section'){
  r(47,48,66,30,palette[6]);r(62,21,36,51,palette[5]);
  r(51,13,58,35,'#fff3df');r(57,16,46,29,palette[3]);
  r(67,28,26,35,'#df9ca6');r(73,36,14,27,'#b46c88');
  const regions=[[50,12,60,37],[61,47,38,26],[50,12,60,6],[57,19,46,8],[72,34,16,23],[62,56,5,17],[47,65,12,13]];
  const region=regions[selected];
  if(region){ctx.strokeStyle='#7d527d';ctx.lineWidth=2;ctx.strokeRect(region[0],region[1],region[2],region[3]);}
  if(variant===1)r(64,13,17,4,'#dbb86b');
  if(variant===2)r(100,21,7,7,'#a076a3');
  if(variant===3)r(52,18,8,9,'#7a9cb3');
  if(variant===4){r(17,22,12,24,'#fcf0d7');r(129,19,18,25,'#fcf0d7');}
 }else if(view==='desk'){
  r(12,15,136,61,'#86b2b8');r(16,19,128,53,'#e4f0df');
  instruments.forEach((_,i)=>{
   const x=23+(i%4)*30,y=29+Math.floor(i/4)*23,c=i===selected?'#a87645':palette[i];
   r(x,y,15,7,c);r(x+12,y+3,11,3,c);r(x+2,y+1,7,3,'#f8e7ca');
  });
 }else if(view==='clinic'){
  r(0,52,160,38,'#a7cbd2');r(16,11,37,27,'#789db5');r(19,14,31,21,'#c8e5dd');
  r(65,42,23,20,'#718bb2');r(77,56,40,12,'#80a5bb');r(92,68,9,10,'#667e9b');
  r(121,16,6,32,'#7c8fab');r(109,16,16,5,'#7c8fab');r(101,21,18,6,'#f6ebc9');
  r(24,51,33,17,'#668f9a');r(28,53,25,8,'#f9e7ca');
  if(variant===0||variant===2)for(const [x,y] of [[54,49],[130,52],[37,71]]){r(x,y-5,4,4,'#a66f5a');r(x,y-1,5,6,'#a28cc0');}
 }else{
  r(17,9,125,66,'#41627c');r(23,15,113,54,'#eef1da');r(69,75,23,7,'#6e97a9');
  for(let i=0;i<3;i++){r(30,22+i*14,24,9,palette[i]);r(62,23+i*14,65-i*9,3,'#709598');}
 }
 return canvas;
}

function dentalSelector(parent:HTMLElement,button:(label:string,action:()=>void)=>HTMLButtonElement,pickTeeth=false){
 const picture=element('div'),controls=element('div','','dental-tools'),detail=element('p');
 detail.setAttribute('role','status');
 let view:'arch'|'section'='arch',zoom=1,selected=-1,group=-1;
 const draw=()=>{
  const art=dentalArt(view,selected,zoom,group+1);
  if(view==='arch')art.addEventListener('click',event=>{
   const box=art.getBoundingClientRect();
   const x=((event.clientX-box.left)*160/box.width-80)/zoom+80;
   const y=((event.clientY-box.top)*90/box.height-45)/zoom+45;
   const col=Math.floor((x-12)/9);
   if(col>=0&&col<16&&y>=13&&y<=80)piece(col+(y>=49?16:0));
  });
  picture.replaceChildren(art);
 };
 const name=(piece:number)=>{
  const col=piece%16,side=col<8?'derecho':'izquierdo',position=Math.abs(7.5-col);
  return [position<2?'Incisivo':position<3?'Canino':position<5?'Premolar':'Molar',piece<16?'superior':'inferior',side].join(' ');
 };
 const piece=(i:number)=>{selected=i;group=-1;detail.textContent=name(i)+' · Pieza '+(i%16+1)+' de su arcada, desde la derecha del paciente.';draw();};
 const options=()=>{
  controls.replaceChildren();
  if(pickTeeth){
   for(let row=0;row<2;row++){
    const field=element('select');field.setAttribute('aria-label',row?'Arcada inferior':'Arcada superior');
    field.add(new Option(row?'Pieza de arcada inferior':'Pieza de arcada superior',''));
    for(let i=0;i<16;i++)field.add(new Option((i+1)+' · '+name(i+row*16),String(i+row*16)));
    field.addEventListener('change',()=>{if(field.value)piece(Number(field.value));});controls.append(field);
   }
  }else for(const [i,[label,body]] of (view==='arch'?groups:structures).entries())controls.append(button(label,()=>{
   selected=view==='section'?i:i===4?32:-1;group=view==='arch'&&i<4?i:-1;
   detail.textContent=label+' · '+body;draw();
  }));
 };
 if(!pickTeeth)parent.append(button('Alternar arcadas y corte',()=>{view=view==='arch'?'section':'arch';selected=-1;group=-1;detail.textContent='';options();draw();}));
 parent.append(button('Ampliar',()=>{zoom=Math.min(1.5,zoom+.15);draw();}),button('Reducir',()=>{zoom=Math.max(1,zoom-.15);draw();}),picture,controls,detail);
 options();draw();
}

export function dentalMaterial(values:string[]){
 const [format,title,visual,topic]=values;
 const card=element('article','','dental-material');
 card.append(element('p',format),element('h3',title),dentalArt(visual===visuals[0]?'arch':visual===visuals[1]?'digital':'clinic'),element('p',materials.find(([name])=>name===topic)?.[1]));
 if(format===formats[0])card.append(graphicPreview({},[
  {shape:'Título',x:50,y:32,size:18,color:'#1c525f',angle:0},
  {shape:'Subtítulo',x:50,y:67,size:16,color:'#53406a',angle:0}
 ],'Afiche',false,'#d6ece7',{Título:title,Subtítulo:topic}));
 if(format===formats[1])card.append(element('p','Cierre · Espacio para preguntas con Sofía.'));
 if(format===formats[2])card.append(element('p','Dinámica · Comparar preguntas en grupos y compartirlas con el equipo.'));
 return card;
}

export function dentalSummary(data:Record<string,string[]>){
 const section=element('section');
 section.append(element('p','Anatomía · '+(data.anatomia?.join(', ')||'Sin registro')),
  element('p','Instrumental · '+(data.instrumental?instruments.map(([name])=>name).join(', '):'Actividad opcional pendiente')),
  element('p','Registros · '+(data.odontograma?'Tres casos organizados':'Sin registro')+' · Laboratorio de observación '+(data.observaciones?'completado':'opcional')),
  element('p','Comunicación · '+(data.comunicacion?.map((value,i)=>encounters[i][Number(value)+1]).join(' · ')||'Sin registro')),
  element('p','Programa · '+(data.presupuesto?.join(', ')||'Sin asignación registrada')));
 if(data.prevencion)section.append(dentalMaterial(data.prevencion));
 return section;
}

export function dentalScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(answer:string[])=>void,back:()=>void,open:(stage:string)=>void){
 const labels:Record<string,string>={anatomia:'Anatomía dental',instrumental:'Mesa de instrumental',archivo:'Expedientes del centro',odontograma:'Odontograma educativo',observaciones:'Laboratorio de observación',comunicacion:'Conversaciones con pacientes',prevencion:'Material preventivo',presupuesto:'Presupuesto preventivo'};
 const panel=ui.screen(labels[stage],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const toolbar=element('nav','','dental-tools');toolbar.setAttribute('aria-label','Herramientas del laboratorio');
 const tabNames=['Anatomía','Instrumental','Observaciones','Registros','Prevención','Presupuesto'];
 toolStages.forEach((value,i)=>{
  const tab=button(tabNames[i],()=>open(value));tab.setAttribute('aria-pressed',String(stage===value));
  tab.disabled=value!==main&&!data[value]&&!['instrumental','observaciones','presupuesto'].includes(value);
  toolbar.append(tab);
 });
 panel.append(toolbar);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  field.add(new Option('Elige una opción',''));
  options.forEach(option=>field.add(new Option(option,option)));
  field.value=initial;row.append(field);parent.append(row);return field;
 };
 const classify=(parent:HTMLElement,rows:ReadonlyArray<readonly [string,number]>,options:string[],offset=0)=>rows.map(([label,answer],i)=>{
  const field=select(parent,label,options,options[Number(old[offset+i])]);
  field.addEventListener('change',()=>{status.textContent=field.value===options[answer]?'Categoría registrada.':'Revisa qué tipo de información describe esta tarjeta.';});return field;
 });
 let values=()=>[] as string[];
 if(stage==='anatomia'){
  dentalSelector(panel,button);
  const fields=matches.map(([label],i)=>select(panel,label,[...groups,...structures].map(([name])=>name),old[i]));
  values=()=>fields.map(field=>field.value);
 }else if(stage==='instrumental'){
  const table=element('div'),detail=element('p');table.append(dentalArt('desk'));
  panel.append(table,...instruments.map(([title,body],i)=>button(title,()=>{table.replaceChildren(dentalArt('desk',i));detail.textContent=title+' · '+body;})),detail);
  const fields=classify(panel,instruments.map(([name,,tag])=>[name,tag]),toolCategories);
  values=()=>fields.map(field=>String(toolCategories.indexOf(field.value)));
 }else if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  for(const [i,[name,body]] of files.entries())panel.append(button(name,()=>{
   if(i===4&&seen.size<4){status.textContent='Consulta los otros registros antes de abrir la carpeta del proyecto.';return;}
   seen.add(name);detail.replaceChildren(element('h3',name),element('p',body));
   status.textContent=seen.size===5?'Hallazgo · Proyecto preventivo pendiente':seen.size+' / 5 documentos';
  }));
  panel.append(detail);values=()=>[...seen];
 }else if(stage==='odontograma'){
  dentalSelector(panel,button,true);
  const fields=cases.flatMap(([person,...rows],i)=>{
   const group=element('fieldset');group.append(element('legend',person));panel.append(group);
   return classify(group,rows,recordCategories,i*3);
  });
  values=()=>fields.map(field=>String(recordCategories.indexOf(field.value)));
 }else if(stage==='observaciones'){
  const picture=element('div');let variant=0,zoom=1;
  const draw=()=>picture.replaceChildren(dentalArt('section',-1,zoom,variant));
  panel.append(picture,button('Ampliar',()=>{zoom=Math.min(1.5,zoom+.15);draw();}),button('Reducir',()=>{zoom=Math.max(1,zoom-.15);draw();}));
  observations.forEach(([label],i)=>panel.append(button('Ver · '+label,()=>{variant=i;draw();})));
  draw();
  const fields=classify(panel,observations,observationCategories);
  values=()=>fields.map(field=>String(observationCategories.indexOf(field.value)));
 }else if(stage==='comunicacion'){
  const answers:string[]=[],detail=element('div');let turn=0;
  const render=()=>{
   const [prompt,...options]=encounters[turn];
   detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+prompt));
   options.slice(0,3).forEach((label,i)=>detail.append(button(label,()=>{answers[turn]=String(i);status.textContent=options[i+3];advance.disabled=false;})));
  };
  const advance=button('Continuar',()=>{if(++turn===encounters.length){submit(answers);return;}status.textContent='';advance.disabled=true;render();});
  advance.disabled=true;render();panel.append(detail,status,advance,button('Volver',back));return;
 }else if(stage==='prevencion'){
  panel.append(element('p','Sofía y Valeria: Elige un mensaje revisado que permita a los vecinos informarse y hacer preguntas.'));
  const fields=[formats,titles,visuals,materials.map(([topic])=>topic)].map((choices,i)=>select(panel,['Formato','Título','Ilustración','Tema'][i],choices,old[i]??choices[0]));
  const preview=element('div');panel.append(preview);
  const draw=()=>preview.replaceChildren(dentalMaterial(fields.map(field=>field.value)));
  fields.forEach(field=>field.addEventListener('change',draw));draw();values=()=>fields.map(field=>field.value);
 }else if(stage==='presupuesto'){
  const picks=[...old],summary=element('section');summary.setAttribute('aria-live','polite');
  const controls=budget.map(([name,price])=>button(name,()=>{
   const i=picks.indexOf(name);
   if(i>=0)picks.splice(i,1);else if(dentalCost(picks)+price<=100)picks.push(name);
   draw();
  }));
  const draw=()=>{
   const total=dentalCost(picks);
   controls.forEach((control,i)=>{
    const [name,price]=budget[i],selected=picks.includes(name);
    control.textContent=(selected?'✓ ':'')+name+' · '+price+' u.';control.setAttribute('aria-pressed',String(selected));control.disabled=!selected&&total+price>100;
   });
   summary.replaceChildren(element('h3',total+' / 100 unidades'),...metrics.map((name,i)=>element('p',name+' · '+(budget.some(([label,,tags])=>picks.includes(label)&&tags.some(tag=>tag===i))?'Recurso asignado':'Sin recurso asignado'))));
  };
  panel.append(element('p','Presupuesto ficticio · Los indicadores describen prioridades del ejercicio.'),summary,...controls);
  draw();values=()=>picks;
 }
 panel.append(status,button('Guardar',()=>{
  const answer=values();
  if(validDental(stage,answer))submit(answer);
  else status.textContent='Revisa las selecciones y vuelve a intentarlo.';
 }),button('Volver',back));
}
