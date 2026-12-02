import {element,type MobileUi} from './mobileUi.ts';
import {alerts,classifications,principles,situations,logs,roles,resources,permissions,access,duties,nodes,defenses,levels,risks,stages,response,copies,budget,measures,ethics,extras,total,prepared,fingerprint,validSentinel} from './sentinel.ts';

export function sentinelMap(active=-1,zoom=1,dawn=false){
 const canvas=element('canvas','','river-art');canvas.width=165;canvas.height=90;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Mapa conceptual del centro de operaciones y las instituciones');
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const p=[[29,25],[29,65],[79,19],[79,49],[132,25],[132,66]];
 ctx.fillStyle=dawn?'#705b8d':'#171d38';ctx.fillRect(0,0,165,90);
 ctx.translate(82,45);ctx.scale(zoom,zoom);ctx.translate(-82,-45);
 ctx.strokeStyle='#64c6cc';ctx.lineWidth=2;
 for(const [a,b] of [[0,3],[1,3],[2,3],[3,4],[3,5],[4,5]]){
  ctx.beginPath();ctx.moveTo(...p[a] as [number,number]);ctx.lineTo(...p[b] as [number,number]);ctx.stroke();
 }
 for(const [i,[x,y]] of p.entries()){
  ctx.fillStyle=i===active?'#ffb88b':'#5167a2';ctx.fillRect(x-11,y-9,22,18);
  ctx.fillStyle='#adf5d9';ctx.fillRect(x-8,y-6,16,3);
  ctx.fillStyle='#fff3d6';ctx.font='9px monospace';ctx.fillText(String(i+1),x-3,y+6);
 }
 return canvas;
}
export function sentinelSummary(data:Record<string,string[]>){
 const box=element('section');
 const results=[
  'Alertas revisadas · '+(data.alertas?.length??0), 'Registros marcados · '+(data.registros?.join(', ')||'Pendientes'),
  'Permisos revisados · '+(data.permisos?.length??0),'Riesgos · '+(data.riesgos?.length??0),'Plan · '+(data.respuesta?.length??0)+' acciones',
  'Copia propuesta · '+(data.recuperacion?.[0]??'Pendiente'),'Centro · '+(data.centro?.join(', ')||'Sin personalización'),
  'Decisiones profesionales · '+(data.etica?.map((answer,i)=>ethics[i][1+Number(answer)]).join(' · ')||'Pendientes')
 ];
 box.append(sentinelMap(),...results.map(line=>element('p',line)));
 return box;
}

