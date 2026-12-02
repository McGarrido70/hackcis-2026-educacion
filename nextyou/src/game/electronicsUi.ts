import { functionalChain,signalReadings,type SignalActivity,type ModuleBoard,type SignalLevels } from './electronics.ts';
import { element,type MobileUi } from './mobileUi.ts';

export function quantumCity(contradiction:boolean){
  const canvas=element('canvas','','signal-graph');
  canvas.width=160;canvas.height=68;
  canvas.setAttribute('aria-label',contradiction?'Sensores de la ciudad con lecturas contradictorias':'Ciudad Horizonte con lecturas consistentes');
  canvas.setAttribute('role','img');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const box=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  box('#a4bdd6',0,0,160,68);
  for(let i=0;i<10;i++){
    const y=14+(i*9)%22;
    box(i%2?'#4b5f88':'#726294',i*16,y,13,48-y);
    for(let j=y+4;j<46;j+=7)box('#c8dfdd',i*16+3,j,6,3);
  }
  box('#343c58',0,49,160,19);
  for(const [i,x] of [23,70,119].entries()){
    box('#f3c48e',x,57,15,5);box('#263b57',x+2,61,3,3);box('#263b57',x+11,61,3,3);
    box('#253555',x,6,22,10);box(contradiction&&i===1?'#ffae81':'#a1efc0',x+3,9,contradiction&&i===2?7:16,3);
  }
  return canvas;
}

export function signalGraph(series:{title:string;values?:number[]}[]){
  const canvas=element('canvas','','signal-graph');
  canvas.width=240;canvas.height=100;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',series.map(s=>s.title+': '+s.values?.map(v=>v<0?'sin dato':v).join(', ')).join('; '));
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  ctx.fillStyle='#17263f';ctx.fillRect(0,0,240,100);
  ctx.fillStyle='#30425b';
  for(let y=10;y<100;y+=20)ctx.fillRect(0,y,240,1);
  series.forEach((s,index)=>{
    ctx.strokeStyle=['#8bf7e9','#e6adff','#ffc66f'][index];ctx.lineWidth=2;ctx.beginPath();
    let open=false;
    s.values?.forEach((v,i)=>{
      if(v<0){open=false;return;}
      const x=8+i*37,y=92-v*.85;
      if(open)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      open=true;
    });ctx.stroke();
  });
  return canvas;
}

