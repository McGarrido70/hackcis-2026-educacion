import type { Household, Policy } from './campaign.ts';
import { calculator, soles } from './accountingUi.ts';
import { element, type MobileUi } from './mobileUi.ts';

export function periodChart(values:number[],format:(value:number)=>string, diverging=false){
  const chart=element('div','','economic-chart');
  const max=Math.max(1,...values.map(Math.abs));
  values.forEach((value,index)=>{
    const line=element('div','','economic-period'+(value<0?' economic-negative':''));
    const track=element('div','','economic-track');
    const bar=element('span');
    bar.style.width=Math.abs(value)/max*(diverging?50:100)+'%';
    track.setAttribute('aria-hidden','true');track.append(bar);
    line.append(element('strong',index===0?'Periodo anterior':'Periodo actual'),element('span',format(value)),track);
    chart.append(line);
  });
  return chart;
}

export function householdScreen(ui:MobileUi,h:Household,submit:(expenses:number,balance:number)=>void,back:()=>void){
  const panel=ui.screen('Presupuesto familiar con Elisa','quest-overlay accounting-screen economic-screen');
  const table=element('table','','economic-table');
  const row=(name:string,before:string,after:string,header=false)=>{
    const tr=element('tr');
    const label=element('th',name);label.scope=header?'col':'row';
    tr.append(label,element(header?'th':'td',before),element(header?'th':'td',after));
    return tr;
  };
  const head=element('thead'),body=element('tbody');
  head.append(row('Rubro','Anterior','Actual',true));
  body.append(row('Ingreso',soles(h.income),soles(h.income)));
  for(const item of h.rows)body.append(row(item.name,soles(item.before),soles(item.after)));
  const prior=h.income-h.rows.reduce((sum,item)=>sum+item.before,0);
  body.append(row('Saldo',soles(prior),'Por calcular'));
  table.append(head,body);
  panel.append(table,calculator(ui));
  const inputs=['Gastos actuales','Saldo actual (puede ser negativo)'].map(name=>{
    const label=element('label',name,'accounting-entry');
    const input=element('input');
    input.type='number';input.inputMode='text';input.placeholder='Importe en soles';
    label.append(input);panel.append(label);return input;
  });
  const feedback=element('div');feedback.setAttribute('role','status');
  panel.append(ui.button({label:'Comparar meses',action:()=>{
    const [expenses,balance]=inputs.map(input=>input.valueAsNumber);
    feedback.replaceChildren();
    if(expenses!==h.rows.reduce((sum,item)=>sum+item.after,0)||balance!==h.income-expenses){
      feedback.append(element('p','Suma los cinco gastos actuales. Después resta esa suma del ingreso.'));return;
    }
    feedback.append(periodChart([prior,balance],soles,true),
      element('p','El ingreso se mantuvo, pero cubre menos compras. Eso es una pérdida de poder adquisitivo.'),
      ui.button({label:'Guardar análisis',action:()=>submit(expenses,balance)},'mobile-primary'));
  }},'mobile-primary'),feedback,ui.button({label:'Volver',action:back}));
  for(const input of inputs)input.addEventListener('input',()=>feedback.replaceChildren());
}

export function policyScreen(ui:MobileUi,p:Policy,submit:(allocations:Record<string,number>)=>void,back:()=>void){
  const panel=ui.screen('Diseña una política económica','quest-overlay economic-screen');
  panel.append(element('p','Distribuye el presupuesto ficticio en tramos de '+soles(p.step)+'. Puedes dejar una parte sin asignar. Los efectos son cualitativos y dependen de la ejecución.'));
  const totals=element('dl','','accounting-data');
  const usedText=element('dd'),remaining=element('dd');
  totals.append(element('dt','Utilizado'),usedText,element('dt','Restante'),remaining);
  totals.setAttribute('aria-live','polite');panel.append(totals);
  const sectors=element('p');
  panel.append(sectors);
  const values:Record<string,number>={};
  const controls=new Map<string,{select:HTMLSelectElement;status:HTMLElement}>();
  const used=()=>Object.values(values).reduce((sum,value)=>sum+value,0);
  function refresh(){
    usedText.textContent=soles(used());
    remaining.textContent=soles(p.limit-used());
    const funded=p.programs.filter(program=>values[program.id]>0);
    sectors.textContent='Sectores atendidos · '+(funded.map(program=>program.sector).join(', ')||'Aún sin asignar');
    for(const [id,{select,status}] of controls){
      for(const option of select.options)option.disabled=used()-(values[id]??0)+Number(option.value)>p.limit;
      status.textContent=values[id]>0?'Asignado · '+soles(values[id]):'Sin asignación';
    }
  }
  for(const program of p.programs){
    const card=element('section','','economic-program');
    const label=element('label','Asignación para '+program.name,'accounting-entry');
    const select=element('select');
    for(let value=0;value<=program.max;value+=p.step)select.add(new Option(soles(value),String(value)));
    const status=element('small');
    controls.set(program.id,{select,status});
    select.addEventListener('change',()=>{
      if(used()-(values[program.id]??0)+Number(select.value)<=p.limit)values[program.id]=Number(select.value);
      else select.value=String(values[program.id]??0);
      refresh();
    });
    label.append(select);
    card.append(element('h2',program.name),element('p',program.sector+' · Tope '+soles(program.max)),
      element('p',program.benefit),element('p','Límite · '+program.limit),label,status);
    panel.append(card);
  }
  refresh();
  panel.append(ui.button({label:'Guardar propuesta',action:()=>submit({...values})},'mobile-primary'),
    ui.button({label:'Volver',action:back}));
}

