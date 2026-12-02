import {pixelTexture} from './titleAssets.ts';

export const titleWidth=640;
export const titleHeight=360;
const rand=(i:number)=>((Math.imul(i+19,2654435761)>>>8)%1009)/1009;

export const skyTexture=()=>pixelTexture(640,360,({box})=>{
  const colors=['#1019a8','#1425ba','#132dc8','#153ad2','#1251df','#1665e6'];
  for(let y=0;y<286;y++){
    const index=y/52;
    for(let x=0;x<640;x+=2){
      const dither=((x/2+y*3)%16)/16;
      box(x,y,2,1,colors[Math.min(5,Math.floor(index+dither*.92))]);
    }
  }
});

export const planetTexture=()=>pixelTexture(266,266,({box})=>{
  const shades=['#2519ad','#3024d0','#4832e8','#6550e9','#866aed','#aa8bf7','#c6a9ff'];
  for(let y=0;y<266;y++)for(let x=0;x<266;x++){
    const dx=(x-133)/132,dy=(y-133)/132,r=dx*dx+dy*dy;
    if(r>1)continue;
    const relief=Math.sin(dx*16-dy*25+Math.cos(dy*8)*2)+Math.sin(dx*31+dy*18)*.46;
    const lit=(dx*.78-dy*.35)*2.2+Math.max(0,1-r)*.6+(dx>0?r*r*1.8:0);
    const index=Math.floor(1.7+lit+relief*.64+rand(x+y*266)*.85);
    box(x,y,1,1,shades[Math.max(0,Math.min(6,index))]);
  }
});

export const mountainTexture=()=>pixelTexture(640,91,({box,polygon})=>{
  polygon([[0,91],[0,39],[30,12],[74,50],[110,35],[158,70],[196,53],[250,81],[348,64],[384,49],[432,70],[470,49],[512,67],[560,37],[608,55],[640,26],[640,91]],'#5278b7');
  for(const [x,y] of [[30,12],[110,35],[384,49],[470,49],[560,37],[640,26]]) {
    polygon([[x-19,y+18],[x,y],[x+22,y+21],[x+6,y+13],[x-1,y+20],[x-5,y+10]],'#e0efff');
    polygon([[x,y+1],[x+32,y+28],[x+12,y+29],[x+6,y+13]],'#9dbbe1');
  }
  for(let i=0;i<240;i++){
    const x=i*53%640,y=65+i*19%26;
    box(x,y,5+i%8,2,['#416d8d','#4b8388','#60a097'][i%3]);
  }
});

const buildings=[
  [102,254,32,28],[134,249,28,33],[164,244,36,38],[203,197,14,85],[226,236,29,46],
  [262,247,20,35],[286,238,26,44],[320,235,11,47],[343,224,14,58],[363,230,15,52],
  [389,255,20,27],[415,243,20,39],[511,247,23,35]
];
export const cityTexture=()=>pixelTexture(640,360,({box,polygon})=>{
  for(const [i,[x,y,w,h]] of buildings.entries()){
    const color=['#508ee9','#2372cf','#317ad5'][i%3];
    polygon([[x,y],[x+w-5,y],[x+w,y+5],[x+w,y+h],[x,y+h]],'#174a96');
    box(x+1,y+3,w-6,h-3,color);
    box(x+1,y+3,2,h-3,'#7fb6f2');box(x+1,y+2,w-6,2,'#b0d4f1');
    for(let yy=y+8;yy<y+h-3;yy+=5)for(let xx=x+5;xx<x+w-6;xx+=4){
      box(xx,yy,2,3,rand(xx+yy)>0.55?'#b2efff':'#204ea6');
    }
  }
  polygon([[270,282],[294,237],[309,249],[332,282]],'#afdcf7');
  polygon([[294,238],[303,282],[332,282],[309,249]],'#235cab');
  for(let i=0;i<7;i++)box(286-i,251+i*4,13+i*2,1,'#76b1e6');

  // The campus wraps around its raised, recessed entry.
  box(128,250,125,32,'#4072ab');box(128,251,125,3,'#b5d9e8');
  for(const [x,y,w,h] of [[146,229,31,46],[217,223,33,52],[177,244,44,38],[130,256,46,26],[222,255,34,27]]){
    box(x+3,y+3,w,h,'#4c82b6');box(x,y,w,h,'#eeeaff');
    box(x,y,w,2,'#fff7de');box(x+4,y+7,w-8,h-12,'#165aba');
    polygon([[x+5,y+8],[x+w-6,y+8],[x+10,y+h-7],[x+5,y+h-7]],'#4098e9');
    for(let xx=x+7;xx<x+w-4;xx+=6)box(xx,y+6,1,h-11,'#9cddff');
    box(x+3,y+h-8,w-6,2,'#b1d8ea');
  }
  box(182,258,34,24,'#a0c8eb');box(186,261,26,21,'#153d8e');
  box(191,266,17,16,'#307fdd');box(198,266,1,16,'#a9e5f8');
  box(188,247,22,5,'#fff1bd');box(197,248,4,3,'#d9a743');
  for(let i=0;i<4;i++){box(185-i*2,280+i,27+i*4,1,i%2?'#9fb9d8':'#eff6e5');}
  for(let i=0;i<96;i++){
    const x=Math.round(rand(i+700)*640),y=275+i%7;
    box(x,y,4+i%6,4,i%2?'#236c68':'#287c68');
    box(x+1,y,3,2,i%4?'#6dc265':'#b7df78');
  }
});

