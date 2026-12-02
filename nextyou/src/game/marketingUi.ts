import {campaignResults,options,original,profiles,programs} from './marketing.ts';
import {element,type MobileUi} from './mobileUi.ts';
type Draft=Parameters<typeof campaignResults>[0];
export function marketingScreen(ui:MobileUi,step:string,d:Draft,submit:(v:string[])=>void,back:()=>void){
 const titles:Record<string,string>={embudo:'Embudo comercial',perfiles:'Entrevistas',estrategia:'Marketing mix',marca:'Editor de marca',anuncio:'Editor de anuncios',presupuesto:'Presupuesto publicitario',resultados:'Lanzamiento'};
 const panel=ui.screen(titles[step],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const btn=(label:string,action:()=>void)=>ui.button({label,action});
 const fields:(HTMLInputElement|HTMLSelectElement)[]=[];
 const field=(label:string,values:string[]|number,initial='')=>{
  const row=element('label',label,'case-board-row');
  let input:HTMLInputElement|HTMLSelectElement;
  if(Array.isArray(values)){input=element('select');for(const v of values)input.add(new Option(v,v));}
  else{input=element('input');input.maxLength=values;}
  if(initial)input.value=initial;
  fields.push(input);row.append(input);panel.append(row);return input;
 };
 let complete=()=>submit(fields.map(i=>i.value.trim()));
 if(step==='embudo'){
  panel.append(element('p','Visualizaciones: 1 000 000 (incluye exposiciones repetidas). Interacciones: 40 000. Visitas: 10 000. Consideración: sin datos. Compras: 120. Publicidad: S/ 20 000. Precio: S/ 80. Los ingresos no representan ganancias.'));
  const bars=element('div','','accounting-bars');
  for(const [name,n] of Object.entries({Visualizaciones:1000000,Interacciones:40000,Visitas:10000,Compras:120})){
   const bar=element('span');bar.style.width=Math.max(1,n/10000)+'%';bars.append(element('p',name+' · '+n.toLocaleString('es-PE')),bar);
  }
  panel.append(bars);
  const calculator=element('details','','editorial-source');
  const left=element('input'),right=element('input'),operation=element('select'),answer=element('output');
  left.type=right.type='number';
  left.setAttribute('aria-label','Primer número');right.setAttribute('aria-label','Segundo número');
  operation.setAttribute('aria-label','Operación');
  operation.add(new Option('Dividir','divide'));operation.add(new Option('Multiplicar','multiply'));
  calculator.append(element('summary','Calculadora'),left,operation,right,btn('Calcular',()=>{
   const a=left.valueAsNumber,b=right.valueAsNumber;
   const result=operation.value==='divide'?a/b:a*b;
   answer.textContent=Number.isFinite(result)?result.toLocaleString('es-PE',{maximumFractionDigits:4}):'Revisa los números y la operación.';
  }),answer);
  panel.append(calculator);
  for(const [label,formula] of [['Interacción (%)','Interacciones ÷ visualizaciones × 100'],['Conversión (%)','Compras ÷ visitas × 100'],['Costo por compra (S/)','Presupuesto ÷ compras'],['Ingresos (S/)','Compras × precio']]){
   panel.append(element('small',formula));const f=field(label,12) as HTMLInputElement;f.inputMode='decimal';
  }
  field('Interpretación',['Elige una interpretación','Las vistas prueban el éxito','Hubo visibilidad, pero poca conversión','Las vistas equivalen a compras']);
  complete=()=>{
   const v=fields.map(i=>i.value.trim().replace(',','.'));
   if([4,1.2,166.67,9600].some((n,i)=>!Number.isFinite(Number(v[i]))||Math.abs(Number(v[i])-n)>.011||!v[i])||v[4]==='Elige una interpretación'){status.textContent='Revisa los cálculos y elige una interpretación.';return;}
   submit(v);
  };
 }else if(step==='perfiles'){
  const seen=new Set<string>();
  for(const p of profiles){
   const card=element('section','','editorial-source'),answer=element('p');answer.setAttribute('role','status');
   card.append(element('h2',p.name+' · '+p.role));
   ['¿Qué valoras más?','¿Qué dificultades encuentras?','¿Qué necesitas saber antes de comprar?'].forEach((q,i)=>card.append(btn(q,()=>{seen.add(p.name);answer.textContent=p.answers[i];})));
   card.append(answer);panel.append(card);
  }
  complete=()=>{if(seen.size===profiles.length)submit([...seen]);else status.textContent='Consulta a los cuatro perfiles.';};
 }else if(step==='estrategia'){
  field('Público',profiles.map(p=>p.name),d.mix?.[0]);
  field('Producto',options.feature,d.mix?.[1]);field('Precio (S/ 65, 80 o 100)',options.price,d.mix?.[2]);field('Plaza',options.channel,d.mix?.[3]);field('Promoción',options.promotion,d.mix?.[4]);
  const guide=element('p');const update=()=>{
   const p=profiles.find(p=>p.name===fields[0].value)!;
   const fit=p.features.includes(fields[1].value);
   guide.textContent=p.answers[0]+' Relevancia: '+(fit?'alineada':'por revisar')+' · Precio: '+(fields[2].value===p.price?'acorde':'conviene validarlo')+' · Accesibilidad: '+fields[3].value+' · Claridad y diferenciación: muestra '+fields[1].value.toLowerCase()+' con evidencia. No hay evidencia de materiales responsables.';
  };fields.forEach(f=>f.addEventListener('change',update));update();panel.append(guide);
 }else if(step==='marca'||step==='anuncio'){
  if(step==='marca'){
   const names=['Nexo','Ruta','Origen','Nova','Prisma Urban'];
   const name=field('Nombre de marca',24,d.brand?.[0]??'Nexo');
   const presets=element('div','','signal-cells');
   for(const preset of names)presets.append(btn(preset,()=>{name.value=preset;name.dispatchEvent(new Event('input'));}));
   panel.append(presets);
   field('Logotipo',options.logo,d.brand?.[1]);field('Color principal',options.color,d.brand?.[2]);field('Color secundario',options.color,d.brand?.[3]??options.color[1]);field('Tipografía de marca',options.font,d.brand?.[4]);
   const slogan=field('Eslogan',60,d.brand?.[5]??'Lleva contigo lo que importa.');
   for(const text of ['Diseñada para acompañarte.','Cada día, una nueva ruta.','Organización para tu próximo destino.'])panel.append(btn(text,()=>{slogan.value=text;slogan.dispatchEvent(new Event('input'));}));
  }else{
   field('Imagen',options.image,d.ad?.[0]);field('Mensaje',options.message,d.ad?.[1]);field('Llamado a la acción',options.action,d.ad?.[2]);field('Formato',options.format,d.ad?.[3]);
  }
  const preview=element('div','','signal-cells');
  const refresh=()=>{
   const values=fields.map(f=>f.value);
   preview.replaceChildren(...(step==='marca'?['Mochila','Publicación','Cartel','Tienda digital']:[values[3]]).map(place=>brandCard(step==='marca'?values:d.brand??[],place,step==='anuncio'?values:undefined)));
  };
  for(const f of fields){f.addEventListener('change',refresh);f.addEventListener('input',refresh);}refresh();panel.append(preview);
  complete=()=>{if(fields.some(f=>!f.value.trim()))status.textContent='Completa todos los campos.';else submit(fields.map(f=>f.value.trim()));};
 }else if(step==='presupuesto'){
  const selected=new Set(d.marketingBudget),buttons=new Map<string,HTMLButtonElement>();
  const render=()=>{
   const spent=programs.filter(([id])=>selected.has(id)).reduce((s,[,,cost])=>s+cost,0);
   status.textContent='Usado: '+spent+' · Restante: '+(100-spent)+' · Alcance: '+(selected.has('publicidad')||selected.has('creadores')?'reforzado':'base')+' · Claridad: '+(selected.has('video')?'con apoyo audiovisual':'por comprobar')+' · Compra: '+(selected.has('tienda')||selected.has('fisicos')?'con apoyo de canal':'sin mejoras')+' · Evaluación: '+(selected.has('medicion')?'prevista':'pendiente');
   for(const [id,,cost] of programs){const b=buttons.get(id)!;b.disabled=!selected.has(id)&&spent+cost>100;b.setAttribute('aria-pressed',String(selected.has(id)));}
  };
  for(const [id,label,cost] of programs){const b=btn(label+' · '+cost,()=>{if(selected.has(id))selected.delete(id);else selected.add(id);render();});buttons.set(id,b);panel.append(b);}render();
  complete=()=>submit([...selected]);
 }else{
  const card=brandCard(d.brand??[],d.ad?.[3]??'Lanzamiento',d.ad);card.classList.add('prisma-launch');panel.append(card);
  const result=campaignResults(d),table=element('dl','','accounting-data');
  for(const [key,label] of [['views','Visualizaciones'],['interactions','Interacciones'],['visits','Visitas'],['purchases','Compras']] as const)table.append(element('dt',label+' · antes → simulación'),element('dd',original[key].toLocaleString('es-PE')+' → '+result[key].toLocaleString('es-PE')));
  table.append(element('dt','Conversión · antes → simulación'),element('dd','1,20 % → '+(result.purchases/result.visits*100).toLocaleString('es-PE',{maximumFractionDigits:2})+' %'));
  panel.append(table,element('p','Reconocimiento: '+result.recognition+' · Satisfacción: '+result.satisfaction+'. La campaña original carece de datos equivalentes para ambas medidas.'),element('small','Resultados ficticios para comparar decisiones.'));
 }
 panel.append(status,ui.button({label:step==='resultados'?'Confirmar resultados':'Guardar y continuar',action:complete},'mobile-primary'),btn('Volver',back));
}
export function brandCard(brand:string[],place:string,ad?:string[]){
 const [name,logo,primary,secondary,font,slogan]=brand;
 const card=element('article','','prisma-card');
 card.style.setProperty('--prisma-main',primary||'#7556b8');card.style.setProperty('--prisma-alt',secondary||'#ffcb68');
 card.dataset.brandFont=font||'Moderna';
 card.dataset.adFormat=ad?.[3]||place;
 const art=element('div','','prisma-scene');
 art.dataset.image=ad?.[0]??place;
 art.append(element('span',logo||'▲','prisma-pack'));
 card.append(element('small',place),art,element('strong',name),element('p',slogan));
 if(ad)card.append(element('small','Imagen · '+ad[0]),element('p',ad[1]),element('strong',ad[2]));
 return card;
}

export function prismaCinema(store:boolean){
 const canvas=element('canvas','','river-art');canvas.width=160;canvas.height=70;
 const ctx=canvas.getContext('2d');
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label',store?'Mochilas en los estantes de una tienda':'Pantallas publicitarias en Ciudad Horizonte');
 if(!ctx)return canvas;
 const box=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 box(store?'#cfab8f':'#6c6595',0,0,160,70);
 if(store){
  for(let y=15;y<70;y+=22){
   box('#395477',5,y+13,148,4);
   for(let x=10;x<150;x+=19){box(x%2?'#b54f8a':'#405c98',x,y,13,13);box('#efc675',x+3,y+7,7,4);}
  }
 }else for(let x=0;x<160;x+=23){
  const y=14+(x%7)*3;box('#304462',x,y,20,70-y);box('#eb79ae',x+2,y+4,16,10);box('#ffe297',x+4,y+6,12,2);
 }
 return canvas;
}
