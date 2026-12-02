import {portrait} from './art.ts';
import {button,el,group} from './components.ts';
import type {Recommendation} from './service.ts';

type Fact=string|number|string[]|null;
type Usage={tokens:number|null;latencyMs:number};
export type NovaTurn=Usage&{session:string;field?:string;question?:string;officialAnswer?:Fact;done?:boolean;memory:{facts:Record<string,Fact>;skipped:string[];remaining:string[]}};
export type NovaAnalysis=Usage&{recommendations:Recommendation[];careerCount:number;profile:Record<string,Fact>};
export type NovaProgress={turn?:NovaTurn;usage:Usage[];history?:{question:string;answer:string}[];analysis?:NovaAnalysis};
async function call<T>(token:string,body:object,signal:AbortSignal,onText?:(text:string)=>void):Promise<T>{
 const response=await fetch('/api/nova',{method:'POST',headers:{'Content-Type':'application/json',Accept:onText?'text/event-stream':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal}).catch(error=>{
  if(signal.aborted)throw error;
  throw Error('El navegador no pudo comunicarse con el servidor de NextYou.');
 });
 if(response.ok&&response.body&&response.headers.get('Content-Type')?.includes('text/event-stream')){
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending='',question='';
  try{
   while(true){
    const {value,done}=await reader.read();
    if(done)throw Error('La transmisión de Nova quedó incompleta.');
    pending+=value;
    if(pending.length>24000)throw Error('La respuesta de Nova superó el límite.');
    const lines=pending.split('\n');
    pending=lines.pop()??'';
    for(const line of lines){
     if(!line.startsWith('data: '))continue;
     const frame=JSON.parse(line.slice(6));
     if(typeof frame.text==='string'){question+=frame.text;onText?.(question);}
     if(frame.metadata&&typeof frame.metadata.session==='string'&&question)return {...frame.metadata,question} as T;
    }
   }
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 }
 if(!response.headers.get('Content-Type')?.includes('application/json')){
  throw Error('Esta página no sirve /api/nova. Abre NextYou desde Vite (npm.cmd run dev o npm.cmd run preview) o desde un entorno que incluya la función de Nova.');
 }
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result||typeof result.latencyMs!=='number')throw Error(result?.error??'El servidor de Nova devolvió una respuesta inválida (HTTP '+response.status+').');
 return result as T;
}
const display=(value:Fact)=>Array.isArray(value)?value.join(', '):value===null?'Sin datos':String(value);
export function novaAnalysis(analysis:NovaAnalysis){
 const box=el('section','','vq-panel');
 box.append(el('h2','Análisis de Nova'),el('p',analysis.careerCount+' carreras evaluadas · '+Object.keys(analysis.profile).length+' variables consideradas'));
 for(const row of analysis.recommendations){
  const card=el('article');
  card.append(el('h3',row.careerId),el('p',row.reason),el('p','Habilidad para practicar: '+row.develop),
   el('p','Viabilidad económica: '+row.affordability),el('p','Datos del perfil: '+row.evidence?.map(e=>e.label+' — '+display(e.value)).join(' · ')),
   el('p','Evidencia del catálogo: '+row.catalogEvidence?.join(' · ')));
  box.append(card);
 }
 return box;
}
export function mountNova(panel:HTMLElement,profileId:string,progress:NovaProgress,save:()=>void,results:()=>void){
 const section=el('section','','vq-panel next-nova');
 const key=el('input');key.type='password';key.autocomplete='off';key.placeholder='Token autorizado de demostración';key.setAttribute('aria-label','Token autorizado de demostración');
 const status=el('p');status.setAttribute('role','status');
 const dialogue=el('section');dialogue.setAttribute('aria-live','polite');
 const metrics=el('p'),actions=group();
 const history=el('ol','','nova-history');history.setAttribute('aria-label','Historial de conversación');
 const message=el('textarea');message.maxLength=300;message.rows=2;message.setAttribute('aria-label','Respuesta ficticia');
 const label=el('label','Escribe una respuesta del perfil ficticio');label.append(message);
 const actor=el('div','','nova-actor');actor.append(portrait('nova','smile'));
 const controller=new AbortController();
 let busy=false;
 const cleanup=()=>{controller.abort();key.value='';};
 const observer=new MutationObserver(()=>{if(!section.isConnected){observer.disconnect();cleanup();}});
 function recordUsage(data:Usage){
  progress.usage.push({tokens:data.tokens,latencyMs:data.latencyMs});save();
 }
 async function run(action:'turn'|'recommend',answer?:'reveal'|'skip'){
  if(busy)return;
  if(!key.value.trim()){status.textContent='Introduce el token proporcionado por el equipo autorizado.';return;}
  busy=true;status.textContent=action==='turn'?'Nova prepara la siguiente pregunta…':'Nova está comparando las 40 carreras…';render();
  const body={profileId,action,session:progress.turn?.session,answer};
  try{
   if(action==='turn'){
    const prior=progress.turn;
    const live=el('p');dialogue.append(live);
    const response=await call<NovaTurn>(key.value,body,controller.signal,text=>{live.textContent=text;});
    if(prior?.question&&answer)(progress.history??=[]).push({question:prior.question,answer:answer==='skip'?'Respuesta omitida':display(prior.officialAnswer??null)});
    progress.turn=response;message.value='';recordUsage(response);
   }
   else {const response=await call<NovaAnalysis>(key.value,body,controller.signal);progress.analysis=response;recordUsage(response);}
   status.textContent=action==='turn'?'Entrevista guardada.':'Análisis guardado.';
  }catch(error){if(!controller.signal.aborted)status.textContent='Error de conexión con Nova. '+(error instanceof Error?error.message:'Intenta nuevamente.');}
  finally{busy=false;if(!controller.signal.aborted)render();}
 }
 function submitText(){
  if(!progress.turn?.question)return;
  const normalize=(text:string)=>text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const supplied=normalize(message.value);
  if(!supplied){status.textContent='Escribe una respuesta o elige Saltar.';return;}
  if(supplied==='saltar'){void run('turn','skip');return;}
  const official=normalize(display(progress.turn.officialAnswer??null));
  if(supplied!==official){status.textContent='Escribe el dato que muestra la ficha o pulsa Usar dato oficial. El texto libre se valida en este navegador y no se envía.';return;}
  void run('turn','reveal');
 }
 const submit=button('Enviar respuesta',submitText);
 function render(){
  const turn=progress.turn;
  dialogue.replaceChildren(el('h3','Profesor Nova'),el('p',turn?.question??(turn?.done?'Terminamos de revisar los datos del perfil.':'Inicia una entrevista adaptativa con este perfil ficticio.')));
  message.disabled=busy||!turn?.question;submit.disabled=busy||!turn?.question;message.placeholder=turn?.question?'Escribe la respuesta del perfil':'Disponible cuando Nova haga la primera pregunta';
  history.replaceChildren(...(progress.history??[]).map(entry=>{const item=el('li');item.append(el('p','Nova: '+entry.question),el('p','Perfil ficticio: '+entry.answer));return item;}));
  if(turn?.question)dialogue.append(el('p','Respuesta del CSV: '+display(turn.officialAnswer??null)));
  if(turn)dialogue.append(el('p',Object.keys(turn.memory.facts).length+' datos confirmados · '+turn.memory.skipped.length+' omitidos'));
  actions.replaceChildren();
  const add=(label:string,action:()=>void)=>actions.append(button(label,action,'',busy));
  if(turn?.question){add('Usar dato oficial',()=>void run('turn','reveal'));add('Saltar',()=>void run('turn','skip'));}
  else if(!turn)add('Iniciar entrevista adaptativa',()=>void run('turn'));
  add(turn?'Analizar respuestas confirmadas':'Analizar el perfil oficial completo',()=>void run('recommend'));
  if(progress.analysis)add('Ver recomendaciones de Nova',results);
  const measured=progress.usage.filter(row=>row.tokens!==null);
  metrics.textContent=progress.usage.length?measured.reduce((sum,row)=>sum+(row.tokens??0),0)+' tokens medidos · '+progress.usage.reduce((sum,row)=>sum+row.latencyMs,0)+' ms acumulados':'';
 }
 section.append(el('h2','Entrevista de demostración'),el('p','La demo usa exclusivamente las respuestas oficiales de este perfil ficticio.'),key,status,actor,history,dialogue,label,submit,actions,metrics);
 if(progress.analysis)section.append(novaAnalysis(progress.analysis));
 panel.append(section);observer.observe(panel.closest('.vq-root')??document.body,{childList:true,subtree:true});render();
}
