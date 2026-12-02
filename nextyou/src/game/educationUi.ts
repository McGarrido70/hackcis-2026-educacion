import {activities,archive,coherentLesson,layouts,minutes,moments,resourceCost,resources,situations,supports,themes,works} from './education.ts';
import {element,type MobileUi} from './mobileUi.ts';

export function schoolArt(active:boolean,layout=0){
 const canvas=element('canvas','','river-art school-art');canvas.width=160;canvas.height=82;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',active?'Estudiantes comparten materiales e ideas':'Aula con materiales guardados');
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const r=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 r('#f2d49a',0,0,160,82);r('#ad815f',0,40,160,42);
 r('#655148',40,8,81,28);r('#386f66',43,11,75,22);
 ctx.fillStyle='#fff5bf';ctx.font='12px monospace';ctx.fillText(active?'?  ?  ?':'…',56,26);
 for(let i=0;i<5;i++){
  const x=13+i*29,y=layout===2?53-Math.abs(2-i)*4:layout===1?44+i%2*14:50+i%2*5;
  r('#6f5146',x,y+10,21,13);r('#edbe7c',x,y+10,20,7);r('#fff1ca',x+4,y+11,9,4);
  r(['#48859d','#9874a3','#72965e','#cb7659','#537c90'][i],x+5,y+4,9,9);r('#cc9270',x+6,y,7,6);
  if(active&&i%2===0)r('#cc9270',x+15,y-3,3,12);
 }
 for(let i=0;i<3;i++)r('#f8edba',8+i*12,18,10,13);
 return canvas;
}

