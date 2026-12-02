import {element,type MobileUi} from './mobileUi.ts';
import {dataGraph} from './dataScienceUi.ts';
import {automationValid,boxes,budget,chain,components,decodeGrid,defaultGrid,docs,extras,functions,problems,quality,ruleTasks,safety,scenarios,sensorReading,sensors,signalTasks,simulate,stations,total,validGrid} from './automation.ts';
type Button=(label:string,action:()=>void)=>HTMLButtonElement;
const glyphs=['→','▬','◇','↗','?','✓','▤','▣','■'];
const stationColors=['#bceb92','#66848e','#6bb7c7','#efb95d','#e99969','#77cbaa','#a991bc','#8ba5d1','#b0d486'];
export function factoryGrid(entries:string[],demo=false){
 const view=element('div','','auto-grid auto-preview');
 const byCell=new Map(decodeGrid(entries).map(([id,cell])=>[cell,id]));
 for(let i=0;i<64;i++){
  const id=byCell.get(i),tile=element('span',id===undefined?'':glyphs[id]);
  if(id!==undefined){tile.style.color=stationColors[id];tile.setAttribute('title',stations[id]);}
  view.append(tile);
 }
 if(demo&&validGrid(entries)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const parcel=element('span','','auto-parcel'),path=decodeGrid(entries).filter(([id])=>id!==6&&id!==7).map(([,cell])=>({left:(cell%8*12.5+6.25)+'%',top:(Math.floor(cell/8)*12.5+6.25)+'%'}));
  view.append(parcel);parcel.animate(path,{duration:1400,iterations:2,fill:'forwards'});
 }
 return view;
}
export function factorySummary(data:Record<string,string[]>){
 const summary=element('section'),grid=data.fabrica??defaultGrid;
 const tests=scenarios.map((_,i)=>simulate(i,data.reglas??[],grid));
 summary.append(element('p','Componentes reconocidos · '+(data.componentes?.length??0)+' · Reglas · '+(data.reglas?.length??0)+' · Estaciones · '+grid.length),
  element('p','Pruebas ejecutadas · '+(data.produccion?.length??0)+' · Inconsistencias revisadas · '+(data.diagnostico?.length??0)),
  ...scenarios.map((name,i)=>element('p',name+' · '+(data.produccion?tests[i].correct+' correctas / '+tests[i].input+' ingresadas · '+tests[i].pending+' en revisión':'Pendiente'))),
  factoryGrid(grid,true));
 if(data.centro)summary.append(element('p','Centro · '+data.centro[0]+' · '+data.centro[1]));
 return summary;
}
export function automationScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={componentes:'Mesa de componentes',sensores:'Laboratorio de sensores',proceso:'Entradas, procesamiento y salidas',reglas:'Reglas de clasificación',archivo:'Documentación de Nova',fabrica:'Construye tu fábrica',produccion:'Prueba la producción',monitoreo:'Panel de monitoreo',diagnostico:'Diagnóstico de inconsistencias',calidad:'Control de calidad',seguridad:'Decisiones de seguridad',presupuesto:'Plan de modernización',centro:'Personaliza el centro'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen auto-screen'),status=element('p');status.setAttribute('role','status');
 const button:Button=(label,action)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas de Planta Nova');
 for(const [id,label] of [['componentes','Componentes'],['sensores','Sensores'],['fabrica','Procesos'],['reglas','Reglas'],['monitoreo','Monitoreo'],['produccion','Pruebas'],['presupuesto','Presupuesto'],['centro','Centro']]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');field.add(new Option('Selecciona',''));
  options.forEach(value=>field.add(new Option(value,value)));field.value=initial;row.append(field);parent.append(row);return field;
 };
 let answer=()=>[] as string[];
 if(stage==='componentes'){
  const shelf=element('div','','data-map'),detail=element('p');
  components.forEach((name,i)=>shelf.append(button(glyphs[i%9]+' · '+name,()=>{
   detail.textContent=name+' · '+functions[i]+'. En el ejercicio, '+['observa las cajas.','distingue etiquetas de color.','informa una condición ficticia.','distingue posiciones.','elige una categoría.','representa la decisión.','mueve un símbolo.','actualiza los totales.','señala una revisión.','permite cambiar de ciclo.'][i];
  })));
  panel.append(shelf,detail);
  const fields=components.map((name,i)=>select(panel,name,functions,old[i]));answer=()=>fields.map(field=>field.value);
 }else if(stage==='sensores'){
  const product=select(panel,'Caja',boxes.map(b=>b.color),boxes[0].color),detail=element('p');
  product.options[0].disabled=true;
  sensors.forEach((name,i)=>panel.append(button(name,()=>{detail.textContent=name+' · '+sensorReading(product.selectedIndex-1,i);})));
  panel.append(detail,element('p','Una lectura de color puede ser insuficiente. Las cajas sin etiqueta quedan pendientes.'));
  const fields=['Distinguir cajas por color','Saber si hay una caja','Verificar etiqueta y tamaño antes de asignar categoría'].map((label,i)=>select(panel,label,[...sensors,'Identificación + tamaño'],old[i]));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='proceso'){
  const flow=element('div','','data-map');flow.append(...chain.map(label=>element('span',label,'data-active')));
  const fields=signalTasks.map((label,i)=>select(panel,label,chain,old[i]));
  panel.append(flow,button('Mostrar recorrido',()=>{
   flow.replaceChildren(...chain.map(label=>element('span',label+' · '+fields.filter(field=>field.value===label).length,'data-active')));
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)flow.animate([{opacity:.45},{opacity:1}],{duration:450});
  }));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='reglas'){
  const fields=ruleTasks.map(([label,...options],i)=>select(panel,label,options,old[i]===undefined?'':options[Number(old[i])]));
  const out=element('div'),encode=()=>fields.map((field,i)=>String(ruleTasks[i].slice(1).indexOf(field.value)));
  const counters=[0,0,0];
  panel.append(button('Probar reglas',()=>{
   if(!automationValid(stage,encode(),data)){status.textContent='Selecciona los cuatro bloques.';return;}
   const runs=scenarios.map((_,i)=>simulate(i,encode(),data.fabrica??defaultGrid));
   runs.forEach((result,i)=>{counters[i]+=result.recorded;});
   out.replaceChildren(...runs.map((r,i)=>element('p',scenarios[i]+' · '+r.correct+' correctas · '+r.pending+' en revisión · '+r.incorrect+' incorrectas · '+counters[i]+' registros acumulados')));
  }),button('Reiniciar',()=>{fields.forEach(field=>{field.value='';});counters.fill(0);out.replaceChildren();}),out);
  answer=encode;
 }else if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  docs.forEach(([title,body])=>panel.append(button(title,()=>{seen.add(title);detail.replaceChildren(element('h3',title),element('p',body));})));
  panel.append(detail);
  const compare=select(panel,'¿Qué documentos cambian los nombres?',['Tabla anterior y tabla actual','Solo el informe de sensores']);
  answer=()=>compare.value==='Tabla anterior y tabla actual'?docs.flatMap(([title])=>seen.has(title)?[title]:[]):[];
 }else if(stage==='fabrica'){
  let entries=[...old],picked=0,moving=-1;const undo:string[][]=[];
  const tools=element('div','','dental-tools'),grid=element('div','','auto-grid'),demo=element('section');
  const palette=stations.map((name,i)=>button(glyphs[i]+' '+name,()=>{picked=i;moving=-1;draw();}));
  tools.append(...palette,button('Mover estación',()=>{picked=-1;moving=-1;draw();}),button('Eliminar',()=>{picked=-2;moving=-1;draw();}));
  const mutate=(next:string[])=>{undo.push(entries);entries=next;moving=-1;draw();};
  const draw=()=>{
   palette.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===picked)));
   const pairs=decodeGrid(entries);
   grid.replaceChildren(...Array.from({length:64},(_,cell)=>{
    const index=pairs.findIndex(([,position])=>position===cell),station=pairs[index]?.[0];
    const control=button(index<0?'·':glyphs[station],()=>{
     if(picked===-1){
      if(index>=0){moving=index;status.textContent='Elige una celda libre para mover '+stations[station];}
      else if(moving>=0)mutate(entries.map((value,n)=>n===moving?pairs[n][0]+':'+cell:value));
      return;
     }
     if(picked===-2){if(index>=0)mutate(entries.filter((_,i)=>i!==index));return;}
     if(index>=0)return;
     mutate([...entries,picked+':'+cell]);
    });
    control.setAttribute('aria-label','Celda '+(cell+1)+(index<0?' vacía':' · '+stations[station]));
    if(index>=0)control.style.color=stationColors[station];
    return control;
   }));
   status.textContent=entries.length+' piezas · '+(validGrid(entries)?'Recorrido coherente':'Une las celdas contiguas en orden');
  };
  panel.append(element('p','Coloca Entrada → Identificación → Clasificación → Revisión → Calidad → Salida. Usa celdas contiguas y añade cinta entre etapas si lo necesitas.'),
   tools,grid,button('Deshacer',()=>{const previous=undo.pop();if(previous){entries=previous;moving=-1;draw();}}),
   button('Reiniciar tablero',()=>mutate([])),button('Cargar ejemplo editable',()=>mutate([...defaultGrid])),
   button('Ampliar o reducir',()=>grid.classList.toggle('auto-wide')),button('Probar un lote',()=>{
    const result=simulate(0,data.reglas??[],entries);
    demo.replaceChildren(factoryGrid(entries,true),element('p',result.input+' ingresadas · '+result.identified+' identificadas · '+result.correct+' correctas · '+result.pending+' pendientes · '+result.incorrect+' errores'));
   }),demo);
  draw();answer=()=>entries;
 }else if(stage==='produccion'||stage==='monitoreo'){
  const runs=scenarios.map((_,i)=>simulate(i,data.reglas??[],data.fabrica??[])),seen=new Set<string>(),detail=element('section');
  const show=(index:number)=>{
   seen.add(scenarios[index]);
   const r=runs[index];
   detail.replaceChildren(element('h3',scenarios[index]),element('p',r.input+' ingresadas · '+r.identified+' identificadas · '+r.correct+' correctas · '+r.pending+' pendientes · '+r.incorrect+' errores · '+r.recorded+' registros'),
    element('p','Tasa correcta · '+r.rate.toFixed(1)+' % · Estado · '+(validGrid(data.fabrica??[])?'Estaciones conectadas en la prueba':'Recorrido pendiente')),
    stage==='produccion'?factoryGrid(data.fabrica??[],true):dataGraph('Barras',r.categories.map((value,i)=>[i+1,value]),{axes:'Destino / cajas',labels:true}),
    element('p','Fruta / Papelería / Hogar / Reserva · '+r.categories.join(' / ')));
   if(stage==='monitoreo')detail.append(dataGraph('Líneas',runs.map((run,i)=>[i+1,run.rate]),{axes:'Ciclo / porcentaje correcto',labels:true}));
  };
  scenarios.forEach((name,i)=>panel.append(button(name,()=>show(i))));
  panel.append(detail,element('p','Enviar cajas sin datos a revisión es una decisión válida.'),button('Revisar reglas',()=>open('reglas')));
  answer=()=>scenarios.filter(name=>seen.has(name));
 }else if(stage==='diagnostico'){
  const fields=problems.map(([label,origin,solution],i)=>{
   panel.append(element('p',label+' · Evidencia: '+origin));
   const field=select(panel,'Propuesta',[solution,'Mantener resultado anterior'],old[i]);
   field.addEventListener('change',()=>{status.textContent=field.value===solution?'Antes: '+origin+'. Después: '+solution+'.':'La diferencia continúa en la vista de prueba.';});return field;
  });
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='calidad'){
  const cards=quality.map((row,i)=>{
   const area=element('fieldset'),[state,reason]=old[i]?.split('|')??[];
   area.append(element('legend',row.id),element('p','Esperada '+row.expected+' · Registrada '+row.registered));panel.append(area);
   return [select(area,'Estado',['Conforme','Pendiente de revisión','Inconsistencia detectada'],state),select(area,'Evidencia',['Falta información','Coincide con la categoría','La categoría difiere'],reason)];
  });
  answer=()=>cards.map(row=>row.map(field=>field.value).join('|'));
  const update=()=>{
   const completed=answer().filter(v=>!v.startsWith('|')&&!v.endsWith('|')).length;
   status.textContent=completed+' / 10 justificadas · '+cards.filter(([field])=>field.value==='Conforme').length+' conformes · '+cards.filter(([field])=>field.value==='Inconsistencia detectada').length+' inconsistencias señaladas';
  };
  cards.flat().forEach(field=>field.addEventListener('change',update));update();
 }else if(stage==='seguridad'){
  const fields=safety.map(([label,...options],i)=>select(panel,label,options,old[i]===undefined?'':options[Number(old[i])]));
  fields.forEach(field=>field.addEventListener('change',()=>{status.textContent=field.selectedIndex===3?'La estación permanece pendiente de autorización.':'La revisión se comunica al equipo responsable.';}));
  answer=()=>fields.map((field,i)=>String(safety[i].slice(1).indexOf(field.value)));
 }else if(stage==='presupuesto'){
  const chosen=new Set(old),summary=element('section');
  const metrics=['Organización','Supervisión','Calidad','Integración','Prevención','Preparación del personal'];
  const buttons=budget.map(([name,cost])=>button(name,()=>{if(!chosen.delete(name)&&total([...chosen])+cost<=100)chosen.add(name);draw();}));
  const draw=()=>{
   const spent=total([...chosen]);
   buttons.forEach((b,i)=>{
    const [name,price]=budget[i],active=chosen.has(name);b.textContent=(active?'✓ ':'')+name+' · '+price;b.setAttribute('aria-pressed',String(active));b.disabled=!active&&spent+price>100;
   });
   summary.replaceChildren(element('p',spent+' / 100 unidades'),...metrics.map((name,i)=>element('p',name+' · '+(chosen.has(budget[[5,2,4,1,6,3][i]][0])?'Contemplada':'Pendiente'))),element('p','Las autorizaciones y comprobaciones siguen siendo requisitos del ejercicio.'));
  };
  panel.append(...buttons,summary);draw();answer=()=>[...chosen];
 }else if(stage==='centro'){
  const row=element('label','Nombre','case-board-row'),name=element('input');name.maxLength=32;name.value=old[0]??'Planta Nova';row.append(name);panel.append(row);
  const color=select(panel,'Color de identificación',['Ámbar','Esmeralda','Azul'],old[1]??'Ámbar'),view=element('section');
  const designs=old.length?old.slice(2):Array(3).fill((data.fabrica??defaultGrid).join(','));
  let current=0;
  const draw=()=>{
   view.replaceChildren(element('h3',name.value+' · Diseño '+(current+1)),factoryGrid(designs[current].split(',')));
   view.style.borderColor=({Ámbar:'#ecb65d',Esmeralda:'#75d0a2',Azul:'#76a4dc'} as Record<string,string>)[color.value]??'#ecb65d';
  };
  panel.append(...designs.map((_,i)=>button('Diseño '+(i+1),()=>{current=i;draw();})),
   button('Guardar recorrido actual en este diseño',()=>{designs[current]=(data.fabrica??defaultGrid).join(',');draw();}),view);
  name.addEventListener('input',draw);color.addEventListener('change',draw);draw();
  answer=()=>[name.value.trim(),color.value,...designs];
 }
 if(stage==='produccion'&&main==='')panel.append(status,button('Volver',back));
 else panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(automationValid(stage,values,data))submit(values);else status.textContent='Completa la actividad y revisa las selecciones.';
 }),button('Volver',back));
}
