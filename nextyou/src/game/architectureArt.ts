import { designTools } from './architecture.ts';

type Illustration='city'|'archive-photo'|'exhibition'|'model';

export function architectureArt(kind:Illustration,cells:readonly string[]=[]){
  const canvas=document.createElement('canvas');
  canvas.width=160;
  canvas.height=86;
  canvas.className='architecture-art';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',{
    city:'Antigua biblioteca de terracota entre edificios modernos de Ciudad Horizonte',
    'archive-photo':'Fotografía antigua de estudiantes frente a la biblioteca',
    exhibition:'Detalle del cartel de la exposición en la fotografía',
    model:'Maqueta conceptual de los espacios colocados en el terreno'
  }[kind]);
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  function rect(color:string,x:number,y:number,w:number,h:number){
    ctx!.fillStyle=color;ctx!.fillRect(x,y,w,h);
  }
  function polygon(color:string,points:number[][]){
    ctx!.fillStyle=color;ctx!.beginPath();
    points.forEach(([x,y],index)=>index?ctx!.lineTo(x,y):ctx!.moveTo(x,y));
    ctx!.closePath();ctx!.fill();
  }
  rect('#ead0a2',0,0,160,86);
  if(kind==='model'){
    rect('#203435',0,0,160,86);
    polygon('#8b5742',[[80,18],[140,48],[140,56],[80,86],[20,56],[20,48]]);
    cells.forEach((id,i)=>{
      const row=Math.floor(i/6),col=i%6;
      const x=80+(col-row)*10,y=18+(col+row)*5;
      const tile=designTools.find(tool=>tool.id===id);
      const height=tile&&!['entrada','pasillo','jardin','patio'].includes(tile.id)?8:0;
      if(height){
        polygon('#996c59',[[x-10,y+5-height],[x,y+10-height],[x,y+10],[x-10,y+5]]);
        polygon('#664b49',[[x+10,y+5-height],[x,y+10-height],[x,y+10],[x+10,y+5]]);
      }
      polygon(tile?.color??'#be9e72',[[x,y-height],[x+9,y+5-height],[x,y+9-height],[x-9,y+5-height]]);
    });
    return canvas;
  }
  if(kind==='exhibition'){
    rect('#755044',6,6,148,74);rect('#c49a65',9,9,142,68);rect('#f1d7a2',13,13,134,60);
    ctx.fillStyle='#49362e';ctx.textAlign='center';
    ['EXPOSICIÓN DE','JÓVENES ARTISTAS','CIUDAD HORIZONTE'].forEach((line,i)=>{
      ctx.font='bold 9px monospace';ctx.fillText(line,80,31+i*14);
    });
    return canvas;
  }
  const photo=kind==='archive-photo';
  if(!photo){
    for(const [x,y,w] of [[0,21,29],[23,10,27],[109,18,22],[131,6,29]]){
      rect('#3e6567',x,y,w,62);
      for(let col=x+4;col<x+w-3;col+=7)for(let row=y+4;row<65;row+=8)rect('#8ba9a1',col,row,3,4);
    }
  }
  rect(photo?'#98714c':'#5c6550',0,69,160,17);
  rect('#8d4e40',31,42,98,30);
  rect('#b97555',29,39,102,5);
  polygon('#a55e46',[[52,40],[80,23],[108,40]]);
  polygon('#edbd83',[[62,39],[80,29],[98,39]]);
  for(const x of [39,56,96,113]){
    rect('#e2b47b',x,48,9,17);rect('#324a49',x+2,50,5,13);rect('#b29068',x+4,50,1,13);
  }
  rect('#e2b47b',71,46,18,23);rect('#4e4338',74,50,12,20);
  rect('#c69567',66,70,28,2);rect('#deac76',63,72,34,2);
  if(photo){
    for(let i=0;i<7;i++){
      const x=51+i*8,y=68+i%2;
      rect('#563b31',x,y,4,4);rect(i%2?'#b78a62':'#604840',x-1,y+4,6,7);rect('#45362d',x,y+11,4,2);
    }
    ctx.strokeStyle='#f9e4bb';ctx.lineWidth=5;ctx.strokeRect(2,2,156,82);
  }
  return canvas;
}
