import {element,type MobileUi} from './mobileUi.ts';

export function dataScienceScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(answer:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={limpieza:'Laboratorio de datos',estadistica:'Laboratorio estadístico',graficos:'Editor de gráficos',regresion:'Correlación y regresión',obras:'Registro de obras y cierres',normal:'Distribución normal',modelo:'Entrena un modelo',sobreajuste:'El problema del sobreajuste',tablero:'Dashboard de movilidad',etica:'Ética y privacidad'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen data-screen'),status=element('p');
 status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tools=element('nav','','dental-tools');
 tools.setAttribute('aria-label','Laboratorios de datos');
 for(const [id,label] of [['limpieza','Datos'],['estadistica','Estadística'],['graficos','Gráficos'],['modelo','Modelos'],['tablero','Resultados']]){
  const control=button(label,()=>open(id));
  control.disabled=id!==main&&id!==stage&&!optional.includes(id)&&!data[id];control.setAttribute('aria-pressed',String(id===stage));tools.append(control);
 }
 const extras=element('details'),extraTools=element('div','','dental-tools');
 extras.append(element('summary','Laboratorios opcionales'),extraTools);
 for(const id of optional)extraTools.append(button(titles[id],()=>open(id)));
 panel.append(tools,extras);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,choices:string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  field.add(new Option('Elige una opción',''));choices.forEach(choice=>field.add(new Option(choice,choice)));
  field.value=initial;row.append(field);parent.append(row);return field;
 };
 const nameField=(label:string,initial:string)=>{
  const row=element('label',label,'case-board-row'),field=element('input');field.type='text';field.maxLength=48;field.value=initial;
  row.append(field);panel.append(row);return field;
 };
 const range=(label:string,min:number,max:number,value:number)=>{
  const row=element('label',label,'case-board-row'),field=element('input');field.type='range';field.min=String(min);field.max=String(max);field.value=String(value);
  row.append(field);panel.append(row);return field;
 };
 let values=()=>[] as string[];
 let ready=()=>true;
 let graphZoom=1;
 const magnify=(draw:()=>void)=>{
  const row=element('div','','dental-tools');
  row.append(button('Ampliar gráfico',()=>{graphZoom=Math.min(1.25,graphZoom+.125);draw();}),button('Reducir gráfico',()=>{graphZoom=Math.max(1,graphZoom-.125);draw();}));
  panel.append(row);
 };
 if(stage==='limpieza'){
  panel.append(element('p','Seis filas ficticias · ID, sector, hora, pasajeros, vehículos, minutos y vía.'));
  const errors=[
   ['Registro duplicado','Conservar ambas copias'],['Dato faltante','Sustituir por cero'],['Formato de hora','Convertir a 02:15'],
   ['Valor imposible','Mantener −5 pasajeros'],['Valor atípico','Eliminar por ser diferente']
  ];
  const picks:HTMLSelectElement[]=[],count=element('p');
  rows.forEach((cells,i)=>{
   const row=element('article','','data-row');
   const fields=cells.map((v,n)=>element('span',['ID','Sector','Hora','Pasajeros','Vehículos','Minutos','Vía'][n]+' · '+(v||'Sin dato')));
   row.append(...fields);panel.append(row);
   if(i===0)return;
   const n=i-1;
   const field=select(row,errors[n][0],[errors[n][1],cleanActions[n]],old[n]);picks.push(field);
   const update=()=>{
    const correct=field.value===cleanActions[n];
    fields[0].textContent='ID · '+cells[0]+(n===0&&correct?' · copia excluida':'');
    if(n===1)fields[5].textContent=correct?'Minutos · faltante, para revisión':'Minutos · sin dato';
    if(n===2)fields[2].textContent='Hora · '+(correct?'14:15':cells[2]);
    if(n===3)fields[3].textContent='Pasajeros · '+(correct?'inválido, para revisión':cells[3]);
    if(n===4)fields[5].textContent='Minutos · 78'+(correct?' · desvío confirmado':'');
    const done=picks.map((p,j)=>p.value===cleanActions[j]);
    count.textContent=done.filter(Boolean).length+' / 5 decisiones verificadas · Duplicados '+Number(!!done[0])+' · Faltantes '+Number(!!done[1])+' · Formatos '+Number(!!done[2])+' · Pendientes de la fuente '+(Number(!!done[1])+Number(!!done[3]));
   };
   field.addEventListener('change',update);update();
  });
  panel.append(count);values=()=>picks.map(p=>p.value);
 }else if(stage==='estadistica'){
  const last=range('Modificar el último tiempo (min)',20,75,50),preview=element('div'),detail=element('p');
  const metrics=['Media','Mediana','Moda','Mínimo','Máximo','Rango','Varianza poblacional','Desviación estándar poblacional'];
  const descriptions=['Reparte el total entre todos los datos.','Valor central de los datos ordenados.','Valor que se repite con mayor frecuencia.','Menor valor observado.','Mayor valor observado.','Distancia entre mínimo y máximo.','Promedio de las distancias cuadradas a la media, en min².','Raíz de la varianza, en minutos.'];
  let current=0;
  const draw=()=>{
   const values=[...times.slice(0,-1),Number(last.value)],stats=descriptive(values);
   const results=[number(stats.average),number(stats.median),stats.mode.join(', ')||'Sin moda',stats.min,stats.max,stats.range,number(stats.variance),number(stats.deviation)];
   preview.replaceChildren(element('p',values.join(', ')+' min'),dataGraph('Líneas',values.map((n,i)=>[i+1,n]),{lines:[[[1,stats.average],[10,stats.average]]],axes:'Observación / minutos',labels:true}));
   detail.textContent=metrics[current]+' · '+results[current]+' · '+descriptions[current];
  };
  last.addEventListener('input',draw);
  panel.append(...metrics.map((label,i)=>button(label,()=>{current=i;draw();})),preview,detail);draw();
  const qs=[select(panel,'¿Qué indicador señala el centro del listado ordenado?',['Media','Mediana','Rango'],old[0]),
   select(panel,'¿Cuál muestra el tiempo más repetido?',['Desviación','Máximo','Moda'],old[1]),
   select(panel,'¿Qué pasa si el último valor aumenta?',['La media sube','La media baja','La media no cambia'],old[2])];
  values=()=>qs.map(field=>field.value);
 }else if(stage==='graficos'){
  const type=select(panel,'Tipo',chartTypes,old[0]??chartTypes[0]),title=nameField('Título',old[1]??graphTitle);
  const color=select(panel,'Color',colors,old[2]??colors[0]),scale=select(panel,'Escala vertical',['Completa','Enfocada'],old[3]??'Completa');
  const filter=select(panel,'Sector',['Todos',...sectors],old[4]??'Todos'),labels=select(panel,'Etiquetas',['Etiquetas','Sin etiquetas'],old[5]??'Etiquetas');
  const variable=select(panel,'Eje X en dispersión',features,old[12]??features[0]);
  panel.append(element('p','La variable vertical muestra minutos, salvo en el histograma, que cuenta registros.'));
  const graph=element('div'),point=element('p');point.setAttribute('role','status');
  const draw=()=>{
   const subset=samples.filter(row=>filter.value==='Todos'||row.sector===filter.value);
   graph.replaceChildren(element('h3',title.value||graphTitle),dataGraph(type.value,chartPoints(type.value,subset,variable.value),
    {color:color.value,focused:scale.value==='Enfocada',labels:labels.value==='Etiquetas',zoom:graphZoom,axes:axes(type.value,variable.value),inspect:value=>{point.textContent=value;}}));
  };
  [type,title,color,scale,filter,labels,variable].forEach(field=>field.addEventListener('input',draw));
  magnify(draw);panel.append(graph,point);draw();
  const fields=chartQuestions.map((q,i)=>select(panel,q,chartTypes,old[6+i]));
  values=()=>[type.value,title.value.trim(),color.value,scale.value,filter.value,labels.value,...fields.map(field=>field.value),'Interpretado',variable.value];
 }else if(stage==='regresion'){
  const moved=range('Tiempo del último punto',20,70,Number(old[1]??45)),prediction=range('Pasajeros para estimar',100,350,225);
  const plot=element('div'),results=element('p');
  const draw=()=>{
   const ys=[...journey.slice(0,-1),Number(moved.value)],model=linear(passengers,ys);
   const estimate=(x:number)=>model.intercept+model.slope*x;
   plot.replaceChildren(dataGraph('Dispersión',passengers.map((x,i)=>[x,ys[i]]),{lines:[[[100,estimate(100)],[350,estimate(350)]]],zoom:graphZoom,labels:true,axes:'Pasajeros / minutos',inspect:v=>{status.textContent=v;}}));
   results.textContent='Pendiente '+model.slope.toFixed(4)+' · Intercepto '+number(model.intercept)+' · r '+(model.correlation?.toFixed(3)??'indefinido')+' · Último punto '+moved.value+' min · Estimación a '+prediction.value+' pasajeros: '+number(estimate(Number(prediction.value)))+' min';
  };
  moved.addEventListener('input',draw);prediction.addEventListener('input',draw);magnify(draw);panel.append(plot,results,element('p','r positivo indica asociación creciente. r negativo, decreciente. Un r cercano a cero indica poca asociación lineal. La recta informa sobre este rango observado.'));
  const field=select(panel,'¿Qué permite afirmar la recta?',['Asociación, no causalidad','Causa confirmada'],old[0]);draw();
  values=()=>[field.value,moved.value];
 }else if(stage==='obras'){
  const plot=element('div');let separated=false;
  const draw=()=>plot.replaceChildren(dataGraph('Dispersión',roads.map(row=>separated?row:row.slice(0,2)),{axes:'Pasajeros / minutos',zoom:graphZoom,labels:true,inspect:v=>{status.textContent=v;}}));
  panel.append(element('p','Norte y Centro registraron cierres parciales en recorridos de tarde. Hubo cambios de ruta y desvíos temporales.'),plot);
  panel.append(button('Separar por estado de la vía',()=>{
   separated=true;draw();status.textContent='Turquesa: vía abierta. Amarillo: cierre parcial. A 200 pasajeros, 24 min frente a 36 min. Otras diferencias también podrían influir.';
  }));magnify(draw);draw();values=()=>separated?['Comparado']:[];
 }else if(stage==='normal'){
  const center=range('Media (min)',20,40,30),deviation=range('Desviación (min)',1,10,5),lower=range('Umbral inferior',0,65,35),upper=range('Umbral superior',0,65,40);
  const type=select(panel,'Área',['Mayor que el umbral inferior','Menor que el umbral inferior','Entre umbrales'],'Mayor que el umbral inferior');
  const graph=element('div'),info=element('p');
  const draw=()=>{
   const m=Number(center.value),s=Number(deviation.value),lo=Number(lower.value),hi=Number(upper.value);
   const mode=type.selectedIndex-1,cdf=(x:number)=>normalCdf((x-m)/s);
   const p=mode===0?1-cdf(lo):mode===1?cdf(lo):Math.abs(cdf(hi)-cdf(lo));
   const coords=Array.from({length:101},(_,i)=>m+(i-50)*s/10).map(x=>[x,Math.exp(-(((x-m)/s)**2)/2)/(s*Math.sqrt(2*Math.PI))]);
   const band=coords.filter(([x])=>mode===0?x>=lo:mode===1?x<=lo:x>=Math.min(lo,hi)&&x<=Math.max(lo,hi));
   graph.replaceChildren(dataGraph('Dispersión',[],{area:band,lines:[coords],axes:'Minutos / densidad'}));
   info.textContent='Media '+m+' · Desviación '+s+' · z = ('+lo+' − '+m+') / '+s+' = '+number((lo-m)/s)+' · Área aproximada '+number(p*100)+' %'+(mode===2?' · Umbral superior '+hi:'');
  };
  [center,deviation,lower,upper,type].forEach(field=>field.addEventListener('input',draw));
  panel.append(graph,info,element('p','El cálculo depende de que una normal sea una aproximación razonable para estos tiempos ficticios.'));draw();values=()=>['Modelo aproximado'];
 }else if(stage==='modelo'){
  const model=select(panel,'Modelo',models,old[0]??models[0]);
  const controls=element('fieldset');controls.append(element('legend','Variables'));
  const fields=features.map((label,i)=>{
   const row=element('label',label,'case-board-row'),input=element('input');input.type='checkbox';input.checked=old.slice(1).includes(String(i))||!old.length;
   row.prepend(input);controls.append(row);return input;
  });
  const output=element('section');panel.append(controls);
  let prepared=false,predict:ReturnType<typeof fits>|undefined,evaluated=false,locked=false;
  const chosen=()=>model.value===models[0]?[]:model.value===models[1]?['0']:fields.flatMap((field,i)=>field.checked?[String(i)]:[]);
  values=()=>[model.value,...chosen()];
  const reset=()=>{
   predict=undefined;evaluated=false;locked=false;output.replaceChildren();
   fields.forEach((input,i)=>{input.disabled=model.value!==models[2];if(input.disabled)input.checked=model.value===models[1]&&i===0;});
  };
  [model,...fields].forEach(field=>field.addEventListener('change',reset));reset();
  panel.append(button('Preparar datos',()=>{
   prepared=true;status.textContent='60 filas sintéticas · 42 para aprender · 9 para comparar · 9 reservadas para la prueba final.';
  }),button('Entrenar modelo',()=>{
   if(!prepared||!validData(stage,values())){status.textContent='Prepara los datos y elige al menos dos variables para la regresión múltiple.';return;}
   predict=fits(model.value,chosen().map(Number));evaluated=false;locked=false;output.replaceChildren();status.textContent='Modelo ajustado con 42 registros de entrenamiento.';
  }),button('Evaluar modelo',()=>{
   if(!predict){status.textContent='Entrena primero.';return;}
   evaluated=true;output.replaceChildren(element('p','Error medio · Entrenamiento '+number(mae(splits.train,predict))+' min · Validación '+number(mae(splits.validation,predict))+' min'),
    dataGraph('Dispersión',splits.validation.map(row=>[row.y,predict!(row.x)]),{axes:'Observado / pronosticado (min)',labels:true,inspect:v=>{status.textContent=v;}}));
  }),button('Comparar resultados',()=>{
   if(!prepared){status.textContent='Prepara los datos primero.';return;}
   status.textContent=models.map(name=>name+' · '+number(mae(splits.validation,fits(name,[0,1,2,3])))+' min').join(' | ');
  }),button('Confirmar modelo y abrir prueba final',()=>{
   if(!evaluated||!predict){status.textContent='Evalúa primero en validación.';return;}
   if(locked)return;
   locked=true;model.disabled=true;fields.forEach(input=>input.disabled=true);
   const steps=panel.querySelectorAll<HTMLButtonElement>('button');
   for(const step of steps)if(step.textContent==='Entrenar modelo'||step.textContent==='Evaluar modelo')step.disabled=true;
   output.append(element('p','Prueba final · Error medio '+number(mae(splits.test,predict))+' min. El modelo resume relaciones sintéticas y su alcance depende de los datos.'));
  }),button('Realizar predicción',()=>{
   if(!predict){status.textContent='Entrena primero.';return;}
   status.textContent='Ejemplo · 200 pasajeros, 10 vehículos, vía abierta a las 10:00 · '+number(predict([200,10,0,10]))+' min estimados.';
  }),output);
  ready=()=>{if(locked)return true;status.textContent='Entrena, evalúa y confirma el modelo antes de guardar.';return false;};
 }else if(stage==='sobreajuste'){
  const set=select(panel,'Conjunto',['Entrenamiento','Validación'],'Entrenamiento'),graph=element('div'),report=element('p');
  const train=[20,28,25,36,34,45].map((y,i)=>[i+1,y]);
  const validation=[23,26,30,33,37].map((y,i)=>[i+1.5,y]);
  const regression=linear(train.map(p=>p[0]),train.map(p=>p[1]));
  const flat=()=>mean(train.map(p=>p[1])),balanced=(x:number)=>regression.intercept+regression.slope*x;
  const complex=(x:number)=>train.reduce((sum,[a,y])=>sum+y*train.filter(p=>p[0]!==a).reduce((factor,[b])=>factor*(x-b)/(a-b),1),0);
  const draw=()=>{
   const points=set.value==='Validación'?validation:train;
   const curves=[flat,balanced,complex];
   graph.replaceChildren(dataGraph('Dispersión',points,{lines:curves.map(fn=>Array.from({length:41},(_,i)=>[1+i/8,fn(1+i/8)])),axes:'Observación / minutos'}));
   report.textContent=curves.map((fn,i)=>['Simple','Equilibrado','Complejo'][i]+' · '+number(mean(points.map(([x,y])=>Math.abs(y-fn(x)))))+' min').join(' | ');
  };
  set.addEventListener('change',draw);panel.append(graph,report);draw();
  const q=select(panel,'¿Qué ayuda a detectar sobreajuste?',['Comparar validación','Elegir menor error de entrenamiento','Elegir curva más compleja'],old[0]);values=()=>[q.value];
 }else if(stage==='tablero'){
  const title=nameField('Título',old[0]??graphTitle),color=select(panel,'Color',colors,old[1]??colors[0]);
  const first=select(panel,'Primer indicador',dashboardMetrics,old[2]??dashboardMetrics[0]),second=select(panel,'Segundo indicador',dashboardMetrics,old[3]??dashboardMetrics[2]);
  const tiles=dashboardPanels.map((label,i)=>select(panel,'Espacio '+(i+1),dashboardPanels,old[i+4]??label));
  const sector=select(panel,'Sector inicial',['Todos',...sectors],old[7]??'Todos'),road=select(panel,'Vía inicial',['Todas','Abierta','Cierre parcial'],old[8]??'Todas');
  values=()=>[title.value.trim(),color.value,first.value,second.value,...tiles.map(tile=>tile.value),sector.value,road.value];
  const preview=element('div'),draw=()=>preview.replaceChildren(mobilityDashboard(values(),data.modelo??[],data.graficos?.[0]));
  [title,color,first,second,...tiles,sector,road].forEach(field=>field.addEventListener('input',draw));panel.append(preview);draw();
 }else if(stage==='etica'){
  const answers:string[]=[],detail=element('div');let turn=0;
  const draw=()=>{
   const [prompt,...options]=ethics[turn];detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+prompt));
   options.slice(0,3).forEach((label,i)=>detail.append(button(label,()=>{answers[turn]=String(i);status.textContent=options[i+3];advance.disabled=false;})));
  };
  const advance=button('Continuar',()=>{if(++turn===ethics.length){submit(answers);return;}status.textContent='';advance.disabled=true;draw();});
  advance.disabled=true;draw();panel.append(detail,status,advance,button('Volver',back));return;
 }
 panel.append(status,button('Guardar',()=>{
  if(!ready())return;
  const answers=values();
  if(validData(stage,answers))submit(answers);else status.textContent='Revisa las selecciones antes de guardar.';
 }),button('Volver',back));
}
import {chartQuestions,chartTypes,cleanActions,dashboardMetrics,dashboardPanels,descriptive,ethics,features,fits,journey,linear,mae,mean,models,normalCdf,optional,passengers,roads,rows,samples,sectors,splits,times,validData} from './dataScience.ts';

