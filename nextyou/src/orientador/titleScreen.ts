import { button,el,gameAudio } from './components.ts';
import markUrl from './images/waterfront-mark.svg';
import iconsUrl from './images/waterfront-icons.svg';
import { titleLettering } from './titleLettering.ts';
import './titleScreen.css';

const symbols={
  play:['0100000','0110000','0111000','0111100','0111000','0110000','0100000'],
  save:['0111110','1101011','1100011','1111111','1100011','1101011','1111111'],
  gear:['0011100','1011101','1110111','1100011','1110111','1011101','0011100'],
  book:['1110111','1010101','1010101','1110111','1010101','1010101','0111110'],
  sound:['0001000','0011010','1111001','1111001','1111001','0011010','0001000'],
  mute:['0001000','0011000','1111010','1111001','1111010','0011000','0001000']
} as const;
type SymbolName=keyof typeof symbols;
function icon(name:SymbolName){
  const canvas=el('canvas','','title-icon');canvas.width=7;canvas.height=7;canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#fff7d6';
  symbols[name].forEach((row,y)=>[...row].forEach((pixel,x)=>{if(pixel==='1')ctx.fillRect(x,y,1,1);}));
  return canvas;
}
type Actions={start:()=>void;resume?:()=>void;summary?:string;settings:()=>void;credits:()=>void;demo:()=>void;explore:()=>void};

