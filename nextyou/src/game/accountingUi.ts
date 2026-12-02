import type { Calculation } from './campaign.ts';
import { element, type MobileUi } from './mobileUi.ts';

export const soles=(value:number)=>(value<0?'−':'')+'S/ '+String(Math.abs(value)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');

export function calculator(ui:MobileUi,format=soles){
  const box=element('details','','editorial-source');
  box.append(element('summary','Calculadora'));
  const row=element('div','','accounting-keys');
  const a=element('input'),b=element('input'),operator=element('select');
  for(const [input,label] of [[a,'Primer importe'],[b,'Segundo importe']] as const){
    input.type='number';input.inputMode='numeric';input.setAttribute('aria-label',label);input.placeholder=label;
  }
  operator.setAttribute('aria-label','Operación');
  operator.add(new Option('Restar','-'));operator.add(new Option('Sumar','+'));
  const output=element('output');output.setAttribute('role','status');
  row.append(a,operator,b,ui.button({label:'Calcular',action:()=>{
    if(!a.value||!b.value||!Number.isSafeInteger(a.valueAsNumber)||!Number.isSafeInteger(b.valueAsNumber)){
      output.textContent='Escribe dos importes enteros.';return;
    }
    const result=operator.value==='+'?a.valueAsNumber+b.valueAsNumber:a.valueAsNumber-b.valueAsNumber;
    output.textContent=Number.isSafeInteger(result)?format(result):'Usa importes más pequeños.';
  }}));
  box.append(row,output);
  return box;
}

export function accountingScreen(ui:MobileUi,c:Calculation,submit:(revenue:number,result:number)=>void,back:()=>void){
  const panel=ui.screen('Simulación con Fernando','quest-overlay accounting-screen');
  panel.append(element('p','Supón que la revisión confirma que los ingresos observados corresponden a otro periodo. Cualquier ajuste real exige verificar los documentos.'));
  const source=element('dl','','accounting-data');
  for(const [label,value] of [['Ingresos registrados',c.revenue],['Ingresos observados',c.observed],['Gastos registrados',c.expenses]] as const)
    source.append(element('dt',label),element('dd',soles(value)));
  panel.append(source,calculator(ui));
  const fields=[['Ingresos ajustados',soles(c.revenue)+' − '+soles(c.observed)],['Resultado ajustado','Ingresos ajustados − '+soles(c.expenses)]] as const;
  const inputs=fields.map(([label,hint])=>{
    const row=element('label',label,'accounting-entry');
    const input=element('input');
    input.type='number';input.inputMode='numeric';input.placeholder='Importe en soles';
    row.append(element('small',hint),input);panel.append(row);return input;
  });
  const feedback=element('div');feedback.setAttribute('role','status');
  const compare=ui.button({label:'Comparar resultados',action:()=>{
    const [revenue,result]=inputs.map(input=>input.valueAsNumber);
    feedback.replaceChildren();
    if(revenue!==c.revenue-c.observed||result!==revenue-c.expenses){
      feedback.append(element('p','Revisa las restas. Primero calcula los ingresos ajustados y luego resta los gastos.'));return;
    }
    const comparison=element('dl','','accounting-data');
    comparison.append(element('dt','Resultado inicial'),element('dd',soles(c.revenue-c.expenses)),
      element('dt','Resultado ajustado hipotético'),element('dd',soles(result)));
    const chart=element('div','','accounting-bars');
    chart.setAttribute('aria-hidden','true');
    const initial=c.revenue-c.expenses;
    const scale=Math.max(Math.abs(initial),Math.abs(result),1);
    for(const value of [initial,result]){
      const bar=element('span');
      bar.style.width=100*Math.abs(value)/scale+'%';chart.append(bar);
    }
    feedback.append(comparison,chart,ui.button({label:'Guardar simulación',action:()=>submit(revenue,result)},'mobile-primary'));
  }},'mobile-primary');
  for(const input of inputs)input.addEventListener('input',()=>feedback.replaceChildren());
  panel.append(compare,feedback,ui.button({label:'Volver',action:back}));
}

