import { fonts, palette } from '../design.ts';
import type Phaser from 'phaser';
import type { Setting } from './campaign.ts';
import type { Target } from './floor.ts';
import { height, width, rooms } from './floor.ts';

export type Block = {x:number;y:number;w:number;h:number};
export function officeArt(scene:Phaser.Scene,layer:Phaser.GameObjects.Container,targets:Target[],roomNames?:Record<string,string>,theme?:Setting) {
    const dental=theme==='dental';
    const clinic=theme==='clinic'||dental;
    const quantum=theme==='signals';
    const terra=theme==='terra';
    const mining=theme==='mining';
    const tech=theme==='technology'||quantum;
    const press=theme==='newsroom';
    const counseling=theme==='counseling';
    const economics=theme==='economics';
    const architecture=theme==='architecture';
    const civil=theme==='civil';
    const mechanical=theme==='mechanical';
    const industrial=theme==='industrial'||mechanical;
    const aurora=theme==='aurora';
    const hotel=theme==='hotel';
    const logistics=theme==='logistics';
    const trade=theme==='trade'||logistics;
    const school=theme==='school';
    const community=theme==='community';
    const nutrition=theme==='nutrition';
    const graphic=theme==='graphic';
    const prisma=theme==='prisma'||graphic;
    const corporate=hotel||theme==='corporate'||economics||aurora||trade;
    const blocks:Block[]=[];
    const gameArt = scene.add.graphics(); layer.add(gameArt);
    const fill = (x:number,y:number,w:number,h:number,c:number,a=1) =>
      gameArt.fillStyle(c,a).fillRect(x,y,w,h);
    const box = (x:number,y:number,w:number,h:number) => blocks.push({x,y,w,h});
    function table(x: number,y: number,w: number,h: number, computer = false) {
      fill(x+3,y+5,w,h+9,clinic?0x315b72:0x211911,.36); fill(x,y,w,h+7,clinic?0x638da6:0x6e465b);
      fill(x,y,w,h,clinic?0x719eb0:0x75472c); fill(x+3,y+3,w-6,h-6,clinic?0xd8eded:0x9b6844); fill(x+4,y+4,w-8,2,clinic?0xffffff:0xc18a57);
      if(tech){
        fill(x,y,w,h+7,0x262452);fill(x+3,y+3,w-6,h-5,0x5f69a9);fill(x+4,y+4,w-8,2,0xa3aefa);
      }
      if(press){
        fill(x,y,w,h+7,0x544266);fill(x+3,y+3,w-6,h-4,0xc18451);fill(x+4,y+4,w-8,2,0xf8ca7d);
        fill(x+w-20,y+8,13,9,0xffecc9);fill(x+w-17,y+11,8,1,0x74647c);
      }
      if(corporate){
        fill(x,y,w,h+7,0x21364d);fill(x+3,y+3,w-6,h-4,0x548576);fill(x+5,y+4,w-10,2,0xd7bc75);
        fill(x+w-22,y+8,14,12,0xf4edda);fill(x+w-19,y+11,8,1,0x638a82);fill(x+w-19,y+15,8,1,0x638a82);
      }
      if(architecture){
        fill(x,y,w,h+7,0x945344);fill(x+3,y+3,w-6,h-5,0xe1b985);
        fill(x+5,y+4,w-10,2,0xffe4b0);
      }
      for(let i=0;i<4;i++) fill(x+6,y+9+i*5,w-12,1,0x57361f,.23);
      box(x,y,w,h+6);
      if(computer) {
        fill(x+10,y+7,25,15,0x242e2d); fill(x+12,y+9,21,10,tech?(x%3?0x7b68d8:0x4088d8):0x6bc3b4);
        if(tech)fill(x+14,y+12,16,2,0x7ef4ea);
        if(architecture){
          fill(x+14,y+10,17,8,0x284f59);
          fill(x+16,y+13,12,5,0xe5ba86);fill(x+20,y+11,8,3,0xffdeb0);fill(x+20,y+15,6,2,0x284f59);
        }
        if(corporate)for(let i=0;i<3;i++){
          fill(x+13,y+10+i*3,18,1,0xdce9ce);fill(x+15+i*6,y+9,1,10,0x3d7575);
        }
        fill(x+21,y+22,5,3,0x30322d); fill(x+12,y+27,21,4,0xbaae8d);
        fill(x+w-27,y+10,15,12,0xe9d5a7); fill(x+w-24,y+13,9,1,0x917951);
      }
    }
    function shelf(x: number,y: number,w: number) {
      if(clinic){
        fill(x,y,w,43,0x4f788e);fill(x+3,y+4,w-6,35,0x96c4c9);
        for(let i=6;i<w-10;i+=18)for(const row of [8,24]){
          fill(x+i,y+row,14,13,0xd5eee5);fill(x+i+4,y+row+5,6,2,0x527f93);
        }
        box(x,y,w,43);return;
      }
      if(logistics){
        fill(x,y,w,43,0x263748);
        for(const row of [4,23]){
          fill(x+3,y+row,w-6,16,0x516577);
          for(let i=5;i<w-14;i+=16){
            const shade=(i+row)%3===0?0xbc713b:0xd99a60;
            fill(x+i,y+row+2,13,12,shade);
            fill(x+i+5,y+row+2,3,12,0xffc775);
            fill(x+i+1,y+row+8,5,3,0xffefd4);
          }
          fill(x+1,y+row+14,w-2,2,0xf0a850);
        }
        box(x,y,w,43);return;
      }
      fill(x,y,w,43,0x503629); fill(x+3,y+3,w-6,33,0x693f2a); fill(x+3,y+19,w-6,3,0xb07c50); fill(x,y+37,w,5,0xa36943);
      const palette = [0x8d5147,0xd1aa65,0x638275,0x687e95,0xbe8e68];
      for(let row=0;row<2;row++) for(let i=0;i<(w-10)/8;i++) {
        const h = 8+(i*7+row)%5;
        fill(x+5+i*8,y+17+row*17-h,6,h,palette[(i+row*2)%palette.length]);
      }
      box(x,y,w,43);
    }
    function plant(x: number,y: number) {
      fill(x+3,y+14,14,10,0xa96345); fill(x+1,y+12,18,4,0xc28155);
      fill(x+5,y+3,10,11,0x345a46); fill(x,y+5,8,6,0x63cf77); fill(x+11,y+2,9,7,0x438864); fill(x+7,y,6,7,0xa5ca73);
      box(x,y+8,20,17);
    }
    function seat(x:number,y:number,w=25) {
      if(counseling){
        fill(x+1,y+4,w,18,0x62536f,.36);fill(x,y,w,20,0x716287);
        fill(x+3,y+2,w-6,8,0xb4a1ca);fill(x+4,y+11,w-8,6,0x9681b1);
        fill(x,y+7,4,11,0xd1bcde);fill(x+w-4,y+7,4,11,0xd1bcde);
        box(x,y,w,20);return;
      }
      fill(x+2,y+4,w,20,0x32291e,.35); fill(x,y,w,20,0x344d40);
      fill(x+3,y+3,w-6,11,0x647c62); fill(x+2,y+17,w-4,3,0x263b30); box(x,y,w,20);
    }
    function examBed(x:number,y:number,w:number,h:number){
      fill(x+4,y+8,w,h,0x355d7c,.32);
      fill(x,y,w,h+6,0x5d93a3);fill(x+2,y+2,w-4,h-4,0xeaf7f6);
      fill(x+22,y+3,w-25,h-6,0x83cac4);fill(x+5,y+5,14,h-10,0xffffff);
      fill(x+3,y+h,w-6,3,0x7ab5bb);box(x,y,w,h+6);
    }


      fill(0,0,width,height,palette.deep);
      fill(15,226,866,102,clinic?0x789eb1:0x4e7d9d);
      if(logistics)for(let x=25;x<865;x+=23){fill(x,280,12,3,0xf0aa59);fill(x,299,12,3,0xf0aa59);}
      if(hotel){
        for(let x=42;x<860;x+=24){
          const drop=(x%48===18)?5:0;
          fill(x,245+drop,12,2,0xffe0a1);fill(x+1,247+drop,9,7,x%48===18?0xdf776c:0x65cab5);fill(x+3,254+drop,5,2,0xffe0a1);
        }
        fill(430,263,34,24,0x3c667b);fill(434,266,26,18,0x5ccabb);
        fill(443,272,8,8,0xe6f4ef);fill(445,266,4,12,0xe6f4ef);
      }
      for(let x=15;x<881;x+=30) for(let y=226;y<328;y+=20) {
        fill(x,y,28,18,((x+y)%4===1)?0x66808b:0x55737f);
        fill(x,y,28,1,0x9c9b7e,.28);
      }
      fill(15,268,866,19,0x334b57,.6);
      fill(15,267,866,1,0xc5b387,.35); fill(15,287,866,1,0xc5b387,.35);
      for(const room of rooms) {
        const {x,y,top,type} = room;
        const wallY = top ? y+202 : y;
        fill(x,y,210,210,architecture?(top?0xe3bb91:0xdba781):corporate?(top?0x82a692:0x8cae9c):counseling?(top?0xd9c4aa:0xe3d4b1):press?(top?0xcfa16d:0xe3bc80):tech?(top?0x5563a1:0x6571ac):clinic?(top?0xa9d5df:0xc2e4da):room.color);
        if(civil)fill(x,y,210,210,top?0xa9acaa:0xc1bba4);
        if(industrial)fill(x,y,210,210,top?0x9b9ca2:0xb0a697);
        if(quantum)fill(x,y,210,210,top?0x55618d:0x675b8e);
        if(terra)fill(x,y,210,210,top?0xc4b68b:0xaac4a0);
        if(mining)fill(x,y,210,210,top?0xa68e78:0xb8a381);
        if(graphic){
          fill(x+44,y+38,47,24,0x563f73);fill(x+47,y+41,41,18,0xffe9b9);
          fill(x+51,y+46,10,9,0x69ccb8);fill(x+64,y+44,8,12,0xeb806e);fill(x+75,y+49,10,6,0x4d7be1);
        }
        if(prisma){
          fill(x,y,210,210,top?0xa496c0:0xd6a18f);
          fill(x+146,y+34,43,26,0x503669);fill(x+149,y+37,37,20,0xffe4a0);
          const colors=[0xc0458c,0xf0a151,0x5079c8,0x805eb7];
          for(let i=0;i<4;i++)fill(x+151+i*8,y+40+i%2*3,6,10,colors[i]);
          fill(x+153,y+92,23,12,0x283856);fill(x+156,y+95,8,6,0x8ab4d1);
          fill(x+180,y+89,5,13,0xf3c861);fill(x+187,y+91,6,11,0x9f438c);
        }
        if(dental){
          fill(x+136,y+33,56,28,0x7189a7);fill(x+139,y+36,50,22,0xe9f4df);
          for(let i=0;i<5;i++){
            const px=x+144+i*8;
            fill(px,y+42+i%2*2,6,6,0xa485b1);
            fill(px+1,y+43+i%2*2,4,4,0xffefcd);
          }
          fill(x+144,y+82,35,11,0x70a8b7);fill(x+150,y+76,14,9,0x89bcc2);
          fill(x+157,y+92,8,6,0x7588a7);fill(x+185,y+66,4,20,0x7988a6);
          fill(x+173,y+66,15,5,0xfbf0ca);
        }
        if(nutrition){
          fill(x,y,210,210,top?0xd6dca6:0xf0cd9d);
          const produce=[0xf1ac51,0xc97563,0x69a76b,0x4ca7a0,0xeac361];
          fill(x+137,y+32,55,28,0x49756c);fill(x+140,y+35,49,22,0xffeec3);
          for(let i=0;i<5;i++)fill(x+143+i*9,y+41+(i%2)*3,6,7,produce[i]);
          if(type==='library'||type==='interview'||type==='negotiation'){
            fill(x+140,y+77,47,16,0x8d6249);fill(x+143,y+78,41,6,0xeac886);
            for(let i=0;i<5;i++){
              fill(x+143+i*8,y+74,6,7,produce[i]);fill(x+145+i*8,y+72,2,2,0x4f814a);
            }
          }
        }
        if(community){
          fill(x,y,210,210,top?0xcdd5af:0xe0c89c);
          fill(x+137,y+33,58,29,0x286458);fill(x+140,y+36,52,23,0xffe6ae);
          for(let i=0;i<4;i++){
            fill(x+143+i*12,y+39,9,15,i%2?0x92c1d1:0xf3c066);
            fill(x+145+i*12,y+42,5,6,i%2?0xb77360:0x428e7b);
            fill(x+145+i*12,y+50,5,1,0x536b71);
          }
          fill(x+156,y+86,27,13,0x9e5b4e);fill(x+158,y+87,23,4,0xe7b26d);
          fill(x+178,y+80,7,7,0x317965);fill(x+181,y+76,6,7,0x54965f);
          if(type==='negotiation'){
            fill(x+34,y+108,65,18,0x9d614e);fill(x+38,y+110,57,9,0xeac084);
            fill(x+50,y+112,8,5,0xffefd0);fill(x+72,y+112,9,5,0x83c4be);
          }
        }
        if(school){
          fill(x,y,210,210,top?0xc4c9a1:0xd6bd8f);
          fill(x+141,y+34,55,26,0x735749);fill(x+144,y+37,49,20,0x40756b);
          fill(x+151,y+42,25,2,0xffe8b3);fill(x+151,y+49,33,2,0xffe8b3);
          for(let i=0;i<4;i++){
            fill(x+145+i*10,y+81+i%2*4,8,12,0xd18a54);
            fill(x+147+i*10,y+83+i%2*4,4,6,i%2?0x577f9c:0xf8dea6);
          }
          if(type==='negotiation')for(let j=0;j<3;j++){
            fill(x+37+j*49,y+113,31,11,0x9e694a);fill(x+40+j*49,y+113,25,6,0xe9bd82);
          }
        }
        if(trade){
          fill(x,y,210,210,top?0x86aab5:0xb8b5a0);
          fill(x+135,y+34,47,23,0x284565);fill(x+138,y+37,41,17,0x5fa6b2);
          for(let n=0;n<5;n++)fill(x+143+n*6,y+40+n%2*3,5,6,0xd7c593);
          fill(x+144,y+88,31,10,0xd5874e);fill(x+147,y+91,25,2,0x986549);
        }
        if(aurora){
          fill(x,y,210,210,top?0x8ea59c:0xbbad8b);
          fill(x+137,y+31,45,23,0x263752);fill(x+140,y+34,39,17,0xefdab1);
          for(let i=0;i<3;i++)fill(x+143+i*12,y+37,8,7,i%2?0x528e76:0xaf835d);
          fill(x+152,y+60,33,8,0x956542);fill(x+160,y+56,12,6,0xdfb665);
        }
        for(let row=0;row<26;row++) {
          fill(x+4,y+row*8,202,1,0x38281c,.17);
          for(let col=0;col<4;col++) fill(x+8+col*49+(row%2)*11,y+row*8+1,1,7,0x31251a,.16);
        }
        fill(x,y,6,210,0x382f25); fill(x+204,y,6,210,0x382f25);
        box(x,y,6,210); box(x+204,y,6,210);
        const opposite = top ? y : y+202;
        fill(x,opposite,210,8,0x4e3f31); box(x,opposite,210,8);
        for(const [sx,sw] of [[x,81],[x+129,81]]) {
          fill(sx,wallY,sw,8,0x4e3f31); fill(sx,wallY,sw,2,0x8f7154); box(sx,wallY,sw,8);
        }
        fill(x+81,wallY,48,8,0xd2a878); fill(x+81,wallY,3,8,0x6b4732); fill(x+126,wallY,3,8,0x6b4732);
        const windowY=top ? y+8 : y+191;
        fill(x+64,windowY,82,10,0x4b4437); fill(x+67,windowY+2,76,6,0x99b8b3); fill(x+104,windowY+1,3,8,0xddca98);
        if(architecture){
          fill(x+41,windowY,128,13,0x345055);
          for(let i=0;i<4;i++)fill(x+44+i*31,windowY+2,28,8,0xa3c4b2);
        }
        plant(x+172,top?y+30:y+50);
        const rugY = top ? y+143 : y+120;
        const textile=architecture?(top?0x335860:0x788150):corporate?0x2b7564:counseling?(top?0x9bb48e:0xb2a0c6):press?0x547fb0:tech?0x7873ca:clinic?0x62acb5:type==='valeria'||type==='interview'?0x8777c4:0x328f71;
        fill(x+49,rugY+3,112,40,0x31414b,.4);
        fill(x+51,rugY,108,40,0x484466,.88); fill(x+54,rugY+3,102,34,textile,.9);
        fill(x+57,rugY+5,96,1,0xffe0b0,.42);fill(x+57,rugY+34,96,1,0xffe0b0,.42);
        for(let j=0;j<9;j++)fill(x+61+j*10,rugY+18,3,3,0xffe0b0,.23);
        for(let ray=0;ray<4;ray++)fill(x+69+ray*5,top?windowY+11+ray*5:windowY-23+ray*4,70-ray*10,6,0xffdfaa,.12);
        fill(x+153,y+35,11,11,0x5f465f);fill(x+155,y+37,7,7,0xf8dcaa);
        fill(x+158,y+38,1,4,0x754c58);fill(x+158,y+41,3,1,0x754c58);
        if(type==='library') { shelf(x+21,y+29,136); shelf(x+18,y+68,68); table(x+51,y+119,75,22); }
        if(type==='archive') {
          if(tech){
            for(let i=0;i<5;i++){
              const rack=x+18+i*27;
              fill(rack,y+30,24,43,0x25284d);fill(rack+2,y+33,20,36,0x3c467b);
              for(let j=0;j<4;j++){
                fill(rack+4,y+36+j*8,16,5,0x131e3c);fill(rack+11,y+37+j*8,7,1,0x617cbc);
              }
              fill(rack+5,y+72,14,2,0x55c4d6);
              fill(rack+18,y+74,2,7,0x27274f);fill(rack+5,y+79,14,2,0x27274f);
            }
            box(x+18,y+30,139,43);
          }else shelf(x+18,y+30,139);
          table(x+20,y+91,166,28,tech);
          for(const t of targets.filter(item=>item.doc&&item.x>=x&&item.x<x+210)) {
            fill(t.x-7,y+99,14,12,0xead2a0); fill(t.x-4,y+102,8,1,0x8b7350); fill(t.x-4,y+105,7,1,0x8b7350);
          }
        }
        if(type==='junior'||type==='valeria') { shelf(x+18,y+32,63); table(x+52,y+84,108,35,true); seat(x+94,y+64); }
        if(type==='junior'&&targets.some(t=>t.doc==='carta')){
          const letter=targets.find(t=>t.doc==='carta')!;
          fill(letter.x-8,letter.y-15,16,9,0xe9ce9e);
          fill(letter.x-8,letter.y-15,16,2,0xffeac6);fill(letter.x-1,letter.y-11,3,3,0xb04d68);
        }
        if(type==='reception') { table(x+28,y+60,102,37,true); seat(x+154,y+141); }
        if(type==='waiting') {
          if(architecture){table(x+22,y+54,104,25);table(x+22,y+137,104,29,true);table(x+25,y+103,43,23);}
          else {seat(x+22,y+54,104);seat(x+22,y+137,104);table(x+25,y+103,43,23);}
        }
        if(type==='interview') { if(clinic)examBed(x+36,y+126,130,32);else table(x+36,y+126,130,32,tech||press); seat(x+133,y+73); }
        if(type==='negotiation') { if(clinic)examBed(x+47,y+124,116,37);else table(x+47,y+124,116,37,tech||press||corporate||civil||industrial); seat(x+42,y+82); seat(x+128,y+82); }
        if(mechanical&&(type==='waiting'||type==='archive'||type==='negotiation')){
          fill(x+70,y+33,64,30,0x263d58);fill(x+74,y+38,56,21,0x5382a3);
          fill(x+82,y+42,15,13,0xdce7ec);fill(x+86,y+45,7,7,0x426785);
          fill(x+96,y+48,25,3,0xe4af66);
          fill(x+145,y+109,21,7,0xc9d4d9);fill(x+150,y+106,11,13,0x708495);
        }
        if(industrial){
          const by=top?y+83:y+62;
          fill(x+158,by,40,19,0x293f58);fill(x+161,by+3,34,10,0xc7d1cf);
          fill(x+159,by+17,38,3,0xf1af50);
          for(let i=0;i<4;i++)fill(x+159+i*10,by+17,3,3,0x425068);
          if(type==='archive')for(let i=0;i<4;i++){
            fill(x+32+i*28,y+98,21,15,0xb9824f);fill(x+35+i*28,y+100,15,3,0xe9ba75);
            fill(x+30+i*28,y+114,25,3,0x675b57);
          }
          if(type==='interview'||type==='negotiation'){
            fill(x+79,y+30,54,21,0x2b3d5d);fill(x+82,y+33,48,15,0x536f89);
            for(let i=0;i<5;i++)fill(x+87+i*8,y+45-i%3*3,4,3+i%3*3,0xf4b968);
            fill(x+154,y+103,42,12,0x3d4d63);fill(x+158,y+105,34,5,0x8292a2);
            fill(x+176,y+86,6,19,0xeaa34c);fill(x+165,y+86,17,5,0xeaa34c);
          }
        }
        if(mining){
          fill(x+151,y+36,43,25,0x364e4b);fill(x+153,y+38,39,21,0xd9aa72);
          for(let i=0;i<3;i++)for(let j=0;j<9;j++)fill(x+160+i*10-j,y+42+j,j*2+1,1,i%2?0x786b53:0x8a694d);
          if(type==='archive'||type==='waiting'){
            fill(x+22,y+103,82,14,0x52554b);
            const shades=[0xe4e6dd,0xd9ad55,0xa8885a,0x925f57,0x41434c];
            for(let i=0;i<5;i++){fill(x+27+i*15,y+98,8,8,shades[i]);fill(x+28+i*15,y+108,6,3,0xe9cea0);}
          }
          if(type==='reception'){fill(x+143,y+92,13,8,0xd69e44);fill(x+141,y+99,17,2,0x724c37);}
        }
        if(terra){
          fill(x+72,y+35,54,22,0x315e61);fill(x+75,y+38,48,16,0x7cb89a);
          for(let i=0;i<12;i++)fill(x+77+i*3,y+43+(i%4)*2,4,3,0x4e91af);
          if(type==='waiting'||type==='archive'||type==='negotiation'){
            fill(x+148,y+85,37,15,0x659a9c);fill(x+150,y+87,33,10,0x94cee1);
            for(let i=0;i<4;i++){fill(x+152+i*7,y+91-i%2*3,4,3,0x397b71);fill(x+149+i*8,y+105,5,7,0xdde5a5);}
            fill(x+21,y+85,17,10,0x376675);fill(x+26,y+83,4,7,0x253b54);
          }
        }
        if(quantum&&(type==='archive'||type==='waiting'||type==='negotiation')){
          const px=x+151,py=top?y+84:y+69;
          fill(px,py,44,23,0x20354e);fill(px+3,py+3,38,13,0x315279);
          for(let i=0;i<9;i++)fill(px+4+i*4,py+9+(i%3===1?-4:2),4,2,0x8bf7e9);
          fill(px+7,py+18,8,2,0xd99aff);fill(px+30,py+18,4,2,0xa9ef95);
          fill(px-12,py+19,8,6,0x357974);fill(px-10,py+20,3,3,0xe1ed9c);
        }
        if(civil){
          const py=top?y+83:y+63;
          fill(x+156,py,41,24,0x213b58);fill(x+159,py+3,35,18,0xd7e4de);
          fill(x+163,py+13,27,2,0x496a81);fill(x+169,py+8,2,10,0x496a81);fill(x+182,py+8,2,10,0x496a81);
          fill(x+156,py+30,13,5,0xf0b83c);fill(x+154,py+34,17,2,0xb97a29);
          fill(x+177,py+29,10,12,0xe08e38);fill(x+177,py+34,10,2,0xf7efc1);
          if(type==='archive'){
            for(let i=0;i<3;i++){
              fill(x+121+i*12,y+101,8,9,0x8d959b);fill(x+121+i*12,y+101,8,2,0xc6cac7);
              fill(x+117,y+114+i*3,43,1,0x35475d);
            }
          }
          if(type==='reception'){
            fill(x+143,y+95,7,7,0xe4943e);fill(x+145,y+91,3,4,0xffd278);fill(x+141,y+102,11,2,0x39465d);
          }
          if(type==='negotiation'){
            fill(x+114,y+132,41,16,0xe6e9de);fill(x+118,y+136,32,2,0x5d798a);
            fill(x+123,y+138,3,8,0x647f8b);fill(x+142,y+138,3,8,0x647f8b);
          }
        }
        if(architecture){
          if(type==='reception'||type==='waiting'||type==='negotiation'){
            const mx=x+(type==='waiting'?34:type==='negotiation'?60:68);
            const my=y+(type==='waiting'?55:type==='negotiation'?125:61);
            fill(mx,my+13,47,9,0x68754b);fill(mx+3,my+11,40,8,0xb3a068);
            fill(mx+7,my+3,10,15,0x9e594b);fill(mx+17,my+1,22,5,0xe9c18a);
            fill(mx+31,my+4,8,14,0xbc7156);fill(mx+18,my+8,12,7,0x5f7550);
            fill(mx+20,my+9,7,4,0xf2d5a3);fill(mx+9,my+7,6,2,0xf8d5a3);
            fill(mx+33,my+8,4,2,0xf8d5a3);
          }
          const bx=x+112,by=y+(top?30:36);
          fill(bx,by,51,23,0x325257);fill(bx+3,by+3,45,17,0xffebc2);
          fill(bx+7,by+6,16,10,0x7d8959);fill(bx+25,by+11,18,2,0x9c5c4a);
          fill(bx+16,by+7,2,11,0xeee0b8);fill(bx+30,by+6,2,11,0x547e7d);
          if(type==='archive'||type==='waiting'){
            const px=x+(type==='archive'?35:30),py=y+(type==='archive'?96:107);
            fill(px,py,27,13,0xffedc0);fill(px+4,py+3,17,7,0x547c84);fill(px+7,py+5,10,3,0xffedc0);
            fill(px+29,py+1,7,12,0xe9dabe);fill(px+30,py+2,5,2,0x7d6252);
            fill(px+4,py+14,28,2,0x988257);fill(px+25,py+8,2,6,0x988257);
          }
          if(type==='library'){
            [0xa25c49,0xe2bb85,0x77814e,0x325257].forEach((color,i)=>fill(x+58+i*15,y+124,13,12,color));
          }
        }
        if(corporate){
          if(type==='reception'){
            fill(x+75,y+30,72,21,0x244255);
            for(let i=0;i<3;i++)fill(x+81+i*6,y+36-i*2,4,7+i*2,0xe5c777);
            layer.add(scene.add.text(x+103,y+34,economics?'INSTITUTO':'MERIDIAN',{fontFamily:fonts.ui,fontSize:'8px',color:'#f8e4aa'}));
          }
          if(type==='archive'){
            for(let i=0;i<3;i++){
              fill(x+24+i*18,y+99,16,12,0xd2b063);fill(x+26+i*18,y+103,12,8,0xf3dfaa);
            }
            fill(x+103,y+96,29,18,0x41566b);fill(x+106,y+99,23,9,0xdce7e1);fill(x+111,y+109,14,4,0xffffff);
          }
          if(economics&&(type==='junior'||type==='waiting')){
            const py=top?y+32:y+33;
            fill(x+114,py,59,32,0x25485d);fill(x+117,py+3,53,26,0xf0deb5);
            for(let i=0;i<6;i++){
              fill(x+121+i*7,py+21-i*3,9,2,0x558676);
              fill(x+121+i*7,py+5+i*3,9,2,0xb58552);
            }
          }
          if(economics&&(type==='library'||type==='reception')){
            const py=top?y+85:y+113;
            fill(x+150,py,43,27,0xe9daab);fill(x+154,py+4,35,19,0x8ab396);
            for(let i=0;i<3;i++){
              fill(x+157+i*11,py+4,2,18,0xffe6b3);
              fill(x+154,py+7+i*5,35,2,0xffe6b3);
            }
            fill(x+169,py+11,7,6,0x466e80);
          }
          if(economics&&type==='waiting'){
            fill(x+28,y+108,33,16,0xffedc6);fill(x+31,y+111,27,2,0x2f5668);
            fill(x+32,y+115,10,6,0x64867b);fill(x+46,y+115,12,1,0x6a8b83);fill(x+46,y+118,12,1,0x6a8b83);
          }
          if(type==='negotiation'||type==='valeria'){
            const chartY=top?y+17:y+42;
            fill(x+74,chartY,62,31,0x214552);fill(x+78,chartY+4,54,23,0xe4e9d7);
            for(let i=0;i<5;i++)fill(x+83+i*9,chartY+23-i*3,5,3+i*3,i%2?0xc7974b:0x448d7d);
            const deskY=top?y+97:y+139;
            fill(x+98,deskY,13,11,0x233b51);fill(x+100,deskY+2,9,2,0x93c5b6);
            for(let i=0;i<3;i++)fill(x+100+i*3,deskY+6,2,2,0xf2dfb6);
          }
        }
        if(counseling){
          const artworkY=top?y+23:y+31;
          fill(x+112,artworkY,34,22,0x746077);fill(x+114,artworkY+2,30,18,0xffecc3);
          fill(x+118,artworkY+12,22,6,0x7fa08a);fill(x+124,artworkY+6,8,6,0xd6a36a);
          if(type==='interview'||type==='valeria'||type==='waiting'){
            fill(x+174,y+79,14,8,0xffd997);fill(x+180,y+87,2,12,0x7a5d63);
            fill(x+176,y+99,10,2,0x7a5d63);fill(x+166,y+86,32,16,0xffdc8a,.17);
          }
          if(type==='negotiation'||type==='junior'){
            const deskY=top?y+94:y+138;
            fill(x+68,deskY,17,12,0xf4e6c5);fill(x+71,deskY+4,10,1,0x9f78b6);
            fill(x+91,deskY+1,8,9,0x6f9a85);fill(x+92,deskY-3,1,7,0xc5877a);
            fill(x+95,deskY-4,1,8,0xeed184);fill(x+97,deskY-2,1,6,0x9a7cb2);
          }
          if(type==='interview'){
            const notebook=targets.find(target=>target.activity==='gallery');
            if(notebook){
              fill(notebook.x-11,notebook.y-13,22,14,0x79668a);
              fill(notebook.x-9,notebook.y-11,18,8,0xb9a4c8);
              fill(notebook.x-9,notebook.y-3,18,2,0xffeccc);
            }
          }
        }
        if(press){
          if(type==='reception'||type==='waiting'||type==='junior'){
            fill(x+96,y+(top?26:44),73,28,0xf8e7b8);
            for(let i=0;i<4;i++){
              const px=x+101+i*16,py=y+(top?31:49)+(i%2)*4;
              fill(px,py,13,15,0xffffff);fill(px+2,py+2,9,6,i%2?0xe79a6c:0x6c9fc3);fill(px+2,py+11,9,1,0x556385);
            }
          }
          if(type==='archive'||type==='reception'){
            const px=x+57,py=y+(top?106:78);
            for(let i=0;i<3;i++){fill(px+i*14,py,12,14,0xffefcd);fill(px+2+i*14,py+3,8,2,0x6d7da3);fill(px+2+i*14,py+8,8,1,0xc48f62);}
          }
          if(type==='negotiation'||type==='interview'){
            fill(x+79,y+49,54,30,0x373e65);fill(x+83,y+52,46,22,0x5f94c5);
            fill(x+86,y+56,39,2,0xece7cf);fill(x+86,y+67,29,2,0xffca79);
            fill(x+147,y+100,16,8,0x34415f);fill(x+151,y+102,6,4,0x74b5c3);
            fill(x+154,y+108,2,15,0x34415f);fill(x+148,y+121,14,2,0x34415f);
            fill(x+125,y+115,4,10,0x536186);fill(x+124,y+112,6,4,0x39435f);
          }
          if(type==='junior'){fill(x+130,y+132,13,7,0x475075);fill(x+133,y+134,7,2,0xf2b365);}
        }
        if(tech){
          if(type==='negotiation'||type==='interview'){
            fill(x+69,y+44,76,30,0x22264e);fill(x+72,y+47,70,23,0x213e76);
            fill(x+80,y+55,10,9,0x83ede5);fill(x+99,y+51,12,12,0x907eea);fill(x+122,y+58,13,8,0x8ec2ff);
            fill(x+90,y+58,9,2,0x78d9f5);fill(x+111,y+60,11,2,0x78d9f5);
            if(type==='negotiation'){
              const terminal=targets.find(target=>target.activity==='diagram');
              if(terminal){
                fill(terminal.x-16,terminal.y-22,32,17,0x272851);
                fill(terminal.x-13,terminal.y-19,26,10,0x64d9ef);
                fill(terminal.x-3,terminal.y-5,6,5,0x222d55);
              }
            }else{
              fill(x+163,y+88,16,11,0x262954);fill(x+165,y+86,4,5,0x9ea9e8);fill(x+174,y+91,2,2,0x81edd8);
            }
          }
          if(type==='waiting'){
            fill(x+156,y+57,23,38,0x303459);fill(x+159,y+61,14,16,0x99aaf1);fill(x+163,y+83,10,4,0x86e4ee);
          }
          if(type==='reception'){fill(x+83,y+86,11,6,0xf0ecff);fill(x+85,y+88,3,2,0x337ba9);}
          if(type==='junior'){
            fill(x+118,y+36,46,23,0xdfe5ff);fill(x+123,y+42,9,4,0x5a78b6);fill(x+134,y+50,8,4,0x6e75bc);fill(x+145,y+43,13,4,0x527bad);
          }
        }
        if(clinic){
          fill(x+20,top?y+12:y+24,25,13,0xf1faf8);fill(x+24,top?y+16:y+28,16,2,0x5e9fae);
          if(type==='valeria'||type==='interview'||type==='negotiation'){
            fill(x+180,y+100,18,13,0xeef8f3);fill(x+183,y+103,12,7,0x96ced5);
            fill(x+188,y+99,2,8,0x537b93);
            fill(x+121,y+92,7,2,0x32567a);fill(x+122,y+94,2,5,0x32567a);fill(x+123,y+99,7,2,0x32567a);
            fill(x+129,y+95,2,6,0x32567a);fill(x+131,y+95,3,3,0x32567a);
          }
          if(type==='negotiation'){
            fill(x+153,y+98,17,14,0x4f7e91);fill(x+155,y+100,13,8,0x234967);fill(x+157,y+104,9,1,0x7ce0c8);
          }
        }
        layer.add(scene.add.text(x+105,top?y+188:y+16,roomNames?.[type]??room.name,{fontFamily:fonts.ui,fontSize:'11px',color:'#fff0cc',backgroundColor:'#342b22',padding:{x:5,y:3}}).setOrigin(.5,0));
      }
      box(0,0,16,560); box(880,0,16,560);
    return blocks;
}
