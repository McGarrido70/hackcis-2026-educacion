import {dialogueDelay} from '../game/dialogueUi.ts';

export function presentDialogue(panel:HTMLElement,line:HTMLElement,text:string,skip:HTMLButtonElement,advance:()=>void,instant=false){
  const delay=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:dialogueDelay();
  const letters=Array.from(text,character=>{
    const span=document.createElement('span');
    span.textContent=character;
    span.setAttribute('aria-hidden','true');
    return span;
  });
  line.classList.add('next-dialogue-text');
  line.setAttribute('aria-label',text);
  line.replaceChildren(...letters);
  let timer=0,index=0;
  const reveal=()=>{
    clearInterval(timer);
    index=letters.length;
    for(const letter of letters)letter.style.visibility='';
    if(document.activeElement===skip)line.focus({preventScroll:true});
    skip.hidden=true;
    delete panel.dataset.revealing;
  };
  line.tabIndex=-1;
  if(delay){
    for(const letter of letters)letter.style.visibility='hidden';
    panel.dataset.revealing='true';
    timer=window.setInterval(()=>{
      for(let i=0;i<2&&index<letters.length;i++,index++)letters[index].style.visibility='';
      if(index===letters.length)reveal();
    },delay);
  }else reveal();
  const keys=new AbortController();
  skip.addEventListener('click',reveal,{signal:keys.signal});
  panel.closest('main')?.addEventListener('keydown',event=>{
    if(event.code!=='Space'||event.defaultPrevented||event.target instanceof Element&&
      event.target.closest('input,textarea,select,button,a,[contenteditable]'))return;
    event.preventDefault();
    if(event.repeat)return;
    if(index<letters.length)reveal();
    else advance();
  },{signal:keys.signal});
  return ()=>{clearInterval(timer);keys.abort();};
}
