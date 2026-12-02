export const areas=['Administración','Ventas','Compras','Almacén','Atención'];
export const duties=[['Registrar ventas',1],['Consultar existencias',3],['Solicitar productos',2],['Comparar proveedores',2],['Organizar horarios',0],['Registrar gastos',0],['Atender solicitudes',4],['Preparar informes',0],['Actualizar inventarios',3]] as const;
export const stock=[['Mochilas',30,25],['Cuadernos',50,50],['Botellas reutilizables',40,32],['Bolsas artesanales',20,20],['Cajas de regalo',25,18]] as const;
export const suppliers=[['Mercado Horizonte',12,2,20,'Alta'],['Distribuciones Nova',10,5,50,'Media'],['Productores Aurora',14,1,10,'Alta']] as const;
export const docs=[['Ventas','Los ingresos del mes llegaron a S/ 30 000.'],['Solicitudes de compras','Dos áreas repitieron una solicitud.'],['Promociones','Un descuento se aplicó sin consultar el costo.'],['Inventario','Tres productos muestran diferencias.'],['Calendario de pagos','Personal y proveedores vencen en fechas distintas.'],['Informe pendiente','El crecimiento dejó procesos desconectados.']];
export const businesses=[['Tienda de accesorios','Mochilas / botellas / bolsas',15],['Librería y artículos creativos','Cuadernos / material de oficina',10],['Tienda de productos locales','Artesanías / regalos',18]] as const;
export const furniture=['Estantería','Mostrador','Caja','Recepción','Almacén','Escritorio','Productos','Cartel','Planta','Decoración','Circulación'];
export const team=['Daniela','Mateo','Lucía','Gabriel','Valeria'];
export const assignments=['Ventas','Almacén','Atención','Administración','Compras'];
export const budget=['Inventario','Equipamiento','Organización','Capacitación','Publicidad','Herramientas','Reserva','Servicio'];
export const days=[
 ['Apertura','Revisar existencias antes de abrir','Abrir sin comprobar','El primer día define qué se puede ofrecer.'],
 ['Primeros clientes','Confirmar pedidos disponibles','Prometer todo','Una promesa debe coincidir con las existencias.'],
 ['Inventario bajo','Revisar existencias y reponer','Aceptar pedidos sin stock','La reposición tarda los días acordados.'],
 ['Nueva oportunidad','Comparar condiciones antes de comprar','Comprar por impulso','Comprueba plazo, costo y pedido mínimo.'],
 ['Competencia','Revisar el margen antes de ajustar','Bajar precios sin calcular','Que suban las ventas no asegura un mejor resultado.'],
 ['Obligaciones','Reservar efectivo para pagos','Postergar los pagos','El efectivo y el resultado son indicadores distintos.'],
 ['Evaluación','Documentar el resultado','Mirar solo las ventas','Compara saldo, costos, inventario y obligaciones.']
];
export const clients=[['Andrea','Explicar una opción económica'],['Diego','Confirmar existencias'],['Carmen','Dar información clara'],['Nicolás','Mostrar productos con identidad'],['Rosa','Revisar condiciones de compras recurrentes']];
export const problemChoices=[
 ['Productos agotados','Organizar reposición','Ofrecer alternativas y plazos','Confirmar sin existencias'],
 ['Roles confusos','Definir responsabilidades','Coordinar una reunión','Exigir más sin aclarar funciones'],
 ['Competencia','Revisar costos','Mejorar servicio y propuesta','Reducir precios sin evaluar']
];
export const extras=['clientes','caja','resultados','equilibrio','problemas','campana'];
export const revisions=['proveedores','precio','local','equipo','presupuesto','semana',...extras];
export const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
export const difference=(recorded:number,physical:number)=>physical-recorded;
export const ratios=(cost:number,price:number)=>({difference:price-cost,margin:(price-cost)/price*100,markup:(price-cost)/cost*100});
export const cashBalance=(initial:number,receipts:number,payments:number[])=>initial+receipts-sum(payments);
export const supplierCost=(selection:string[])=>((suppliers[Number(selection[1])]?.[1]??0)*Number(selection[2]??0));
export const breakEven=(price:number,variable:number,fixed:number)=>price>variable?Math.ceil(fixed/(price-variable)):null;
const integer=(v:string)=>/^\d{1,5}$/.test(v);
export function week(data:Record<string,string[]>){
 const [,supplierId,units]=data.proveedores??['','0','20'];
 const supplier=suppliers[Number(supplierId)]??suppliers[0],unitCost=businesses[Number(data.negocio?.[0])||0][2];
 const allocation=(data.presupuesto??[]).map(Number),price=Number(data.precio?.[1]??20);
 let stock=Math.floor((allocation[0]??0)/unitCost),value=stock*unitCost;
 let cash=10000-sum(allocation.filter((_,i)=>i!==6))-Number(units)*supplier[1]+(allocation[0]??0)-value;
 let revenue=0,goods=0,paid=0,owing=0;
 return days.slice(0,data.semana?.length??0).map((_,i)=>{
  const decision=data.semana[i];
  if(i+1===supplier[2]){stock+=Number(units);value+=Number(units)*supplier[1];}
  if(i===2&&decision==='0'&&cash>=10*unitCost){stock+=10;value+=10*unitCost;cash-=10*unitCost;}
  if(i===3&&decision==='1'&&cash>=20*unitCost){stock+=20;value+=20*unitCost;cash-=20*unitCost;}
  const salePrice=i===4&&decision==='1'?Math.max(1,price-5):price;
  const demand=[6,11,12,13,18,10,9][i]+(decision==='1'?2:0)+(Number(allocation[4]??0)>=500?2:0)+(data.equipo?.[0]==='Ventas'?1:0);
  const sold=Math.min(stock,demand),sale=sold*salePrice;
  const consumed=stock?Math.round(value*sold/stock):0;
  stock-=sold;value-=consumed;cash+=sale;revenue+=sale;goods+=consumed;
  if(i===5){if(decision==='0'&&cash>=450){cash-=450;paid=450;}else owing=450;}
  const result=revenue-goods-sum(allocation.filter((_,j)=>![0,6].includes(j)))-paid-owing;
  return {cash,stock,revenue,goods,result,owing,sold,demand};
 });
}
export function validEnterprise(stage:string,v:string[]):boolean{
 const exact=(r:readonly string[])=>v.length===r.length&&v.every((x,i)=>x===r[i]);
 switch(stage){
 case 'areas':return exact(duties.map(([,i])=>areas[i]));
 case 'inventario':return exact(stock.map(([,a,b])=>String(difference(a,b))));
 case 'proveedores':{const supplier=suppliers[Number(v[1])];return v.length===3&&['Urgente','Planificada'].includes(v[0])&&/^[0-2]$/.test(v[1])&&integer(v[2])&&Number(v[2])>=supplier[3]&&Number(v[2])*supplier[1]<=3000&&(v[0]!=='Urgente'||supplier[2]<=2);}
 case 'precio':return v.length===2&&v[0]==='15'&&integer(v[1])&&Number(v[1])>0&&Number(v[1])<=100;
 case 'archivo':return exact(docs.map(row=>row[0]));
 case 'negocio':return v.length===2&&/^[0-2]$/.test(v[0])&&!!v[1]?.trim()&&v[1].length<=32;
 case 'local':return v.length===64&&v.every(x=>x===''||furniture.includes(x))&&['Estantería','Caja','Almacén'].every(x=>v.includes(x))&&[3,11,19,27,35,43,51,59].every(i=>v[i]===''||v[i]==='Circulación');
 case 'equipo':return v.length===5&&new Set(v).size===5&&v.every(x=>areas.includes(x));
 case 'presupuesto':return v.length===8&&v.every(integer)&&sum(v.map(Number))<=10000&&Number(v[0])>=100;
 case 'semana':return v.length===7&&v.every(x=>/^[01]$/.test(x));
 case 'clientes':return exact(clients.map(row=>row[1]));
 case 'caja':return exact(['2800','Cobro','Pago','Gasto']);
 case 'resultados':return exact(['700','Resultado y caja son distintos']);
 case 'equilibrio':return exact(['100']);
 case 'problemas':return v.length===3&&v.every(x=>/^[0-2]$/.test(x));
 case 'campana':return v.length===4&&!!v[0]?.trim()&&v[0].length<=32&&['Digital','Impresos','Exhibición','Promociones','Comunidad','Identidad'].includes(v[1])&&integer(v[2])&&Number(v[2])<=500&&['Oferta clara','Fidelización','Productos locales'].includes(v[3]);
 default:return false;
 }
}
export function enterpriseReady(data:Record<string,string[]>){
 const result=week(data).at(-1);
 return !!result&&result.cash>=0&&result.result>=0&&result.owing===0&&data.semana.filter(x=>x==='1').length<=2&&
 data.equipo?.every((x,i)=>x===assignments[i])&&!data.problemas?.includes('2');
}