function entrance(main:HTMLElement,action:()=>void){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){action();return;}
  if(document.querySelector('.title-wipe'))return;
  main.inert=true;
  gameAudio.play('transition');
  const wipe=el('div','','title-wipe');wipe.setAttribute('aria-hidden','true');
  for(let i=0;i<8;i++)wipe.append(el('span'));
  document.body.append(wipe);
  window.setTimeout(()=>{
    action();
    wipe.classList.add('title-wipe-out');
    window.setTimeout(()=>wipe.remove(),290);
  },290);
}
let rememberedVolume=.75;
export function titleScreen(actions:Actions){
  const main=el('main','','quest-title');
  const scene=el('div','','title-city');scene.setAttribute('aria-hidden','true');
  let disposed=false;
  let disposeScene:(()=>void)|undefined;
  void import('./NextYouTitleScene.ts').then(({mountWaterfront})=>{
    if(!disposed&&scene.isConnected)disposeScene=mountWaterfront(scene);
  }).catch(()=>{if(!disposed)scene.dataset.loadError='true';});
  const quick=el('div','','title-quick');
  const settings=button('',actions.settings);settings.setAttribute('aria-label','Configuración de audio');settings.title='Configuración de audio';
  settings.append(icon('gear'));
  const sound=button('',()=>{
    if(gameAudio.getVolume('master')>0){
      rememberedVolume=gameAudio.getVolume('master');
      try{localStorage.setItem('vq-title-unmute',String(rememberedVolume));}catch{/* Session only. */}
      gameAudio.setVolume('master',0);
    }else{
      let restored=rememberedVolume;
      try{restored=Number(localStorage.getItem('vq-title-unmute'))||rememberedVolume;}catch{/* Session only. */}
      gameAudio.setVolume('master',restored);
    }
    paintSound();
  });
  function paintSound(){
    const muted=gameAudio.getVolume('master')===0;
    const label=muted?'Activar sonido':'Silenciar sonido';
    sound.setAttribute('aria-label',label);sound.title=label;sound.setAttribute('aria-pressed',String(muted));
    sound.replaceChildren(icon(muted?'mute':'sound'));
  }
  paintSound();quick.append(settings,sound);

  const center=el('div','','title-center');
  const brand=el('div','','title-wordmark');
  const heading=el('h1');
  const mark=el('img','','title-mark');mark.src=markUrl;mark.alt='NextYou';mark.width=360;mark.height=132;
  heading.append(mark);
  const slogan=el('p','','title-tagline waterfront-tagline');
  slogan.setAttribute('aria-label','DESBLOQUEA TU PRÓXIMA VERSIÓN');
  slogan.append(titleLettering('DESBLOQUEA TU PRÓXIMA VERSIÓN','#a6f8ff'));
  brand.append(heading,slogan);
  const menu=el('nav','','title-menu');menu.setAttribute('aria-label','Menú principal');
  const entries=[
    {label:'Continuar',symbol:'save',run:actions.resume},
    {label:'Nueva partida',symbol:'play',run:()=>entrance(main,actions.start)},
    {label:'Explorar profesiones',symbol:'book',run:actions.explore},
    {label:'Configuración',symbol:'gear',run:actions.settings},
    {label:'Créditos',symbol:'book',run:actions.credits}
  ] as const;
  let selected=actions.resume?0:1;
  const choices=entries.map((entry,index)=>{
    const b=button(entry.label,entry.run??(()=>{}),'title-option',!entry.run);
    b.firstChild?.remove();
    b.setAttribute('aria-label',entry.symbol==='save'&&actions.summary?entry.label+' · '+actions.summary:entry.label);
    const label=el('span','','title-bitmap-label');
    label.append(titleLettering(entry.label,'#f2fcff'),titleLettering(entry.label,'#18204e'));
    b.append(label);
    b.prepend(icon(entry.symbol));b.append(el('span','','title-cursor'));
    if(entry.symbol==='save'&&actions.summary)b.append(el('small',actions.summary,'title-save-summary'));
    b.addEventListener('pointerenter',()=>select(index));
    b.addEventListener('focus',()=>select(index));
    menu.append(b);return b;
  });
  function select(index:number){
    if(choices[index].disabled||selected===index)return;
    choices[selected].classList.remove('is-selected');selected=index;
    choices[index].classList.add('is-selected');gameAudio.play('select');
  }
  choices[selected].classList.add('is-selected');
  main.addEventListener('keydown',event=>{
    if(main.dataset.stage!=='menu')return;
    if(event.key==='Escape'){event.preventDefault();showSplash();return;}
    if(event.key==='Enter'&&!(event.target instanceof HTMLButtonElement)){event.preventDefault();choices[selected].click();return;}
    const key=event.key.toLowerCase();
    if(!['arrowup','arrowdown','home','end','w','s'].includes(key)||event.target instanceof HTMLElement&&quick.contains(event.target))return;
    event.preventDefault();
    const delta=key==='arrowup'||key==='w'?-1:1;
    const edge=event.key==='Home'?0:event.key==='End'?choices.length-1:null;
    let next=edge??(selected+delta+choices.length)%choices.length;
    while(choices[next].disabled)next=(next+delta+choices.length)%choices.length;
    gameAudio.enable();select(next);choices[next].focus({preventScroll:true});
  });
  const splash=el('div','','title-splash');
  const start=el('button','','title-start');
  start.setAttribute('aria-label','Pulsa Start');
  start.append(titleLettering('Pulsa Start','#f4ffff'));
  start.type='button';
  const icons=el('img','','waterfront-icons');
  icons.src=iconsUrl;icons.alt='';icons.width=152;icons.height=28;
  splash.append(start,icons);
  center.append(brand,splash,menu);
  const footer=el('footer','','title-footer');
  footer.append(el('small','V4.0'),button('Modo demostración',actions.demo,'title-demo quiet'));
  main.append(scene,quick,center,footer);
  const energy=el('div','','title-cinematic-energy');
  energy.setAttribute('aria-hidden','true');
  for(let i=0;i<7;i++)energy.append(el('i'));
  main.append(energy);
  let sequence:Animation[]=[];
  let phaseTimers:number[]=[];
  let logoSoundPlayed=false;
  function stopOpening(){
    sequence.forEach(animation=>animation.cancel());
    phaseTimers.forEach(timer=>clearTimeout(timer));
    sequence=[];phaseTimers=[];
    delete main.dataset.cinematic;
  }
  function playOpening(){
    stopOpening();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    main.dataset.cinematic='BLACK_SCREEN';
    const play=(element:Element,frames:Keyframe[],duration:number,delay:number,easing='ease-out')=>{
      sequence.push(element.animate(frames,{duration,delay,easing,fill:'both'}));
    };
    const phase=(name:string,delay:number)=>phaseTimers.push(window.setTimeout(()=>{
      main.dataset.cinematic=name;
    },delay));
    phase('ENERGY_FORMATION',400);
    phase('LOGO_REVEAL',1400);
    phase('LOGO_HOLD',2400);
    phase('VERTICAL_SCENE_REVEAL',3200);
    phase('TITLE_READY',4700);
    phaseTimers.push(window.setTimeout(stopOpening,5300));
    const rest=brand.getBoundingClientRect();
    const drop=main.clientHeight*.5-(rest.top-main.getBoundingClientRect().top+rest.height*.5);
    play(brand,[{transform:`translateY(${drop}px)`},{transform:'translateY(0)'}],1500,3200,'cubic-bezier(.46,.06,.22,1)');
    play(scene,[{transform:'translateY(100%)'},{transform:'translateY(0)'}],1500,3200,'cubic-bezier(.46,.06,.22,1)');
    play(energy,[{opacity:0},{opacity:1,offset:.17},{opacity:.8,offset:.65},{opacity:0}],3920,400);
    play(heading,[{opacity:0,clipPath:'inset(49% 0)'},{opacity:1,clipPath:'inset(0)'}],1000,1400,'steps(14,end)');
    play(slogan,[{opacity:0},{opacity:1}],500,2400);
    play(splash,[{opacity:0},{opacity:1}],600,4700);
  }
  function showSplash(){
    logoSoundPlayed=false;
    logoSoundPlayed=gameAudio.play('titleReveal');
    main.dataset.stage='start';
    splash.hidden=false;menu.hidden=true;quick.hidden=true;footer.hidden=true;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)main.dataset.cinematic='BLACK_SCREEN';
    requestAnimationFrame(()=>{
      if(!main.isConnected||main.dataset.stage!=='start')return;
      if(main.dataset.cinematic==='BLACK_SCREEN')playOpening();
      start.focus({preventScroll:true});
    });
  }
  showSplash();
  const openMenu=()=>{
    if(main.dataset.stage!=='start')return;
    if(!logoSoundPlayed){
      logoSoundPlayed=true;
      gameAudio.enable('titleReveal');
    }
    if(main.dataset.cinematic&&main.dataset.cinematic!=='TITLE_READY'){stopOpening();return;}
    main.dataset.stage='opening';
    stopOpening();
    gameAudio.enable();
    entrance(main,()=>{
      main.dataset.stage='menu';
      main.inert=false;
      splash.hidden=true;menu.hidden=false;quick.hidden=false;footer.hidden=false;
      choices[selected].focus({preventScroll:true});
    });
  };
  main.addEventListener('click',()=>openMenu());
  main.addEventListener('keydown',event=>{
    if(event.repeat&&['Space','Enter'].includes(event.code)){event.preventDefault();return;}
    if(main.dataset.stage!=='start'||!['Space','Enter'].includes(event.code))return;
    event.preventDefault();openMenu();
  },true);
  return {main,dispose:()=>{disposed=true;stopOpening();disposeScene?.();}};
}
