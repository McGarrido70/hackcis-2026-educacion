export type Product={id:string;name:string;category:string;price:number;stock:number};
export type OrderState='Pendiente'|'En preparación'|'Entregado'|'Cancelado';
export type Line={id:string;quantity:number;price:number};
export type Order={id:string;date:string;state:OrderState;lines:Line[];total:number};
export type Market={products:Product[];orders:Order[]};
export const states:OrderState[]=['Pendiente','En preparación','Entregado','Cancelado'];
export const initialMarket=():Market=>({products:[
 {id:'A',name:'Canasta pequeña',category:'Mercado',price:800,stock:12},
 {id:'B',name:'Mermelada local',category:'Mercado',price:1200,stock:8},
 {id:'C',name:'Pan artesanal',category:'Mercado',price:500,stock:5}
],orders:[]});
export const currency=(cents:number)=>'S/ '+(cents/100).toFixed(2);
export function addProduct(market:Market,product:Product,editing=false){
 const {id,name,price,stock}=product;
 const exists=market.products.some(p=>p.id===id);
 if(!id.trim()||!name.trim()||!Number.isSafeInteger(price)||price<=0||price>10000000||
  !Number.isSafeInteger(stock)||stock<0||stock>10000||exists!==editing)return market;
 return {...market,products:editing?market.products.map(p=>p.id===id?product:p):[...market.products,product]};
}
export const amount=(lines:Line[])=>lines.reduce((sum,line)=>sum+line.quantity*line.price,0);
export function confirmOrder(market:Market,id:string,requested:Record<string,number>){
 if(!id||market.orders.some(order=>order.id===id))return market;
 const lines:Line[]=[];
 for(const [productId,quantity] of Object.entries(requested)){
  const product=market.products.find(p=>p.id===productId);
  if(!product||!Number.isSafeInteger(quantity)||quantity<1||quantity>product.stock)return market;
  lines.push({id:productId,quantity,price:product.price});
 }
 if(!lines.length)return market;
 const quantities=new Map(lines.map(line=>[line.id,line.quantity]));
 return {products:market.products.map(p=>({...p,stock:p.stock-(quantities.get(p.id)??0)})),
  orders:[...market.orders,{id,date:'Día 1 · PixelWorks',state:'Pendiente' as const,lines,total:amount(lines)}]};
}
export function updateOrder(market:Market,id:string,state:OrderState){
 const order=market.orders.find(o=>o.id===id);
 if(!order||!states.includes(state)||order.state===state||order.state==='Cancelado'||order.state==='Entregado'||
  (order.state==='En preparación'&&state==='Pendiente'))return market;
 const products=state==='Cancelado'?market.products.map(p=>({...p,stock:p.stock+(order.lines.find(line=>line.id===p.id)?.quantity??0)})):market.products;
 return {products,orders:market.orders.map(o=>o.id===id?{...o,state}:o)};
}
export const sales=(market:Market)=>{
 const delivered=market.orders.filter(order=>order.state==='Entregado');
 return {registered:market.orders.length,pending:market.orders.filter(o=>o.state==='Pendiente'||o.state==='En preparación').length,
  delivered:delivered.length,total:delivered.reduce((sum,o)=>sum+o.total,0),available:market.products.filter(p=>p.stock>0).length};
};
export const tasks=['Crear catálogo','Registrar productos','Actualizar cantidades','Registrar pedidos','Calcular importes','Consultar pedidos','Actualizar estados','Mostrar resumen'];
export const columns=['Pendiente','En desarrollo','En pruebas','Completado'];
export const dependencies=[['Registrar pedidos','Crear catálogo'],['Actualizar estados','Consultar pedidos'],['Mostrar resumen','Registrar pedidos']];
export const schema=[
 ['Productos','ID del producto','Nombre','Categoría','Precio','Cantidad disponible'],
 ['Pedidos','ID del pedido','Fecha','Estado','Importe total'],
 ['Detalle del pedido','ID del detalle','ID del pedido','ID del producto','Cantidad','Precio unitario registrado']
];
export const types=[['Identificador','Texto','Texto','Importe','Entero'],['Identificador','Fecha','Texto','Importe'],['Identificador','Referencia','Referencia','Entero','Importe']];
export const relations=['Detalle → Pedidos','Detalle → Productos'];
export const pages=['Inicio','Productos','Pedidos','Historial','Inventario','Resumen'];
export const themes=['Azul tecnológico','Verde comercial','Naranja creativo','Violeta moderno','Personalizado'];
export const icons=['◆','✦','▣','●'];
export const placements=['Superior','Inferior'];
export const blocks=[
 ['Registrar producto','Validar nombre, precio, cantidad e ID','Guardar sin validar'],
 ['Calcular un pedido','Multiplicar cada cantidad por su precio y sumar','Sumar cantidad y precio'],
 ['Validar disponibilidad','Confirmar solo si cantidad ≤ existencias','Confirmar cualquier cantidad'],
 ['Actualizar un pedido','Buscar por ID y guardar el nuevo estado','Cambiar solo el mensaje de pantalla']
];
export const bugs=[
 ['Importe incorrecto','total = cantidad + precio','total = cantidad × precio'],
 ['Productos duplicados','guardar(producto)','si ID único → guardar'],
 ['Inventario inconsistente','confirmar(cantidad)','si cantidad ≤ existencias → confirmar'],
 ['Formulario incompleto','guardar(nombre)','si nombre no vacío → guardar'],
 ['Pedido duplicado','confirmar → insertar en cada clic','confirmar un ID una sola vez']
];
export const files=[
 ['Solicitud original','Rosa pidió una aplicación sencilla para organizar productos y pedidos.'],
 ['Prototipo inicial','Catálogo, pedidos y estados. La primera versión reunía las operaciones esenciales.'],
 ['Solicitudes adicionales','Puntos, estadísticas avanzadas, animaciones, personalización y promociones.'],
 ['Registro de tareas','Una parte de las funciones extra se completó antes de probar un pedido de principio a fin.'],
 ['Último mensaje de Gabriel','Seguimos agregando funciones, pero todavía no podemos registrar correctamente un pedido completo. Terminemos lo esencial.']
];
export const cases=['Producto válido','Producto sin nombre','Identificador duplicado','Importe correcto','Pedido válido','Cantidad superior al inventario','Existencias actualizadas','Consultar y actualizar pedido'];
export const delivery=['Funciones verificadas','Documentación de uso','Errores conocidos','Datos ficticios','Instrucciones de uso','Solicitudes pendientes','Plan de mantenimiento','Copia de referencia'];
export const feedback=[
 ['Rosa: No encuentro los pedidos.','Poner un acceso visible','Observar cómo navega Rosa','Ignorar la dificultad','El acceso queda a la vista.','El equipo adapta la navegación al recorrido.','El problema sigue abierto.'],
 ['Rosa: No entiendo «ERROR 004».','Escribir un mensaje claro','Explicar cómo corregir el dato','Dejar solo el código','Rosa entiende qué ocurrió.','El mensaje guía el siguiente intento.','Rosa tiene que pedir ayuda.'],
 ['Rosa: Me gustaría añadir promociones.','Registrar la idea para otra versión','Evaluarla tras verificar lo esencial','Dejar de probar y empezar promociones','La solicitud queda anotada.','El equipo mantiene el foco en el pedido completo.','Las operaciones esenciales quedan sin verificar.']
];
export function runMarketTests(data:Record<string,string[]>){
 const market=initialMarket(),rules=data.codigo??[],fixes=data.depurar??[];
 const sample={id:'X',name:'Producto de prueba',category:'Mercado',stock:3,price:300};
 const inserted=addProduct(market,sample),order=confirmOrder(market,'QA-1',{A:2,B:1,C:3});
 return [
  inserted.products.some(p=>p.id==='X'),
  rules[0]==='0'&&fixes[3]==='1'&&addProduct(market,{...sample,name:''})===market,
  rules[0]==='0'&&fixes[1]==='1'&&addProduct(inserted,sample)===inserted,
  rules[1]==='0'&&fixes[0]==='1'&&order.orders[0]?.total===4300,
  fixes[4]==='1'&&order.orders.length===1&&confirmOrder(order,'QA-1',{A:2})===order,
  rules[2]==='0'&&fixes[2]==='1'&&confirmOrder(market,'QA-2',{C:7})===market,
  rules[2]==='0'&&fixes[2]==='1'&&order.products.find(p=>p.id==='C')?.stock===2,
  rules[3]==='0'&&updateOrder(order,'QA-1','Entregado').orders.find(o=>o.id==='QA-1')?.state==='Entregado'
 ];
}
export const marketExtras=['tareas','personalizar','entrega'];
export const marketRevisions=['datos','codigo','depurar','pruebas','usuario','personalizar','entrega'];
export function validMarketStage(stage:string,v:string[],data:Record<string,string[]>){
 const exact=(expected:string[])=>v.length===expected.length&&v.every((value,i)=>value===expected[i]);
 switch(stage){
  case 'tareas':return v.length===11&&v.slice(0,8).every(x=>columns.includes(x))&&v.slice(8).every((x,i)=>x===dependencies[i][1]);
  case 'datos':return exact([...types.flat(),...relations]);
  case 'diseno':case 'personalizar':return v.length===8&&!!v[0]?.trim()&&v[0].length<=32&&themes.includes(v[1])&&icons.includes(v[2])&&placements.includes(v[3])&&
   /^#[0-9a-f]{6}$/i.test(v[4])&&new Set(v.slice(5)).size===3&&v.slice(5).every(x=>pages.slice(1).includes(x));
  case 'codigo':return v.length===4&&v.every(x=>['0','1'].includes(x));
  case 'depurar':return v.length===5&&v.every(x=>['0','1'].includes(x));
  case 'archivo':return v.length===files.length&&files.every(([name])=>v.includes(name));
  case 'aplicacion':return exact(['Pedido entregado']);
  case 'pruebas':return exact(runMarketTests(data).map(String));
  case 'usuario':return v.length===3&&v.every(x=>['0','1','2'].includes(x));
  case 'entrega':return new Set(v).size===v.length&&v.every(x=>delivery.includes(x));
  default:return false;
 }
}
export function readyToDeliver(data:Record<string,string[]>){
 return runMarketTests(data).every(Boolean)&&validMarketStage('pruebas',data.pruebas??[],data)&&
  validMarketStage('aplicacion',data.aplicacion??[],data)&&validMarketStage('usuario',data.usuario??[],data)&&
  data.usuario.every(x=>x!=='2')&&(!data.entrega||[0,1,2,6].every(i=>data.entrega.includes(delivery[i])));
}
