import type Phaser from 'phaser';

export const windFrameCount=36;
export const windRestFrame=windFrameCount;

// The masks are in portrait-local coordinates. Pixels outside them are copied exactly.
export function registerWindFrames(textures:Phaser.Textures.TextureManager,key:string,source:HTMLCanvasElement,iris:boolean){
  const {width,height}=source;
  const columns=8;
  const atlas=document.createElement('canvas');atlas.width=width*columns;atlas.height=height*Math.ceil((windFrameCount+1)/columns);
  const ctx=atlas.getContext('2d')!;
  const pixels=source.getContext('2d')!.getImageData(0,0,width,height);
  const ramp=(v:number)=>Math.max(0,Math.min(1,v));
  const tau=2*Math.PI;
  const ease=(v:number)=>{const n=ramp(v);return n*n*(3-2*n);};
  const tuft=(u:number,v:number,cx:number,cy:number,rx:number,ry:number)=>ease(1-((u-cx)/rx)**2-((v-cy)/ry)**2);
  const gust=(angle:number)=>.7*Math.sin(angle)+.23*Math.sin(angle*2-.7)+.12*Math.sin(angle*3);
  const rootRow=Math.round(height*.15);
  const leoHair=Array.from({length:rootRow},(_,y)=>ease(1-y/rootRow));
  for(let frame=0;frame<=windFrameCount;frame++){
    const phase=tau*frame/windFrameCount;
    const image=ctx.createImageData(width,height);
    image.data.set(pixels.data);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const u=x/width,v=y/height;
      const tips=iris?0:leoHair[y]??0;
      const ponytail=iris&&v<.41 ? ramp((u-.57)/.24)*ramp((.41-v)/.10) : 0;
      const crown=iris&&v<.055 ? (1-v/.055)*ramp((u-.39)/.24) : 0;
      const hem=iris&&v>.79&&v<.89&&u>.23&&u<.71 ?
        Math.min(ramp((v-.79)/.033),ramp((.89-v)/.033))*Math.min(ramp((u-.23)/.1),ramp((.71-u)/.1)) : 0;
      const fabric=iris?tuft(u,v,.38,.82,.20,.10):tuft(u,v,.77,.42,.12,.10);
      if(frame===windRestFrame||!(tips||ponytail||crown||hem||fabric))continue;
      // The root stays anchored. The wave arrives later at the loose ends,
      // which lift and settle as they bend rather than sliding as a strip.
      const length=ease((u-.57)/.36);
      const tailPhase=phase-length*2.4+(v-.2)*5;
      const tailWave=gust(tailPhase);
      const tipWave=gust(phase-u*1.15);
      const clothWave=gust(phase-.9-u*4-v*3);
      // Bend the connected silhouette from the scalp outward. Each scanline has
      // one horizontal offset, so adjacent tufts cannot tear away from each other.
      const sweep=(1-Math.cos(phase-tips*.55))*.5;
      const bendX=-tips*8*sweep+ponytail*length*(3*tailWave-2*Math.sin(tailPhase*2))+crown*2*tipWave+(hem+fabric*3)*clothWave;
      const liftY=ponytail*17*length*gust(tailPhase-.55)+crown*2*tipWave+fabric*2*clothWave;
      const fromX=x-Math.round(bendX),fromY=y+Math.round(liftY);
      if(fromX===x&&fromY===y)continue;
      const to=(y*width+x)*4;
      if(fromX<0||fromX>=width||fromY<0||fromY>=height){
        image.data[to+3]=0;continue;
      }
      const from=(fromY*width+fromX)*4;
      if((hem||fabric)&&(!pixels.data[to+3]||!pixels.data[from+3]))continue;
      for(let channel=0;channel<4;channel++)image.data[to+channel]=pixels.data[from+channel];
    }
    ctx.putImageData(image,frame%columns*width,Math.floor(frame/columns)*height);
  }
  const texture=textures.addCanvas(key,atlas);
  for(let frame=0;frame<=windFrameCount;frame++)texture?.add(frame,0,frame%columns*width,Math.floor(frame/columns)*height,width,height);
}
