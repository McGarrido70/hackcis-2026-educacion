import type { Person, Character } from './derecho.ts';
import type { Setting } from './campaign.ts';
import type Phaser from 'phaser';
import type { Node } from './derecho.ts';
import type { Avatar } from './state.ts';
import { sprite } from './sprites.ts';

export function cinematic(scene:Phaser.Scene, layer:Phaser.GameObjects.Container, node:Node, avatar:Avatar, companion:Person, character:(id:Person)=>Character, mobile?:()=>{width:number;height:number;artHeight:number},theme?:Setting) {
  const g=scene.add.graphics();
  layer.add(g);
  const r=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
  const q=(points:number[][],color:number)=>{
    g.fillStyle(color).beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath().fillPath();
  };
  const meeting=node.scene==='negotiation';
  const office=node.scene==='valeria';
  const clinic=theme==='clinic';
  const tech=theme==='technology';
  const press=theme==='newsroom';
  const counseling=theme==='counseling';
  const corporate=theme==='corporate'||theme==='economics';
  const wall=corporate?0x91af98:counseling?0xd9d2b6:press?0xe0b57c:tech?0x6373aa:clinic?0xc5e2e4:office?0x899b8b:meeting?0x9b8392:0xa59482;
  r(0,0,480,320,0x514c91);
  q([[0,0],[480,0],[480,139],[0,169]],wall);
  q([[0,166],[480,134],[480,320],[0,320]],tech?0x4d5487:clinic?0x83abb9:0x8a6965);
  q([[0,166],[480,134],[480,145],[0,179]],clinic?0x527b91:0x594b62);
  for(let x=-110;x<570;x+=36){
    q([[x,163-x*.065],[x+2,163-x*.065],[x*1.4-88,320],[x*1.4-90,320]],0x745967);
  }
  for(let y=186;y<320;y+=27) q([[0,y],[480,y-13],[480,y-12],[0,y+1]],0x795e66);
  q([[45,156],[273,142],[363,256],[32,275]],office?0x657a73:0x736377);
  q([[51,161],[270,146],[348,251],[41,266]],office?0x748d81:0x877586);
  r(34,31,146,79,0x594c63);r(39,36,136,66,0xa9b7be);r(43,40,128,58,0x8eabb4);
  for(let i=0;i<9;i++){
    const y=68+(i*11)%18;
    r(44+i*14,y,11,99-y,0x78859d);r(46+i*14,y+3,2,2,0xc3b0a4);
  }
  r(104,36,4,66,0xd9c0a4);r(39,68,136,3,0xd9c0a4);r(29,105,156,6,0xcaa991);
  q([[37,109],[177,109],[238,166],[90,173]],0xd7b597);
  r(390,44,62,97,0x524355);r(394,47,54,85,0x765562);
  for(let j=0;j<4;j++){
    r(394,65+j*18,54,3,0xb18475);
    for(let i=0;i<7;i++){
      const h=8+(i*11+j)%6;
      r(396+i*7,65+j*18-h,5,h,[0xc7ad83,0x788f88,0x996e80,0x9996ad][(i+j)%4]);
    }
  }
  r(210,46,35,31,0x645367);r(213,49,29,25,0xd6b89c);r(219,56,17,13,0x8d9293);
  r(87,142,17,18,0xb67970);r(83,139,24,5,0xcb9b82);r(91,120,10,19,0x597c73);r(83,123,12,8,0x789a81);r(99,116,11,12,0x6c9782);
  if(clinic){
    r(268,35,54,49,0xeaf7f5);r(292,43,6,20,0x499e9e);r(285,50,20,6,0x499e9e);
    r(277,71,36,3,0x8eb7ba);
    r(374,91,34,23,0x3b637e);r(377,94,28,17,0x1f3e59);r(381,101,19,2,0x86e5c2);
  }
  if(tech||press){
    r(219,41,89,55,0x283458);r(223,45,81,46,0x2e4b88);
    r(230,55,24,4,0x84f5e5);r(232,65,55,3,0x917ded);r(246,75,46,3,0x64bde3);
    if(node.remote){
      r(313,45,70,94,0x253353);r(317,49,62,83,0x3a5492);r(319,135,58,3,0x77e9de);
    }
  }
  if(counseling){
    r(235,36,72,40,0x9b83ae);r(239,40,64,32,0xf7e4bb);
    r(244,61,54,8,0x8ba98c);r(277,44,12,11,0xe4ac75);
    r(366,120,28,11,0xffd996);r(379,131,3,21,0x806478);
  }
  if(corporate){
    r(226,38,72,45,0x284957);r(230,42,64,37,0xe3ecd9);
    for(let i=0;i<6;i++)r(235+i*9,71-i*4,5,4+i*4,i%2?0xbc914c:0x518474);
  }
  const person=sprite(scene,layer,345,168,node.speaker,2.85,character(node.speaker));
  const guest=meeting?sprite(scene,layer,234,170,companion,1.8,character(companion)):undefined;
  const props=scene.add.graphics();
  layer.add(props);
  props.fillStyle(0x52404f).fillRect(182,164,13,37).fillRect(367,166,12,30);
  props.fillStyle(0x754d55).fillPoints([{x:167,y:158},{x:397,y:153},{x:385,y:173},{x:172,y:182}],true);
  props.fillStyle(clinic?0xd9efec:0xba8673).fillPoints([{x:167,y:155},{x:397,y:149},{x:386,y:165},{x:172,y:174}],true);
  props.fillStyle(0xedceb0).fillPoints([{x:266,y:152},{x:294,y:152},{x:301,y:159},{x:272,y:161}],true);
  props.fillStyle(0xa7827d).fillRect(276,155,14,1);
  const protagonist=sprite(scene,layer,107,249,avatar,3.8);
  protagonist.pose('back');
  return (t:number,reaction:boolean)=>{
    const blink = t%3500 < 110;
    person.pose('front',0,blink,reaction?'serena':node.expression,t%1600<420);
    if(mobile){
      const {width,height,artHeight}=mobile();
      const scale=Math.min(width/106,artHeight/41,Math.max(3.2,artHeight/65),4.8);
      g.setScale(width/480,height/320);
      const baseline=Math.min(artHeight+12,Math.max(scale*45+8,artHeight*.84));
      props.setScale(width/480,Math.max(.55,baseline/164));
      person.body.setScale(scale).setPosition(width*(meeting?.77:.72),baseline+Math.round(Math.sin(t/320)));
      protagonist.body.setScale(scale*1.17).setPosition(width*.24,baseline+scale*13+Math.round(Math.sin(t/460)));
      if(guest)guest.body.setScale(scale*.67).setPosition(width*.50,baseline+2);
    } else {
      person.body.y=168+Math.round(Math.sin(t/320));
      protagonist.body.y=249+Math.round(Math.sin(t/460));
    }
    if(guest) guest.pose('front',0,t%2900<95,'preocupado');
  };
}