export function educationScreen(ui:MobileUi,step:string,stored:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void){
 const titles:Record<string,string>={archivo:'Archivo del salón',plan:'Planifica una clase',clase:'Tu primera clase',pizarra:'Pizarra interactiva',aula:'Diseña un aula inclusiva',evaluacion:'Evalúa para enseñar',recursos:'El aula del futuro'};
 const panel=ui.screen(titles[step],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const old=stored[step]??[];
 const fields:HTMLSelectElement[]=[];
 const select=(label:string,options:string[],value?:string)=>{
  const row=element('label',label,'case-board-row'),input=element('select');
  for(const item of options)input.add(new Option(item,item));
  if(value!==undefined)input.value=value;
  row.append(input);panel.append(row);fields.push(input);return input;
 };
 let save=()=>submit(fields.map(f=>f.value));
 const t=themes.find(([name])=>name===stored.plan?.[0])??themes[0];
 if(step==='archivo'){
  const seen=new Set<string>();
  const notes=['Incluyen borradores y preguntas originales.','Muestran trabajos donde se comparaban ideas.','Guardan ejemplos de comentarios para mejorar.','Quedaron materiales para proyectos que dejaron de hacerse.','Aquí está el cuaderno Las preguntas de nuestro salón.'];
  archive.forEach((item,i)=>panel.append(button(item,()=>{seen.add(item);status.textContent=notes[i];})));
  save=()=>{if(seen.size<archive.length)status.textContent='Consulta los cinco objetos.';else submit([...seen]);};
 }else if(step==='plan'){
  const topic=select('Tema',themes.map(theme=>theme[0]),old[0]);
  const goal=select('Objetivo de aprendizaje',themes.map(theme=>theme[1]));
  for(const [i,[name,time,detail]] of activities.entries()){
   panel.append(element('small',detail));
   select(name+' · '+time+' min',['Sin incluir',...moments],old[i+2]);
  }
  const values=()=>[topic.value,...fields.slice(2).map(f=>f.value),goal.value];
  const refresh=()=>{
   const plan=values(),count=minutes(plan);
   status.textContent=count+' de 45 minutos · Propósito: '+(themes.some(([name,objective])=>name===topic.value&&objective===goal.value)?'alineado':'revisa el objetivo')+
    ' · Participación: '+(plan.slice(2,8).some(moment=>moment!=='Sin incluir')?'prevista':'por incorporar')+
    ' · Aplicación: '+(plan.includes('Desarrollo')?'prevista':'pendiente')+' · Retroalimentación: '+(plan[8]==='Cierre'?'prevista':'por revisar')+
    ' · Accesibilidad: ofrece más de una manera de participar.';
  };
  goal.value=old.at(-1)??themes[0][1];
  topic.onchange=()=>{goal.value=themes.find(theme=>theme[0]===topic.value)![1];refresh();};
  fields.forEach(f=>f.addEventListener('change',refresh));refresh();
  save=()=>{
   const plan=values();
   if(minutes(plan)>45||!moments.every(moment=>plan.includes(moment))||!themes.some(([name,objective])=>name===plan[0]&&objective===plan.at(-1))){
    status.textContent='Incluye inicio, desarrollo y cierre dentro de 45 minutos y elige un objetivo del tema.';return;
   }
   submit(plan);
  };
 }else if(step==='clase'){
  panel.append(schoolArt(true),element('p',t[0]+' · '+t[1]));
  for(const moment of moments)panel.append(element('h2',moment),element('p',activities.filter((_,i)=>stored.plan?.[i+1]===moment).map(([name])=>name).join(', ')));
  const turn=element('div'),answers:string[]=[];
  const render=()=>{
   const scene=situations[answers.length];
   turn.replaceChildren();
   if(!scene){turn.append(element('p','Terminaste las tres situaciones. Observa qué oportunidades de participación abrió cada respuesta.'));return;}
   turn.append(element('h2',scene[0]));
   scene.slice(1,4).forEach((label,i)=>turn.append(button(label,()=>{answers.push(String(i));status.textContent=scene[i+4];render();})));
  };render();panel.append(turn);
  save=()=>{if(answers.length!==3)status.textContent='Responde las tres situaciones.';else submit(answers);};
 }else if(step==='pizarra'){
  panel.append(schoolArt(true),element('h2',t[0]),element('p',t[0]===themes[0][0]?'Río → cultivos → comunidad → zona industrial':t[0]===themes[1][0]?'Tienda ficticia · Precio original, descuento y presupuesto':'Feria escolar · Titular, imagen e información del evento'),element('p',t[2]));
  let ready=false;
  t[3].forEach((label,i)=>panel.append(button(label,()=>{ready=i===0;status.textContent=ready?'El salón contrasta las ideas y justifica su respuesta.':'Revisa el objetivo, prueba otra opción y explica qué cambiaría.';})));
  save=()=>{if(ready)submit(['aplicado']);else status.textContent='Completa la actividad de la pizarra.';};
 }else if(step==='aula'){
  const preview=element('div');panel.append(preview);
  select('Distribución',layouts,old[0]);
  select('Materiales',['Mesa común accesible','Estante por equipos','Estante de la docente'],old[1]);
  select('Grupos',['Parejas','Equipos pequeños','Trabajo individual con apoyo'],old[2]);
  select('Circulación',['Pasillos despejados','Espacio por revisar'],old[3]);
  select('Pizarra',['Frente visible','Lateral con punto de lectura'],old[4]);
  select('Acceso a recursos',['Disponible de varias maneras','Disponible durante la explicación'],old[5]);
  const chosen=new Set(old.slice(6));
  const render=()=>{
   preview.replaceChildren(schoolArt(true,layouts.indexOf(fields[0].value)));
   status.textContent='Accesibilidad: '+(fields[3].value==='Pasillos despejados'&&chosen.size?'prevista':'por revisar')+' · Visibilidad: '+fields[4].value+
    ' · Participación: '+fields[2].value+' · Organización: '+fields[1].value+' · Flexibilidad: '+chosen.size+' apoyos.';
  };
  for(const support of supports){
   const b=button(support,()=>{if(chosen.has(support))chosen.delete(support);else chosen.add(support);b.setAttribute('aria-pressed',String(chosen.has(support)));render();});
   b.setAttribute('aria-pressed',String(chosen.has(support)));panel.append(b);
  }
  fields.forEach(field=>field.addEventListener('change',render));render();
  save=()=>{if(!chosen.size)status.textContent='Selecciona un apoyo para la actividad.';else submit([...fields.map(f=>f.value),...chosen]);};
 }else if(step==='evaluacion'){
  panel.append(element('p','Rúbrica: comprensión del concepto, aplicación, claridad y fundamentación. Observa un avance y elige cómo facilitar el siguiente paso.'));
  works.forEach(([name,work,specific],i)=>{
   panel.append(element('h2',name),element('p',work));
   select('Evidencia que revisarías',['Comprensión','Aplicación','Claridad','Fundamentación'],old[i*2]);
   select('Retroalimentación',['Elegir',specific,'Reconocer un avance y pedir una explicación breve','Mostrar un ejemplo y proponer otra práctica'],old[i*2+1]);
  });
  save=()=>{if(fields.some(field=>field.value==='Elegir'))status.textContent='Elige retroalimentación para los cinco trabajos.';else submit(fields.map(f=>f.value));};
 }else{
  const picked=new Set(old),buttons=new Map<string,HTMLButtonElement>();
  const render=()=>{
   const used=resourceCost([...picked]);
   const covered=resources.filter(([name])=>picked.has(name)).map(([, ,indicator])=>indicator);
   status.textContent='Usado: '+used+' · Restante: '+(100-used)+' · '+['Diversidad','Accesibilidad','Desarrollo docente','Participación','Disponibilidad de materiales','Seguimiento'].map(indicator=>indicator+': '+(covered.includes(indicator as typeof resources[number][2])?'previsto':'pendiente')).join(' · ');
   resources.forEach(([name,cost])=>{const b=buttons.get(name)!;b.disabled=!picked.has(name)&&used+cost>100;b.setAttribute('aria-pressed',String(picked.has(name)));});
  };
  panel.append(element('p','Elige recursos según las necesidades del salón. Su utilidad depende de cómo se integren a las actividades.'));
  for(const [name,cost] of resources){const b=button(name+' · '+cost,()=>{if(picked.has(name))picked.delete(name);else picked.add(name);render();});buttons.set(name,b);panel.append(b);}
  render();save=()=>submit([...picked]);
 }
 if(step==='plan')panel.append(element('small','Una combinación coherente suele activar conocimientos, permitir aplicar y cerrar con retroalimentación.'));
 panel.append(status,ui.button({label:'Guardar y continuar',action:save},'mobile-primary'),button('Volver',back));
}
