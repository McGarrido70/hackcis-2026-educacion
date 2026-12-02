import { calculator } from './accountingUi.ts';
import { baseCost,investments,markets,measures,revenue,risks,routes,terms } from './trade.ts';
import { element,type MobileUi } from './mobileUi.ts';

const dollars=(value:number)=>'USD '+String(value).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
export function tradeMap(vehicle='Barco',route='directa',port=false){
 const map=element('div','','trade-map');map.dataset.route=route;
 map.setAttribute('role','img');map.setAttribute('aria-label',port?'Puerto de origen con contenedores de Aurora':'Mapa conceptual de la ruta elegida');
 const land=element('div','','trade-land');map.append(land);
 map.append(element('span',port?'▤':vehicle==='Avión'?'✈':'▰',port?'trade-cargo':'trade-vehicle'));
 return map;
}
export function tradeScreen(ui:MobileUi,step:string,stored:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void){
 const titles:Record<string,string>={documentos:'Mesa documental',condiciones:'Condiciones de entrega',mercados:'Mercados internacionales',ruta:'Rutas de transporte',calculos:'Costos de exportación',ajuste:'Revisa el acuerdo con Oliver',riesgos:'Matriz de riesgos',presupuesto:'Presupuesto comercial'};
 const panel=ui.screen(titles[step],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const btn=(label:string,action:()=>void)=>ui.button({label,action});
 const old=stored[step]??[], fields:(HTMLInputElement|HTMLSelectElement)[]=[];
 const select=(label:string,options:string[],initial?:string)=>{
  const line=element('label',label,'case-board-row'),input=element('select');
  input.add(new Option('Elegir',''));for(const value of options)input.add(new Option(value,value));input.value=initial??'';
  line.append(input);panel.append(line);fields.push(input);return input;
 };
 const number=(label:string,initial?:string)=>{
  const line=element('label',label,'accounting-entry'),input=element('input');
  input.type='number';input.value=initial??'';line.append(input);panel.append(line);fields.push(input);return input;
 };
 let save=()=>{const values=fields.map(f=>f.value);if(values.some(v=>!v))status.textContent='Completa las selecciones.';else submit(values);};
 if(step==='documentos'){
  const docs=[['Factura comercial','2 000 mochilas × USD 25 = USD 50 000'],['Lista de empaque','1 900 mochilas · 190 cajas · 10 por caja'],['Registro de almacén','2 000 mochilas · 200 cajas · 10 por caja'],['Contrato','2 000 mochilas · plazo de 30 días'],['Reserva de transporte','Capacidad para 200 cajas']];
  const seen=new Set<string>(),viewer=element('div','','editorial-source');
  for(const [name,value] of docs)panel.append(btn(name,()=>{seen.add(name);viewer.replaceChildren(element('h2',name),element('p',value));}));
  panel.append(viewer);
  const units=number('Diferencia de mochilas'),boxes=number('Diferencia de cajas'),incorrect=select('Versión que requiere cotejo',docs.map(([name])=>name));
  save=()=>{
   if(seen.size!==docs.length||units.valueAsNumber!==100||boxes.valueAsNumber!==10||incorrect.value!=='Lista de empaque'){
    status.textContent='Abre los cinco documentos. Resta las cantidades de la lista a las registradas por almacén.';return;
   }
   submit(['100','10',incorrect.value]);
  };
 }else if(step==='condiciones'){
  const display=element('div'),seen=new Set<string>();
  for(const [term,description,transfer] of terms)panel.append(btn(term,()=>{
   seen.add(term);
   const chain=element('ol','','trade-chain');
   for(const [i,title] of ['Vendedor','Transporte de origen','Puerto de salida','Transporte internacional','Puerto de destino','Comprador'].entries()){
    chain.append(element('li',title+(i===transfer?' · Entrega y riesgo':''),i===transfer?'trade-point':''));
   }
   display.replaceChildren(element('h2',term),element('p',description),chain);
  }));
  panel.append(display,element('p','Comparación educativa. Los Incoterms no definen por sí solos todas las condiciones del contrato ni la transferencia de propiedad.'));
  save=()=>{if(seen.size!==terms.length)status.textContent='Consulta las tres condiciones.';else submit([...seen]);};
 }else if(step==='mercados'){
  panel.append(tradeMap(),element('p','Los indicadores corresponden a mercados ficticios inspirados en regiones reales.'));
  const info=element('div','','editorial-source'),seen=new Set<string>();
  for(const [name,demand,distance,competition,adaptation,requirements] of markets)panel.append(btn(name,()=>{
   seen.add(name);info.replaceChildren(element('h2',name),element('p','Demanda: '+demand+' · Distancia y costo logístico relativo: '+distance+' · Competencia: '+competition+' · Adaptación: '+adaptation),element('p',requirements));
  }));
  panel.append(info);
  const market=select('Mercado que estudiarías',markets.map(row=>row[0]));
  const reason=select('Justificación',['Capacidad de adaptación','Costo logístico','Demanda y competencia']);
  save=()=>{if(seen.size!==3||!market.value||!reason.value)status.textContent='Compara las tres regiones y justifica una opción.';else submit([market.value,reason.value]);};
 }else if(step==='ruta'){
  const detail=element('div'),seen=new Set<string>();
  let chosen=old[0]??'';
  const render=()=>{
   const route=routes.find(r=>r.id===chosen);
   if(!route)return;
   detail.replaceChildren(tradeMap(route.vehicle,route.id),element('h2',route.title),
    element('p',route.days+' días · '+dollars(route.cost)+' · Flexibilidad '+route.flex+'. '+(route.days>22?'Supera los 22 días.':'El tramo cabe en 22 días. Falta confirmar las etapas adicionales.')),
    element('p',route.capacity+'. '+route.risk+'. Resultado simplificado: '+dollars(revenue-baseCost-route.cost)+'.'));
  };
  for(const route of routes)panel.append(btn(route.title,()=>{seen.add(route.id);chosen=route.id;render();}));
  panel.append(detail);render();
  save=()=>{if(seen.size!==routes.length||!chosen)status.textContent='Compara las tres rutas y deja seleccionada la que propones.';else submit([chosen]);};
 }else if(step==='calculos'){
  panel.append(element('p','En este ejercicio Aurora asume todos los costos. Ingresos: USD 50 000. Base: USD 34 000 (producción 28 000, empaque 2 000, transporte interno 1 500, documentación 1 000, seguro 500, retraso 1 000). El balance es simplificado y no equivale a la utilidad neta. No incluye impuestos ni aranceles.'),calculator(ui,dollars));
  routes.forEach((route,i)=>{panel.append(element('h2',route.title+' · '+dollars(route.cost)));number('Costo total',old[i*2]);number('Resultado comercial',old[i*2+1]);});
  const comparison=element('dl','','accounting-data');panel.append(comparison);
  save=()=>{
   const values=fields.map(f=>f.value);
   if(routes.some((r,i)=>Number(values[i*2])!==baseCost+r.cost||Number(values[i*2+1])!==revenue-baseCost-r.cost)){
    status.textContent='Suma el transporte a la base y resta el total de los ingresos.';return;
   }
   if(!comparison.children.length){
    routes.forEach((route,i)=>comparison.append(element('dt',route.title),element('dd',dollars(Number(values[i*2+1])))));
    status.textContent='Compara los tres resultados y vuelve a pulsar Guardar.';return;
   }
   submit(values.map(value=>String(Number(value))));
  };
 }else if(step==='ajuste'){
  panel.append(element('p','Oliver: «Antes de aceptar el cambio necesito información verificable y responsabilidades claras».'));
  select('Respuesta',['Explicar el retraso y la ruta','Proponer entrega parcial o extensión'],old[0]);
  select('Condiciones',['Calendario y responsabilidades','Acordar costos de entregas divididas'],old[1]);
 }else if(step==='riesgos'){
  for(const [i,[name,context]] of risks.entries()){
   panel.append(element('h2',name),element('p',context));
   select('Probabilidad · '+name,['Baja','Media','Alta'],old[i*2]);select('Impacto · '+name,['Bajo','Medio','Alto'],old[i*2+1]);
  }
  const chosen=new Set(old.slice(12));
  for(const measure of measures){
   const b=btn(measure,()=>{if(chosen.has(measure))chosen.delete(measure);else chosen.add(measure);b.setAttribute('aria-pressed',String(chosen.has(measure)));});
   b.setAttribute('aria-pressed',String(chosen.has(measure)));panel.append(b);
  }
  save=()=>{if(fields.some(f=>!f.value)||!chosen.size)status.textContent='Clasifica cada riesgo y selecciona medidas.';else submit([...fields.map(f=>f.value),...chosen]);};
 }else{
  const chosen=new Set(old),buttons:HTMLButtonElement[]=[];
  const refresh=()=>{
   const used=investments.reduce((sum,[title,cost])=>sum+(chosen.has(title)?cost:0),0);
   const covered=new Set(investments.filter(([title])=>chosen.has(title)).map(row=>row[2]));
   status.textContent='Utilizado: '+used+' · Restante: '+(100-used)+' · '+['Preparación','Logística','Documentación','Negociación','Adaptación','Riesgos'].map(k=>k+': '+(covered.has(k as typeof investments[number][2])?'reforzada':'pendiente')).join(' · ');
   investments.forEach(([title,cost],i)=>{buttons[i].disabled=!chosen.has(title)&&used+cost>100;buttons[i].setAttribute('aria-pressed',String(chosen.has(title)));});
  };
  investments.forEach(([name,cost])=>{const b=btn(name+' · '+cost,()=>{if(chosen.has(name))chosen.delete(name);else chosen.add(name);refresh();});buttons.push(b);panel.append(b);});
  refresh();save=()=>submit([...chosen]);
 }
 panel.append(status,ui.button({label:'Guardar y continuar',action:save},'mobile-primary'),btn('Volver',back));
}
