import {button,cost,duration,el,group} from './components.ts';
import type {Career,StudentProfile} from './model.ts';
import type {Recommendation} from './service.ts';
import {rumboDemoQuestions} from './rumboDemo.ts';
import {rumboSprite} from './rumboSprite.ts';

export type RumboMessage={text:string;source:'local'|'workers-ai'|'student'};
export type RumboMemory={topic?:string;messages:RumboMessage[]};
export function mountRumbo(parent:HTMLElement,profile:StudentProfile,recs:Recommendation[],catalog:Career[],memory:RumboMemory,demo:boolean,save:()=>void){
 const panel=el('details','','vq-panel rumbo-panel');
 const title=el('summary','Rumbo · Orientador vocacional');
 const robot=rumboSprite();title.prepend(robot);
 let expressionTimer=0;
 function expression(value:string,duration=0){
  clearTimeout(expressionTimer);
  robot.dataset.expression=value;
  if(duration)expressionTimer=window.setTimeout(()=>expression('idle'),duration);
 }
 panel.addEventListener('toggle',()=>expression(panel.open?'greeting':'idle',panel.open?800:0));
 panel.append(title);
 const choices=recs.flatMap(r=>catalog.filter(c=>c.id===r.careerId));
 const history=el('ol','','rumbo-history');history.setAttribute('aria-label','Conversación con Rumbo');
 const notice=el('p',demo?'Demo con perfiles ficticios. Los botones consultan a la IA. Las preguntas escritas se responden con el catálogo local.':'Orientación con el catálogo local. Tus respuestas permanecen en este navegador.','muted');
 const status=el('p');status.setAttribute('role','status');
 const question=el('input');question.maxLength=600;question.placeholder='Pregunta sobre tus opciones';question.setAttribute('aria-label','Mensaje para Rumbo');
 const controller=new AbortController();
 let busy=false;
 function paint(){
  history.replaceChildren(...memory.messages.map(({source,text})=>{
   const bubble=el('li','','rumbo-'+source);bubble.append(el('strong',source==='student'?'Tú':source==='workers-ai'?'Rumbo · IA de Cloudflare':'Rumbo · Catálogo local'),el('p',text));return bubble;
  }));
 }
 function add(text:string,source:RumboMessage['source']){
  memory.messages.push({text,source});memory.messages=memory.messages.slice(-16);paint();save();
 }
 if(!memory.messages.length){
  add(choices.length?'¡Hola! Soy Rumbo. Estos son tus tres caminos:\n'+recs.map(r=>catalog.find(c=>c.id===r.careerId)?.nombre+' · '+r.reason).join('\n'):'¡Hola! Soy Rumbo. Puedes preguntar por una de las 40 profesiones.', 'local');
 }
 paint();
 const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function local(text:string){
  const q=normalize(text);
  const selected=catalog.filter(c=>q.includes(normalize(c.nombre))||new RegExp('\\b'+c.id+'\\b','i').test(q));
  const visible=selected.length?selected:choices;
  if(!visible.length)return 'Escribe el nombre de una profesión del catálogo para conocer su duración, costos o salidas.';
  if(/familia|padres/.test(q))return 'Puedes llevar la comparación a casa y explicar qué actividades te interesan. Revisen juntos los costos de referencia y qué preguntas harían a cada institución.';
  if(/publica|gratis/.test(q))return visible.map(c=>c.nombre+': '+cost(c)+(c.pension_mensual_min_soles_ref===0?' · Consulta admisión y condiciones de las opciones sin pensión.':'')).join('\n');
  if(/matematica/.test(q))return 'Una nota es una referencia para saber qué practicar. '+visible.map(c=>c.nombre+': '+(c.cursos_relacionados.includes('Matemática')?'Matemática figura como materia relacionada.':'Consulta su lista de materias.')).join(' ');
  if(/por que|interes|habilidad/.test(q))return visible.map(c=>c.nombre+': '+(recs.find(r=>r.careerId===c.id)?.reason??c.intereses_afines.join(', '))).join('\n');
  return visible.map(c=>c.nombre+': '+(memory.topic==='costos'?cost(c):memory.topic==='salidas'?c.salidas_laborales.join(', '):memory.topic==='requisitos'?c.requisitos.join(', '):memory.topic==='duración'?duration(c):duration(c)+' · '+cost(c)+' · '+c.salidas_laborales.join(', '))).join('\n');
 }
 async function send(text=question.value.trim(),preset=false){
  if(!text||busy)return;
  if(/(?:\b[0-9]{7,}\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:mi dni|mi direcci[oó]n|mi tel[eé]fono|mi colegio)\b)/i.test(text)){status.textContent='Evita compartir datos personales en el chat.';return;}
  const normalized=normalize(text);
  if(/costo|cuesta|precio|pension/.test(normalized))memory.topic='costos';
  else if(/duracion|dura|tiempo|anos/.test(normalized))memory.topic='duración';
  else if(/salidas|laborales|empleo/.test(normalized))memory.topic='salidas';
  else if(/requisitos/.test(normalized))memory.topic='requisitos';
  question.value='';add(text,'student');status.textContent='';
  if(!demo||!preset){add(local(text),'local');expression('speaking',1000);return;}
  busy=true;submit.disabled=true;expression('thinking');status.textContent='Rumbo está escribiendo…';
  try{
   const response=await fetch('/api/rumbo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({profileId:profile.id,question:text}),signal:controller.signal});
   const data=await response.json();
   if(!response.ok||data.source!=='workers-ai')throw Error(data.error??'No se pudo consultar el Worker.');
   add(data.reply,'workers-ai');status.textContent='Respuesta en '+data.latencyMs+' ms.';expression('speaking',1200);
  }catch(error){if(!controller.signal.aborted){status.textContent=error instanceof Error?error.message:'Conexión no disponible.';add(local(text),'local');expression('offline',1800);}}
  finally{busy=false;submit.disabled=false;}
 }
 const submit=button('Enviar',()=>void send(),'primary');
 question.addEventListener('keydown',event=>{if(event.key==='Enter')void send();});
 panel.append(notice,history,group(...rumboDemoQuestions.map(text=>button(text,()=>void send(text,true),'quiet'))));
 panel.append(group(question,submit),status);parent.append(panel);
 const observer=new MutationObserver(()=>{if(!panel.isConnected){observer.disconnect();controller.abort();clearTimeout(expressionTimer);}});
 observer.observe(parent.parentElement??parent,{childList:true,subtree:true});
}

