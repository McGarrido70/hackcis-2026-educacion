import {mountRumbo} from './rumboUi.ts';
import {accessories,bottoms,defaultAppearance,drawAvatar,shoes,styles} from './appearance.ts';
import { titleScreen } from './titleScreen.ts';
import { sceneClock } from './sceneClock.ts';
import { rumboSprite } from './rumboSprite.ts';
import { dialogueDelay, dialogueSpeeds, setDialogueDelay } from '../game/dialogueUi.ts';
import { presentDialogue } from './pregameDialogue.ts';
import type { Track } from '../game/audio.ts';
import { eraseSave, eraseStory, load } from '../game/state.ts';
import { people } from '../game/derecho.ts';
import { artwork, careerEmblem, portrait } from './art.ts';
import { launchMission, missionRegistry } from './bridge.ts';
import { careers, samples } from './catalog.ts';
import { button, cost, duration, el, field, group, money, pair, values, gameAudio } from './components.ts';
import { chapters,chapterLead,questions,profileFrom } from './interview.ts';
import { subjects } from './model.ts';
import type { Career } from './model.ts';
import { blank, eraseAdventure, readAdventure, writeAdventure } from './progress.ts';
import type { Adventure } from './progress.ts';
import { localRecommendations } from './recommend.ts';
import './theme.css';

type View='title'|'avatar'|'intro'|'greeting'|'interview'|'analysis'|'profile'|'recommendations'|'career'|'compare'|'journal'|'catalog'|'settings'|'credits'|'demo'|'erase'|'cover'|'nova'|'nickname';
const analysisLines=['Organizando tus respuestas','Preparando tu perfil','Explorando caminos profesionales','Preparando tus recomendaciones'];
const note='Las pensiones son referenciales. Verifícalas directamente con cada institución.';
const select=(id:string)=>careers.find(c=>c.id===id);
let saved=readAdventure();
let state=saved??blank();
let demo=false;
try{
  const sample=sessionStorage.getItem('vocaquest-demo');
  if(sample){state=JSON.parse(sample);demo=true;}
}catch{/* Session storage unavailable. */}
const musicByView:Partial<Record<View,Track>>={title:'nextyouTitle',avatar:'avatar',intro:'world',greeting:'interview',interview:'interview',analysis:'analysis',profile:'results',recommendations:'results',career:'results',compare:'results',catalog:'results'};
let view:View='title', careerId='', detailReturn:View='catalog';
let token=0, editing=false, query='';
let revealInterviewIndex=-1;
let disposeScene:(()=>void)|undefined;
let savedOk=true;
const existing=document.querySelector<HTMLElement>('#frame')!;
existing.hidden=true;
const root=el('div','','vq-root');
document.body.append(root);
document.title='NextYou · Desbloquea tu próxima versión.';

