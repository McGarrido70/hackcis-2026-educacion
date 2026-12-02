import {element,type MobileUi} from './mobileUi.ts';
import {audiences,basket,budget,claims,classes,contexts,cost,formats,ingredients,labels,metrics,notes,partners,projects,resources,sections,situations,stalls,validNutrition} from './nutrition.ts';

export function marketArt(foods:string[]=[],scene:'market'|'plate'|'food'='market'){
 const canvas=element('canvas','','river-art');canvas.width=144;canvas.height=68;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',foods.join(', ')||'Puestos del mercado de Ciudad Horizonte');
 const ctx=canvas.getContext('2d');if(!ctx)return canvas;
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const colors=['#e98b50','#70a05f','#eac86a','#a86d53','#74adc3','#ac83ae'];
 rect(0,0,144,68,'#f5dfaf');
 if(scene==='market'){
  rect(0,0,144,29,'#a9d6cd');rect(0,29,144,39,'#edc091');
  stalls.forEach(([, , , ,color],i)=>{
   const x=6+(i%3)*47,y=10+Math.floor(i/3)*27;
   rect(x,y,37,7,color);rect(x+1,y+8,35,14,'#8b604d');
   for(let j=0;j<4;j++){rect(x+3+j*8,y,4,7,'#f9e5ba');rect(x+4+j*8,y+11,5,5,colors[(j+i)%6]);}
  });
  for(const [x,y] of [[46,30],[98,33],[20,61],[120,60]]){
   rect(x,y-4,3,3,'#986444');rect(x,y-1,3,4,'#427f84');rect(x,y+3,3,2,'#463954');
  }
 }else{
  rect(16,12,112,46,'#bc8c63');rect(22,15,100,38,'#fdf2d7');rect(26,19,92,30,'#e0d2b9');
  if(scene==='food'){
   const name=foods[0]??'',group=stalls.findIndex(([,names])=>names.some(value=>value===name));
   const seed=[...name].reduce((sum,char)=>sum+char.charCodeAt(0),0),x=56,y=23;
   const color=colors[Math.max(0,group)];
   rect(x+2,y+7,29,17,color);rect(x+6,y+3,20,23,color);rect(x+9,y+8,5,5,'#f8dc9b');
   rect(x+11+seed%8,y,3,6,'#527c4d');rect(x+15,y+14,4,3,colors[(seed%6)]);
  }else foods.slice(0,18).forEach((food,i)=>{
   const group=stalls.findIndex(([,names])=>names.some(name=>name===food));
   const x=31+(i%9)*9,y=24+Math.floor(i/9)*13;
   rect(x,y,7,7,colors[Math.max(0,group)]);rect(x+1,y+1,3,2,'#fff1b0');
  });
 }
 return canvas;
}

