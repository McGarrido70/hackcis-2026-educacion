import {element,type MobileUi} from './mobileUi.ts';
import {budget,carts,colors,conversations,cost,deliver,docs,extras,furniture,handoff,hygiene,instruments,inventory,materials,minutes,needs,notice,recordStates,referrals,requests,roles,shelves,situations,stock,tasks,validCare} from './care.ts';

const defaultRoom=['Menta','Cama','','Almohada','Ropa de cama','Cortina','','Mesa auxiliar','','','','Comunicación','','','','',''];
const symbols=['▰','▣','▥','▧','◆','▤','▨','■','✉','□'];
function roomGrid(data=defaultRoom,click?:(i:number)=>void){
 const grid=element('div','','care-room');
 grid.dataset.palette=data[0];
 grid.setAttribute('aria-label','Plano virtual de la habitación 07');
 for(let i=0;i<16;i++){
  const name=data[i+1],aisle=i%4===1;
  const cell=click&&!aisle?element('button'):element('span');
  cell.textContent=name?symbols[furniture.indexOf(name)]:aisle?'│':'·';
  cell.title=name||(aisle?'Pasillo libre':'Espacio libre');
  cell.setAttribute('aria-label','Casilla '+(i+1)+' · '+cell.title);
  if(aisle)cell.className='care-aisle';
  if(name)cell.classList.add('care-furnished');
  if(cell instanceof HTMLButtonElement){cell.type='button';cell.onclick=()=>click?.(i);}
  grid.append(cell);
 }
 return grid;
}
export function careSummary(data:Record<string,string[]>){
 const box=element('section');
 const room=data.habitacion??defaultRoom;
 box.append(element('h3','HABITACIÓN 07'),roomGrid([data.personalizar?.[0]??room[0],...room.slice(1)]),
  element('p','Materiales · '+(data.materiales?.length??0)+' · Solicitudes clasificadas · '+(data.necesidades?.length??0)+' · Coordinaciones · '+(data.coordinacion?.length??0)),
  element('p','Turno · '+minutes(data.turno??[])+' / 60 minutos virtuales · Registros de relevo · '+(data.relevo?.length??0)),
  element('p','Entregas de almacén · '+(data.almacen?.length??0)+' · Preferencias de la habitación · '+(data.personalizar?.join(', ')||'Configuración básica')));
 return box;
}
export function careScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={materiales:'Almacén de materiales',carrito:'Carrito asistencial',habitacion:'Prepara la habitación 07',bioseguridad:'Bioseguridad conceptual',archivo:'Registros de los turnos',necesidades:'Necesidades de los pacientes',turno:'Organiza el turno',instrumentos:'Mesa de observación',atencion:'Atención humanizada',relevo:'Entrega entre turnos',almacen:'Inventario asistencial',personalizar:'Personaliza la habitación 07',coordinacion:'Coordina con el equipo'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen care-screen'),status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas asistenciales');
 for(const [id,label] of [['necesidades','Pacientes'],['materiales','Materiales'],['habitacion','Habitaciones'],['turno','Actividades'],['relevo','Registros'],['coordinacion','Coordinación'],...extras.filter(x=>x!=='coordinacion').map(x=>[x,titles[x]])]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');field.add(new Option('Selecciona',''));
  options.forEach(value=>field.add(new Option(value,value)));field.value=initial;row.append(field);parent.append(row);return field;
 };
 const choices=(parent:HTMLElement,options:readonly string[],initial:string[],changed:()=>void)=>{
  const picked=new Set(initial);
  for(const value of options){
   const control=button(value,()=>{
    if(!picked.delete(value))picked.add(value);
    control.setAttribute('aria-pressed',String(picked.has(value)));changed();
   });
   control.setAttribute('aria-pressed',String(picked.has(value)));parent.append(control);
  }
  return picked;
 };
 let answer=()=>[] as string[];
 if(stage==='materiales'){
  const detail=element('p'),shelf=element('section');
  materials.forEach(([label,group],i)=>shelf.append(button(symbols[i%symbols.length]+' '+label,()=>{
   detail.textContent=label+' · '+['Protección del personal según indicaciones','Higiene del entorno','Apoyo a la comodidad','Registro general de observaciones','Organización de materiales','Uso por profesionales responsables'][group];
  })));
  panel.append(shelf,detail);
  const fields=materials.map(([label],i)=>select(panel,label,shelves,old[i]));
  fields.forEach(field=>field.addEventListener('change',()=>{status.textContent=shelves.map(s=>s+' '+fields.filter(x=>x.value===s).length).join(' · ');}));
  answer=()=>fields.map(x=>x.value);
 }else if(stage==='carrito'){
  const options=[...new Set(carts.flatMap(row=>row.slice(1)))],picked=carts.map(([label],i)=>{
   const area=element('fieldset');area.append(element('legend',label));panel.append(area);
   const result=element('p');
   const chosen=choices(area,options,old[i]?.split('|')??[],()=>{result.textContent=chosen.size+' materiales en el compartimento · Revisa la solicitud antes de entregar.';});
   area.append(result);return chosen;
  });
  answer=()=>picked.map(set=>[...set].sort().join('|'));
 }else if(stage==='habitacion'){
  const layout=old.length?[...old]:[colors[0],...Array(16).fill('')],view=element('div'),items=element('p');
  let selected='Cama';
  const draw=()=>{view.replaceChildren(roomGrid(layout,i=>{
   if(layout[i+1]===selected||!selected)layout[i+1]='';
   else{const previous=layout.indexOf(selected,1);if(previous>=0)layout[previous]='';layout[i+1]=selected;}
   draw();
  }));items.textContent='Seleccionado · '+(selected||'Retirar')+' · Colocados: '+layout.slice(1).filter(Boolean).join(', ');};
  const palette=select(panel,'Color',colors,layout[0]);
  palette.addEventListener('change',()=>{layout[0]=palette.value;draw();});
  panel.append(element('p','Mantén libre el pasillo. Coloca cama, almohada, ropa de cama, cortina y un elemento de comunicación.'),view,items,
   ...furniture.map(label=>button(label,()=>{selected=label;draw();})),button('Retirar objeto',()=>{selected='';draw();}),
   button('Cargar ejemplo editable',()=>{layout.splice(1,16,...defaultRoom.slice(1));draw();}));
  draw();answer=()=>layout;
 }else if(stage==='bioseguridad'){
  panel.append(element('p','Higiene de manos · Protección personal · Organización · Identificación · Privacidad · Avisos al equipo · Indicaciones institucionales.'));
  const fields=hygiene.map(([label,...options],i)=>select(panel,label,options,old[i]));answer=()=>fields.map(x=>x.value);
 }else if(stage==='archivo'){
  const read=new Set<string>(),view=element('article');
  for(const [label,body] of docs)panel.append(button(label,()=>{read.add(label);view.replaceChildren(element('h3',label),element('p',body));}));
  panel.append(view);
  const conclusion=select(panel,'¿Qué faltó transmitir?',['La preferencia de comunicación y la coordinación del acompañamiento','El número de la habitación']);
  answer=()=>conclusion.selectedIndex===1?docs.flatMap(([label])=>read.has(label)?[label]:[]):[];
 }else if(stage==='necesidades'||stage==='coordinacion'){
  const rows=stage==='necesidades'?situations:referrals,options=stage==='necesidades'?needs:roles;
  const fields=rows.map(([label],i)=>{
   const card=element('fieldset');card.append(element('legend',label));panel.append(card);
   return choices(card,options,old[i]?.split('|')??[],()=>{status.textContent=stage==='necesidades'?'Si corresponde una evaluación clínica, comunícalo de inmediato al profesional responsable.':'Coordina bajo supervisión según las funciones de la institución.';});
  });
  answer=()=>fields.map(set=>options.filter(x=>set.has(x)).join('|'));
 }else if(stage==='turno'){
  const picked=old.slice(1),table=element('ol'),action=element('div');
  let notified=old[0]===notice;
  const alert=button('Comunicar de inmediato a Elena',()=>{notified=true;status.textContent='Elena recibe la observación para evaluación. El aviso utiliza 0 minutos.';draw();});
  const buttons=tasks.map(([label,time,place])=>button(label+' · '+time+' min · '+place,()=>{
   if(minutes(picked)+time<=60&&!picked.includes(label))picked.push(label);
   draw();
  }));
  const draw=()=>{
   alert.disabled=notified;
   buttons.forEach((b,i)=>{b.disabled=!notified||picked.includes(tasks[i][0])||minutes(picked)+tasks[i][1]>60;});
   action.textContent=minutes(picked)+' / 60 minutos · '+picked.length+' actividades planificadas · '+(tasks.length-picked.length)+' pendientes · '+(notified?'Aviso entregado a Elena':'Aviso pendiente');
   table.replaceChildren(...picked.map((label,i)=>{
    const row=element('li',label);row.append(button('Quitar '+label,()=>{picked.splice(i,1);draw();}));
    if(i)row.append(button('Subir '+label,()=>{[picked[i-1],picked[i]]=[picked[i],picked[i-1]];draw();}));
    return row;
   }));
  };
  panel.append(element('p','Habitaciones 05, 06, 07 y 08 · Estación de enfermería. El turno usa minutos ficticios. Hay una observación que Elena debe recibir antes de organizar las tareas.'),
   alert,action,table,...buttons);draw();answer=()=>notified?[notice,...picked]:[];
 }else if(stage==='instrumentos'){
  const fields=instruments.map(([label],i)=>select(panel,label,instruments.map(x=>x[1]),old[i]));
  fields.push(select(panel,'Registro sin revisar',['Comunicar a Elena','Completar con una suposición'],old[5]));
  answer=()=>fields.map(x=>x.value);
 }else if(stage==='atencion'){
  const picked:string[]=[],card=element('section');let i=0;
  const draw=()=>{
   const [label,...options]=conversations[i];card.replaceChildren(element('h3',(i+1)+' / 3 · '+label));
   options.slice(0,3).forEach((text,n)=>card.append(button(text,()=>{picked[i]=String(n);status.textContent=options[n+3];next.disabled=false;})));
  };
  const next=button('Continuar',()=>{if(++i===conversations.length){submit(picked);return;}status.textContent='';next.disabled=true;draw();});
  next.disabled=true;draw();panel.append(card,status,next,button('Volver',back));return;
 }else if(stage==='relevo'){
  panel.append(element('p','Usa los registros y el plan guardado. Verifica la autorización antes de informar a un acompañante.'));
  const fields=handoff(data.turno??[]).map(([label],i)=>select(panel,label,recordStates,old[i]));answer=()=>fields.map(x=>x.value);
 }else if(stage==='almacen'){
  let ids=[...old];const shelf=element('section'),history=element('ol');
  const controls=requests.map(([room,material,count],i)=>button('Entregar '+count+' · '+stock[material][0]+' · Habitación '+room,()=>{
   ids=deliver(ids,String(i));draw();
  }));
  const draw=()=>{
   const available=inventory(ids);
   shelf.replaceChildren(...stock.map(([name],i)=>element('p',name+' · '+available[i]+(available[i]<=10?' · Revisar reposición':''))));
   history.replaceChildren(...ids.map(id=>{const [room,material,count]=requests[Number(id)];return element('li','Habitación '+room+' · '+count+' '+stock[material][0]);}));
   controls.forEach((b,i)=>{b.disabled=ids.includes(String(i));});
  };
  panel.append(shelf,...controls,element('h3','Historial de entregas'),history);draw();answer=()=>ids;
 }else if(stage==='personalizar'){
  const [color,...current]=old;
  const palette=select(panel,'Color',colors,color??colors[0]),summary=element('section');
  const picked=new Set(current),buttons=budget.map(([name,price])=>button(name,()=>{if(!picked.delete(name)&&cost([...picked])+price<=100)picked.add(name);draw();}));
  const draw=()=>{
   const amount=cost([...picked]);
   buttons.forEach((b,i)=>{const [name,price]=budget[i];b.textContent=(picked.has(name)?'✓ ':'')+name+' · '+price;b.disabled=!picked.has(name)&&amount+price>100;b.setAttribute('aria-pressed',String(picked.has(name)));});
   summary.replaceChildren(roomGrid([palette.value,...(data.habitacion??defaultRoom).slice(1)]),element('p',amount+' / 100 unidades · '+([...picked].join(', ')||'Sin mejoras adicionales')));
  };
  palette.addEventListener('change',draw);panel.append(...buttons,summary);draw();answer=()=>[palette.value,...picked];
 }
 if(main!==''||stage!=='habitacion')panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(validCare(stage,values,data))submit(values);else status.textContent='Completa la actividad y revisa la información disponible.';
 }));
 panel.append(button('Volver',back));
}
