/**
 * Glyph blitting adapted from Phaser 3.90.0
 * src/gameobjects/bitmaptext/static/BitmapTextCanvasRenderer.js.
 * @author Richard Davey <rich@phaser.io>
 * @copyright 2013-2025 Phaser Studio Inc.
 * @license MIT — public/licenses/phaser-mit.txt
 */
const cellWidth=12,cellHeight=19,columns=16;
const characters=Array.from({length:224},(_,i)=>String.fromCharCode(i+32)).join('')+'’‘“”–—…';
const font='16px "VT323"';
const atlases=new Map<string,HTMLCanvasElement>();
function atlas(ink:string){
  const cached=atlases.get(ink);
  if(cached)return cached;
  const image=document.createElement('canvas');
  image.width=columns*cellWidth;
  image.height=Math.ceil(characters.length/columns)*cellHeight;
  const ctx=image.getContext('2d',{willReadFrequently:true})!;
  ctx.font=font;ctx.textBaseline='alphabetic';ctx.fillStyle=ink;
  for(const [i,char] of [...characters].entries())ctx.fillText(char,i%columns*cellWidth,Math.floor(i/columns)*cellHeight+14);
  const pixels=ctx.getImageData(0,0,image.width,image.height);
  for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>=120?255:0;
  ctx.putImageData(pixels,0,0);
  atlases.set(ink,image);
  return image;
}

const lineHeight=15;
function wrap(text:string,columns:number){
  return text.split('\n').flatMap(paragraph=>{
    const lines:string[]=[];
    let row='';
    for(const word of paragraph.split(' ')){
      if(row&&row.length+1+word.length>columns){lines.push(row);row='';}
      if(row)row+=' ';
      row+=word;
      while(row.length>columns){lines.push(row.slice(0,columns));row=row.slice(columns);}
    }
    lines.push(row);
    return lines;
  });
}

export function bitmapText(text:string,ink:string,flow=false){
  const canvas=document.createElement('canvas');
  canvas.className='next-bitmap'+(flow?' next-bitmap-flow':'');
  canvas.setAttribute('aria-hidden','true');
  const texture=atlas(ink),ctx=canvas.getContext('2d')!;
  ctx.font=font;
  const advance=Math.round(ctx.measureText('M').width);
  let count=text.length,rows:string[]=[];
  const draw=()=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingEnabled=false;
    let remaining=count,yAdvance=0;
    for(const row of rows){
      let xAdvance=0;
      for(const char of row){
        if(remaining--<=0)return;
        const index=characters.indexOf(char);
        const glyph=index<0?characters.indexOf('?'):index;
        const glyphX=glyph%columns*cellWidth;
        const glyphY=Math.floor(glyph/columns)*cellHeight;
        if(char!==' ')ctx.drawImage(texture,glyphX,glyphY,cellWidth,cellHeight,xAdvance,yAdvance,cellWidth,cellHeight);
        xAdvance+=advance;
      }
      yAdvance+=lineHeight;
    }
  };
  const layout=(width:number)=>{
    const max=flow?Math.max(1,Math.floor((width-6)/advance)):text.length;
    rows=wrap(text,max);
    canvas.width=(flow?max:Math.max(...rows.map(row=>row.length)))*advance+6;
    canvas.height=(rows.length-1)*lineHeight+cellHeight;
    draw();
  };
  layout(260);
  return {canvas,setCount(value:number){count=value;draw();},layout};
}
