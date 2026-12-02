import { mechanicalModel, type Levels, type Mechanics } from './mechanics.ts';
import { element, type MobileUi } from './mobileUi.ts';

export function machineArt(vehicle=false){
  const art=element('div','','atlas-art'+(vehicle?' atlas-vehicle':''));
  art.setAttribute('role','img');
  art.setAttribute('aria-label',vehicle?'Modelo conceptual de un vehículo eléctrico':'Modelo conceptual con engranajes');
  for(let i=0;i<(vehicle?2:3);i++)art.append(element('span'));
  return art;
}

export function mechanicsScreen(ui:MobileUi,config:Mechanics,activity:string,initialTrials:Levels[],initialBudget:string[],submit:(values:string[]|Levels[])=>void,back:()=>void){
  const isModel=activity===config.model;
  const isLab=activity===config.lab;
  const panel=ui.screen(isModel?'Modelo mecánico digital':isLab?'Laboratorio virtual':'Mesa de propuestas','quest-overlay economic-screen atlas-screen');
  const status=element('p');status.setAttribute('role','status');
  const done=(label:string,action:()=>void)=>panel.append(status,ui.button({label,action},'mobile-primary'),ui.button({label:'Volver',action:back}));
  if(isModel){
    panel.append(machineArt(),element('p','Asocia cada componente con su función en el sistema.'));
    const inputs=config.components.map((component,index)=>{
      const row=element('label',component.title,'case-board-row');
      const select=element('select');
      select.add(new Option('Elegir función',''));
      for(let offset=0;offset<config.components.length;offset++){
        const id=(index+2+offset)%config.components.length;
        select.add(new Option(config.components[id].body,String(id)));
      }
      row.append(select);panel.append(row);return select;
    });
    done('Guardar diagrama',()=>{
      const values=inputs.map(input=>input.value);
      if(values.some((value,index)=>value!==String(index))){status.textContent='Revisa qué convierte energía, qué transmite movimiento y qué mantiene condiciones adecuadas.';return;}
      submit(values);
    });
  }else if(isLab){
    const art=machineArt();
    panel.append(art,element('p','Modelo educativo ficticio. Registra al menos dos combinaciones y compara los resultados. Puedes probar sin límite de intentos.'));
    const trials=[...initialTrials];
    const inputs=['Carga de trabajo','Capacidad de gestión térmica','Compatibilidad entre componentes'].map(title=>{
      const label=element('label',title,'case-board-row');
      const select=element('select');
      ['Bajo','Medio','Alto'].forEach((level,i)=>select.add(new Option(level,String(i))));
      select.value='1';label.append(select);panel.append(label);return select;
    });
    const labels=['Rendimiento','Estabilidad','Eficiencia energética','Temperatura relativa','Vibración relativa'];
    const values=()=>inputs.map(input=>Number(input.value)) as Levels;
    const readout=element('dl','','accounting-data');
    const refresh=()=>{
      const model=mechanicalModel(values());
      art.classList.toggle('atlas-paused',model.stability===0);
      readout.replaceChildren();
      Object.values(model).forEach((level,i)=>readout.append(element('dt',labels[i]),element('dd',['Baja','Media','Alta'][level])));
    };
    const notes=element('ul');
    function renderTrials(){
      notes.replaceChildren(...trials.map(trial=>element('li',
        'Carga, gestión térmica y compatibilidad: '+trial.map(level=>['bajo','medio','alto'][level]).join(' / ')+
        ' · Estabilidad '+['baja','media','alta'][mechanicalModel(trial).stability])));
    }
    for(const input of inputs)input.addEventListener('change',refresh);
    panel.append(readout,ui.button({label:'Registrar ensayo',action:()=>{
      const trial=values();
      if(!trials.some(entry=>entry.every((level,index)=>level===trial[index])))trials.push(trial);
      renderTrials();status.textContent='Ensayos distintos: '+trials.length;
    }}),notes);
    refresh();renderTrials();
    done('Guardar ensayos',()=>{
      if(trials.length<2){status.textContent='Registra dos combinaciones distintas.';return;}
      submit(trials);
    });
  }else{
    const selected=new Set(initialBudget);
    const controls=new Map<string,HTMLButtonElement>();
    function refresh(){
      const used=config.programs.filter(program=>selected.has(program.id)).reduce((total,program)=>total+program.cost,0);
      status.textContent='Utilizado: '+used+' de '+config.limit+' · Restante: '+(config.limit-used)+
        ' · Pendientes: '+(config.programs.filter(program=>!selected.has(program.id)).map(program=>program.hypothesis).join(', ')||'Validación profesional de los resultados');
      for(const program of config.programs){
        const button=controls.get(program.id)!;
        button.setAttribute('aria-pressed',String(selected.has(program.id)));
        button.disabled=!selected.has(program.id)&&used+program.cost>config.limit;
      }
    }
    panel.append(element('p','Distribuye recursos para comprobar tus hipótesis. Las propuestas planifican evaluaciones del equipo.'));
    for(const program of config.programs){
      const button=ui.button({label:program.title+' · '+program.cost+' unidades',action:()=>{
        if(selected.has(program.id))selected.delete(program.id);else selected.add(program.id);
        refresh();
      }});
      controls.set(program.id,button);
      panel.append(button,element('p',program.hypothesis+' · '+program.detail));
    }
    refresh();
    done('Guardar propuesta',()=>submit([...selected]));
  }
}

