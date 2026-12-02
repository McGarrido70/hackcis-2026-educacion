import {element,type MobileUi} from './mobileUi.ts';
import {graphicPreview} from './graphicUi.ts';
import {addProduct,amount,blocks,bugs,cases,columns,confirmOrder,currency,delivery,dependencies,feedback,files,icons,initialMarket,marketExtras,pages,placements,relations,runMarketTests,sales,schema,states,tasks,themes,types,updateOrder,validMarketStage,type Market,type OrderState} from './marketApp.ts';

type Button=(label:string,action:()=>void)=>HTMLButtonElement;
const defaultStyle=['Mercado Digital',themes[0],icons[0],placements[0],'#b6e5ea',...pages.slice(1,4)];
const palette=['#b6e5ea','#bce6ca','#ffcb93','#d6c5f0'];
function select(parent:HTMLElement,label:string,options:readonly string[],initial=''){
 const row=element('label',label,'case-board-row'),field=element('select');
 field.add(new Option('Selecciona',''));options.forEach(value=>field.add(new Option(value,value)));
 field.value=initial;row.append(field);parent.append(row);return field;
}
function input(parent:HTMLElement,label:string,initial='',type='text'){
 const row=element('label',label,'case-board-row'),field=element('input');field.type=type;field.value=initial;field.maxLength=32;
 row.append(field);parent.append(row);return field;
}
function productEditor(parent:HTMLElement,market:Market,button:Button,commit:(next:Market)=>void,status:HTMLElement,edit=false){
 const fields=element('fieldset');fields.append(element('legend',edit?'Editar producto':'Registrar producto'));parent.append(fields);
 const id=input(fields,'Identificador',edit?market.products[0]?.id:''),name=input(fields,'Nombre');
 const category=input(fields,'Categoría','Mercado'),price=input(fields,'Precio en soles','','number'),stock=input(fields,'Unidades','','number');
 price.step='.01';stock.step='1';
 if(edit){
  const pick=select(fields,'Producto existente',market.products.map(p=>p.id),id.value);id.readOnly=true;
  const fill=()=>{const p=market.products.find(item=>item.id===pick.value);if(p){id.value=p.id;name.value=p.name;category.value=p.category;price.value=String(p.price/100);stock.value=String(p.stock);}};
  pick.addEventListener('change',fill);fill();
 }
 fields.append(button('Guardar producto',()=>{
  const next=addProduct(market,{id:id.value.trim().toUpperCase(),name:name.value.trim(),category:category.value.trim(),price:price.value?Math.round(Number(price.value)*100):NaN,stock:stock.value?Number(stock.value):NaN},edit);
  if(next===market){status.textContent='Revisa el nombre, el precio positivo, la cantidad entera y el identificador.';return;}
  status.textContent='Producto guardado.';commit(next);
 }));
}
export function marketDevice(style:string[],market:Market,commit:(value:Market)=>void,button:Button,preview=false,onCatalog=()=>{}){
 let store=market,page='Inicio',wide=false,cart:Record<string,number>=Object.create(null);
 const frame=element('section','','software-device market-device'),status=element('p');
 status.setAttribute('role','status');
 const [name,theme,icon,placement,custom,...links]=style;
 const color=theme===themes[4]?custom:palette[themes.indexOf(theme)];
 const update=(next:Market)=>{store=next;commit(next);draw();};
 const go=(id:string)=>{page=id;if(id==='Productos')onCatalog();draw();};
 const draw=()=>{
  const header=graphicPreview({},[{shape:'Título',color:'#202848',x:50,y:50,size:15,angle:0}],'Cabecera',false,color??palette[0],{Título:icon+' '+name});
  const bar=element('nav','','dental-tools'),body=element('section');
  pages.forEach(id=>{const control=button(id,()=>go(id));control.setAttribute('aria-pressed',String(page===id));bar.append(control);});
  frame.classList.toggle('market-wide',wide);
  frame.replaceChildren(button(wide?'Reducir vista':'Ampliar vista',()=>{wide=!wide;draw();}),header,...(placement===placements[0]?[bar,body]:[body,bar]),status);
  body.append(element('h3',page));
  if(page==='Inicio')body.append(...links.map(id=>button(id,()=>go(id))));
  if(page==='Productos'||page==='Inventario'){
   for(const p of store.products)body.append(element('p',p.id+' · '+p.name+' · '+p.category+' · '+currency(p.price)+' · '+p.stock+' disponibles'));
   if(page==='Productos'&&!preview)productEditor(body,store,button,update,status);
  }
  if(page==='Pedidos'){
   const total=element('p');
   const value=()=>amount(Object.entries(cart).flatMap(([id,n])=>{const p=store.products.find(item=>item.id===id);return p?[{id,quantity:n,price:p.price}]:[];}));
   const refresh=()=>{total.textContent='Importe · '+currency(value());};
   for(const p of store.products){
    const count=input(body,p.name+' · '+currency(p.price)+' · disponible '+p.stock,String(cart[p.id]??0),'number');count.min='0';count.step='1';
    count.addEventListener('input',()=>{const n=Number(count.value);if(!n)delete cart[p.id];else cart[p.id]=n;refresh();});
   }
   body.append(total);refresh();
   if(!preview){
    const nextId='P-'+(store.orders.length+1);
    body.append(button('Confirmar pedido',()=>{
     const next=confirmOrder(store,nextId,cart);
     if(next===store){status.textContent='Agrega productos con cantidades enteras dentro de las existencias.';return;}
     cart=Object.create(null);status.textContent='Pedido '+nextId+' registrado. Existencias actualizadas.';go('Historial');update(next);
    }));
   }
  }
  if(page==='Historial'){
   if(!store.orders.length)body.append(element('p','Sin pedidos registrados.'));
   for(const order of store.orders){
    const row=element('article');row.append(element('p',order.id+' · '+order.date+' · '+order.state+' · '+currency(order.total)),
     element('p',order.lines.map(line=>line.id+' × '+line.quantity+' a '+currency(line.price)).join(' · ')));body.append(row);
    if(preview||['Entregado','Cancelado'].includes(order.state))continue;
    const next=select(row,'Cambiar estado',states.filter(state=>state!==order.state&&!(state==='Pendiente'&&order.state==='En preparación')));
    row.append(button('Actualizar '+order.id,()=>{
     const changed=updateOrder(store,order.id,next.value as OrderState);
     if(changed===store){status.textContent='Selecciona un estado disponible.';return;}
     status.textContent=next.value==='Cancelado'?'Pedido cancelado. Unidades devueltas una vez.':'Estado actualizado. Comprueba el historial.';update(changed);
    }));
   }
  }
  if(page==='Resumen'){
   const data=sales(store);
   body.append(element('p','Registrados '+data.registered+' · Pendientes '+data.pending+' · Entregados '+data.delivered),
    element('p','Importe de pedidos entregados · '+currency(data.total)+' · Productos disponibles '+data.available),
    element('small','El importe suma el valor de los pedidos entregados. Para calcular la ganancia harían falta los costos.'));
  }
 };
 draw();return frame;
}
export function marketSummary(data:Record<string,string[]>,market:Market){
 const box=element('section'),report=sales(market);
 box.append(element('p','Pantallas · '+(data.diseno?4:0)+' · Funciones configuradas · '+(data.codigo?.length??0)+' · Correcciones · '+(data.depurar?.filter(x=>x==='1').length??0)),
  element('p','Productos · '+market.products.length+' · Pedidos · '+report.registered+' · Entregados · '+report.delivered),
  element('p','Pruebas correctas · '+(data.pruebas?.filter(x=>x==='true').length??0)+' / 8'),
  element('p','Entrega · '+(data.entrega?.join(', ')||'Preparación básica del equipo')));
 return box;
}

