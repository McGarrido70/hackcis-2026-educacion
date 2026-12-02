export type Obstacle = {x:number;y:number;w:number;h:number};
export type Point = {x:number;y:number};

export function canOccupy(x:number,y:number,right:number,top:number,bottom:number,blocks:Obstacle[],closedDoor?:Obstacle) {
  const hit=(b:Obstacle)=>x+7>b.x&&x-7<b.x+b.w&&y+3>b.y&&y-5<b.y+b.h;
  return x>=13&&x<right&&y>=top&&y<bottom&&!blocks.some(hit)&&(!closedDoor||!hit(closedDoor));
}

export function walk(point:Point,delta:number,dx:number,dy:number,canMove:(x:number,y:number)=>boolean) {
  const speed=Math.min(delta,35)*.135/Math.hypot(dx,dy);
  const nextX=point.x+dx*speed;
  const x=canMove(nextX,point.y)?nextX:point.x;
  const nextY=point.y+dy*speed;
  return {x,y:canMove(x,nextY)?nextY:point.y};
}