export function electronicsScreen(ui:MobileUi,c:SignalActivity,stage:string,board:ModuleBoard|undefined,
  submit:(data:string[]|ModuleBoard|number[])=>void,back:()=>void){
  const title=stage===c.model?'El viaje de una señal':stage===c.editor?'Editor de módulos':'Laboratorio de señales';
  const panel=ui.screen(title,'quest-overlay economic-screen');
  const status=element('p');status.setAttribute('role','status');
  if(stage===c.model){
    const labels=c.steps.map((step,index)=>{
      const row=element('label','Etapa '+(index+1),'case-board-row');
      const select=element('select');select.add(new Option('Elegir función',''));
      for(const [i,entry] of [...c.steps.entries()].reverse())select.add(new Option(entry.title+' · '+entry.body,String(i)));
      row.append(select);panel.append(row);return select;
    });
    panel.prepend(element('p','Ordena las funciones desde la medición hasta la presentación.'));
    panel.append(element('div','','signal-route'),ui.button({label:'Guardar recorrido',action:()=>{
      const values=labels.map(input=>input.value);
      if(values.some((value,i)=>value!==String(i)))status.textContent='Empieza por lo que detecta el entorno y termina con lo que presenta la información.';
      else submit(values);
    }},'mobile-primary'));
  }else if(stage===c.editor){
    const data:ModuleBoard={cells:board?[...board.cells]:Array<string>(8).fill(''),links:board?[...board.links]:[]};
    let tool='';let source:number|undefined;
    const grid=element('div','','signal-cells');
    const buttons:Array<HTMLButtonElement>=[];
    const list=element('ul');
    const connections=element('canvas','','signal-graph');
    connections.width=240;connections.height=80;
    connections.setAttribute('aria-hidden','true');
    const render=()=>{
      buttons.forEach((button,index)=>{
        const module=c.modules.find(part=>part.id===data.cells[index]);
        button.textContent=(index+1)+' · '+(module?module.icon+' '+module.title:'Vacío');
        button.setAttribute('aria-pressed',String(source===index));
      });
      list.replaceChildren(...data.links.map(([from,to])=>element('li','Módulo '+(from+1)+' → '+(to+1))));
      const ctx=connections.getContext('2d');
      if(ctx){
        const x=(i:number)=>30+i%4*60,y=(i:number)=>20+Math.floor(i/4)*40;
        ctx.fillStyle='#17263f';ctx.fillRect(0,0,240,80);
        ctx.strokeStyle='#8bf7e9';ctx.lineWidth=2;
        for(const [from,to] of data.links){
          ctx.beginPath();ctx.moveTo(x(from),y(from));ctx.lineTo(x(to),y(to));ctx.stroke();
        }
        data.cells.forEach((part,i)=>{
          if(!part)return;
          ctx.fillStyle='#574684';ctx.fillRect(x(i)-8,y(i)-8,16,16);
          ctx.fillStyle='#fff4d6';ctx.fillText(String(i+1),x(i)-3,y(i)+4);
        });
      }
    };
    panel.append(element('p','Elige un módulo y una casilla. Para conectar, elige origen y destino. Repite el par para quitar su conexión. Los enlaces representan funciones conceptuales.'));
    const palette=element('div','','signal-cells');
    const choose=(label:string,id:string)=>palette.append(ui.button({label,action:()=>{tool=id;source=undefined;status.textContent='Seleccionado · '+label;render();}}));
    for(const part of c.modules)choose(part.icon+' '+part.title,part.id);
    choose('Conectar o quitar enlace','connect');choose('Mover módulo','move');choose('Quitar módulo','remove');
    for(let i=0;i<data.cells.length;i++){
      const cell=ui.button({label:'',action:()=>{
        if(tool==='connect'||tool==='move'){
          if(source===undefined){if(data.cells[i])source=i;}
          else {
            if(i!==source&&tool==='connect'&&data.cells[i]){
              const found=data.links.findIndex(([a,b])=>a===source&&b===i);
              if(found>=0)data.links.splice(found,1);else data.links.push([source,i]);
            }else if(i!==source&&tool==='move'){
              const from=source;
              [data.cells[from],data.cells[i]]=[data.cells[i],data.cells[from]];
              const swap=(n:number)=>n===from?i:n===i?from:n;
              data.links=data.links.map(([a,b])=>[swap(a),swap(b)]);
            }
            source=undefined;
          }
        }else if(tool){
          data.cells[i]=tool==='remove'?'':tool;
          data.links=data.links.filter(([a,b])=>a!==i&&b!==i);
        }
        render();
      }});buttons.push(cell);grid.append(cell);
    }
    const simulate=()=>{
      const ok=functionalChain(c,data);
      status.textContent=ok?'La señal alcanza la pantalla.':'Conecta un sensor, acondicionamiento, procesador, comunicación y pantalla en ese orden.';
      return ok;
    };
    panel.append(palette,grid,connections,list,ui.button({label:'Reiniciar diseño',action:()=>{data.cells.fill('');data.links=[];source=undefined;render();}}),
      ui.button({label:'Ejecutar simulación',action:()=>{simulate();}}),
      ui.button({label:'Guardar diseño',action:()=>{if(simulate())submit(data);}},'mobile-primary'));
    render();
  }else{
    panel.append(element('p','Modelo educativo con niveles relativos. Compara combinaciones y revisa tres situaciones.'));
    const indicators=element('dl','','accounting-data');
    const inputs=['Calidad de la señal','Compatibilidad','Procesamiento'].map(title=>{
      const row=element('label',title,'case-board-row');const select=element('select');
      ['Bajo','Medio','Alto'].forEach((level,i)=>select.add(new Option(level,String(i))));
      select.value='1';row.append(select);panel.append(row);return select;
    });
    const refresh=()=>{
      indicators.replaceChildren();
      signalReadings(inputs.map(input=>Number(input.value)) as SignalLevels).forEach((n,i)=>indicators.append(
        element('dt',['Integridad','Estabilidad','Procesamiento','Consistencia','Consumo relativo'][i]),element('dd',['Bajo','Medio','Alto'][n])));
    };
    inputs.forEach(input=>input.addEventListener('change',refresh));
    refresh();panel.append(indicators);
    const answers:number[]=[];
    c.scenarios.forEach((scene,index)=>{
      const feedback=element('p');feedback.setAttribute('role','status');
      panel.append(element('h2',scene.title),element('p',scene.clue));
      ['Revisar la señal de entrada','Evaluar la integración','Comparar capacidad y demanda'].forEach((label,i)=>panel.append(ui.button({label,action:()=>{
        answers[index]=i;feedback.textContent=i===scene.answer?scene.feedback:'Revisa dónde aparece la primera diferencia. Puedes probar otra hipótesis.';
      }})));
      panel.append(feedback);
    });
    panel.append(ui.button({label:'Guardar evaluación',action:()=>{
      if(c.scenarios.some((_,index)=>answers[index]===undefined)){status.textContent='Responde los tres escenarios antes de guardar.';return;}
      submit(answers);
    }},'mobile-primary'));
  }
  panel.append(status,ui.button({label:'Volver',action:back}));
}

