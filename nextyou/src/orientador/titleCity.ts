import {defaultAppearance,drawAvatar} from './appearance.ts';
import {sceneClock} from './sceneClock.ts';
import {cloudSprite,fountain,landmark,metro,pixelInk,pixelTexture,tree} from './titleAssets.ts';

const worldHeight=270;
const palette=['#cbced8','#d7d4da','#ded7dc','#e3dbdc'];

export function mountTitleCity(scene:HTMLElement){
  const makeLayer=(name:string)=>{
    const canvas=document.createElement('canvas');
    canvas.className='title-layer '+name;canvas.height=worldHeight;
    scene.append(canvas);
    return {canvas,ctx:canvas.getContext('2d')!};
  };
  const landscape=makeLayer('title-landscape');
  const weather=makeLayer('title-weather');
  const transit=makeLayer('title-transit');
  const architecture=makeLayer('title-architecture');
  const motion=makeLayer('title-motion');
  const layers=[landscape,weather,transit,architecture,motion];
  const cloud=cloudSprite(),train=metro(),canopy=tree();
  const students=(['iris','leo','sol','nico'] as const).map((id,i)=>{
    const style={...defaultAppearance(id),cut:i%3,skin:['#bd7a59','#e7aa79','#a8634c','#dc9b79'][i],hair:['#35283b','#553543','#242f48','#734e43'][i],top:['#e47154','#2288bd','#854e9e','#48a16d'][i],accessory:i%2?3:0};
    return pixelTexture(96,54,({box})=>{
      for(let f=0;f<3;f++){
        drawAvatar((x,y,w,h,color)=>box(f*32+16+x,49+y,w,h,color),style,false,[0,2,-2][f]);
      }
    });
  });
  const hero=pixelTexture(34,55,({box})=>{
    drawAvatar((x,y,w,h,color)=>box(17+x,52+y,w,h,color),{...defaultAppearance('iris'),top:'#267fbc',accent:'#f6ba4e',accessory:3},true);
    box(10,29,14,14,'#443b64');
    box(11,30,12,11,'#eb9a46');
    box(12,30,10,2,'#ffd57a');
    box(13,35,8,4,'#ae6339');box(15,35,4,1,'#ffe9a1');
  });
  let width=480,time=0;
  function redrawStatic(){
    const {box,polygon}=pixelInk(landscape.ctx);
    const center=Math.floor(width/2);
    box(0,0,width,270,'#39a7ee');
    box(0,68,width,202,'#56b7ee');box(0,103,width,167,'#7ecbea');
    polygon([[0,148],[0,119],[50,102],[80,116],[135,97],[183,125],[center+5,113],[width-89,106],[width-40,124],[width,110],[width,148]],'#85aed9');
    polygon([[0,155],[0,135],[52,126],[104,143],[width-99,132],[width-60,118],[width-25,125],[width,120],[width,155]],'#679cbf');
    for(let x=-4,i=0;x<width;x+=14,i++){
      const h=14+(i*31%23),y=151-h;
      box(x,y,10,h,i%2?'#72a9c6':'#8cbdd6');
      box(x,y,2,h,'#adcde0');
      for(let k=y+4;k<147;k+=4){box(x+3,k,2,1,'#d0e7e5');box(x+7,k,2,1,'#c1dde2');}
    }
    const a=pixelInk(architecture.ctx);
    const compact=width<260;
    const campusX=compact?-34:Math.floor(width*.09)-14;
    const techX=compact?width-53:width-campusX-100;
    a.box(0,151,width,119,'#a3bd82');
    for(let row=0,y=168;y<270;row++,y+=8+row){
      const tile=24+row*4,depth=8+row;
      a.box(0,y,width,depth,palette[row%palette.length]);
      a.box(0,y,width,1,'#acb4c3');
      for(let x=-(row%2)*12;x<width;x+=tile)a.box(x,y,1,depth,'#b8b9c9');
    }
    a.box(0,143,width,8,'#506884');
    a.box(0,143,width,2,'#e2e6dc');
    a.box(0,145,width,2,'#b9d5d8');
    for(let x=9;x<width;x+=50){a.box(x,151,8,15,'#577e8d');a.box(x,150,3,15,'#a7c5c6');}
    landmark(campusX,99,84,69,true,a);
    landmark(techX,92,84,74,false,a);
    for(const x of [8,width-52]){
      a.box(x,175,44,8,'#597381');a.box(x+1,174,42,6,'#b9b6a0');
      a.box(x+2,173,40,5,'#3e8f64');
      for(let i=0;i<10;i++)a.box(x+2+i*4,173+i%2,2,2,i%3?'#f8be4f':'#f77988');
    }
    for(const x of [28,width-59]){
      a.box(x,190,32,3,'#6a505e');a.box(x+1,187,30,2,'#d58962');
      a.box(x+4,192,2,4,'#4f546f');a.box(x+26,192,2,4,'#4f546f');
    }
    for(const x of [Math.round(width*.22),Math.round(width*.77)]){
      a.box(x,154,2,37,'#274564');
      a.box(x-3,153,8,4,'#274564');a.box(x-2,154,6,2,'#fff0ad');a.box(x-2,190,6,2,'#536d78');
    }
    for(const start of [0,width-66]){
      a.polygon([[start,270],[start,251],[start+14,248],[start+20,241],[start+39,243],[start+53,249],[start+66,250],[start+66,270]],'#265e61');
      for(let i=0;i<13;i++){
        const x=start+(i*23)%63,y=250+(i*13)%16;
        a.box(x,y,7,3,i%2?'#6cb064':'#488d62');a.box(x+2,y-2,3,2,i%3?'#a8d274':'#f5c76f');
      }
    }
  }
  function paint(t:number){
    time=t;
    const center=Math.floor(width/2);
    for(const {ctx} of [weather,transit,motion])ctx.clearRect(0,0,width,270);
    const wrap=(x:number,padding:number)=>Math.round(((x%(width+padding*2)+width+padding*2)%(width+padding*2))-padding);
    for(const [x,y,s,speed] of [[20,31,1,.008],[276,61,.76,.013],[400,18,.85,.005]]){
      weather.ctx.drawImage(cloud,wrap(x+t*speed,64),y,Math.round(64*s),Math.round(19*s));
    }
    const trainX=wrap(width*.55-20+t*.058,128);
    transit.ctx.drawImage(train,trainX,126);
    const ink=pixelInk(motion.ctx);
    for(const [i,x] of [Math.round(width*.24),Math.round(width*.72)].entries()){
      const sway=Math.round(Math.sin(t/750+i));
      motion.ctx.drawImage(canopy,x-22+sway,131,39,48);
    }
    for(const [i,x] of [center-50,center+49].entries()){
      ink.box(x,158,1,31,'#345271');
      for(let col=0;col<9;col++){
        const wave=Math.round(Math.sin(t/220+col*.5+i));
        ink.box(x+col+1,159+wave,1,10,col<3||col>5?'#e75958':'#fff2dc');
      }
    }
    fountain(center,197,t,ink);
    students.forEach((atlas,i)=>{
      const route=(t*.006+i*31)%142,walking=route<126,reverse=route>=63;
      const x=Math.round(center+(i-1.5)*width*.19+Math.min(route,126-route)*.58);
      const y=208+i%2*12;
      const f=walking?Math.floor(t/145+i)%3:0;
      ink.box(x-8,y,16,2,'#9a9bae');
      motion.ctx.save();motion.ctx.translate(x,y-24);motion.ctx.scale(reverse?-1:1,1);
      motion.ctx.drawImage(atlas,f*32,0,32,54,-8,0,16,27);motion.ctx.restore();
    });
    const heroX=Math.round(width*.14),bob=t>0?Math.round(Math.sin(t/510)):0;
    ink.box(heroX-12,249,24,3,'#85899e');
    motion.ctx.drawImage(hero,heroX-16,197+bob);
  }
  function layout(){
    const {width:w,height:h}=scene.getBoundingClientRect();
    const desired=w&&h?Math.max(165,Math.min(650,Math.round(w/h*worldHeight))):480;
    if(desired===width&&landscape.canvas.width===width)return;
    width=desired;
    for(const layer of layers){layer.canvas.width=width;layer.ctx.imageSmoothingEnabled=false;}
    redrawStatic();paint(time);
  }
  layout();
  const observer=new ResizeObserver(layout);observer.observe(scene);
  const stop=sceneClock(scene,paint,42);
  return ()=>{stop();observer.disconnect();};
}
