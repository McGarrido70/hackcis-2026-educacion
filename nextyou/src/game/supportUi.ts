import {element,type MobileUi} from './mobileUi.ts';
import {categories,compatible,conversation,desk,equipment,extras,files,furniture,maintenance,parts,performance,printCases,printReady,profiles,readings,reportSections,resolveWeb,spend,states,suitable,supportValid,symptoms,tickets,ticketStateAllowed,webActions,webEvidence,workshop,workshopCost} from './support.ts';

export function computerArt(visible=parts.map((_,i)=>i),active=-1,zoom=1){
 const canvas=element('canvas','','river-art support-art');canvas.width=160;canvas.height=96;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Gabinete virtual. Componentes instalados: '+visible.map(i=>parts[i][0]).join(', '));
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 r(0,0,160,96,'#18253c');
 ctx.translate(80,48);ctx.scale(zoom,zoom);ctx.translate(-80,-48);
 r(24,10,112,76,'#667f9b');r(28,14,104,68,'#26364d');
 const slots=[[43,32,14,12],[66,26,16,20],[34,20,59,49],[103,24,20,9],[103,38,20,13],[44,51,37,7],[98,61,25,15],[44,32,11,11],[55,63,25,5]];
 for(const i of [2,0,1,3,4,5,6,7,8]){
  const [x,y,w,h]=slots[i];
  r(x,y,w,h,visible.includes(i)?i===active?'#edb460':i===2?'#42826e':'#608f9c':'#405268');
  if(visible.includes(i)&&i!==2){r(x+2,y+2,w-4,2,'#dfd6ad');r(x+2,y+h-3,w-4,1,'#263b51');}
 }
 return canvas;
}
function workshopArt(items:string[]){
 const board=element('div','','data-map');
 furniture.forEach((label,i)=>board.append(element('span',(i+1)+'. '+(items.includes(label)?label:'Espacio libre'),items.includes(label)?'data-active':'')));
 return board;
}
export function supportSummary(data:Record<string,string[]>){
 const box=element('section'),[profile,...picks]=data.ensamblaje??[];
 box.append(computerArt(),element('p','Componentes reconocidos · '+(data.hardware?.length??0)),
  element('p','Equipo · '+(profile===undefined?'Sin ensamblaje':profiles[Number(profile)]+' · '+picks.map(i=>equipment[Number(i)][0]).join(', '))),
  element('p','Solicitudes resueltas · '+(data.tickets?.slice(0,8).filter(x=>x==='Resuelto').length??0)+' · Informes · '+(data.informes?2:0)),
  element('p','Casos · Error 404 '+resolveWeb(data.web?.[0])+' · Impresión '+(printReady(data.impresora??[])?'Verificada':'Pendiente')),
  element('p','Atención · '+(data.usuario?.map((option,i)=>conversation[i][1+Number(option)]).join(' · ')||'Pendiente')));
 if(data.taller)box.append(workshopArt(data.taller),element('p','Taller · '+workshopCost(data.taller)+' / 100 unidades'));
 return box;
}

