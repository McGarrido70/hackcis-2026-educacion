// Original 5×7 lettering for the title HUD. Each hexadecimal digit is a row.
const glyphs:Record<string,string>={
  A:'0E11111F111111',B:'1E11111E11111E',C:'0F10101010100F',
  D:'1E11111111111E',E:'1F10101E10101F',I:'0E04040404040E',
  L:'1010101010101F',M:'111B1515111111',N:'11191915131311',
  O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',
  R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',
  U:'1111111111110E',V:'11111111110A04',X:'11110A040A1111',
  a:'00000E010F110F',l:'0C04040404040E',r:'00001619101010',
  s:'00000F100E011E',t:'04041F04040403',u:'0000111111110F',
  c:'00000E1110100F',d:'01010F1111110F',e:'00000E111F100F',
  f:'0608091C080808',g:'00000F11110F011E',i:'04000C0404040E',
  n:'00001E11111111',o:'00000E1111110E',p:'00001E11111E1010',
  x:'0000110A040A11',v:'00001111110A04',
};

const cell=8,height=12;
const atlases=new Map<string,{image:HTMLCanvasElement;metrics:Map<string,{x:number;width:number}>}>();

function createAtlas(ink:string){
  const letters=[...Object.keys(glyphs),'Ó','Í','ó','é'];
  const image=document.createElement('canvas');
  image.width=letters.length*cell;image.height=height;
  const ctx=image.getContext('2d')!;
  ctx.fillStyle=ink;
  const metrics=new Map<string,{x:number;width:number}>();
  for(const [index,char] of letters.entries()){
    const [base,accent]=Array.from(char.normalize('NFD'));
    const rows=glyphs[base].match(/../g)!.map(row=>parseInt(row,16));
    const pixels=rows.reduce((union,row)=>union|row,0);
    const occupied=Array.from({length:5},(_,col)=>col).filter(col=>pixels&(16>>col));
    const first=occupied[0],last=occupied[occupied.length-1],x=index*cell;
    metrics.set(char,{x,width:last-first+1});
    for(const [y,bits] of rows.entries()){
      for(const col of occupied)if(bits&(16>>col))ctx.fillRect(x+col-first,y+3,1,1);
    }
    if(accent){
      const right=Math.min(last-first,3);
      ctx.fillRect(x+right,0,1,1);ctx.fillRect(x+Math.max(0,right-1),1,1,1);
    }
  }
  const result={image,metrics};
  atlases.set(ink,result);
  return result;
}

export function titleLettering(value:string,ink:string){
  const {image,metrics}=atlases.get(ink)??createAtlas(ink);
  const run=Array.from(value.normalize('NFC'),letter=>metrics.get(letter));
  const advance=(glyph:{width:number}|undefined)=>glyph?glyph.width+1:4;
  const canvas=document.createElement('canvas');
  canvas.className='next-bitmap title-lettering';
  canvas.setAttribute('aria-hidden','true');
  canvas.width=run.reduce((width,glyph)=>width+advance(glyph),2);
  canvas.height=height+1;
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  let x=1;
  for(const glyph of run){
    if(glyph)ctx.drawImage(image,glyph.x,0,glyph.width,height,x,0,glyph.width,height);
    x+=advance(glyph);
  }
  if(ink!=='#18204e'){
    const face=document.createElement('canvas');
    face.width=canvas.width;face.height=canvas.height;
    face.getContext('2d')!.drawImage(canvas,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[1,1]])ctx.drawImage(face,dx,dy);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#091637';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(face,0,0);
  }
  return canvas;
}
