export const times=[20,25,25,30,30,30,35,40,45,50];
export const passengers=[100,150,200,250,300,350];
export const journey=[22,27,30,36,39,45];
export const roads=[
 [100,20,0],[150,22,0],[200,24,0],[250,26,0],[200,36,1],[250,38,1],[300,40,1],[350,42,1]
];
export const sectors=['Norte','Centro','Sur','Este','Oeste','Parque','Mercado','Estación'];
export const rows=[
 ['A01','Norte','08:00','100','5','20','Abierta'],['A01','Norte','08:00','100','5','20','Abierta'],
 ['A02','Centro','09:00','150','6','','Abierta'],['A03','Sur','2:15 p. m.','200','7','36','Cierre parcial'],
 ['A04','Este','08:00','-5','4','24','Abierta'],['A05','Oeste','14:00','250','8','78','Cierre parcial']
];
export const cleanActions=['Eliminar copia exacta','Marcar faltante y solicitar revisión','Convertir a 14:15','Marcar pasajeros inválidos','Conservar con nota: desvío confirmado'];
export const chartTypes=['Barras','Líneas','Histograma','Dispersión','Caja'];
export const chartQuestions=['Comparar medias por sector','Seguir los cambios por día','Contar tiempos por intervalos','Explorar la relación entre pasajeros y tiempo','Comparar medianas, cuartiles y extremos'];
export const models=['Promedio histórico','Regresión simple','Regresión múltiple'];
export const features=['Pasajeros','Vehículos','Estado de la vía','Horario'];
export const dashboardMetrics=['Media','Mediana','Registros válidos','Sector con mayor media observada','Estado de las vías','Error del modelo'];
export const dashboardPanels=['Gráfico','Mapa','Tabla'];
export const optional=['estadistica','regresion','normal','sobreajuste'];
export const revisions=['estadistica','graficos','modelo','tablero','etica'];
export const ethics=[
 ['Una institución quiere añadir nombres y domicilios.','Usar agregados cuando sean suficientes','Consultar la finalidad y limitar los datos','Guardar todos los datos disponibles','Los agregados responden a la pregunta con menos datos.','Se documenta qué información hace falta.','La propuesta incorpora información innecesaria.'],
 ['El entrenamiento cubre principalmente dos sectores.','Investigar si la muestra representa a la ciudad','Recoger más datos y declarar los límites','Generalizar a toda la ciudad','Se delimita la población para la que hay evidencia.','Se planifica ampliar la cobertura.','La conclusión excede la cobertura de los datos.'],
 ['Piden ajustar el gráfico para que el resultado parezca mejor.','Mantener una representación fiel','Aclarar el gráfico conservando los resultados','Ocultar datos que contradicen lo esperado','Se conserva la evidencia completa.','Mejora la lectura sin cambiar el resultado.','La presentación oculta evidencia relevante.']
];
export const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length;
export function descriptive(values:number[]){
 const sorted=[...values].sort((a,b)=>a-b),average=mean(values),i=Math.floor(values.length/2);
 const frequencies=new Map<number,number>();
 for(const value of sorted)frequencies.set(value,(frequencies.get(value)??0)+1);
 const maxCount=Math.max(...frequencies.values());
 const variance=mean(values.map(v=>(v-average)**2));
 return {average,median:values.length%2?sorted[i]:(sorted[i-1]+sorted[i])/2,
  mode:[...frequencies].filter(([,n])=>n===maxCount&&n>1).map(([v])=>v),min:sorted[0],max:sorted.at(-1)!,
  range:sorted.at(-1)!-sorted[0],variance,deviation:Math.sqrt(variance)};
}
export function linear(xs:number[],ys:number[]){
 const x=mean(xs),y=mean(ys),dx=xs.map(v=>v-x),dy=ys.map(v=>v-y);
 const xx=dx.reduce((s,v)=>s+v*v,0),yy=dy.reduce((s,v)=>s+v*v,0);
 const xy=dx.reduce((s,v,i)=>s+v*dy[i],0),slope=xx?xy/xx:0;
 return {slope,intercept:y-slope*x,correlation:xx&&yy?xy/Math.sqrt(xx*yy):null};
}
export function normalCdf(z:number){
 const x=Math.abs(z),t=1/(1+0.2316419*x);
 const upper=Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
 return z>=0?1-upper:upper;
}
export const samples=Array.from({length:60},(_,id)=>{
 const x=[80+(id*37)%280,4+(id*11)%15,Math.floor(id/3)%2,7+(id*7)%13];
 return {id,x,y:10+.052*x[0]+.34*x[1]+9*x[2]+.22*x[3]+((id*13)%9-4)*.63,
  sector:sectors[(id*3+Math.floor(id/8))%8],day:1+Math.floor(id/10)};
});
export const splits={
 train:samples.filter(({id})=>id%20<14),
 validation:samples.filter(({id})=>id%20>=14&&id%20<17),
 test:samples.filter(({id})=>id%20>=17)
};
type Row={x:number[];y:number};
export function fit(rows:Row[],selected:number[]){
 const centers=selected.map(k=>mean(rows.map(r=>r.x[k]))),average=mean(rows.map(r=>r.y));
 const centered=rows.map(r=>selected.map((k,i)=>r.x[k]-centers[i]));
 const width=selected.length;
 const matrix=selected.map((_,i)=>[
  ...selected.map((_,j)=>centered.reduce((sum,r)=>sum+r[i]*r[j],0)),
  centered.reduce((sum,r,n)=>sum+r[i]*(rows[n].y-average),0)
 ]);
 for(let i=0;i<width;i++){
  let pivot=i;
  for(let j=i+1;j<width;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i]))pivot=j;
  if(Math.abs(matrix[pivot][i])<1e-9)throw Error('Variables redundantes en el conjunto de entrenamiento');
  [matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]];
  const scale=matrix[i][i];matrix[i]=matrix[i].map(v=>v/scale);
  for(let j=0;j<width;j++)if(j!==i){const factor=matrix[j][i];matrix[j]=matrix[j].map((v,k)=>v-factor*matrix[i][k]);}
 }
 const weights=matrix.map(row=>row[width]);
 return (x:number[])=>average+selected.reduce((sum,k,i)=>sum+weights[i]*(x[k]-centers[i]),0);
}
export const mae=(rows:Row[],predict:(x:number[])=>number)=>mean(rows.map(r=>Math.abs(r.y-predict(r.x))));
export const selectedFeatures=(model:string,selection:number[])=>model===models[0]?[]:model===models[1]?[0]:selection;
export const fits=(model:string,selection:number[])=>fit(splits.train,selectedFeatures(model,selection));
export function validData(stage:string,v:string[]){
 const same=(reference:string[])=>v.length===reference.length&&v.every((x,i)=>x===reference[i]);
 switch(stage){
  case 'limpieza':return same(cleanActions);
  case 'estadistica':return same(['Mediana','Moda','La media sube']);
  case 'graficos':return v.length===13&&features.includes(v[12])&&chartTypes.includes(v[0])&&!!v[1]?.trim()&&v[1].length<=48&&['Turquesa','Violeta','Amarillo'].includes(v[2])&&['Completa','Enfocada'].includes(v[3])&&['Todos',...sectors].includes(v[4])&&['Etiquetas','Sin etiquetas'].includes(v[5])&&v.slice(6,11).every((x,i)=>x===chartTypes[i])&&v[11]==='Interpretado';
  case 'regresion':return v.length===2&&['Asociación, no causalidad','Causa confirmada'].includes(v[0])&&/^(2[0-9]|[3-6][0-9]|70)$/.test(v[1]);
  case 'normal':return v.length===1&&v[0]==='Modelo aproximado';
  case 'sobreajuste':return v.length===1&&['Comparar validación','Elegir menor error de entrenamiento','Elegir curva más compleja'].includes(v[0]);
  case 'obras':return same(['Comparado']);
  case 'modelo':{
   const selected=v.slice(1);
   return models.includes(v[0])&&new Set(selected).size===selected.length&&selected.every(x=>/^[0-3]$/.test(x))&&
    (v[0]===models[0]?selected.length===0:v[0]===models[1]?selected.join()==='0':selected.length>=2);
  }
  case 'tablero':return v.length===9&&!!v[0]?.trim()&&v[0].length<=48&&['Turquesa','Violeta','Amarillo'].includes(v[1])&&
   dashboardMetrics.includes(v[2])&&dashboardMetrics.includes(v[3])&&v[2]!==v[3]&&v.slice(4,7).every(x=>dashboardPanels.includes(x))&&
   new Set(v.slice(4,7)).size===3&&['Todos',...sectors].includes(v[7])&&['Todas','Abierta','Cierre parcial'].includes(v[8]);
  case 'etica':return v.length===3&&v.every(x=>['0','1','2'].includes(x));
  default:return false;
 }
}
export function evidenceReady(data:Record<string,string[]>,qualified:boolean){
 const [model,...selection]=data.modelo??[];
 return qualified&&['limpieza','graficos','obras','modelo','tablero','etica'].every(stage=>validData(stage,data[stage]??[]))&&
  data.etica.every(v=>v!=='2')&&data.regresion?.[0]!=='Causa confirmada'&&data.sobreajuste?.[0]!=='Elegir curva más compleja'&&
  mae(splits.validation,fits(model,selection.map(Number)))<mae(splits.validation,fits(models[0],[]));
}
