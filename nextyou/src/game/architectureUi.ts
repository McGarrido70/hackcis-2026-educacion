import { assessDesign, architectureSize, budgetLimit, circulationCost, designTools, planDifferences, validLayout } from './architecture.ts';
import { gridEditor } from './gridEditor.ts';
import { element, type MobileUi } from './mobileUi.ts';

export function comparePlans(ui:MobileUi,submit:(selected:string[])=>void,back:()=>void){
  const panel=ui.screen('El patio desaparecido','quest-overlay architecture-screen');
  panel.append(element('p','Examina los dos planos y marca los espacios que cambiaron. La posición de cada espacio se conserva al alternar.'));
  const tabs=element('div','','design-controls');
  const plan=element('div','','plan-layout');
  const status=element('p');
  status.setAttribute('role','status');
  const selected=new Set<string>();
  const visited=new Set<string>();
  let version:'original'|'current'='original';
  let checked=false;
  const versions=[['original','Plano original'],['current','Plano actual']] as const;
  const tabButtons=versions.map(([id,label])=>ui.button({label,action:()=>{version=id;render();}}));
  tabs.append(...tabButtons);
  panel.append(tabs,plan,status,ui.button({label:'Confirmar diferencias',action:()=>{
    if(visited.size<2){status.textContent='Consulta también el otro plano.';return;}
    if(selected.size!==planDifferences.length||!planDifferences.every(part=>selected.has(part.id))){
      checked=true;status.textContent='Revisa qué cambió de uso, de iluminación o de distribución. La entrada se mantuvo.';return;
    }
    submit([...selected]);
  }},'mobile-primary'),ui.button({label:'Volver',action:back}));
  function update(){
    for(const button of plan.querySelectorAll('button'))button.setAttribute('aria-pressed',String(selected.has(button.dataset.part!)));
    status.textContent=selected.size+' espacios marcados'+(checked?' · Compara de nuevo ambos planos.':'.');
  }
  function render(){
    visited.add(version);
    versions.forEach(([id],index)=>tabButtons[index].setAttribute('aria-pressed',String(id===version)));
    plan.setAttribute('aria-label',version==='original'?'Plano original':'Plano actual');
    const ordered=[planDifferences[4],planDifferences[1],planDifferences[0],planDifferences[2],planDifferences[3],
      {id:'entrada',original:'Entrada principal',current:'Entrada principal'}];
    plan.replaceChildren(...ordered.map(part=>{
      const button=ui.button({label:part[version],action:()=>{
        if(selected.has(part.id))selected.delete(part.id);else selected.add(part.id);
        update();
      }});
      button.dataset.part=part.id;
      button.classList.toggle('plan-covered',part.id==='patio'&&version==='current');
      return button;
    }));
    update();
  }
  render();
}

export function architectureEditor(ui:MobileUi,saved:string[]|undefined,save:(cells:string[])=>void,submit:(cells:string[])=>void,back:()=>void){
  const panel=ui.screen('Construye tu propio espacio','quest-overlay architecture-screen');
  panel.append(element('p','Coloca la entrada en el borde y conecta los espacios con pasillos. Sitúa las salas junto al patio, el jardín o el perímetro para aprovechar la luz natural.'));
  panel.append(element('p','La entrada y los pasillos comparten un costo fijo de '+circulationCost+' unidades. Los valores y los indicadores son mecánicas de juego. Cualquier conservación queda sujeta a evaluaciones posteriores.'));
  const metrics=element('div','','design-metrics');
  const totals=element('p');
  totals.setAttribute('role','status');
  const feedback=element('ul');
  const confirm=element('div');
  panel.append(totals,metrics);
  let cells:string[];
  gridEditor(ui,panel,{
    size:architectureSize,
    cells:saved&&validLayout(saved)?saved:undefined,
    tiles:designTools.map(tile=>({...tile,name:tile.name+(tile.cost?' · '+tile.cost:'')})),
    onChange:layout=>{
      cells=layout;
      save(layout);
      const result=assessDesign(layout);
      totals.textContent='Utilizado '+result.used+' / '+budgetLimit+' · Disponible '+(budgetLimit-result.used)+' unidades';
      metrics.replaceChildren(...result.indicators.map(({name,value})=>{
        const label=element('label',name);
        const meter=element('meter');
        meter.max=3;meter.value=value;
        label.append(meter,element('span',value+'/3'));
        return label;
      }));
      feedback.replaceChildren(...result.issues.map(issue=>element('li',issue)));
      feedback.append(element('li',result.light?'Hay espacios de uso público con acceso a luz natural.':'Acerca un espacio de uso público al patio, al jardín o al perímetro.'));
      confirm.hidden=true;
    }
  });
  function present(){submit(cells);}
  confirm.hidden=true;
  confirm.append(element('p','La propuesta tiene aspectos pendientes. Puedes revisarlos aquí o presentarla para recibir comentarios.'),
    ui.button({label:'Presentar para revisión',action:present}));
  panel.append(feedback,ui.button({label:'Guardar propuesta',action:()=>{
    if(assessDesign(cells).issues.length){confirm.hidden=false;confirm.querySelector('button')?.focus();}
    else present();
  }},'mobile-primary'),confirm,ui.button({label:'Volver al taller',action:back}));
}
