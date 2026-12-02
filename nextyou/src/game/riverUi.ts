import { element,type MobileUi } from './mobileUi.ts';

export type River={map:string;lab:string;network:string;restoration:string;limit:number;
  stations:{id:string;name:string;detail:string;levels:number[];cost:number}[];
  measures:{id:string;title:string;objective:string;benefit:string;limit:string;time:string;partners:string;axes:string[]}[]};

export function riverArt(mode:'clear'|'turbid'|'mountains'){
  const canvas=element('canvas','','river-art');canvas.width=180;canvas.height=76;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',mode==='mountains'?'Cordillera Norte':mode==='clear'?'Río claro de Ciudad Horizonte':'Río turbio y señalización preventiva');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const r=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  r('#9bced5',0,0,180,76);r('#7baf87',0,32,180,44);
  if(mode==='mountains'){
    for(let i=0;i<3;i++)for(let y=0;y<26;y++)r(i%2?'#5c7c86':'#71919a',24+i*53-y,12+y,y*2+2,1);
  }else{
    const clear=mode==='clear';
    for(let x=0;x<180;x+=3){
      const y=42+Math.round(Math.sin(x/25)*7);
      r(clear?'#3f9eb1':'#817f59',x,y,3,24);
      if(x%12===0)r(clear?'#8de1df':'#b6ae75',x,y+7,5,2);
    }
    for(let i=0;i<15;i++){const x=i*13,y=31+i%3*3;r('#506d4c',x+3,y,2,9);r('#387953',x,y-4,9,8);}
    for(const x of clear?[23,55,129,147]:[36]){
      r('#f1bc88',x,24,4,4);r('#496583',x,28,4,5);
    }
    if(!clear){r('#f3c764',139,23,14,9);r('#635245',145,31,2,8);for(const x of [14,69,113])r('#dcc290',x,51,4,3);}
  }
  return canvas;
}

