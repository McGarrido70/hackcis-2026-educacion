import { fonts } from '../design.ts';
import type { Campaign } from './campaign.ts';
import { canOccupy, walk } from './movement.ts';
import type Phaser from 'phaser';
import type { Save } from './state.ts';

import type { Block } from './officeArt.ts';
import { city, street, streetBlocks } from './streets.ts';
import { rooms, width, height } from './floor.ts';
import type { Target } from './floor.ts';
import { sprite } from './sprites.ts';
import type { Facing } from './sprites.ts';
import { layouts, worldFrame } from './responsive.ts';
import type { LayoutMode } from './responsive.ts';

const exit:Target={x:121,y:506,label:'Salir a la calle',door:'street'};
const entrance:Target={...street.entry,label:'Entrar al estudio',door:'office'};
const interviewDoor:Block={x:533,y:328,w:48,h:8};
export const insideSpawn={x:121,y:496};

export class World {
  readonly layer: Phaser.GameObjects.Container;
  private player: ReturnType<typeof sprite>;
  private scenery?: (time:number)=>void;
  private marker: Phaser.GameObjects.Text;
  private npcs:ReturnType<typeof sprite>[]=[];
  private themedActors:{target:Target;actor:ReturnType<typeof sprite>}[]=[];
  private relevant: Phaser.GameObjects.Text[]=[];
  private blocks:Block[];
  private facing:Facing='front';
  private outside:boolean;
  private outdoorTargets:Target[];
  private campaign:Campaign;
  private save:Save;
  private cameraPose?: {x:number;y:number;zoom:number};
  private lastRoom='';
  area='';
  near?:Target;
  constructor(scene:Phaser.Scene,save:Save,campaign:Campaign,drawOffice?:typeof import('./officeArt.ts').officeArt,outdoorTargets:Target[]=[]){
    this.save=save;this.campaign=campaign;this.outdoorTargets=outdoorTargets;
    this.outside=save.map==='street';
    this.layer=scene.add.container(0,0);
    this.blocks=this.outside?[...streetBlocks]:drawOffice!(scene,this.layer,campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
    if(this.outside){
      this.scenery=city(scene,this.layer);
      for(const target of outdoorTargets)if(target.person){
        this.npcs.push(sprite(scene,this.layer,target.x,target.y,target.person,.78,campaign.character(target.person)));
        this.blocks.push({x:target.x-8,y:target.y-7,w:16,h:10});
        const label=scene.add.text(target.x,target.y-46,'!',{fontFamily:fonts.ui,fontSize:'14px',color:'#ffe1a0',stroke:'#322441',strokeThickness:3}).setOrigin(.5);
        this.layer.add(label);this.relevant.push(label);
      }
    }
    else {
      if(campaign.maps.roomNames&&!campaign.maps.theme)officeLighting(scene,this.layer);
      if(campaign.maps.theme==='technology'||campaign.maps.theme==='signals')this.scenery=serverLights(scene,this.layer);
      if(campaign.maps.theme==='industrial'){
        const belt=scene.add.graphics();
        this.layer.add(belt);
        let last=-1;
        this.scenery=time=>{
          const tick=Math.floor(time/140)%9;
          if(tick===last)return;
          last=tick;
          belt.clear().fillStyle(0x273c50).fillRect(712,446,75,9);
          for(let index=0;index<7;index++)belt.fillStyle(0xe8b36f).fillRect(712+index*10+tick,447,4,6);
        };
      }
      const art=scene.add.graphics().fillStyle(0x594250).fillRect(99,512,44,11).fillStyle(0xd1a779).fillRect(103,513,36,7);
      this.layer.add(art);
      for(const t of campaign.targets) if(t.person){
        const actor=sprite(scene,this.layer,t.x,t.y,t.person,.74,campaign.character(t.person));
        this.npcs.push(actor);
        if(campaign.maps.theme)this.themedActors.push({target:t,actor});
        this.blocks.push({x:t.x-8,y:t.y-7,w:16,h:10});
      }
      this.relevant=campaign.targets.map(t=>{
        const ping=scene.add.text(t.x,t.y-(t.person?38:19),'!',{fontFamily:fonts.ui,fontSize:'11px',fontStyle:'bold',color:'#ffdc8b',stroke:'#332742',strokeThickness:3}).setOrigin(.5);
        this.layer.add(ping);
        return ping;
      });
    }
    this.player=sprite(scene,this.layer,save.x,save.y,save.avatar,.79,undefined,save.appearance);
    this.setSave(save);
    this.marker=scene.add.text(0,0,'!',{fontFamily:fonts.ui,fontSize:'10px',color:'#facc15',stroke:'#342b41',strokeThickness:3}).setOrigin(.5);
    this.layer.add(this.marker);
    this.camera();
  }
  setSave(s:Save){
    this.save=s;
    for(const {target,actor} of this.themedActors)actor.body.setVisible(this.campaign.active(target,s));
  }
  frame(camera:Phaser.Cameras.Scene2D.Camera,mode:LayoutMode,delta?:number){
    if(mode==='desktop'){
      camera.setZoom(1).setScroll(0,0);
      this.cameraPose=undefined;
      this.camera();
      return;
    }
    const p=this.player.body;
    const target=worldFrame(mode,camera.width,camera.height,this.outside?street.width:width,this.outside?street.height:height,p.x,p.y);
    const current=this.cameraPose;
    const mix=current&&delta!==undefined&&current.zoom===target.zoom?1-Math.exp(-delta/layouts[mode].follow):1;
    const x=current?current.x+(target.x-current.x)*mix:target.x;
    const y=current?current.y+(target.y-current.y)*mix:target.y;
    this.cameraPose={x,y,zoom:target.zoom};
    this.layer.setPosition(0,0);
    camera.setZoom(target.zoom).setScroll(
      Math.round((x-camera.width/2)*target.zoom)/target.zoom,
      Math.round((y-camera.height/2)*target.zoom)/target.zoom
    );
  }
  private camera(){
    const p=this.player.body;
    const maxX=(this.outside?street.width:width)-480;
    const maxY=(this.outside?street.height:height)-320;
    this.layer.setPosition(-Math.round(Math.min(maxX,Math.max(0,p.x-240))),-Math.round(Math.min(maxY,Math.max(0,p.y-152))));
  }
  update(t:number,delta:number,dx:number,dy:number,moved:(x:number,y:number)=>void){
    this.animate(t);
    this.npcs.forEach((npc,index)=>npc.pose('front',0,(t+index*613)%3700<100));
    const p=this.player.body;
    const limitX=this.outside?street.width-10:width-16;
    const closedDoor=!this.outside&&!this.campaign.interviewOpen(this.save)?interviewDoor:undefined;
    const valid=(x:number,y:number)=>canOccupy(x,y,limitX,this.outside?209:29,this.outside?324:529,this.blocks,closedDoor);
    if(dx||dy){
      this.facing=dx>0?'right':dx<0?'left':dy<0?'back':'front';
      const next=walk(p,delta,dx,dy,valid);
      if(next.x!==p.x||next.y!==p.y){
        p.setPosition(next.x,next.y);
        moved(next.x,next.y);
      }
    }
    this.player.pose(this.facing,dx||dy?[0,2,0,-2][Math.floor(t/95)%4]:0,t%4000<100);
    const distance=(target:Target)=>Math.hypot(p.x-target.x,p.y-target.y);
    const close=(target:Target,d:number)=>distance(target)<d;
    this.near=this.outside?(this.outdoorTargets.length?this.outdoorTargets.find(target=>close(target,42)):(close(entrance,38)?entrance:undefined)):
      ((!this.campaign.maps.theme&&close(exit,22)?exit:undefined)??this.campaign.targets.filter(t=>this.campaign.active(t,this.save)&&close(t,t.doc?35:55)).sort((a,b)=>distance(a)-distance(b))[0]);
    if(this.outdoorTargets.length)this.relevant.forEach((mark,index)=>mark.setVisible(this.near!==this.outdoorTargets[index]).setAlpha(.68+Math.sin(t/230)*.32));
    const focus=this.near;
    this.marker.setVisible(!!focus);
    if(focus) this.marker.setPosition(focus.x,focus.y-(focus.person?44:focus.doc?24:15)+Math.round(Math.sin(t/130)*2));
    if(!this.outside){
      const mission=this.campaign.mission(this.save);
      this.relevant.forEach((e,i)=>{
        const target=this.campaign.targets[i];
        const active=this.campaign.active(target,this.save)&&(target.doc?!!mission?.items?.includes(target.doc)&&!this.save.evidence.includes(target.doc):!!target.only||!!target.person&&target.person===mission?.npc);
        e.setVisible(active&&focus!==target);
        e.setAlpha(.72+Math.sin(t/330)*.28);
      });
    }
    const found=rooms.find(r=>p.x>=r.x&&p.x<r.x+210&&p.y>=r.y&&p.y<r.y+210);
    const room=this.outside?this.campaign.city+' · Calle del estudio':
      found?(this.campaign.maps.roomNames?.[found.type]??found.name):'Pasillo central';
    if(room!==this.lastRoom){this.lastRoom=room;this.area=room;}
  }
  animate(t:number){this.scenery?.(t);}
  destroy(){this.layer.destroy();}
}

function serverLights(scene:Phaser.Scene,layer:Phaser.GameObjects.Container){
  const lights=scene.add.graphics();
  layer.add(lights);
  const archive=rooms.find(room=>room.type==='archive')!;
  let frame=-1;
  return (time:number)=>{
    const tick=Math.floor(time/320);
    if(tick===frame)return;
    frame=tick;
    lights.clear();
    for(let rack=0;rack<5;rack++)for(let slot=0;slot<4;slot++){
      const active=(tick+rack*2+slot)%6!==0;
      lights.fillStyle(active?0x85f5d9:0x426383).fillRect(archive.x+24+rack*27,archive.y+37+slot*8,2,2);
    }
  };
}

function officeLighting(scene:Phaser.Scene,layer:Phaser.GameObjects.Container){
  const art=scene.add.graphics();
  layer.add(art);
  for(const {x,y,top} of rooms){
    const glass=top?y+10:y+193;
    art.fillStyle(0x243756).fillRect(x+67,glass,76,6);
    art.fillStyle(0xddca98).fillRect(x+104,glass-1,3,8);
    art.fillStyle(0xeec386,.24).fillRect(x+67,glass+(top?36:-28),76,4);
    art.fillStyle(0xd49b63,.12).fillRect(x+75,glass+(top?40:-24),62,7);
    art.fillStyle(0x3b3044).fillRect(x+30,top?y+22:y+16,14,4);
    art.fillStyle(0xffcd89).fillRect(x+34,top?y+26:y+20,6,4);
  }
}
