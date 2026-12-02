import {element,type MobileUi} from './mobileUi.ts';
import {dataGraph} from './dataScienceUi.ts';
import {areas,assignments,breakEven,budget,businesses,clients,days,difference,docs,duties,extras,furniture,problemChoices,ratios,stock,sum,supplierCost,suppliers,team,validEnterprise,week} from './enterprise.ts';

export function shopArt(layout:string[]=[]){
 const box=element('div','','enterprise-grid enterprise-preview');
 for(let i=0;i<64;i++)box.append(element('span',layout[i]?['▤','▰','▣','◆','▥','▧','●','■','✦','◇','·'][furniture.indexOf(layout[i])]:'·'));
 box.setAttribute('aria-label','Vista del plano del establecimiento');return box;
}
export function enterpriseSummary(data:Record<string,string[]>){
 const box=element('section'),result=week(data).at(-1);
 box.append(element('h3',data.negocio?.[1]??'Centro Comercial Aurora'),shopArt(data.local));
 if(result)box.append(element('p','Ventas S/ '+result.revenue+' · Resultado S/ '+result.result+' · Efectivo S/ '+result.cash),
  element('p','Inventario restante '+result.stock+' · Obligaciones pendientes S/ '+result.owing));
 return box;
}
export function enterpriseScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={areas:'Organigrama',inventario:'Verifica el almacén',proveedores:'Negocia con proveedores',precio:'Costo y precio',archivo:'Los registros de Aurora',negocio:'Elige tu negocio',local:'Construye tu local',equipo:'Organiza el equipo',presupuesto:'Capital inicial',semana:'Siete días como empresario',clientes:'Atiende a tus clientes',caja:'Libro de caja',resultados:'Resultados',equilibrio:'Punto de equilibrio',problemas:'Problemas del negocio',campana:'Estrategia comercial'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen enterprise-screen'),status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas del negocio');
 for(const [id,label] of [['local','Local'],['inventario','Inventario'],['equipo','Equipo'],['presupuesto','Presupuesto'],['semana','Jornadas'],...extras.map(x=>[x,titles[x]])]){
  const b=button(label,()=>open(id));b.disabled=id!==stage&&id!==main&&!data[id]&&!extras.includes(id);b.setAttribute('aria-pressed',String(id===stage));tabs.append(b);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],value='')=>{
  const row=element('label',label,'case-board-row'),input=element('select');input.add(new Option('Selecciona',''));
  options.forEach(x=>input.add(new Option(x,x)));input.value=value;row.append(input);parent.append(row);return input;
 };
 const field=(label:string,value='',numeric=false)=>{
  const row=element('label',label,'case-board-row'),input=element('input');
  input.type=numeric?'number':'text';input.value=value;input.maxLength=32;if(numeric)input.step='1';
  row.append(input);panel.append(row);return input;
 };
 let answer=()=>[] as string[];
 if(stage==='areas'||stage==='equipo'){
  const names=stage==='areas'?duties.map(([name])=>name):team;
  const fields=names.map((name,i)=>select(panel,stage==='equipo'?name+' · Experiencia en '+assignments[i].toLowerCase():name,areas,old[i]));
  const report=element('p');
  const draw=()=>{report.textContent=areas.map(x=>x+' · '+fields.filter(f=>f.value===x).length).join(' / ');};
  fields.forEach(x=>x.addEventListener('change',draw));panel.append(report);draw();answer=()=>fields.map(x=>x.value);
 }else if(stage==='inventario'){
  const fields=stock.map(([name,recorded,physical],i)=>{
   const count=element('p',name+' · Registro '+recorded+' · Conteo '+physical);panel.append(count);
   const input=field('Diferencia física menos registrada',old[i],true);
   panel.append(button('Verificar '+name,()=>{status.textContent=name+' · Diferencia '+difference(recorded,physical)+' · El conteo comprobado es '+physical+'.';}));
   return input;
  });answer=()=>fields.map(x=>x.value);
 }else if(stage==='proveedores'){
  suppliers.forEach(([name,price,time,min,availability])=>panel.append(element('p',name+' · S/ '+price+' por unidad · '+time+' días · Mínimo '+min+' · '+availability)));
  const need=select(panel,'Tipo de compra',['Urgente','Planificada'],old[0]),pick=select(panel,'Proveedor',suppliers.map(x=>x[0]),suppliers[Number(old[1])]?.[0]),units=field('Unidades',old[2],true);
  const draw=()=>{const s=suppliers[pick.selectedIndex-1];status.textContent=s?'Costo S/ '+Number(units.value)*s[1]+' · '+s[2]+' días · Compra hasta S/ 3000. La urgente necesita entrega en dos días.':'';};
  [pick,need,units].forEach(x=>x.addEventListener('input',draw));draw();answer=()=>[need.value,String(pick.selectedIndex-1),units.value];
 }else if(stage==='precio'){
  panel.append(element('p','Costo estimado por unidad · S/ 15. Con precio S/ 20, quedan S/ 5 antes de otros gastos.'));
  const cost=field('Costo de referencia',old[0]??'15',true),price=field('Precio de venta',old[1]??'20',true);
  const draw=()=>{const r=ratios(Number(cost.value),Number(price.value));status.textContent=Number(cost.value)>0&&Number(price.value)>0?'Diferencia S/ '+r.difference+' · Margen '+r.margin.toFixed(2)+' % · Incremento sobre costo '+r.markup.toFixed(2)+' %':'';};
  [cost,price].forEach(x=>x.addEventListener('input',draw));draw();answer=()=>[cost.value,price.value];
 }else if(stage==='archivo'){
  const seen=new Set<string>(),detail=element('article');
  docs.forEach(([title,body])=>panel.append(button(title,()=>{seen.add(title);detail.replaceChildren(element('h3',title),element('p',body));})));
  panel.append(detail);answer=()=>docs.flatMap(([name])=>seen.has(name)?[name]:[]);
 }else if(stage==='negocio'){
  const pick=select(panel,'Negocio',businesses.map(x=>x[0]),businesses[Number(old[0])]?.[0]),name=field('Nombre del establecimiento',old[1]);
  pick.addEventListener('change',()=>{const choice=businesses[pick.selectedIndex-1];status.textContent=choice?choice[1]+' · Costo inicial S/ '+choice[2]+' por unidad':'';});
  answer=()=>[String(pick.selectedIndex-1),name.value.trim()];
 }else if(stage==='local'){
  let cells=old.length?[...old]:Array<string>(64).fill(''),selected='',moving=-1;
  const history:string[][]=[],grid=element('div','','enterprise-grid'),tool=select(panel,'Elemento',['Retirar','Mover',...furniture],'Estantería');selected=tool.value;
  tool.addEventListener('change',()=>{selected=tool.value;moving=-1;});
  const draw=()=>{
   grid.replaceChildren(...cells.map((name,i)=>{
    const b=button(name?name.slice(0,2):'·',()=>{
     if(i%8===3&&selected!=='Retirar'&&selected!=='Mover'&&selected!=='Circulación'){status.textContent='Mantén libre el pasillo.';return;}
     if(selected==='Mover'&&moving<0){if(name)moving=i;return;}
     if(!selected||selected==='Mover'&&i%8===3||selected==='Mover'&&name)return;
     history.push([...cells]);
     if(selected==='Mover'){cells[i]=cells[moving];cells[moving]='';moving=-1;}
     else cells[i]=selected==='Retirar'?'':selected;
     draw();
    });b.setAttribute('aria-label','Casilla '+(i+1)+' · '+(name||'Libre'));return b;
   }));
   status.textContent=cells.filter(Boolean).length+' elementos · Mantén libre la columna de circulación.';
  };
  panel.append(grid,button('Deshacer',()=>{const last=history.pop();if(last){cells=last;moving=-1;draw();}}),button('Ejemplo editable',()=>{
   history.push([...cells]);cells=Array(64).fill('');cells[1]='Estantería';cells[14]='Caja';cells[48]='Almacén';draw();
  }));draw();answer=()=>cells;
 }else if(stage==='presupuesto'){
  const fields=budget.map((name,i)=>field(name,old[i]??['700','100','0','0','0','0','1000','0'][i],true));
  const draw=()=>{const purchase=supplierCost(data.proveedores??[]),total=sum(fields.map(x=>Number(x.value)))+purchase;status.textContent='Pedido inicial S/ '+purchase+' · Comprometidos S/ '+total+' / 10 000 · Por asignar S/ '+(10000-total);};
  fields.forEach(x=>x.addEventListener('input',draw));draw();answer=()=>fields.map(x=>x.value);
 }else if(stage==='semana'){
  const picks:string[]=[],view=element('section'),report=element('article');
  let i=0;
  const draw=()=>{
   if(i===days.length){view.replaceChildren(element('h3','Semana completa'),button('Repetir semana',()=>{picks.length=0;i=0;report.replaceChildren();draw();}));return;}
   const [name,a,b,note]=days[i];
   view.replaceChildren(element('h3','Día '+(i+1)+' · '+name),element('p',note),...[a,b].map((label,n)=>button(label,()=>{
    picks.push(String(n));i++;
    const r=week({...data,semana:picks}).at(-1)!;
    report.replaceChildren(element('p','Día '+i+' · '+r.sold+' ventas de '+r.demand+' solicitudes · '+r.stock+' unidades en almacén'),
     element('p','Efectivo S/ '+r.cash+' · Resultado acumulado S/ '+r.result+' · Obligaciones S/ '+r.owing));draw();
   })));
  };
  panel.append(element('p',data.negocio?.[1]??'Mercado piloto'),shopArt(data.local),report,view);draw();answer=()=>picks;
 }else if(stage==='caja'||stage==='resultados'){
  panel.append(enterpriseSummary(data));
  const value=field(stage==='caja'?'Saldo final: 2500 + 1200 − 600 − 300':'Resultado: 5000 − 2800 − 1500',old[0],true);
  const fields=stage==='caja'?['Ventas cobradas','Proveedor','Operación'].map((label,i)=>select(panel,label,['Cobro','Pago','Gasto'],old[i+1])):
   [select(panel,'¿Qué diferencia hay?',['Resultado y caja son distintos','Resultado y caja siempre coinciden'],old[1])];
  answer=()=>[value.value,...fields.map(x=>x.value)];
 }else if(stage==='equilibrio'){
  const p=field('Precio','25',true),v=field('Costo variable','15',true),f=field('Costos fijos','1000',true),result=element('div');
  const draw=()=>{
   const n=breakEven(Number(p.value),Number(v.value),Number(f.value));
   const max=Math.min(10000,Math.max(120,(n??120)*1.2));
   result.replaceChildren(element('p',n===null?'El precio no cubre el costo variable.':'Equilibrio · '+n+' unidades'),
    dataGraph('Líneas',[[0,0],[max,max*Number(p.value)]],{lines:[[[0,Number(f.value)],[max,max*Number(v.value)+Number(f.value)]]],axes:'Unidades / soles'}));
  };
  [p,v,f].forEach(x=>x.addEventListener('input',draw));panel.append(result);draw();
  const value=field('Unidades en el ejemplo original',old[0],true);answer=()=>[value.value];
 }else if(stage==='clientes'||stage==='problemas'){
  const rows=stage==='clientes'?clients.map(([name,choice])=>[name,choice,'Ofrecer lo mismo a todos']):problemChoices;
  const fields=rows.map(([name,...options],i)=>select(panel,name,options,stage==='clientes'?old[i]:options[Number(old[i])]));
  answer=()=>fields.map((x,i)=>stage==='clientes'?x.value:String(rows[i].slice(1).indexOf(x.value)));
 }else if(stage==='campana'){
  const name=field('Nombre',old[0]),channel=select(panel,'Canal',['Digital','Impresos','Exhibición','Promociones','Comunidad','Identidad'],old[1]),spend=field('Presupuesto ficticio · hasta S/ 500',old[2],true);
  const message=select(panel,'Mensaje',['Oferta clara','Fidelización','Productos locales'],old[3]),poster=element('article','','gastro-menu');
  const draw=()=>poster.replaceChildren(element('h3','◆ '+name.value),element('p',channel.value+' · '+message.value));
  [name,channel,message].forEach(x=>x.addEventListener('input',draw));panel.append(poster);draw();
  answer=()=>[name.value.trim(),channel.value,spend.value,message.value];
 }
 if(main||stage!=='semana')panel.append(status,button('Guardar',()=>{
  const values=answer(),allocation=stage==='presupuesto'?values:data.presupuesto;
  const purchase=stage==='proveedores'?values:data.proveedores;
  if(allocation&&purchase&&sum(allocation.map(Number))+supplierCost(purchase)>10000){status.textContent='La asignación y el pedido inicial superan el capital.';return;}
  if(validEnterprise(stage,values))submit(values);else status.textContent='Completa la actividad y revisa los datos.';
 }));
 panel.append(button('Volver',back));
}
