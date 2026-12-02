export const accounts=['Caja','Inventarios','Cuentas por cobrar','Equipos','Cuentas por pagar','Capital','Ventas','Costo de ventas','Alquiler','Servicios'];
export const types=['Activo','Pasivo','Patrimonio','Ingreso','Gasto'];
export const classes=[0,0,0,0,1,2,3,4,4,4];
type Entry=[debit:number,credit:number,amount:number];
type Operation=[id:string,label:string,entries:Entry[]];
export const operations:Operation[]=[
 ['A01','Aporte inicial en efectivo · S/ 10 000',[[0,5,10000]]],
 ['A02','Compra de inventario al contado · S/ 2000',[[1,0,2000]]],
 ['A03','Compra de inventario a crédito · S/ 1500',[[1,4,1500]]],
 ['A04','Pago de alquiler · S/ 500',[[8,0,500]]],
 ['A05','Venta al contado · S/ 1200. Costo · S/ 700',[[0,6,1200],[7,1,700]]],
 ['A06','Venta a crédito · S/ 800. Costo · S/ 450',[[2,6,800],[7,1,450]]],
 ['A07','Cobro a cliente · S/ 300',[[0,2,300]]],
 ['A08','Pago a proveedor · S/ 500',[[4,0,500]]],
 ['A09','Pago de servicios · S/ 200',[[9,0,200]]],
 ['A10','Compra de equipos al contado · S/ 1000',[[3,0,1000]]]
];
export const encode=(rows:Entry[])=>rows.map(row=>row.join(':')).join('|');
export function post(journal:Record<string,string>,id:string,entries:string){
 const operation=operations.find(row=>row[0]===id);
 if(!operation||Object.hasOwn(journal,id)||encode(operation[2])!==entries)return journal;
 return {...journal,[id]:entries};
}
export function ledger(journal:Record<string,string>){
 const debit=accounts.map(()=>0),credit=accounts.map(()=>0);
 for(const [id,,rows] of operations){
  if(journal[id]!==encode(rows))continue;
  for(const [d,c,value] of rows){debit[d]+=value;credit[c]+=value;}
 }
 return debit.map((value,i)=>({debit:value,credit:credit[i],balance:value-credit[i]}));
}
export function statements(journal:Record<string,string>){
 const b=ledger(journal).map(row=>row.balance);
 const assets=b[0]+b[1]+b[2]+b[3],liabilities=-b[4],capital=-b[5],sales=-b[6],gross=sales-b[7];
 const result=gross-b[8]-b[9];
 return {assets,liabilities,capital,equity:capital+result,sales,gross,result};
}
export const bank=(inTransit=600,unprocessed=800,fee=100,collection=300)=>({statement:5400+inTransit-unprocessed,books:5000-fee+collection});
export function applyMovement(balance:number,amount:number){
 return Number.isSafeInteger(amount)&&amount>0&&amount<=balance?balance-amount:balance;
}
export function inventory(sold:number){
 return Number.isInteger(sold)&&sold>=0&&sold<=30?{quantity:30-sold,cost:sold*15,value:(30-sold)*15}:undefined;
}
export const documents=[['Factura','Compra o venta documentada'],['Boleta','Venta al consumidor'],['Recibo','Constancia de un cobro'],['Orden de compra','Solicitud a proveedor'],['Guía de remisión','Traslado de mercancía'],['Estado de cuenta','Movimientos bancarios'],['Comprobante de egreso','Salida de efectivo'],['Nota de crédito','Ajuste a un documento anterior']];
export const archive=[['Compra de equipos','S/ 1000. La computadora se registró como gasto.'],['Venta a crédito','S/ 800. Aparece como cobro en efectivo.'],['Pago a proveedor','S/ 500. Aparece dos veces.'],['Gasto de servicios','S/ 200. Falta en el libro.'],['Registro de ventas','Se registró la venta de S/ 1200; falta el costo de S/ 700.']];
export const corrections=['Equipos en vez de gasto','Cuenta por cobrar en vez de caja','Conservar un solo pago','Registrar el gasto respaldado','Registrar el costo de venta'];
export const receivables=[['Andrea',300],['Gabriel',500],['Carmen',200]] as const;
export const payables=[['Mercado Horizonte',500],['Distribuciones Nova',800],['Productores Aurora',300],['Servicios Atlas',200]] as const;
export const review=[['Asiento respaldado',0],['Importe distinto al comprobante',1],['Cuenta incorrecta',1],['Documento duplicado',1],['Operación omitida',1],['Fecha inconsistente sin respaldo',2],['Asiento descuadrado',1],['Operación aún por verificar',3]] as const;
export const statuses=['Correcto','Requiere corrección','Requiere documentación','Requiere revisión del supervisor'];
export const ethics=[['Falta un comprobante','Solicitar documentación','Marcar pendiente','Inventar un comprobante'],['Piden información privada','Verificar autorización','Consultar al responsable','Entregar todos los documentos'],['Presión por cerrar','Comunicar inconsistencias','Presentar informe preliminar','Ocultar diferencias']];
export const desk=['Computadora','Calculadora','Archivadores','Impresora','Estanterías','Mesa','Lámpara','Panel'];
export const extras=['cobrar','pagar','existencias','escritorio'];
export const revisions=['diario','mayor','bancos','comprobacion','estados','errores','etica',...extras];
export function journalFrom(data:Record<string,string[]>){
 return Object.fromEntries(operations.map(([id],i)=>[id,data.diario?.[i]??'']));
}
export function validBalance(stage:string,v:string[],data:Record<string,string[]>):boolean{
 const exact=(items:readonly string[])=>items.length===v.length&&items.every((x,i)=>v[i]===x);
 switch(stage){
 case 'documentos':return exact(documents.map(row=>row[1]));
 case 'cuentas':return exact([...classes.map(i=>types[i]),'15000']);
 case 'partida':return exact(operations.slice(0,4).map(row=>encode(row[2])));
 case 'venta':return exact([encode(operations[4][2])]);
 case 'diario':return exact(operations.map(row=>encode(row[2])));
 case 'mayor':return exact(ledger(journalFrom(data)).map(row=>String(row.balance)));
 case 'archivo':return exact(corrections);
 case 'bancos':return exact([String(bank().statement),String(bank().books)]);
 case 'cobrar':return exact(receivables.map(([,amount],i)=>String(i===2?applyMovement(amount,100):amount)));
 case 'pagar':return exact(payables.map(([,amount],i)=>String(i===0?applyMovement(amount,200):amount)));
 case 'existencias':{const r=inventory(12)!;return exact([String(r.quantity),String(r.cost),String(r.value)]);}
 case 'comprobacion':{const rows=ledger(journalFrom(data));return exact([String(rows.reduce((sum,r)=>sum+r.debit,0)),String(rows.reduce((sum,r)=>sum+r.credit,0)),'Revisar evidencia']);}
 case 'estados':{const r=statements(journalFrom(data));return exact([r.sales,r.gross,r.result,r.assets,r.liabilities,r.equity].map(String));}
 case 'errores':return exact(review.map(([,i])=>statuses[i]));
 case 'etica':return v.length===3&&v.every(x=>/^[0-2]$/.test(x));
 case 'escritorio':return v.length>=3&&v.length<=8&&new Set(v).size===v.length&&v.every(x=>desk.includes(x));
 default:return false;
 }
}
export const balanceReady=(data:Record<string,string[]>)=>['diario','mayor','archivo','bancos','comprobacion','estados','errores','etica'].every(stage=>validBalance(stage,data[stage]??[],data))&&data.etica.every(x=>x!=='2');
