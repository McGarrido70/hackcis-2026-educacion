export const profiles=[
 {name:'Andrea',role:'Estudiante',answers:['Comodidad y espacio para materiales.','Mi presupuesto es ajustado.','Quiero ver el interior y el precio total.'],features:['Comodidad','Organización'],price:'Accesible'},
 {name:'Diego',role:'Profesional joven',answers:['Compartimentos para dispositivos.','Es difícil comparar la durabilidad.','Quiero medidas y ver los compartimentos.'],features:['Organización','Durabilidad'],price:'Intermedio'},
 {name:'Mariana',role:'Viajera',answers:['Capacidad, resistencia y comodidad.','Las fotos suelen ocultar cuánto cabe.','Necesito una demostración con objetos reales.'],features:['Comodidad','Durabilidad'],price:'Intermedio'},
 {name:'Gabriel',role:'Busca productos sostenibles',answers:['Durabilidad y materiales con respaldo.','Hay afirmaciones ambientales difíciles de verificar.','Quiero documentación sobre fabricación y materiales.'],features:['Durabilidad'],price:'Intermedio'}
];
export const options={
 feature:['Comodidad','Durabilidad','Organización','Diseño'],
 price:['Accesible','Intermedio','Superior con diferenciación demostrable'],
 channel:['Tienda digital','Establecimientos físicos','Distribuidores','Combinada'],
 promotion:['Contenido informativo','Demostración','Publicidad digital','Reconocimiento','Colaboración transparente'],
 image:['Uso cotidiano','Compartimentos','En viaje','Composición gráfica'],
 message:['Comodidad','Organización','Durabilidad','Versatilidad','Diseño'],
 action:['Conoce el producto','Descubre sus características','Compara los modelos','Visita nuestra tienda'],
 format:['Cuadrada','Historia vertical','Cartel','Tienda digital'],
 logo:['▲','◆','➜','●','★','■','✦'],
 color:['#bd428c','#ffcb68','#7556b8','#3668bf','#dc794a','#fff0cf'],
 font:['Moderna','Minimalista','Geométrica','Juvenil','Elegante']
};
export const programs=[
 ['investigacion','Investigación adicional',20],['video','Producción audiovisual',25],['publicidad','Publicidad digital',30],
 ['tienda','Mejora de tienda digital',25],['fisicos','Campaña en establecimientos',20],['medicion','Evaluación y seguimiento',15],['creadores','Colaboraciones transparentes',20]
] as const;
export const original={views:1000000,interactions:40000,visits:10000,purchases:120};
export function campaignResults(s:{mix?:string[];brand?:string[];ad?:string[];marketingBudget?:string[]}){
 const [audience,feature,price,channel,promotion]=s.mix??[];
 const [image,message,action,format]=s.ad??[];
 const p=profiles.find(item=>item.name===audience), budget=new Set(s.marketingBudget);
 const relevant=!!p?.features.includes(feature);
 const clear=message===feature&&!!s.brand?.[0]?.trim()&&!!s.brand?.[5]?.trim()&&s.brand[2]!==s.brand[3]&&
   (image==='Uso cotidiano'||(message==='Organización'&&image==='Compartimentos')||(message==='Durabilidad'&&image==='En viaje')||(message==='Diseño'&&image==='Composición gráfica'));
 const market=price===p?.price;
 const digital=channel==='Tienda digital'||channel==='Combinada';
 const shop=digital?budget.has('tienda'):budget.has('fisicos');
 const placement=digital?format!=='Cartel':format!=='Tienda digital';
 const messageSupport=(promotion==='Demostración'&&budget.has('video'))||(promotion==='Contenido informativo'&&budget.has('investigacion'))||
   (promotion==='Publicidad digital'&&budget.has('publicidad'))||(promotion==='Colaboración transparente'&&budget.has('creadores'));
 const views=180000+(budget.has('publicidad')?420000:0)+(budget.has('creadores')?150000:0)+(budget.has('fisicos')?90000:0);
 const interactions=Math.round(views*(relevant?.05:.03));
 const visits=Math.round(interactions*(placement&&action?.trim()? .30:.20));
 const purchases=Math.round(visits*(.009+(relevant?.012:0)+(clear?.010:0)+(shop?.014:0)+(market?.005:0)));
 return {views,interactions,visits,purchases,recognition:clear?'Clara en el modelo':'Por reforzar',satisfaction:relevant&&shop&&market?'Favorable en el modelo':'Por comprobar',
  coherent:relevant&&clear&&market&&placement&&shop&&(messageSupport||budget.has('medicion'))};
}
