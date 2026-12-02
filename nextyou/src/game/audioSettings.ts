import type { AudioManager } from './audio.ts';

export function audioSettings(audio:AudioManager){
  const panel=document.createElement('div');panel.className='rpg-audio';
  for(const [name,title] of [['master','Volumen general'],['music','Volumen de música'],['effects','Volumen de efectos']] as const){
    const row=document.createElement('label');row.className='rpg-audio-level';
    const text=document.createElement('span');text.textContent=title;
    const input=document.createElement('input');input.type='range';input.setAttribute('aria-label',title);input.min='0';input.max='100';input.value=String(Math.round(audio.getVolume(name)*100));
    input.addEventListener('keydown',event=>{if(event.key.startsWith('Arrow'))event.stopPropagation();});
    const value=document.createElement('output');value.textContent=input.value+' %';
    input.addEventListener('input',()=>{audio.enable();audio.setVolume(name,Number(input.value)/100);value.textContent=input.value+' %';});
    row.append(text,value,input);panel.append(row);
  }
  for(const [kind,title] of [['music','Música'],['effects','Efectos']] as const){
    const button=document.createElement('button');button.type='button';
    const paint=()=>{button.textContent=title+' · '+(audio[kind]?'Sí':'No');button.setAttribute('aria-pressed',String(audio[kind]));};
    paint();
    button.addEventListener('click',()=>{audio.enable();audio.toggle(kind);audio.play('select');paint();});
    panel.append(button);
  }
  return panel;
}