export const railwayTexture=()=>pixelTexture(640,360,({box})=>{
  for(const x of [379,430,478,530,582,625]){
    box(x,247,7,36,'#244976');box(x+1,247,3,36,'#7db5c4');box(x-3,248,12,4,'#507caa');
  }
  box(365,244,275,7,'#31588e');box(365,244,275,2,'#c0dbed');box(365,247,275,1,'#7aa6d5');
});

export const waterTexture=()=>pixelTexture(640,78,({box})=>{
  box(0,0,640,78,'#1053ac');
  for(let i=0;i<440;i++){
    const y=Math.floor(rand(i+240)*78),x=Math.floor(rand(i+1012)*640);
    box(x,y,3+i%31,1+i%2,['#2269c6','#2061c1','#125fb7','#3183d1','#124897'][i%5]);
  }
  for(const [x,y,w,h] of [...buildings,[130,250,124,32],[365,247,250,12]]){
    for(let dy=0;dy<Math.min(75,h);dy++){
      const offset=(Math.floor(rand(dy+7)*8)-4);
      box(x+offset,dy,w,1,dy%3?'#438de24d':'#8ba9f286');
      if(dy%4===0)box(x+offset+w*.34,dy,2,1,'#d0eaff9e');
    }
  }
});

export const railingTexture=()=>pixelTexture(640,360,({box,polygon})=>{
  for(const x of [222,369]){
    polygon([[x,302],[x+15,302],[x+15,360],[x,360]],'#1b5978');
    polygon([[x,302],[x+9,306],[x+9,360],[x,360]],'#4fa9b3');
    box(x+3,312,3,48,'#86d9cb');
  }
  box(0,293,640,17,'#205671');box(0,294,640,10,'#4d9daa');box(0,293,640,3,'#c8f4dd');box(0,300,640,2,'#72c1bf');
  for(let i=0;i<85;i++)box(i*71%640,296+i%3,2+i%6,1,i%2?'#a2d9d2':'#317f97');
});

export const waterfrontCloud=()=>pixelTexture(96,31,({box})=>{
  const puffs=[[9,23,9,4],[21,19,15,7],[34,16,15,9],[48,13,14,12],[61,18,16,8],[75,20,15,7],[88,24,8,4]];
  const colors=['#6db2eb','#97cbf4','#c3e1fa','#e8f4ff','#fffdf4'];
  for(let y=0;y<31;y++)for(let x=0;x<96;x++){
    let density=0;
    for(const [cx,cy,rx,ry] of puffs){
      const dx=(x-cx)/rx,dy=(y-cy)/ry;
      density=Math.max(density,1-dx*dx-dy*dy);
    }
    if(density<.03)continue;
    const noise=rand(Math.floor(x/2)+Math.floor(y/2)*97);
    const light=(1-y/29)*5+density*1.8+noise*.9;
    box(x,y,1,1,colors[Math.max(0,Math.min(4,Math.floor(light)))]);
  }
});
