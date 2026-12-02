import {element,type MobileUi} from './mobileUi.ts';
import {accounts,archive,bank,corrections,desk,documents,ethics,extras,journalFrom,ledger,operations,payables,receivables,review,statements,statuses,types,validBalance} from './balance.ts';

export function balanceSummary(data:Record<string,string[]>){
 const section=element('section'),r=statements(journalFrom(data));
 section.append(element('h3','Proyecto Balance Aurora'),element('p','Activos S/ '+r.assets+' · Pasivos S/ '+r.liabilities+' · Patrimonio S/ '+r.equity),
  element('p','Ventas S/ '+r.sales+' · Resultado bruto S/ '+r.gross+' · Resultado S/ '+r.result),
  element('p','Asientos · '+(data.diario?.length??0)+' · Revisión documental · '+(data.errores?.length??0)+' registros'));
 return section;
}
export function balanceScreen(ui:MobileUi,stage:string,main:string,data:Record<string,string[]>,submit:(v:string[])=>void,back:()=>void,open:(id:string)=>void){
 const titles:Record<string,string>={documentos:'Mesa de comprobantes',cuentas:'Plan de cuentas',partida:'Debe y haber',venta:'Registra una venta',diario:'Libro diario',mayor:'Libro mayor',archivo:'Archivo de discrepancias',bancos:'Conciliación bancaria',cobrar:'Cuentas por cobrar',pagar:'Cuentas por pagar',existencias:'Inventario valorizado',comprobacion:'Balance de comprobación',estados:'Estados financieros',errores:'Revisión documental',etica:'Ética contable',escritorio:'Estación de trabajo'};
 const panel=ui.screen(titles[stage],'quest-overlay economic-screen balance-screen'),status=element('p');status.setAttribute('role','status');
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 const tabs=element('nav','','dental-tools');tabs.setAttribute('aria-label','Herramientas contables');
 for(const id of ['documentos','diario','mayor','bancos','estados',...extras]){
  const b=button(titles[id],()=>open(id));b.disabled=id!==stage&&id!==main&&!data[id]&&!extras.includes(id);b.setAttribute('aria-pressed',String(id===stage));tabs.append(b);
 }
 panel.append(tabs);
 const old=data[stage]??[];
 const select=(parent:HTMLElement,label:string,options:readonly string[],value='')=>{
  const row=element('label',label,'case-board-row'),input=element('select');input.add(new Option('Selecciona',''));
  options.forEach(x=>input.add(new Option(x,x)));input.value=value;row.append(input);parent.append(row);return input;
 };
 const number=(parent:HTMLElement,label:string,value='')=>{
  const row=element('label',label,'case-board-row'),input=element('input');input.type='number';input.step='1';input.value=value;
  row.append(input);parent.append(row);return input;
 };
 let answer=()=>[] as string[];
 if(stage==='documentos'||stage==='cuentas'){
  const options=stage==='documentos'?documents.map(row=>row[1]):types;
  const fields=(stage==='documentos'?documents.map(row=>row[0]):accounts).map((name,i)=>select(panel,name,options,old[i]));
  if(stage==='cuentas')fields.push(select(panel,'Pasivos S/ 5000 y patrimonio S/ 10 000. ¿Activos?',['5000','10000','15000'],old[10]));
  answer=()=>fields.map(x=>x.value);
 }else if(stage==='partida'||stage==='venta'||stage==='diario'){
  const first=stage==='venta'?4:0,last=stage==='partida'?4:stage==='venta'?5:operations.length;
  const used=operations.slice(first,last),picked=used.map((_,i)=>old[i]??(stage==='diario'?(i===4?data.venta?.[0]:data.partida?.[i])??'':''));
  const detail=element('section'),selector=select(panel,'Operación',used.map(row=>row[0]),used[0][0]);selector.options[0].disabled=true;
  const draw=()=>{
   const i=selector.selectedIndex-1,[id,label,expected]=used[i];
   detail.replaceChildren(element('h3',label));
   const lines=expected.map((_,n)=>{
    const [d,c,a]=(picked[i].split('|')[n]??'').split(':');
    const card=element('fieldset');card.append(element('legend','Movimiento '+(n+1)));detail.append(card);
    return [select(card,'Debe',accounts,accounts[Number(d)]),select(card,'Haber',accounts,accounts[Number(c)]),number(card,'Importe (S/)',a)] as const;
   });
   detail.append(button('Comprobar '+id,()=>{
    const candidate=lines.map(([d,c,a])=>[accounts.indexOf(d.value),accounts.indexOf(c.value),a.value].join(':')).join('|');
    const complete=stage==='diario'?operations.map(([op],n)=>op===id?candidate:picked[n]):[...picked];
    if(stage!=='diario')complete[i]=candidate;
    const journal={[id]:candidate};
    const result=ledger(journal);
    if(!result.some(row=>row.debit>0)){status.textContent='El asiento debe concordar con el documento: debe, haber e importe.';return;}
    picked[i]=candidate;status.textContent=validBalance(stage,complete,data)?'Todos los asientos quedaron comprobados.':id+' comprobado. Continúa con el siguiente.';
   }));
  };
  panel.append(detail);selector.addEventListener('change',draw);draw();answer=()=>picked;
 }else if(stage==='mayor'||stage==='comprobacion'||stage==='estados'){
  const rows=ledger(journalFrom(data));
  panel.append(element('p','Caso principal · Libro diario de Aurora'));
  if(stage==='mayor'){
   const fields=accounts.map((name,i)=>number(panel,name+' · Debe '+rows[i].debit+' · Haber '+rows[i].credit+' · Saldo (debe menos haber)',old[i]));
   answer=()=>fields.map(x=>x.value);
  }else if(stage==='comprobacion'){
   const view=element('div','','data-grid');
   rows.forEach((r,i)=>view.append(element('p',accounts[i]+' · '+r.debit+' / '+r.credit)));panel.append(view);
   const debit=number(panel,'Suma del debe',old[0]),credit=number(panel,'Suma del haber',old[1]);
   const action=select(panel,'Si los totales coinciden',['Cerrar sin revisar','Revisar evidencia'],old[2]);
   answer=()=>[debit.value,credit.value,action.value];
  }else{
   const r=statements(journalFrom(data));
   panel.append(element('p','Ventas y gastos pertenecen al resultado. Los activos se comparan con el pasivo y el patrimonio.'));
   const fields=['Ventas','Resultado bruto','Resultado del periodo','Total de activos','Pasivos','Patrimonio con resultado'].map((name,i)=>number(panel,name,old[i]));
   panel.append(button('Consultar saldos del mayor',()=>{status.textContent=accounts.map((name,i)=>name+' '+rows[i].balance).join(' · ');}));
   panel.append(button('Comprobar ecuación',()=>{status.textContent='Diferencia de activos menos pasivos y patrimonio · S/ '+(Number(fields[3].value)-Number(fields[4].value)-Number(fields[5].value))+' · Capital registrado S/ '+r.capital;}));
   answer=()=>fields.map(x=>x.value);
  }
 }else if(stage==='archivo'){
  const fields=archive.map(([name],i)=>select(panel,name,corrections,old[i])),view=element('article'),seen=new Set<number>();
  archive.forEach(([name,body],i)=>panel.append(button('Inspeccionar '+name,()=>{seen.add(i);view.replaceChildren(element('h3',name),element('p',body));status.textContent=seen.size+' / 5 documentos consultados';})));
  panel.append(view);answer=()=>seen.size===archive.length?fields.map(x=>x.value):[];
 }else if(stage==='bancos'){
  panel.append(element('p','Ejercicio independiente. Estado bancario S/ 5400. Libro de bancos S/ 5000. Depósito en tránsito +600 y pago no procesado −800 corresponden al banco. Comisión −100 y cobro directo +300 actualizan el libro.'));
  const left=number(panel,'Saldo bancario ajustado',old[0]),right=number(panel,'Saldo en libros ajustado',old[1]);
  panel.append(button('Comparar los dos saldos',()=>{status.textContent=left.value===String(bank().statement)&&right.value===String(bank().books)?'Conciliados en S/ 5200.':'Revisa a qué lado pertenece cada ajuste.';}));
  answer=()=>[left.value,right.value];
 }else if(stage==='cobrar'||stage==='pagar'){
  const rows=stage==='cobrar'?receivables:payables;
  panel.append(element('p',stage==='cobrar'?'Ejercicio independiente · Carmen entregó S/ 100. Los demás pagos siguen pendientes.':'Ejercicio independiente · Se pagaron S/ 200 a Mercado Horizonte. Conserva los otros saldos.'));
  const fields=rows.map(([name,amount],i)=>number(panel,name+' · Saldo anterior S/ '+amount,old[i]));answer=()=>fields.map(x=>x.value);
 }else if(stage==='existencias'){
  panel.append(element('p','Ejercicio independiente · 20 mochilas más 10 mochilas, todas a S/ 15. Se vendieron 12.'));
  const fields=['Unidades restantes','Costo de las vendidas','Valor del inventario restante'].map((label,i)=>number(panel,label,old[i]));answer=()=>fields.map(x=>x.value);
 }else if(stage==='errores'){
  const fields=review.map(([name],i)=>select(panel,'Ficha '+(i+1)+' · '+name,statuses,old[i]));answer=()=>fields.map(x=>x.value);
 }else if(stage==='etica'){
  const fields=ethics.map(([name,...options],i)=>{
   const f=select(panel,name,options,options[Number(old[i])]);f.addEventListener('change',()=>{status.textContent=f.selectedIndex===3?'Fernando detiene el cierre y mantiene la observación.':'La revisión queda documentada para el responsable.';});return f;
  });
  answer=()=>fields.map(f=>String(f.selectedIndex-1));
 }else if(stage==='escritorio'){
  const items=new Set(old),grid=element('div','','data-grid');
  const draw=()=>grid.replaceChildren(...desk.map(name=>element('p',items.has(name)?'▣ '+name:'· Espacio libre')));
  desk.forEach(name=>panel.append(button(name,()=>{if(!items.delete(name))items.add(name);draw();})));panel.append(grid);draw();
  answer=()=>[...items];
 }
 panel.append(status,button('Guardar',()=>{
  const values=answer();
  if(validBalance(stage,values,data))submit(values);else status.textContent='Comprueba los datos y los documentos antes de guardar.';
 }),button('Volver',back));
}
