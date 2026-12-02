export const stalls=[
 ['Tubérculos y cereales',['Papa amarilla','Papa blanca','Camote','Yuca','Maíz','Quinua','Arroz'],'Suave','Guarniciones y preparaciones tradicionales'],
 ['Verduras',['Cebolla','Tomate','Zanahoria','Lechuga','Ají amarillo','Rocoto'],'Vegetal','Acompañamientos y color'],
 ['Frutas',['Lúcuma','Maracuyá','Mango','Piña','Limón','Chirimoya'],'Dulce o ácido','Postres y bebidas sin alcohol'],
 ['Proteínas',['Pollo','Pescado','Huevos','Frejoles','Lentejas'],'Suave o umami','Platos principales y acompañamientos'],
 ['Hierbas y condimentos',['Culantro','Huacatay','Hierbabuena','Orégano','Comino','Ajo'],'Aromático','Acentos de aroma y sabor']
] as const;
export const ingredients=stalls.flatMap(row=>Array.from(row[1]) as string[]);
export const flavors=['Dulce','Salado','Ácido','Amargo','Umami'];
export const pairs=[['Mango','Limón','Dulce y ácido'],['Tomate','Orégano','Umami y aroma'],['Quinua','Huacatay','Textura y aroma']];
export const traditions=[
 ['Ceviche','Costa','Pescado y limón','Distintas tradiciones costeras'],['Lomo saltado','Cocina peruano-china','Carne, cebolla y tomate','Versiones con otros ingredientes principales'],
 ['Ají de gallina','Cocina criolla','Ají amarillo y pollo','Variaciones familiares'],['Causa limeña','Lima','Papa amarilla y ají','Rellenos variados'],
 ['Arroz con pollo','Cocina familiar','Arroz, pollo y culantro','Acompañamientos diversos'],['Papa a la huancaína','Tradiciones andinas y criollas','Papa y ají amarillo','Variaciones de salsa'],
 ['Pachamanca','Andes','Tubérculos y hierbas','Composiciones regionales'],['Juane','Amazonía','Arroz, hierbas y hojas','Variedades regionales'],
 ['Tacacho con cecina','Amazonía','Plátano y cecina','Acompañamientos de la zona'],['Rocoto relleno','Arequipa','Rocoto y relleno','Rellenos familiares'],
 ['Anticuchos','Tradición urbana','Brochetas y condimentos','Distintas carnes y versiones vegetales'],['Suspiro a la limeña','Lima','Base láctea y merengue','Versiones de pastelería'],
 ['Mazamorra morada','Cocina criolla','Maíz morado y frutas','Frutas según temporada'],['Picarones','Tradición popular','Zapallo y camote','Variaciones de presentación']
];
export const docs=[
 ['Menú de 1976','La especialidad cambiaba con la cosecha.'],['Fotografías de productores','Distintas familias llevaban ingredientes al comedor.'],
 ['Carta de un cliente','Recordaba una celebración y la mesa compartida.'],['Recetas de temporada','Los ingredientes variaban según la disponibilidad.'],
 ['Carta de Amelia','Una receta se construye con quienes cultivan, cocinan y comparten la mesa.']
];
export const actions=['Mezclar','Triturar','Marinar','Hornear','Hervir','Saltear','Emplatar'];
export const concepts=['Tradición peruana','Inspiración regional','Cocina contemporánea','Fusión cultural','Propuesta familiar','Creación libre'];
export const plates=['Circular blanco','Rectangular','Oscuro','Artesanal','Tradicional','Tabla decorativa'];
export const menuSections=['Entrada','Plato principal','Postre','Bebida sin alcohol','Especialidad'];
export const menuItems=['Causa de temporada','Arroz de la casa','Mazamorra de frutas','Refresco de maracuyá','Creación del jugador'];
export const allergenNotes=['Verificación pendiente','Consultar ficha con el responsable'];
export const offerings=[
 ['Causa de temporada','Papa amarilla y verduras',9],['Arroz de la casa','Arroz, pollo y culantro',15],['Mazamorra de frutas','Maíz morado y frutas',7],
 ['Refresco de maracuyá','Maracuyá y agua',5]
];
export const stock=['Papa','Arroz','Quinua','Pollo','Pescado','Verduras','Frutas','Condimentos'];
export const initial=[20,25,15,12,10,30,20,40];
export const orders=[
 ['Entrada + principal',[1,1,0,1,0,2,0,1]],['Dos principales',[0,2,0,2,0,2,0,2]],['Postre + bebida sin alcohol',[0,0,0,0,0,0,2,0]],
 ['Especialidad',[1,0,1,0,1,1,0,1]],['Plato personalizado',[1,0,1,0,0,1,0,1]],['Información de ingredientes',[0,0,0,0,0,0,0,0]]
] as const;
export function dishStock(dish:string[]){
 return [dish[2],dish[3],dish[4]].filter(Boolean).reduce((v,name)=>{
  const group=stalls.findIndex(row=>row[1].some(item=>item===name));
  const index=name==='Quinua'?2:name==='Arroz'||name==='Maíz'?1:name==='Pollo'?3:name==='Pescado'?4:group===0?0:group===2?6:group===4?7:5;
  v[index]++;return v;
 },Array(8).fill(0) as number[]);
}
export function orderStock(index:number,dish:string[]){
 return (index===3||index===4)&&dish.length?dishStock(dish):orders[index][1];
}
export function inventory(served:string[],purchases:string[]=[],dish:string[]=[],history:Record<string,string[]>={}){
 return initial.map((quantity,i)=>quantity+purchases.filter(value=>value===String(i)).length*5-
  orders.reduce((used,_,n)=>used+(served.includes(String(n))?orderStock(n,history['pedido-'+n]??dish)[i]:0),0));
}
export function serve(served:string[],id:string,purchases:string[]=[],dish:string[]=[],history:Record<string,string[]>={}){
 if(!/^[0-5]$/.test(id)||served.includes(id))return served;
 const remaining=inventory(served,purchases,dish,history);
 return orderStock(Number(id),dish).every((quantity,i)=>quantity<=remaining[i])?[...served,id]:served;
}
export const upgrades=[['Decoración tradicional',20],['Accesibilidad',25],['Presentación',15],['Información',10],['Identidad visual',15],['Productores locales',25],['Capacitación',20],['Organización del servicio',20]] as const;
export const decor=['Mesas','Sillas','Recepción','Mostrador','Cocina','Exhibición','Estanterías','Plantas','Cuadros','Fotografías','Letreros','Elementos culturales'];
export const palettes=['Canela','Maíz','Oliva'];
export const spending=(v:string[])=>upgrades.reduce((s,[name,price])=>s+(v.includes(name)?price:0),0);
export function plateCost(priceCents:number){
 const ingredients=500+200+150+50+100,other=300+200+100,total=ingredients+other;
 return {ingredients,other,total,margin:priceCents>0?(priceCents-total)/priceCents*100:null};
}
export const safety=[
 ['Preguntan por un posible alérgeno.','Consultar la ficha y avisar al responsable','Explicar qué falta verificar','Asegurar que es adecuado'],
 ['Un ingrediente no está identificado.','Separarlo para revisión','Avisar al almacén','Utilizarlo sin comprobar'],
 ['El servicio se retrasa.','Mantener las comprobaciones','Coordinar tareas con el equipo','Omitir comprobaciones']
];
export const feedback=[
 ['Ernesto pregunta por la historia del plato.','Contar de dónde vienen los ingredientes','Invitar a los productores a explicarlo','Inventar una historia'],
 ['Valeria consulta alérgenos.','Revisar la ficha con el equipo','Aclarar qué información falta','Garantizar que puede consumirlo'],
 ['Sofía propone cambiar todo por una tendencia.','Probar un cambio conservando la identidad','Escuchar a los clientes primero','Cambiar todo sin consultar']
];
export const extras=['sabores','tradiciones','pedidos','despensa','restaurante','clientes'];
export const revisions=['creacion','emplatado','costos','menu','higiene','festival',...extras];
export function validGastro(stage:string,v:string[],data:Record<string,string[]>={}):boolean{
 const exact=(r:readonly string[])=>v.length===r.length&&v.every((x,i)=>x===r[i]);
 const unique=new Set(v).size===v.length;
 switch(stage){
 case 'mercado':return exact(stalls.map(row=>row[0]));
 case 'sabores':return exact(pairs.map(row=>row[2]));
 case 'tradiciones':return v.length>=3&&unique&&v.every(name=>traditions.some(row=>row[0]===name));
 case 'cocina':return v.length===4&&ingredients.includes(v[0])&&ingredients.includes(v[1])&&v[0]!==v[1]&&actions.slice(0,-1).includes(v[2])&&v[3]==='Emplatar';
 case 'archivo':return exact(docs.map(row=>row[0]));
 case 'creacion':return v.length===8&&!!v[0]?.trim()&&v[0].length<=32&&concepts.includes(v[1])&&v.slice(2,5).every(x=>ingredients.includes(x))&&new Set(v.slice(2,5)).size===3&&flavors.includes(v[5])&&!!v[6]?.trim()&&v[6].length<=160&&palettes.includes(v[7]);
 case 'emplatado':return v.length===7&&plates.includes(v[0])&&/^[0-8]$/.test(v[1])&&/^[0-8]$/.test(v[2])&&v[1]!==v[2]&&['0','90','180','270'].includes(v[3])&&['Pequeño','Grande'].includes(v[4])&&/^[0-8]$/.test(v[5])&&![v[1],v[2]].includes(v[5])&&['Hierba','Salsa','Color'].includes(v[6]);
 case 'costos':{
  const result=plateCost(Number(v[2]));
  return v.length===3&&Number(v[0])===result.ingredients&&Number(v[1])===result.total&&/^\d{1,5}$/.test(v[2])&&Number(v[2])>0;
 }
 case 'menu':return v.length===6&&!!v[0]?.trim()&&v[0].length<=32&&palettes.includes(v[1])&&['◆','✦','▣'].includes(v[2])&&['Clásica','Moderna'].includes(v[3])&&allergenNotes.includes(v[4])&&['Vertical','Tarjetas'].includes(v[5]);
 case 'higiene':case 'clientes':return v.length===3&&v.every(x=>/^[0-2]$/.test(x));
 case 'despensa':return v.length<=16&&v.every(x=>/^[0-7]$/.test(x));
 case 'pedidos':return v.length>=3&&unique&&v.every(x=>/^[0-5]$/.test(x))&&(data.pedidos??[]).every(id=>v.includes(id))&&inventory(v,data.despensa??[],data.creacion??[],data).every(x=>x>=0);
 case 'restaurante':return !!v[0]?.trim()&&v[0].length<=32&&palettes.includes(v[1])&&['◆','✦','▣'].includes(v[2])&&new Set(v.slice(3)).size===v.length-3&&v.filter(x=>decor.includes(x)).length>=3&&spending(v.slice(3))<=100&&v.slice(3).every(x=>decor.includes(x)||upgrades.some(row=>row[0]===x));
 case 'festival':return validGastro('menu',data.menu??[])&&v.length===1&&['Tradición familiar','Productores locales','Creatividad y diversidad'].includes(v[0]);
 default:return false;
 }
}
export const gastroReady=(data:Record<string,string[]>)=>['creacion','emplatado','costos','menu','higiene','festival'].every(stage=>validGastro(stage,data[stage]??[],data))&&
 data.higiene.every(x=>x!=='2')&&!data.clientes?.includes('2')&&plateCost(Number(data.costos[2])).margin!>=0;
