/** Elapsed animation time advances only while this scene is visible. */
export function sceneClock(element:HTMLElement,draw:(time:number)=>void,frameMs=50){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,elapsed=0,previous=0,drawn=0;
  function tick(now:number){
    if(!element.isConnected)return;
    if(document.hidden||motion.matches){
      previous=0;
    }else{
      elapsed+=previous?Math.min(now-previous,80):0;
      previous=now;
      if(elapsed-drawn>=frameMs){draw(elapsed);drawn=elapsed;}
    }
    frame=requestAnimationFrame(tick);
  }
  draw(0);
  frame=requestAnimationFrame(tick);
  return ()=>cancelAnimationFrame(frame);
}
