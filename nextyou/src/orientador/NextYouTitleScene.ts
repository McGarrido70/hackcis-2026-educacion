import Phaser from 'phaser';
import {registerWindFrames,windFrameCount,windRestFrame} from './titleWind.ts';
import {titleWidth,titleHeight,skyTexture,planetTexture,mountainTexture,cityTexture,railwayTexture,waterTexture,railingTexture,waterfrontCloud} from './titleWaterfrontArt.ts';
import leoUrl from './images/waterfront-leo.png';
import irisUrl from './images/waterfront-iris.png';

const W=titleWidth,H=titleHeight;
const textureFactories={sky:skyTexture,planet:planetTexture,mountains:mountainTexture,city:cityTexture,railway:railwayTexture,water:waterTexture,railing:railingTexture,cloud:waterfrontCloud};

export class NextYouTitleScene extends Phaser.Scene{
  private ambient=0;
  private cameraShift=0;
  private targetShift=0;
  private layers?:{planet:Phaser.GameObjects.Image; clouds:Phaser.GameObjects.Image[]; ripples:Phaser.GameObjects.Graphics; students:Phaser.GameObjects.Sprite[]};
  private readonly motion=matchMedia('(prefers-reduced-motion: reduce)');
  private portrait=false;
  constructor(private readonly host:HTMLElement){super('nextyou-waterfront');}
  preload(){this.load.image('title-leo',leoUrl);this.load.image('title-iris',irisUrl);}
  create(){
    for(const [key,draw] of Object.entries(textureFactories))this.textures.addCanvas(key,draw());
    this.cameras.main.roundPixels=true;
    this.cameras.main.setBackgroundColor('#1425ba');
    this.portrait=this.host.clientWidth<this.host.clientHeight;
    const layer=(key:string,x=0,y=0,depth=0)=>this.add.image(x,y,key).setOrigin(0).setDepth(depth);
    this.add.rectangle(320,430,640,140,0x1053ac).setDepth(8);
    layer('sky').setDisplaySize(W,H);
    const planet=layer('planet',-78,-67,1).setScale(.99);
    const clouds=[layer('cloud',25,76,3),layer('cloud',-56,124,4),layer('cloud',99,169,4),layer('cloud',478,120,4),layer('cloud',537,172,3),layer('cloud',395,189,3)];
    layer('mountains',0,191,2);
    layer('city',0,0,5);
    layer('railway',0,0,6);
    layer('water',0,282,8);
    const ripples=this.add.graphics().setDepth(9);

    layer('railing',0,0,11);
    const students=[this.student('title-leo',30),this.student('title-iris',464)];
    this.layers={planet,clouds,ripples,students};
    this.layout();
    const observer=new ResizeObserver(()=>{this.portrait=this.host.clientWidth<this.host.clientHeight;this.layout();});
    observer.observe(this.host);
    const pointer=new AbortController();
    this.host.parentElement?.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse'||this.portrait)return;
      this.targetShift=(event.clientX/window.innerWidth-.5)*7;
    },{signal:pointer.signal});
    this.host.parentElement?.addEventListener('pointerleave',()=>{this.targetShift=0;},{signal:pointer.signal});
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{observer.disconnect();pointer.abort();});
    this.paint();
  }

  private student(key:string,x:number){
    // Crop transparent margins and sample the art on the scene's pixel grid.
    const source=this.textures.get(key).getSourceImage() as HTMLImageElement;
    if(!source.width)return this.add.sprite(x,H,'__MISSING').setVisible(false);
    const scratch=document.createElement('canvas');scratch.width=240;scratch.height=240;
    const ctx=scratch.getContext('2d',{willReadFrequently:true})!;
    ctx.drawImage(source,0,0,240,240);
    const {data}=ctx.getImageData(0,0,240,240);
    let left=240,right=0,top=240,bottom=0;
    for(let y=0;y<240;y++)for(let i=0;i<240;i++)if(data[(y*240+i)*4+3]>110){
      left=Math.min(left,i);right=Math.max(right,i);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const height=bottom-top+1,width=right-left+1;
    const result=document.createElement('canvas');
    result.width=Math.max(1,Math.round(width/height*230*source.width/source.height));result.height=230;
    const output=result.getContext('2d')!;output.imageSmoothingEnabled=false;
    output.drawImage(scratch,left,top,width,height,0,0,result.width,result.height);
    registerWindFrames(this.textures,key+'-pixel',result,key==='title-iris');
    const texture=key+'-pixel';
    this.anims.create({
      key:texture,
      frames:Array.from({length:windFrameCount},(_,frame)=>({key:texture,frame})),
      frameRate:14,repeat:-1
    });
    return this.add.sprite(x,H+2,texture,windRestFrame).setOrigin(0,1).setDepth(12);
  }

  private layout(){
    if(!this.layers)return;
    const {students,planet}=this.layers;
    if(this.portrait){
      const width=Math.round(560*this.host.clientWidth/Math.max(1,this.host.clientHeight));
      this.scale.resize(width,560);
      this.cameras.main.setSize(width,560).setZoom(.9).centerOn(W/2,115);
      planet.setPosition(151,-170).setScale(.81);
      students[0].setPosition(320-width/1.8+3,428).setScale(.81);
      students[1].setOrigin(1,1).setPosition(320+width/1.8-3,428).setScale(.81);
    }else{
      this.scale.resize(W,H);
      this.cameras.main.setSize(W,H).setZoom(1).centerOn(W/2,H/2);
      planet.setPosition(-78,-67).setScale(.99);
      students[0].setPosition(20,H+2).setScale(1);
      students[1].setOrigin(1,1).setPosition(625,H+2).setScale(1);
    }
  }

  update(_time:number,delta:number){
    if(!this.layers)return;
    const still=document.hidden||this.motion.matches||this.host.parentElement?.dataset.cinematic!==undefined;
    for(const student of this.layers.students){
      if(!student.visible)continue;
      if(still&&student.anims.isPlaying)student.stop().setFrame(windRestFrame);
      if(!still&&!student.anims.isPlaying)student.play(student.texture.key);
    }
    if(still)return;
    this.ambient+=Math.min(delta,65);
    this.cameraShift+=(this.targetShift-this.cameraShift)*Math.min(1,delta/240);
    this.paint();
  }

  private paint(){
    if(!this.layers)return;
    const {planet,clouds,ripples}=this.layers,t=this.ambient/1000;
    if(!this.portrait)planet.x=-78+Math.round(this.cameraShift*.18);
    const cloudPositions=[[33,78,1.25,2],[-72,119,2.6,9],[83,174,2.7,5],[478,122,2.7,9],[563,179,1.9,5],[398,181,1.25,2]];
    clouds.forEach((cloud,i)=>{
      const [x,y,scale,speed]=cloudPositions[i];
      cloud.setPosition(Math.round(((x+190+t*speed)%830)-190+(this.portrait?0:this.cameraShift*scale*.6)),y).setScale(scale,scale*.83);
    });
    ripples.clear();
    for(let i=0;i<66;i++){
      const frame=Math.floor(t*10);
      const x=(i*83+Math.floor(t*(i%7+5)))%W,y=283+i*13%77;
      ripples.fillStyle(i%4?0x69b6f7:0xc4e6ff,(1+Math.sin(frame*.19+i))*.12).fillRect(x,y,5+i%18,1);
    }
  }
}

export function mountWaterfront(host:HTMLElement){
  const city=new NextYouTitleScene(host);
  const game=new Phaser.Game({
    type:Phaser.CANVAS,parent:host,width:W,height:H,transparent:false,pixelArt:true,antialias:false,
    input:{keyboard:false,mouse:false,touch:false,gamepad:false},audio:{noAudio:true},scene:city,
    banner:false
  });
  return ()=>game.destroy(true);
}
