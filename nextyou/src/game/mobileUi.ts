import { createDialogue } from './dialogueUi.ts';
type Entry={ label:string; action:()=>void; disabled?:boolean };
export type Direction='UP'|'LEFT'|'DOWN'|'RIGHT';

export function element<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className='') {
  const item=document.createElement(tag);
  if(text)item.textContent=text;
  if(className)item.className=className;
  return item;
}

export class MobileUi {
  readonly root=document.querySelector<HTMLElement>('#mobile-ui')!;
  private play:()=>void;
  private available:()=>boolean;
  constructor(play:()=>void,available:()=>boolean){this.play=play;this.available=available;}
  reset(view:string){
    this.root.replaceChildren();
    this.root.dataset.view=view;
  }
  button(entry:Entry,className=''){
    const button=element('button',entry.label,className);
    button.type='button';button.disabled=!!entry.disabled;
    button.addEventListener('click',()=>{
      if(!this.available())return;
      this.play();entry.action();
    });
    return button;
  }
  screen(title:string,variant=''){
    const screen=element('section','','mobile-screen '+variant);
    const panel=element('div','','mobile-panel');
    panel.append(element('h1',title));
    screen.append(panel);this.root.append(screen);
    return panel;
  }
  explore(chapter:string,objective:string,alias:string,inventory:()=>void,interact:()=>void,pause:()=>void,missions:()=>void,
    setDirection:(direction:Direction,id:number,down:boolean)=>void){
    const header=element('div','','mobile-hud');
    const information=element('div','','mobile-objective');
    const area=element('strong'), mission=element('span',objective);
    information.append(element('strong',chapter,'quest-chapter'),area,mission);
    const bag=this.button({label:'Expediente',action:inventory},'mobile-bag');
    bag.append(element('small',alias));
    const shortcuts=element('div','','quest-shortcuts');
    shortcuts.append(bag,this.button({label:'Misiones',action:missions},'mobile-bag'));
    header.append(information,shortcuts);
    const controls=element('div','','mobile-controls');
    const dpad=element('div','','mobile-dpad');
    for(const [direction,glyph,label] of [['UP','↑','Arriba'],['LEFT','←','Izquierda'],['DOWN','↓','Abajo'],['RIGHT','→','Derecha']] as const){
      const button=element('button',glyph,direction.toLowerCase());
      button.type='button';button.setAttribute('aria-label',label);
      button.addEventListener('pointerdown',event=>{
        if(!this.available())return;
        button.setPointerCapture(event.pointerId);
        setDirection(direction,event.pointerId,true);
      });
      for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
        button.addEventListener(event,e=>setDirection(direction,e.pointerId,false));
      dpad.append(button);
    }
    const actions=element('div','','mobile-actions');
    const a=this.button({label:'A',action:interact},'mobile-action-a');
    a.setAttribute('aria-label','A · Interactuar');
    const b=this.button({label:'B',action:pause},'mobile-action-b');
    b.setAttribute('aria-label','B · Pausa');
    actions.append(b,a);
    const hint=element('button','','mobile-interaction');
    hint.type='button';hint.hidden=true;hint.addEventListener('click',()=>a.click());
    controls.append(dpad,hint,actions);
    this.root.append(header,controls);
    return {area,hint};
  }
  dialog(speaker:string){
    const panel=createDialogue(speaker);
    this.root.append(panel.dialog);
    return panel;
  }
}