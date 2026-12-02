export const routes=[
 {id:'directa',title:'Marítima directa',days:18,cost:4000,flex:'Media',risk:'Mayor dependencia de una salida programada',capacity:'200 cajas en la reserva del caso',vehicle:'Barco'},
 {id:'conexion',title:'Marítima con conexión',days:25,cost:3000,flex:'Baja',risk:'Depende de coincidir con el transbordo',capacity:'200 cajas, sujeta a confirmar ambas reservas',vehicle:'Barco'},
 {id:'aerea',title:'Aérea',days:5,cost:12000,flex:'Alta',risk:'Espacio y calendario por confirmar',capacity:'200 cajas sujetas a confirmación de espacio',vehicle:'Avión'}
];
export const terms=[
 ['FCA','Entrega al transportista o persona designada en el lugar acordado. El riesgo se transfiere allí conforme a las condiciones aplicables. El comprador normalmente contrata el transporte principal.',1],
 ['FOB','El vendedor entrega a bordo del buque en el puerto acordado. Allí se transfiere el riesgo. El comprador contrata el transporte principal. Solo marítimo o vías navegables interiores.',2],
 ['CIF','El vendedor paga el transporte marítimo y el seguro exigido hasta el puerto de destino. El riesgo pasa al comprador cuando la mercancía queda a bordo en origen. Solo marítimo o vías navegables interiores.',2]
] as const;
export const markets=[
 ['Sudamérica','Media','Baja','Media','Baja','Prioriza disponibilidad y soporte comercial.'],
 ['Norteamérica','Alta','Media','Alta','Media','Compara atención al comprador y opciones de distribución.'],
 ['Europa','Alta','Alta','Alta','Alta','Revisa la documentación y la adaptación del producto.']
];
export const risks=[
 ['Retrasos','Quedan 22 días. La ruta con conexión tarda 25.'],
 ['Documentación','La lista anterior omite las últimas 100 unidades.'],
 ['Tipo de cambio','Parte de los costos puede depender de otra moneda.'],
 ['Daños','La carga pasará por varias etapas de manipulación.'],
 ['Condiciones comerciales','Las áreas interpretaron los costos de manera diferente.'],
 ['Demanda','Los pedidos posteriores aún no están confirmados.']
];
export const measures=['Revisión documental','Coordinación logística','Comunicación con el comprador','Evaluación del seguro','Seguimiento del envío','Alternativas comerciales','Evaluación profesional del riesgo cambiario'];
export const investments=[['Investigación de mercados',20,'Preparación'],['Coordinación logística',25,'Logística'],['Revisión documental',20,'Documentación'],['Capacitación en negociación',15,'Negociación'],['Riesgos y seguros',20,'Riesgos'],['Adaptación del producto',25,'Adaptación'],['Seguimiento de compradores',15,'Negociación']] as const;
export const baseCost=34000, revenue=50000;
export const routeTotals=routes.flatMap(route=>[String(baseCost+route.cost),String(revenue-baseCost-route.cost)]);
export const revisionSteps=['ruta','calculos','ajuste','riesgos','presupuesto'];

