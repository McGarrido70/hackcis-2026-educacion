export const categories={fortalezas:'Fortalezas',debilidades:'Debilidades',oportunidades:'Oportunidades',amenazas:'Amenazas'};
export const swot=[
 ['Marca reconocida','fortalezas'],['Trabajadores experimentados','fortalezas'],['Clientes fieles','fortalezas'],
 ['Falta de coordinación interna','debilidades'],['Inventario acumulado','debilidades'],['Pérdidas financieras','debilidades'],
 ['Crecimiento del comercio electrónico','oportunidades'],['Nuevos mercados regionales','oportunidades'],['Posibles alianzas comerciales','oportunidades'],
 ['Nuevos competidores','amenazas'],['Incremento de costos de proveedores','amenazas'],['Disminución de la demanda','amenazas']
];
export const areas=[
 ['gerencia','Gerencia general','Define prioridades y administra el plan anual. Coordina metas contradictorias entre áreas.'],
 ['finanzas','Finanzas','Registra ingresos, costos y presupuestos. Revisa los gastos con gerencia.'],
 ['ventas','Marketing y ventas','Gestiona clientes y pedidos. Necesita datos de operaciones para fijar plazos.'],
 ['operaciones','Operaciones','Organiza inventario, producción y despacho. Necesita conocer pedidos y prioridades.'],
 ['rrhh','Recursos Humanos','Coordina responsabilidades y escucha propuestas. Acuerda criterios comunes con gerencia.']
];
export const problems:[string,string[]][]=[
 ['Retrasos en entregas',['operaciones','ventas']],['Pérdidas económicas',['finanzas','gerencia']],
 ['Rotación de trabajadores',['rrhh','gerencia']],['Inventario acumulado',['operaciones','ventas','gerencia']],
 ['Clientes insatisfechos',['ventas','operaciones']]
];
export const history=[[2022,2.4,1.8],[2023,3,2.5],[2024,3.6,3.4],[2025,3.3,3.5],[2026,3,3.36]];
export const projects=[
 {id:'comercial',title:'Modernización comercial',cost:25,body:'Mejora canales digitales y atención. Depende de entregas confiables.',gains:[0,2,0,0,0]},
 {id:'operaciones',title:'Optimización de operaciones',cost:30,body:'Reorganiza el inventario. Requiere coordinación con ventas.',gains:[1,1,2,0,1]},
 {id:'personas',title:'Capacitación y bienestar laboral',cost:20,body:'Aclara responsabilidades. Los efectos requieren continuidad.',gains:[0,0,1,2,1]},
 {id:'finanzas',title:'Planificación financiera',cost:15,body:'Revisa gastos y presupuestos. Requiere datos de las áreas.',gains:[2,0,0,0,0]},
 {id:'coordinacion',title:'Sistema de coordinación empresarial',cost:25,body:'Conecta la información de los equipos. Exige adaptación interna.',gains:[1,1,2,1,2]},
 {id:'mercados',title:'Investigación de nuevos mercados',cost:20,body:'Explora oportunidades. No genera ventas inmediatas.',gains:[1,1,0,0,0]}
];
export const months:{title:string;choices:[string,string,number[]][]}[]=[
 {title:'Mes 1 · Daniela recibe nuevas quejas',choices:[
  ['Ofrecer descuentos sin revisar capacidad','Aumentan los pedidos y los reclamos.',[8,12,-5,-2,-5,8]],
  ['Coordinar plazos realistas y comunicarlos','Mejora la confianza y el despacho.',[5,1,7,2,8,-9]],
  ['Vender productos con disponibilidad confirmada','Mejora la fiabilidad con una oferta más reducida.',[1,-2,4,1,7,-8]]]},
 {title:'Mes 2 · Lucía recibe instrucciones contradictorias',choices:[
  ['Aumentar las exigencias sin reorganizar','Crece la carga de trabajo y se complica la coordinación.',[1,5,-2,-9,-3,4]],
  ['Reorganizar, escuchar y capacitar','La capacitación cuesta al inicio y fortalece el apoyo.',[2,3,2,12,6,-4]],
  ['Revisar procesos y aplicar cambios graduales','Algunas tareas se aclaran y baja la presión.',[2,-1,2,7,4,-3]]]},
 {title:'Mes 3 · Una cadena propone un pedido grande',choices:[
  ['Aceptar todo de inmediato','Aumentan ingresos, costos y retrasos.',[25,32,-8,-6,-11,12]],
  ['Negociar una entrega progresiva','El pedido se ajusta a la capacidad prevista.',[14,6,6,2,5,-6]],
  ['Posponer para evaluar capacidad y costos','Se conserva capacidad y la oportunidad queda pendiente.',[0,-2,0,3,3,-4]]]}
];
export const deals=[
 ['adquisicion','Adquisición','Aporta capital y nuevos canales. Evalúa autonomía, contrato, cambios organizacionales y condiciones laborales.'],
 ['independiente','Recuperación independiente','Mantiene la autonomía e identidad. Evalúa recursos, riesgo financiero y tiempo.'],
 ['alianza','Alianza estratégica','Comparte recursos y oportunidades. Negocia autonomía, responsabilidades y distribución de riesgos.']
];
export function selectedProjects(ids:string[]){
  return projects.filter(project=>ids.includes(project.id));
}
export function managementMetrics(ids:string[],choices:number[]){
  const chosen=selectedProjects(ids);
  const totals=[250,280,68,45,62,80];
  for(const project of chosen){
    const [margin,clients,operations,staff,coordination]=project.gains;
    const effects=[0,-margin,clients,staff,operations+coordination,-operations];
    effects.forEach((value,i)=>totals[i]+=value);
  }
  for(const [index,choice] of choices.entries())months[index]?.choices[choice]?.[2].forEach((value,i)=>totals[i]+=value);
  return totals.map((value,i)=>i<2?value:Math.min(100,Math.max(0,value)));
}
