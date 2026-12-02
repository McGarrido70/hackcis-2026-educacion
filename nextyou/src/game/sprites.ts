import {drawAvatar,type Appearance} from '../orientador/appearance.ts';
import type Phaser from 'phaser';
import { sharedCharacter } from './derecho.ts';
import type { Person, Character } from './derecho.ts';

export type Facing = 'front' | 'back' | 'left' | 'right';
export function sprite(scene:Phaser.Scene, parent:Phaser.GameObjects.Container, x:number,y:number,id:Person,scale=1,p:Character=sharedCharacter(id),appearance?:Appearance) {
  const art=scene.add.graphics();
  const body=scene.add.container(x,y,[art]).setScale(scale);
  parent.add(body);
  let last='';

  const hex=(s:string)=>parseInt(s.slice(1),16);
  function pose(facing:Facing='front',step=0,blink=false,expression='serena',gesture=false) {
    const key=[facing,step,blink,expression,gesture].join(':');
    if(last===key) return;
    last=key;
    art.clear();
    const rect=(x:number,y:number,w:number,h:number,c:number)=>art.fillStyle(c).fillRect(x,y,w,h);
    const triangle=(x:number,y:number,x2:number,y2:number,x3:number,y3:number,c:number)=>art.fillStyle(c).fillTriangle(x,y,x2,y2,x3,y3);
    const jacket=hex(p.jacket), skin=hex(p.skin), hair=hex(p.hair);
    const side=facing==='left'||facing==='right';
    const back=facing==='back';
    art.fillStyle(0x182031,.24).fillEllipse(0,0,26,8);
    if(appearance){drawAvatar((x,y,w,h,color)=>rect(x,y,w,h,hex(color)),appearance,back,step);return;}
    rect(-9,-12+step,7,11,0x36364a);rect(2,-12-step,7,11,0x292c40);
    rect(-10,-4+step,8,4,0x24283c);rect(2,-4-step,8,4,0x24283c);
    if(id==='max'){rect(-10,-2+step,8,2,0xe8ddd0);rect(2,-2-step,8,2,0xe8ddd0);}
    triangle(-13,-15,-9,-25,0,-15,jacket);triangle(0,-15,9,-25,13,-15,jacket);
    rect(-9,-25,18,16,jacket);rect(-9,-11,18,2,0x343044);
    rect(-12,-20,4,9,skin);rect(9,gesture?-26:-21,4,gesture?12:10,skin);
    rect(-12,-22,4,6,jacket);rect(9,gesture?-21:-23,4,7,jacket);
    if(!back) {
      triangle(-5,-25,5,-25,0,-14,0xf2e8d3);
      if(id==='torres') { rect(-1,-23,2,7,0x874b59);rect(-2,-24,4,2,0x874b59); }
      if(id==='sol') rect(4,-17,3,3,0xffd77a);
    } else rect(0,-23,1,12,0x313142);
    rect(-4,-28,8,5,skin);rect(-9,-42,18,15,hair);rect(-7,-45,14,4,hair);
    rect(-8,-42,9,2,0x1e2232);
    if(back) {
      rect(-9,-40,18,p.long?16:13,hair);rect(-6,-40,8,2,0x514052);
      if(p.long) rect(-7,-28,14,6,hair);
    } else if(side) {
      const d=facing==='right'?1:-1;
      rect(d===1?-2:-8,-39,10,12,skin);rect(d===1?7:-9,-35,2,3,skin);
      rect(d===1?4:-6,-36,2,blink?1:2,0x272135);rect(d===1?5:-7,-30,3,1,0x8e4a48);
      if(p.long) rect(d===1?-9:5,-38,4,16,hair);
    } else {
      rect(-8,-39,16,11,skin);rect(-6,-29,12,2,skin);
      rect(-8,-40,7,3,hair);if(p.long){rect(-9,-39,3,13,hair);rect(7,-39,3,13,hair);}
      rect(-5,-36,2,blink?1:2,0x242132);rect(3,-36,2,blink?1:2,0x242132);
      if(expression!=='serena'){rect(-6,-38,4,1,hair);rect(2,-38,4,1,hair);}
      rect(-2,-31,4,expression==='preocupado'?2:1,0x8c4846);
      if(id==='torres'){rect(-7,-37,6,1,0x434455);rect(1,-37,6,1,0x434455);rect(-1,-36,2,1,0x434455);}
      if(id==='nico'){rect(-9,-43,18,3,0x356c76);rect(3,-41,8,2,0x356c76);}
    }
  }
  pose();
  return {body,pose};
}