export function marketScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,market:Market,commit:(next:Market)=>void,submit:(values:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={tareas:'Tablero de tareas',datos:'Base de datos',diseno:'Diseña las pantallas',codigo:'Programa con bloques',archivo:'Repositorio de proyectos',depurar:'Laboratorio de depuración',aplicacion:'Mercado Digital',pruebas:'Prueba tu aplicación',usuario:'Escucha a Rosa',personalizar:'Personaliza tu aplicación',entrega:'Prepara la entrega'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen market-screen'),status=element('p');
 status.setAttribute('role','status');
 const button:Button=(label,action)=>ui.button({label,action});
 const nav=element('nav','','dental-tools');nav.setAttribute('aria-label','Herramientas PixelWorks');
 for(const [id,label] of [['tareas','Tareas'],['codigo','Código'],['datos','Datos'],['diseno','Diseño'],['pruebas','Pruebas'],['aplicacion','Aplicación'],['personalizar','Personalizar'],['entrega','Entrega']]){
  const control=button(label,()=>open(id));control.disabled=id!==stage&&id!==main&&!marketExtras.includes(id)&&!data[id];nav.append(control);
 }
 panel.append(nav);
 const old=data[stage]??[];
 let values=()=>[] as string[];
 if(stage==='tareas'){
  const board=element('section','','software-board'),sections=columns.map(label=>{const box=element('article');box.append(element('h3',label));board.append(box);return box;});
  const fields=tasks.map((task,i)=>{
   const box=element('div'),field=select(box,task,columns,old[i]??columns[0]);field.options[0].disabled=true;
   field.addEventListener('change',()=>render());return {box,field};
  });
  const render=()=>sections.forEach((section,i)=>section.replaceChildren(section.firstElementChild!,...fields.filter(({field})=>field.value===columns[i]).map(({box})=>box)));
  panel.append(board);render();
  const links=dependencies.map(([label],i)=>select(panel,'¿Qué debe estar disponible para «'+label+'»?',tasks,old[i+8]));
  values=()=>[...fields.map(({field})=>field.value),...links.map(field=>field.value)];
 }else if(stage==='datos'){
  panel.append(element('p','Un campo describe un dato. Un registro reúne campos. La clave primaria identifica una fila y una referencia enlaza otra tabla.'));
  let offset=0;
  const fields=schema.flatMap(([table,...fields])=>{
   const area=element('fieldset');area.append(element('legend',table));panel.append(area);
   return fields.map(label=>select(area,label,['Identificador','Referencia','Texto','Importe','Entero','Fecha'],old[offset++]));
  });
  const links=relations.map((label,i)=>select(panel,'Relación '+(i+1),[label,i===0?'Pedidos → Productos':'Productos → Pedidos'],old[offset+i]));
  const local=element('section');panel.append(local);
  let marketState=market;
  const draw=()=>{
   local.replaceChildren(element('h3','Productos ↔ Detalle ↔ Pedidos'),...marketState.products.map(p=>element('p',p.id+' · '+p.name+' · '+currency(p.price)+' · '+p.stock)));
   for(const order of marketState.orders)local.append(element('p',order.id+' · '+order.lines.map(line=>line.id+' × '+line.quantity).join(', ')));
   const save=(next:Market)=>{marketState=next;commit(next);draw();};
   productEditor(local,marketState,button,save,status);
   productEditor(local,marketState,button,save,status,true);
  };
  draw();values=()=>[...fields,...links].map(field=>field.value);
 }else if(stage==='diseno'||stage==='personalizar'){
  const saved=old.length?old:data.personalizar??data.diseno??defaultStyle;
  const name=input(panel,'Nombre',saved[0]),theme=select(panel,'Estilo',themes,saved[1]),logo=select(panel,'Logotipo',icons,saved[2]);
  const placement=select(panel,'Ubicación de la navegación',placements,saved[3]),color=input(panel,'Color personalizado',saved[4],'color');
  const links=[0,1,2].map(i=>select(panel,'Acceso de inicio '+(i+1),pages.slice(1),saved[i+5]));
  const preview=element('div');panel.append(preview);
  values=()=>[name.value.trim(),theme.value,logo.value,placement.value,color.value,...links.map(field=>field.value)];
  const draw=()=>preview.replaceChildren(marketDevice(values(),market,()=>{},button,true));
  [name,theme,logo,placement,color,...links].forEach(field=>field.addEventListener('input',draw));draw();
 }else if(stage==='codigo'||stage==='depurar'){
  const programming=stage==='codigo',rows=programming?blocks:bugs,selected=rows.map((_,i)=>old[i]??''),ran=new Set<number>();
  const tabs=element('nav','','dental-tools'),content=element('section');let current=0;
  rows.forEach(([label],i)=>tabs.append(button(label,()=>{current=i;draw();})));
  const draw=()=>{
   const i=current,[label,first,second]=rows[i],output=element('p'),source=element('pre',selected[i]==='1'?second:first);
   const options=[first,second].map((block,n)=>{
    const control=button(block,()=>{selected[i]=String(n);ran.delete(i);draw();});
    control.setAttribute('aria-pressed',String(selected[i]===String(n)));return control;
   });
   content.replaceChildren(element('h3',label),element('p',programming?['Ejemplo: alta de un producto con ID nuevo.','A: 2 × S/ 8 · B: 1 × S/ 12 · C: 3 × S/ 5','Solicitan 7 unidades de un producto con 5.','Actualiza un pedido ficticio a Entregado.'][i]:'Compara el comportamiento esperado con el bloque inicial.'),...options,source,
    button('Ejecutar',()=>{
     if(!selected[i]){output.textContent='Selecciona un bloque.';return;}
     ran.add(i);
     const fixed=selected[i]===(programming?'0':'1'),fixture=initialMarket();
     const order=confirmOrder(fixture,'PRUEBA',{A:2,B:1,C:3});
     const wrongTotal=order.orders[0].lines.reduce((sum,line)=>sum+line.price+line.quantity*100,0);
     const actual=programming?[
      fixed?addProduct(fixture,{id:'TEST',name:'Producto ficticio',category:'Mercado',stock:1,price:400}).products.length+' productos':'El formulario incompleto pasaría',
      currency(fixed?order.orders[0].total:wrongTotal),fixed&&confirmOrder(fixture,'Stock',{C:7})===fixture?'Solicitud rechazada':'Stock insuficiente aceptado',
      fixed?updateOrder(order,'PRUEBA','Entregado').orders[0].state:'El historial sigue pendiente'
     ][i]:[
      currency(fixed?order.orders[0].total:wrongTotal),fixed?'Identificador repetido rechazado':'La copia se insertaría',
      fixed?'Solicitud superior a existencias rechazada':'La solicitud superaría existencias',
      fixed?'Campo obligatorio detectado':'El formulario incompleto pasaría',fixed?'Una confirmación registrada':'Dos confirmaciones previstas'
     ][i];
     output.textContent='Consola · '+actual;
    }),button('Reiniciar',()=>{selected[i]='';ran.delete(i);draw();}),output);
  };
  panel.append(tabs,content);draw();values=()=>ran.size===rows.length?selected:[];
 }else if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  files.forEach(([label,body])=>panel.append(button(label,()=>{seen.add(label);detail.replaceChildren(element('h3',label),element('p',body));})));
  panel.append(detail);values=()=>[...seen];
 }else if(stage==='aplicacion'){
  const preview=element('div');let viewed=false,store=market;
  const style=data.personalizar??data.diseno??defaultStyle;
  const commitStore=(next:Market)=>{store=next;commit(next);};
  const draw=()=>preview.replaceChildren(marketDevice(style,store,commitStore,button,false,()=>{viewed=true;}));
  panel.append(element('p','Registra un producto nuevo, consulta el catálogo y completa un pedido hasta Entregado.'),preview,
   button('Reiniciar entorno de demostración',()=>{viewed=false;commitStore(initialMarket());draw();}));
  draw();
  if(main!=='aplicacion'){panel.append(button('Volver',back));return;}
  values=()=>viewed&&store.products.some(p=>!['A','B','C'].includes(p.id))&&store.orders.some(p=>p.state==='Entregado')?['Pedido entregado']:[];
 }else if(stage==='pruebas'){
  const results=runMarketTests(data),ran=new Set<number>();
  const rows=cases.map((label,i)=>{
   const row=element('article'),report=element('p','Pendiente');report.setAttribute('role','status');
   const run=()=>{report.textContent='Ejecutando…';setTimeout(()=>{report.textContent=results[i]?'Correcto':'Fallido · Revisa los bloques y las correcciones.';ran.add(i);},120);};
   row.append(element('h3',label),report,button('Ejecutar',run));return {row,run};
  });
  panel.append(button('Ejecutar las ocho pruebas',()=>rows.forEach(row=>row.run())),...rows.map(row=>row.row),
   button('Revisar bloques',()=>open('codigo')),button('Revisar correcciones',()=>open('depurar')));
  values=()=>ran.size===cases.length?results.map(String):[];
 }else if(stage==='usuario'){
  const choices:string[]=[],detail=element('section');let turn=0;
  const draw=()=>{
   const [prompt,...options]=feedback[turn];detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+prompt));
   options.slice(0,3).forEach((label,i)=>detail.append(button(label,()=>{choices[turn]=String(i);status.textContent=options[i+3];next.disabled=false;})));
  };
  const next=button('Continuar',()=>{if(++turn===feedback.length){submit(choices);return;}status.textContent='';next.disabled=true;draw();});
  next.disabled=true;draw();panel.append(detail,status,next,button('Volver',back));return;
 }else if(stage==='entrega'){
  const steps=element('p','0.1 Prototipo → 0.5 Funciones → 0.9 Pruebas → 1.0 Entrega aprobada');
  panel.append(steps);
  const picks=new Set(old);
  for(const label of delivery){
   const control=button(label,()=>{if(!picks.delete(label))picks.add(label);control.setAttribute('aria-pressed',String(picks.has(label)));});
   control.setAttribute('aria-pressed',String(picks.has(label)));panel.append(control);
  }
  values=()=>[...picks];
 }
 panel.append(status,button('Guardar',()=>{
  const answer=values();
  if(validMarketStage(stage,answer,data))submit(answer);else status.textContent='Completa y verifica los pasos de la actividad antes de guardar.';
 }),button('Volver',back));
}
