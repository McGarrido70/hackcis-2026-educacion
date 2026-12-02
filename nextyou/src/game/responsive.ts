export type LayoutMode = 'desktop' | 'portrait' | 'landscape';
export const desktopSize = { width: 480, height: 320 };
export const layouts = {
  desktop: { minZoom: 1, maxZoom: 1, follow: 0, bias: 0 },
  portrait: { minZoom: 1.65, maxZoom: 2, follow: 95, bias: .09 },
  landscape: { minZoom: 1.5, maxZoom: 2, follow: 90, bias: .06 }
} as const;

export function layoutMode(width:number,height:number,touch:boolean):LayoutMode {
  const shortSide=Math.min(width,height);
  const mobile=shortSide<=600 && Math.max(width,height)<=1100 || touch && shortSide<=640 && Math.max(width,height)<=1280;
  return !mobile?'desktop':width>=height?'landscape':'portrait';
}

export function currentLayout(){
  return layoutMode(window.innerWidth,window.innerHeight,navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches);
}

export function worldFrame(mode:LayoutMode,width:number,height:number,mapWidth:number,mapHeight:number,x:number,y:number){
  const settings=layouts[mode];
  const adapt=mode==='portrait'?height/285-1.15:width/445;
  const zoom=Math.max(Math.min(settings.maxZoom,Math.max(settings.minZoom,adapt)),width/mapWidth,height/mapHeight);
  const halfWidth=width/(2*zoom),halfHeight=height/(2*zoom);
  return {
    zoom,
    x:Math.min(mapWidth-halfWidth,Math.max(halfWidth,x)),
    y:Math.min(mapHeight-halfHeight,Math.max(halfHeight,y+halfHeight*settings.bias))
  };
}