const colors=['Turquesa','Violeta','Amarillo'],inks=['#78dfcb','#c6a6fc','#f6d176'];
type Point=number[];
export function dataGraph(type:string,points:Point[],options:{color?:string;focused?:boolean;labels?:boolean;lines?:Point[][];area?:Point[];zoom?:number;axes?:string;inspect?:(value:string)=>void}={}){
 const canvas=element('canvas','','river-art data-graph');canvas.width=330;canvas.height=170;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',type+' · '+(options.axes??'Datos del escenario')+' · '+points.map(p=>p.slice(0,2).map(n=>+n.toFixed(2)).join(', ')).join(' | '));
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 ctx.fillStyle='#222240';ctx.fillRect(0,0,330,170);
 if(!points.length&&!options.lines?.some(line=>line.length)){ctx.fillStyle='#fff1cd';ctx.font='14px monospace';ctx.fillText('Sin registros para este filtro',25,85);return canvas;}
 const values=[...points,...(options.lines??[]).flat()];
 const xmin=Math.min(...values.map(p=>p[0])),xmax=Math.max(...values.map(p=>p[0]));
 const ymin=options.focused?Math.min(...values.map(p=>p[1])):Math.min(0,...values.map(p=>p[1])),ymax=Math.max(...values.map(p=>p[1]));
 const plotWidth=280*(options.zoom??1);
 const x=(n:number)=>32+(n-xmin)/(xmax-xmin||1)*plotWidth;
 const y=(n:number)=>142-(n-ymin)/(ymax-ymin||1)*111;
 const ink=inks[Math.max(0,colors.indexOf(options.color??''))];
 const dots:{x:number;y:number;label:string}[]=[];
 const line=(coords:Point[],stroke:string)=>{
  ctx.strokeStyle=stroke;ctx.beginPath();coords.forEach(([a,b],i)=>i?ctx.lineTo(x(a),y(b)):ctx.moveTo(x(a),y(b)));ctx.stroke();
 };
 ctx.lineWidth=1;ctx.strokeStyle='#b5a8d1';ctx.beginPath();ctx.moveTo(32,25);ctx.lineTo(32,142);ctx.lineTo(316,142);ctx.stroke();
 ctx.fillStyle='#efe4d4';ctx.font='10px monospace';ctx.fillText(String(+ymax.toFixed(2)),2,28);
 ctx.fillText(String(+ymin.toFixed(2)),2,143);ctx.fillText(options.axes??'',34,164);
 if(type==='Barras'||type==='Histograma'){
  const width=Math.min(24,245/points.length);
  points.forEach(([a,b],i)=>{
   const px=46+i*(264/points.length),py=y(b);
   ctx.fillStyle=ink;ctx.fillRect(px,py,width,Math.max(1,142-py));
   if(options.labels){ctx.fillStyle='#fff4df';ctx.fillText(String(+a.toFixed(1)),px,155);}
   dots.push({x:px+width/2,y:py,label:'Grupo '+a+' · '+(+b.toFixed(2))});
  });
 }else if(type==='Caja'){
  const sorted=points.map(p=>p[1]).sort((a,b)=>a-b);
  const quantile=(p:number)=>{const k=(sorted.length-1)*p,i=Math.floor(k);return sorted[i]+(sorted[Math.ceil(k)]-sorted[i])*(k-i);};
  const [lo,q1,mid,q3,hi]=[0,.25,.5,.75,1].map(quantile);
  const half=1.5*(q3-q1),regular=sorted.filter(v=>v>=q1-half&&v<=q3+half);
  const pos=(n:number)=>44+(n-lo)/(hi-lo||1)*244;
  ctx.fillStyle=ink;ctx.fillRect(pos(q1),62,Math.max(2,pos(q3)-pos(q1)),28);
  ctx.strokeStyle='#eee0cd';ctx.beginPath();ctx.moveTo(pos(regular[0]),76);ctx.lineTo(pos(regular.at(-1)!),76);
  ctx.moveTo(pos(mid),58);ctx.lineTo(pos(mid),94);ctx.stroke();
  for(const n of sorted.filter(v=>!regular.includes(v))){ctx.fillStyle=inks[2];ctx.fillRect(pos(n)-2,74,4,4);}
  [lo,q1,mid,q3,hi].forEach((n,i)=>{if(options.labels)ctx.fillText(String(+n.toFixed(1)),pos(n),112+12*(i%2));dots.push({x:pos(n),y:76,label:['Mínimo','Q1','Mediana','Q3','Máximo'][i]+' · '+(+n.toFixed(2))+' min'});});
 }else{
  if(options.area?.length){
   ctx.fillStyle='#446d76';ctx.beginPath();
   ctx.moveTo(x(options.area[0][0]),y(0));
   for(const [a,b] of options.area)ctx.lineTo(x(a),y(b));
   ctx.lineTo(x(options.area.at(-1)![0]),y(0));ctx.closePath();ctx.fill();
  }
  if(type==='Líneas')line(points,ink);
  options.lines?.forEach((coords,i)=>line(coords,inks[(i+1)%3]));
  points.forEach(([a,b,group])=>{
   const px=x(a),py=y(b);
   ctx.fillStyle=group===1?inks[2]:ink;ctx.fillRect(px-2,py-2,5,5);
   dots.push({x:px,y:py,label:(+a.toFixed(2))+' · '+(+b.toFixed(2))+(group===undefined?'':group?' · Cierre parcial':' · Vía abierta')});
  });
  if(options.labels){ctx.fillStyle='#efe4d4';ctx.fillText(String(+xmin.toFixed(1)),33,154);ctx.fillText(String(+xmax.toFixed(1)),290,154);}
 }
 if(options.inspect)canvas.addEventListener('click',event=>{
  const bounds=canvas.getBoundingClientRect(),px=(event.clientX-bounds.left)*330/bounds.width,py=(event.clientY-bounds.top)*170/bounds.height;
  const d=(point:typeof dots[number])=>Math.hypot(point.x-px,point.y-py);
  const closest=[...dots].sort((a,b)=>d(a)-d(b))[0];
  if(closest)options.inspect!(closest.label);
 });
 return canvas;
}

