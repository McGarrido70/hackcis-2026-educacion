import {element,type MobileUi} from './mobileUi.ts';
import {graphicPreview} from './graphicUi.ts';
import {allowed,architectureReady,capacity,changes,coding,colors,columns,debugging,execute,homes,icons,indicators,initialLinks,layouts,modules,navigation,precise,projects,requirements,responsibilities,spent,tasks,testResults,tests,validSoftware,versions} from './software.ts';

export function nexusArt(beat=0){
 const canvas=element('canvas','','river-art');canvas.width=160;canvas.height=84;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Centro tecnológico Nexus de noche');
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 r(0,0,160,84,'#151b3a');r(112,9,13,13,'#b8b2d4');r(0,69,160,15,'#272649');
 for(let i=0;i<5;i++){
  const x=9+i*29,y=24+(i%3)*9;
  r(x,y,25,46,'#36346b');r(x+2,y+3,21,40,'#4a4380');
  for(let j=0;j<4;j++)r(x+5+(j%2)*9,y+7+Math.floor(j/2)*12,6,6,(j+i+beat)%3?'#62b5c5':'#9ee0a9');
 }
 if(beat>=2){
  r(21,16,119,53,'#6875ab');r(25,20,111,45,'#202647');
  for(let i=0;i<6;i++){r(33,25+i*6,4,3,i<4?'#83d4b4':'#ed9cba');r(43,25+i*6,38+(i*19)%40,2,'#83a6d7');}
 }
 return canvas;
}

export function dependencyArt(links:string[]){
 const canvas=element('canvas','','river-art');canvas.width=160;canvas.height=85;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Diagrama numerado de conexiones entre módulos');
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const points=[[19,42],[63,42],[108,19],[142,19],[108,66],[142,66]];
 ctx.fillStyle='#222649';ctx.fillRect(0,0,160,85);ctx.lineWidth=2;
 for(const link of links){
  const [from,to]=link.split(':').map(Number),[x,y]=points[from],[endX,endY]=points[to];
  ctx.strokeStyle=allowed.includes(link)?'#79d7cd':'#e6a1bf';ctx.beginPath();
  ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();
 }
 for(const [i,[x,y]] of points.entries()){
  ctx.fillStyle='#a5dfc5';ctx.fillRect(x-7,y-7,14,14);
  ctx.fillStyle='#29244b';ctx.font='bold 9px monospace';ctx.fillText(String(i+1),x-3,y+3);
 }
 return canvas;
}