export function riverScreen(ui:MobileUi,c:River,step:string,initial:string[],submit:(values:string[])=>void,back:()=>void){
  const lab=step===c.lab,network=step===c.network,restoration=step===c.restoration;
  const panel=ui.screen(lab?'Laboratorio virtual':network?'Red de monitoreo':restoration?'Recupera el ecosistema':'Mapa de las cinco estaciones','quest-overlay economic-screen');
  const map=element('div','','river-map');
  map.append(riverArt('turbid'));
  panel.append(map);
  const status=element('p');status.setAttribute('role','status');
  const selected=new Set(initial);
  const seen=new Set<string>();
  const controls=new Map<string,HTMLButtonElement>();
  if(network||restoration){
    const programs=network?[...c.stations.filter(s=>s.cost>0).map(s=>({id:s.id,title:s.name,detail:s.detail,cost:s.cost})),
      {id:'tiempo',title:'Evaluación temporal y seguimiento',detail:'Compara registros en distintos periodos.',cost:20}]:
      c.measures.map(m=>({id:m.id,title:m.title,detail:[m.objective,m.benefit,m.limit,m.time,m.partners].join(' · '),cost:0}));
    const cost=()=>programs.filter(p=>selected.has(p.id)).reduce((sum,p)=>sum+p.cost,0);
    const refresh=()=>{
      const axes=new Set(c.measures.filter(m=>selected.has(m.id)).flatMap(m=>m.axes));
      status.textContent=network?'Utilizado: '+cost()+' · Restante: '+(c.limit-cost())+' · Zonas: '+c.stations.filter(s=>selected.has(s.id)).length+
        ' · Consistencia temporal: '+(selected.has('tiempo')?'prevista':'pendiente')+' · Información pendiente: '+(programs.filter(p=>!selected.has(p.id)).map(p=>p.title).join(', ')||'validación de los registros'):
        [['proteccion','Protección ambiental'],['participacion','Participación ciudadana'],['viabilidad','Viabilidad económica'],['seguimiento','Capacidad de seguimiento']].map(([key,label])=>label+': '+(axes.has(key)?'considerada en la propuesta':'pendiente de abordar')).join(' · ');
      for(const program of programs){
        const button=controls.get(program.id)!;
        button.setAttribute('aria-pressed',String(selected.has(program.id)));
        button.disabled=!selected.has(program.id)&&cost()+program.cost>c.limit;
      }
    };
    panel.append(element('p',network?'Combina herramientas con 100 unidades ficticias. Las selecciones definen cobertura conceptual.':'Combina medidas y observa qué aspectos cubres. Los posibles efectos dependen de su evaluación y ejecución.'));
    for(const p of programs){
      const button=ui.button({label:p.title+(p.cost?' · '+p.cost+' unidades':''),action:()=>{
        if(selected.has(p.id))selected.delete(p.id);else selected.add(p.id);refresh();
      }});
      controls.set(p.id,button);panel.append(button,element('p',p.detail));
    }
    refresh();
  }else{
    const details=element('div');
    const grid=element('div','','river-stations');
    grid.setAttribute('aria-label','Estaciones de monitoreo de aguas arriba a aguas abajo');
    let answer='';
    let previousStation:string|undefined;
    const conclusion=element('div');
    panel.append(element('p',lab?'Datos ficticios. La turbidez representa partículas, el oxígeno sostiene organismos acuáticos y el exceso de nutrientes puede alterar el ecosistema. Aquí comparamos indicadores relativos.':'Sigue el flujo de A a E. Pulsa cada estación para consultar su ubicación y registro.'));
    for(const station of c.stations){
      const button=ui.button({label:station.id,action:()=>{
      seen.add(station.id);
      details.replaceChildren(element('h2',station.name),element('p',station.detail));
      const bars=element('dl','','accounting-data');
      const previous=c.stations.find(candidate=>candidate.id===previousStation&&candidate.id!==station.id);
      if(lab&&previous)details.append(element('p','Comparación con '+previous.id+' · '+previous.name));
      station.levels.forEach((level,i)=>{
        const value=element('dd',['Bajo','Medio','Alto'][level]);
        const bar=element('span','','river-indicator');bar.style.width=(level+1)*30+'%';
        value.append(bar);
        bars.append(element('dt',['Turbidez relativa','Oxígeno disuelto relativo','Nutrientes'][i]),value);
        if(lab&&previous)bars.append(element('dt','Estación '+previous.id),element('dd',['Bajo','Medio','Alto'][previous.levels[i]]));
      });
      details.append(bars);
      previousStation=station.id;
      status.textContent='Estaciones revisadas: '+seen.size+' de '+c.stations.length;
      }});
      button.setAttribute('aria-label',station.id+' · '+station.name);
      grid.append(button);
    }
    if(lab){
      const options=[
        ['sectores','Los cambios en distintos sectores requieren más estudios.'],
        ['responsable','Una estación identifica al responsable.'],
        ['color','El color determina todos los contaminantes.']];
      for(const [id,label] of options)conclusion.append(ui.button({label,action:()=>{
        answer=id;status.textContent=id==='sectores'?'La comparación identifica cambios en varios sectores.':'Eso excede lo que permiten concluir los datos.';
      }}));
    }
    map.append(grid);
    panel.append(element('div','','river-current'),details,conclusion,status,ui.button({label:'Guardar observaciones',action:()=>{
      if(seen.size!==c.stations.length||(lab&&!answer)){status.textContent='Revisa las cinco estaciones'+(lab?' y elige una interpretación.':'.');return;}
      submit([...seen,...(lab?[answer]:[])]);
    }},'mobile-primary'),ui.button({label:'Volver',action:back}));
    return;
  }
  panel.append(status,ui.button({label:'Guardar propuesta',action:()=>submit([...selected])},'mobile-primary'),ui.button({label:'Volver',action:back}));
}