export function sentinelScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={alertas:'Panel de alertas',principios:'Principios de seguridad',registros:'Visor de registros',permisos:'Control de accesos',red:'Mapa defensivo',cripto:'Laboratorio criptográfico',riesgos:'Matriz de riesgos',respuesta:'Plan de respuesta',recuperacion:'Mesa de recuperación',centro:'Diseña tu centro',etica:'Ética informática'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen sentinel-screen'),status=element('p');
 status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas Centinela');
 for(const [id,label] of [['alertas','Alertas'],['principios','Evidencias'],['registros','Registros'],['red','Red'],['riesgos','Riesgos'],['respuesta','Respuesta'],['cripto','Criptografía'],['centro','Centro']]){
  const tab=button(label,()=>open(id));tab.disabled=id!==stage&&id!==main&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');
  field.add(new Option('Selecciona',''));options.forEach(v=>field.add(new Option(v,v)));
  field.value=initial;row.append(field);parent.append(row);return field;
 };
 let answer=()=>[] as string[];
 if(stage==='alertas'){
  panel.append(element('p','CENTINELA-026 · 12 sistemas supervisados · 4 instituciones · 16 alertas en revisión. Acciones autorizadas: conservar originales, contrastar e informar al equipo.'));
  const fields=alerts.map(([title,tag,explain],i)=>{
   const field=select(panel,title,classifications,old[i]),note=element('p');panel.append(note);
   field.addEventListener('change',()=>{note.textContent=(field.value===classifications[tag]?'Coincide con la revisión. ':'Reconsidera la clasificación. ')+explain;});
   return field;
  });
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='principios'){
  panel.append(element('p','Confidencialidad: acceso autorizado. Integridad: cambios comprobables. Disponibilidad: acceso cuando se necesita.'));
  const fields=situations.map(([title,tags],i)=>{
   const box=element('fieldset');box.append(element('legend',title));panel.append(box);
   const controls=principles.map((name,n)=>{
    const label=element('label',name,'case-board-row'),field=element('input');field.type='checkbox';
    field.checked=!!old[i]?.split(',').includes(String(n));label.prepend(field);box.append(label);return field;
   });
   box.append(button('Consultar explicación',()=>{status.textContent='Principios vinculados · '+tags.map(n=>principles[n]).join(' y ');}));
   return controls;
  });
  answer=()=>fields.map(row=>row.flatMap((field,i)=>field.checked?[i]:[]).join(','));
 }else if(stage==='registros'){
  const filter=select(panel,'Actividad',['Todas',...new Set(logs.map(row=>row[3]))],'Todas');
  const order=select(panel,'Orden',['Más antiguos','Más recientes'],'Más antiguos');
  const list=element('ol'),picked=new Set(old),detail=element('article');
  const draw=()=>{
   const subset=logs.filter(row=>filter.value==='Todas'||row[3]===filter.value);
   if(order.value==='Más recientes')subset.reverse();
   list.replaceChildren(...subset.map(([id,time,service,type,authorization,note,source])=>{
    const row=element('li');
    row.append(button(time+' · '+id+' · '+service,()=>{
     const comparison=type==='Integridad'?'La referencia anterior y la copia reciente muestran cantidades distintas. El original se conserva.':'Contrasta esta entrada con el documento relacionado antes de interpretarla.';
     detail.replaceChildren(element('h3',id+' · '+type),element('p','Madrugada del caso · '+time+' · '+service),element('p','Autorización · '+authorization),element('p',note),element('p','Fuente · '+source),element('p',comparison));
    }),button((picked.has(id)?'✓ ':'')+'Marcar '+id,()=>{if(picked.has(id))picked.delete(id);else picked.add(id);draw();}));
    return row;
   }));
  };
  panel.append(element('p','Marca las entradas cuya modificación o autorización sigue pendiente. El visor conserva todos los originales.'),list,detail);
  [filter,order].forEach(field=>field.addEventListener('change',draw));draw();answer=()=>[...picked].sort();
 }else if(stage==='permisos'){
  const fields=roles.flatMap((role,i)=>{
   const box=element('fieldset');box.append(element('legend',role),element('p',duties[i]));panel.append(box);
   return resources.map((name,n)=>select(box,name,permissions,old[i*5+n]??permissions[0]));
  });
  const result=element('p');
  const draw=()=>{
   const expected=access.flat();
   const current=fields.map(field=>permissions.indexOf(field.value));
   const extra=current.filter((v,i)=>v>expected[i]).length,missing=current.filter((v,i)=>v<expected[i]).length;
   result.textContent='Adecuación · '+current.filter((v,i)=>v===expected[i]).length+' / 25 · Privacidad: '+(extra?'hay permisos excesivos':'sin permisos excesivos')+' · Organización: '+(missing?'faltan permisos necesarios':'tareas cubiertas')+' · Trazabilidad: roles documentados.';
  };
  fields.forEach(field=>field.addEventListener('change',draw));panel.append(result);draw();answer=()=>fields.map(field=>field.value);
 }else if(stage==='red'){
  const diagram=element('div');let active=-1,zoom=1;
  const fields=defenses.map(([name,purpose],i)=>select(panel,name+' · '+purpose,nodes,old[i]));
  const draw=()=>diagram.replaceChildren(sentinelMap(active,zoom));
  panel.prepend(diagram);
  const controls=element('div','','dental-tools');
  controls.append(button('Ampliar',()=>{zoom=Math.min(1.25,zoom+.125);draw();}),button('Reducir',()=>{zoom=Math.max(1,zoom-.125);draw();}));
  nodes.forEach((name,i)=>controls.append(button((i+1)+'. '+name,()=>{active=i;draw();status.textContent=name+' · Medidas asignadas '+fields.filter(field=>field.value===name).length;})));
  panel.append(controls);draw();
  fields.forEach(field=>field.addEventListener('change',()=>{
   status.textContent='Cobertura conceptual · Acceso '+Number(!!fields[0].value)+' · Visibilidad '+Number(!!fields[1].value)+' · Continuidad '+Number(!!fields[2].value)+' · Recuperación '+Number(!!fields[3].value)+' · Integridad '+Number(!!fields[4].value);
  }));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='cripto'){
  const seen=new Set(old),output=element('section');
  const actions=['Cifrado','Huella','Firma','Autenticación'];
  const mark=(label:string)=>{seen.add(label);status.textContent=seen.size+' / 4 estaciones consultadas';};
  panel.append(button('Cifrado',()=>{
   output.replaceChildren(element('p','Mensaje ficticio · Revisión abierta'),button('Mostrar representación protegida',()=>{
    output.replaceChildren(element('p','▣ ▥ ▧ ▩ · Representación conceptual de un mensaje protegido'),element('p','El cifrado ayuda a que la información solo sea legible para quien está autorizado.'));mark(actions[0]);
   }));
  }),button('Huella digital',()=>{
   const baseline='CENTINELA: copia ficticia C-026',result=element('p');
   const show=async(changed:boolean)=>{
    try{
     const current=changed?baseline+' · nota de revisión':baseline;
     const [left,right]=await Promise.all([fingerprint(baseline),fingerprint(current)]);
     result.textContent='SHA-256 de referencia · '+left+' | Copia · '+right+' · '+(left===right?'Coinciden':'Difieren');mark(actions[1]);
    }catch{result.textContent='Este entorno de navegador no tiene disponible el cálculo local de huellas.';}
   };
   output.replaceChildren(element('p','Dos copias ficticias parten del mismo texto. Compara sus huellas con una referencia confiable.'),button('Comparar copias',()=>void show(false)),button('Cambiar la copia de ejemplo',()=>void show(true)),result);
  }),button('Firma digital',()=>{
   output.replaceChildren(element('p','Acta ficticia C-026 · Firma representada: verificada.'),element('p','Una firma digital puede ayudar a verificar la procedencia y si el documento cambió.'));mark(actions[2]);
  }),button('Autenticación',()=>{
   output.replaceChildren(element('p','Una contraseña es un factor. La autenticación multifactor añade otra comprobación. Los permisos determinan qué puede hacer una identidad ya verificada.'));mark(actions[3]);
  }),output);
  answer=()=>actions.filter(label=>seen.has(label));
 }else if(stage==='riesgos'){
  const matrix=element('div','','data-map');
  const fields=risks.map(([label,body],i)=>{
   const box=element('fieldset'),[prob,impact,measure]=old[i]?.split('|')??[];
   box.append(element('legend',label),element('p',body),element('small','La valoración debe revisarse con Valeria.'));panel.append(box);
   return [select(box,'Probabilidad',levels,prob),select(box,'Impacto',levels,impact),select(box,'Medida',risks.map(row=>row[4]),measure)];
  });
  const draw=()=>matrix.replaceChildren(...levels.flatMap((prob,i)=>levels.map((impact,j)=>{
   const picks=fields.flatMap(([a,b],n)=>a.value===prob&&b.value===impact?[String(n+1)]:[]);
   return element('span',prob+' × '+impact+' · '+(picks.length?'Riesgos '+picks.join(', '):'Vacío'),picks.length?'data-active':'');
  })));
  fields.flat().forEach(field=>field.addEventListener('change',draw));panel.append(matrix);draw();
  answer=()=>fields.map(row=>row.map(field=>field.value).join('|'));
 }else if(stage==='respuesta'){
  const steps=element('ol');
  panel.append(element('p','La simulación registra un plan para el equipo autorizado. Conserva las evidencias.'),steps);
  stages.forEach(stage=>steps.append(element('li',stage)));
  const fields=response.map(([label],i)=>select(panel,label,stages,old[i]));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='recuperacion'){
  const seen=new Set<string>(),detail=element('article'),result=element('p');let picked=old[0]??'';
  for(const [id,time,body,verification] of copies)panel.append(button('Inspeccionar copia '+id,()=>{
   const digest=element('p','Calculando huella local…');
   seen.add(id);detail.replaceChildren(element('h3','Copia '+id+' · '+time),element('p',body),element('p',verification),digest);
   void fingerprint(id+'|'+time+'|'+body).then(hash=>{digest.textContent='SHA-256 · '+hash;}).catch(()=>{digest.textContent='Huella local no disponible.';});
  }));
  panel.append(detail,...copies.map(([id])=>button('Proponer copia '+id,()=>{
   if(seen.size<3){status.textContent='Compara las tres copias primero.';return;}
   picked=id;result.textContent=id==='C'?'Vista previa validada · 24 entradas. Originales preservados.':'Validación pendiente. El equipo conserva los originales y suspende la restauración.';
  })),result);answer=()=>seen.size===3&&picked?[picked]:[];
 }else if(stage==='centro'){
  const picks=[...old],summary=element('section');summary.setAttribute('aria-live','polite');
  const controls=budget.map(([name,cost])=>button(name,()=>{
   const i=picks.indexOf(name);if(i>=0)picks.splice(i,1);else if(total(picks)+cost<=100)picks.push(name);draw();
  }));
  const draw=()=>{
   const spent=total(picks);
   controls.forEach((control,i)=>{const [name,cost]=budget[i],active=picks.includes(name);control.textContent=(active?'✓ ':'')+name+' · '+cost;control.disabled=!active&&spent+cost>100;control.setAttribute('aria-pressed',String(active));});
   summary.replaceChildren(element('h3',spent+' / 100 unidades'),...measures.map((label,i)=>element('p',label+' · '+(budget.some(([name,,tag])=>picks.includes(name)&&tag===i)?'Contemplada':'Pendiente'))),
    element('p',prepared(picks)?'Medidas esenciales contempladas en el ejercicio.':'Para preparar el centro, contempla monitoreo, revisión de permisos y copias verificadas.'));
  };
  panel.append(sentinelMap(),...controls,summary);draw();answer=()=>picks;
 }else if(stage==='etica'){
  const decisions:string[]=[],body=element('section');let turn=0;
  const draw=()=>{
   const [prompt,...options]=ethics[turn];body.replaceChildren(element('h3',(turn+1)+' / 3 · '+prompt));
   options.slice(0,3).forEach((label,i)=>body.append(button(label,()=>{decisions[turn]=String(i);status.textContent=options[i+3];next.disabled=false;})));
  };
  const next=button('Continuar',()=>{if(++turn===ethics.length){submit(decisions);return;}status.textContent='';next.disabled=true;draw();});
  next.disabled=true;draw();panel.append(body,status,next,button('Volver',back));return;
 }
 panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(validSentinel(stage,values))submit(values);else status.textContent='Completa la actividad y revisa las decisiones antes de guardar.';
 }),button('Volver',back));
}
