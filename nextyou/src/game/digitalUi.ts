import {element,type MobileUi} from './mobileUi.ts';
import {contrast} from './graphic.ts';
import {graphicPreview} from './graphicUi.ts';
import * as d from './digital.ts';
const titles:Record<string,string>={tablero:'Resultados de la campaña',redes:'Redes de Horizonte',metricas:'Laboratorio de métricas',embudo:'Embudo digital',audiencia:'Audiencias',archivo:'Archivo de Casa Aurora',identidad:'Identidad de campaña',publicacion:'Editor de publicaciones',mensaje:'Redacción publicitaria',video:'Estudio audiovisual',foto:'Fotografía de producto',calendario:'Calendario',campana:'Gestor de campaña',ab:'Prueba A/B',comunidad:'Bandeja de comunidad',pagina:'Página de destino',lanzamiento:'Lanzamiento',optimizacion:'Optimización',etica:'Ética publicitaria'};
const formatNames=['Publicación cuadrada','Historia vertical','Anuncio horizontal'];
const goals=[...d.objectives,'Explicar características','Mejorar la relación con clientes'];
const contents=['Presentación','Demostración','Historia de marca','Contenido educativo','Preguntas frecuentes','Fotografía','Promoción','Comunidad','Comparación','Resumen'];
const marks=['◆','●','▲'];
const asMoney=(v:number|null)=>v===null?'—':'S/ '+(v/100).toFixed(2);
const asRate=(v:number|null)=>v===null?'—':v+' %';
const postDefaults=['0','0|50|53|28|0|1|Mochila Aurora','1|50|20|20|0|3|Organiza tu día','2|20|80|20|0|2|Aurora'];
function backpack(){
 const icon=element('span','','digital-backpack');icon.setAttribute('aria-hidden','true');return icon;
}
function postPreview(data:d.DigitalData,design:string[]){
 const layers=design.slice(1).map(row=>row.split('|'));
 const labels:Record<string,string>={};
 const content=layers.map(([kind,x,y,size,angle,color,label],i)=>{
  const shape='capa-'+i;
  labels[shape]=kind==='2'?marks[Number(data.identidad?.[5]??0)]+' '+label:label;
  return {shape,x:Number(x),y:Number(y),size:Number(size),angle:Number(angle),color:d.palette[Number(color)]};
 });
 const plate=graphicPreview({},content,'Publicación',false,d.palette[Number(data.identidad?.[3]??0)],labels);
 plate.classList.add('digital-preview');
 [...plate.children].forEach((node,i)=>{if(layers[i][0]==='0')node.prepend(backpack());});
 plate.style.aspectRatio=['1 / 1','9 / 16','16 / 9'][Number(design[0])]??'1 / 1';
 return plate;
}
export function digitalSummary(data:d.DigitalData){
 const panel=element('section'),run=d.campaignRun(data),result=d.digitalMetrics(run);
 panel.append(element('h3',data.identidad?.[0]??'Proyecto Conexión Digital'));
 const table=element('table','','digital-results');
 const header=element('tr');['Indicador','Original','Tu campaña'].forEach(x=>header.append(element('th',x)));table.append(header);
 const reference=d.digitalMetrics(d.original);
 const rows=[
  ['Visualizaciones',String(d.original.views),String(run.views)],['Interacciones',String(d.original.interactions),String(run.interactions)],['Visitas',String(d.original.visits),String(run.visits)],['Compras',String(d.original.purchases),String(run.purchases)],
  ['Alcance ficticio','Sin medición',String(run.reach)],['Consultas','Sin medición',String(run.queries)],
  ['Inversión en difusión',asMoney(d.original.spend),asMoney(run.spend)],['Costo por visita',asMoney(Math.round(d.original.spend/d.original.visits)),asMoney(run.visits?Math.round(run.spend/run.visits):null)],
  ['Tasa de interacción',asRate(reference.engagement),asRate(result.engagement)],['Tasa de visitas',asRate(reference.visitRate),asRate(result.visitRate)],['Conversión sobre visitas',asRate(reference.conversion),asRate(result.conversion)],
  ['Costo por compra',asMoney(reference.cpa),asMoney(result.cpa)],['Ingresos registrados',asMoney(reference.revenue),asMoney(result.revenue)],['ROAS',String(reference.roas),result.roas?.toFixed(2)??'—']
 ];
 for(const r of rows){const tr=element('tr');r.forEach(x=>tr.append(element('td',x)));table.append(tr);}
 panel.append(table,element('p','El ROAS divide los ingresos atribuidos por la inversión publicitaria. Los ingresos no representan ganancias.'));
 if(run.days.length){
  const chart=element('div','','digital-bars'),dayInfo=element('p','Selecciona un día para ver sus compras.');
  const selectDay=element('select');selectDay.setAttribute('aria-label','Filtrar por día virtual');
  selectDay.add(new Option('Todos los días',''));
  run.days.forEach((_,i)=>selectDay.add(new Option('Día '+(i+1),String(i))));
  selectDay.addEventListener('change',()=>{
   dayInfo.textContent=selectDay.value===''?'Total: '+run.purchases+' compras.':'Día '+(Number(selectDay.value)+1)+': '+run.days[Number(selectDay.value)]+' compras.';
   [...chart.children].forEach((bar,i)=>bar.classList.toggle('digital-bar-muted',selectDay.value!==''&&selectDay.value!==String(i)));
  });
  run.days.forEach((n,i)=>{const bar=element('span',String(n));bar.style.setProperty('--bar',String(100*n/Math.max(1,...run.days))+'%');bar.title='Día '+(i+1)+': '+n+' compras';chart.append(bar);});
  panel.append(element('p','Compras por día virtual'),selectDay,chart,dayInfo);
 }
 if(data.publicacion)panel.append(postPreview(data,data.publicacion));
 return panel;
}
export function digitalScreen(ui:MobileUi,stage:string,main:string,data:d.DigitalData,submit:(values:string[])=>void,back:()=>void,open:(stage:string)=>void){
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen digital-screen');
 const status=element('p');status.setAttribute('role','status');
 const line=(text:string)=>panel.append(element('p',text));
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas de Prisma');
 for(const key of ['redes','metricas','embudo','audiencia','identidad','publicacion','mensaje','video','foto','calendario','campana','ab','comunidad','pagina','optimizacion','etica']){
  const b=button(titles[key],()=>open(key));b.disabled=key===stage||key!==main&&!data[key]&&!d.optional.includes(key)||key==='optimizacion'&&!data.lanzamiento;tabs.append(b);
 }
 panel.append(tabs);
 if(stage==='tablero'){
  panel.append(digitalSummary(data),button('Volver al estudio',back));return;
 }
 const old=data[stage]??[];
 const values=(fields:{value:string}[])=>fields.map(x=>x.value);
 function select(label:string,options:readonly string[],value='',parent:HTMLElement=panel,ids=options.map((_,i)=>String(i))){
  const wrap=element('label',label,'case-board-row'),field=element('select');
  options.forEach((name,i)=>field.add(new Option(name,ids[i])));field.value=value||ids[0];wrap.append(field);parent.append(wrap);return field;
 }
 function input(label:string,value='',type='text',parent:HTMLElement=panel,max=135){
  const wrap=element('label',label,'case-board-row'),field=element('input');field.type=type;field.value=value;field.maxLength=max;
  if(type==='number')field.step='any';wrap.append(field);parent.append(wrap);return field;
 }
 const choose=(labels:string[],ids=labels.map((_,i)=>String(i)))=>labels.map((label,i)=>{
  const wrap=element('label','','case-board-row'),check=element('input');check.type='checkbox';check.value=ids[i];check.checked=old.includes(ids[i]);wrap.append(check,document.createTextNode(label));panel.append(wrap);return check;
 });
 let answer=()=>old;
 let dispose=()=>{};
 if(stage==='redes'){
  const seen=new Set(old),view=element('article','','digital-social');
  d.platforms.forEach((name,i)=>tabs.append(button(name,()=>{
   seen.add(String(i));view.dataset.network=String(i);
   view.replaceChildren(element('h2',name+' · Casa Aurora'),element('p',['Propuesta de la semana · Foto y comunidad','Clip de 15 s · Organización de bolsillos','Historia visual · Colección Aurora Urban'][i]),postPreview(data,data.publicacion??postDefaults),
    element('p',['Comentario: ¿Dónde veo el catálogo? · 72 reacciones','Comentario: ¿Qué mochila sale en el clip? · 300 reacciones','Comentario: ¿Cuánto cuesta? · 19 guardados'][i]));
   const react=button('Reacción ficticia',()=>{react.disabled=true;react.textContent='✓ Reacción registrada';});view.append(react);
  })));
  line('Explora las tres plataformas y compara sus formatos.');panel.append(view);answer=()=>[...seen];
 }else if(stage==='metricas'){
  line('250 000 visualizaciones · 12 500 interacciones · 800 visitas · 15 compras · S/ 3000 de inversión · S/ 80 por producto');
  const labels=['Interacciones / visualizaciones (%)','Visitas / visualizaciones (%)','Compras / visitas (%)','Costo por compra (S/)','Ingresos (S/)','Ingresos / gasto (ROAS)'];
  const fields=labels.map((label,i)=>input(label,old[i]??'','number'));
  const lab=element('details');lab.append(element('summary','Calculadora de escenarios'));panel.append(lab);
  const amounts=['Visualizaciones','Interacciones','Visitas','Compras','Inversión en soles','Precio en soles'].map((label,i)=>input(label,['250000','12500','800','15','3000','80'][i],'number',lab));
  const output=element('p');
  lab.append(button('Calcular',()=>{
   const [views,interactions,visits,purchases,spend,price]=amounts.map(x=>Math.max(0,Number(x.value)));
   const m=d.digitalMetrics({views,interactions,visits,purchases,spend:Math.round(spend*100),price:Math.round(price*100)});
   output.textContent=[asRate(m.engagement),asRate(m.visitRate),asRate(m.conversion),asMoney(m.cpa),asMoney(m.revenue),m.roas?.toFixed(2)??'—'].join(' · ');
  }),output);
  line('Las vistas pueden incluir repeticiones. Los ingresos atribuidos no equivalen a ganancias.');answer=()=>values(fields);
 }else if(stage==='embudo'){
  d.funnel.forEach((label,i)=>line(label+' · '+(d.funnelCounts[i]??'Sin medición directa')));
  line('Una persona puede abandonar el recorrido o volver a un paso anterior. Marca los problemas que quieres investigar.');
  const check=choose(['Mensaje poco claro','Producto difícil de identificar','Audiencia poco relacionada','Destino inconsistente','Información incompleta','Preguntas sin respuesta','Compra complicada']);
  answer=()=>check.filter(x=>x.checked).map(x=>x.value);
 }else if(stage==='audiencia'){
  for(const [name,bio] of d.profiles)line(name+' · '+bio);
  const names=d.profiles.map(row=>row[0]);
  const fields=[select('Audiencia principal',names,old[0]),select('Audiencia secundaria',names,old[1]??'1'),select('Objetivo del contenido',goals,old[2])];answer=()=>values(fields);
 }else if(stage==='archivo'){
  for(const [name,body] of [['Video viral','150 000 vistas. El producto aparece al final.'],['Promoción','45 000 vistas. La publicación apenas explica las características.'],['Entretenimiento','35 000 vistas. No conecta con el catálogo.'],['Información','20 000 vistas. Describe las características y lleva a la ficha.'],['Encuesta','Entre 100 personas: 82 recordaron el chiste, 60 los personajes, 24 la mochila, 15 la marca y 10 cómo abrir el catálogo. Se permitieron varias respuestas.']]){
   const entry=element('details');entry.append(element('summary',name),element('p',body));panel.append(entry);
  }
  const fields=['Recuerdan el producto','Recuerdan la marca','Recuerdan cómo acceder'].map((name,i)=>input(name,old[i]??'','number'));
  const finding=select('¿Qué conclusión se puede defender?',['El algoritmo causó el problema','Hay que contrastar contenido, audiencia y destino'],old[3],panel,['suposicion','contrastar']);answer=()=>[...values(fields),finding.value];
 }else if(stage==='identidad'){
  const fields=[input('Nombre de campaña',old[0]??'Conexión Urbana','text',panel,40),input('Marca',old[1]??'Casa Aurora','text',panel,40),input('Eslogan',old[2]??'Organiza tu día','text',panel,40),
   select('Color de fondo',d.palette,old[3]),select('Color de marca',d.palette,old[4]??'1'),select('Logotipo geométrico',marks,old[5]),select('Personalidad',['Cercana','Práctica','Exploradora'],old[6])];
  const preview=element('div');panel.append(preview);
  const draw=()=>{const inputs=values(fields);preview.replaceChildren(element('p',marks[Number(inputs[5])]+' '+inputs[1]+' · '+inputs[2]),postPreview({identidad:inputs},postDefaults));};
  fields.forEach(x=>x.addEventListener('input',draw));draw();answer=()=>values(fields);
 }else if(stage==='publicacion'){
  let draft=old.length?old.slice():postDefaults.slice(),layer=0;
  if(!old.length&&data.identidad)draft[2]='1|50|20|20|0|'+data.identidad[4]+'|'+data.identidad[2].replaceAll('|','');
  const history:string[][]=[],design=element('section'),tools=element('div');panel.append(design,tools);
  const format=select('Formato',formatNames,draft[0]);
  function render(){
   const headline=draft.slice(1).map(row=>row.split('|')).find(row=>row[0]==='1');
   const background=d.palette[Number(data.identidad?.[3]??0)];
   const guidance=headline&&contrast(d.palette[Number(headline[5])],background)>=4.5?'El contraste del titular alcanza 4,5:1.':'Aumenta el contraste del titular frente al fondo.';
   design.replaceChildren(postPreview(data,draft),element('p',guidance));tools.replaceChildren();
   const selectLayer=select('Capa',draft.slice(1).map((r,i)=>(i+1)+' · '+d.assets[Number(r.split('|')[0])]),String(layer),tools);
   selectLayer.addEventListener('change',()=>{layer=Number(selectLayer.value);render();});
   const row=draft[layer+1].split('|');
   const fields=[select('Elemento',d.assets,row[0],tools),input('Posición X (%)',row[1],'number',tools),input('Posición Y (%)',row[2],'number',tools),input('Tamaño',row[3],'number',tools),input('Rotación',row[4],'number',tools),select('Color',d.palette,row[5],tools),input('Texto breve',row[6],'text',tools,42)];
   fields.forEach(f=>f.addEventListener('change',()=>{history.push(draft.slice());draft[layer+1]=values(fields).map(s=>s.replaceAll('|','')).join('|');render();}));
  }
  format.addEventListener('change',()=>{history.push(draft.slice());draft[0]=format.value;render();});
  const edit=(operation:()=>void)=>{history.push(draft.slice());operation();render();};
  panel.append(button('Añadir figura',()=>{if(draft.length<13)edit(()=>{draft.push('4|55|66|15|0|2|◆');layer=draft.length-2;});}),
   button('Duplicar capa',()=>{if(draft.length<13)edit(()=>{draft.push(draft[layer+1]);layer=draft.length-2;});}),
   button('Eliminar capa',()=>{if(draft.length>2)edit(()=>{draft.splice(layer+1,1);layer=Math.min(layer,draft.length-2);});}),
   button('Subir capa',()=>{if(layer<draft.length-2)edit(()=>{[draft[layer+1],draft[layer+2]]=[draft[layer+2],draft[layer+1]];layer++;});}),
   button('Centrar capa',()=>edit(()=>{const row=draft[layer+1].split('|');row[1]='50';draft[layer+1]=row.join('|');})),
   button('Deshacer',()=>{const last=history.pop();if(last){draft=last;layer=Math.min(layer,draft.length-2);format.value=draft[0];render();}}));
  line('Guarda al menos un producto y un titular. Mantén los centros dentro del área segura (5–95 %).');render();answer=()=>draft;
 }else if(stage==='mensaje'){
  line('Mochila Aurora Urban · S/ 80 · Bolsillos organizadores · Parte de su composición usa material reutilizable · Diferentes colores.');
  const fields=['Titular','Beneficio verificable','Llamado a la acción','Mensaje para el catálogo'].map((name,i)=>input(name,old[i]??'','text',panel,i===1?135:60));answer=()=>values(fields);
 }else if(stage==='video'){
  const mode=select('Tipo de video',['Demostración','Historia','Presentación creativa'],old[0]);
  const timeline=element('section'),preview=element('p');preview.className='digital-frame';panel.append(timeline,preview);
  const draft=(old.length?old.slice(1):['0:5','3:5','5:5']).map(row=>{
   const [core,text='',transition='0',logo='0']=row.split('|');
   return [...core.split(':'),text,transition,logo];
  });
  const encode=(parts:string[])=>parts.slice(0,2).join(':')+'|'+parts.slice(2).join('|');
  let timer:number|undefined;
  dispose=()=>window.clearTimeout(timer);
  const draw=()=>{
   timeline.replaceChildren();
   draft.forEach(([id,duration,text,transition,logo],i)=>{
    const clip=select('Toma '+(i+1),d.clips,id,timeline),time=input('Segundos',duration,'number',timeline);
    clip.addEventListener('change',()=>{draft[i][0]=clip.value;});time.addEventListener('input',()=>{draft[i][1]=time.value;});
    const caption=input('Texto en pantalla',text,'text',timeline,36);
    const effect=select('Transición',['Corte','Fundido','Deslizar'],transition,timeline);
    const brand=select('Marca',['Sin logotipo','Mostrar logotipo'],logo,timeline);
    caption.addEventListener('input',()=>{draft[i][2]=caption.value.replaceAll('|','');});
    effect.addEventListener('change',()=>{draft[i][3]=effect.value;});
    brand.addEventListener('change',()=>{draft[i][4]=brand.value;});
    timeline.append(button('Adelantar toma '+(i+1),()=>{if(i){[draft[i-1],draft[i]]=[draft[i],draft[i-1]];draw();}}),button('Quitar toma '+(i+1),()=>{if(draft.length>3){draft.splice(i,1);draw();}}));
   });
  };
  draw();
  panel.append(button('Añadir toma',()=>{if(draft.length<6){draft.push(['1','1','','0','0']);draw();}}),button('Reproducir',()=>{
   dispose();const captured=draft.map(row=>row.slice());
   if(!d.validVideo([mode.value,...captured.map(encode)])){preview.textContent='Ajusta las tomas a un total de 15 segundos.';return;}
   const play=(i:number)=>{if(!preview.isConnected)return;if(i===captured.length){preview.textContent='Fin del video';return;}const [clip,,text,effect,logo]=captured[i];const prop=element('span','▣ '+d.clips[Number(clip)]+' '+text+(logo==='1'?'  '+marks[Number(data.identidad?.[5]??0)]:''));prop.dataset.transition=effect;if(['0','1','3','6','7'].includes(clip))prop.prepend(backpack());preview.replaceChildren(prop);timer=window.setTimeout(()=>play(i+1),Number(captured[i][1])*1000);};play(0);
  }),button('Detener',()=>{dispose();preview.textContent='Vista previa detenida';}));
  answer=()=>[mode.value,...draft.map(encode)];
 }else if(stage==='foto'){
  const products=['Mochila','Botella reutilizable','Cuaderno','Caja de regalo','Bolso urbano'];
  const fields=[select('Producto',products,old[0]),select('Encuadre',['General','Detalle','En uso'],old[1]),select('Iluminación',['Difusa','Lateral','Frontal'],old[2]),select('Fondo',['Neutro','Urbano','Mesa de trabajo'],old[3]),select('Posición',['Centrada','Izquierda','Derecha'],old[4]),select('Ángulo',['Frontal','Diagonal','Superior'],old[5])];
  const frame=element('div');panel.append(frame);
  const draw=()=>{const [product,shot,light,backdrop,position,angle]=values(fields).map(Number);frame.replaceChildren(postPreview({identidad:['','','',String(backdrop),String(light+1)]},['0','0|'+[50,32,68][position]+'|50|'+(20+shot*7)+'|'+[0,14,-15][angle]+'|'+(light+1)+'|'+products[product]]));};
  fields.forEach(x=>x.addEventListener('change',draw));draw();answer=()=>values(fields);
 }else if(stage==='calendario'){
  const fields=Array.from({length:7},(_,i)=>{
   const box=element('details');box.append(element('summary','Día '+(i+1)));panel.append(box);
   const saved=old[i]?.split(':')??[];
   return [select('Contenido',['Sin publicar',...contents],saved[0]||'-',box,['-',...contents.map((_,n)=>String(n))]),select('Plataforma',d.platforms,saved[1],box),select('Formato',formatNames,saved[2],box),select('Objetivo',d.objectives,saved[3],box)];
  });
  line('Una publicación por día como máximo. Deja días libres si tu equipo necesita tiempo de producción.');answer=()=>fields.map(row=>row[0].value==='-'?'':values(row).join(':'));
 }else if(stage==='campana'){
  line('Audiencias: '+[0,1].map(i=>d.profiles[Number(data.audiencia?.[i]??i)][0]).join(' y '));
  const fields=[select('Objetivo',d.objectives,old[0]),select('Formato publicitario',d.channels,old[1]),select('Destino',d.placements,old[2]),select('Días virtuales',['3','7','14'],old[3]??'7',panel,['3','7','14'])];
  const budget=d.budgetLines.map((name,i)=>input(name,old[4+i]??String([15,55,8,5,10,4,3][i]),'number'));
  const total=element('p');panel.append(total);const draw=()=>{total.textContent='Unidades asignadas: '+values(budget).reduce((n,x)=>n+Number(x),0)+' de 100';};
  budget.forEach(x=>x.addEventListener('input',draw));draw();answer=()=>[...values(fields),...values(budget)];
 }else if(stage==='ab'){
  const variant=select('Única variable que cambia',['Encabezado','Imagen','Llamado a la acción','Composición'],old[0]);
  const versions=element('section');panel.append(versions);
  const draw=()=>{versions.replaceChildren();['A','B'].forEach((name,i)=>{
   const design=(data.publicacion??postDefaults).slice();
   const kind=variant.value==='1'?'0':variant.value==='2'?'3':'1';
   let index=design.findIndex((row,i)=>i>0&&row.startsWith(kind+'|'));
   if(index<1){index=design.length;design.push('3|50|82|14|0|3|Ver ficha');}
   const style=design[index].split('|');
   if(variant.value==='0')style[6]=i?'Bolsillos para organizarte':'Casa Aurora Urban';
   if(variant.value==='1')style[4]=i?'12':'0';
   if(variant.value==='2')style[6]=i?'Explora la ficha':'Descubre Aurora';
   if(variant.value==='3')style[1]=i?'42':'50';
   design[index]=style.join('|');
   versions.append(element('h3','Versión '+name),postPreview(data,design),element('p','5000 vistas · '+d.abReference[i].visits+' visitas · '+d.abReference[i].purchases+' compras · '+d.abRates()[i].join(' % visitas · ')+' % conversión'));
  });};
  variant.addEventListener('change',draw);draw();
  const pick=select('¿Cuál obtuvo mayor conversión en este escenario?',['A','B'],old[1]);
  line('Una diferencia descriptiva no demuestra que una variante sea universalmente superior.');answer=()=>[variant.value,pick.value];
 }else if(stage==='comunidad'||stage==='etica'){
  const tasks=stage==='etica'?[['Ofrecen seguidores falsos','Rechazar y explicar los indicadores','Revisar el reporte con supervisión','Comprar seguidores'],['Piden prometer resistencia ilimitada','Usar características verificadas','Pedir pruebas sobre la afirmación','Publicar sin comprobar'],['Quieren usar material de terceros','Verificar la licencia','Crear material propio','Copiar sin permiso']]:[
   ['¿Cabe una computadora?','Consultar la ficha','Verificar con el proveedor','Prometer cualquier tamaño'],['Mi pedido llegó tarde','Reconocer y revisar','Derivar a un canal autorizado','Ocultar el comentario'],
   ['Circula una característica falsa','Aclarar con la ficha','Consultar la fuente','Compartir el rumor'],['Quiero darte mi dirección aquí','Usar el canal autorizado','Explicar cómo proteger datos','Pedir los datos en público']
  ];
  const fields=tasks.map(([label,...options],i)=>select(label,options,old[i]));answer=()=>values(fields);
 }else if(stage==='pagina'){
  const labels=['Producto visible','Ficha que coincide con el anuncio','Precio y disponibilidad','Acción clara y accesible'];
  const fields=labels.map((name,i)=>select(name,['Por revisar','Incluido'],old[i]));
  line('La página de destino debe cumplir lo que anuncia la publicación.');answer=()=>values(fields);
 }else if(stage==='lanzamiento'){
  line('La difusión y la producción determinan las vistas del modelo. Una ficha coherente y una audiencia relacionada mejoran la posibilidad de visita. Las compras se estiman a partir de las visitas, el objetivo y los ajustes de la página. Son reglas educativas, no pronósticos.');
  panel.append(digitalSummary(data));answer=()=>['confirmar'];
 }else if(stage==='optimizacion'){
  panel.append(digitalSummary(data));
  if(data.anterior){
   const baseline=JSON.parse(data.anterior[0]) as d.DigitalData;
   line('Antes del ajuste: '+d.campaignRun(baseline).purchases+' compras simuladas.');
  }
  line('Aplica hasta tres ajustes y compara con la versión anterior.');
  const checks=choose(['Mejorar página','Ajustar audiencia','Aclarar creatividad','Ampliar medición'],['pagina','audiencia','creatividad','medicion']);answer=()=>checks.filter(x=>x.checked).map(x=>x.value);
 }
 panel.append(status,button(stage==='lanzamiento'?'Simular campaña':'Guardar',()=>{
  const draft=answer();
  if(!d.validDigital(stage,draft,data)){status.textContent='Revisa los datos de la actividad antes de guardar.';return;}
  dispose();submit(draft);
 }),button('Volver',()=>{dispose();back();}));
}
