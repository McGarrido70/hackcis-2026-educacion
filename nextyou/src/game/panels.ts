import type Phaser from 'phaser';

export const cream=0xf8e6bd;
export function pixelPanel(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,light=false){
  g.fillStyle(0x14162a,.6).fillRect(x+3,y+5,w,h);
  g.fillStyle(0x24233b).fillRect(x+2,y,w-4,h).fillRect(x,y+2,w,h-4);
  g.fillStyle(light?0x855d6e:0xb99792).fillRect(x+2,y+2,w-4,h-4);
  g.fillStyle(light?cream:0x37334f).fillRect(x+4,y+4,w-8,h-8);
  g.fillStyle(light?0xfff1d0:0x514766).fillRect(x+5,y+5,w-10,2);
}
export function professionArt(g:Phaser.GameObjects.Graphics,x:number,y:number,color:number,icon:string){
  drawProfession((a,b,w,h,c)=>g.fillStyle(c).fillRect(x+a,y+b,w,h),color,icon);
}

export function professionThumbnail(canvas:HTMLCanvasElement,color:number,icon:string){
  canvas.width=130;canvas.height=72;
  const context=canvas.getContext('2d');
  if(!context)return;
  drawProfession((x,y,w,h,c)=>{
    context.fillStyle='#'+c.toString(16).padStart(6,'0');
    context.fillRect(x,y,w,h);
  },color,icon);
}

function drawProfession(r:(x:number,y:number,w:number,h:number,color:number)=>void,color:number,icon:string){
  r(0,0,130,72,0x625678);r(0,44,130,28,0xa28481);
  r(4,34,18,22,0x546e72);r(108,29,17,26,0x59766e);
  r(18,16,94,44,0x423b53);r(22,20,86,38,color);r(17,16,96,5,0xd3a699);
  for(const a of [28,51,75,93]){r(a,29,11,12,0x4e5268);r(a+1,30,9,5,0x9fa6ae);}
  r(57,42,17,17,0x464356);r(60,44,5,13,0x8a9da1);r(10,60,110,4,0x786978);
  r(49,3,31,15,0x3c3956);
  if(icon==='cross'){r(62,5,5,11,cream);r(59,8,11,5,cream);}
  if(icon==='briefcase'){r(58,8,13,7,cream);r(62,5,5,3,cream);r(59,11,11,1,0x72586a);}
  if(icon==='bubble'){r(58,6,13,7,cream);r(61,12,3,3,cream);r(60,8,9,1,0x72586a);}
}
