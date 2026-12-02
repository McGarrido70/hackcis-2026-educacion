export const buildings=['Planta Nova','Centro Médico','Centro Aurora','Colegio','Comercios','Municipalidad','Centro Nexus','Alumbrado'];
export const previous=[25,20,10,10,10,5,10,10];
export const demands=[[40,25,20,10,15,10,15,10],[25,25,15,10,25,10,12,8],[20,25,10,5,15,5,15,20]];
export const scenarios=['Mañana industrial','Tarde comercial','Noche urbana'];
export const resources=[['Ampliación de suministro',40],['Fuente solar',30],['Fuente eólica',35],['Eficiencia',25],['Almacenamiento',25],['Monitoreo',15],['Documentación',10],['Capacitación',20]] as const;
export const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
export const cost=(values:string[])=>sum(resources.map(([name,price])=>values.includes(name)?price:0));
export const energy=(watts:number,hours:number)=>({wh:watts*hours,kwh:watts*hours/1000});
export const exercises=[[100,5],[500,4],[1000,30]];
export const components=['Generador','Transformador','Motor','Medidor','Interruptor','Dispositivo de protección','Conductores','Panel de distribución','Luminaria','Sensor','Panel solar','Almacenamiento'];
export const groups=['Generación','Transformación','Distribución','Consumo','Medición','Protección','Almacenamiento'];
export const componentAnswers=[0,1,3,4,2,5,2,2,3,4,0,6].map(i=>groups[i]);
export const units=[['Voltaje','V'],['Corriente','A'],['Resistencia','Ω'],['Potencia','W'],['Energía','Wh / kWh']];
export const docs=[
 ['Plan original','100 unidades representaban la demanda anterior.'],['Automatización Nova','La planta amplió su capacidad productiva.'],
 ['Proyecto Aurora','El taller amplió sus pruebas virtuales.'],['Servicios digitales','Nexus creció y requiere revisar la continuidad.'],
 ['Planificación pendiente','Las ampliaciones se aprobaron por separado. La demanda conjunta simulada llegó a 145.']
];
export const diagnosis=[
 ['Demanda mayor al plan','Actualizar la comparación'],['Dos versiones del plano','Contrastar fechas y alcance'],
 ['Almacenamiento contado como suministro','Separar reserva y generación'],['Lectura sin registro','Solicitar verificación'],
 ['Evaluación pendiente','Mantener la revisión abierta']
];
export const safety=[
 ['Instalación pendiente de evaluación','Avisar y esperar evaluación','Documentar y derivar','Ignorar la observación'],
 ['Presión por restablecer servicios','Comunicar qué falta verificar','Mostrar solo el escenario virtual','Declarar todo preparado'],
 ['Documentación incompleta','Registrar las discrepancias','Solicitar una revisión conjunta','Continuar sin revisar']
];
export const maintenance=['Documentación','Evaluación profesional','Observaciones','Incidencias','Recomendaciones del fabricante','Informes','Inventario','Capacitación','Necesidades'];
export const furniture=['Monitoreo','Coordinación','Laboratorio conceptual','Pantallas','Estanterías','Mapa energético'];
export const renewable=['Solar','Eólica','Hidroeléctrica','Convencional'];
export const extras=['fundamentos','renovables','eficiencia','monitoreo','mantenimiento','centro'];
export const revisions=['red','presupuesto','pruebas','diagnostico','seguridad',...extras];
export function scenario(index:number,plan:string[],order:string[]){
 const has=(i:number)=>plan.includes(resources[i][0]);
 const generation=100+(has(0)?30:0)+(has(1)?[20,14,0][index]:0)+(has(2)?[10,25,15][index]:0);
 const demand=demands[index].map((n,i)=>n-(has(3)&&[0,2,4].includes(i)?5:0));
 const essential=[1,7];
 const remaining=order.map(Number).filter(i=>Number.isInteger(i)&&i>=0&&i<8&&!essential.includes(i));
 const priority=[...new Set([...essential,...remaining])];
 const stored=has(4)?15:0;
 const discharged=Math.min(stored,Math.max(0,sum(demand)-generation));
 let available=generation+discharged;
 const allocated=Array(8).fill(0) as number[];
 for(const i of priority){allocated[i]=Math.min(demand[i],available);available-=allocated[i];}
 return {generation,demand,allocated,stored,discharged,remaining:stored-discharged,pending:sum(demand)-sum(allocated),
  covered:demand.map((n,i)=>n===allocated[i])};
}
export function energyValid(stage:string,v:string[]){
 const exact=(a:readonly string[])=>v.length===a.length&&v.every((x,i)=>x===a[i]);
 switch(stage){
 case 'componentes':return exact(componentAnswers);
 case 'fundamentos':return exact(units.map(row=>row[1]));
 case 'consumo':return v.length===6&&v.every((x,i)=>x.trim()!==''&&Number(x)===Object.values(energy(...exercises[Math.floor(i/2)] as [number,number]))[i%2]);
 case 'demanda':return exact(['45','Planta Nova','Colegio y alumbrado']);
 case 'archivo':return exact(docs.map(row=>row[0]));
 case 'red':return v.length===8&&new Set(v).size===8&&v.every(x=>/^[0-7]$/.test(x));
 case 'presupuesto':return new Set(v).size===v.length&&v.every(x=>resources.some(([name])=>name===x))&&cost(v)<=100;
 case 'renovables':return exact(['Solar','Eólica','Combinar fuentes']);
 case 'pruebas':case 'monitoreo':return exact(scenarios);
 case 'eficiencia':return exact(['Iluminación equivalente','Pausar recursos no esenciales','Revisar tiempos de uso']);
 case 'diagnostico':return exact(diagnosis.map(row=>row[1]));
 case 'seguridad':return v.length===3&&v.every(x=>/^[0-2]$/.test(x));
 case 'mantenimiento':return v.length===9&&v.every(x=>['Semanal','Mensual'].includes(x))&&new Set(v).size===2;
 case 'centro':return v.length>=3&&!!v[0]?.trim()&&v[0].length<=32&&['Azul','Ámbar','Verde'].includes(v[1])&&new Set(v.slice(2)).size===v.length-2&&v.slice(2).every(x=>furniture.includes(x));
 default:return false;
 }
}
export function energyReady(data:Record<string,string[]>){
 return ['red','presupuesto','pruebas','diagnostico','seguridad'].every(stage=>energyValid(stage,data[stage]??[]))&&
 !data.seguridad.includes('2')&&scenarios.every((_,i)=>scenario(i,data.presupuesto,data.red).pending===0);
}