function save(){
  if(demo){try{sessionStorage.setItem('vocaquest-demo',JSON.stringify(state));}catch{/* Demo can run in memory. */}}
  else {savedOk=writeAdventure(state);if(savedOk)saved=state;}
}
function go(next:View,focus=true){
  if(next!=='interview')revealInterviewIndex=-1;
  if(view!==next||next==='title'){const track=musicByView[next]??(view==='title'?'silence':undefined);if(track)gameAudio.track=track;if(next==='recommendations'&&view!=='compare'&&view!=='career')gameAudio.play('unlock');}
  view=next;
  root.dataset.view=next;
  render(focus);
}
function phase(next:Adventure['phase']){
  state.phase=next;save();go(next);
}
function newAdventure(){
  if(saved&&!window.confirm('¿Quieres reemplazar tu perfil de orientación? Las historias guardadas se conservan.'))return;
  state=blank();pendingCareer=undefined;editing=false;demo=false;
  try{sessionStorage.removeItem('vocaquest-demo');}catch{/* Optional session save. */}
  go('nickname');
}
function leaveDemo(){
  demo=false;state=saved??blank();editing=false;
  try{sessionStorage.removeItem('vocaquest-demo');}catch{/* Optional session save. */}
  go('title');
}
function section(title:string,kicker?:string){
  const content=el('main','','vq-page vq-enter');
  if(kicker)content.append(el('p',kicker,'vq-kicker'));
  content.append(el('h1',title));
  root.append(content);
  return content;
}
function top(){
  const header=el('header','','vq-header');
  const brand=button('NextYou',()=>go('title'),'vq-brand');
  const badge=el('span','N','vq-mark');badge.setAttribute('aria-hidden','true');brand.prepend(badge);
  header.append(brand);
  if(view!=='title')header.append(group(button('Inicio',()=>go(state.recommendations.length?'recommendations':'title'),'quiet'),button('Mi análisis',()=>go('profile'),'quiet'),button('Ajustes',()=>go('settings'),'quiet'),button('Profesiones',()=>go('catalog'),'quiet'),button('Diario',()=>go('journal'),'quiet')));
  root.append(header);
  if(!savedOk)root.append(el('p','No se pudo guardar en este navegador.','vq-demo'));
  if(demo)root.append(group(el('p','Modo demostración · Datos ficticios','vq-demo'),button('Salir de la demo',leaveDemo,'quiet')));
}
function title(){
  const screen=titleScreen({
    start:newAdventure,resume:saved||demo?()=>go(state.phase):undefined,
    summary:saved||demo?[state.draft.alias,state.journal.explored.length+' profesiones exploradas'].filter(Boolean).join(' · '):undefined,
    explore:()=>go('catalog'),settings:()=>go('settings'),credits:()=>go('credits'),demo:()=>go('demo')
  });
  root.append(screen.main);disposeScene=screen.dispose;
}
let pendingCareer:string|undefined,pendingOriginal=false,changingAppearance=false;
function avatar(){
  const page=section('Crea tu personaje');
  const grid=el('div','','vq-avatars');
  for(const [id,label] of [['leo','Chico'],['iris','Chica']] as const){
    const choice=button(label,()=>{state.draft.avatar=id;state.appearance=defaultAppearance(id);go('avatar',false);},'vq-avatar');
    choice.prepend(portrait(id));choice.setAttribute('aria-pressed',String(state.draft.avatar===id));grid.append(choice);
  }
  const hasAppearance=!!state.appearance;
  const config=state.appearance??=defaultAppearance(state.draft.avatar);
  const canvas=el('canvas','','next-avatar');canvas.width=48;canvas.height=60;canvas.setAttribute('aria-label','Vista previa del personaje');
  const fittingRoom=el('div','','next-fitting-room');fittingRoom.append(canvas);
  const context=canvas.getContext('2d');
  let back=false,walking=false,previewTime=0;
  const paint=(time=previewTime)=>{
    previewTime=time;
    if(!context)return;
    const step=walking?[0,2,0,-2][Math.floor(time/140)%4]:0;
    context.clearRect(0,0,48,60);
    drawAvatar((x,y,w,h,color)=>{context.fillStyle=color;context.fillRect(x+24,y+52,w,h);},config,back,step);
  };
  const turn=button('Ver espalda',()=>{
    back=!back;turn.textContent=back?'Ver frente':'Ver espalda';turn.setAttribute('aria-pressed',String(back));paint();
  });
  turn.setAttribute('aria-pressed','false');
  const walk=button('Probar caminata',()=>{
    walking=!walking;walk.textContent=walking?'Detener caminata':'Probar caminata';walk.setAttribute('aria-pressed',String(walking));paint();
  });
  walk.setAttribute('aria-pressed','false');
  fittingRoom.append(group(turn,walk));
  const form=el('div','','vq-panel next-editor');
  for(const [key,label,items] of [['cut','Peinado',['Corto','Largo','Recogido']],['style','Prenda',styles],['lower','Prenda inferior',bottoms],['foot','Calzado',shoes],['accessory','Accesorio',accessories]] as const){
    const wrap=el('label',label),select=el('select');
    items.forEach((item,i)=>select.add(new Option(item,String(i))));select.value=String(config[key]);select.addEventListener('change',()=>{config[key]=Number(select.value);paint();});wrap.append(select);form.append(wrap);
  }
  for(const [key,label] of [['hair','Cabello'],['skin','Piel'],['top','Prenda'],['bottom','Pantalón o falda'],['shoe','Calzado'],['accent','Accesorios']] as const){
    const labelEl=el('label',label),input=el('input');input.type='color';input.value=config[key];input.addEventListener('input',()=>{config[key]=input.value;paint();});labelEl.append(input);form.append(labelEl);
  }
  const alias=field('¿Cómo quieres que te llamemos?',state.draft.alias,value=>{state.draft.alias=value;},'text',18);
  const confirm=()=>{
    state.draft.alias=state.draft.alias.trim()||(state.draft.avatar==='iris'?'Chica':'Chico');
    if(pendingCareer){const id=pendingCareer;pendingCareer=undefined;launch(id,pendingOriginal,true);return;}
    if(changingAppearance){changingAppearance=false;save();go('settings');return;}
    phase('nickname');
  };
  paint();
  if(pendingCareer&&hasAppearance)page.append(button('Usar este personaje',confirm,'primary'));
  page.append(grid,fittingRoom,form,group(button('Aspecto al azar',()=>{config.style=Math.floor(Math.random()*styles.length);config.accessory=Math.floor(Math.random()*accessories.length);config.top=['#2563eb','#8b5cf6','#22c55e','#fb923c'][Math.floor(Math.random()*4)];go('avatar',false);}),
    button('Restablecer aspecto',()=>{state.appearance=defaultAppearance(state.draft.avatar);go('avatar',false);})),alias,
    group(button('Volver',()=>{const from=pendingCareer?'catalog':changingAppearance?'settings':'title';pendingCareer=undefined;changingAppearance=false;go(from);}),button(pendingCareer?'Entrar a la simulación':'Guardar personaje',confirm,'primary')));
  disposeScene=sceneClock(canvas,time=>{if(walking)paint(time);},65);
}
function nickname(){
  const page=section('¿Cómo quieres que te llamemos?');
  const name=field('Apodo',state.draft.alias,value=>{state.draft.alias=value;},'text',18);
  const confirm=()=>{
    state.draft.alias=state.draft.alias.trim();
    if(!state.draft.alias){name.querySelector('input')?.focus();return;}
    if(pendingCareer){phase('avatar');return;}
    phase('interview');
  };
  name.querySelector('input')?.addEventListener('keydown',event=>{if(event.key==='Enter')confirm();});
  const stage=el('div','','nova-intro-stage');
  stage.append(portrait('nova','smile'));
  const dialog=el('div','','vq-dialog next-registration-dialog');
  const line=el('p');
  const skip=button('Mostrar texto',()=>{},'quiet');
  dialog.append(el('strong','Profesor Nova','next-nameplate'),line,skip,name);
  page.append(stage,dialog,group(button('Continuar',confirm,'primary'),button('Volver',()=>go('title'))));
  disposeScene=presentDialogue(dialog,line,'¡Bienvenido a Ciudad Horizonte! Aquí podrás explorar distintas profesiones. ¿Qué apodo usarás en tu aventura?',skip,confirm);
}
function answer(key:string,value:string|string[]|undefined){
  if(value===undefined)delete state.draft.answers[key];
  else state.draft.answers[key]=value;
  save();
}
function nextQuestion(delta:number){
  gameAudio.play('confirm');
  const step=state.draft.step+delta;
  if(step<0){go('nickname');return;}
  if(step>=questions.length){state.profile=profileFrom(state.draft);editing=false;startAnalysis();return;}
  state.draft.step=step;save();go('interview');
}
function interview(){
  if(demo){phase('nova');return;}
  if(!state.draft.alias){phase('nickname');return;}
  const index=Math.min(questions.length-1,Math.max(0,state.draft.step||0));
  const q=questions[index];
  const a=state.draft.answers;
  const page=section(chapters[q.chapter],'Capítulo '+(q.chapter+1)+' de '+chapters.length);
  const meter=el('progress','','next-question-meter');meter.max=questions.length;meter.value=index+1;
  meter.setAttribute('aria-label','Avance de la entrevista');
  page.append(meter,el('p','Pregunta '+(index+1)+' de '+questions.length,'muted'));
  const segue=index===0||questions[index-1].chapter!==q.chapter?chapterLead[q.chapter]+' ':'';
  const dialog=el('div','','vq-dialog interview-dialog');
  const guide=rumboSprite();guide.dataset.expression='greeting';
  const prompt=el('h2');
  const skip=button('Mostrar pregunta',()=>{},'quiet');
  dialog.append(group(guide,el('strong','Rumbo','next-nameplate')),prompt,skip);
  if(segue)dialog.append(el('p',segue));
  page.append(dialog);
  disposeScene=presentDialogue(dialog,prompt,q.text,skip,()=>nextQuestion(1),revealInterviewIndex===index);
  revealInterviewIndex=index;
  const current=a[q.key];
  const val=(key:string)=>typeof a[key]==='string'?a[key] as string:'';
  const altKey=q.key+'-extra';
  const next=button(index===questions.length-1?'Preparar perfil':'Siguiente',()=>nextQuestion(1),'primary');
  if(q.kind==='grades'){
    dialog.append(el('p','Estas calificaciones son datos de tu perfil. Puedes explorar cualquier profesión con cualquier nota.','muted'));
    const grid=el('div','','vq-skills');
    for(const subject of subjects){
      const name='grades-'+subject;
      const l=el('label','','vq-field');l.append(el('span',subject));
      const sel=el('select');
      for(const [value,text] of [['','No lo sé'],['AD','AD · Logro destacado'],['A','A · Logro esperado'],['B','B · En proceso'],['C','C · En inicio']]){
        const opt=el('option',text);opt.value=value;sel.append(opt);
      }
      sel.value=val(name);sel.addEventListener('change',()=>answer(name,sel.value||undefined));
      l.append(sel);grid.append(l);
    }
    dialog.append(grid);
  }
  if(q.kind==='text')dialog.append(field('Tu respuesta',val(q.key),v=>answer(q.key,v),'area'));
  if(q.options){
    const options=el('div','','vq-options');
    for(const [optionIndex,option] of q.options.entries()){
      const b=button(option,()=>{
        if(q.kind==='multi'){
          const set=new Set(Array.isArray(a[q.key])?a[q.key]:[]);
          if(set.has(option))set.delete(option);else set.add(option);
          answer(q.key,[...set]);b.setAttribute('aria-pressed',String(set.has(option)));
        }else{
          answer(q.key,option);
          if(q.extra==='age'&&option!=='Otra edad'||q.extra==='budget'||q.key==='city'&&option!=='Otra ciudad')answer(altKey,undefined);
          if(q.extra)go('interview',false);
          else for(const child of options.querySelectorAll('button'))child.setAttribute('aria-pressed',String(child===b));
        }
      });
      b.setAttribute('aria-pressed',String(Array.isArray(current)?current.includes(option):current===option));
      const glyph=el('span','','vq-answer-glyph');glyph.dataset.shape=String(optionIndex%4);glyph.setAttribute('aria-hidden','true');b.prepend(glyph);
      options.append(b);
    }
    dialog.append(options);
  }
  if(q.extra&&(q.extra!=='age'||current==='Otra edad')){
    const label=q.extra==='budget'?'O escribe una cantidad en soles':q.extra==='age'?'Escribe tu edad':q.key==='city'?'O escribe solo el nombre de tu ciudad':'Otro tema';
    const input=field(label,val(altKey),v=>{
      const value=q.extra==='age'||q.extra==='budget'?(/^\d{1,7}$/.test(v)?v:''):v;
      answer(altKey,value||undefined);
      if(v.trim()&&(q.key==='city'||q.key==='budget')){
        delete a[q.key];save();
        for(const option of dialog.querySelectorAll('.vq-options button'))option.setAttribute('aria-pressed','false');
      }
    },q.extra==='budget'||q.extra==='age'?'number':'text',80);
    dialog.append(input);
  }
  const actions=group(button('Anterior',()=>nextQuestion(-1)));
  actions.append(button('Omitir',()=>{
    delete a[q.key];delete a[altKey];
    if(q.kind==='grades')for(const subject of subjects)delete a['grades-'+subject];
    save();nextQuestion(1);
  },'quiet'));
  if(editing)actions.append(button('Guardar y volver a la ficha',()=>{
    state.profile=profileFrom(state.draft);editing=false;startAnalysis();
  }));
  actions.append(next);dialog.append(actions);
}
function startAnalysis(){
  if(!state.profile)return;
  const run=++token, previous=state;
  state.phase='profile';state.recommendations=[];save();go('analysis');
  void (async()=>{
    const result=await localRecommendations.recommend(previous.profile!,careers);
    for(let i=0;i<analysisLines.length;i++){
      if(run!==token||view!=='analysis'||state!==previous)return;
      root.querySelector('.vq-status')!.textContent=analysisLines[i];
      await new Promise(resolve=>window.setTimeout(resolve,330));
    }
    if(run!==token||view!=='analysis'||state!==previous)return;
    state.recommendations=result.length===3?result:[];state.rumbo={messages:[]};phase('recommendations');
  })();
}
function renderAnalysis(){
  const page=section('Descubriendo tus próximos caminos');
  const box=el('div','','vq-panel vq-analysis');
  const status=el('p',analysisLines[0],'vq-status');status.setAttribute('role','status');
  box.append(portrait('nova'),status,el('p','Orientación local con reglas del catálogo.','muted'));page.append(box);
}
const profile=()=>state.profile??profileFrom(state.draft);
function renderProfile(){
  const p=profile(),page=section('Mi análisis');
  const hero=el('div','','vq-panel vq-profile-hero');hero.append(portrait(p.avatar),el('h2',p.apodo),
    el('p',[p.edad===null?null:p.edad+' años',p.grado,p.ciudad].filter(Boolean).join(' · '),'muted'));
  const info=el('dl','','vq-panel vq-details');
  info.append(pair('Intereses',values(p.intereses)),pair('Fortalezas',values(p.fortalezas)),pair('Materias favoritas',values(p.materiasFavoritas)),
    pair('Tipo de estudios',p.preferencia??'Sin datos'),pair('Presupuesto mensual',p.presupuesto_mensual_soles===null?p.presupuestoReferencial??'Sin datos':money.format(p.presupuesto_mensual_soles)),
    pair('Preocupaciones',p.preocupacion??'Sin datos'),pair('Lo más importante para ti',p.expectativas??'Sin datos'),pair('Actividades preferidas',p.actividadesPreferidas??'Sin datos'));
  const grades=el('dl','','vq-panel vq-details');grades.append(el('h2','Materias escolares'));
  subjects.forEach(s=>grades.append(pair(s,p[('nota_'+s) as keyof typeof p] as string??'Sin datos')));
  const grid=el('div','','vq-profile');grid.append(hero,info,grades);
  const actions=group();
  if(!demo)actions.append(button('Editar respuestas',()=>{editing=true;state.draft.step=0;for(const key of Object.keys(state.draft.answers))if(key.startsWith('chat-'))delete state.draft.answers[key];state.localChat=[];phase('interview');}));
  if(demo)actions.append(button('Explorar recomendaciones',()=>phase('recommendations'),'primary'));
  else actions.append(button('Ver recomendaciones',()=>state.recommendations.length?phase('recommendations'):startAndOpen(),'primary'));
  page.append(grid,actions);
}
async function startAndOpen(){
  const current=state;
  const result=await localRecommendations.recommend(profile(),careers);
  if(state!==current)return;
  if(result.length===3){state.recommendations=result;phase('recommendations');}
  else{const status=el('p','Comparte más intereses o fortalezas para obtener tres sugerencias. Puedes explorar el catálogo mientras tanto.');status.setAttribute('role','status');root.querySelector('main')?.append(status);}
}
function see(c:Career,from:View){
  careerId=c.id;detailReturn=from;
  state.journal.explored=[...new Set([...state.journal.explored,c.id])];save();go('career');
}
function launch(id:string,original=false,ready=false){
  if(!ready){pendingCareer=id;pendingOriginal=original;go(state.draft.alias.trim()?'avatar':'nickname');return;}
  state.journal.selected=id;state.journal.explored=[...new Set([...state.journal.explored,id])];save();
  const player=profile();
  launchMission(id,{...player,apodo:player.apodo||people[player.avatar].name},state.recommendations.map(r=>r.careerId),demo,original,state.appearance,detailReturn==='recommendations'?'caminos':detailReturn==='journal'?'diario':'carreras');
}
function missionButton(c:Career,label:string){return button(missionRegistry[c.id]?label:label==='Experimentar profesión'?'Experimentar profesión · Próximamente':'Próximamente',()=>cover(c,view==='recommendations'?'recommendations':'career'),'primary',!missionRegistry[c.id]);}
function gameStatus(c:Career){
  const game=load(demo,missionRegistry[c.id].story);
  return game?.ending?'Completada':game?'En progreso':'Sin iniciar';
}
function careerCard(c:Career,from:View,reason?:string){
  const card=el('article','','vq-card');
  if(reason)card.classList.add('vq-unlocked');
  card.append(artwork('career',Number(c.id.slice(1))||0),group(careerEmblem(c.area),el('p',c.area,'vq-kicker')),el('h2',c.nombre),
    el('p',c.tipo+' · '+duration(c),'muted'));
  card.append(el('p',missionRegistry[c.id].chapter+' · '+gameStatus(c)+(reason?' · Recomendada':'')));
  if(reason)card.append(el('p',reason));
  const detail=state.recommendations.find(row=>row.careerId===c.id);
  if(detail?.develop)card.append(el('p','Para practicar: '+detail.develop),el('p',detail.affordability??''));
  if(reason){
    const details=el('dl','','vq-result-details');
    details.append(pair('Fortalezas relacionadas',values(detail?.matchedStrengths??[])),pair('Intereses afines',values(c.intereses_afines)),pair('Materias relacionadas',values(c.cursos_relacionados)),pair('Costos referenciales',cost(c)),pair('Requisitos',values(c.requisitos)),pair('Salidas laborales',values(c.salidas_laborales)));
    card.append(details);
  }
  card.append(group(button('Ver detalles',()=>see(c,from)),button(reason?'Experimentar profesión':'Ver historia',()=>cover(c,from),'primary')));
  return card;
}
function recommendations(){
  const page=section('Tres caminos por explorar');
  page.append(el('p','Hola, '+profile().apodo+'. Explora tus recomendaciones o compara cualquier otra profesión.'));
  if(!demo)page.append(el('p','Sugerencias calculadas en este dispositivo a partir de tus respuestas y el catálogo.'));
  page.append(el('p','La afinidad y la pensión referencial se revisan por separado.','muted'));
  const grid=el('div','','vq-cards');
  for(const r of state.recommendations){const c=select(r.careerId);if(c)grid.append(careerCard(c,'recommendations',r.reason));}
  const available=state.recommendations.find(r=>missionRegistry[r.careerId])?.careerId??Object.keys(missionRegistry)[0];
  page.append(grid,el('p','Misión disponible: '+(select(available)?.nombre??'Derecho'),'muted'),group(button('Ver ficha vocacional',()=>go('profile')),button('Comparar profesiones',()=>go('compare')),
    button('Explorar todas',()=>go('catalog')),button('Comenzar mi aventura profesional',()=>launch(available),'primary')));
}
const careerRows=(c:Career)=>[
  ['Duración',duration(c)],['Tipo de estudios',c.tipo],['Pensión mensual referencial',cost(c)],['Requisitos',values(c.requisitos)],
  ['Materias relacionadas',values(c.cursos_relacionados)],['Intereses afines',values(c.intereses_afines)],['Salidas laborales',values(c.salidas_laborales)]
];
function cover(c:Career,from:View){
  careerId=c.id;detailReturn=from;go('cover');
}
function simulationCover(){
  const c=select(careerId)!;
  const page=section(missionRegistry[c.id].chapter,c.nombre);
  page.append(artwork('career',Number(c.id.slice(1))),el('p','Experiencia RPG de '+c.nombre+'. Explora el escenario, toma decisiones y descubre sus consecuencias.'),el('p',gameStatus(c)));
  const launchButton=button(gameStatus(c)==='Sin iniciar'?'Iniciar simulación':'Continuar partida',()=>launch(c.id),'primary');
  const actions=group(launchButton,button('Volver',()=>go(detailReturn)));
  if(gameStatus(c)!=='Sin iniciar')actions.append(button('Reiniciar historia',()=>{
    if(!window.confirm('¿Reiniciar esta historia y borrar su progreso actual?'))return;
    if(eraseStory(missionRegistry[c.id].story,demo))launch(c.id);
    else page.append(el('p','No se pudo reiniciar la partida en este navegador.'));
  },'danger'));
  page.append(actions);
}
function career(){
  const c=select(careerId)!;const page=section(c.nombre,c.area);
  const panel=el('div','','vq-panel');const dl=el('dl','','vq-details');
  careerRows(c).forEach(([key,value])=>dl.append(pair(key,value)));
  panel.append(dl,el('p',note,'muted'));
  const reason=state.recommendations.find(r=>r.careerId===c.id);
  if(reason)panel.append(el('p','Explicación de demostración: '+reason.reason));
  const favorite=state.journal.favorite.includes(c.id);
  page.append(panel,group(button('Regresar',()=>go(detailReturn)),button(favorite?'Quitar de favoritos':'Añadir a favoritos',()=>{
    state.journal.favorite=favorite?state.journal.favorite.filter(id=>id!==c.id):[...state.journal.favorite,c.id];save();go('career');
  }),missionButton(c,'Iniciar simulación')));
  if(c.id==='C21')page.append(button('Abrir caso original: El contrato del influencer',()=>launch(c.id,true),'quiet'));
}
function compare(){
  const page=section('Comparador profesional');
  const table=el('table','','vq-compare');
  const header=el('tr');header.append(el('th','Característica'));
  const rows=state.recommendations.map(r=>select(r.careerId)).filter((c):c is Career=>!!c);
  for(const c of rows)header.append(el('th',c.nombre));
  const thead=el('thead');thead.append(header);table.append(thead);
  const body=el('tbody');
  rows[0]&&careerRows(rows[0]).forEach(([label],i)=>{
    const tr=el('tr');tr.append(el('th',label));
    for(const c of rows){const td=el('td');td.append(el('strong',c.nombre,'vq-mobile-name'),el('span',careerRows(c)[i][1]));tr.append(td);}
    body.append(tr);
  });
  table.append(body);
  page.append(table,el('p',note,'muted'),button('Volver a recomendaciones',()=>go('recommendations')));
}
function catalog(){
  const page=section('Mapa de profesiones');
  const consolePanel=el('section','','vq-panel next-catalog-controls');
  const filters=el('div','','vq-actions');
  const filter=(label:string,values:string[])=>{
    const control=el('select');control.setAttribute('aria-label',label);
    [label,...values].forEach((text,i)=>control.add(new Option(text,i?text:'')));filters.append(control);return control;
  };
  const area=filter('Todas las áreas',[...new Set(careers.map(c=>c.area))]),type=filter('Todos los tipos',[...new Set(careers.map(c=>c.tipo))]),progress=filter('Todo el progreso',['Sin iniciar','En progreso','Completada']);
  const grid=el('div','','vq-cards');
  const result=el('p','','muted');result.setAttribute('aria-live','polite');
  const paint=()=>{
    const needle=query.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const visible=careers.filter(c=>(!area.value||c.area===area.value)&&(!type.value||c.tipo===type.value)&&(!progress.value||progress.value===gameStatus(c))&&[c.nombre,c.area,c.tipo].join(' ').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(needle));
    result.textContent=visible.length+' profesiones';
    grid.replaceChildren(...visible.map(c=>careerCard(c,'catalog')));
  };
  [area,type,progress].forEach(select=>select.addEventListener('change',paint));
  consolePanel.append(field('Buscar por nombre, área o tipo',query,value=>{query=value;paint();},'search'),filters,result);
  page.append(consolePanel,grid);
  paint();
}
function journal(){
  const page=section('Mi diario de aventuras');
  const j=state.journal;
  const panel=el('section','','vq-panel');
  const dl=el('dl','','vq-details');const names=(ids:string[])=>values(ids.flatMap(id=>select(id)?.nombre??[]));
  dl.append(pair('Profesiones exploradas',names(j.explored)),pair('Profesiones favoritas',names(j.favorite)));
  for(const [id,mission] of Object.entries(missionRegistry)){
    const game=load(demo,mission.story);
    if(game){const c=select(id)!;dl.append(pair(c.nombre,game.ending?'Completada · '+mission.chapter:'En curso · Objetivo '+(game.mission+1)),button('Abrir '+c.nombre,()=>cover(c,'journal')));}
  }
  panel.append(dl,field('Actividades que disfruté',j.likes,value=>{j.likes=value;save();},'area',800),
    field('Reflexiones personales',j.reflection,value=>{j.reflection=value;save();},'area',1200));
  page.append(panel,button('Volver al menú',()=>go('title')));
}
function settings(){
  const page=section('Configuración');
  const panel=el('section','','vq-panel');
  const speed=el('label','Velocidad del texto','vq-field');
  const selectSpeed=el('select');
  for(const [label,delay] of dialogueSpeeds)selectSpeed.add(new Option(label,String(delay)));
  selectSpeed.value=String(dialogueDelay());
  const status=el('p');status.setAttribute('role','status');
  selectSpeed.addEventListener('change',()=>{
    try{setDialogueDelay(selectSpeed.value);status.textContent='Velocidad guardada.';}
    catch{status.textContent='El navegador no pudo guardar esta preferencia.';}
  });
  speed.append(selectSpeed);panel.append(speed,status);
  panel.append(el('p','El progreso se guarda en este navegador.'),button('Editar apariencia y apodo',()=>{changingAppearance=true;go('avatar');}));
  page.append(panel);
  page.append(group(button('Borrar datos de la partida',()=>go('erase')),button('Volver',()=>go('title'))));
}
function erase(){
  const page=section('Borrar datos de la partida');
  page.append(el('p','Se borrarán las respuestas, las reflexiones y el progreso del videojuego en este navegador.'),
    group(button('Cancelar',()=>go('settings')),button('Borrar partida',()=>{
      eraseAdventure();eraseSave();saved=null;leaveDemo();
    },'danger')));
}
function credits(){
  const page=section('Créditos');
  page.append(el('p','NextYou · Orientador vocacional RPG V0.1'),el('p','Ilustración pixel art original. Catálogo y perfiles ficticios de los CSV de Manantial. Simulación de Derecho: Mi primer día.'),
    button('Volver',()=>go('title')));
}
function novaConversation(){if(!demo||!state.profile){go('demo');return;}startAnalysis();}
function demoMenu(){
  const page=section('Modo demostración');
  page.append(el('p','Elige un perfil ficticio oficial para probar las recomendaciones y conversar con Rumbo.'));
  const grid=el('div','','vq-options');
  for(const p of samples)grid.append(button(p.id+' · '+(p.ciudad??'Sin ciudad'),()=>{
    state=blank();demo=true;state.profile=p;state.draft.avatar=p.avatar;state.draft.alias=p.apodo;startAnalysis();
  }));
  page.append(grid,button('Volver',()=>go('title')));
}
const routes:Record<View,()=>void>={title,avatar,intro:interview,greeting:interview,nickname,nova:novaConversation,interview,analysis:renderAnalysis,profile:renderProfile,
  recommendations,career,cover:simulationCover,compare,journal,catalog,settings,credits,demo:demoMenu,erase};
function render(focus=true){
  disposeScene?.();disposeScene=undefined;
  root.replaceChildren();if(view!=='title')top();routes[view]();
  const main=root.querySelector('main');
  if(main&&['recommendations','compare','catalog','career','cover'].includes(view)){
    mountRumbo(main,profile(),state.recommendations,careers,state.rumbo??={messages:[]},demo,save);
  }
  if(focus){
    window.scrollTo(0,0);
    const heading=root.querySelector('h1');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
}
const returned=new URLSearchParams(location.search).get('regreso');
if(returned){
  const url=new URL(location.href);url.searchParams.delete('regreso');history.replaceState(null,'',url);
}
go(returned==='diario'?'journal':returned==='inicio'?'title':returned==='caminos'?'recommendations':returned==='carreras'?'catalog':demo?state.phase:returned?'journal':'title');
