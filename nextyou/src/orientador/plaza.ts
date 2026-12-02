import Phaser from 'phaser';
import { original } from '../game/campaign.ts';
import { World } from '../game/world.ts';
import { fresh } from '../game/state.ts';
import type { Avatar } from '../game/state.ts';
import { currentLayout, desktopSize } from '../game/responsive.ts';
import type { Target } from '../game/floor.ts';

export const plazaSpawn={x:385,y:258};
export const nova:Target={x:474,y:246,label:'Profesor Nova',person:'nova'};
type Point={x:number;y:number};
type Plaza={host:HTMLElement;avatar:Avatar;position?:Point;change:(point:Point)=>void;near:(value:boolean)=>void;talk:()=>void;directions:Set<string>};

export function mountPlaza(props:Plaza){
  const campaign={...original,city:'Ciudad Horizonte',character:(id:string)=>id==='nova'
    ?{name:nova.label,role:'Guía',jacket:'#b2a8d8',hair:'#8b7eb6',skin:'#d89371',long:false}:original.character(id)};
  let nearby=false;
  class PlazaScene extends Phaser.Scene{
    private world?:World;
    private keys?:Record<string,Phaser.Input.Keyboard.Key>;
    create(){
      this.world=new World(this,{...fresh(props.avatar),map:'street',...(props.position??plazaSpawn)},campaign,undefined,[nova]);
      this.keys=this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT',true) as typeof this.keys;
      this.input.keyboard?.on('keydown',(event:KeyboardEvent)=>{
        if(!event.repeat&&['KeyE','KeyZ','Enter'].includes(event.code)&&!(event.target instanceof HTMLButtonElement))talk();
      });
      this.world.frame(this.cameras.main,currentLayout());
    }
    update(t:number,delta:number){
      if(!this.world||!this.keys)return;
      const held=(arrow:string,letter:string)=>this.keys![arrow].isDown||this.keys![letter].isDown||[...props.directions].some(value=>value.startsWith(arrow+':'));
      const dx=Number(held('RIGHT','D'))-Number(held('LEFT','A'));
      const dy=Number(held('DOWN','S'))-Number(held('UP','W'));
      this.world.update(t,delta,dx,dy,(x,y)=>props.change({x,y}));
      this.world.frame(this.cameras.main,currentLayout(),delta);
      const next=this.world.near===nova;
      if(next!==nearby){nearby=next;props.near(next);}
    }
  }
  const talk=()=>{if(nearby)props.talk();};
  const size=()=>currentLayout()==='desktop'?desktopSize:{width:props.host.clientWidth,height:props.host.clientHeight};
  const game=new Phaser.Game({
    type:Phaser.CANVAS,parent:props.host,...size(),
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:PlazaScene,pixelArt:true,roundPixels:true,
    backgroundColor:'#25233b',audio:{noAudio:true},banner:false
  });
  const observer=new ResizeObserver(()=>{
    const {width,height}=size();
    if(!game.isBooted||!width||!height)return;
    game.scale.setParentSize(props.host.clientWidth,props.host.clientHeight);
    if(game.scale.width!==width||game.scale.height!==height)game.scale.setGameSize(width,height);
  });
  observer.observe(props.host);
  return {talk,destroy:()=>{observer.disconnect();props.directions.clear();game.destroy(true);}};
}