function chartPoints(type:string,data:typeof samples,variable='Pasajeros'){
 if(type==='Barras')return sectors.flatMap((name,i)=>{
  const subset=data.filter(r=>r.sector===name);return subset.length?[[i+1,mean(subset.map(r=>r.y))]]:[];
 });
 if(type==='Líneas')return Array.from({length:6},(_,i)=>i+1).flatMap(day=>{
  const subset=data.filter(r=>r.day===day);return subset.length?[[day,mean(subset.map(r=>r.y))]]:[];
 });
 if(type==='Histograma'){
  const bins=new Map<number,number>();
  for(const row of data){const bin=Math.floor(row.y/5)*5;bins.set(bin,(bins.get(bin)??0)+1);}
  return [...bins].sort((a,b)=>a[0]-b[0]);
 }
 const index=Math.max(0,features.indexOf(variable));
 return data.map(r=>[r.x[index],r.y]);
}
const axes=(type:string,variable='Pasajeros')=>type==='Barras'?'Sector (1–8) / minutos':type==='Líneas'?'Día / minutos':type==='Histograma'?'Límite inferior (min) / frecuencia':type==='Caja'?'Tiempos de desplazamiento (min)':variable+' / minutos';
const number=(n:number)=>n.toFixed(2);
const graphTitle='Movilidad de Ciudad Horizonte';