export function nutritionScreen(ui:MobileUi,stage:string,submit:(answer:string[])=>void,back:()=>void){
 const titles:Record<string,string>={envases:'Bienestar para todos',etiquetas:'Laboratorio de etiquetas',mercado:'Mercado interactivo',canasta:'Canasta educativa comunitaria',preparacion:'Cocina demostrativa',orientacion:'Conversaciones sobre alimentación',proyecto:'Un proyecto para Nueva Esperanza',recursos:'Distribuye los recursos'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen');
 const status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const select=(parent:HTMLElement,label:string,options:readonly string[])=>{
  const row=element('label',label,'case-board-row'),control=element('select');
  control.add(new Option('Elige una opción',''));
  for(const value of options)control.add(new Option(value,value));
  row.append(control);parent.append(row);return control;
 };
 let values=()=>[] as string[];
 if(stage==='envases'||stage==='etiquetas'){
  const checked=new Set<string>(),labelPanel=element('section'),detail=element('p');
  const explanations=['Ingredientes declarados por el fabricante.','La tabla reúne información sobre proteínas, carbohidratos, grasas, fibra, vitaminas y minerales según el producto.','Esta cantidad sirve de referencia para leer la tabla del producto.','Datos de almacenamiento y vencimiento del ejemplo ficticio.','Información relevante para personas con necesidades particulares.','La afirmación del envase se puede contrastar con la ficha. Un eslogan general comunica una impresión.'];
  panel.append(element('p','Campaña y fichas de productos ficticios.'),marketArt());
  for(const [name,...data] of labels)panel.append(button(name,()=>{
   checked.add(name);status.textContent=checked.size+' / 4 envases consultados';
   labelPanel.replaceChildren(element('h3',name),...sections.map((section,i)=>button(section,()=>{
    detail.textContent=section+' · '+data[i]+' '+explanations[i];
   })),detail);
   detail.textContent='Publicidad · '+data[5];
  }));
  panel.append(labelPanel);
  if(stage==='envases')values=()=>[...checked];
  else {
   const fields=claims.map(([claim,category,reason])=>{
    const field=select(panel,claim,classes),feedback=element('small');
    panel.append(feedback);
    field.addEventListener('change',()=>{feedback.textContent=classes[category]===field.value?reason:'Revisa la categoría. '+reason;});
    return field;
   });
   values=()=>fields.map(field=>String(classes.indexOf(field.value)));
  }
 }else if(stage==='mercado'){
  const visited=new Set<string>(),foods=element('section'),detail=element('article');
  panel.append(marketArt());
  stalls.forEach(([group,names,nutrients,prep],i)=>panel.append(button(group,()=>{
   foods.replaceChildren(element('h3',group),...names.map((name,j)=>button(name,()=>{
    visited.add(group);
    const purchase=basket.find(([product])=>product===name);
    detail.replaceChildren(marketArt([name],'food'),element('h3',name),element('p',group+' · '+nutrients),
     element('p',prep),element('p','Disponibilidad ficticia · '+(j%3===2?'Según temporada':'Disponible hoy')),
     element('p','Precio ficticio · '+(purchase?.[1]??4+i+j)+' unidades'));
    status.textContent=visited.size+' / 6 puestos explorados';
   })));
   detail.replaceChildren();
  })));
  panel.append(foods,detail);values=()=>[...visited];
 }else if(stage==='canasta'||stage==='recursos'){
  const isBasket=stage==='canasta',picks:string[]=[];
  const summary=element('section'),details=element('p');
  summary.setAttribute('aria-live','polite');
  const options=isBasket?basket:budget;
  const controls=options.map(([name,price])=>button(name,()=>{
   const i=picks.indexOf(name);
   if(i>=0)picks.splice(i,1);else if(cost(picks,options)+price<=100)picks.push(name);
   update();
  }));
  const update=()=>{
   const total=cost(picks,options);
   controls.forEach((control,i)=>{
    const [name,price]=options[i],selected=picks.includes(name);
    control.textContent=(selected?'✓ ':'')+name+' · '+price+' u.';
    control.setAttribute('aria-pressed',String(selected));control.disabled=!selected&&total+price>100;
   });
   summary.replaceChildren(element('h3',total+' / 100 unidades · Quedan '+(100-total)));
   if(isBasket){
    const groups=[...new Set(basket.filter(([name])=>picks.includes(name)).map(([,,group])=>group))];
    summary.append(element('p','Variedad · '+groups.map(i=>stalls[i][0]).join(', ')),
     element('p','Accesibilidad económica · '+(100-total)+' unidades libres para ajustar la canasta'),
     element('p','Disponibilidad local · Revisa las alternativas de temporada del mercado'),
     element('p','Diversidad cultural y preparación · '+(picks.length?'Conversa con Carmen sobre preparaciones de estos grupos.':'Agrega ingredientes para explorar combinaciones.')));
   }else for(const [i,metric] of metrics.entries()){
    const planned=budget.some(([name,,tags])=>picks.includes(name)&&tags.some(tag=>tag===i));
    summary.append(element('p',metric+' · '+(planned?'Recurso asignado':'Sin recurso asignado')));
   }
  };
  panel.append(element('p',isBasket?'100 unidades ficticias para los materiales de una actividad comunitaria.':'Presupuesto ficticio. Los indicadores muestran las prioridades financiadas en el ejercicio.'),
   summary,...controls);
  if(isBasket){
   const info=select(panel,'Comparar producto y sustituciones',basket.map(([name])=>name));
   panel.append(details);
   info.addEventListener('change',()=>{
    const choice=basket.find(([name])=>name===info.value);
    if(!choice){details.textContent='';return;}
    const [name,price,group]=choice;
    const alternatives=basket.filter(([item,,tag])=>tag===group&&item!==name).map(([item,value])=>item+' ('+value+' u.)');
    details.textContent=name+' · '+price+' u. · '+stalls[group][2]+'. '+(alternatives.length?'Compara para el taller: '+alternatives.join(', '):'Explora otros ingredientes de este puesto en el mercado.');
   });
  }
  update();values=()=>picks;
 }else if(stage==='preparacion'){
  const row=element('label','Nombre de la preparación','case-board-row'),name=element('input');name.type='text';name.maxLength=60;row.append(name);
  panel.append(element('p','Combina ingredientes para ilustrar preparaciones familiares y de distintos contextos.'),row);
  const format=select(panel,'Tipo de preparación',formats),context=select(panel,'Contexto cultural',contexts);
  const note=select(panel,'Idea para el taller',notes),swap=select(panel,'Ingrediente alternativo',ingredients);
  const ingredient=select(panel,'Ingrediente',ingredients),picks:string[]=[],detail=element('div');
  const refresh=()=>detail.replaceChildren(marketArt(picks,'plate'),...picks.map((food,i)=>button('Quitar '+food,()=>{picks.splice(i,1);refresh();})));
  panel.append(button('Añadir ingrediente',()=>{
   if(!ingredient.value||picks.includes(ingredient.value))return;
   picks.push(ingredient.value);refresh();
  }),detail);
  refresh();values=()=>[name.value.trim(),format.value,context.value,note.value,swap.value,...picks];
 }else if(stage==='orientacion'){
  const responses:string[]=[],detail=element('section');let turn=0;
  const render=()=>{
   const [question,...options]=situations[turn];
   detail.replaceChildren(element('h3',(turn+1)+' / 3 · '+question));
   options.slice(0,3).forEach((label,i)=>detail.append(button(label,()=>{
    responses[turn]=String(i);status.textContent=options[i+3];advance.disabled=false;
   })));
  };
  const advance=button('Continuar',()=>{
   if(++turn===situations.length){submit(responses);return;}
   status.textContent='';advance.disabled=true;render();
  });
  advance.disabled=true;render();panel.append(detail,status,advance,button('Volver',back));return;
 }else if(stage==='proyecto'){
  const choice=select(panel,'Enfoque',projects.map(project=>project[0])),editor=element('section');
  panel.append(editor);let fields:HTMLSelectElement[]=[];
  const evidence=['Miguel y los vecinos reportaron dificultades para entender etiquetas.','Rosa y Mariana describieron barreras de precio, disponibilidad y horarios.','Carmen propuso compartir preparaciones familiares.'];
  choice.addEventListener('change',()=>{
   editor.replaceChildren();fields=[];
   const index=projects.findIndex(p=>p[0]===choice.value);
   if(index<0)return;
   const project=projects[index],activities=project.slice(2,6);
   editor.append(element('p',evidence[index]));
   fields=[select(editor,'Objetivo',[project[1]]),select(editor,'Participantes',audiences),
    select(editor,'Primera actividad',activities),select(editor,'Segunda actividad',activities),select(editor,'Institución colaboradora',partners),
    select(editor,'Recursos',resources),select(editor,'Indicador de seguimiento',[project[6]])];
  });
  values=()=>[choice.value,...fields.map(control=>control.value)];
 }
 panel.append(status,button('Guardar y volver',()=>{
  const answer=values();
  if(validNutrition(stage,answer))submit(answer);
  else status.textContent=stage==='preparacion'?'Elige al menos dos ingredientes y una alternativa distinta. Completa los datos de la preparación.':'Completa o revisa las selecciones para seguir.';
 }),button('Volver',back));
}
