import { calculator, soles } from './accountingUi.ts';
import { element, type MobileUi } from './mobileUi.ts';

export type Mining={
 samples:{name:string;look:string;trait:string;use:string;colors:string[]}[];
 sectors:{id:string;name:string;values:string[]}[];
 limit:number;programs:{id:string;title:string;cost:number;detail:string}[];
 scenarios:{name:string;income:number;cost:number}[];
 priorities:{id:string;title:string;axis:string}[];
};
const filters=['Información geológica','Potencial mineral','Sensibilidad ambiental','Presencia de comunidades','Información pendiente'];
const protectedIds=['agua','ambiente','seguridad','comunidad','cierre'];

export function miningArt(colors?:string[],zoom=false){
  const canvas=element('canvas','','river-art');canvas.width=180;canvas.height=76;
  const ctx=canvas.getContext('2d');
  canvas.setAttribute('aria-hidden','true');
  if(!ctx)return canvas;
  const rect=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  rect(colors?'#292c3e':'#e8a872',0,0,180,76);
  if(colors){
    for(let i=0;i<5;i++){
      const x=49+i*16,y=31+(i*11)%18;
      rect(colors[1],x-5,y-8,25,31-y%6);rect(colors[0],x,y-12,15,26);
      rect(colors[2],x+3,y-10,9,3);rect(colors[2],x+2,y-3,4,9);
    }
  }else{
    rect('#fae4a1',125,6,16,14);rect('#667855',0,48,180,28);
    for(let i=0;i<3;i++)for(let y=0;y<32;y++)rect(i%2?'#805f55':'#687273',27+i*54-y,13+y,y*2+2,1);
    for(let y=48;y<76;y++)rect('#c7a082',90+(y-48)*2,y,9,1);
    for(const [i,x] of [22,36,59,112,144].entries()){
      rect(i===3?'#e5bb73':'#a57450',x,50,12,9);rect('#4c555d',x-2,47,16,4);
    }
    if(zoom){rect('#d4bb91',74,44,29,19);rect('#4b5c64',72,40,33,5);rect('#38646c',79,49,19,7);}
  }
  return canvas;
}

