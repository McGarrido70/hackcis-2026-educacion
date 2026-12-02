export const destinations=['Atlas','Casa Aurora','Colegio Horizonte','Mercado Horizonte','Nexus','Centro Médico','Planta Nova','Municipalidad'];
export const points=[[47,53],[26,35],[60,28],[22,66],[77,55],[44,17],[72,82],[32,82]];
const distances=[[0,4,6,3,8],[4,0,3,2,6],[6,3,0,4,4],[3,2,4,0,7],[8,6,4,7,0]];
export const products=['Mochilas','Cuadernos','Botellas','Cajas de regalo','Materiales educativos','Productos artesanales','Artículos de oficina','Decoración'];
export const received=[30,45,18];
export const initial=[35,65,25,15,20,12,30,10];
export const orders=[
 {id:'HZ-027',destination:1,load:12,items:[[0,10],[1,15]],due:50},
 {id:'HZ-028',destination:2,load:15,items:[[1,20],[2,5]],due:65},
 {id:'HZ-029',destination:3,load:8,items:[[3,8],[0,5]],due:45},
 {id:'HZ-030',destination:4,load:10,items:[[2,10],[1,5]],due:85},
 {id:'HZ-031',destination:2,load:5,items:[[4,5]],due:70},
 {id:'HZ-032',destination:3,load:6,items:[[5,6]],due:65}
];
export const vehicles=[
 {name:'Camión Nova',capacity:40,rate:200,fixed:1500},
 {name:'Furgoneta Aurora',capacity:25,rate:150,fixed:1000},
 {name:'Vehículo urbano Atlas',capacity:15,rate:100,fixed:800},
 {name:'Furgoneta Horizonte',capacity:25,rate:150,fixed:1000}
];
export const steps=['Proveedor','Recepción','Almacenamiento','Inventario','Preparación','Despacho','Transporte','Entrega','Devoluciones'];
export const stageNotes=['Confirma la orden de compra y su versión.','Compara lo solicitado, lo documentado y lo contado.','Asigna una ubicación a cada lote.','Distingue existencias físicas, disponibles y reservadas.','Usa la versión vigente del pedido.','Verifica el contenido y la etiqueta.','Consulta la ruta y su confirmación.','Registra la recepción del cliente.','Aísla lo devuelto hasta revisarlo.'];
export const warehouse=['Recepción','Estanterías','Clasificación','Preparación','Revisión','Despacho','Oficina','Pasillo','Devoluciones','En revisión'];
export const locations=['A01','A02','B01','B02','C01','C02'];
export const abc=[4000,2500,1500,1000,700,300];
export const proposals=[['Sistema compartido',30],['Organizar almacén',20],['Capacitación',20],['Trazabilidad',25],['Planificar rutas',20],['Monitorear inventario',15],['Gestionar devoluciones',15],['Coordinar proveedores',20]] as const;
export const discrepancies=['Contenido','Destino','Estado','Sincronización'];
export const documents=[
 ['Pedido original','HZ-027 · Casa Aurora · 10 mochilas y 15 cuadernos'],
 ['Lista de preparación','HZ-027 · 10 mochilas y 15 botellas'],
 ['Etiqueta de despacho','HZ-027 · Mercado Horizonte'],
 ['Registro de transporte','HZ-027 · En distribución'],
 ['Registro comercial','HZ-027 · Entregado'],
 ['Historial de actualización','Ventas, almacén y distribución conservan versiones distintas.']
];
export const statuses=['Recibido','Almacenado','Reservado','Preparado','Verificado','Despachado','En distribución','Entregado','Retorno registrado','En revisión'];
export type OrderRecord={index:number;stage:number;history:number[]};
export function moveStock(stock:number[],index:number,amount:number){
 if(!Number.isSafeInteger(amount)||!Number.isInteger(index)||index<0||index>=stock.length||!Number.isSafeInteger(stock[index]+amount)||stock[index]+amount<0)return stock;
 return stock.map((value,i)=>i===index?value+amount:value);
}
export function transition(record:OrderRecord,stage:number){
 return stage===record.stage+1&&stage<statuses.length?{...record,stage,history:[...record.history,stage]}:record;
}
export function reserve(stock:number[],items:number[][]){
 let available=stock;
 for(const [product,amount] of items){
  if(!Number.isSafeInteger(amount)||amount<=0)return stock;
  const next=moveStock(available,product,-amount);
  if(next===available)return stock;
  available=next;
 }
 return available;
}
export function prepare(stock:number[],records:OrderRecord[],index:number,quantities:number[]){
 const order=orders[index];
 if(!order||records.some(r=>r.index===index)||quantities.length!==order.items.length||order.items.some(([p,n],i)=>n!==quantities[i]||stock[p]<n))return {stock,records};
 const available=reserve(stock,order.items);
 if(available===stock)return {stock,records};
 const record=[1,2,3,4].reduce(transition,{index,stage:0,history:[0]});
 return {stock:available,records:[...records,record]};
}
export function routeDistance(stops:number[]){
 if(stops.some(stop=>!Number.isInteger(stop)||stop<1||stop>4))return null;
 return [...stops,0].reduce((sum,stop,i)=>sum+distances[i===0?0:stops[i-1]][stop],0);
}
export const transportCost=(km:number,vehicle:number)=>vehicles[vehicle].fixed+km*vehicles[vehicle].rate;
export const referenceLoad=orders.slice(0,4).reduce((sum,order)=>sum+order.load,0);
export const sequence=(n:number)=>Array.from({length:n},(_,i)=>String(i));
const exact=(a:string[],b:string[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export const optional=['clasificar','inventario','abc','etiquetas','jornada2','jornada3','devoluciones','reposicion','mejora','problemas'];
export const revisable=['almacen','rutas','flota','jornada','resultados'];
export const money=(cents:number)=>(cents/100).toFixed(2);
type Data=Record<string,string[]>;
export function shipment(data:Data,day=1){
 const orderIds=day===3?[...sequence(4),...sequence(2).map(i=>String(Number(i)+4))]:sequence(4);
 const planned=[...(data.rutas??[]),...(day===3?['4','5']:[])];
 const allocation=data[day===1?'flota':'jornada'+day]??[];
 const trips=vehicles.map((v,index)=>{
  const ids=planned.map(Number).filter(id=>allocation[id]===String(index)&&orderIds.includes(String(id)));
  const load=ids.reduce((sum,id)=>sum+orders[id].load,0);
  const km=routeDistance(ids.map(id=>orders[id].destination))??0;
  const allowed=(day!==2||index!==0||ids.length===0)&&load<=v.capacity;
  let elapsed=0,previous=0;
  const arrivals=ids.map(id=>{
   const stop=orders[id].destination;
   elapsed+=distances[previous][stop]*4+6;previous=stop;
   return elapsed;
  });
  return {index,ids,load,km,cost:ids.length?transportCost(km,index):0,allowed,arrivals};
 });
 return {trips,valid:trips.every(t=>t.allowed),orderIds};
}
export function metrics(data:Data,day=1){
 const {trips,valid,orderIds}=shipment(data,day);
 const committed=day===1?data.jornada?.[0]==='confirmar':!!data['jornada'+day];
 let verified={stock:initial,records:[] as OrderRecord[]};
 if(data.pedidos)for(const id of orderIds.map(Number)){
  const quantities=id<4?data.pedidos[id]?.split(':').map(Number):orders[id].items.map(([,n])=>n);
  if(quantities)verified=prepare(verified.stock,verified.records,id,quantities);
 }
 const active=committed&&valid?trips.filter(t=>t.ids.length&&t.ids.every(id=>verified.records.some(r=>r.index===id))):[];
 const records=verified.records.map(record=>{
  if(!active.some(t=>t.ids.includes(record.index)))return record;
  const delivered=[5,6,7].reduce(transition,record);
  return day===1&&data.devoluciones?.includes(orders[record.index].id)?[8,9].reduce(transition,delivered):delivered;
 });
 const delivered=records.filter(r=>r.history.includes(7)).length;
 const onTime=active.reduce((sum,t)=>sum+t.arrivals.filter((time,i)=>time<=orders[t.ids[i]].due).length,0);
 const returns=records.filter(r=>r.stage===9).length;
 return {records,registered:orderIds.length,prepared:records.length,delivered,onTime,returns,correct:delivered-returns,
  km:active.reduce((sum,t)=>sum+t.km,0),cost:active.reduce((sum,t)=>sum+t.cost,0),pending:orderIds.length-delivered,trips:active,stock:verified.stock};
}
export const reorderPoint=(daily:number,days:number,safety:number)=>daily*days+safety;
export function validLogistics(stage:string,v:string[],data:Data):boolean{
 const order=(n:number)=>v.length===n&&new Set(v).size===n&&v.every(x=>sequence(n).includes(x));
 const numeric=(max:number)=>v.every(x=>/^\d+$/.test(x)&&Number(x)<=max);
 switch(stage){
 case 'cadena':return exact(v,sequence(9));
 case 'recepcion':return exact(v.slice(0,5),['30','45','18','5','2'])&&v.length===6&&v[5].trim().length>0&&v[5].length<=200;
 case 'almacen':return v.length===80&&v.every(x=>!x||warehouse.includes(x))&&warehouse.slice(0,6).every(x=>v.includes(x));
 case 'clasificar':return v.length===8&&v.every(x=>locations.includes(x));
 case 'inventario':return v.length===4&&numeric(999)&&v.every((x,i)=>Number(x)<=initial[i]);
 case 'abc':return exact(v,sequence(6));
 case 'expediente':return exact(v,discrepancies);
 case 'pedidos':return exact(v,orders.slice(0,4).map(o=>o.items.map(([,n])=>n).join(':')));
 case 'etiquetas':return v.length===4&&v.every(x=>/^[1-9]\d?$/.test(x))&&!!data.pedidos;
 case 'rutas':return order(4);
 case 'flota':case 'jornada2':case 'jornada3':{
  const day=stage==='flota'?1:stage==='jornada2'?2:3;
  return !!data.rutas&&v.length===(day===3?6:4)&&v.every(x=>['0','1','2','3','-'].includes(x))&&v.some(x=>x!=='-')&&shipment({...data,[stage]:v},day).valid;
 }
 case 'jornada':return exact(v,['confirmar'])&&!!data.flota&&shipment(data).valid;
 case 'resultados':{const r=metrics(data);return !!data.jornada&&exact(v,[String(r.delivered),String(r.pending)]);}
 case 'devoluciones':return v.length>0&&new Set(v).size===v.length&&v.every(id=>metrics({...data,devoluciones:[]}).records.some(r=>orders[r.index].id===id&&r.stage===7));
 case 'reposicion':return v.length===3&&numeric(999)&&Number(v[0])>0&&Number(v[1])>0;
 case 'mejora':return v.length>0&&new Set(v).size===v.length&&numeric(7)&&v.reduce((sum,i)=>sum+proposals[Number(i)][1],0)<=100;
 case 'problemas':return v.length===3&&numeric(2);
 default:return false;
 }
}
export const logisticsReady=(data:Data)=>metrics(data).delivered===4&&!(data.problemas??[]).includes('2');

