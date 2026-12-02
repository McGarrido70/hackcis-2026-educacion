import { element } from './mobileUi.ts';

export function notebookArt(page:string,computer=false){
  const canvas=element('canvas','','festival-photo notebook-art'+(computer?' notebook-reveal':''));
  canvas.width=120;canvas.height=72;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const rect=(ink:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=ink;ctx.fillRect(x,y,w,h);};
  rect('#e9d4ad',0,0,120,72);
  rect('#fff1ce',4,3,112,66);
  for(let y=16;y<69;y+=8)rect('#ded4ce',7,y,105,1);
  rect('#d7a1a8',17,4,1,64);
  for(let y=7;y<69;y+=9)rect('#88758b',3,y,7,2);
  const ink='#564769',mint='#7da58e',violet='#9981b4',gold='#d89963';
  if(page==='characters'){
    for(const [x,color] of [[43,mint],[79,violet]] as const){
      rect(ink,x-7,22,18,22);rect(color,x-4,25,12,13);
      rect('#f1c398',x-1,20,9,8);rect(ink,x-3,17,12,6);
      rect(ink,x+5,24,1,2);rect(ink,x-3,45,4,5);rect(ink,x+5,45,4,5);
      rect(gold,x-9,33,6,8);
    }
  }else if(page==='scenery'){
    rect(ink,22,10,88,48);rect('#a5bdd0',24,12,84,44);
    rect('#e2bf79',91,16,9,8);rect(mint,24,44,84,12);
    for(let i=0;i<5;i++){
      const x=29+i*15,y=i%2?28:34;
      rect(i%2?violet:'#6e84a2',x,y,11,19);
      rect(gold,x+2,y+4,3,4);rect('#ecdbad',x+6,y+5,3,3);
    }
    rect('#d4b089',65,48,7,8);rect('#546b64',35,51,9,2);rect('#546b64',89,49,9,2);
    if(computer){
      rect('#53446b',22,58,88,4);rect('#53446b',61,62,11,6);rect('#53446b',52,68,29,2);
    }
  }else{
    for(let i=0;i<3;i++){
      const y=19+i*15;
      rect(ink,28,y,8,8);rect('#fff1ce',30,y+2,4,4);
      if(page==='plan'&&i===0){rect(mint,31,y+4,3,2);rect(mint,34,y+2,2,2);}
      rect(i%2?violet:mint,43,y+1,47-i*4,3);rect(gold,43,y+6,33-i*3,1);
    }
  }
  return canvas;
}

