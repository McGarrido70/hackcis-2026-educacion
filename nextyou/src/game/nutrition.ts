export const labels=[
 ['Cereal Amanecer','Avena integral, maíz, pasas','Proteínas, carbohidratos, grasas, fibra y hierro','40 g','Guardar cerrado en un lugar seco · 14/08/2028','Contiene avena. Puede contener frutos secos.','Con cereales integrales'],
 ['Bebida Vital','Agua, jugo de mandarina, jugo de manzana, vitamina C','Carbohidratos y vitamina C','200 ml','Refrigerar después de abrir · 21/06/2028','Sin alérgenos declarados en esta ficha ficticia.','Vitalidad natural · Con vitamina C'],
 ['Galletas Horizonte','Harina de trigo, avena, aceite, semillas de linaza','Carbohidratos, grasas y fibra','30 g','Conservar en envase cerrado · 15/09/2028','Contiene trigo y avena.','Con fibra · Bienestar para todos'],
 ['Yogur Aurora','Leche, cultivos lácticos, puré de papaya','Proteínas, carbohidratos, grasas y calcio','125 g','Mantener refrigerado · 08/06/2028','Contiene leche.','Con proteínas']
] as const;
export const sections=['Ingredientes','Información nutricional','Porción de referencia','Conservación y vencimiento','Alérgenos','Publicidad'];
export const classes=['Información nutricional','Seguridad alimentaria','Información comercial','Requiere verificación'];
export const claims=[
 ['La ficha de Bebida Vital declara vitamina C.',0,'La declaración aparece en la tabla ficticia.'],
 ['Yogur Aurora declara que contiene leche.',1,'La declaración de alérgenos aporta información de seguridad.'],
 ['El anuncio dice «Bienestar para todos».',2,'El eslogan no especifica una característica que pueda comprobarse en la tabla.'],
 ['Una publicación afirma que todas las galletas tienen la misma composición.',3,'Compara los ingredientes y las tablas de cada producto antes de aceptar esa afirmación.']
] as const;
export const stalls=[
 ['Frutas',['Plátano','Manzana','Naranja','Papaya','Mandarina'],'Fibra y vitaminas','En trozos, en compotas o en ensaladas','#eb8d48'],
 ['Verduras',['Zanahoria','Tomate','Espinaca','Brócoli','Zapallo'],'Fibra, vitaminas y minerales','En guisos, ensaladas o sopas','#65a468'],
 ['Cereales y tubérculos',['Arroz','Avena','Quinua','Papa','Camote'],'Carbohidratos, fibra y minerales según el alimento','En guisos, sopas o al horno','#e9bc61'],
 ['Legumbres',['Lentejas','Frejoles','Garbanzos','Pallares'],'Proteínas, fibra y minerales','En guisos, sopas o ensaladas','#b77a57'],
 ['Alimentos de origen animal',['Huevos','Pescado','Pollo','Leche','Yogur'],'Proteínas y minerales según el alimento','En tortillas, guisos o preparaciones frías según el alimento','#79b9c0'],
 ['Otros puestos',['Aceite','Frutos secos','Pan','Semillas','Productos envasados'],'Aportes variados según el alimento y su etiqueta','En preparaciones familiares o como ingredientes','#b487ab']
] as const;
export const basket=[
 ['Arroz',8,2],['Quinua',12,2],['Papa',6,2],['Avena',8,2],['Lentejas',7,3],['Frejoles',8,3],['Huevos',10,4],['Pescado',15,4],['Frutas variadas',10,0],['Verduras variadas',10,1],['Yogur',8,4],['Frutos secos',12,5],['Pan',6,5],['Aceite',8,5]
] as const;
export const formats=['Cereales con legumbres','Sopa tradicional','Plato con verduras','Preparación con tubérculos','Ensalada variada','Pescado o huevos','Combinación con frutas','Preparación familiar'];
export const contexts=['Receta de mi barrio','Intercambio entre generaciones','Demostración del mercado','Encuentro de familias'];
export const notes=['Comparar alternativas de temporada','Compartir distintas maneras de preparar ingredientes','Leer la etiqueta cuando se utilice un ingrediente envasado'];
export const ingredients=stalls.flatMap(([,foods])=>[...foods] as string[]);
export const situations=[
 ['Miguel: Encontré recomendaciones contradictorias en internet.','Poner la recomendación en contexto y consultar fuentes confiables','Revisar el texto con la nutricionista supervisora','Repetir lo que dice la publicación','Miguel aprende a buscar la fuente de la información.','Valeria ayuda a comparar la publicación con fuentes confiables.','La afirmación queda sin verificar. Valeria propone revisarla juntos.'],
 ['Rosa: Algunos ingredientes son difíciles de conseguir.','Explorar alternativas locales y de temporada','Diseñar materiales con comerciantes y familias','Omitir las dificultades de acceso','Rosa comparte alternativas de su puesto.','El material incorpora disponibilidad, cultura y presupuesto.','El material deja sin respuesta una pregunta importante.'],
 ['Carmen: Dicen que deberíamos abandonar nuestros platos tradicionales.','Explorar sus ingredientes y reconocer su valor cultural','Invitar a la comunidad a compartir sus conocimientos','Descartar esas preparaciones sin investigarlas','Carmen propone explicar el origen de su preparación.','El encuentro reúne distintos saberes familiares.','La propuesta pierde conocimiento local.']
];
export const projects=[
 ['Comprende lo que compras','Facilitar la interpretación de etiquetas','Taller de etiquetas','Comparación de productos','Materiales informativos','Identificación de fuentes confiables','Participantes que distinguen un dato de un eslogan'],
 ['El mercado de las oportunidades','Dar a conocer alternativas locales accesibles','Recorrido por el mercado','Cartelera de disponibilidad','Intercambio de conocimientos','Actividades con comerciantes','Alternativas locales identificadas por los participantes'],
 ['Sabores de nuestra comunidad','Reconocer la diversidad y las tradiciones alimentarias','Encuentros comunitarios','Exposición de alimentos tradicionales','Materiales educativos','Intercambio de preparaciones','Preparaciones compartidas por distintas generaciones']
];
export const audiences=['Familias del barrio','Comerciantes y vecinos','Participantes de distintas edades'];
export const partners=['Centro comunitario','Mercado Nueva Esperanza','Centro de Nutrición y Bienestar'];
export const resources=['Carteles accesibles','Puesto de demostración','Tarjetas ilustradas'];
export const budget=[
 ['Talleres de educación alimentaria',20,[1,2]],['Materiales informativos accesibles',15,[0,2]],['Investigación comunitaria',20,[0,1]],
 ['Actividades en mercados locales',20,[0,1]],['Encuentros sobre alimentos tradicionales',15,[1,3]],
 ['Coordinación con profesionales sanitarios',25,[2,4]],['Difusión comunitaria',15,[0,1]],['Seguimiento y evaluación',15,[5]]
] as const;
export const metrics=['Accesibilidad','Participación comunitaria','Claridad educativa','Diversidad cultural','Coordinación profesional','Capacidad de seguimiento'];
export function cost(values:string[],options:ReadonlyArray<readonly [string,number,...unknown[]]>){
 return options.reduce((sum,[name,price])=>sum+(values.includes(name)?price:0),0);
}
export function validNutrition(stage:string,values:string[]){
 const unique=new Set(values).size===values.length;
 switch(stage){
  case 'envases':return unique&&values.length===labels.length&&labels.every(([name])=>values.includes(name));
  case 'etiquetas':return values.length===claims.length&&claims.every(([,category],i)=>values[i]===String(category));
  case 'mercado':return unique&&values.length===stalls.length&&stalls.every(([name])=>values.includes(name));
  case 'canasta':return unique&&values.length>=2&&values.every(v=>basket.some(([name])=>name===v))&&cost(values,basket)<=100;
  case 'preparacion':{
   const [name,format,context,note,swap,...items]=values;
   return !!name?.trim()&&name.length<=60&&formats.includes(format)&&contexts.includes(context)&&notes.includes(note)&&
    items.length>=2&&new Set(items).size===items.length&&items.every(v=>ingredients.includes(v))&&ingredients.includes(swap)&&!items.includes(swap);
  }
  case 'orientacion':return values.length===3&&values.every(v=>['0','1','2'].includes(v));
  case 'proyecto':{
   const project=projects.find(p=>p[0]===values[0]);
   return !!project&&values.length===8&&values[1]===project[1]&&audiences.includes(values[2])&&values[3]!==values[4]&&
    project.slice(2,6).includes(values[3])&&project.slice(2,6).includes(values[4])&&partners.includes(values[5])&&resources.includes(values[6])&&values[7]===project[6];
  }
  case 'recursos':return unique&&values.every(v=>budget.some(([name])=>name===v))&&cost(values,budget)<=100;
  default:return false;
 }
}
export function nutritionCoherent(choices:Record<string,string[]>){
 const funds=choices.recursos??[];
 const basketGroups=basket.filter(([name])=>choices.canasta?.includes(name)).map(([, ,group])=>group);
 const focus=['Talleres de educación alimentaria','Actividades en mercados locales','Encuentros sobre alimentos tradicionales'][projects.findIndex(p=>p[0]===choices.proyecto?.[0])];
 return new Set(basketGroups).size>=3&&choices.orientacion?.every(v=>v!=='2')&&funds.includes(focus)&&
  funds.includes('Seguimiento y evaluación')&&funds.some(v=>v==='Materiales informativos accesibles'||v==='Difusión comunitaria');
}
