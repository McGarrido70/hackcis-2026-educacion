export function readCsv(source:string):Record<string,string>[] {
  const rows:string[][]=[];
  let row:string[]=[],cell='',quoted=false;
  const flush=()=>{row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell='';};
  const text=source.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const char=text[i];
    if(char==='"'){
      if(quoted&&text[i+1]==='"'){cell+='"';i++;}
      else if(quoted||!cell)quoted=!quoted;
      else cell+=char;
    }else if(!quoted&&char===','){row.push(cell);cell='';}
    else if(!quoted&&(char==='\n'||char==='\r')){
      if(char==='\r'&&text[i+1]==='\n')i++;
      flush();
    }else cell+=char;
  }
  if(quoted)throw new Error('CSV con comillas sin cerrar.');
  if(cell||row.length)flush();
  const header=rows.shift()??[];
  return rows.map((values,i)=>{
    if(values.length!==header.length)throw new Error('Columnas inesperadas en la fila '+(i+2));
    return Object.fromEntries(header.map((key,j)=>[key.trim(),values[j].trim()]));
  });
}
export const list=(cell?:string)=>cell?.split(';').map(s=>s.trim()).filter(Boolean)??[];
export const number=(cell?:string|null)=>cell?.trim()&&Number.isFinite(Number(cell))?Number(cell):null;
