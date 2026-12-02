export type DigitalData=Record<string,string[]>;
export const original={views:250000,interactions:12500,visits:800,purchases:15,spend:300000,price:8000};
export function digitalMetrics({views,interactions,visits,purchases,spend,price}:typeof original){
 const rate=(n:number,d:number)=>d>0?n/d:null;
 const percent=(n:number,d:number)=>d>0?n*100/d:null;
 const revenue=purchases*price;
 const cpa=rate(spend,purchases);
 return {engagement:percent(interactions,views),visitRate:percent(visits,views),conversion:percent(purchases,visits),cpa:cpa===null?null:Math.round(cpa),revenue,roas:rate(revenue,spend)};
}
export const profiles=[['Andrea','Busca una mochila resistente con espacio para apuntes. Prefiere ver los bolsillos en uso.'],['Diego','Quiere organizar lo que lleva al trabajo. Compara tamaños y precio.'],['Mariana','Busca una mochila para desplazamientos y viajes urbanos. Consulta capacidad y disponibilidad.'],['Gabriel','Compara durabilidad y materiales reutilizables. Prefiere fichas con características comprobables.']];
export const funnel=['Descubrimiento','Interés','Consideración','Visita','Compra','Fidelización'];
export const funnelCounts=[250000,null,null,800,15,null];
export const platforms=['Horizonte Social','ClipNova','Prisma Visual'];
export const formats=['Cuadrada','Vertical','Horizontal'];
export const palette=['#243453','#e8b45e','#63c8bb','#feefcc','#633a70'];
export const assets=['Producto','Titular','Logotipo','Acción','Figura','Foto','Ilustración'];
export const clips=['Producto','En uso','Recorrido urbano','Compartimentos','Identidad','Llamado a la acción','Organización','Colores','Precio y ficha','Entretenimiento'];
export const objectives=['Reconocimiento','Visitas al catálogo','Consultas','Compras ficticias'];
export const placements=['Inicio del catálogo','Ficha del producto','Información comercial','Consulta ficticia'];
export const channels=['Imagen','Video vertical','Carrusel','Historia','Anuncio informativo'];
export const budgetLines=['Producción','Difusión','Audiencia','Pruebas','Página de destino','Comunidad','Medición'];
export const optional=['redes','embudo','foto','calendario','ab','comunidad','pagina','optimizacion','etica'];
export const revisable=['identidad','publicacion','mensaje','video','campana','optimizacion'];
const uint=(v:string,max:number)=>/^\d+$/.test(v)&&Number(v)<=max;
const index=(v:string,n:number)=>uint(v,n-1);
const short=(v:string,max:number)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
export function validBudget(values:string[]){
 return values.length===7&&values.every(v=>uint(v,100))&&values.reduce((n,v)=>n+Number(v),0)===100;
}
export function validDesign(values:string[]){
 if(values.length<3||values.length>13||!index(values[0],3))return false;
 const layers=values.slice(1).map(row=>row.split('|'));
 return layers.every(([kind,x,y,size,angle,color,label,...rest])=>!rest.length&&index(kind,assets.length)&&uint(x,95)&&Number(x)>=5&&uint(y,95)&&Number(y)>=5&&uint(size,36)&&Number(size)>=10&&/^-?\d+$/.test(angle)&&Math.abs(Number(angle))<=180&&index(color,palette.length)&&short(label,42))&&layers.some(row=>row[0]==='0')&&layers.some(row=>row[0]==='1');
}
export function validVideo(values:string[]){
 const units=values.slice(1).map(x=>{const [core,...extras]=x.split('|');return {core:core.split(':'),extras};});
 return values.length>=4&&values.length<=7&&index(values[0],3)&&units.every(({core:[clip,time,...extra],extras})=>!extra.length&&index(clip,clips.length)&&uint(time,8)&&Number(time)>0&&(extras.length===0||extras.length===3&&extras[0].length<=36&&index(extras[1],3)&&index(extras[2],2)))&&units.reduce((sum,{core:[,time]})=>sum+Number(time),0)===15;
}
export function validCalendar(values:string[]){
 return values.length===7&&values.some(Boolean)&&values.every(day=>{
  if(!day)return true;
  const [content,platform,format,objective,...rest]=day.split(':');
  return !rest.length&&index(content,10)&&index(platform,3)&&index(format,3)&&index(objective,4);
 });
}
export const abReference=[{views:5000,visits:100,purchases:5},{views:5000,visits:150,purchases:9}];
export const abRates=()=>abReference.map(x=>[x.visits*100/x.views,x.purchases*100/x.visits]);
export function campaignRun(data:DigitalData){
 const [goal,channel,page,duration,...costs]=data.campana??[];
 if(!validBudget(costs)||!['3','7','14'].includes(duration))return {...original,views:0,interactions:0,visits:0,purchases:0,reach:0,queries:0,spend:0,days:[] as number[]};
 const amounts=costs.map(Number);
 const improved=data.optimizacion??[];
 const target=Number(data.audiencia?.[0]??0);
 const message=data.mensaje?.[1]??'';
 const profileFit=['bolsill','trabaj','viaj','material'][target];
 const fit=profileFit&&message.toLowerCase().includes(profileFit)?2:0;
 const productPage=page==='1'||data.pagina?.[0]==='1'||improved.includes('pagina');
 const hasVideo=channel==='1'&&validVideo(data.video??[]);
 const views=amounts[1]*330+amounts[0]*35+(goal==='0'?1800:0);
 const interactions=Math.floor(views*(45+Number(hasVideo)*12+amounts[5]+Number(improved.includes('creatividad'))*5)/1000);
 const visits=Math.floor(views*(5+fit+Number(improved.includes('audiencia'))*2+Number(productPage)*4+Number(goal==='1')*4+Math.floor(amounts[2]/5))/1000);
 const responsiblePurchases=Math.floor(visits*(21+Number(productPage)*20+Number(goal==='3')*5+Math.floor(amounts[4]/3))/1000);
 const verified=!(data.etica??[]).includes('2');
 const community=(data.comunidad??[]).filter(value=>value!=='2').length;
 const reach=Math.floor(views*.78);
 const queries=Math.floor(visits*(30+community*4+Number(goal==='2')*15)/1000);
 const spend=amounts[1]*1000;
 const purchases=verified?responsiblePurchases:Math.floor(responsiblePurchases*.8);
 const days=Array.from({length:Number(duration)},(_,i)=>Math.floor(purchases*(i+1)/Number(duration))-Math.floor(purchases*i/Number(duration)));
 return {views,interactions,visits,purchases,reach,queries,spend,price:original.price,days};
}
export function validDigital(stage:string,v:string[],data:DigitalData):boolean{
 switch(stage){
 case 'redes':return v.length===3&&new Set(v).size===3&&v.every(x=>index(x,3));
 case 'metricas':return v.length===6&&v.every((x,i)=>x.trim()!==''&&Number(x.replace(',','.'))===[5,.32,1.875,200,1200,.4][i]);
 case 'embudo':return v.length>=1&&new Set(v).size===v.length&&v.every(x=>index(x,7));
 case 'audiencia':return v.length===3&&index(v[0],4)&&index(v[1],4)&&v[0]!==v[1]&&index(v[2],6);
 case 'archivo':return v.length===4&&v.join(':')==='24:15:10:contrastar';
 case 'identidad':return v.length===7&&v.slice(0,3).every(x=>short(x,40))&&index(v[3],5)&&index(v[4],5)&&v[3]!==v[4]&&index(v[5],3)&&index(v[6],3);
 case 'publicacion':return validDesign(v);
 case 'mensaje':return v.length===4&&v.every((x,i)=>short(x,i===1?135:60));
 case 'video':return validVideo(v);
 case 'foto':return v.length===6&&index(v[0],5)&&v.slice(1).every(x=>index(x,3));
 case 'calendario':return validCalendar(v);
 case 'campana':return v.length===11&&index(v[0],4)&&index(v[1],5)&&index(v[2],4)&&['3','7','14'].includes(v[3])&&validBudget(v.slice(4))&&!!data.audiencia;
 case 'ab':return v.length===2&&index(v[0],4)&&v[1]==='1';
 case 'comunidad':case 'etica':return v.length===(stage==='etica'?3:4)&&v.every(x=>index(x,3));
 case 'pagina':return v.length===4&&v.every(x=>index(x,2));
 case 'lanzamiento':return v.length===1&&v[0]==='confirmar'&&validDigital('campana',data.campana??[],data)&&!!data.publicacion&&!!data.video&&!!data.mensaje;
 case 'optimizacion':return !!data.lanzamiento&&v.length>0&&v.length<=3&&new Set(v).size===v.length&&v.every(x=>['pagina','audiencia','creatividad','medicion'].includes(x));
 default:return false;
 }
}
export const digitalReady=(data:DigitalData)=>!!data.lanzamiento&&campaignRun(data).purchases>original.purchases&&!(data.etica??[]).includes('2');

