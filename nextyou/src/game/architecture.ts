export const designTools = [
  {id:'entrada',name:'Entrada principal',symbol:'EN',color:'#ead5aa',cost:0},
  {id:'patio',name:'Patio central',symbol:'PA',color:'#e7bd77',cost:15},
  {id:'biblioteca',name:'Biblioteca',symbol:'BI',color:'#cdc6e4',cost:12},
  {id:'local',name:'Local comercial',symbol:'LO',color:'#f5b099',cost:10},
  {id:'cafe',name:'Cafetería',symbol:'CF',color:'#dfba9a',cost:8},
  {id:'cultura',name:'Sala cultural',symbol:'SC',color:'#d3b2cb',cost:12},
  {id:'jardin',name:'Jardín',symbol:'JA',color:'#b4ce94',cost:5},
  {id:'servicios',name:'Servicios higiénicos',symbol:'SH',color:'#adcbd8',cost:8},
  {id:'pasillo',name:'Pasillo accesible',symbol:'··',color:'#d4d4c1',cost:0},
  {id:'descanso',name:'Espacio de descanso',symbol:'DE',color:'#e8d6a5',cost:4}
] as const;

export const architectureSize=6;
export const budgetLimit=100;
export const circulationCost=10;

export const planDifferences=[
  {id:'patio',original:'Patio abierto',current:'Patio cubierto'},
  {id:'biblioteca',original:'Biblioteca',current:'Oficinas improvisadas'},
  {id:'salas',original:'Salas de actividades',current:'Depósitos'},
  {id:'galerias',original:'Galerías de circulación',current:'Espacios divididos'},
  {id:'ventanas',original:'Ventanales amplios',current:'Ventanas parcialmente bloqueadas'}
] as const;

export function validLayout(cells:readonly string[]){
  return Array.isArray(cells)&&cells.length===architectureSize**2&&
    Array.from(cells).every(id=>id===''||designTools.some(tool=>tool.id===id));
}

export function assessDesign(cells:readonly string[]){
  const edge=(i:number)=>i<6||i>=30||i%6===0||i%6===5;
  const adjacent=(i:number)=>[i>=6?i-6:-1,i<30?i+6:-1,i%6?i-1:-1,i%6<5?i+1:-1].filter(n=>n>=0);
  const entrance=cells.indexOf('entrada');
  const singleEntrance=entrance>=0&&cells.lastIndexOf('entrada')===entrance&&edge(entrance);
  const paths=new Set<number>();
  const queue=singleEntrance?[entrance]:[];
  for(const cell of queue){
    paths.add(cell);
    for(const neighbor of adjacent(cell)){
      if(cells[neighbor]==='pasillo'&&!queue.includes(neighbor))queue.push(neighbor);
    }
  }
  const occupied=cells.flatMap((id,index)=>id?[index]:[]);
  const reached=occupied.filter(i=>paths.has(i)||(cells[i]!=='pasillo'&&adjacent(i).some(n=>paths.has(n))));
  const count=(...ids:string[])=>reached.filter(i=>ids.includes(cells[i])).length;
  const commerce=count('local','cafe')>0;
  const community=count('biblioteca','cultura')>0;
  const heritage=count('patio')>0;
  const services=count('servicios')>0;
  const light=reached.some(i=>['biblioteca','cultura','local','cafe','descanso'].includes(cells[i])&&
    (edge(i)||adjacent(i).some(n=>cells[n]==='patio'||cells[n]==='jardin')));
  const connected=singleEntrance&&paths.size>1&&reached.length===occupied.length;
  const used=(cells.includes('entrada')||cells.includes('pasillo')?circulationCost:0)+
    cells.reduce((total,id)=>total+(designTools.find(tool=>tool.id===id)?.cost??0),0);
  const issues=[
    ...(!singleEntrance?['Coloca una sola entrada principal en el borde.']:[]),
    ...(!connected?['Une la entrada y todos los espacios mediante pasillos continuos.']:[]),
    ...(!services?['Conecta una zona de servicios higiénicos.']:[]),
    ...(!commerce&&!community?['Conecta al menos un espacio comercial o cultural para los usuarios.']:[]),
    ...(used>budgetLimit?['Reduce el costo al presupuesto de 100 unidades.']:[])
  ];
  return {used,issues,commerce,community,heritage,light,indicators:[
    {name:'Funcionalidad',value:Number(connected)+Number(services)+Number(commerce||community)},
    {name:'Accesibilidad',value:Number(singleEntrance)+Number(connected)+Number(services)},
    {name:'Identidad cultural',value:Number(heritage)+Number(community)+Number(heritage&&light)},
    {name:'Viabilidad económica preliminar',value:used>budgetLimit?0:Number(used>0)+Number(commerce)+Number(used<=90&&used>0)}
  ]};
}

export function designEnding(cells:readonly string[],strategy:string,reason:string){
  const design=assessDesign(cells);
  if(design.issues.length)return 'revision';
  if(strategy==='mixta'&&design.heritage&&design.light&&design.commerce&&design.community&&reason==='integracion')return 'integracion';
  return 'posibilidades';
}

export function presentationFeedback(cells:readonly string[],strategy:string,reason:string){
  const design=assessDesign(cells);
  if(design.issues.length)return design.issues[0];
  if(strategy==='nueva'){
    if(!design.commerce)return 'La prioridad comercial necesita espacios de venta o una cafetería en el plano.';
    return reason==='comercio'?
      'El plano responde al encargo comercial. Antes de intervenir, hará falta completar la documentación histórica y estudiar su impacto.':
      'Explica cómo tu justificación se relaciona con los espacios comerciales y con la documentación del edificio.';
  }
  if(strategy==='cultural'){
    if(!design.community)return 'La prioridad cultural necesita espacios de lectura o actividades en el plano.';
    return reason==='comunidad'?
      'El plano recoge las actividades del registro vecinal. Todavía hace falta identificar quién financiaría y mantendría esos espacios.':
      'Explica cómo tu justificación responde a las actividades del registro vecinal y a sus costos de funcionamiento.';
  }
  if(!design.heritage||!design.light)return 'Usa el plano histórico para estudiar cómo el patio puede volver a iluminar los espacios.';
  if(!design.commerce||!design.community)return 'Muestra en la distribución cómo convivirían los usos comerciales y comunitarios.';
  return reason==='integracion'?
    'El patio, los usos comunitarios y los espacios comerciales dan forma a la propuesta. La recuperación depende de la evaluación estructural.':
    'Vincula tu justificación con el patio recuperado y con las necesidades de ambos grupos de usuarios.';
}