export function supportScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={hardware:'Interior de una computadora',ensamblaje:'Ensamblaje virtual',diagnostico:'Hardware o software',escritorio:'Escritorio virtual',archivo:'Cambios del fin de semana',web:'Navegador virtual',impresora:'Impresora de Mercado Digital',rendimiento:'Panel de rendimiento',tickets:'Mesa de ayuda',usuario:'Atención al usuario',mantenimiento:'Calendario preventivo',taller:'Diseña tu taller',informes:'Base de conocimiento'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen support-screen'),status=element('p');
 status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas de soporte');
 for(const [id,label] of [['hardware','Hardware'],['escritorio','Software'],['diagnostico','Diagnóstico'],['tickets','Solicitudes'],['taller','Taller'],['informes','Informes'],['ensamblaje','Ensamblaje'],['rendimiento','Rendimiento'],['mantenimiento','Calendario'],['web','Error 404'],['impresora','Impresión']]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,choices:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),control=element('select');
  control.add(new Option('Selecciona',''));choices.forEach(value=>control.add(new Option(value,value)));
  control.value=initial;row.append(control);parent.append(row);return control;
 };
 let answer=()=>[] as string[];
 if(stage==='hardware'){
  const picture=element('div'),detail=element('p'),controls=element('div','','dental-tools');
  const visible=new Set(parts.map((_,i)=>i));let active=0,zoom=1;
  const draw=()=>{
   picture.replaceChildren(computerArt([...visible],active,zoom));detail.textContent=parts[active][0]+' · '+parts[active][1]+' · '+(visible.has(active)?'En su posición virtual':'En la bandeja virtual');
   controls.replaceChildren(...parts.map(([name],i)=>button(name,()=>{active=i;draw();})));
  };
  panel.append(picture,controls,detail,button('Retirar pieza virtual',()=>{visible.delete(active);draw();}),button('Colocar en su posición',()=>{visible.add(active);draw();}),
   button('Ampliar',()=>{zoom=Math.min(1.4,zoom+.2);draw();}),button('Reducir',()=>{zoom=Math.max(1,zoom-.2);draw();}));
  draw();const fields=parts.map(([name],i)=>select(panel,name,parts.map(row=>row[1]),old[i]));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='ensamblaje'){
  const profile=select(panel,'Perfil',profiles,profiles[Number(old[0]??0)]);
  const selections=['Procesador','RAM','Unidad','Gráfica','Base'].map((label,i)=>select(panel,label,equipment.filter(row=>row[2]===i).map(row=>row[0]),equipment[Number(old[i+1])]?.[0]));
  const summary=element('section');panel.append(summary);
  const picks=()=>selections.flatMap(field=>{const idx=equipment.findIndex(row=>row[0]===field.value);return idx>=0?[idx]:[];});
  const draw=()=>{
   const list=picks(),valid=compatible(list),match=suitable(profiles.indexOf(profile.value),list);
   summary.replaceChildren(computerArt(list.flatMap(i=>[[0],[0],[0],[1],[1],[4],[3],[5],[5],[2,6,7,8]][i])),
    element('p',spend(list)+' / 100 · '+(valid?'Configuración compatible':'Revisa piezas y presupuesto')+' · '+(match?'Cumple el perfil':'Revisa las tareas del perfil')),
    element('p','Procesamiento · '+(selections[0].value||'Pendiente')+' · Gráfica · '+(selections[3].value||'Pendiente')+' · Archivos · '+(selections[2].value||'Pendiente')+' · Trabajo simultáneo · '+(selections[1].value||'Pendiente')));
  };
  [profile,...selections].forEach(field=>field.addEventListener('change',draw));draw();answer=()=>[String(profiles.indexOf(profile.value)),...picks().map(String)];
 }else if(stage==='diagnostico'){
  const fields=symptoms.map(([title,,note],i)=>{
   const box=element('fieldset');box.append(element('legend',title));panel.append(box);
   const picks=categories.map((label,n)=>{
    const row=element('label',label,'case-board-row'),input=element('input');input.type='checkbox';
    input.checked=!!old[i]?.split(',').includes(String(n));input.addEventListener('change',()=>{status.textContent=note;});
    row.prepend(input);box.append(row);return input;
   });
   return picks;
  });
  answer=()=>fields.map(row=>row.flatMap((field,i)=>field.checked?[i]:[]).join(','));
 }else if(stage==='escritorio'){
  const done=new Set(old),detail=element('section');
  const views=['Aplicaciones','Explorador','Configuración','Tareas','Sistema','Dispositivos','Actualizaciones','Papelera'];
  const describe=(i:number)=>[
   'Editor, demostración audiovisual y visor de catálogos.',
   'Documentos importantes: archivo de pedidos y acta. Temporales: caché de la demostración.',
   'Perfil de laboratorio. Ajustes de ejemplo.',
   'Memoria virtual '+(done.has(desk[0])?'54':'91')+' %.',
   'Almacenamiento disponible '+(done.has(desk[1])?'31':'7')+' unidades.',
   'Teclado, pantalla e impresora de ejemplo reconocidos.',
   done.has(desk[2])?'Versión virtual 2.1 · compatible.':'Versión 2.0 instalada. La 2.1 fue aprobada para este entorno.',
   done.has(desk[1])?'Contiene temporales ficticios. Documentos importantes conservados.':'Sin temporales.'
  ][i];
  const draw=(i:number)=>detail.replaceChildren(element('h3',views[i]),element('p',describe(i)));
  views.forEach((label,i)=>panel.append(button(label,()=>draw(i))));panel.append(detail);
  desk.forEach((label,i)=>panel.append(button(label,()=>{done.add(label);draw([3,7,6][i]);})));
  answer=()=>desk.filter(label=>done.has(label));
 }else if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  panel.append(element('p','Viernes: preparación → sábado: aplicaciones → domingo: configuración → lunes: reportes.'));
  for(const [title,body] of files)panel.append(button(title,()=>{seen.add(title);detail.replaceChildren(element('h3',title),element('p',body));}));
  panel.append(detail);answer=()=>files.flatMap(([title])=>seen.has(title)?[title]:[]);
 }else if(stage==='web'){
  const browser=element('article','','software-device'),evidence=element('p'),used=new Set<string>();
  panel.append(browser,evidence);
  const draw=(state:string)=>browser.replaceChildren(element('p','Navegador virtual · Oficina › Trámites'),
   element('h3',state==='Verificado'?'Trámites vigentes':state==='Derivado'?'Revisión de navegación solicitada':'ERROR 404 · Recurso no encontrado'),
   element('p',state==='Verificado'?'El marcador documentado abre la ficha, el calendario y la ayuda.':'Un 404 indica que el recurso solicitado no se encontró. El equipo y la conexión pueden seguir funcionando.'));
  draw(resolveWeb(old[0]));
  for(const [title,body] of webEvidence)panel.append(button(title,()=>{used.add(title);evidence.textContent=body;}));
  const field=select(panel,'Acción',webActions,old[0]);
  let checked=false;
  field.addEventListener('change',()=>{checked=false;});
  panel.append(button('Comprobar resultado',()=>{
   if(!used.has('Ubicación anterior')||!used.has('Documentación')){status.textContent='Compara el marcador anterior con la documentación.';return;}
   checked=true;draw(resolveWeb(field.value));
  }));
  answer=()=>checked?[field.value]:[];
 }else if(stage==='impresora'){
  const preview=element('article','','software-device');
  let printed=false;
  panel.append(element('p','Impresora virtual · Papel disponible: 20 hojas · Conexión ficticia activa.'),preview);
  const fields=printCases.map(([title,solution,observed],i)=>{
   panel.append(element('p',observed));
   return select(panel,title,[solution,'Mantener configuración anterior'],old[i]);
  });
  fields.forEach(field=>field.addEventListener('change',()=>{printed=false;preview.replaceChildren();}));
  panel.append(button('Imprimir comprobante ficticio',()=>{
   printed=printReady(fields.map(field=>field.value));
   preview.replaceChildren(element('h3',printed?'Comprobante de Mercado Digital':'Impresión en revisión'),
    element('p',printed?'Pedido de ejemplo 027 · Destino Mercado · Documento procesado.':'Revisa destino, cola y configuración. Los documentos permanecen en el ejercicio.'));
  }));
  answer=()=>printed?fields.map(field=>field.value):[];
 }else if(stage==='rendimiento'){
  const fields=performance.map(([name,,,,expected],i)=>{
   const row=element('article'),detail=element('p');row.append(element('h3',name));panel.append(row);
   const field=select(row,'Comprobación',[...performance.map(p=>p[4]),'Consultar necesidades','Solicitar revisión especializada'],old[i]);
   const draw=()=>{const r=readings(i,field.value);detail.textContent='Procesador '+r.cpu+' % · RAM '+r.ram+' % · Espacio '+r.space+' unidades · '+(field.value===expected?'Indicador actualizado':'Revisa las tareas activas y el almacenamiento.');};
   field.addEventListener('change',draw);row.append(detail);draw();return field;
  });
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='tickets'){
  const priorities:HTMLSelectElement[]=[];
  const fields=tickets.map(([id,user,description,category,impact,evidence,owner],i)=>{
   const row=element('fieldset');row.append(element('legend',id+' · '+user),element('p',description+' · '+category+' · '+impact),
    element('p','Evidencia · '+evidence+' · Responsable · '+owner));panel.append(row);
   const available=states.filter(state=>ticketStateAllowed(i,state,data));
   const field=select(row,'Estado',available,available.includes(old[i])?old[i]:states[0]);
   priorities.push(select(row,'Prioridad según impacto',['Alta','Normal'],old[i+8]));
   row.append(element('small','Próximo paso · '+['Verificar el marcador oficial','Comprobar el destino y la cola','Contrastar indicadores','Guiar en el laboratorio','Consultar inventario','Verificar la copia ficticia','Probar en varios equipos','Contrastar con Hugo'][i]));
   return field;
  });
  answer=()=>[...fields,...priorities].map(field=>field.value);
 }else if(stage==='usuario'){
  const picks:string[]=[],detail=element('section');let turn=0;
  const draw=()=>{
   const [prompt,...options]=conversation[turn];detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+prompt));
   options.slice(0,3).forEach((label,i)=>detail.append(button(label,()=>{picks[turn]=String(i);status.textContent=options[i+3];next.disabled=false;})));
  };
  const next=button('Continuar',()=>{if(++turn===conversation.length){submit(picks);return;}status.textContent='';next.disabled=true;draw();});
  next.disabled=true;draw();panel.append(detail,status,next,button('Volver',back));return;
 }else if(stage==='mantenimiento'){
  const calendar=element('div','','data-grid');
  const fields=maintenance.map((label,i)=>select(panel,label,['Semanal','Mensual'],old[i]));
  const draw=()=>calendar.replaceChildren(...['Semanal','Mensual'].map(period=>{
   const tile=element('article');tile.append(element('h3',period),...maintenance.flatMap((label,i)=>fields[i].value===period?[element('p',label)]:[]));return tile;
  }));
  fields.forEach(field=>field.addEventListener('change',draw));panel.append(calendar,element('p','El mantenimiento reduce algunos problemas futuros. Las incidencias siguen necesitando revisión.'));draw();
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='taller'){
  const picks=new Set(old),summary=element('section');
  const options=[...workshop.map(row=>row[0]),...furniture];
  const controls=options.map(label=>button(label,()=>{
   if(!picks.has(label)){const proposed=[...picks,label];if(workshopCost(proposed)<=100)picks.add(label);}
   else picks.delete(label);
   draw();
  }));
  const draw=()=>{
   const list=[...picks],total=workshopCost(list);
   controls.forEach((control,i)=>{
    const name=options[i],price=workshop.find(row=>row[0]===name)?.[1]??0;
    control.textContent=(picks.has(name)?'✓ ':'')+name+(price?' · '+price:'');control.disabled=!picks.has(name)&&total+price>100;
    control.setAttribute('aria-pressed',String(picks.has(name)));
   });
   summary.replaceChildren(workshopArt(list),element('p',total+' / 100 unidades'),
    ...['Atención','Organización','Recursos','Prevención','Servicio','Seguimiento'].map((name,i)=>element('p',name+' · '+(picks.has(workshop[[0,2,1,7,3,4][i]][0])?'Contemplado':'Pendiente'))));
  };
  panel.append(...controls,summary);draw();answer=()=>[...picks];
 }else if(stage==='informes'){
  const reports=[['404','Marcador anterior','Clara ve un 404','Documentación oficial','Recurso trasladado','Comparar ubicaciones',data.web?.[0]??'Pendiente',resolveWeb(data.web?.[0]),'Actualizar documentación'],
   ['Impresión','No se imprime','Rosa espera el comprobante','Destino, cola y versión','Posibles configuraciones distintas','Revisar los tres componentes','Ajustes virtuales',printReady(data.impresora??[])?'Verificado':'Pendiente','Registrar versión aprobada']];
  const choices=reports.map(([id,...content],i)=>{
   const report=element('article');report.append(element('h3',id));
   reportSections.slice(0,-1).forEach((label,n)=>report.append(element('p',label+' · '+content[n])));
   panel.append(report);
   return select(report,'Estado según evidencias',['Verificado','Derivado','Pendiente'],old[i*2+1]);
  });
  answer=()=>reports.flatMap(([id],i)=>[id,choices[i].value]);
 }
 panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(supportValid(stage,values,data))submit(values);else status.textContent='Completa las comprobaciones y revisa las selecciones antes de guardar.';
 }),button('Volver',back));
}
