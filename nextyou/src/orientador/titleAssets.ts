export type Ink=ReturnType<typeof pixelInk>;

export function pixelInk(ctx:CanvasRenderingContext2D){
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function polygon(points:readonly (readonly [number,number])[],color:string){
    const ys=points.map(([,y])=>y);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const row=y+.5;
      const hits=points.flatMap(([ax,ay],i)=>{
        const [bx,by]=points[(i+1)%points.length];
        return (ay<=row&&by>row)||(by<=row&&ay>row)?[ax+(row-ay)*(bx-ax)/(by-ay)]:[];
      }).sort((a,b)=>a-b);
      for(let i=0;i+1<hits.length;i+=2){
        const left=Math.ceil(hits[i]-.5);
        box(left,y,Math.ceil(hits[i+1]-.5)-left,1,color);
      }
    }
  }
  return {box,polygon};
}

export function pixelTexture(width:number,height:number,draw:(ink:Ink)=>void){
  const texture=document.createElement('canvas');
  texture.width=width;texture.height=height;
  draw(pixelInk(texture.getContext('2d')!));
  return texture;
}

export function landmark(x:number,y:number,w:number,h:number,campus:boolean,{box,polygon}:Ink){
  const wall=campus?'#f5d9a5':'#c2e8e5', shade=campus?'#b89088':'#4b9fb2';
  box(x+4,y+h-2,w+12,5,'#497e8b');
  box(x,y,w,h,wall);
  polygon([[x+w,y],[x+w+10,y+9],[x+w+10,y+h],[x+w,y+h]],shade);
  box(x-3,y-4,w+7,5,'#29416b');box(x-4,y-5,w+9,2,'#eef9d7');
  box(x+3,y+18,w-6,1,shade);
  for(let col=0;col<4;col++){
    const pane=x+8+col*Math.floor((w-9)/4);
    for(let row=0;row<2;row++){
      const top=y+23+row*12;
      box(pane,top,12,9,'#29466a');box(pane+1,top+1,10,7,'#3b9bae');
      polygon([[pane+1,top+1],[pane+8,top+1],[pane+3,top+7],[pane+1,top+7]],'#83d9d2');
      box(pane+6,top+1,1,7,'#2e6086');box(pane-1,top+8,14,1,'#f8eac0');
    }
  }
  box(x+w/2-17,y+12,34,7,campus?'#635597':'#235b8b');
  const sign=x+w/2;
  if(campus){box(sign-5,y+14,4,3,'#fff3cf');box(sign+1,y+14,4,3,'#fff3cf');}
  else {box(sign-3,y+13,6,5,'#a9ffff');box(sign-1,y+14,2,3,'#235b8b');}
  box(x+w/2-12,y+h-19,24,19,'#254469');box(x+w/2-10,y+h-16,20,15,'#68b8ca');
  box(x+w/2-1,y+h-16,2,15,'#254469');
  for(let i=0;i<3;i++){box(x+w/2-14-i*2,y+h-1+i*2,28+i*4,1,'#fff4cf');box(x+w/2-15-i*2,y+h+i*2,30+i*4,1,shade);}
  box(x+7,y-11,campus?22:32,6,'#397b9b');
  for(let i=0;i<(campus?3:5);i++){box(x+8+i*6,y-10,4,3,campus?'#9bbb56':'#65bce9');}
}

export const tree=()=>pixelTexture(44,53,({box,polygon})=>{
  polygon([[4,48],[30,47],[42,50],[35,52],[4,52],[0,50]],'#4d8880');
  box(21,29,5,20,'#74505a');box(21,34,2,15,'#b17956');box(17,32,9,3,'#74505a');
  polygon([[0,27],[4,17],[9,17],[9,10],[16,10],[17,5],[27,4],[30,8],[36,8],[38,15],[42,19],[43,29],[38,34],[27,37],[12,36],[5,33]],'#225d64');
  polygon([[3,26],[7,18],[13,17],[12,12],[19,12],[20,7],[27,6],[31,11],[36,11],[37,18],[41,22],[39,27],[28,28],[24,32],[12,33],[10,29]],'#3f975e');
  polygon([[4,24],[8,17],[15,15],[17,10],[22,9],[22,13],[28,12],[33,15],[29,20],[23,20],[21,24],[16,22],[13,27]],'#86c75d');
  box(11,19,4,2,'#c8db71');box(22,12,4,2,'#c8db71');box(31,22,5,3,'#63b56b');box(9,28,4,2,'#57ad73');
});

export const metro=()=>pixelTexture(123,18,({box,polygon})=>{
  box(5,15,113,2,'#1d394f');
  for(const x of [0,41,82]){
    polygon([[x,12],[x+2,6],[x+7,2],[x+36,2],[x+40,5],[x+40,15],[x+1,15]],'#284e69');
    polygon([[x+2,11],[x+4,7],[x+8,4],[x+36,4],[x+39,7],[x+39,13],[x+2,13]],'#f9edc9');
    box(x+5,11,34,2,'#e9734d');
    for(let i=0;i<4;i++){box(x+6+i*8,6,6,4,'#256b91');box(x+6+i*8,6,5,1,'#8be2e1');}
    box(x+21,6,1,7,'#507c87');box(x+3,11,2,1,'#fffbd2');
    box(x+6,15,5,2,'#132d49');box(x+31,15,5,2,'#132d49');
  }
});

export const cloudSprite=()=>pixelTexture(64,19,({polygon})=>{
  const contour=[[0,16],[5,13],[12,13],[15,9],[24,9],[27,5],[37,5],[40,1],[47,2],[50,6],[56,7],[59,12],[63,13],[64,17],[0,17]] as const;
  polygon(contour,'#c5e9f6');
  polygon([[0,15],[6,12],[13,12],[16,8],[24,8],[28,4],[37,4],[40,0],[47,1],[50,5],[56,7],[58,11],[55,13],[35,13],[28,11],[22,14],[15,13],[9,15]],'#f8fcdf');
});

export function fountain(x:number,y:number,t:number,{box,polygon}:Ink){
  polygon([[x-35,y+2],[x-24,y-7],[x+23,y-7],[x+35,y+1],[x+32,y+9],[x-32,y+9]],'#47617a');
  polygon([[x-33,y],[x-22,y-7],[x+22,y-7],[x+33,y],[x+24,y+5],[x-24,y+5]],'#e4d9b1');
  polygon([[x-26,y],[x-18,y-5],[x+18,y-5],[x+26,y],[x+19,y+3],[x-19,y+3]],'#238ba8');
  polygon([[x,y-42],[x+12,y-24],[x+9,y-5],[x,y+1],[x-9,y-5],[x-12,y-23]],'#16547d');
  polygon([[x,y-39],[x,y-17],[x-10,y-23]],'#c1fff2');
  polygon([[x,y-39],[x+10,y-23],[x,y-17]],'#75e7ec');
  polygon([[x-10,y-23],[x,y-17],[x,y-2],[x-7,y-7]],'#34b4d1');
  polygon([[x+10,y-23],[x,y-17],[x,y-2],[x+7,y-7]],'#2088bf');
  for(let i=0;i<9;i++){
    const phase=(t/580+i/9)%1;
    box(x+(i%2?1:-1)*(8+phase*18),y-3-13*phase*(1-phase),i%3===0?3:2,1,phase>.6?'#70ebed':'#dbfff0');
  }
}
