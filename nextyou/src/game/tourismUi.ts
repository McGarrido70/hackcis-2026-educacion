import {element,type MobileUi} from './mobileUi.ts';
import {gridEditor} from './gridEditor.ts';
import * as t from './tourism.ts';
const titles:Record<string,string>={hotel:'Hotel Gran Horizonte',reservas:'Reservas',recepcion:'Atención al huésped',archivo:'El mapa antiguo',itinerario:'Itinerario de Oliver',paquete:'Paquete turístico',festival:'Festival de Horizonte',areas:'Áreas del hotel',servicios:'Servicios hoteleros',indicadores:'Indicadores',rutas:'Rutas temáticas',guia:'Guiado turístico',gastronomia:'Gastronomía local',sostenible:'Turismo responsable',decoracion:'Personaliza el hotel',jornada:'Jornada hotelera',incidencias:'Incidencias',folleto:'Folleto de Horizonte',tablero:'Proyecto Destino Horizonte'};
const zones=['Recepción','Reservas','Habitaciones','Limpieza','Restaurante','Atención al huésped','Administración','Eventos','Información turística'];
const themes=['Ruta cultural','Ruta gastronómica','Ruta ambiental','Ruta tecnológica','Ruta familiar'];
const days=t.festivalTimes.map(t.clock);
const eventsHosts=['Gabriel','Rosa','Amelia','Isabel','Sofía'];
const symbols=['✓','◇','●','♧','×'];
const names=t.landmarks.map(row=>row[0]);
const options=(count:number)=>Array.from({length:count},(_,i)=>String(i));
export function cityTour(panel:HTMLElement,route:number[]=[],onSelect?:(i:number)=>void){
 const map=element('div','','tour-map');
 const points=t.landmarks.map(([,x,y],i)=>i?[x,y]:[48,55]);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');
 if(route.length){
  const path=document.createElementNS(svg.namespaceURI,'polyline');
  path.setAttribute('points',[0,...route,0].map(i=>points[i].join(',')).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke','#ffdf8b');path.setAttribute('stroke-width','2');svg.append(path);
 }
 svg.setAttribute('preserveAspectRatio','none');map.append(svg);
 points.forEach(([x,y],i)=>{
  const pin=element(onSelect?'button':'span',String(i+1),'tour-pin');
  pin.style.left=x+'%';pin.style.top=y+'%';pin.title=names[i];pin.setAttribute('aria-label',names[i]);
  if(onSelect)pin.addEventListener('click',()=>onSelect(i));map.append(pin);
 });
 panel.append(map);
}
export function horizonLights(){
 const city=element('div','','tour-lights');city.setAttribute('role','img');city.setAttribute('aria-label','Cuarenta luces representan las cuarenta profesiones de Ciudad Horizonte');
 for(let i=0;i<40;i++){
  const light=element('span');light.style.setProperty('--window-delay',String(i%11*80)+'ms');city.append(light);
 }
 return city;
}
export function tourismSummary(data:t.TourismData){
 const panel=element('section'),booked=t.bookingPlan(data.reservas??[],data.hotel)??[];
 const trip=t.itinerary(data.itinerario??[]),cost=data.paquete&&packageQuote(data.paquete);
 panel.append(element('h3','Proyecto Destino Horizonte'),element('p','Reservas confirmadas: '+booked.length+' de 5 · Actividades del festival: '+(data.festival?.length??0)));
 if(trip){
  cityTour(panel,trip.plan.map(stop=>stop.id));
  for(const stop of trip.plan)panel.append(element('p',t.clock(stop.start)+'–'+t.clock(stop.end)+' · '+names[stop.id]+' · Traslado '+stop.travel+' min'));
  panel.append(element('p',t.money(trip.cost)+' por visitante · Regreso '+trip.returnTime+' min · '+trip.free+' min libres'));
 }
 if(cost)panel.append(element('p',data.paquete[0]+' · Costo '+t.money(cost.cost)+' · Precio '+t.money(cost.price)+' por visitante'));
 if(data.festival)for(const row of data.festival){
  const [event,place,time,,host]=row.split(':').map(Number);
  panel.append(element('p',days[time]+' · '+t.events[event][0]+' · '+names[place]+' · '+eventsHosts[host]));
 }
 if(data.folleto)panel.append(element('h3',data.folleto[0]),element('p',data.folleto[1]));
 return panel;
}
function packageQuote(v:string[]){return t.packageCosts(Number(v[1]),Number(v[2]),v[4].split('').map(x=>x==='1'),Number(v[3]),Number(v[5]));}
const scenarios:Record<string,string[][]>={
 recepcion:[['Oliver llega antes de tiempo','Verificar habitación y ofrecer guardar equipaje','Explicar horario y sugerir un paseo','Prometer acceso sin comprobar'],['Andrea busca arte local','Proponer opciones con horarios','Consultar sus intereses','Indicar un lugar sin verificar'],['Carmen necesita un acceso sin escalones','Confirmar accesos y preguntar qué necesita','Ofrecer alternativas verificadas','Pedir información médica']],
 guia:[['Plaza Mayor: preguntan por un edificio','Explicar la función histórica documentada','Reconocer la duda y consultar a Amelia','Inventar una fecha'],['Centro Cultural: un visitante no oye la explicación','Ofrecer información visual','Coordinar otra modalidad','Continuar sin atenderle'],['Mercado: preguntan por el origen de un producto','Invitar al productor a explicarlo','Consultar el registro','Afirmar una procedencia sin pruebas']],
 gastronomia:[['En el mercado','Incluir a los productores locales','Consultar disponibilidad','Prometer productos sin verificar'],['En el restaurante','Consultar información de ingredientes','Compartir la ficha del establecimiento','Garantizar que no hay alérgenos'],['Para explicar una receta','Consultar su historia local','Citar al establecimiento','Inventar su origen']],
 sostenible:[['Exceso de visitantes','Escalonar horarios','Ofrecer otro recorrido','Superar aforo'],['Conservación ambiental','Usar zonas habilitadas','Consultar a Isabel','Abrir atajos en zona protegida'],['Participación comunitaria','Acordar horarios con vecinos','Dar voz a comerciantes','Organizar sin consultar'],['Accesibilidad','Comprobar accesos','Ofrecer una alternativa equivalente','Omitir barreras'],['Patrimonio cultural','Respetar normas y explicar el motivo','Consultar al personal','Permitir cruzar zonas cerradas']],
 jornada:[['Mañana · dos salidas','Coordinar limpieza antes de asignar','Revisar las llegadas','Asignar sin comprobar'],['Tarde · grupo en recepción','Confirmar servicios y horarios','Organizar la espera','Ignorar el aforo'],['Noche · relevo','Compartir pendientes','Revisar registro','Cerrar sin dejar información']],
 incidencias:[['Reserva duplicada','Comprobar registro y alternativas','Escalar a supervisión','Asignar la misma habitación'],['Actividad cancelada','Ofrecer un reemplazo acordado','Comunicar el cambio','Ocultar la cancelación'],['Reclamación','Escuchar y registrar','Acordar seguimiento','Borrar el reclamo']]
};
export function tourismScreen(ui:MobileUi,stage:string,main:string,data:t.TourismData,submit:(values:string[])=>void,back:()=>void,open:(stage:string)=>void){
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen tour-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas de turismo');
 for(const id of ['hotel','reservas','itinerario','paquete','festival',...t.optional,'tablero']){
  const tab=button(titles[id],()=>open(id));tab.disabled=id===stage||id!==main&&!data[id]&&!t.optional.includes(id)&&id!=='tablero';tabs.append(tab);
 }
 panel.append(tabs);
 if(stage==='tablero'){panel.append(tourismSummary(data),button('Volver',back));return;}
 const old=data[stage]??[];
 const line=(text:string,parent:HTMLElement=panel)=>parent.append(element('p',text));
 const values=(fields:{value:string}[])=>fields.map(x=>x.value);
 function select(label:string,labels:readonly string[],value='',parent:HTMLElement=panel,ids=options(labels.length)){
  const wrap=element('label',label,'case-board-row'),field=element('select');
  labels.forEach((text,i)=>field.add(new Option(text,ids[i])));field.value=value||ids[0];wrap.append(field);parent.append(wrap);return field;
 }
 function input(label:string,value='',type='number',parent:HTMLElement=panel){
  const wrap=element('label',label,'case-board-row'),field=element('input');field.type=type;field.value=value;field.maxLength=45;wrap.append(field);parent.append(wrap);return field;
 }
 let answer=()=>old;
 if(stage==='hotel'){
  const conditions=old.length?old.slice():t.rooms.map(r=>String(r.state));
  const info=element('section'),grid=element('div','','tour-rooms');
  const booked=t.bookingPlan(data.reservas??[],conditions)??[];
  const day=select('Día de consulta',options(7).map(i=>'Día '+(Number(i)+1)),'1',panel,['1','2','3','4','5','6','7']);
  let selected=0;
  const buttons=t.rooms.map((r,i)=>button(String(r.id),()=>{selected=i;draw();}));
  grid.append(...buttons);panel.append(grid,info);
  function draw(){
   buttons.forEach((b,i)=>{
    const state=t.shownState(i,Number(day.value),booked,conditions);b.dataset.roomState=String(state);
    b.textContent=t.rooms[i].id+' '+symbols[state];b.setAttribute('aria-label',t.rooms[i].id+' '+t.roomStates[state]);
   });
   const room=t.rooms[selected],state=t.shownState(selected,Number(day.value),booked,conditions);
   info.replaceChildren(element('p',room.id+' · '+t.roomKinds[room.kind]+' · '+room.capacity+' huésped(es) · '+t.roomStates[state]+' · '+(room.accessible?'Acceso sin escalones verificado':'Accesibilidad por consultar')+(room.quiet?' · Zona tranquila':'')));
   if(conditions[selected]==='3')info.append(button('Confirmar limpieza',()=>{conditions[selected]='0';draw();}));
  }
  day.addEventListener('change',draw);draw();
  line('40 habitaciones en cuatro pisos. Las cuatro suites están temporalmente fuera de servicio.');
  answer=()=>conditions;
 }else if(stage==='reservas'){
  line('Confirma una habitación por solicitud. Puedes dejar una pendiente o cambiar fechas y revisar el resultado.');
  const fields=t.guests.map((g,i)=>{
   const box=element('fieldset');box.append(element('legend',g.name+' · '+g.size+' huésped(es) · '+g.nights+' noches'));panel.append(box);
   line('Preferencia: '+g.preference,box);
   const prior=old[i]?.split(':')??[];
   const valid=t.rooms.map((r,index)=>({...r,index})).filter(r=>Number(data.hotel?.[r.index]??r.state)===0&&r.capacity>=g.size&&(i!==4||r.accessible));
   return [select('Habitación',['Pendiente o cancelada',...valid.map(r=>r.id+' · '+t.roomKinds[r.kind]+(r.quiet?' · tranquila':'')+(r.accessible?' · acceso verificado':''))],prior[0]??'-',box,['-',...valid.map(r=>String(r.index))]),select('Llegada',['Día 1','Día 2','Día 3','Día 4','Día 5','Día 6','Día 7'],prior[1]??'1',box,['1','2','3','4','5','6','7'])];
  });
  const snapshot=()=>fields.map(([room,day])=>room.value==='-'?'-':room.value+':'+day.value);
  const ledger=element('p');panel.append(ledger);
  const check=()=>{const booked=t.bookingPlan(snapshot(),data.hotel);ledger.textContent=booked?booked.length+' confirmables. '+booked.map(b=>t.guests[b.guest].name+' · '+t.rooms[b.room].id+' · días '+b.start+'–'+b.end).join(' / '):'Hay fechas superpuestas o una habitación incompatible.';};
  fields.flat().forEach(f=>f.addEventListener('change',check));check();answer=snapshot;
 }else if(scenarios[stage]){
  const fields=scenarios[stage].map(([prompt,...responses],i)=>select(prompt,responses,old[i]));
  answer=()=>values(fields);
 }else if(stage==='areas'||stage==='servicios'){
  zones.forEach((zone,i)=>line(zone+' · '+['Recibe y orienta','Confirma fechas','Organiza la disponibilidad','Prepara habitaciones','Coordina alimentación','Atiende necesidades','Supervisa recursos','Programa actividades','Verifica rutas'][i]));
  const fields=['Confirmar reserva','Recibir a un visitante','Preparar habitación','Organizar conferencia','Responder consulta turística'].map((x,i)=>select(x,zones,old[i]));
  answer=()=>values(fields);
 }else if(stage==='indicadores'){
  const fields=['Habitaciones totales','Fuera de servicio','Vendidas durante la noche','Ingresos en soles'].map((x,i)=>input(x,old[i]??['40','4','24','4800'][i]));
  const info=element('p');panel.append(info);
  const draw=()=>{const [a,b,c,d]=values(fields).map(Number),m=t.hotelMetrics(a,b,c,Math.round(d*100));info.textContent=m?m.operational+' operativas · Ocupación '+(m.occupancy===null?'—':m.occupancy.toFixed(2)+' %')+' · ADR '+t.money(m.adr)+' · RevPAR '+t.money(m.revpar):'Comprueba las cantidades.';};
  line('Ocupación = vendidas / operativas. ADR = ingresos / vendidas. RevPAR = ingresos / operativas. Se excluyen habitaciones fuera de servicio.');
  fields.forEach(f=>f.addEventListener('input',draw));draw();answer=()=>values(fields);
 }else if(stage==='archivo'){
  const archive=[['Mapa antiguo','Solo hoteles, restaurantes y Plaza Mayor.'],['Registro cultural','Biblioteca, artistas, archivos y espacios comunitarios.'],['Registro ambiental','Parques, río y zonas que requieren protección.'],['Catálogo gastronómico','Productores y recetas de barrio.'],['Informe de visitantes','Se solicitan recorridos accesibles y opciones de corta duración.'],['Proyecto Destino Horizonte','El mapa debe orientar a distintos visitantes sin saturar espacios ni excluir a la comunidad.']];
  archive.forEach(([name,text])=>{const details=element('details');details.append(element('summary',name),element('p',text));panel.append(details);});
  const labels=['Bibliotecas y centros de arte','Parques y zonas protegidas','Comerciantes y vecinos'];
  const fields=labels.map((x,i)=>select(x,['Selecciona','Cultura','Naturaleza','Comunidad'],old[i],panel,['-','cultura','naturaleza','comunidad']));answer=()=>values(fields);
 }else if(stage==='itinerario'||stage==='rutas'){
  const theme=stage==='rutas'?select('Tema',themes,old[0]):undefined;
  const draft=(theme?old.slice(1):old).map(x=>x.split(':'));
  const list=element('section'),info=element('p');panel.append(list,info);
  line('Oliver tiene de 09:00 a 17:00 y S/ 150. Añade paradas y deja tiempo para trayectos y pausas.');
  const encoded=()=>draft.map(([id,start])=>id+':'+start);
  function render(){
   list.replaceChildren();
   cityTour(list,draft.map(d=>Number(d[0])),i=>{
    if(!i||draft.length>=7||draft.some(d=>d[0]===String(i)))return;
    const prior=draft.at(-1);
    const origin=prior?Number(prior[0]):0;
    const previousEnd=prior?Number(prior[1])+t.landmarks[origin][3]:540;
    draft.push([String(i),String(Math.max(t.landmarks[i][4],previousEnd+t.travelMinutes(origin,i)!))]);render();
   });
   const stops=element('div','','dental-tools');
   for(const [i,name] of names.entries())if(i)stops.append(button(name,()=>{const pin=list.querySelectorAll<HTMLButtonElement>('.tour-pin')[i];pin.click();}));
   list.append(stops);
   for(const [i,[id,start]] of draft.entries()){
    const place=t.landmarks[Number(id)];
    const row=element('fieldset');row.append(element('legend',place[0]));
    line('Abierto '+t.clock(place[4])+'–'+t.clock(place[5])+' · Visita '+place[3]+' min · Aforo '+place[6],row);
    const time=input('Comienza',t.clock(Number(start)),'time',row);
    time.addEventListener('change',()=>{const [h,m]=time.value.split(':').map(Number);draft[i][1]=String(h*60+m);refresh();});
    row.append(button('Subir parada',()=>{if(i){[draft[i-1],draft[i]]=[draft[i],draft[i-1]];render();}}),button('Quitar',()=>{draft.splice(i,1);render();}));
    list.append(row);
   }
   refresh();
  }
  function refresh(){const trip=t.itinerary(encoded());info.textContent=trip?t.money(trip.cost)+' · '+trip.free+' minutos libres · Regreso '+trip.returnTime+' min':'Elige dos o más destinos y revisa el orden, horarios, trayectos y costo.';}
  render();answer=()=>theme?[theme.value,...encoded()]:encoded();
 }else if(stage==='paquete'){
  const suggested=select('Paquete base',['Descubre Horizonte','Sabores de Nuestra Ciudad','Horizonte del Futuro']);
  const name=input('Nombre',old[0]??'Descubre Horizonte','text');
  suggested.addEventListener('change',()=>{name.value=suggested.selectedOptions[0].text;});
  const fields=[name,input('Visitantes',old[1]??'4'),input('Recargo (%)',old[2]??'20'),input('Noches',old[3]??'0'),input('Habitaciones dobles',old[5]??'0')];
  line('Transporte S/ 120 y guiado S/ 100 por grupo. Entradas S/ 20, comida S/ 35 y material S/ 5 por persona. Alojamiento S/ 120 por habitación y noche.');
  const checks=['Transporte','Guiado','Entradas','Alimentación','Material informativo'].map((x,i)=>{
   const label=element('label','','case-board-row'),check=element('input');check.type='checkbox';check.checked=(old[4]??'11111')[i]==='1';label.append(check,document.createTextNode(x));panel.append(label);return check;
  });
  answer=()=>[...values(fields.slice(0,4)),checks.map(x=>x.checked?'1':'0').join(''),fields[4].value];
  const info=element('p');panel.append(info);
  const draw=()=>{const quote=packageQuote(answer());info.textContent=quote?'Costo total '+t.money(quote.cost)+' · Costo individual '+t.money(quote.perPerson)+' · Precio '+t.money(quote.price)+' · Ingreso '+t.money(quote.revenue)+' · Diferencia '+t.money(quote.difference):'Comprueba ocupación y cantidades.';};
  [...checks,...fields].forEach(f=>f.addEventListener('input',draw));draw();
 }else if(stage==='festival'){
  const grid=element('div'),info=element('p');panel.append(grid,info);
  const draft=old.map(x=>x.split(':'));
  const add=select('Actividad',t.events.map(([label,cost])=>label+' · '+cost+' créditos'));
  panel.append(button('Añadir al programa',()=>{if(!draft.some(row=>row[0]===add.value)){draft.push([add.value,'1','1','15','0']);draw();}}));
  line('Hasta 100 créditos. El programa conserva accesibilidad básica, seguridad y normas de conservación.');
  function draw(){
   grid.replaceChildren();
   draft.forEach((row,i)=>{
    const box=element('fieldset');box.append(element('legend',t.events[Number(row[0])][0]));grid.append(box);
    const loc=select('Espacio',t.landmarks.map(x=>x[0]+' · '+x[6]+' plazas'),row[1],box),time=select('Hora',days,row[2],box),count=input('Asistentes',row[3],'number',box),host=select('Responsable',eventsHosts,row[4],box);
    [loc,time,count,host].forEach((f,j)=>f.addEventListener('input',()=>{row[j+1]=f.value;refresh();}));
    box.append(button('Quitar actividad',()=>{draft.splice(i,1);draw();}));
   });refresh();
  }
  function refresh(){const used=draft.reduce((n,row)=>n+t.events[Number(row[0])][1],0);info.textContent=used+' / 100 créditos · '+(draft.length&&t.eventPlan(draft.map(x=>x.join(':')))?'Horario y aforos compatibles':'Revisa lugares, responsables y aforo');}
  draw();answer=()=>draft.map(x=>x.join(':'));
 }else if(stage==='decoracion'){
  let layout:string[]=[];
  const tiles=[['Planta','♣','#397e62'],['Banco','▰','#aa7440'],['Lámpara','☀','#ac903f'],['Señal','➜','#4184ad'],['Mostrador','▣','#795b83']].map(([id,symbol,color])=>({id,name:id,symbol,color}));
  gridEditor(ui,panel,{size:6,tiles,cells:old.length?old:undefined,allowReset:true,onChange:x=>{layout=x;}});answer=()=>layout;
 }else if(stage==='folleto'){
  const fields=[input('Título',old[0]??'Descubre Horizonte','text'),input('Mensaje',old[1]??'Historia, sabores y espacios abiertos','text'),select('Estilo',['Turquesa','Coral','Dorado','Nocturno'],old[2]),select('Enfoque',['Cultura','Gastronomía','Naturaleza','Familia'],old[3])];
  const preview=element('article','','tour-brochure');panel.append(preview);const draw=()=>{preview.dataset.style=fields[2].value;preview.replaceChildren(element('h3',fields[0].value),element('p',fields[1].value),element('p','Consulta horarios y accesos en el punto de información.'));cityTour(preview);};
  fields.forEach(f=>f.addEventListener('input',draw));draw();answer=()=>values(fields);
 }
 panel.append(status,button('Guardar',()=>{
  const draft=answer();
  if(!t.validTourism(stage,draft,data)){status.textContent='Revisa los datos y las condiciones de esta actividad.';return;}
  submit(draft);
 }),button('Volver',back));
}
