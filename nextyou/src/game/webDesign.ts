import {contrast} from './graphic.ts';
export const pages=['Inicio','Catálogo','Detalle','Contacto'];
export type CatalogProduct=[name:string,category:string,price:number,description:string,icon:string];
export const catalog:CatalogProduct[]=[
 ['Canasta local','Canastas',18,'Fibras tejidas y asa corta','▧'],['Canasta de feria','Canastas',26,'Base amplia para la feria','▤'],
 ['Mermelada de fresa','Despensa',12,'Frasco de la cooperativa','▥'],['Pan artesanal','Despensa',8,'Producto del mercado local','▰'],
 ['Cuaderno de campo','Papelería',15,'Cubierta de papel reciclado','▣'],['Tarjetas del barrio','Papelería',10,'Ilustraciones de Ciudad Horizonte','✦']
];
export const issues=['Menú móvil oculto','Botón ambiguo','Imagen desbordada','Contraste bajo','Formulario excesivo','Enlace roto','Imagen sin descripción','Control fuera del teclado'];
export const issueNotes=['El menú debe seguir disponible en pantallas pequeñas.','«Ir» no anticipa qué ocurrirá.','La imagen debe respetar el ancho del contenedor.','El texto pierde legibilidad con colores demasiado parecidos.','Para una solicitud ficticia bastan el tipo y la cantidad.','El destino anterior ya no está disponible.','Una imagen informativa necesita una descripción útil.','Un botón nativo permite activación por teclado.'];
export const components=['Encabezado','Logotipo','Menú','Imagen principal','Título','Descripción','Acción','Catálogo','Tarjetas','Buscador','Formulario','Contacto','Pie','Galería'];
export const defaultLayout=[['Encabezado','Menú','Título','Acción'],['Encabezado','Menú','Catálogo','Buscador'],['Encabezado','Menú','Tarjetas'],['Encabezado','Menú','Formulario','Contacto']];
export const blocks=['header','nav','main','section','article','h1','h2','p','img','a','button','form','label','input','footer'];
export const htmlTasks=[['Encabezado','header, h1 y nav',['header','h1','nav']],['Producto','article, img, h2, p y button',['article','img','h2','p','button']],['Formulario','form, label, input y button',['form','label','input','button']]] as const;
export const palettes=[['Ciruela','#302344','#fff3e7'],['Turquesa','#134849','#edfff5'],['Naranja','#4b2721','#fff2d8'],['Suave','#a886b2','#ddc7e2']];
export const fonts=['Sans','Serif','Mono'];
export const jsTasks=[
 ['Menú móvil','Alternar el menú con un botón','Dejar el menú oculto'],
 ['Búsqueda','Filtrar por texto','Mostrar todos los productos'],
 ['Categorías','Filtrar por categoría','Ignorar la categoría'],
 ['Formulario','Validar tipo y cantidad','Aceptar sin comprobar'],
 ['Confirmación','Mostrar confirmación tras guardar','Omitir el mensaje']
];
export const docs=[
 ['Diseño original','La página se diseñó en un monitor grande.'],['Visitas','7 500 de 10 000 visitas llegaron desde un celular.'],
 ['Registro de pruebas','La mayoría de las comprobaciones se hizo en computadora.'],['Opiniones','No encuentro el catálogo. La imagen tarda. El botón no responde.'],
 ['Campañas','La campaña atrajo visitas. El recorrido posterior seguía sin verificarse.']
];
export const journeys=[['Inicio','Catálogo','Producto'],['Catálogo','Producto','Características'],['Producto','Contacto','Confirmación']];
export const a11y=[
 ['Imagen informativa','Canasta tejida con asa corta','Imagen bonita'],['Etiqueta','Cantidad solicitada','Texto aquí'],
 ['Teclado','Orden del contenido','Saltar controles'],['Jerarquía','Un título principal y subtítulos','Todos los títulos al mismo nivel'],['Foco','Contorno visible','Ocultar el contorno']
];
export const optimizations=['Optimizar imágenes','Dimensiones apropiadas','Carga diferida','Quitar duplicados','Reducir dependencias','Gráficos ligeros'];
export const pageWeight=(v:string[])=>((v.includes(optimizations[0])?200:v.includes(optimizations[1])?600:1000)+(v.includes(optimizations[5])?40:80)+(v.includes(optimizations[4])?25:60)+(v.includes(optimizations[3])?10:20))/100;
export const seo=[
 ['Catálogo','Catálogo de Mercado Digital','Los mejores productos del mundo'],
 ['Contacto','Solicitudes de productos de Mercado Digital','Mercado mercado mercado'],
 ['Detalle','Canasta local · Fibras y precio ficticio','Compra garantizada y entrega inmediata']
];
export const release=['Navegación','Diseño responsive','Formularios','Recursos','Accesibilidad','Contenido','Contacto','Protección de información','Documentación','Mantenimiento'];
export const extras=['rendimiento','seo','publicacion'];
export const revisions=['wireframe','html','css','responsive','javascript','accesibilidad','sitio','pruebas',...extras];
export const testLabels=['Encontrar catálogo','Buscar producto','Filtrar categoría','Consultar detalle','Navegar desde móvil','Enviar ejemplo válido','Detectar datos incompletos','Navegar por teclado'];
export function products(query:string,category:string){
 const normalized=query.trim().toLocaleLowerCase('es');
 return catalog.filter(([name,group])=>(category==='Todas'||category===group)&&String(name).toLocaleLowerCase('es').includes(normalized));
}
export const validateForm=(kind:string,count:number)=>['Consultar disponibilidad','Pedir información'].includes(kind)&&Number.isSafeInteger(count)&&count>=1&&count<=20;
export const columns=(width:number,adaptive:boolean,count:number)=>adaptive?Math.min(count,width<540?1:width<950?2:count):count;
export function layoutValid(v:string[]){
 return v.length===4&&v.every((row,i)=>{
  const items=row.split(',').map(x=>x.split(':'));
  return items.length<=14&&items.every(([name,size])=>components.includes(name)&&['1','2'].includes(size))&&defaultLayout[i].every(name=>items.some(item=>item[0]===name));
 });
}
export const responsiveOk=(v:string[])=>v[0]==='Adaptar'&&v[1]==='Proporcional'&&v[2]==='Menú accesible'&&v[3]==='Controles amplios';
export function webTests(data:Record<string,string[]>){
 const j=data.javascript??[],responsive=data.responsive??[],access=data.accesibilidad??[],layout=data.wireframe??[];
 return [layout[0]?.includes('Acción')??false,j[0]==='0'&&products('pan','Todas').length===1,
  j[1]==='0'&&products('','Canastas').length===2,layout[2]?.includes('Tarjetas')??false,
  j[2]==='0'&&responsiveOk(responsive)&&columns(390,true,3)===1,j[3]==='0'&&j[4]==='0'&&validateForm('Pedir información',2),
  j[3]==='0'&&!validateForm('',0),access[4]===a11y[2][1]&&access[6]===a11y[4][1]];
}
export function validWeb(stage:string,v:string[],data:Record<string,string[]>){
 const exact=(a:readonly string[])=>v.length===a.length&&v.every((x,i)=>x===a[i]);
 switch(stage){
 case 'auditoria':return exact(issues);
 case 'ux':return exact(journeys.map(x=>x.join(' → ')));
 case 'wireframe':return layoutValid(v);
 case 'html':return exact(htmlTasks.map(row=>row[2].join(',')));
 case 'css':return v.length===7&&palettes.some(p=>p[0]===v[0])&&fonts.includes(v[1])&&['14','16','18'].includes(v[2])&&['6','12','18'].includes(v[3])&&['2','8','14'].includes(v[4])&&['2','3','4'].includes(v[5])&&['Flex','Centrado'].includes(v[6]);
 case 'archivo':return exact(docs.map(x=>x[0]));
 case 'responsive':return v.length===4&&v.every((x,i)=>[['Adaptar','Fijo'],['Proporcional','Ancho fijo'],['Menú accesible','Menú oculto'],['Controles amplios','Controles pequeños']][i].includes(x));
 case 'javascript':return v.length===5&&v.every(x=>['0','1'].includes(x));
 case 'accesibilidad':return v.length===7&&palettes.some(([name,text,bg])=>name===v[0]&&contrast(text,bg)>=4.5)&&v[1]==='Decorativa: alternativa vacía'&&v.slice(2).every((x,i)=>x===a11y[i][1]);
 case 'sitio':return v.length===4&&!!v[0]?.trim()&&v[0].length<=32&&['◆','✦','▣'].includes(v[1])&&['Sólido','Contorno'].includes(v[2])&&['Con galería','Sin galería'].includes(v[3]);
 case 'rendimiento':return v.length>0&&new Set(v).size===v.length&&v.every(x=>optimizations.includes(x));
 case 'seo':return exact(seo.map(x=>x[1]));
 case 'pruebas':return exact(webTests(data).map(String));
 case 'publicacion':return new Set(v).size===v.length&&v.every(x=>release.includes(x));
 default:return false;
 }
}
export function webReady(data:Record<string,string[]>){
 const palette=palettes.find(p=>p[0]===data.css?.[0]);
 return !!palette&&contrast(palette[1],palette[2])>=4.5&&webTests(data).every(Boolean)&&validWeb('pruebas',data.pruebas??[],data)&&
  (!data.publicacion||['Navegación','Formularios','Accesibilidad','Protección de información','Mantenimiento'].every(x=>data.publicacion.includes(x)));
}
