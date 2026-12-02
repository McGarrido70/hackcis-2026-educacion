import {element,type MobileUi} from './mobileUi.ts';
import {capacity,cloudModels,cloudNeeds,copies,cost,devices,diagnostics,diagnosticTools,docs,edge,events,extras,functions,institutions,loadCycle,reachable,ready,resources,scenarios,security,services,topologies,validCloud,verified} from './cloud.ts';

type Button=(label:string,action:()=>void)=>HTMLButtonElement;
export function networkArt(names:string[],links:string[],active:number[]=[],zoom=1,disabled=-1){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 240 112');svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Diagrama de '+names.map((name,i)=>(i+1)+' '+name).join(', '));
 svg.classList.add('cloud-diagram');
 const group=document.createElementNS(ns,'g');group.setAttribute('transform','translate(120 56) scale('+zoom+') translate(-120 -56)');svg.append(group);
 const points=names.map((_,i)=>[36+i%4*56,Math.floor(i/4)*44+32]);
 for(const link of links){
  const [a,b]=link.split(':').map(Number),[x,y]=points[a],[ex,ey]=points[b];
  const path=document.createElementNS(ns,'path'),d='M '+x+' '+y+' L '+ex+' '+ey;
  const valid=a!==disabled&&b!==disabled&&active.includes(a)&&active.includes(b);
  path.setAttribute('d',d);path.setAttribute('stroke',valid?'#73e3bd':'#ecaa66');path.setAttribute('stroke-width','3');group.append(path);
  if(valid&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const dot=document.createElementNS(ns,'rect'),move=document.createElementNS(ns,'animateMotion');
   dot.setAttribute('width','4');dot.setAttribute('height','4');dot.setAttribute('fill','#fff1b6');
   move.setAttribute('path',d);move.setAttribute('dur','1.8s');move.setAttribute('repeatCount','2');dot.append(move);group.append(dot);
  }
 }
 for(const [i,[x,y]] of points.entries()){
  const node=document.createElementNS(ns,'rect'),label=document.createElementNS(ns,'text');
  node.setAttribute('x',String(x-11));node.setAttribute('y',String(y-9));node.setAttribute('width','22');node.setAttribute('height','18');
  node.setAttribute('fill',i===disabled?'#895962':active.includes(i)?'#387e82':'#4d5f93');
  label.setAttribute('x',String(x));label.setAttribute('y',String(y+4));label.setAttribute('text-anchor','middle');label.setAttribute('fill','#fff4de');label.setAttribute('font-size','10');
  label.textContent=String(i+1);group.append(node,label);
 }
 return svg;
}
export function cloudSummary(data:Record<string,string[]>){
 const box=element('section'),picks=data.centro?.map(Number)??[],verifiedPlaces=data.ciudad?.flatMap((v,i)=>v==='Verificado'?[i]:[])??[];
 box.append(networkArt(institutions,institutions.slice(0,7).map((_,i)=>edge(i,7)),verifiedPlaces),
  element('p','Dispositivos · '+(data.dispositivos?.length??0)+' · Enlaces diseñados · '+Math.max(0,(data.red?.length??1)-1)),
  element('p','Infraestructura · '+(picks.map(i=>resources[i][0]).join(', ')||'Pendiente')+' · '+cost(picks)+' unidades'),
  element('p','Capacidad · '+capacity(picks)+' solicitudes/ciclo · Pruebas de demanda · '+(data.carga?.join(', ')||'Pendientes')),
  element('p','Servicios verificados · '+verifiedPlaces.length+' / 8 · '+verifiedPlaces.map(i=>institutions[i]).join(', ')));
 return box;
}
export function cloudScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={dispositivos:'Mesa de dispositivos',red:'Constructor de redes',topologias:'Laboratorio de topologías',diagnostico:'Diagnóstico de conectividad',archivo:'Repositorio técnico',nube:'Modelos de nube',centro:'Centro de datos virtual',carga:'Simulador de carga',disponibilidad:'Disponibilidad y continuidad',monitoreo:'Centro de monitoreo',copias:'Copias y recuperación',seguridad:'Seguridad de infraestructura',ciudad:'Reconecta Ciudad Horizonte'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen cloud-screen'),status=element('p');
 status.setAttribute('role','status');
 const button:Button=(label,action)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas Atlas');
 for(const [id,label] of [['dispositivos','Dispositivos'],['red','Red'],['centro','Nube'],['monitoreo','Monitoreo'],['carga','Pruebas'],['ciudad','Resultados'],['topologias','Topologías'],['copias','Copias'],['seguridad','Seguridad']]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[],picks=data.centro?.map(Number)??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  field.add(new Option('Selecciona',''));options.forEach(v=>field.add(new Option(v,v)));
  field.value=initial;row.append(field);parent.append(row);return field;
 };
 let values=()=>[] as string[],zoom=1;
 const zoomControls=(draw:()=>void)=>{
  const bar=element('div','','dental-tools');
  bar.append(button('Ampliar',()=>{zoom=Math.min(1.25,zoom+.125);draw();}),button('Reducir',()=>{zoom=Math.max(1,zoom-.125);draw();}));
  panel.append(bar);
 };
 if(stage==='dispositivos'){
  const shelf=element('div','','data-map'),detail=element('p');
  const examples=['Unir dos oficinas ficticias','Conectar las estaciones del aula','Incorporar una tableta al ejercicio','Mostrar un catálogo local','Consultar el tablero','Abrir Mercado Digital','Conservar copias de ejemplo','Revisar reglas autorizadas'];
  devices.forEach((name,i)=>shelf.append(button((i+1)+'. '+name,()=>{detail.textContent=name+' · '+functions[i]+' · Ejemplo: '+examples[i]+'.';})));
  panel.append(networkArt(devices,[]),shelf,detail);
  const fields=devices.map((name,i)=>select(panel,name,functions,old[i]));values=()=>fields.map(field=>field.value);
 }else if(stage==='red'){
  const scenario=select(panel,'Escenario',scenarios.map(row=>row[0]),scenarios[Number(old[0]??0)][0]);
  scenario.options[0].disabled=true;
  let links=old.slice(1),selected=-1,placed=new Set(old.length?[0,1,2,3,4,5]:[]);
  const grid=element('div'),diagram=element('div'),list=element('div');
  const draw=()=>{
   const names=scenarios[scenario.selectedIndex-1].slice(1);
   const connected=[...reachable(links,0)].filter(n=>placed.has(n));
   diagram.replaceChildren(networkArt(names,links,connected,zoom));
   grid.replaceChildren(...names.map((name,i)=>{
    const control=button((placed.has(i)?'✓ ':'')+(i+1)+'. '+name,()=>{
     if(!placed.has(i)){placed.add(i);status.textContent=name+' colocado. Vuelve a pulsarlo para conectar.';}
     else if(selected===i)selected=-1;
     else if(selected<0)selected=i;
     else{const link=edge(i,selected);if(!links.includes(link))links.push(link);selected=-1;}
     draw();
    });
    control.setAttribute('aria-pressed',String(selected===i));return control;
   }));
   list.replaceChildren(element('p',placed.size+' colocados · '+connected.length+' alcanzables desde el primer dispositivo · '+Math.max(0,6-connected.length)+' pendientes'),
    ...links.map(link=>button('Quitar '+link.split(':').map(n=>names[Number(n)]).join(' ↔ '),()=>{links=links.filter(value=>value!==link);draw();})));
  };
  scenario.addEventListener('change',()=>{links=[];selected=-1;placed=new Set();draw();});
  panel.append(element('p','Pulsa para colocar cada dispositivo. Selecciona dos dispositivos colocados para unirlos.'),diagram,grid,list);zoomControls(draw);draw();
  values=()=>[String(scenario.selectedIndex-1),...links];
 }else if(stage==='topologias'){
  const names=['Estrella','Bus','Anillo','Malla'],topology=select(panel,'Topología',names,old[0]??names[0]),diagram=element('div');
  topology.options[0].disabled=true;
  const labels=['Centro o medio','Equipo A','Equipo B','Equipo C','Equipo D'];
  let disabled=-1;
  const draw=()=>{
   const links=topologies[topology.value as keyof typeof topologies];
   const start=disabled===0?1:0;
   diagram.replaceChildren(networkArt(labels,links,[...reachable(links,start,disabled)],zoom,disabled),
    element('p',topology.value==='Bus'?'El nodo 1 representa el medio común. Una interrupción en él divide la comunicación.':topology.value==='Estrella'?'El nodo central organiza las rutas y su caída afecta a los extremos.':'Algunos trayectos pueden continuar por rutas alternativas.'),
    element('p','Alcanzables desde el nodo '+(start+1)+' · '+reachable(links,start,disabled).size));
  };
  topology.addEventListener('change',draw);
  panel.append(diagram,button('Alternar interrupción del nodo 1',()=>{disabled=disabled===0?-1:0;draw();}));zoomControls(draw);draw();
  const reason=select(panel,'Criterio para elegir en una oficina pequeña',['Mantenimiento y dependencias','Todas funcionan igual'],old[1]);
  values=()=>[topology.value,reason.value];
 }else if(stage==='diagnostico'){
  const tools=diagnostics.map(([title,expected,note],i)=>{
   const area=element('article');area.append(element('h3',title));panel.append(area);
   const field=select(area,'Comprobación',diagnosticTools,old[i]),result=element('p');area.append(result);
   field.addEventListener('change',()=>{result.textContent=field.value===expected?note:'Esta comprobación deja abierta la causa. Prueba otra fuente.';});return field;
  });
  values=()=>tools.map(field=>field.value);
 }else if(stage==='archivo'){
  const read=new Set<string>(),detail=element('article');
  docs.forEach(([title,body],i)=>panel.append(button(title,()=>{
   read.add(title);detail.replaceChildren(element('h3',title),element('p',body));
   if(i===0||i===4)detail.append(networkArt(['Usuarios','Aplicación','Archivo'],i===0?['0:1','1:2']:['0:1'],i===0?[0,1,2]:[0,1]));
   if(i===4)detail.append(element('p','El enlace aplicación → archivo aún falta por validar en el diagrama actualizado.'));
  })));
  panel.append(detail);values=()=>docs.flatMap(([title])=>read.has(title)?[title]:[]);
 }else if(stage==='nube'){
  panel.append(element('p','IaaS ofrece infraestructura virtual. PaaS proporciona un entorno administrado para aplicaciones. SaaS ofrece una aplicación lista para utilizar. Las responsabilidades dependen del servicio.'));
  const fields=cloudNeeds.map((name,i)=>select(panel,name,cloudModels,old[i]));values=()=>fields.map(field=>field.value);
 }else if(stage==='centro'){
  const selected=old.map(Number),summary=element('section');
  const controls=resources.map(([name,price,rate,detail],i)=>button(name,()=>{
   const index=selected.indexOf(i);if(index>=0)selected.splice(index,1);else if(cost(selected)+price<=100)selected.push(i);draw();
  }));
  const draw=()=>{
   controls.forEach((control,i)=>{
    const [name,price,rate,detail]=resources[i],active=selected.includes(i);
    control.textContent=(active?'✓ ':'')+name+' · '+price+' u. · '+(rate?rate+' solicitudes/ciclo · ':'')+detail;
    control.disabled=!active&&cost(selected)+price>100;control.setAttribute('aria-pressed',String(active));
   });
   const names=selected.map(i=>resources[i][0]);
   summary.replaceChildren(element('h3',cost(selected)+' / 100 unidades'),
    element('p','Capacidad efectiva '+capacity(selected)+' solicitudes/ciclo · Recuperación '+(selected.includes(5)?'prevista':'pendiente')+' · Monitoreo '+(selected.includes(4)?'previsto':'pendiente')),
    element('p',ready(selected)?'Dependencias esenciales contempladas. Quedan las pruebas por servicio.':'Para verificar servicios necesitas cómputo, datos, conectividad, monitoreo y copias verificadas.'),
    networkArt(names,[],names.map((_,i)=>i)));
  };
  panel.append(...controls,summary);draw();values=()=>selected.map(String);
 }else if(stage==='carga'||stage==='disponibilidad'){
  const load=stage==='carga',choices=load?['20','60','120']:events.slice(1),seen=new Set<string>(),detail=element('section');
  panel.append(element('p','Escalar verticalmente amplía un recurso. Añadir otro recurso solo aumenta la capacidad si el distribuidor y las dependencias compartidas la sostienen. Las copias de seguridad permiten recuperar datos.'));
  for(const option of choices)panel.append(button(load?option+' solicitudes por ciclo':option,()=>{
   seen.add(option);const demand=load?Number(option):option==='Demanda alta'?120:60;
   const result=loadCycle(picks,demand,load?'Normal':option);
   detail.replaceChildren(element('h3',result.available?'Servicio disponible en el ejercicio':'Servicio temporalmente afectado'),
    element('p','Recibidas '+demand+' · Procesadas '+result.processed+' · Pendientes '+result.pending+' · Utilización '+result.utilization+' %'),
    element('p','Capacidad efectiva '+result.available+' · Máquinas '+picks.filter(i=>i<2).length+' · Copias '+(picks.includes(5)?'incluidas':'pendientes')));
  }));
  panel.append(detail,button('Modificar centro de datos',()=>open('centro')));
  values=()=>choices.filter(option=>seen.has(option));
 }else if(stage==='monitoreo'){
  const event=select(panel,'Acontecimiento',events,'Normal'),server=select(panel,'Servidor',['Todos','Básica','Ampliada'],'Todos');
  const institution=select(panel,'Institución',['Todas',...institutions],'Todas'),app=select(panel,'Aplicación',['Todas','Mercado Digital','Servicios institucionales'],'Todas');
  const service=select(panel,'Servicio',['Todos',...services],'Todos'),period=select(panel,'Periodo',['Ciclo actual','Ciclo anterior'],'Ciclo actual');
  const detail=element('section');
  const draw=()=>{
   const relevant=institutions.flatMap((name,i)=>(institution.value==='Todas'||institution.value===name)&&(service.value==='Todos'||service.value===services[i])&&
    (app.value==='Todas'||(i===0)===(app.value==='Mercado Digital'))?[i]:[]);
   const filtered=picks.filter(i=>i>1||server.value==='Todos'||i===Number(server.value==='Ampliada'));
   const applied=period.value==='Ciclo anterior'?'Normal':event.value,demand=relevant.length?(applied==='Demanda alta'?120:60):0;
   const r=loadCycle(filtered,demand,applied),available=relevant.filter(i=>verified(filtered,i)&&r.available>0);
   detail.replaceChildren(element('p','Procesamiento '+r.utilization+' % · Memoria virtual '+Math.round(r.utilization*.68)+' % · Procesadas '+r.processed+' · Pendientes '+r.pending),
    element('p','Capacidad de almacenamiento del ejercicio · '+(filtered.includes(3)?'140 unidades':'sin elemento de archivos')+' · Tiempo virtual '+(r.available?1+Math.ceil(r.pending/20)+' ciclos':'pendiente')),
    element('p','Conexión '+(filtered.includes(7)?'contemplada':'pendiente')+' · Servicios '+available.length+' / '+relevant.length+' · Alertas '+Number(r.pending>0)),
    networkArt(institutions,institutions.slice(0,7).map((_,i)=>edge(i,7)),available));
  };
  [event,server,institution,app,service,period].forEach(field=>field.addEventListener('change',draw));panel.append(detail);draw();
  const options=['Investigar capacidad','Revisar recursos alternativos','Confirmar dependencias'];
  const answers=['Demanda alta','Máquina fuera','Mantenimiento'].map((label,i)=>select(panel,label,options,old[i]));
  values=()=>answers.map(field=>field.value);
 }else if(stage==='copias'){
  const seen=new Set<string>(),detail=element('section'),choice=select(panel,'Propuesta de recuperación',copies.map(row=>row[0]),old[0]);
  copies.forEach(([title,time,body])=>panel.append(button(title,()=>{
   seen.add(title);detail.replaceChildren(element('h3',title+' · '+time),element('p',body),element('p','Original conservado como referencia.'));
  })));
  panel.append(detail,button('Simular recuperación',()=>{
   status.textContent=choice.value==='Verificada'?'Copia verificada disponible en el entorno ficticio. Originales intactos.':'Caso pendiente: se suspende la recuperación hasta comprobar la copia.';
  }));values=()=>seen.size===3?[choice.value]:[];
 }else if(stage==='seguridad'){
  const fields=security.map(([label,...options],i)=>select(panel,label,options,old[i]===undefined?'':options[Number(old[i])]));
  values=()=>fields.map((field,i)=>String(security[i].slice(1).indexOf(field.value)));
 }else if(stage==='ciudad'){
  const results=institutions.map((_,i)=>old[i]??'Pendiente de revisión'),map=element('div');
  const draw=()=>map.replaceChildren(networkArt(institutions,institutions.slice(0,7).map((_,i)=>edge(i,7)),results.flatMap((value,i)=>value==='Verificado'?[i]:[]),zoom),
   ...results.map((state,i)=>element('p',institutions[i]+' · '+services[i]+' · '+state)));
  const check=(i:number)=>{
   results[i]=verified(picks,i)?'Verificado':'En pruebas';
   status.textContent=institutions[i]+' · '+(results[i]==='Verificado'?'Comprobación registrada':'Revisa capacidad, acceso a datos y requisitos de recuperación.');
   draw();
  };
  panel.append(map,button('Comprobar los ocho servicios',()=>{
   institutions.forEach((_,i)=>{results[i]=verified(picks,i)?'Verificado':'En pruebas';});
   status.textContent=results.filter(state=>state==='Verificado').length+' servicios verificados. Los demás siguen en pruebas.';draw();
  }));
  institutions.forEach((name,i)=>panel.append(button('Comprobar '+name,()=>check(i))));zoomControls(draw);draw();
  values=()=>results;
 }
 panel.append(status,button('Guardar',()=>{
  const answer=values();
  if(validCloud(stage,answer,data))submit(answer);else status.textContent='Completa las comprobaciones antes de guardar.';
 }),button('Volver',back));
}
