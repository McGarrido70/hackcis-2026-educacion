import { archive,colors,contrast,formats,families,observations,symbols,textParts,type Design,type Layer } from './graphic.ts';
import { element,type MobileUi } from './mobileUi.ts';
const copy=<T,>(value:T):T=>structuredClone(value);
const labels:Record<string,string>={Institución:'Centro Cultural Horizonte',Título:'50 años de historias',Subtítulo:'Arte, memoria y comunidad',Fecha:'21 de noviembre · 4:00 p. m.',Lugar:'Centro Cultural Horizonte · Galería principal',Foto:'▧',Ilustración:'✿'};
const layers=(ink:string):Layer[]=>['Logotipo',...textParts].map((shape,i)=>({shape,color:ink,x:50,y:12+i*15,size:i===2?28:18,angle:0}));
export function graphicPreview(d:Design,content:Layer[],kind:string,mono=false,background?:string,copy=labels){
 const board=element('div','','graphic-art');board.dataset.format=kind;board.style.background=background??d.palette?.[1]??colors[1];
 for(const layer of content){
  const node=element('span',copy[layer.shape]??layer.shape,'graphic-layer');
  node.style.cssText='left:'+layer.x+'%;top:'+layer.y+'%;font-size:'+layer.size+'px;color:'+(mono?'#292241':layer.color)+';transform:translate(-50%,-50%) rotate('+layer.angle+'deg)';
  if(textParts.includes(layer.shape)){
   const main=layer.shape==='Título',spacing=Number(d.type?.[4]??0);
   node.style.fontFamily=families[d.type?.[main?0:1]??'Sans'];
   node.style.fontWeight=main?(d.type?.[6]??'700'):'400';
   node.style.letterSpacing=spacing+'px';
   node.style.textAlign=d.type?.[5]??'center';
  }
  if(layer.shape==='Logotipo'){node.textContent='';node.append(graphicPreview(d,d.logo??[],'Símbolo'));node.style.width=layer.size*3+'px';}
  board.append(node);
 }
 return board;
}
const art=graphicPreview;
export function graphicGallery(d:Design){
 const book=element('section','','graphic-book'), pages=['Logotipo','Paleta','Tipografía','Cartel','Aplicaciones','Guía'];
 let current=0;const body=element('div');
 const change=(delta:number)=>{current=(current+delta+pages.length)%pages.length;draw();};
 const button=(name:string,action:()=>void)=>{const b=element('button',name);b.type='button';b.onclick=action;return b;};
 function draw(){
  body.replaceChildren(element('h2',pages[current]+' · '+(current+1)+'/'+pages.length));
  if(current===0)body.append(art(d,d.logo??[],'Logotipo'),art(d,d.logo??[],'Monocromo',true));
  if(current===1){const strip=element('div','','graphic-swatches');for(const color of d.palette??[]){const chip=element('span',color);chip.style.background=color;strip.append(chip);}body.append(strip);}
  if(current===2)body.append(art(d,(d.poster??[]).filter(l=>textParts.includes(l.shape)),'Cartel vertical'));
  if(current===3)body.append(art(d,d.poster??[],'Cartel vertical'));
  if(current===4)for(const [name,content] of Object.entries(d.formats??{}))body.append(element('h3',name),art(d,content,name));
  if(current===5)body.append(element('p','Deja espacio libre alrededor del símbolo. Comprueba el contraste, la jerarquía y la lectura en tamaño reducido.'),element('p',observations(d).join(' ')||'Las comprobaciones básicas están cubiertas. Contrasta la lectura con visitantes.'));
 }
 draw();book.append(body,button('Página anterior',()=>change(-1)),button('Página siguiente',()=>change(1)));return book;
}
export function graphicScreen(ui:MobileUi,step:string,initial:Design,submit:(v:Design)=>void,back:()=>void){
 const d=copy(initial);
 const panel=ui.screen(({archivo:'Cartel perdido',color:'Laboratorio del color',tipo:'Laboratorio tipográfico',logo:'Editor de logotipo',cartel:'Cartel de aniversario',formatos:'Adapta la identidad',manual:'Manual de identidad',presentacion:'Presentación creativa',ciudad:'La ciudad vuelve a mirar'} as Record<string,string>)[step],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const btn=(label:string,action:()=>void)=>ui.button({label,action});
 const select=(label:string,values:string[],value:string,change:(v:string)=>void)=>{
  const row=element('label',label,'case-board-row'),el=element('select');for(const v of values)el.add(new Option(v,v));el.value=value;el.onchange=()=>change(el.value);row.append(el);panel.append(row);
 };
 let validate=()=>true;
 if(step==='archivo'){
  const seen=new Set<number>(),order=[2,0,3,1],names=['♪ Música','◆ Pintura','▤ Literatura','● Comunidad'];
  const hints=['Las fotografías ubican la música arriba a la izquierda.','Los bocetos colocan pintura arriba a la derecha.','Las revistas ubican literatura abajo a la izquierda.','El álbum sitúa comunidad abajo a la derecha.','El archivador conserva los cuatro fragmentos.'];
  archive.forEach((name,i)=>panel.append(btn(name,()=>{seen.add(i);status.textContent=hints[i];})));
  const grid=element('div','','graphic-puzzle');let pick=-1;
  const draw=()=>grid.replaceChildren(...order.map((value,i)=>btn(names[value],()=>{
   if(pick<0){pick=i;status.textContent='Elige la posición con la que quieres intercambiarlo.';}
   else{[order[i],order[pick]]=[order[pick],order[i]];pick=-1;draw();}
  })));
  draw();panel.append(grid);
  validate=()=>seen.size===archive.length&&order.every((value,i)=>value===i);
 }else if(step==='color'){
  d.palette??=colors.slice(0,3);
  const preview=element('div','','signal-cells'), wheel=element('div','','graphic-wheel');
  const draw=()=>{
   const p=d.palette!;status.textContent='Contraste texto/fondo: '+contrast(p[0],p[1]).toFixed(2)+' : 1. '+(contrast(p[0],p[1])<4.5?'Prueba un fondo más claro o un texto más oscuro.':'Buen punto de partida para texto.');
   preview.replaceChildren(...['Logotipo','Cartel','Portada','Señalización','Publicación'].map((name,i)=>{
    const card=element('div',name,'graphic-color-card');card.style.background=p[1];card.style.color=p[0];card.style.borderColor=p[2+i%(p.length-2)];return card;
   }));
  };
  for(const color of colors){const b=btn(color,()=>{const p=d.palette!;if(p.includes(color)){if(p.length>3)d.palette=p.filter(c=>c!==color);}else if(p.length<5)p.push(color);draw();});b.style.borderBottomColor=color;wheel.append(b);}
  select('Esquema',['Complementario','Análogo','Monocromático','Triádico','Cálido','Frío'],'Complementario',v=>{
   const preset:Record<string,number[]>={Complementario:[0,1,3],Análogo:[0,6,5],Monocromático:[0,6,1],Triádico:[0,3,4],Cálido:[0,1,2,3],Frío:[0,1,4,5]};
   d.palette=preset[v].map(i=>colors[i]);draw();
  });
  select('Texto',colors,d.palette[0],v=>{const p=d.palette!,i=p.indexOf(v);if(i>=0)[p[0],p[i]]=[p[i],p[0]];else p[0]=v;draw();});
  select('Fondo',colors,d.palette[1],v=>{const p=d.palette!,i=p.indexOf(v);if(i>=0)[p[1],p[i]]=[p[i],p[1]];else p[1]=v;draw();});
  panel.append(wheel,preview);draw();
 }else if(step==='tipo'){
  d.type??=['Display','Sans','26','16','0','center','700'];
  const preview=element('div');
  const draw=()=>{
   const [,,main,secondary,spacing,alignment,weight]=d.type!;
   const card=art(d,layers(d.palette?.[0]??colors[0]).filter(l=>['Institución','Título','Subtítulo'].includes(l.shape)).map((l,i)=>({...l,y:25+i*23,size:Number(i===1?main:secondary)})),'Cartel vertical');
   card.style.letterSpacing=spacing+'px';card.style.textAlign=alignment;card.style.fontWeight=weight;
   preview.replaceChildren(card);
   status.textContent='Jerarquía '+(Number(main)>Number(secondary)+3?'distinguible':'por ajustar')+' · Contraste '+contrast(d.palette![0],d.palette![1]).toFixed(2)+' : 1 · Conserva las familias en las aplicaciones.';
  };
  [['Principal',Object.keys(families)],['Secundaria',Object.keys(families)],['Tamaño principal',['18','22','26','30']],['Tamaño secundario',['12','16','20','24']],['Espaciado',['0','1','2']],['Alineación',['left','center','right']],['Peso',['400','700']]].forEach(([label,opts],i)=>select(label as string,opts as string[],d.type![i],v=>{d.type![i]=v;draw();}));
  panel.append(preview);draw();
 }else if(['logo','cartel','formatos'].includes(step)){
  let kind=step==='logo'?'Logotipo':'Cartel vertical',active=0,grid=false,guide='';
  d.formats??={};
  const source=()=>step==='logo'?(d.logo??=[]):step==='cartel'?(d.poster??=layers(d.palette?.[0]??colors[0])):(d.formats![kind]??=copy(d.poster??[]));
  const replace=(value:Layer[])=>{if(step==='logo')d.logo=value;else if(step==='cartel')d.poster=value;else d.formats![kind]=value;};
  const undo:Layer[][]=[];
  const remember=()=>undo.push(copy(source()));
  const preview=element('div'),controls=element('div','','signal-cells'),chooser=element('div','','signal-cells');
  const chosen=()=>source()[active];
  function draw(){
   const board=art(d,source(),kind);board.classList.toggle('graphic-grid',grid);board.dataset.guide=guide;
   preview.replaceChildren(board);
   if(step==='logo')for(const [name,mono,bg] of [['Monocromo',true,'#fff1ce'],['Fondo claro',false,'#fff1ce'],['Fondo oscuro',false,'#25203b'],['Reducido',false,'#fff1ce']] as const)
    preview.append(element('small',name),art(d,source(),name,mono,bg));
   chooser.replaceChildren(...source().map((l,i)=>{const b=btn((i+1)+' · '+l.shape,()=>{active=i;draw();});b.setAttribute('aria-pressed',String(active===i));return b;}));
  }
  if(step==='formatos')select('Formato',formats,kind,v=>{kind=v;active=0;undo.length=0;draw();});
  const mutate=(fn:(l:Layer)=>void)=>{const l=chosen();if(!l)return;remember();fn(l);draw();};
  for(const shape of step==='logo'?symbols:['Logotipo',...textParts,'Foto','Ilustración',...symbols])controls.append(btn('Añadir '+shape,()=>{if(source().length>=14)return;remember();source().push({shape,color:d.palette?.[0]??colors[0],x:50,y:50,size:20,angle:0});active=source().length-1;draw();}));
  select('Color de la capa',d.palette??colors,(d.palette??colors)[0],v=>mutate(l=>l.color=v));
  for(const [name,key,delta,min,max] of [['Izquierda','x',-5,8,92],['Derecha','x',5,8,92],['Arriba','y',-5,8,92],['Abajo','y',5,8,92],['Aumentar','size',2,10,44],['Reducir','size',-2,10,44],['Girar','angle',15,0,360]] as const)
   controls.append(btn(name,()=>mutate(l=>l[key]=Math.max(min,Math.min(max,l[key]+delta))%360)));
  controls.append(btn('Centrar capa',()=>mutate(l=>l.x=50)),btn('Subir capa',()=>{if(active<source().length-1&&chosen()){remember();[source()[active],source()[active+1]]=[source()[active+1],source()[active]];active++;draw();}}),
   btn('Duplicar',()=>{const l=chosen();if(!l||source().length>=14)return;remember();source().push({...l,x:Math.min(92,l.x+5)});active=source().length-1;draw();}),
   btn('Eliminar',()=>{if(chosen()){remember();source().splice(active,1);active=Math.max(0,active-1);draw();}}),
   btn('Deshacer',()=>{const last=undo.pop();if(last){replace(last);active=0;draw();}}),
   btn('Reiniciar',()=>{remember();replace(step==='logo'?[]:layers(d.palette?.[0]??colors[0]));active=0;draw();}),
   btn('Cuadrícula',()=>{grid=!grid;draw();}));
  select('Guías',['Ninguna','Tercios','Márgenes','Alineación'],'Ninguna',v=>{guide=v;draw();});
  panel.append(preview,chooser,controls);draw();
  validate=()=>step==='logo'?source().length>0:step==='formatos'?Object.values(d.formats!).filter(content=>content.length>0).length>=2:true;
 }else{
  panel.append(graphicGallery(d));
  if(step==='ciudad')for(const label of ['Fachada','Cartel de la ciudad','Entrada','Publicación','Programa','Señalización'])panel.append(element('h3',label),art(d,d.formats?.[formats[0]]??d.poster??[],'Publicación cuadrada'));
  if(step==='presentacion')panel.append(element('p',observations(d).join(' ')||'La propuesta está lista para comprobarse con visitantes.'));
 }
 panel.append(status,ui.button({label:'Guardar y continuar',action:()=>{
  if(validate())submit(d);else status.textContent=step==='archivo'?'Consulta los cinco objetos y ordena los fragmentos según las pistas.':step==='logo'?'Añade al menos una figura.':'Abre y adapta al menos dos formatos.';
 }},'mobile-primary'),btn('Volver',back));
}
