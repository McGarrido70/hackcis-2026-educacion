import {element,type MobileUi} from './mobileUi.ts';
import {dataGraph} from './dataScienceUi.ts';
import {buildings,components,cost,demands,diagnosis,docs,energy,energyValid,exercises,extras,furniture,groups,maintenance,previous,renewable,resources,safety,scenario,scenarios,sum,units} from './energy.ts';

const defaultOrder=buildings.map((_,i)=>String(i));
export function energyMap(covered:boolean[]=[],assigned:number[]=[],zoom=1,choose?:(i:number)=>void){
 const map=element('div','','energy-map');
 map.classList.toggle('energy-zoom',zoom>1);
 buildings.forEach((name,i)=>{
  const tile=choose?element('button'):element('div');
  if(tile instanceof HTMLButtonElement){tile.type='button';tile.onclick=()=>choose?.(i);}
  tile.className=covered[i]?'energy-lit':assigned[i]?'energy-pending':'energy-dark';
  tile.append(element('span','▥','energy-building'),element('strong',name),element('small',covered[i]?'Cubierta':assigned[i]?'En revisión':'Sin asignación'));
  map.append(tile);
 });
 return map;
}
export function energySummary(data:Record<string,string[]>){
 const view=element('section'),plan=data.presupuesto??[],result=scenario(2,plan,data.red??defaultOrder);
 view.append(energyMap(result.covered,result.allocated),element('p','Componentes · '+(data.componentes?.length??0)+' · Ejercicios · '+(data.consumo?.length??0)/2+' · Documentos · '+(data.archivo?.length??0)),
  element('p','Recursos · '+(plan.join(', ')||'Sin mejoras')+' · '+cost(plan)+' / 100 unidades'),
  element('p','Pruebas · '+(data.pruebas?.length??0)+' · Cobertura en noche urbana · '+sum(result.allocated)+' / '+sum(result.demand)));
 if(data.centro)view.append(element('p',data.centro.join(' · ')));
 return view;
}
export function energyScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={componentes:'Mesa de componentes',fundamentos:'Fundamentos eléctricos',consumo:'Calculadora de consumo',demanda:'Comparación de demanda',archivo:'Planos anteriores',red:'Mapa energético',presupuesto:'Recursos de Horizonte',renovables:'Fuentes de energía',pruebas:'Prueba los escenarios',eficiencia:'Laboratorio de eficiencia',monitoreo:'Monitoreo energético',diagnostico:'Diagnóstico de inconsistencias',seguridad:'Decisiones de seguridad',mantenimiento:'Calendario preventivo',centro:'Diseña el centro'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen energy-screen'),status=element('p');
 status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas energéticas');
 for(const [id,label] of [['componentes','Componentes'],['consumo','Consumo'],['red','Ciudad'],['presupuesto','Recursos'],['monitoreo','Monitoreo'],['pruebas','Pruebas'],...extras.filter(x=>x!=='monitoreo').map(x=>[x,titles[x]])]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');field.add(new Option('Selecciona',''));
  options.forEach(value=>field.add(new Option(value,value)));field.value=initial;row.append(field);parent.append(row);return field;
 };
 const field=(parent:HTMLElement,label:string,value='',numeric=false)=>{
  const row=element('label',label,'case-board-row'),input=element('input');
  if(numeric){input.type='number';input.step='any';input.min='0';}
  else input.maxLength=32;
  input.value=value;row.append(input);parent.append(row);return input;
 };
 let answer=()=>[] as string[];
 if(stage==='componentes'){
  const detail=element('p');
  components.forEach((name,i)=>panel.append(button('▣ '+name,()=>{
   detail.textContent=name+' · '+['Representa una fuente de suministro.','Representa una transformación.','Representa un uso mecánico de energía.','Representa una lectura de consumo.','Representa un cambio de estado.','Representa una función de protección.','Representan un trayecto abstracto.','Representa la distribución.','Representa iluminación.','Representa una observación.','Representa generación solar.','Representa reserva temporal.'][i];
  })));
  panel.append(detail);
  const fields=components.map((name,i)=>select(panel,name,groups,old[i]));answer=()=>fields.map(x=>x.value);
 }else if(stage==='fundamentos'){
  const fields=units.map(([name],i)=>select(panel,name,units.map(x=>x[1]),old[i]));
  panel.append(element('p','Voltaje: diferencia de potencial. Corriente: flujo de carga. Resistencia: oposición al flujo. Potencia: ritmo de uso de energía. Energía: cantidad acumulada.'));
  answer=()=>fields.map(x=>x.value);
 }else if(stage==='consumo'){
  panel.append(element('p','Energía = potencia × tiempo. 1 kWh equivale a 1000 Wh.'));
  const controls=exercises.flatMap(([watts,hours],i)=>{
   const card=element('fieldset');card.append(element('legend',i===2?'3 kWh diarios durante 10 días':watts+' W durante '+hours+' horas'));panel.append(card);
   return [field(card,'Resultado en Wh',old[i*2],true),field(card,'Resultado en kWh',old[i*2+1],true)];
  });
  const demo=element('fieldset'),w=field(demo,'Potencia ficticia (W)','100',true),h=field(demo,'Duración ficticia (horas)','5',true),chart=element('div');
  demo.append(button('Calcular ejemplo',()=>{
   const watts=Number(w.value),hours=Number(h.value);
   if(!w.value||!h.value||watts<0||hours<=0||!Number.isFinite(watts*hours)){status.textContent='Introduce una potencia y una duración válidas.';return;}
   const {wh,kwh}=energy(watts,hours);
   chart.replaceChildren(element('p',wh+' Wh · '+kwh+' kWh'),dataGraph('Líneas',[0,.25,.5,.75,1].map(t=>[t*hours,t*wh]),{axes:'Horas / Wh',labels:true}));
  }),chart);panel.append(demo);
  answer=()=>controls.map(x=>x.value);
 }else if(stage==='demanda'){
  const sorted=select(panel,'Orden',['Instalación','Mayor crecimiento'],'Instalación'),table=element('div');
  const draw=()=>{
   const records=buildings.map((name,i)=>({name,before:previous[i],now:demands[0][i]}));
   if(sorted.value==='Mayor crecimiento')records.sort((a,b)=>(b.now-b.before)-(a.now-a.before));
   table.replaceChildren(...records.map(r=>element('p',r.name+' · '+r.before+' → '+r.now+' · +'+(r.now-r.before))),
    dataGraph('Barras',records.map((r,i)=>[i+1,r.now-r.before]),{axes:'Instalación / crecimiento',labels:true}));
  };
  sorted.addEventListener('change',draw);panel.append(table);draw();
  const fields=[select(panel,'Diferencia total',['30','45','55'],old[0]),select(panel,'Mayor crecimiento',buildings,old[1]),
   select(panel,'Demanda estable',['Colegio y alumbrado','Nova y Aurora','Comercios y Nexus'],old[2])];answer=()=>fields.map(x=>x.value);
 }else if(stage==='archivo'){
  const seen=new Set<string>(),view=element('article');
  docs.forEach(([title,note])=>panel.append(button(title,()=>{seen.add(title);view.replaceChildren(element('h3',title),element('p',note));})));
  panel.append(view);answer=()=>docs.flatMap(([title])=>seen.has(title)?[title]:[]);
 }else if(stage==='red'){
  const order=[...old.length?old:['1','7','0','2','3','4','5','6']],map=element('div'),detail=element('p'),list=element('ol');
  let zoom=1;
  const draw=()=>{
   const result=scenario(0,data.presupuesto??[],order);
   map.replaceChildren(energyMap(result.covered,result.allocated,zoom,i=>{detail.textContent=buildings[i]+' · '+result.allocated[i]+' / '+result.demand[i]+' unidades';}));
   list.replaceChildren(...order.map((value,i)=>{
    const li=element('li',buildings[Number(value)]),up=button('Subir '+buildings[Number(value)],()=>{
     [order[i-1],order[i]]=[order[i],order[i-1]];draw();
    });up.disabled=i<=2;li.append(up);return li;
   }));
  };
  panel.append(element('p','Centro Médico y Alumbrado reciben prioridad. Ordena el resto para decidir qué necesidades atender primero.'),map,detail,list,
   button('Ampliar o reducir mapa',()=>{zoom=zoom===1?1.3:1;draw();}));draw();answer=()=>order;
 }else if(stage==='presupuesto'){
  const picked=new Set(old),summary=element('section');
  const notes=['+30 unidades','+20 en mañana, +14 en tarde','+10 a +25 por escenario','Hasta 15 de demanda no esencial','Reserva inicial de 15 unidades','Supervisión','Planificación','Preparación del personal'];
  const controls=resources.map(([name,price],i)=>button(name,()=>{
   if(!picked.delete(name)&&cost([...picked])+price<=100)picked.add(name);draw();
  }));
  const draw=()=>{
   controls.forEach((control,i)=>{
    const [name,price]=resources[i];control.textContent=(picked.has(name)?'✓ ':'')+name+' · '+price+' · '+notes[i];control.setAttribute('aria-pressed',String(picked.has(name)));control.disabled=!picked.has(name)&&cost([...picked])+price>100;
   });
   summary.replaceChildren(element('p',cost([...picked])+' / 100 unidades'),...scenarios.map((name,i)=>{
    const r=scenario(i,[...picked],data.red??defaultOrder);
    return element('p',name+' · Generación '+r.generation+' · Demanda '+sum(r.demand)+' · Reserva usada '+r.discharged+' · Pendiente '+r.pending);
   }));
  };
  panel.append(...controls,summary);draw();answer=()=>[...picked];
 }else if(stage==='pruebas'||stage==='monitoreo'){
  const seen=new Set<string>(),view=element('section');
  let index=0;
  const building=select(panel,'Edificio',['Todos',...buildings],'Todos');
  const sector=select(panel,'Sector',['Todos','Esenciales','Otros'],'Todos');
  const period=select(panel,'Periodo',['Escenario actual','Plan anterior'],'Escenario actual');
  const resource=select(panel,'Tipo de recurso',['Todos','Generación','Reserva','Eficiencia'],'Todos');
  const draw=()=>{
   const plan=data.presupuesto??[],r=scenario(index,plan,data.red??defaultOrder);
   const subset=buildings.flatMap((name,i)=>(building.value==='Todos'||building.value===name)&&
    (sector.value==='Todos'||(sector.value==='Esenciales')===[1,7].includes(i))?[i]:[]);
   const metric=resource.value==='Reserva'?'Reserva usada '+r.discharged:resource.value==='Eficiencia'?'Reducción no esencial '+(sum(demands[index])-sum(r.demand)):'Generación '+r.generation;
   view.replaceChildren(element('h3',scenarios[index]),element('p',metric+' · Demanda '+sum(r.demand)+' · Reserva restante '+r.remaining+' · Pendiente '+r.pending),
    energyMap(r.covered,r.allocated),dataGraph('Barras',subset.map(i=>[i+1,period.value==='Plan anterior'?previous[i]:r.demand[i]]),{axes:'Edificio / demanda virtual',labels:true}),
    ...subset.map(i=>element('p',buildings[i]+' · '+r.allocated[i]+' / '+r.demand[i])));
  };
  [building,sector,period,resource].forEach(x=>x.addEventListener('change',draw));
  scenarios.forEach((label,i)=>panel.append(button(label,()=>{index=i;seen.add(label);draw();})));
  panel.append(view,button('Revisar recursos',()=>open('presupuesto')));draw();
  answer=()=>scenarios.filter(x=>seen.has(x));
 }else if(stage==='seguridad'){
  const fields=safety.map(([label,...options],i)=>{
   const field=select(panel,label,options,options[Number(old[i])]);field.addEventListener('change',()=>{status.textContent=field.selectedIndex===3?'La evaluación profesional sigue pendiente.':'El equipo responsable recibe la observación.';});return field;
  });answer=()=>fields.map((x,i)=>String(safety[i].slice(1).indexOf(x.value)));
 }else if(stage==='diagnostico'||stage==='renovables'||stage==='eficiencia'){
  const rows=stage==='diagnostico'?diagnosis:stage==='renovables'?
   [['Día soleado','Solar'],['Noche con viento','Eólica'],['Condiciones variables','Combinar fuentes']]:
   [['Iluminación: mismo servicio con 50 W en vez de 100 W durante 5 h','Iluminación equivalente'],['Administración: tareas opcionales fuera de horario','Pausar recursos no esenciales'],['Industria: registro de horas duplicado','Revisar tiempos de uso']];
  if(stage==='renovables')panel.append(element('p',renewable.join(' · ')+'. La disponibilidad depende de las condiciones y del escenario.'));
  const fields=rows.map(([label,expected],i)=>{
   const x=select(panel,label,rows.map(row=>row[1]),old[i]);x.addEventListener('change',()=>{status.textContent=x.value===expected?(stage==='eficiencia'&&i===0?'500 Wh frente a 250 Wh con iluminación equivalente.':'La propuesta coincide con la evidencia del ejercicio.'):'Revisa el escenario antes de elegir.';});return x;
  });answer=()=>fields.map(x=>x.value);
 }else if(stage==='mantenimiento'){
  const fields=maintenance.map((name,i)=>select(panel,name,['Semanal','Mensual'],old[i])),calendar=element('div','','data-grid');
  const draw=()=>calendar.replaceChildren(...['Semanal','Mensual'].map(period=>{
   const card=element('article');card.append(element('h3',period),...maintenance.flatMap((name,i)=>fields[i].value===period?[element('p',name)]:[]));return card;
  }));
  fields.forEach(x=>x.addEventListener('change',draw));panel.append(calendar);draw();answer=()=>fields.map(x=>x.value);
 }else if(stage==='centro'){
  const name=field(panel,'Nombre',old[0]??'Energía Horizonte'),color=select(panel,'Color',['Azul','Ámbar','Verde'],old[1]??'Azul'),picks=new Set(old.slice(2)),view=element('div','','data-map');
  const draw=()=>{
   view.style.setProperty('--energy-accent',({'Azul':'#526da8','Ámbar':'#805326','Verde':'#356b5b'} as Record<string,string>)[color.value]??'#526da8');
   view.replaceChildren(...furniture.map(label=>element('span',picks.has(label)?label:'Espacio libre',picks.has(label)?'data-active energy-center-active':'')));
  };
  color.addEventListener('change',draw);
  furniture.forEach(label=>panel.append(button(label,()=>{if(!picks.delete(label))picks.add(label);draw();})));panel.append(view);draw();
  answer=()=>[name.value.trim(),color.value,...picks];
 }
 if(main!==''||stage!=='pruebas')panel.append(status,button('Guardar',()=>{
  const values=answer();if(energyValid(stage,values))submit(values);else status.textContent='Completa las comprobaciones y revisa las selecciones.';
 }));
 panel.append(button('Volver',back));
}
