import {element,type MobileUi} from './mobileUi.ts';
import {bodies,cases,colors,cost,dashboards,docs,extras,furniture,intervals,logs,logTypes,maintenance,parts,priorities,profiles,questions,sensors,service,systems,tests,trial,validAurora,vehicles,workshop} from './aurora.ts';

const shades=['#df665f','#599bd4','#e99a52','#929bad','#f4e6d9','#f3cb64'];
const defaults=['Aurora','Compacta','Eléctrica','Rojo','Blanco','Urbanas','Rectas','Claro','◆','Capacidad de transporte','0'];
export function carArt(design=defaults,hidden=new Set<number>(),view=0,zoom=1,active=-1){
 const canvas=element('canvas','','river-art aurora-car');canvas.width=180;canvas.height=98;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',design[0]+' · '+['Vista lateral','Vista superior','Vista frontal'][view]+' · '+(hidden.size?hidden.size+' capas ocultas':'Capas completas'));
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const paint=shades[colors.indexOf(design[3])]??shades[0],accent=shades[colors.indexOf(design[4])]??shades[4];
 r(0,0,180,98,'#182239');r(0,75,180,23,'#38465a');r(18,77,144,3,'#6e7886');
 ctx.translate(90,49);ctx.scale(zoom,zoom);ctx.translate(-90,-49);
 const long=design[1]==='Utilitaria'||design[1]==='Familiar';
 if(!hidden.has(11)){
  if(view===0){r(20,47,140,26,paint);r(48,long?30:35,long?80:67,23,paint);r(54,39,long?67:54,10,design[7]==='Oscuro'?'#394858':'#acd6de');r(24,59,131,4,accent);}
  if(view===1){r(48,12,84,70,paint);r(60,24,60,25,'#8fb6cb');r(58,59,64,7,accent);}
  if(view===2){r(39,40,102,38,paint);r(58,25,65,20,'#8fb6cb');r(46,53,88,5,accent);}
 }
 const points=view===0?[[126,50],[99,66],[39,70],[48,56],[124,37],[135,71],[145,47],[73,63],[114,45],[96,52],[76,43]]:view===1?[[93,22],[93,64],[53,66],[60,61],[87,31],[122,67],[106,18],[70,61],[117,29],[92,50],[76,41]]:[[97,51],[98,68],[48,71],[57,65],[77,36],[123,69],[104,45],[74,64],[128,49],[91,57],[88,38]];
 for(const [i,[x,y]] of points.entries()){
  if(hidden.has(i))continue;
  if(i===2){r(x-8,y-5,17,13,'#212635');r(x-4,y-2,9,7,design[5]==='Clásicas'?'#e9ba7c':'#788ba8');if(view===0){r(127,y-5,17,13,'#212635');r(131,y-2,9,7,'#788ba8');}}
  else if(hidden.has(11)||active===i)r(x-5,y-4,11,8,active===i?'#ffd871':shades[i%6]);
 }
 if(!hidden.has(11)){
  r(view===0?151:124,51,6,4,'#f9df98');if(design[6]==='Dobles')r(view===0?151:124,57,6,3,'#f9df98');
  ctx.fillStyle='#fff4ca';ctx.font='10px monospace';ctx.fillText(design[8]??'◆',84,61);
 }
 return canvas;
}
export function auroraSummary(data:Record<string,string[]>){
 const view=element('section'),design=data.diseno??defaults;
 view.append(carArt(design),element('p',design.slice(0,5).join(' · ')),element('p','Componentes · '+(data.componentes?.length??0)+' · Registros · '+(data.diagnostico?.length??0)+' · Pruebas · '+(data.pruebas?.length??0)),
  element('p','Perfil · '+profiles[Number(design[10])]),element('p','Solicitudes atendidas · '+(data.casos?.length??0)+' · Decisiones de atención · '+(data.atencion?.length??0)));
 if(data.taller)view.append(element('p','Taller · '+data.taller[0]+' · '+cost(data.taller.slice(2))+' / 100 unidades'),...data.taller.slice(2).map(name=>element('p',name)));
 return view;
}
export function auroraScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={componentes:'Automóvil desmontable',sistemas:'Sistemas del automóvil',tecnologias:'Tecnologías de propulsión',sensores:'Laboratorio de señales',archivo:'Versiones de Aurora',diagnostico:'Diagnóstico virtual',tablero:'Indicadores de Aurora',diseno:'Diseña tu automóvil',usuarios:'Diseño para tres perfiles',pruebas:'Pruebas virtuales',casos:'Recepción del taller',mantenimiento:'Calendario preventivo',atencion:'Atención y responsabilidad',taller:'Construye tu taller'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen aurora-screen'),status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas Aurora');
 for(const [id,label] of [['componentes','Componentes'],['sistemas','Sistemas'],['diagnostico','Diagnóstico'],['diseno','Diseño'],['pruebas','Pruebas'],['taller','Taller'],['tecnologias','Tecnologías'],['usuarios','Perfiles'],['casos','Casos'],['mantenimiento','Calendario']]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');field.add(new Option('Selecciona',''));
  options.forEach(value=>field.add(new Option(value,value)));field.value=initial;row.append(field);parent.append(row);return field;
 };
 const nameField=(label:string,value:string)=>{
  const row=element('label',label,'case-board-row'),input=element('input');input.maxLength=32;input.value=value;row.append(input);panel.append(row);return input;
 };
 let answer=()=>[] as string[];
 if(stage==='componentes'){
  const picture=element('div'),tools=element('div','','dental-tools'),detail=element('p');
  let view=0,zoom=1,active=0;const hidden=new Set<number>(),seen=new Set<number>();
  const draw=(animate=false)=>{
   const car=carArt(data.diseno??defaults,hidden,view,zoom,active);picture.replaceChildren(car);
   if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)car.animate([{opacity:.55,transform:'translateY(-3px)'},{opacity:1,transform:'translateY(0)'}],{duration:230});
   detail.textContent=parts[active][0]+' · '+parts[active][1]+(hidden.has(active)?' · Capa separada':'');
  };
  parts.forEach(([label],i)=>tools.append(button(label,()=>{active=i;seen.add(i);draw(true);})));
  panel.append(picture,tools,detail,button('Cambiar perspectiva',()=>{view=(view+1)%3;draw();}),button('Ampliar',()=>{zoom=Math.min(1.4,zoom+.2);draw();}),
   button('Reducir',()=>{zoom=Math.max(1,zoom-.2);draw();}),button('Separar o mostrar capa',()=>{if(!hidden.delete(active))hidden.add(active);draw(true);}),
   button('Restaurar vista completa',()=>{hidden.clear();view=0;zoom=1;draw();}));
  draw();
  const fields=parts.map(([label],i)=>select(panel,label,parts.map(row=>row[1]),old[i]));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='sistemas'){
  panel.append(element('p','Organiza las piezas por su función principal en el ejercicio. En el prototipo, varios sistemas colaboran.'));
  const fields=parts.map(([label],i)=>select(panel,label,systems,old[i]));answer=()=>fields.map(field=>field.value);
 }else if(stage==='tecnologias'){
  const fields=vehicles.map(([label,,energy,summary,review],i)=>{
   const card=element('article');card.append(element('h3',label),element('p',energy+' · '+summary),element('p',review));panel.append(card);
   return select(card,'Propulsión conceptual',vehicles.map(row=>row[1]),old[i]);
  });answer=()=>fields.map(field=>field.value);
 }else if(stage==='sensores'){
  const detail=element('p');
  sensors.forEach((label,i)=>panel.append(button(label,()=>{detail.textContent=label+' · '+['Lectura templada','Movimiento virtual moderado','Punto B de la escena','Objeto cercano en la maqueta','Valor ficticio dentro del intervalo','Registro AUR de ejemplo'][i];})));
  panel.append(detail);
  const fields=questions.map((label,i)=>select(panel,label,sensors,old[i]));answer=()=>fields.map(field=>field.value);
 }else if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  docs.forEach(([title,body])=>panel.append(button(title,()=>{seen.add(title);detail.replaceChildren(element('h3',title),element('p',body));})));
  panel.append(detail,element('p','Compara fechas, versiones y condiciones antes de juntar resultados.'));
  answer=()=>docs.flatMap(([title])=>seen.has(title)?[title]:[]);
 }else if(stage==='diagnostico'||stage==='tablero'||stage==='casos'){
  const rows=stage==='diagnostico'?logs:stage==='tablero'?dashboards:cases;
  const choices=stage==='diagnostico'?logTypes:rows.map(row=>String(row[2]));
  const fields=rows.map(([label,note],i)=>{
   const card=element('fieldset');card.append(element('legend',label),element('p',note));panel.append(card);
   return select(card,stage==='diagnostico'?'Estado de la evidencia':'Siguiente paso',choices,old[i]);
  });answer=()=>fields.map(field=>field.value);
 }else if(stage==='diseno'){
  const config=old.length?old:defaults;
  const name=nameField('Nombre del vehículo',config[0]),options=[bodies,vehicles.map(row=>row[1]),colors,colors,['Urbanas','Clásicas'],['Rectas','Dobles'],['Claro','Oscuro'],['◆','✦','▣'],priorities,profiles];
  const fields=options.map((list,i)=>select(panel,['Carrocería','Propulsión','Color principal','Color secundario','Ruedas','Luces','Interior','Logotipo','Prioridad','Perfil'][i],list,i===9?profiles[Number(config[10])]:config[i+1]));
  answer=()=>[name.value.trim(),...fields.slice(0,9).map(field=>field.value),String(profiles.indexOf(fields[9].value))];
  const preview=element('section');let perspective=0,zoom=1;
  const draw=()=>{
   const design=answer(),result=trial(design,Number(design[10]));
   preview.replaceChildren(carArt(design,new Set(),perspective,zoom),element('p',result.suitable?'El diseño responde al perfil elegido.':'Revisa la carrocería y la prioridad del perfil.'));
  };
  panel.append(preview,button('Cambiar perspectiva',()=>{perspective=(perspective+1)%3;draw();}),button('Ampliar o reducir',()=>{zoom=zoom===1?1.3:1;draw();}));
  [name,...fields].forEach(field=>field.addEventListener('input',draw));draw();
 }else if(stage==='usuarios'){
  const fields=profiles.map((label,i)=>{
   panel.append(element('p',['Entregas urbanas con espacio para pedidos.','Traslados familiares y comodidad.','Una exhibición que explique el prototipo.'][i]));
   const field=select(panel,label,bodies,old[i]);field.addEventListener('change',()=>{status.textContent=label+' · '+field.value+' · Compara capacidad, comodidad y propósito.';});return field;
  });answer=()=>fields.map(field=>field.value);
 }else if(stage==='pruebas'){
  const ran=new Set<string>(),preview=element('section'),design=data.diseno??defaults;
  tests.forEach((label,i)=>panel.append(button(label,()=>{
   const result=trial(design,i);ran.add(label);
   preview.replaceChildren(carArt(design,new Set(),i),element('h3',label),
    element('p','Configuración '+(result.configured?'completa':'pendiente')+' · Perfil '+(result.suitable?'adecuado':'por revisar')+' · '+result.technology),
    element('p',result.verified?'Resultado conceptual verificado.':'Observación pendiente: compara las prioridades de la escena con el diseño.'));
  })));
  panel.append(preview);answer=()=>tests.filter(label=>ran.has(label));
 }else if(stage==='mantenimiento'){
  const calendar=element('div','','data-grid');
  const fields=maintenance.map((label,i)=>select(panel,label,intervals,old[i]));
  const draw=()=>calendar.replaceChildren(...intervals.map(period=>{
   const card=element('article');card.append(element('h3',period),...maintenance.flatMap((label,i)=>fields[i].value===period?[element('p',label)]:[]));return card;
  }));
  fields.forEach(field=>field.addEventListener('change',draw));panel.append(calendar);draw();
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='atencion'){
  const fields=service.map(([label,...choices],i)=>{
   const field=select(panel,label,choices,old[i]===undefined?'':choices[Number(old[i])]);
   field.addEventListener('change',()=>{status.textContent=field.selectedIndex===3?'Alejandro mantiene pendiente la confirmación.':'La persona recibe información sobre el alcance de la revisión.';});return field;
  });
  answer=()=>fields.map((field,i)=>String(service[i].slice(1).indexOf(field.value)));
 }else if(stage==='taller'){
  const name=nameField('Nombre del taller',old[0]??'Aurora'),color=select(panel,'Color',colors,old[1]??colors[1]),chosen=new Set(old.slice(2)),view=element('div');
  const entries=[...workshop.map(row=>row[0]),...furniture];
  const tools=entries.map(label=>button(label,()=>{
   if(!chosen.delete(label)&&cost([...chosen,label])<=100)chosen.add(label);draw();
  }));
  const draw=()=>{
   const selected=[...chosen],layout=element('div','','data-map');
   furniture.forEach(label=>layout.append(element('span',chosen.has(label)?label:'Espacio libre',chosen.has(label)?'data-active':'')));
   layout.style.borderColor=shades[colors.indexOf(color.value)];
   tools.forEach((control,i)=>{const label=entries[i],price=workshop.find(row=>row[0]===label)?.[1]??0;
    control.textContent=(chosen.has(label)?'✓ ':'')+label+(price?' · '+price:'');
    control.disabled=!chosen.has(label)&&cost(selected)+price>100;control.setAttribute('aria-pressed',String(chosen.has(label)));
   });
   view.replaceChildren(element('h3',name.value),layout,element('p',cost(selected)+' / 100 unidades'),
    ...['Diagnóstico','Organización','Documentación','Atención','Preparación','Seguimiento'].map((label,i)=>element('p',label+' · '+(chosen.has(workshop[[0,2,4,5,3,6][i]][0])?'Previsto':'Pendiente'))));
  };
  [name,color].forEach(field=>field.addEventListener('input',draw));panel.append(...tools,view);draw();
  answer=()=>[name.value.trim(),color.value,...chosen];
 }
 const previewOnly=main===''&&stage==='pruebas';
 if(!previewOnly)panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(validAurora(stage,values))submit(values);else status.textContent='Completa las comprobaciones y revisa las selecciones.';
 }));
 panel.append(button('Volver',back));
}
