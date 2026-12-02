import {element,type MobileUi} from './mobileUi.ts';
import {actions,allergenNotes,concepts,decor,docs,extras,feedback,flavors,ingredients,inventory,menuItems,menuSections,offerings,orders,pairs,palettes,plateCost,plates,safety,serve,spending,stalls,stock,traditions,upgrades,validGastro} from './gastronomy.ts';

const pigments=['#f3bb69','#d99759','#81a16a','#b98178','#90adb0'];
export function dishArt(dish:string[]=[],layout:string[]=[]){
 const canvas=element('canvas','','river-art gastro-art');canvas.width=160;canvas.height=92;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Plato de '+(dish.slice(2,5).join(', ')||'Casa Aurora'));
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 rect(0,0,160,92,'#a86e53');
 for(let y=3;y<92;y+=12)rect(0,y,160,2,'#925943');
 const plate=plates.indexOf(layout[0]);
 if(plate===1||plate===5){rect(25,12,110,68,'#7a554a');rect(28,15,104,62,plate===5?'#d59968':'#f6e7cb');}
 else{
  ctx.fillStyle=plate===2?'#2b3449':plate>2?'#c59e68':'#faf0da';ctx.beginPath();ctx.ellipse(80,46,55,36,0,0,Math.PI*2);ctx.fill();
 }
 const points=[layout[1]??'4',layout[2]??'5',layout[5]??'7'];
 for(const [i,item] of dish.slice(2,5).entries()){
  if(points[i]==='')continue;
  const cell=Number(points[i]),x=47+(cell%3)*29,y=21+Math.floor(cell/3)*21;
  const color=pigments[Math.max(0,stalls.findIndex(row=>row[1].some(x=>x===item)))];
  const width=layout[4]==='Grande'?19:13;
  ctx.save();ctx.translate(x+width/2,y+6);ctx.rotate((Number(layout[3]??0)*Math.PI)/180);
  rect(-width/2,-6,width,12,i===2&&layout[6]==='Salsa'?'#cf775e':color);
  rect(-width/2+2,-8,width-4,4,'#ffe1a8');
  if(i===2&&layout[6]==='Hierba')rect(0,-10,4,7,'#5d865b');
  ctx.restore();
 }
 return canvas;
}
function menuPreview(data:Record<string,string[]>){
 const [name,palette,icon,type,note,layout]=data.menu??['Casa Aurora','Canela','◆','Clásica',allergenNotes[0],'Vertical'];
 const card=element('article','',layout==='Tarjetas'?'gastro-menu data-grid':'gastro-menu');
 card.dataset.palette=palette;card.dataset.type=type;
 const dish=data.creacion??[];
 card.append(element('h2',icon+' '+name),dishArt(dish,data.emplatado));
 menuSections.forEach((title,i)=>{
  const [item,description,price]=offerings[i]??[dish[0]??menuItems[i],dish.slice(2,5).join(', '),Number(data.costos?.[2]??0)/100];
  const row=element('section');row.append(element('h3',title+' · '+item),element('p',description+' · S/ '+Number(price).toFixed(2)),element('small','Alérgenos · '+note));card.append(row);
 });
 return card;
}
export function gastroSummary(data:Record<string,string[]>){
 const box=element('section');
 box.append(menuPreview(data),element('p','Puestos · '+(data.mercado?.length??0)+' · Tradiciones consultadas · '+(data.tradiciones?.length??0)+' · Pedidos atendidos · '+(data.pedidos?.length??0)),
  element('p','Costo estimado · S/ '+(data.costos?.[1]?Number(data.costos[1])/100:0)+' · Presentación · '+(data.festival?.[0]??'Pendiente')),
  element('p','Restaurante · '+(data.restaurante?.[0]??'Casa Aurora')+' · Mejoras · '+(data.restaurante?.slice(3).join(', ')||'Sin selección')));
 return box;
}
export function gastroScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={mercado:'Mercado peruano',sabores:'Laboratorio de sabores',tradiciones:'Galería gastronómica',cocina:'Cocina virtual',archivo:'El cuaderno rojo',creacion:'Crea tu plato insignia',emplatado:'Arte del emplatado',costos:'Calculadora de costos',menu:'Diseña tu menú',higiene:'Higiene y responsabilidad',festival:'Festival Sabores de Horizonte',pedidos:'Pedidos del comedor',despensa:'Despensa',restaurante:'Diseña el restaurante',clientes:'Escucha a tus clientes'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen gastro-screen'),status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas de Casa Aurora');
 for(const [id,label] of [['mercado','Mercado'],['sabores','Ingredientes'],['cocina','Cocina'],['emplatado','Platos'],['menu','Menú'],['pedidos','Pedidos'],['restaurante','Restaurante'],...['tradiciones','despensa','clientes'].map(x=>[x,titles[x]])]){
  const tab=button(label,()=>open(id));tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));tabs.append(tab);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],initial='')=>{
  const row=element('label',label,'case-board-row'),field=element('select');field.add(new Option('Selecciona',''));
  options.forEach(value=>field.add(new Option(value,value)));field.value=initial;row.append(field);parent.append(row);return field;
 };
 const field=(parent:HTMLElement,label:string,initial:string,length=32,numeric=false)=>{
  const row=element('label',label,'case-board-row'),input=element('input');
  input.value=initial;input.maxLength=length;if(numeric){input.type='number';input.min='0';input.max='999.99';input.step='.01';}
  row.append(input);parent.append(row);return input;
 };
 const asCents=(value:string)=>value.trim()?String(Math.round(Number(value)*100)):'';
 let answer=()=>[] as string[];
 if(stage==='mercado'){
  const read=new Set<string>(),stand=element('section'),detail=element('section');panel.append(stand,detail);
  stalls.forEach(([name,items,taste,uses],i)=>panel.append(button(name,()=>{
   stand.replaceChildren(element('h3',name),...items.map((item,n)=>button(item,()=>{
    read.add(name);detail.replaceChildren(dishArt(['','',item]),element('p',item+' · '+taste+' · '+uses),
     element('p','Precio ficticio S/ '+(2+i+n)+' · '+(n%3===0?'De temporada':'Disponible hoy')));
    status.textContent=read.size+' / 5 puestos explorados';
   })));
  })));answer=()=>stalls.flatMap(([name])=>read.has(name)?[name]:[]);
 }else if(stage==='sabores'){
  panel.append(element('p',flavors.join(' · ')+'. Compara intensidad, contraste, aroma y textura.'));
  const fields=pairs.map(([a,b],i)=>select(panel,a+' + '+b,pairs.map(row=>row[2]),old[i]));
  answer=()=>fields.map(x=>x.value);
 }else if(stage==='tradiciones'||stage==='archivo'){
  const read=new Set(stage==='tradiciones'?old:[]),detail=element('article'),dataset=stage==='tradiciones'?traditions:docs;
  dataset.forEach(([label,...lines])=>panel.append(button(label,()=>{
   read.add(label);detail.replaceChildren(element('h3',label),...lines.map(line=>element('p',line)));
   if(stage==='archivo'&&read.size===docs.length){detail.prepend(element('h3','Cuaderno rojo reconstruido'));detail.classList.add('gastro-book');}
  })));panel.append(detail);
  answer=()=>dataset.flatMap(([name])=>read.has(name)?[name]:[]);
 }else if(stage==='cocina'){
  const first=select(panel,'Ingrediente principal',ingredients,old[0]),second=select(panel,'Acompañamiento',ingredients,old[1]),method=select(panel,'Transformación virtual',actions.slice(0,-1),old[2]);
  const view=element('section');let prepared=false;
  const preview=()=>{prepared=false;view.replaceChildren(dishArt(['','',first.value,second.value].filter((v,i)=>i<2||v)));};
  [first,second,method].forEach(x=>x.addEventListener('change',preview));
  panel.append(button('Emplatar',()=>{
   if(!validGastro(stage,[first.value,second.value,method.value,'Emplatar'])){status.textContent='Elige dos ingredientes distintos y una transformación virtual.';return;}
   preview();prepared=true;view.append(element('p',method.value+' · Presentación lista para el ensayo.'));
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)view.animate([{opacity:.45},{opacity:1}],{duration:340});
  }),view);preview();answer=()=>prepared?[first.value,second.value,method.value,'Emplatar']:[];
 }else if(stage==='creacion'){
  const name=field(panel,'Nombre del plato',old[0]??''),concept=select(panel,'Inspiración',concepts,old[1]);
  const parts=['Principal','Acompañamiento','Toque de temporada'].map((label,i)=>select(panel,label,ingredients,old[i+2]));
  const taste=select(panel,'Sabor predominante',flavors,old[5]),story=field(panel,'Descripción e historia',old[6]??'',160),color=select(panel,'Colores',palettes,old[7]??palettes[0]),view=element('section');
  answer=()=>[name.value.trim(),concept.value,...parts.map(x=>x.value),taste.value,story.value.trim(),color.value];
  const draw=()=>view.replaceChildren(dishArt(answer(),data.emplatado),element('p',name.value+' · '+story.value));
  [name,concept,taste,story,color,...parts].forEach(x=>x.addEventListener('input',draw));panel.append(view);draw();
 }else if(stage==='emplatado'){
  let design=old.length?[...old]:[plates[0],'4','5','0','Pequeño','7','Hierba'],mode=0;
  const history:string[][]=[],view=element('section'),grid=element('div','','gastro-grid');
  const plate=select(panel,'Vajilla',plates,design[0]),size=select(panel,'Tamaño',['Pequeño','Grande'],design[4]),finish=select(panel,'Complemento',['Hierba','Salsa','Color'],design[6]);
  const draw=()=>{
   view.replaceChildren(dishArt(data.creacion??[],design),element('p','Coloca el principal, el acompañamiento y el complemento en casillas distintas.'));
   grid.replaceChildren(...Array.from({length:9},(_,i)=>button(design[1]===String(i)?'Principal':design[2]===String(i)?'Acompaña':design[5]===String(i)?design[6]:String(i+1),()=>{
    if([1,2,5].some((index,n)=>n!==mode&&design[index]===String(i))){status.textContent='Selecciona una casilla libre.';return;}
    edit([1,2,5][mode],String(i));
   })));
  };
  const edit=(i:number,value:string)=>{history.push([...design]);design[i]=value;draw();};
  plate.addEventListener('change',()=>edit(0,plate.value));size.addEventListener('change',()=>edit(4,size.value));finish.addEventListener('change',()=>edit(6,finish.value));
  panel.append(view,grid,...['Seleccionar principal','Seleccionar acompañamiento','Seleccionar complemento'].map((label,i)=>button(label,()=>{mode=i;status.textContent=label;})),
   button('Rotar',()=>edit(3,String((Number(design[3])+90)%360))),button('Retirar selección',()=>edit([1,2,5][mode],'')),
   button('Deshacer',()=>{const prior=history.pop();if(prior){design=prior;plate.value=design[0];size.value=design[4];finish.value=design[6];draw();}}),
   button('Reiniciar',()=>{history.push([...design]);design=[plates[0],'4','5','0','Pequeño','7','Hierba'];plate.value=design[0];size.value=design[4];finish.value=design[6];draw();}));
  draw();answer=()=>design;
 }else if(stage==='costos'){
  panel.append(element('p','Ingredientes: S/ 5 + 2 + 1,50 + 0,50 + 1. Personal: S/ 3. Servicios: S/ 2. Otros: S/ 1.'));
  const fields=['Costo de ingredientes','Costo total','Precio de venta'].map((label,i)=>field(panel,label,old[i]?String(Number(old[i])/100):i===2?'20':'',32,true));
  const detail=element('p');
  const draw=()=>{
   const cost=plateCost(Number(asCents(fields[2].value)));
   detail.textContent='Otros costos asignados · S/ '+(cost.other/100).toFixed(2)+' · Margen sobre ventas · '+(cost.margin===null?'Pendiente':cost.margin.toFixed(1)+' %');
  };
  fields[2].addEventListener('input',draw);panel.append(detail);draw();answer=()=>fields.map(x=>asCents(x.value));
 }else if(stage==='menu'){
  const fields=[field(panel,'Restaurante',old[0]??'Casa Aurora'),select(panel,'Paleta',palettes,old[1]??palettes[0]),select(panel,'Logotipo',['◆','✦','▣'],old[2]??'◆'),
   select(panel,'Estilo tipográfico',['Clásica','Moderna'],old[3]??'Clásica'),select(panel,'Nota de alérgenos',allergenNotes,old[4]??allergenNotes[0]),select(panel,'Distribución',['Vertical','Tarjetas'],old[5]??'Vertical')];
  const view=element('div');answer=()=>fields.map(x=>x.value);
  const draw=()=>view.replaceChildren(menuPreview({...data,menu:answer()}));
  fields.forEach(x=>x.addEventListener('input',draw));panel.append(view);draw();
 }else if(stage==='higiene'||stage==='clientes'){
  const source=stage==='higiene'?safety:feedback;
  const fields=source.map(([label,...options],i)=>{
   const control=select(panel,label,options,options[Number(old[i])]);
   control.addEventListener('change',()=>{status.textContent=control.selectedIndex===3?'El equipo deja la decisión pendiente y solicita verificar antes de continuar.':'El equipo puede documentar esta respuesta y dar seguimiento.';});return control;
  });answer=()=>fields.map((x,i)=>String(source[i].slice(1).indexOf(x.value)));
 }else if(stage==='pedidos'||stage==='despensa'){
  let served=[...data.pedidos??[]],purchases=[...data.despensa??[]];
  const view=element('div'),controls=element('div');
  const draw=()=>{
   const counts=inventory(served,purchases,data.creacion,data);
   view.replaceChildren(element('p',served.length+' / 6 mesas atendidas'),...stock.map((name,i)=>element('p',name+' · '+counts[i]+(counts[i]<=10?' · Revisar reposición':''))));
   controls.replaceChildren(...(stage==='pedidos'?orders.map(([label],i)=>{
    const b=button('Mesa '+(i+1)+' · '+label,()=>{
     const next=serve(served,String(i),purchases,data.creacion,data);
     status.textContent=next===served?'Revisa la disponibilidad.':i===5?'La mesa recibe la información disponible y qué falta verificar.':'Pedido correspondiente entregado a la mesa. La mesa confirma la recepción.';
     served=next;draw();
    });b.disabled=served.includes(String(i));return b;
   }):stock.map((name,i)=>{
    const b=button('Registrar compra · 5 '+name,()=>{if(purchases.length<16)purchases.push(String(i));draw();});
    b.disabled=purchases.length>=16;return b;
   })));
  };
  panel.append(view,controls);draw();answer=()=>stage==='pedidos'?served:purchases;
 }else if(stage==='restaurante'){
  const name=field(panel,'Nombre',old[0]??'Casa Aurora'),color=select(panel,'Paleta',palettes,old[1]??palettes[0]),icon=select(panel,'Logotipo',['◆','✦','▣'],old[2]??'◆');
  const choices=new Set(old.slice(3)),board=element('div'),options=[...decor,...upgrades.map(row=>row[0])];
  const buttons=options.map(label=>button(label,()=>{
   if(!choices.delete(label)&&spending([...choices,label])<=100)choices.add(label);
   draw();
  }));
  const draw=()=>{
   const grid=element('div','','data-map');grid.dataset.palette=color.value;
   decor.forEach(label=>grid.append(element('span',choices.has(label)?label:'Espacio libre',choices.has(label)?'data-active':'')));
   buttons.forEach((b,i)=>{
    const label=options[i],price=upgrades.find(row=>row[0]===label)?.[1]??0;
    b.textContent=(choices.has(label)?'✓ ':'')+label+(price?' · '+price:'');b.disabled=!choices.has(label)&&spending([...choices])+price>100;b.setAttribute('aria-pressed',String(choices.has(label)));
   });
   board.replaceChildren(element('h3',icon.value+' '+name.value),grid,element('p',spending([...choices])+' / 100 unidades'));
  };
  [name,color,icon].forEach(x=>x.addEventListener('input',draw));panel.append(...buttons,board);draw();answer=()=>[name.value.trim(),color.value,icon.value,...choices];
 }else if(stage==='festival'){
  panel.append(gastroSummary(data),element('p',data.creacion?.[6]??''),element('p','Productores, familias y visitantes comparten historias de temporada.'));
  const story=select(panel,'¿Qué destacarás al presentar?',['Tradición familiar','Productores locales','Creatividad y diversidad'],old[0]);answer=()=>[story.value];
 }
 if(main||stage!=='festival')panel.append(status,button('Guardar',()=>{
  const values=answer();if(validGastro(stage,values,data))submit(values);else status.textContent='Completa el ejercicio y revisa tus selecciones.';
 }));
 panel.append(button('Volver',back));
}
