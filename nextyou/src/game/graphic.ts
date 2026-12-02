export type Layer={shape:string;color:string;x:number;y:number;size:number;angle:number};
export type Design={palette?:string[];type?:string[];logo?:Layer[];poster?:Layer[];formats?:Record<string,Layer[]>};
export const colors=['#342657','#fff1ce','#eb806e','#ffd16d','#69ccb8','#4d7be1','#a886db'];
export const formats=['Cartel vertical','Publicación cuadrada','Historia vertical','Portada editorial'];
export const families:Record<string,string>={Serif:'Georgia',Sans:'Arial',Geométrica:'var(--font-ui)',Manuscrita:'cursive',Display:'var(--font-title)',Mono:'var(--font-story)'};
export const archive=['Caja de fotografías','Carpeta de ilustraciones','Colección de revistas','Álbum de exposiciones','Archivador de carteles antiguos'];
export const symbols=['●','▲','■','◠','━','★','◆','♪','▤','✿'];
export const textParts=['Institución','Título','Subtítulo','Fecha','Lugar'];
export function contrast(a:string,b:string){
 const luminance=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
 const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export function observations(d:Design){
 const issues:string[]=[];
 if(contrast(d.palette?.[0]??colors[0],d.palette?.[1]??colors[1])<4.5)issues.push('Prueba un texto más claro sobre fondo oscuro o invierte la combinación.');
 if(Number(d.type?.[2])<=Number(d.type?.[3])+3)issues.push('Haz que el encabezado se distinga del texto secundario.');
 const poster=d.poster??[];
 if(['Logotipo',...textParts].some(key=>!poster.some(layer=>layer.shape===key)))issues.push('Incluye logotipo, institución, título, subtítulo, fecha y lugar.');
 const text=poster.filter(layer=>textParts.includes(layer.shape));
 const paper=d.palette?.[1]??colors[1];
 if(text.some(layer=>contrast(layer.color,paper)<4.5))issues.push('Mejora el contraste del texto del cartel con el fondo.');
 if(text.some((a,i)=>text.slice(i+1).some(b=>Math.abs(a.y-b.y)<(a.size+b.size)/5&&Math.abs(a.x-b.x)<32)))issues.push('Separa las líneas que compiten por el mismo espacio.');
 if(Object.keys(d.formats??{}).length<2)issues.push('Revisa al menos dos aplicaciones.');
 return issues;
}
