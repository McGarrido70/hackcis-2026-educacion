import { element,type MobileUi } from './mobileUi.ts';
import { gridEditor } from './gridEditor.ts';
import * as l from './logistics.ts';
type Data=Record<string,string[]>;
const titles:Record<string,string>={cadena:'Cadena de suministro',recepcion:'Recepción',almacen:'Almacén',clasificar:'Clasificación',inventario:'Inventario',abc:'Clasificación ABC',expediente:'Expediente HZ-027',pedidos:'Pedidos',etiquetas:'Etiquetas y trazabilidad',rutas:'Rutas',flota:'Vehículos',jornada:'Entregas',jornada2:'Jornada sin Camión Nova',jornada3:'Jornada con pedidos nuevos',resultados:'Resultados',devoluciones:'Devoluciones',reposicion:'Reposición',mejora:'Plan de mejora',problemas:'Decisiones logísticas'};
const colors=['#da8a3d','#4e8d96','#aa7450','#44766f','#a39352','#297a67','#516c92','#475663','#885f7e','#977559'];
const tileData=l.warehouse.map((name,i)=>({id:name,name,symbol:name.slice(0,2),color:colors[i]}));
export function routeMap(panel:HTMLElement,trips:number[][],animate=false){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('role','img');svg.setAttribute('aria-label','Ciudad Horizonte y rutas de distribución');svg.classList.add('logistics-map');
 const make=(tag:string,attrs:Record<string,string>)=>{
  const node=document.createElementNS(svg.namespaceURI,tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  svg.append(node);return node;
 };
 const path=(route:number[])=>route.map(i=>l.points[i].join(',')).join(' ');
 for(const [a,b] of [[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4],[5,2],[6,4],[7,3]])make('polyline',{points:path([a,b]),stroke:'#4d6472','stroke-width':'2',fill:'none'});
 trips.forEach((route,i)=>{
  if(!route.length)return;
  const full=[0,...route,0];
  make('polyline',{points:path(full),stroke:['#f6b967','#65e9c1','#eca2c9','#8dc3ff'][i%4],'stroke-width':'1.3',fill:'none'});
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const truck=make('rect',{width:'4',height:'2.5',fill:'#fff3bd'});
   const motion=document.createElementNS(svg.namespaceURI,'animateMotion');
   motion.setAttribute('path','M'+path(full).replaceAll(' ',' L'));motion.setAttribute('dur',String(3+i)+'s');motion.setAttribute('fill','freeze');truck.append(motion);
  }
 });
 l.points.forEach(([x,y],i)=>{
  make('rect',{x:String(x-2),y:String(y-2),width:'4',height:'4',fill:i===0?'#f6b967':'#8cb9a6'});
  make('text',{x:String(x),y:String(y+6),'text-anchor':'middle',fill:'#fff','font-size':'3.1'}).textContent=l.destinations[i];
 });
 const frame=element('div','','logistics-map-frame');
 frame.append(svg);
 const zoom=element('button','Ampliar mapa');
 zoom.type='button';zoom.setAttribute('aria-pressed','false');
 zoom.addEventListener('click',()=>{
  const expanded=frame.classList.toggle('logistics-map-zoom');
  zoom.textContent=expanded?'Reducir mapa':'Ampliar mapa';
  zoom.setAttribute('aria-pressed',String(expanded));
 });
 panel.append(frame,zoom);
}
export function logisticsSummary(data:Data,day=1,filter=''){
 const section=element('section'),r=l.metrics(data,day);
 const rows=r.records.filter(x=>!filter||filter===String(l.orders[x.index].destination));
 section.append(element('h3','Red logística Horizonte'),element('p','Registrados '+r.registered+' · Preparados '+r.prepared+' · Entregados '+r.delivered+' · Pendientes '+r.pending),
  element('p','Puntualidad '+(r.delivered?(100*r.onTime/r.delivered).toFixed(0)+' %':'—')+' · Exactitud '+(r.delivered?(100*r.correct/r.delivered).toFixed(0)+' %':'—')+' · Devoluciones '+r.returns),
  element('p',r.km+' km · S/ '+l.money(r.cost)+' · Vehículos '+r.trips.length));
 if(r.delivered){
  for(const [name,value] of [['Puntuales',r.onTime],['Correctas',r.correct]] as const){
   const row=element('label',name+' '+value+'/'+r.delivered+' ','logistics-bar');
   const bar=element('meter');bar.max=r.delivered;bar.value=value;row.append(bar);section.append(row);
  }
 }
 for(const t of r.trips) section.append(element('p',l.vehicles[t.index].name+' · '+t.load+'/'+l.vehicles[t.index].capacity+' de carga'));
 for(const record of rows)section.append(element('p',l.orders[record.index].id+' · '+l.destinations[l.orders[record.index].destination]+' · '+l.statuses[record.stage]));
 if(r.trips.length)routeMap(section,r.trips.map(t=>t.ids.map(id=>l.orders[id].destination)),true);
 if(data.almacen&&!filter){
  const grid=element('div','','logistics-preview');
  for(const tile of data.almacen){
   const cell=element('span',tile.slice(0,2));cell.title=tile;cell.style.background=tileData.find(t=>t.id===tile)?.color??'#283d50';grid.append(cell);
  }
  section.append(grid);
 }
 return section;
}
export function logisticsScreen(ui:MobileUi,stage:string,main:string,data:Data,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen logistics-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas logísticas');
 for(const id of ['almacen','clasificar','inventario','pedidos','etiquetas','rutas','flota','jornada','resultados',...l.optional.filter(x=>!['clasificar','inventario','etiquetas'].includes(x))]){
  const b=button(titles[id],()=>open(id));b.disabled=id===stage||id!==main&&!data[id]&&(!data.pedidos||!l.optional.includes(id));tabs.append(b);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const line=(text:string,parent:HTMLElement=panel)=>parent.append(element('p',text));
 function select(label:string,options:readonly string[],value='',ids=l.sequence(options.length),onChange?:()=>void){
  const row=element('label',label,'case-board-row'),input=element('select');
  input.add(new Option('Selecciona',''));options.forEach((name,i)=>input.add(new Option(name,ids[i])));input.value=value;
  if(onChange)input.addEventListener('change',onChange);
  row.append(input);panel.append(row);return input;
 }
 function number(label:string,value=''){
  const row=element('label',label,'case-board-row'),input=element('input');
  input.type='number';input.min='0';input.step='1';input.value=value;row.append(input);panel.append(row);return input;
 }
 const fields=(labels:string[],defaults=old)=>labels.map((label,i)=>number(label,defaults[i]));
 const values=(inputs:{value:string}[])=>inputs.map(x=>x.value);
 let answer=()=>old;
 if(stage==='cadena'||stage==='rutas'||stage==='abc'){
  const labels=stage==='cadena'?l.steps:stage==='rutas'?l.destinations.slice(1,5):['Mochilas','Botellas','Cuadernos','Cajas de regalo','Bolsas artesanales','Materiales decorativos'];
  const draft=old.length?old.slice():[];
  const selectList=element('div','','dental-tools'),view=element('section');
  function draw(){
   view.replaceChildren();
   draft.forEach((id,i)=>{
    const index=Number(id);const row=element('div','','logistics-stop');
    row.append(element('span',(i+1)+'. '+labels[index]),button('↑',()=>{if(i>0){[draft[i-1],draft[i]]=[draft[i],draft[i-1]];draw();}}),button('Quitar',()=>{draft.splice(i,1);draw();}));
    if(stage==='cadena')row.append(element('small',l.stageNotes[index]));
    if(stage==='abc'){const cumulative=draft.slice(0,i+1).reduce((sum,x)=>sum+l.abc[Number(x)],0)/100;row.append(element('small',l.abc[index]/100+' % · Acumulado '+cumulative+' % · '+(cumulative<=80?'A':cumulative<=95?'B':'C')));}
    view.append(row);
   });
   if(stage==='cadena'&&draft.length){
    const belt=element('div','','logistics-belt');
    belt.style.setProperty('--stage-count',String(draft.length));
    draft.forEach(id=>belt.append(element('span',labels[Number(id)].slice(0,2))));
    belt.append(element('b'));view.append(belt);
   }
   if(stage==='rutas'){
    const stops=draft.map(id=>l.orders[Number(id)].destination);
    routeMap(view,[stops]);line((l.routeDistance(stops)??0)+' km · '+stops.length+' destinos · '+(4*(l.routeDistance(stops)??0)+stops.length*6)+' min virtuales · '+draft.reduce((n,id)=>n+l.orders[Number(id)].load,0)+' unidades',view);
   }
  }
  if(stage==='cadena')line('Organiza el flujo de productos, información y recursos, desde el proveedor hasta el retorno.');
  if(stage==='abc')line('Ordena por valor de consumo. Los umbrales son orientativos y el valor económico no mide la importancia operativa.');
  labels.forEach((name,i)=>selectList.append(button(name+(stage==='abc'?' · S/ '+l.abc[i]:''),()=>{if(!draft.includes(String(i))){draft.push(String(i));draw();}})));
  panel.append(selectList,view);draw();answer=()=>draft;
 }else if(stage==='recepcion'){
  line('Producto · Orden de compra / Documento de entrega / Conteo físico');
  ['Mochilas · 30 / 30 / 30','Cuadernos · 50 / 45 / 45','Botellas · 20 / 20 / 18'].forEach(text=>line(text));
  const inputs=fields(['Mochilas verificadas','Cuadernos verificados','Botellas verificadas','Cuadernos faltantes frente a la orden','Botellas faltantes frente al documento']);
  const note=element('textarea');note.maxLength=200;note.value=old[5]??'';const label=element('label','Observación para el proveedor');label.append(note);panel.append(label);
  answer=()=>[...values(inputs),note.value.trim()];
 }else if(stage==='almacen'){
  let layout:string[]=[];
  const info=element('p');
  line('Coloca las seis zonas principales. Añade pasillos y zonas de revisión. Este es un diseño didáctico.');
  gridEditor(ui,panel,{size:10,rows:8,tiles:tileData,cells:old.length?old:undefined,allowReset:true,onChange:cells=>{
   layout=cells;info.textContent=new Set(cells.filter(Boolean)).size+' zonas distintas · '+cells.filter(x=>x==='Estanterías').length+' espacios de almacenaje · '+cells.filter(x=>x==='Pasillo'||!x).length+' espacios libres o de circulación';
  }});
  panel.append(info);answer=()=>layout;
 }else if(stage==='clasificar'){
  const search=element('input');search.type='search';search.placeholder='Código o producto';search.setAttribute('aria-label','Buscar mercancía');panel.append(search);
  const inputs=l.products.map((name,i)=>select('AT-'+(101+i)+' · '+name+' · '+l.initial[i]+' u. · '+(i<4?'Consumo frecuente':'Complementos'),l.locations,old[i],l.locations));
  search.addEventListener('input',()=>inputs.forEach(input=>input.parentElement!.hidden=!input.parentElement!.textContent!.toLowerCase().includes(search.value.toLowerCase())));
  answer=()=>values(inputs);
 }else if(stage==='inventario'){
  line('Saldo físico = inicial + entradas − salidas. Las reservas reducen el disponible.');
  const rows=[[30,20,15],[50,40,25],[20,15,10],[25,10,20]];
  const inputs=fields(rows.map(([a,b,c],i)=>l.products[i]+' · '+a+' + '+b+' − '+c+' = '+l.initial[i]+' · Reservar'),old.length?old:['0','0','0','0']);
  const info=element('p');panel.append(info);
  const update=()=>{info.textContent=inputs.map((x,i)=>l.products[i]+': '+Math.max(0,l.initial[i]-Number(x.value))+' disponibles, '+x.value+' reservadas').join(' · ');};
  inputs.forEach(x=>x.addEventListener('input',update));update();answer=()=>values(inputs);
 }else if(stage==='expediente'){
  for(const [name,body] of l.documents){const card=element('details');card.append(element('summary',name),element('p',body));panel.append(card);}
  const prompts=['Pedido original frente a lista','Pedido original frente a etiqueta','Transporte frente a registro comercial','Causa entre departamentos'];
  answer=(()=>{const inputs=prompts.map((text,i)=>select(text,l.discrepancies,old[i],l.discrepancies));return ()=>values(inputs);})();
 }else if(stage==='pedidos'){
  const inputs=l.orders.slice(0,4).map((o,i)=>{
   panel.append(element('h3',o.id+' · '+l.destinations[o.destination]));
   line('Solicitud: '+o.items.map(([p,n])=>n+' '+l.products[p]).join(' · '));
   return fields(o.items.map(([p])=>l.products[p]+' para la caja'),old[i]?.split(':')??[]);
  });
  answer=()=>inputs.map(x=>values(x).join(':'));
 }else if(stage==='etiquetas'){
  const inputs=l.orders.slice(0,4).map((o,i)=>{
   panel.append(element('h3',o.id+' · '+l.destinations[o.destination]));
   line('ATL/'+o.id+' · 07:15 · '+o.items.map(([p])=>'AT-'+(101+p)).join(' · '));
   const trail=element('p','');panel.append(button('Escanear '+o.id,()=>{
    trail.textContent=l.metrics(data).records.find(r=>r.index===i)?.history.map(s=>l.statuses[s]).join(' → ')??'Sin preparar';
   }),trail);return number('Número de paquetes',old[i]??'1');
  });
  answer=()=>values(inputs);
 }else if(['flota','jornada2','jornada3'].includes(stage)){
  const day=stage==='flota'?1:stage==='jornada2'?2:3;
  const preview=element('section');
  const inputs=l.orders.slice(0,day===3?6:4).map((o,i)=>select(o.id+' · '+l.destinations[o.destination]+' · '+o.load+' u.',[...l.vehicles.map(v=>v.name+' · '+v.capacity+' u.'),'Dejar pendiente'],old[i],['0','1','2','3','-'],draw));
  function draw(){
   preview.replaceChildren();
   if(!data.rutas){line('Diseña y guarda una ruta primero.',preview);return;}
   const r=l.shipment({...data,[stage]:values(inputs)},day);
   for(const t of r.trips)if(t.ids.length)line(l.vehicles[t.index].name+' · '+t.load+' u. · '+t.km+' km · S/ '+l.money(t.cost)+(t.allowed?'':' · Capacidad o disponibilidad inválida'),preview);
   routeMap(preview,r.trips.map(t=>t.ids.map(id=>l.orders[id].destination)));
  }
  if(day===2)line('El camión Nova está temporalmente fuera de servicio.');
  panel.append(preview);draw();answer=()=>values(inputs);
 }else if(stage==='jornada'){
  const plan=l.shipment(data);
  line('Cada vehículo parte de Atlas y regresa tras sus entregas. El costo incluye el cargo fijo y los kilómetros de su recorrido.');
  routeMap(panel,plan.trips.map(t=>t.ids.map(id=>l.orders[id].destination)));
  for(const t of plan.trips)if(t.ids.length)line(l.vehicles[t.index].name+' · '+t.km+' km · S/ '+l.money(t.cost)+' · S/ '+l.money(Math.round(t.cost/t.ids.length))+' por pedido');
  answer=()=>['confirmar'];
 }else if(stage==='resultados'){
  const preview=element('section');
  const day=select('Jornada',['Principal','Sin Camión Nova','Nuevos pedidos'],'1',['1','2','3'],draw);
  const client=select('Destino',['Todos',...l.destinations.slice(1,5)],'todos',['todos','1','2','3','4'],draw);
  function draw(){preview.replaceChildren(logisticsSummary(data,Number(day.value),client.value==='todos'?'':client.value));}
  panel.append(preview);draw();const inputs=fields(['Entregas realizadas en la jornada principal','Pedidos pendientes en la jornada principal']);answer=()=>values(inputs);
 }else if(stage==='devoluciones'||stage==='mejora'){
  const options=stage==='mejora'?l.proposals.map(([label,cost],i)=>[String(i),label+' · '+cost+' créditos']):[
   ['HZ-027','Casa Aurora · Producto incorrecto'],['HZ-029','Mercado Horizonte · Caja duplicada'],['HZ-028','Colegio Horizonte · Evaluación pendiente']
  ].filter(([id])=>l.metrics({...data,devoluciones:[]}).records.some(r=>l.orders[r.index].id===id&&r.stage===7));
  if(stage==='devoluciones'){
   line('El retorno queda en revisión y se mantiene fuera del inventario disponible.');
   for(const order of l.orders.filter(o=>options.some(([id])=>id===o.id))){
    const record=element('details');record.append(element('summary','Pedido original · '+order.id),element('p',order.items.map(([p,n])=>n+' '+l.products[p]).join(' · ')));panel.append(record);
   }
  }
  else line('Presupuesto: 100 créditos. La seguridad y las verificaciones se conservan.');
  const chosen=options.map(([id,name])=>{
   const label=element('label','','case-board-row'),check=element('input');check.type='checkbox';check.checked=old.includes(id);label.append(check,document.createTextNode(name));panel.append(label);return {id,check};
  });answer=()=>chosen.filter(x=>x.check.checked).map(x=>x.id);
 }else if(stage==='reposicion'){
  const inputs=fields(['Demanda diaria','Días de reposición','Existencia de seguridad'],old.length?old:['10','3','5']);
  const info=element('p');panel.append(info);const update=()=>{info.textContent='Punto de pedido · '+l.reorderPoint(Number(inputs[0].value),Number(inputs[1].value),Number(inputs[2].value))+' unidades en este modelo simplificado';};
  inputs.forEach(x=>x.addEventListener('input',update));update();answer=()=>values(inputs);
 }else if(stage==='problemas'){
  const inputs=[
   select('Daniela necesita un pedido urgente',['Revisar disponibilidad','Ofrecer un plazo real','Prometer sin verificar'],old[0]),
   select('Mateo detecta un faltante',['Registrar y verificar','Consultar movimientos','Cambiar el saldo sin conservar evidencia'],old[1]),
   select('Victoria pide reducir costos',['Comparar rutas','Evaluar recursos','Sobrecargar y omitir la revisión'],old[2])
  ];answer=()=>values(inputs);
 }
 panel.append(status,button(stage==='jornada'?'Ejecutar jornada':'Confirmar',()=>{
  const draft=answer();
  if(!l.validLogistics(stage,draft,data)){status.textContent='Revisa los campos y las condiciones de esta actividad antes de continuar.';return;}
  submit(draft);
 }),button('Volver',back));
}