export function miningScreen(ui:MobileUi,c:Mining,step:string,initialBudget:string[],initialPlan:string[],
  submit:(v:string[])=>void,back:()=>void){
  const title:Record<string,string>={muestras:'Catálogo virtual',mapa:'Mapa de Cordillera Norte',presupuesto:'Planifica la investigación',simulador:'¿Es viable el proyecto?',plan:'Diseña un proyecto responsable'};
  const panel=ui.screen(title[step],'quest-overlay economic-screen');
  const status=element('p');status.setAttribute('role','status');
  const finish=(label:string,action:()=>void)=>panel.append(status,ui.button({label,action},'mobile-primary'),ui.button({label:'Volver',action:back}));
  if(step==='muestras'){
    const preview=element('div');const seen=new Set<string>();
    const selectors:HTMLSelectElement[]=[];
    panel.append(element('p','Abre cada muestra y asocia su descripción. El aspecto orienta una observación inicial; se requiere análisis especializado para validar composición y concentración.'));
    for(const [i,s] of c.samples.entries())panel.append(ui.button({label:String.fromCharCode(65+i)+' · '+s.name,action:()=>{
      seen.add(s.name);
      preview.replaceChildren(miningArt(s.colors),element('h2',s.name),element('p',s.look+' · '+s.trait+' · '+s.use),
        element('p','Pendiente: verificar composición y concentración.'));
    }}));
    panel.append(preview);
    for(const [i,s] of c.samples.entries()){
      const row=element('label',s.name,'case-board-row'),select=element('select');
      select.add(new Option('Elegir apariencia',''));
      for(let j=1;j<=c.samples.length;j++){
        const index=(i+j)%c.samples.length;
        select.add(new Option(c.samples[index].look,String(index)));
      }
      row.append(select);panel.append(row);selectors.push(select);
    }
    finish('Guardar catálogo',()=>{
      if(seen.size!==c.samples.length||selectors.some((select,i)=>select.value!==String(i))){
        status.textContent='Inspecciona las cinco muestras y coteja sus apariencias.';return;
      }
      submit(selectors.map(select=>select.value));
    });
  }else if(step==='mapa'){
    const map=element('div','','river-map'),grid=element('div','','river-stations');
    map.append(miningArt(),grid);panel.append(map);
    const select=element('select'),label=element('label','Filtro del mapa','case-board-row');
    const preview=element('div');let current=0;const seen=new Set<string>();
    filters.forEach((filter,i)=>select.add(new Option(filter,String(i))));
    label.append(select);panel.append(label,preview);
    const render=()=>{
      const sector=c.sectors[current],index=Number(select.value);
      preview.replaceChildren(element('h2',sector.name),element('p',filters[index]+': '+sector.values[index]));
      if(sector.id==='E')preview.append(element('p','Área protegida excluida de actividades extractivas.'));
      if(sector.id==='B')preview.append(element('p','Prioridad de estudio: evidencia geológica limitada.'));
    };
    for(const [i,sector] of c.sectors.entries()){
      const button=ui.button({label:sector.id,action:()=>{current=i;seen.add(sector.id);render();}});
      button.setAttribute('aria-label',sector.id+' · '+sector.name);grid.append(button);
    }
    select.addEventListener('change',render);render();
    finish('Guardar mapa geológico',()=>{
      if(seen.size!==c.sectors.length){status.textContent='Abre los cinco sectores antes de guardar.';return;}
      submit([...seen]);
    });
  }else if(step==='presupuesto'){
    const picked=new Set(initialBudget),buttons=new Map<string,HTMLButtonElement>();
    const refresh=()=>{
      const used=c.programs.filter(p=>picked.has(p.id)).reduce((sum,p)=>sum+p.cost,0);
      status.textContent='Utilizado: '+used+' · Restante: '+(c.limit-used)+' · Pendiente: '+
        (c.programs.filter(p=>!picked.has(p.id)).map(p=>p.title).join(', ')||'Validación de los resultados');
      for(const program of c.programs){
        const button=buttons.get(program.id)!;
        button.setAttribute('aria-pressed',String(picked.has(program.id)));
        button.disabled=!picked.has(program.id)&&used+program.cost>c.limit;
      }
    };
    for(const p of c.programs){
      const button=ui.button({label:p.title+' · '+p.cost+' unidades',action:()=>{
        if(picked.has(p.id))picked.delete(p.id);else picked.add(p.id);
        refresh();
      }});
      buttons.set(p.id,button);panel.append(button,element('p',p.detail));
    }
    refresh();finish('Guardar presupuesto',()=>submit([...picked]));
  }else if(step==='simulador'){
    panel.append(calculator(ui),element('p','Escribe la diferencia en millones de soles. Estos balances simplificados omiten otros factores de una evaluación financiera completa.'));
    const scale=Math.max(...c.scenarios.map(s=>Math.abs(s.income-s.cost)));
    const chart=element('div','','accounting-bars');
    const fields=c.scenarios.map(s=>{
      const row=element('label',s.name+': '+soles(s.income)+' millones de ingresos y '+soles(s.cost)+' millones de costos','accounting-entry');
      const input=element('input');input.type='number';input.placeholder='Balance en millones de soles';
      row.append(input);panel.append(row);return input;
    });
    let answer='';
    const choices=element('div');
    for(const [id,label] of [['optimista','Evaluar solo el escenario optimista'],['comparar','Comparar los escenarios y revisar incertidumbres'],['garantia','Asumir que la presencia de minerales garantiza rentabilidad']]){
      choices.append(ui.button({label,action:()=>{
        answer=id;
        status.textContent=id==='comparar'?'Comparar permite observar cómo influyen los supuestos.':'Esta interpretación pasa por alto la variación de los supuestos.';
      }}));
    }
    panel.append(ui.button({label:'Ver gráfico de balances',action:()=>{
      if(fields.some((field,i)=>field.valueAsNumber!==c.scenarios[i].income-c.scenarios[i].cost)){
        chart.replaceChildren();status.textContent='Resta los costos a los ingresos de cada escenario. Un balance puede ser negativo.';return;
      }
      chart.replaceChildren(...c.scenarios.map(s=>{
        const line=element('div',''),value=s.income-s.cost,bar=element('span');
        bar.style.width=Math.abs(value)/scale*100+'%';
        bar.classList.toggle('mining-loss',value<0);
        line.append(element('p',s.name+' · '+soles(value)+' millones'),bar);return line;
      }));
    }}),chart,choices);
    finish('Guardar evaluación',()=>{
      if(!answer||fields.some((field,i)=>field.valueAsNumber!==c.scenarios[i].income-c.scenarios[i].cost)){
        status.textContent='Completa los tres balances y elige una interpretación.';return;
      }
      submit([...fields.map(field=>String(field.valueAsNumber)),answer]);
    });
  }else{
    panel.append(element('p','Asigna la prioridad de cada evaluación. Las salvaguardas y la exclusión de la reserva siguen vigentes.'));
    const values=c.priorities.map(p=>{
      const row=element('label',p.title,'case-board-row'),select=element('select');
      select.add(new Option('Evaluar desde el inicio','primero'));select.add(new Option('Integrar en la siguiente etapa','despues'));
      if(!protectedIds.includes(p.id))select.add(new Option('Pendiente de programar','pendiente'));
      select.value=initialPlan[c.priorities.indexOf(p)]??'primero';
      row.append(select);panel.append(row);return select;
    });
    const refresh=()=>{
      status.textContent=['técnica','económica','ambiental','social'].map(axis=>{
        const titles={técnica:'Viabilidad técnica',económica:'Viabilidad económica',ambiental:'Responsabilidad ambiental',social:'Responsabilidad social'};
        return titles[axis as keyof typeof titles]+': '+(c.priorities.some((p,i)=>p.axis===axis&&values[i].value==='primero')?'priorizada':'para seguimiento');
      }).join(' · ');
    };
    values.forEach(input=>input.addEventListener('change',refresh));refresh();
    finish('Guardar planificación',()=>submit(values.map(input=>input.value)));
  }
}