export function mobilityDashboard(saved:string[],model:string[],type='Barras'){
 const [title,color,first,second,...rest]=saved;
 const view=element('section','','data-dashboard');view.append(element('h2',title));
 const filter=(label:string,options:string[],initial:string)=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  for(const value of options)field.add(new Option(value,value));
  field.value=initial;row.append(field);view.append(row);return field;
 };
 const sector=filter('Sector',['Todos',...sectors],rest[3]);
 const road=filter('Vía',['Todas','Abierta','Cierre parcial'],rest[4]);
 const hour=filter('Horario',['Todos','Mañana','Tarde'],'Todos');
 const grid=element('div','','data-grid');view.append(grid);
 const [name,...selection]=model;
 const error=name?mae(splits.validation,fits(name,selection.map(Number))):undefined;
 const draw=()=>{
  const subset=samples.filter(r=>(sector.value==='Todos'||r.sector===sector.value)&&(road.value==='Todas'||r.x[2]===Number(road.value==='Cierre parcial'))&&
   (hour.value==='Todos'||(r.x[3]<12)===(hour.value==='Mañana')));
  const v=subset.map(r=>r.y),stats=v.length?descriptive(v):undefined;
  const bars=chartPoints('Barras',subset).sort((a,b)=>b[1]-a[1]);
  const metrics=[stats?number(stats.average)+' min':'Sin registros',stats?number(stats.median)+' min':'Sin registros',String(v.length),
   bars.length?sectors[bars[0][0]-1]:'Sin registros',subset.filter(r=>r.x[2]===0).length+' abiertas / '+subset.filter(r=>r.x[2]===1).length+' con cierres',
   error===undefined?'Sin modelo':number(error)+' min · validación general'];
  grid.replaceChildren(...[first,second].map(label=>element('p',label+' · '+metrics[dashboardMetrics.indexOf(label)])));
  for(const panel of rest.slice(0,3)){
   const tile=element('article');tile.append(element('h3',panel));
   if(panel==='Gráfico')tile.append(dataGraph(type,chartPoints(type,subset),{color,axes:axes(type),labels:true}));
   if(panel==='Mapa'){
    const map=element('div','','data-map');sectors.forEach((label,i)=>{
     const count=subset.filter(r=>r.sector===label).length;
     map.append(element('span',(i+1)+'. '+label+' · '+count,count?'data-active':''));
    });tile.append(map);
   }
   if(panel==='Tabla'){
    const table=element('div','','data-table');subset.slice(0,8).forEach(row=>table.append(element('p',row.sector+' · '+row.x[3]+':00 · '+number(row.y)+' min')));
    if(!subset.length)table.append(element('p','Sin registros para los filtros.'));
    tile.append(table);
   }
   grid.append(tile);
  }
 };
 [sector,road,hour].forEach(field=>field.addEventListener('change',draw));draw();return view;
}