export function softwareScreen(ui:MobileUi,stage:string,data:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,open:(stage:string)=>void){
 const titles:Record<string,string>={requisitos:'Tablero de requisitos',codigo:'Editor de bloques',repositorio:'Repositorio histórico',depurar:'Laboratorio de depuración',arquitectura:'Arquitectura de Nexus',pruebas:'Pruebas automatizadas',versiones:'Control de versiones',prototipo:'Tu aplicación',kanban:'Plan de trabajo'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen software-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const select=(parent:HTMLElement,label:string,options:readonly string[],old='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  field.add(new Option('Elige una opción',''));options.forEach(option=>field.add(new Option(option,option)));
  field.value=old;row.append(field);parent.append(row);return field;
 };
 const textField=(parent:HTMLElement,label:string,max:number,old='')=>{
  const row=element('label',label,'case-board-row'),field=element('input');field.type='text';field.maxLength=max;field.value=old;
  row.append(field);parent.append(row);return field;
 };
 const previous=data[stage]??[];
 let values=()=>[] as string[];
 let canSave=()=>true;
 if(stage==='requisitos'){
  panel.append(element('p','Funcional describe qué hace la aplicación. No funcional describe cómo debe comportarse.'));
  const fields=requirements.map((label,i)=>select(panel,label,['Funcional','No funcional'],previous[i]));
  const ambiguity=select(panel,'«Debe funcionar rápido». Elige una condición verificable.',precise,previous[12]);
  values=()=>[...fields.map(field=>field.value),ambiguity.value];
 }else if(stage==='codigo'||stage==='depurar'){
  const codingStage=stage==='codigo',blocks=codingStage?coding.map(row=>row[2]):debugging.map(row=>row[4]);
  const picks=blocks.map((_,i)=>previous[i]??''),ran=new Set<number>();
  const examples=codingStage?['Alias y grupo completos / sin grupo / sin alias','Horario disponible / horario ocupado','Cantidad: 3 · precio unitario: 20']:['Cantidad: 3 · precio unitario: 20','Espacios: 2','Una solicitud ficticia','Registro ficticio con un dato pendiente'];
  const inspect=element('section'),tabs=element('div','','dental-tools');let current=0;
  blocks.forEach((_,i)=>tabs.append(button((codingStage?coding[i]:debugging[i])[0],()=>{current=i;draw();})));
  const draw=()=>{
   const i=current,options=blocks[i];
   const sample=select(element('div'),'Datos de ensayo',codingStage&&i===0?['Completo','Sin grupo','Sin alias']:codingStage&&i===1?['Disponible','Ocupado']:['Caso de ejemplo']);
   sample.selectedIndex=1;sample.options[0].disabled=true;
   const code=element('pre'),output=element('p');output.setAttribute('role','status');
   const optionsPanel=element('fieldset');optionsPanel.append(element('legend','Selecciona un bloque'));
   const codeFor=()=>{
    const choice=Number(picks[i]);
    if(!picks[i])return codingStage?'función '+['registrar','consultarHorario','calcularMateriales'][i]+'( '+coding[i][1]+' ) …':debugging[i][1];
    if(codingStage){
     if(i===2)return 'función calcular(cantidad, precio) → cantidad '+(choice===1?'×':'+')+' precio';
     if(i===1)return 'función reservar(horario, lista) → '+['si libre, confirmar; si no, sugerir','si ocupado, confirmar','confirmar sin validar'][choice];
     return 'función registrar(alias, grupo) → '+['si ambos existen, confirmar','si existe el alias, confirmar','confirmar sin validar'][choice];
    }
    return choice===0?debugging[i][1]:['total = cantidad × precio','si espacios > 0: continuar','guardar → confirmar','si existe dato: mostrar; si no: avisar'][i];
   };
   code.textContent=codeFor();
   options.forEach((label,n)=>{
    const control=button(label,()=>{picks[i]=String(n);ran.delete(i);draw();});
    control.setAttribute('aria-pressed',String(picks[i]===String(n)));optionsPanel.append(control);
   });
   inspect.replaceChildren(element('h3',(codingStage?coding[i]:debugging[i])[0]),element('p',examples[i]),optionsPanel,
    code,element('p',codingStage?'Consola del ejercicio':'Inicial · '+debugging[i][2]+' · Esperado · '+debugging[i][3]),sample.parentElement!,
    button('Ejecutar',()=>{
     if(!picks[i]){output.textContent='Selecciona un bloque.';return;}
     ran.add(i);const result=execute(stage,i,picks[i],sample.selectedIndex-1);
     output.textContent='Consola · '+result+' · '+(Number(picks[i])===(codingStage?coding[i][3]:debugging[i][5])?'Bloque esperado para el ejercicio.':'Revisa si el bloque responde a la regla.');
    }),button('Reiniciar',()=>{picks[i]='';ran.delete(i);draw();}),output);
  };
  panel.append(tabs,inspect);draw();
  values=()=>picks;
  canSave=()=>{if(ran.size===blocks.length)return true;status.textContent='Ejecuta todos los desafíos antes de guardar.';return false;};
 }else if(stage==='repositorio'){
  const read=new Set<string>(),detail=element('article');
  for(const [version,date,change,files,coverage] of versions)panel.append(button('Versión '+version,()=>{
   read.add(version);detail.replaceChildren(element('h3','Versión '+version+' · '+date),element('p',change),element('p','Archivos · '+files),element('p','Pruebas · '+coverage));
   if(read.size===versions.length){detail.append(element('h3','Propuesta de reestructuración'),element('p','Separar responsabilidades, documentar cambios y fortalecer las pruebas. Se aplazó para cumplir la fecha de presentación.'));status.textContent='Documento encontrado';}
  }));
  panel.append(detail);values=()=>[...read];
 }else if(stage==='arquitectura'){
  const links=previous.length?previous.slice(6):[...initialLinks];
  const layout=modules.map((label,i)=>{panel.append(element('small',responsibilities[i]));return select(panel,label,layouts,previous[i]??layouts[i===0?0:i===1?1:2]);});
  const from=select(panel,'Origen',modules),to=select(panel,'Destino',modules);
  const network=element('section'),summary=element('section');
  const draw=()=>{
   network.replaceChildren(dependencyArt(links),...layouts.map(area=>element('p',area+' · '+modules.flatMap((name,n)=>layout[n].value===area?[(n+1)+'. '+name]:[]).join(', '))),
    ...links.map((link,i)=>{
     const [a,b]=link.split(':').map(Number),row=element('div','','dental-tools');
     row.append(element('span',modules[a]+' → '+modules[b]),button('Quitar conexión',()=>{links.splice(i,1);draw();}));return row;
    }));
  };
  layout.forEach(field=>field.addEventListener('change',draw));
  panel.append(button('Conectar',()=>{
   const a=modules.indexOf(from.value),b=modules.indexOf(to.value),link=a+':'+b;
   if(!allowed.includes(link)){status.textContent='Revisa las responsabilidades de los módulos. Este enlace no está disponible.';return;}
   if(!links.includes(link))links.push(link);draw();
  }),network,button('Simular flujo',()=>{
   const insights=[links.every(link=>allowed.includes(link)),links.includes('0:1'),links.includes('1:2'),links.includes('1:4')||links.includes('1:5'),architectureReady(links),links.includes('1:3')&&!links.includes('0:2')];
   summary.replaceChildren(...['Mantenibilidad','Claridad','Modularidad','Capacidad de crecimiento','Facilidad de pruebas','Protección de información'].map((label,i)=>element('p',label+' · '+(insights[i]?'Contemplada en el esquema':'Revisar conexiones'))));
  }),summary);
  draw();values=()=>[...layout.map(field=>field.value),...links];
 }else if(stage==='pruebas'){
  const results=testResults(data),ran=new Set<number>();
  const lines=tests.map(([name,type],i)=>{
   const row=element('article'),progress=element('p','Pendiente');progress.setAttribute('role','status');
   const run=()=>{
    progress.textContent='Ejecutando…';
    queueMicrotask(()=>{progress.textContent=results[i]?'Correcto':'Fallido · Revisa '+(['registro','validación','horarios','horarios','cálculo','duplicados','datos incompletos','arquitectura y condición'][i]);ran.add(i);});
   };
   row.append(element('h3',name+' · '+type),progress,button('Ejecutar',run));return {row,run};
  });
  panel.append(button('Ejecutar las ocho pruebas',()=>lines.forEach(line=>line.run())),...lines.map(line=>line.row));
  for(const [id,label] of [['codigo','Volver al editor'],['depurar','Revisar correcciones'],['arquitectura','Revisar módulos']])panel.append(button(label,()=>open(id)));
  values=()=>results.map(String);
  canSave=()=>{if(ran.size===tests.length)return true;status.textContent='Ejecuta las ocho pruebas para guardar el informe.';return false;};
 }else if(stage==='versiones'){
  let branch=false,reviewed=false,merged=false;
  const descriptions=changes.map((change,i)=>textField(panel,change,100,previous[i+1])),flow=element('p','● 4.8.2 · rama principal');
  flow.setAttribute('aria-live','polite');panel.append(flow);
  const draw=()=>{flow.textContent=merged?'● 4.8.2 ──┬── ● cambios integrados':reviewed?'● 4.8.2 ──┬── ● desarrollo en revisión':branch?'● 4.8.2 ──┬── desarrollo':'● 4.8.2 · rama principal';};
  descriptions.forEach(field=>field.addEventListener('input',()=>{reviewed=false;merged=false;draw();}));
  panel.append(button('Crear rama de desarrollo',()=>{branch=true;draw();}),
   button('Guardar cambios y solicitar revisión',()=>{
    if(!branch||descriptions.some(field=>!field.value.trim())){status.textContent='Crea la rama y describe los tres cambios.';return;}
    reviewed=true;draw();status.textContent='Los tres cambios ficticios quedaron listos para revisar.';
   }),button('Comparar versiones',()=>{status.textContent='4.8.2 · código heredado. Desarrollo · '+descriptions.map(field=>field.value.trim()).filter(Boolean).join(' · ');}),
   button('Integrar cambios aprobados',()=>{if(reviewed){merged=true;draw();status.textContent='Integración ficticia registrada.';}else status.textContent='Solicita revisión primero.';}),
   button('Restaurar versión de prueba',()=>{merged=false;reviewed=false;draw();status.textContent='Vista de prueba restaurada a 4.8.2. Tus descripciones siguen en la rama.';}));
  values=()=>[merged?'desarrollo':'',...descriptions.map(field=>field.value.trim())];
 }else if(stage==='prototipo'){
  const project=select(panel,'Proyecto',projects.map(p=>p[0]),previous[0]??projects[0][0]);
  const name=textField(panel,'Nombre de la aplicación',36,previous[1]??project.value);
  const color=select(panel,'Colores',colors,previous[2]??colors[0]),icon=select(panel,'Icono',icons,previous[3]??icons[0]);
  const home=select(panel,'Pantalla principal',homes,previous[4]??homes[0]),nav=select(panel,'Navegación',navigation,previous[5]??navigation[0]);
  const config=element('section'),device=element('article','','software-device'),result=element('p');
  result.setAttribute('role','status');panel.append(config,device);
  let fields:HTMLSelectElement[]=[],records=0,last='';const tried=new Set<string>();
  const configure=(saved=false)=>{
   config.replaceChildren();
   const features=(projects.find(p=>p[0]===project.value)??projects[0]).slice(1);
   fields=[select(config,'Primer botón',features,saved?(previous[6]??features[0]):features[0]),select(config,'Segundo botón',features,saved?(previous[7]??features[1]):features[1])];
   fields.forEach(field=>field.addEventListener('change',refresh));refresh();
  };
  const behavior=(label:string)=>{
   tried.add(label);
   if(/^(Registrar|Organizar)/.test(label)){
    const input=textField(result,'Referencia ficticia',20);
    result.append(button('Confirmar',()=>{
     if(!input.value.trim()){result.append(element('p','Completa la referencia para continuar.'));return;}
     records++;last='Solicitud de ejemplo '+records;result.replaceChildren(element('p',last+' guardada en esta vista previa.'));
    }));
   }else if(label==='Mostrar confirmaciones')result.textContent=last||'Aún no hay solicitudes en esta vista previa.';
   else if(label==='Consultar información autorizada')result.textContent='Perfil de demostración · Horario de recepción disponible para visitantes.';
   else if(label.includes('horarios'))result.textContent='Agenda ficticia · 09:00 disponible · 10:30 ocupado.';
   else if(label.includes('actividades')||label.includes('eventos'))result.textContent='Actividades ficticias · Taller de prototipos · Encuentro de Ciudad Horizonte.';
   else result.textContent=label+' · Guía de la biblioteca y actividades del centro comunitario.';
  };
  const refresh=()=>{
   tried.clear();result.replaceChildren();records=0;last='';
   const shade=['#ace1e3','#d5c2e8','#b9e7cc'][Math.max(0,colors.indexOf(color.value))];
   const header=graphicPreview({},[{shape:'Título',color:'#202848',x:50,y:50,size:17,angle:0}],'Cabecera',false,shade,{Título:icon.value+' '+name.value});
   const bar=element('nav','','dental-tools');
   fields.filter(field=>field.value).forEach(field=>bar.append(button(field.value,()=>{result.replaceChildren();behavior(field.value);})));
   const main=element('p',home.value===homes[0]?'Resumen · Entorno de demostración':'Accesos rápidos del prototipo');
   device.replaceChildren(header,...(nav.value===navigation[0]?[bar,main,result]:[main,result,bar]));
  };
  project.addEventListener('change',()=>{name.value=project.value;configure();});
  for(const field of [color,icon,home,nav])field.addEventListener('change',refresh);
  name.addEventListener('input',refresh);configure(true);
  values=()=>[project.value,name.value.trim(),color.value,icon.value,home.value,nav.value,...fields.map(field=>field.value)];
  canSave=()=>{if(fields.every(field=>tried.has(field.value)))return true;status.textContent='Prueba los dos botones de tu aplicación.';return false;};
 }else if(stage==='kanban'){
  const picks=previous.slice(8),board=element('section','','software-board'),summary=element('section');
  const sections=columns.map(column=>{const area=element('article');area.append(element('h3',column));board.append(area);return area;});
  const fields=tasks.map((task,i)=>{
   const holder=element('div'),field=select(holder,task,columns,previous[i]??columns[0]);
   field.addEventListener('change',draw);return {row:holder.firstElementChild!,field};
  });
  function draw(){
   for(const [i,section] of sections.entries()){
    const heading=section.firstElementChild!;
    section.replaceChildren(heading,...fields.filter(({field})=>field.value===columns[i]).map(({row})=>row));
   }
  }
  const buttons=capacity.map(([label,cost])=>button(label,()=>{
   const i=picks.indexOf(label);
   if(i>=0)picks.splice(i,1);else if(spent(picks)+cost<=100)picks.push(label);budget();
  }));
  const budget=()=>{
   const total=spent(picks);
   buttons.forEach((control,i)=>{const [name,cost]=capacity[i];const active=picks.includes(name);control.textContent=(active?'✓ ':'')+name+' · '+cost;control.disabled=!active&&total+cost>100;control.setAttribute('aria-pressed',String(active));});
   summary.replaceChildren(element('h3',total+' / 100 unidades'),...indicators.map((label,i)=>element('p',label+' · '+(capacity.some(([name,,tags])=>picks.includes(name)&&tags.some(tag=>tag===i))?'Trabajo previsto':'Sin asignación'))));
  };
  panel.append(element('p','El lanzamiento sigue sujeto a la revisión de privacidad y a los resultados de las pruebas.'),board,summary,...buttons);draw();budget();
  values=()=>[...fields.map(({field})=>field.value),...picks];
 }
 panel.append(status,button('Guardar',()=>{
  if(!canSave())return;
  const answer=values();
  if(validSoftware(stage,answer,data))submit(answer);
  else status.textContent='Revisa las selecciones y vuelve a intentar.';
 }),button('Volver',back));
}
