export const components=['Sensor de presencia','Sensor de color','Sensor de temperatura','Sensor de distancia','Controlador conceptual','Actuador','Motor conceptual','Panel de monitoreo','Indicador luminoso','Interfaz de supervisión'];
export const functions=['Detectar si hay caja','Reconocer color','Representar temperatura','Representar distancia','Interpretar señales y reglas','Representar una acción','Representar movimiento','Mostrar resultados del proceso','Comunicar un estado puntual','Permitir consultar el proceso'];
export const colors=['Roja','Azul','Amarilla','Verde'];
export const sensors=['Color','Presencia','Identificación','Tamaño'];
export const boxes=Array.from({length:5},(_,i)=>({color:colors[i]??'Sin identificar',size:i%2?'Grande':'Pequeña',label:i<4?'Caja '+(i+1):'',review:i===4}));
export const sensorReading=(index:number,sensor:number)=>[boxes[index].color,'Caja presente',boxes[index].label||'Sin etiqueta',boxes[index].size][sensor];
export const chain=['Entrada','Procesamiento','Salida'];
export const signalTasks=['Sensor de color','Comparar color','Registrar categoría','Sensor de presencia','Interpretar presencia','Registrar producto','Identificación vacía','Comprobar que falta un dato','Aviso de revisión'];
export const ruleTasks=[
 ['Color','Usar categorías actuales','Usar categorías anteriores'],
 ['Información incompleta','Enviar a revisión','Asignar por defecto'],
 ['Clasificación combinada','Comprobar color y tamaño','Usar solo el color'],
 ['Registro','Contar cada caja una vez','Contar también la lectura repetida']
];
export const docs=[
 ['Diagrama original','Cuatro estaciones · Identificación, selección, revisión y salida.'],
 ['Nuevo sistema de sensores','Color, presencia, tamaño e identificación son señales distintas.'],
 ['Tabla anterior','Roja → A; Azul → B; Amarilla → C.'],
 ['Tabla actual','Roja → Fruta; Azul → Papelería; Amarilla → Hogar; Verde → Reserva.'],
 ['Informe de integración','Las pruebas individuales terminaron. Falta comprobar categorías y estaciones juntas.']
];
export const stations=['Entrada','Cinta','Identificación','Clasificación','Revisión','Calidad','Almacén','Monitoreo','Salida'];
export const requiredPath=[0,2,3,4,5,8];
export const neighbors=(a:number,b:number)=>Math.abs(a%8-b%8)+Math.abs(Math.floor(a/8)-Math.floor(b/8))===1;
export const defaultGrid=['0:16','1:17','2:18','3:19','4:20','5:21','8:22'];
export function decodeGrid(entries:string[]){
 return entries.map(value=>value.split(':').map(Number));
}
export function validGrid(entries:string[]){
 if(!entries.length||entries.some(e=>!/^([0-8]):([0-9]|[1-5][0-9]|6[0-3])$/.test(e)))return false;
 const pairs=decodeGrid(entries);
 if(new Set(pairs.map(([,cell])=>cell)).size!==pairs.length||new Set(pairs.filter(([id])=>id!==1).map(([id])=>id)).size!==pairs.filter(([id])=>id!==1).length)return false;
 let previous=-1;
 for(const [index,[id,cell]] of pairs.entries()){
  if(id===6||id===7)continue;
  if(id!==1&&id!==requiredPath[previous+1])return false;
  if(id!==1)previous++;
  const next=pairs.slice(index+1).find(([kind])=>kind!==6&&kind!==7);
  if(next&&!neighbors(cell,next[1]))return false;
 }
 const route=pairs.filter(([id])=>id!==6&&id!==7);
 return previous===requiredPath.length-1&&route[0]?.[0]===0&&route.at(-1)?.[0]===8;
}
export const scenarios=['Producción básica','Productos variados','Información incompleta'];
export function simulate(index:number,rules:string[],grid:string[]){
 const input=[20,30,25][index],ready=validGrid(grid);
 let identified=0,correct=0,pending=0,incorrect=0,recorded=0;
 const categories=[0,0,0,0],states:string[]=[];
 for(let i=0;i<input;i++){
  if(!ready){states.push('En espera');continue;}
  const missing=index===2&&i%5===4;
  const color=i%(index===0?3:4),combined=index===1&&i%3===0;
  if(!missing)identified++;
  if(missing&&rules[1]==='0'){pending++;states.push('Revisión');continue;}
  let destination=color;
  if(rules[0]!=='0'||missing||combined&&rules[2]!=='0')destination=(color+1)%4;
  categories[destination]++;
  if(destination===color&&!missing){correct++;states.push('Conforme');}
  else{incorrect++;states.push('Inconsistencia');}
  recorded+=rules[3]==='0'?1:2;
 }
 return {input,identified,correct,pending,incorrect,recorded,categories,states,rate:correct/input*100};
}
export const problems=[
 ['Categoría anterior','Tabla anterior','Actualizar tabla ficticia'],['Información incompleta','Etiqueta vacía','Enviar a revisión'],
 ['Registro duplicado','Dos lecturas, mismo ID','Contar cada ID una vez'],['Estación con otro nombre','Diagrama no coincide','Conciliar nombres'],
 ['Panel antiguo','Ciclo anterior seleccionado','Actualizar ciclo mostrado']
];
export const quality=Array.from({length:10},(_,i)=>{
 const expected=colors[i%4],missing=i===2||i===7,registered=missing?'Sin etiqueta':i===4||i===8?colors[(i+1)%4]:expected;
 return {id:'N-'+(i+1),expected,registered,status:missing?'Pendiente de revisión':expected===registered?'Conforme':'Inconsistencia detectada',
  reason:missing?'Falta información':expected===registered?'Coincide con la categoría':'La categoría difiere'};
});
export const safety=[
 ['Una estación necesita revisión','Avisar y esperar autorización','Documentar y pedir evaluación','Ignorar la advertencia'],
 ['Ramiro pide aprobar antes de verificar','Explicar qué falta verificar','Mostrar solo funciones verificadas','Aprobar sin evidencias'],
 ['El diagrama no coincide','Comunicar las diferencias','Revisar la documentación juntos','Ignorar las diferencias']
];
export const budget=[
 ['Revisión de sensores',20],['Integración de sistemas',30],['Monitoreo industrial',20],['Capacitación',20],['Control de calidad',25],
 ['Documentación técnica',15],['Mantenimiento preventivo',20],['Pruebas de integración',25]
] as const;
export const total=(v:string[])=>budget.reduce((s,[name,cost])=>s+(v.includes(name)?cost:0),0);
export const extras=['monitoreo','presupuesto','centro'];
export const revisions=['reglas','fabrica','produccion','monitoreo','diagnostico','calidad','seguridad','centro','presupuesto'];
export function automationValid(stage:string,v:string[],data:Record<string,string[]>){
 const exact=(a:readonly string[])=>v.length===a.length&&v.every((x,i)=>x===a[i]);
 switch(stage){
 case 'componentes':return exact(functions);
 case 'sensores':return exact(['Color','Presencia','Identificación + tamaño']);
 case 'proceso':return exact(signalTasks.map((_,i)=>chain[i%3]));
 case 'reglas':return v.length===4&&v.every(x=>['0','1'].includes(x));
 case 'archivo':return exact(docs.map(row=>row[0]));
 case 'fabrica':return validGrid(v);
 case 'produccion':return validGrid(data.fabrica??[])&&exact(scenarios);
 case 'monitoreo':return exact(scenarios);
 case 'diagnostico':return exact(problems.map(row=>row[2]));
 case 'calidad':return exact(quality.map(row=>row.status+'|'+row.reason));
 case 'seguridad':return v.length===3&&v.every(x=>['0','1','2'].includes(x));
 case 'presupuesto':return new Set(v).size===v.length&&total(v)<=100&&v.every(x=>budget.some(([name])=>name===x));
 case 'centro':return v.length===5&&!!v[0]?.trim()&&v[0].length<=32&&['Ámbar','Esmeralda','Azul'].includes(v[1])&&v.slice(2).every(row=>validGrid(row.split(',')));
 default:return false;
 }
}
export function automationReady(data:Record<string,string[]>){
 return validGrid(data.fabrica??[])&&automationValid('reglas',data.reglas??[],data)&&data.reglas.every(x=>x==='0')&&
  automationValid('produccion',data.produccion??[],data)&&automationValid('calidad',data.calidad??[],data)&&
  automationValid('seguridad',data.seguridad??[],data)&&data.seguridad.every(v=>v!=='2');
}