export function dataSummary(data:Record<string,string[]>){
 const panel=element('section'),[model,...selection]=data.modelo??[];
 panel.append(element('p','Filas revisadas · '+(data.limpieza?rows.length:0)+' · Inconsistencias tratadas · '+(data.limpieza?.length??0)));
 if(data.estadistica)panel.append(element('p','Media 33 min · Mediana 30 min · Moda 30 min · Varianza 81 min² · Desviación 9 min'));
 if(model){
  const predict=fits(model,selection.map(Number));
  panel.append(element('p','Modelo · '+model+' · '+(selection.map(i=>features[Number(i)]).join(', ')||'Promedio de entrenamiento')),
   element('p','Error absoluto medio · validación '+number(mae(splits.validation,predict))+' min · prueba '+number(mae(splits.test,predict))+' min'));
 }
 if(data.graficos){
  const [type,title,color,scale,sector,labels]=data.graficos;
  const variable=data.graficos[12];
  panel.append(element('h3',title),dataGraph(type,chartPoints(type,samples.filter(r=>sector==='Todos'||r.sector===sector),variable),{color,focused:scale==='Enfocada',labels:labels==='Etiquetas',axes:axes(type,variable)}));
 }
 if(data.tablero)panel.append(mobilityDashboard(data.tablero,data.modelo??[],data.graficos?.[0]));
 return panel;
}
