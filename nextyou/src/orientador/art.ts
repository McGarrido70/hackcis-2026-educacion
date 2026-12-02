import { people } from '../game/derecho.ts';
import type { Avatar } from '../game/state.ts';
export function portrait(id:Avatar|'nova',mood:'calm'|'curious'|'smile'='calm'){
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=60;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d')!;
  const p=id==='nova'?{jacket:'#d9d8ef',hair:'#a38dde',skin:'#d89371',long:false}:people[id];
  const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  r(9,55,30,3,'#24203b');r(16,42,7,11,'#463c60');r(25,42,7,11,'#302943');
  r(14,51,9,4,'#1a1930');r(25,51,9,4,'#1a1930');
  r(11,26,26,17,p.jacket);r(7,31,5,11,p.jacket);r(36,31,5,11,p.jacket);
  r(8,41,4,4,p.skin);r(36,41,4,4,p.skin);r(20,27,8,5,'#f9e4ca');
  r(23,31,2,12,'#6d5d92');r(15,6,18,20,p.hair);r(17,4,14,5,p.hair);
  r(16,12,16,13,p.skin);r(17,10,7,4,p.hair);r(20,24,8,4,p.skin);
  if(p.long){r(14,11,4,16,p.hair);r(30,11,4,16,p.hair);}
  r(19,17,2,2,'#322442');r(27,17,2,2,'#322442');r(22,22,5,1,'#814951');
  if(id==='nova'&&mood==='smile'){r(22,21,5,2,'#f0c0a0');r(22,22,5,1,'#814951');r(23,23,3,1,'#814951');}
  if(id==='nova'&&mood==='curious')r(27,13,4,1,'#483a69');
  if(id==='nova'){r(17,15,6,1,'#483a69');r(25,15,6,1,'#483a69');r(22,16,4,1,'#483a69');r(29,32,4,3,'#9279c4');}
  return canvas;
}
type Scene='city'|'lab'|'career';
const careerSymbols=[
  ['0011100','0011100','1111111','1111111','0011100','0011100','0011100'],
  ['0001000','0011100','0110110','1100011','1111111','1101011','1111111'],
  ['1110111','1010101','1010101','1010101','1010101','1111111','0001000'],
  ['1111111','1000001','1010101','1001001','1111111','0011100','0111110'],
  ['0101010','1111111','0101010','0111110','0011100','0011100','0111110'],
];

export function careerEmblem(name:string){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
  canvas.className='career-emblem';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  const key=name.toLowerCase();
  const index=/salud/.test(key)?0:/ingenier|industria/.test(key)?1:/educaci|social|human/.test(key)?2:/tecnolog|inform/.test(key)?3:4;
  if(!ctx)return canvas;
  ctx.fillStyle='#11152d';ctx.fillRect(0,2,16,12);ctx.fillRect(2,0,12,16);
  ctx.fillStyle=['#ff6178','#ff9b35','#bb96ff','#00d9ff','#ffde00'][index];
  ctx.fillRect(2,2,12,12);
  ctx.fillStyle='#11152d';
  careerSymbols[index].forEach((row,y)=>[...row].forEach((pixel,x)=>{
    if(pixel==='1')ctx.fillRect(x+5,y+4,1,1);
  }));
  return canvas;
}
export function artwork(scene:Scene,seed=0){
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=240;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d')!;
  const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  if(scene==='lab'){
    r(0,0,320,240,'#2a3c88');for(let y=0;y<160;y+=16)r(0,y,320,1,'#3b50ac');
    r(19,18,121,93,'#18182e');r(24,23,111,83,'#5a58c9');r(29,28,101,73,'#80a9e0');
    for(let i=0;i<14;i++)r(32+i*7,31+(i*17)%55,2,2,'#f5d48b');
    r(78,24,3,80,'#302749');r(26,64,109,3,'#302749');r(0,166,320,74,'#576da1');
    for(let x=-180;x<450;x+=39){ctx.strokeStyle='#687ebc';ctx.beginPath();ctx.moveTo(160+(x-160)*.45,166);ctx.lineTo(x,240);ctx.stroke();}
    r(165,45,137,112,'#1c1b32');r(171,52,125,98,'#7961bc');
    for(let i=0;i<3;i++){r(173,77+i*27,120,5,'#ab91dd');for(let j=0;j<11;j++)r(177+j*10,62+i*27+(j%3)*3,7,15-(j%3)*3,['#e7bb83','#8b8dc5','#ba7797'][j%3]);}
    r(9,153,140,39,'#895b89');r(6,149,148,7,'#be8d99');r(32,120,22,27,'#504471');r(35,124,16,13,'#8bf2c0');r(102,132,32,14,'#e8c4a1');
  }else{
    const colors=scene==='career'?['#a08ba8','#6d80aa','#a96c86','#9c788d']:['#a27dce','#6c9dca','#e77f8e','#e8ab7f'];
    r(0,0,320,240,'#597fcd');r(0,34,320,80,'#7a9ddd');r(0,82,320,69,'#a99bd6');
    r(228,32,40,35,'#ffd88b');r(233,27,30,45,'#ffd88b');r(225,40,46,18,'#ffd88b');
    for(let i=0;i<45;i++)r((i*67+14)%320,(i*17)%104,i%5===0?2:1,1,'#e0bbac');
    for(let i=0;i<17;i++){const h=16+(i*43)%55;r(i*19,137-h,17,h+32,i%2?'#5275b4':'#6386c0');}
    for(let i=0;i<5;i++){
      const x=i*66-5,y=101+((i+seed)*11)%22,coat=colors[(i+seed)%colors.length];
      r(x,y,61,87,'#38304e');r(x+3,y+5,55,79,coat);r(x,y,61,6,'#dfaaa2');
      for(let k=0;k<3;k++){r(x+7+k*17,y+18,11,16,'#3b395e');r(x+9+k*17,y+20,7,9,k%2?'#b9a3b2':'#f1cd9e');r(x+7+k*17,y+40,11,12,'#534670');}
      r(x+23,y+57,16,27,'#342c4c');r(x+25,y+61,6,13,'#8e7ea0');
    }
    r(0,188,320,21,'#b18da0');r(0,207,320,33,'#50689c');r(0,207,320,2,'#624f76');
    for(let i=0;i<14;i++)r(i*25,225,16,2,'#bc9a97');
    for(const x of [21,143,282]){
      r(x+9,180,4,20,'#674660');r(x,167,24,14,'#3c9f79');r(x+4,161,16,11,'#68bc87');r(x+2,175,20,6,'#496d7f');
    }
    r(254,180,22,5,'#675071');r(256,185,2,8,'#675071');r(273,185,2,8,'#675071');
  }
  return canvas;
}
