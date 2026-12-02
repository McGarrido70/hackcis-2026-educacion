import {element,type MobileUi} from './mobileUi.ts';
import {contrast} from './graphic.ts';
import type {CatalogProduct} from './webDesign.ts';
import {a11y,blocks,catalog,columns,components,defaultLayout,docs,extras,fonts,htmlTasks,issueNotes,issues,journeys,jsTasks,optimizations,pageWeight,pages,palettes,products,release,seo,testLabels,validWeb,validateForm,webTests} from './webDesign.ts';

type Button=(label:string,action:()=>void)=>HTMLButtonElement;
const sizes=[1440,768,390,320,1024];
const formKinds=['Consultar disponibilidad','Pedir información'];
const defaultResponsive=['Adaptar','Proporcional','Menú accesible','Controles amplios'];
const defaultCss=['Ciruela','Sans','16','12','8','3','Flex'];
const defaultSite=['Mercado Digital','◆','Sólido','Sin galería'];
const defaultCode=['0','0','0','0','0'];
const button:Button=(label,action)=>{const b=element('button',label);b.type='button';b.addEventListener('click',action);return b;};
function select(parent:HTMLElement,label:string,options:readonly string[],initial=''){
 const row=element('label',label,'case-board-row'),field=element('select');
 field.add(new Option('Selecciona',''));for(const v of options)field.add(new Option(v,v));
 field.value=initial;row.append(field);parent.append(row);return field;
}
function input(parent:HTMLElement,label:string,initial='',type='text'){
 const row=element('label',label,'case-board-row'),field=element('input');field.type=type;field.maxLength=32;field.value=initial;
 row.append(field);parent.append(row);return field;
}
export function webPreview(data:Record<string,string[]>,width:number,broken=false,find:(i:number)=>void=()=>{}){
 const root=element('article','','web-device'),surface=element('div','','web-page');
 root.style.maxWidth=Math.min(width,1440)+'px';root.append(surface);
 const [name,icon,buttonStyle,gallery]=data.sitio??defaultSite;
 const [color,font,size,gap,radius,count,align]=data.css??defaultCss;
 const [fluid,img,menu,big]=data.responsive??defaultResponsive;
 const js=data.javascript??defaultCode,small=width<540;
 const [,foreground,bg]=palettes.find(x=>x[0]===color)??palettes[0];
 surface.style.cssText='--web-ink:'+foreground+';--web-bg:'+bg+';--web-size:'+size+'px;--web-gap:'+gap+'px;--web-radius:'+radius+'px';
 surface.style.fontFamily=font==='Serif'?'Georgia,serif':font==='Mono'?'monospace':'system-ui,sans-serif';
 surface.classList.toggle('web-broken',broken);surface.classList.toggle('web-outline',buttonStyle==='Contorno');surface.classList.toggle('web-small-controls',big==='Controles pequeños');
 const savedLayout=data.wireframe;
 const header=element('header'),nav=element('nav'),body=element('section'),notice=element('p');
 notice.setAttribute('role','status');
 header.classList.toggle('web-centered',align==='Centrado');
 header.append(element('strong',icon+' '+name));
 let current=0,selected=catalog[0],menuOpen=!small,query='',category='Todas';
 const go=(index:number)=>{current=index;render();body.querySelector('h2')?.focus();};
 pages.forEach((label,i)=>{if(i!==2)nav.append(button(label,()=>go(i)));});
 if(broken)nav.append(button('Ayuda anterior',()=>{find(5);body.replaceChildren(element('h2','Página ficticia no encontrada'));}));
 const toggle=button('Menú',()=>{
  if(broken||menu!=='Menú accesible'||js[2]!=='0'){if(broken)find(0);notice.textContent='No se abre el menú.';return;}
  menuOpen=!menuOpen;nav.hidden=!menuOpen;toggle.setAttribute('aria-expanded',String(menuOpen));
 });
 if(small){toggle.setAttribute('aria-expanded',String(menuOpen));header.append(toggle);}
 nav.hidden=!menuOpen;if(small&&broken)find(0);
 header.append(nav);surface.append(header,body,notice);
 const card=(p:CatalogProduct)=>{
  const tile=element('article'),art=element('span',p[4],'web-product-icon');
  art.setAttribute('role','img');
  if(broken){art.addEventListener('click',()=>find(6));}
  else art.setAttribute('aria-label',p[3]);
  return {tile,art};
 };
 const render=()=>{
  const heading=element('h2',pages[current]);heading.tabIndex=-1;
  body.replaceChildren(heading);notice.textContent='';
  const entries=savedLayout?.[current].split(',').map(x=>x.split(':')[0])??[];
  if(current===0){
   const hero=element('div','','web-hero'),heroArt=element('span','▧ ◆ ▥');
   heroArt.setAttribute('role','img');
   if(!broken)heroArt.setAttribute('aria-label','Canastas y productos del mercado');
   if(broken||img==='Ancho fijo')heroArt.style.minWidth=width+90+'px';
   heroArt.addEventListener('click',()=>{if(broken){find(2);find(6);notice.textContent='Imagen más ancha que su contenedor, sin descripción.';}});
   hero.append(heroArt);body.append(hero);
   const action=button(broken?'Ir':'Ver catálogo',()=>{if(broken)find(1);go(1);});
   const desc=element('p','Productos de Nueva Esperanza y solicitudes de demostración.');
   if(broken){desc.classList.add('web-faint');desc.addEventListener('click',()=>find(3));}
   body.append(desc,action);
   if(entries.includes('Contacto'))body.append(button('Consultar contacto',()=>go(3)));
   if(gallery==='Con galería'||entries.includes('Galería'))body.append(element('p',catalog.map(p=>p[4]).join(' · ')));
   if(broken){
    const fake=element('span','Oferta (control sin teclado)','web-fault-control');
    fake.addEventListener('click',()=>{find(7);notice.textContent='Este elemento responde al ratón y queda fuera del recorrido con Tab.';});
    body.append(fake,button('Inspeccionar ayuda',()=>{find(5);notice.textContent='Comprobación: enlace antiguo sin recurso.';}));
   }
  }
  if(current===1){
   const options=element('div'),search=input(options,'Buscar producto',query,'search');
   const group=select(options,'Categoría',['Todas',...new Set(catalog.map(p=>p[1]))],category);
   const list=element('div','','web-catalog');list.style.gridTemplateColumns='repeat('+columns(width,fluid==='Adaptar'&&!broken,Number(count))+', minmax(0,1fr))';
   const draw=()=>{
    query=search.value;category=group.value;
    const results=products(js[0]==='0'?query:'',js[1]==='0'?category:'Todas');
    list.replaceChildren(...results.map(p=>{
     const {tile,art}=card(p);tile.append(art,element('h3',p[0]),element('p','S/ '+p[2]),
      button('Ver '+p[0],()=>{selected=p;go(2);}));return tile;
    }));
    if(!results.length)list.append(element('p','No hay resultados.'));
   };
   search.addEventListener('input',draw);group.addEventListener('change',draw);
   body.append(options,list);draw();
  }
  if(current===2){
   const {tile,art}=card(selected);tile.append(art,element('h3',selected[0]),element('p',selected[3]),element('p','S/ '+selected[2]),
    button('Enviar solicitud',()=>go(3)));body.append(tile);
  }
  if(current===3){
   const form=element('form');form.noValidate=true;
   const kind=select(form,'Tipo de solicitud',formKinds),amount=input(form,'Cantidad solicitada','','number');
   amount.min='1';amount.max='20';
   if(broken){
    select(form,'Color favorito (campo innecesario)',['Azul','Verde','Naranja']);
    form.append(element('p','El formulario original también pedía información ajena a la solicitud.'),button('Inspeccionar campos extra',()=>find(4)));
   }
   const send=element('button','Registrar solicitud ficticia');send.type='submit';form.append(send);
   form.addEventListener('submit',event=>{
    event.preventDefault();
    if(js[3]==='0'&&!validateForm(kind.value,Number(amount.value))){
     notice.textContent='Selecciona un tipo y una cantidad entera entre 1 y 20.';return;
    }
    notice.textContent=js[4]==='0'?'Solicitud ficticia registrada en esta vista.':'La vista guardó el ejemplo sin mostrar una confirmación.';
   });
   body.append(form,element('p','Contacto de demostración · Punto Local'));
  }
  if(entries.includes('Pie'))body.append(element('footer',name+' · Ciudad Horizonte'));
 };
 render();return root;
}
export function webSummary(data:Record<string,string[]>){
 const box=element('section'),tests=webTests(data);
 box.append(element('p','Problemas identificados · '+(data.auditoria?.length??0)+' · Pantallas diseñadas · '+(data.wireframe?.length??0)),
  element('p','Estilo · '+(data.css?.slice(0,2).join(' / ')||'Pendiente')+' · Interacciones verificadas · '+(data.javascript?.filter(x=>x==='0').length??0)),
  element('p','Pruebas correctas · '+tests.filter(Boolean).length+' / 8 · Recursos del ejercicio · '+pageWeight(data.rendimiento??[]).toFixed(2)+' MB'));
 return box;
}

