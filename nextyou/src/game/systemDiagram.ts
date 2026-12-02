import type { Item, SystemDiagram } from './campaign.ts';
import { element, type MobileUi } from './mobileUi.ts';

export function diagramScreen(ui:MobileUi,diagram:SystemDiagram,reports:Item[],submit:(reviewed:string[],selected:string[])=>void,back:()=>void){
  const panel=ui.screen(diagram.title,'quest-overlay system-diagram');
  panel.append(element('p',diagram.prompt));
  const flow=element('ul','','system-flow');
  flow.setAttribute('aria-label','Flujo entre componentes');
  const titles=new Map(diagram.components.map(component=>[component.id,component.title]));
  for(const {from,to} of diagram.connections){
    const row=element('li');
    row.append(element('span',titles.get(from)),element('span','↔','system-link'),element('span',titles.get(to)));
    flow.append(row);
  }
  const cards=element('div','','system-cards');
  const reviewed=new Set<string>();
  const choices=new Map<string,HTMLInputElement>();
  const status=element('p','','system-progress');
  status.setAttribute('role','status');
  const save=ui.button({label:'Guardar observaciones',action:()=>submit([...reviewed],[...choices].filter(([,input])=>input.checked).map(([id])=>id))},'mobile-primary');
  function update(){
    status.textContent='Componentes revisados '+reviewed.size+'/'+diagram.components.length;
    save.disabled=reviewed.size<diagram.components.length;
  }
  for(const component of diagram.components){
    const card=element('details','','system-component');
    const summary=element('summary',component.title);
    const label=element('label','','system-select');
    const box=element('input');
    box.type='checkbox';
    label.append(box,element('span',(diagram.actionLabel??'Vincular con el intercambio')+' · '+component.title));
    choices.set(component.id,box);
    card.addEventListener('toggle',()=>{
      if(!card.open)return;
      reviewed.add(component.id);
      card.classList.add('is-reviewed');
      update();
    });
    card.append(summary,element('p',component.body),label);
    cards.append(card);
  }
  update();
  const references=element('details','','system-component system-reports');
  references.append(element('summary','Consultar informes reunidos'));
  for(const item of reports)references.append(element('h3',item.name),element('p',item.body));
  panel.append(flow,references,cards,status,save,ui.button({label:'Volver',action:back}));
}