export function webScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(values:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={auditoria:'Auditoría del sitio anterior',ux:'Laboratorio de UX',wireframe:'Editor de wireframes',html:'Bloques HTML',css:'Estilos CSS',archivo:'Repositorio de diseños',responsive:'Laboratorio responsive',javascript:'Interacciones JavaScript',accesibilidad:'Accesibilidad web',rendimiento:'Recursos web',sitio:'Construye tu página',seo:'Posicionamiento básico',pruebas:'Pruebas con usuarios',publicacion:'Publicación y mantenimiento'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen web-lab'),status=element('p');
 status.setAttribute('role','status');
 const controls=element('nav','','dental-tools');controls.setAttribute('aria-label','Herramientas web');
 for(const [id,label] of [['wireframe','Estructura'],['css','Diseño'],['html','HTML'],['javascript','Código'],['responsive','Responsive'],['pruebas','Pruebas'],['sitio','Vista previa'],['rendimiento','Recursos'],['seo','SEO'],['publicacion','Publicación']]){
  const tab=ui.button({label,action:()=>open(id)});tab.disabled=id!==main&&id!==stage&&!extras.includes(id)&&!data[id];tab.setAttribute('aria-pressed',String(id===stage));controls.append(tab);
 }
 panel.append(controls);
 const old=data[stage]??[];
 let answer=()=>[] as string[];
 const withPreview=(parent:HTMLElement,read:()=>Record<string,string[]>,original=false,multi=false)=>{
  const options=sizes.map((n,i)=>['Computadora','Tablet','Celular','Celular estrecho','Escritorio compacto'][i]+' · '+n+' px');
  const width=select(parent,'Dispositivo',options,options[2]),view=element('div');
  let expanded=false;
  const draw=()=>{
   const size=sizes[Math.max(0,width.selectedIndex-1)];
   view.replaceChildren(...(multi?[1440,768,390]:[size]).map(n=>{
    const section=element('section');section.append(element('h3',n+' px virtuales'),webPreview(read(),n,original));return section;
   }));
   view.classList.toggle('web-expanded',expanded);
  };
  width.addEventListener('change',draw);
  parent.append(button('Ampliar o reducir vista',()=>{expanded=!expanded;draw();}),view);
  draw();return draw;
 };
 if(stage==='auditoria'){
  const seen=new Set<string>(),list=element('section'),view=element('div'),options=['Computadora','Tablet','Celular'];
  const device=select(panel,'Dispositivo',options,'Celular');
  const discover=(i:number)=>{seen.add(issues[i]);status.textContent=issues[i]+' · '+issueNotes[i];list.textContent=[...seen].join(' · ');};
  const draw=()=>view.replaceChildren(webPreview({},sizes[Math.max(0,device.selectedIndex-1)],true,discover));
  device.addEventListener('change',draw);panel.append(view,list,element('p','Prueba el menú, el catálogo, las imágenes, el formulario y la navegación con Tab.'));
  issues.forEach((label,i)=>panel.append(button('Registrar · '+label,()=>discover(i))));draw();
  answer=()=>issues.filter(label=>seen.has(label));
 }else if(stage==='ux'){
  const labels=['Andrea busca un producto en su celular','Gabriel quiere consultar las características','Carmen quiere enviar una solicitud'];
  const fields=journeys.map((route,i)=>select(panel,labels[i],[route.join(' → '),[...route].reverse().join(' → '),route[0]+' → Promociones → '+route[2]],old[i]));
  fields.forEach((field,i)=>field.addEventListener('change',()=>{status.textContent=field.value===journeys[i].join(' → ')?'Tres pasos claros para completar el recorrido.':'Revisa el orden y elimina el paso que distrae.';}));
  answer=()=>fields.map(field=>field.value);
 }else if(stage==='wireframe'){
  const dataRows=old.length?old.map(row=>row.split(',')):defaultLayout.map(row=>row.map(name=>name+':1'));
  const history:string[][][]=[],canvas=element('div','','web-wireframe'),page=select(panel,'Página',pages,pages[0]);
  const add=select(panel,'Componente',components);
  const preview=element('section');
  preview.hidden=true;
  const draw=()=>{
   const i=Math.max(0,page.selectedIndex-1);
   canvas.replaceChildren(...dataRows[i].map((item,n)=>{
    const [name,size]=item.split(':'),tile=element('article');tile.style.gridColumn='span '+size;
    tile.append(element('strong',name),button('↑',()=>change(()=>{
     if(n>0)[dataRows[i][n-1],dataRows[i][n]]=[dataRows[i][n],dataRows[i][n-1]];
    })),button('Ancho',()=>change(()=>{dataRows[i][n]=name+':'+(size==='1'?'2':'1');})),
    button('Duplicar',()=>change(()=>{if(dataRows[i].length<14)dataRows[i].splice(n,0,item);})),button('Quitar',()=>change(()=>{dataRows[i].splice(n,1);})));
    return tile;
   }));
   if(!preview.hidden)preview.replaceChildren(webPreview({...data,wireframe:dataRows.map(row=>row.join(','))},390));
  };
  const change=(mutate:()=>void)=>{history.push(dataRows.map(row=>[...row]));mutate();draw();};
  page.options[0].disabled=true;page.addEventListener('change',draw);
  panel.append(button('Agregar',()=>change(()=>{const row=dataRows[page.selectedIndex-1];if(add.value&&row.length<14)row.push(add.value+':1');})),
   button('Deshacer',()=>{const last=history.pop();if(last){dataRows.splice(0,4,...last);draw();}}),
   button('Vista previa del sitio',()=>{preview.hidden=!preview.hidden;draw();}),canvas,preview);
  draw();answer=()=>dataRows.map(row=>row.join(','));
 }else if(stage==='html'){
  const seq=htmlTasks.map((_,i)=>old[i]?.split(',')??[]),tabs=element('div','','dental-tools'),out=element('section');
  let current=0;
  const draw=()=>{
   const [name,hint]=htmlTasks[current],row=seq[current],preview=element('div');
   let container:HTMLElement=preview;
   row.forEach((tag,i)=>{
    const node=element(tag as keyof HTMLElementTagNameMap,tag==='img'?'':tag);
    if(node instanceof HTMLImageElement){node.alt='Canasta local';node.src='data:image/gif;base64,R0lGODlhAQABAAAAACw=';}
    if(node instanceof HTMLButtonElement)node.type='button';
    container.append(node);
    if(i===0&&['header','article','form'].includes(tag))container=node;
   });
   out.replaceChildren(element('h3',name),element('p',hint+' · Usa elementos con significado para describir la estructura.'),
    element('pre',row.map(tag=>tag==='img'||tag==='input'?'<'+tag+'>':'<'+tag+'></'+tag+'>').join('\n')),preview);
  };
  htmlTasks.forEach(([name],i)=>tabs.append(button(name,()=>{current=i;draw();})));
  panel.append(tabs,...blocks.map(tag=>button(tag,()=>{if(seq[current].length<15)seq[current].push(tag);draw();})),
   button('Quitar último',()=>{seq[current].pop();draw();}),out);
  draw();answer=()=>seq.map(row=>row.join(','));
 }else if(stage==='css'){
  const sets=[palettes.map(row=>row[0]),fonts,['14','16','18'],['6','12','18'],['2','8','14'],['2','3','4'],['Flex','Centrado']];
  const fields=sets.map((options,i)=>select(panel,['Paleta','Familia','Tamaño','Separación','Borde redondeado','Columnas en escritorio','Encabezado'][i],options,old[i]??defaultCss[i]));
  answer=()=>fields.map(field=>field.value);
  const preview=element('section'),snippet=element('pre');panel.append(snippet,preview);
  const update=withPreview(preview,()=>({...data,css:answer()}));
  const draw=()=>{const [col,font,size,gap,radius,cols,align]=answer(),[,ink,bg]=palettes.find(row=>row[0]===col)??palettes[0];
   snippet.textContent='color: '+ink+'; background: '+bg+'; font-family: '+font+'; font-size: '+size+'px; padding: '+gap+'px; border-radius: '+radius+'px;\nheader { display: '+(align==='Flex'?'flex':'block')+'; }\n.catalogo { display: grid; grid-template-columns: repeat('+cols+', 1fr); }';update();};
  fields.forEach(field=>field.addEventListener('change',draw));draw();
 }else if(stage==='archivo'){
  const seen=new Set<string>(),box=element('article');
  docs.forEach(([title,body])=>panel.append(button(title,()=>{seen.add(title);box.replaceChildren(element('h3',title),element('p',body));})));
  panel.append(box);answer=()=>docs.flatMap(([title])=>seen.has(title)?[title]:[]);
 }else if(stage==='responsive'){
  const fields=[['Adaptar','Fijo'],['Proporcional','Ancho fijo'],['Menú accesible','Menú oculto'],['Controles amplios','Controles pequeños']].map((options,i)=>select(panel,['Columnas','Imágenes','Menú','Botones y campos'][i],options,old[i]??defaultResponsive[i]));
  answer=()=>fields.map(field=>field.value);
  const snippet=element('pre'),preview=element('section');panel.append(snippet,preview);
  const update=withPreview(preview,()=>({...data,responsive:answer()}));
  const draw=()=>{snippet.textContent='@media (max-width: 539px) { .catalogo { grid-template-columns: '+(fields[0].value==='Adaptar'?'1fr':'repeat(3, 1fr)')+'; } }';update();};
  fields.forEach(field=>field.addEventListener('change',draw));draw();
  const before=element('details');before.append(element('summary','Comparar con la página anterior'),webPreview({},390,true));panel.append(before);
 }else if(stage==='javascript'){
  const selected=jsTasks.map((_,i)=>old[i]??''),tested=new Set<number>();
  const work=element('div'),excerpt=element('pre'),views=element('div');let current=0;
  const draw=()=>{
   const [label,...options]=jsTasks[current];
   work.replaceChildren(element('h3',label),...options.map((value,i)=>{
    const b=button(value,()=>{selected[current]=String(i);tested.delete(current);draw();});b.setAttribute('aria-pressed',String(selected[current]===String(i)));return b;
   }),button('Ejecutar',()=>{
    if(!selected[current])return;
    tested.add(current);const code=[selected[1],selected[2],selected[0],selected[3],selected[4]].map(x=>x||'1');
    views.replaceChildren(webPreview({...data,javascript:code},390));status.textContent='Consola · Prueba la interacción seleccionada en la vista.';
   }),button('Reiniciar',()=>{selected[current]='';tested.delete(current);views.replaceChildren();draw();}));
   const snippets=['menu.toggle()','productos.filter(texto)','productos.filter(categoría)','validar(tipo, cantidad)','mostrarConfirmación()'];
   excerpt.textContent=selected[current]==='0'?snippets[current]:selected[current]==='1'?'// El bloque actual omite la comprobación o el cambio':'// Selecciona un bloque';
  };
  panel.append(...jsTasks.map(([title],i)=>button(title,()=>{current=i;draw();})),work,excerpt,views);
  draw();answer=()=>tested.size===5?[selected[1],selected[2],selected[0],selected[3],selected[4]]:[];
 }else if(stage==='accesibilidad'){
  const col=select(panel,'Contraste',palettes.map(row=>row[0]),old[0]??palettes[0][0]),ratio=element('p');
  const check=()=>{
   const [,ink,bg]=palettes.find(row=>row[0]===col.value)??palettes[0];
   ratio.textContent=contrast(ink,bg).toFixed(2)+' : 1 · WCAG 2.2 AA · 4,5:1 para texto normal y 3:1 para texto grande. El ejercicio cubre criterios concretos.';
   ratio.style.color=ink;ratio.style.background=bg;
  };
  col.addEventListener('change',check);panel.append(ratio);check();
  const decoration=select(panel,'Imagen decorativa',['Decorativa: alternativa vacía','Decorativa: repetir el título'],old[1]);
  const fields=a11y.map(([label,...options],i)=>select(panel,label,options,old[i+2]));
  const focus=button('Prueba el foco con Tab',()=>{status.textContent='El foco se muestra con un contorno visible.';});panel.append(focus);
  answer=()=>[col.value,decoration.value,...fields.map(field=>field.value)];
 }else if(stage==='rendimiento'){
  const picked=new Set(old),result=element('p');
  const render=()=>{result.textContent='Paquete inicial · 11,60 MB · Paquete configurado · '+pageWeight([...picked]).toFixed(2)+' MB · '+picked.size+' cambios'+(picked.has(optimizations[2])?' · Las imágenes no esenciales se difieren.':'');};
  panel.append(...optimizations.map(label=>{
   const b=button(label,()=>{if(!picked.delete(label))picked.add(label);b.setAttribute('aria-pressed',String(picked.has(label)));render();});
   b.setAttribute('aria-pressed',String(picked.has(label)));return b;
  }),result);render();answer=()=>[...picked];
 }else if(stage==='sitio'){
  const saved=old.length?old:defaultSite,name=input(panel,'Nombre del sitio',saved[0]),icon=select(panel,'Icono',['◆','✦','▣'],saved[1]);
  const style=select(panel,'Botones',['Sólido','Contorno'],saved[2]),gallery=select(panel,'Galería',['Con galería','Sin galería'],saved[3]);
  answer=()=>[name.value.trim(),icon.value,style.value,gallery.value];
  const area=element('section'),devices=element('details'),before=element('details');
  devices.append(element('summary','Presentación en tres dispositivos'));before.append(element('summary','Comparar con el sitio original'),webPreview({},390,true));
  panel.append(area,devices,before);
  const read=()=>({...data,sitio:answer()});
  const draw=withPreview(area,read),drawAll=withPreview(devices,read,false,true);
  [name,icon,style,gallery].forEach(field=>field.addEventListener('input',()=>{draw();drawAll();}));
 }else if(stage==='seo'){
  const result=element('article');
  const fields=seo.map(([label,...options],i)=>{
   const field=select(panel,label,options,old[i]);
   field.addEventListener('change',()=>result.replaceChildren(element('h3',field.value),element('p','VISTA FICTICIA · Mercado Digital › '+label),element('p','Encuentra productos de Nueva Esperanza y consulta sus características.')));
   return field;
  });
  panel.append(result);answer=()=>fields.map(field=>field.value);
 }else if(stage==='pruebas'){
  const results=webTests(data),ran=new Set<number>();
  const entries=testLabels.map((label,i)=>{
   const card=element('article'),report=element('p','Pendiente');report.setAttribute('role','status');
   const run=()=>{report.textContent='Ejecutando…';setTimeout(()=>{report.textContent=results[i]?'Correcto':'Fallido · Revisa la configuración guardada.';ran.add(i);},140);};
   card.append(element('h3',label),report,button('Ejecutar',run));return {card,run};
  });
  panel.append(button('Ejecutar las ocho pruebas',()=>entries.forEach(entry=>entry.run())),...entries.map(entry=>entry.card));
  answer=()=>ran.size===8?results.map(String):[];
 }else if(stage==='publicacion'){
  const picked=new Set(old);
  panel.append(element('p','Dominio: nombre del sitio. Alojamiento: entrega los archivos. Frontend: interfaz. Backend: servicios. HTTPS: protege el transporte. Mantenimiento: revisa cambios y contenidos.'));
  for(const label of release){
   const b=button(label,()=>{if(!picked.delete(label))picked.add(label);b.setAttribute('aria-pressed',String(picked.has(label)));});
   b.setAttribute('aria-pressed',String(picked.has(label)));panel.append(b);
  }
  answer=()=>[...picked];
 }
 if(stage==='sitio'&&main!=='sitio'&&main==='')panel.append(button('Volver',back));
 else panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(validWeb(stage,values,data))submit(values);else status.textContent='Completa el ejercicio y revisa las selecciones antes de guardar.';
 }),button('Volver',back));
}
