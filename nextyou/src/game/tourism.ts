export type TourismData=Record<string,string[]>;
export const roomKinds=['Individual','Doble','Familiar','Suite'];
export const roomStates=['Disponible y preparada','Reservada','Ocupada','Pendiente de limpieza','Fuera de servicio'];
export const rooms=Array.from({length:40},(_,i)=>{
 const kind=i<12?0:i<28?1:i<36?2:3;
 return {id:101+i,kind,capacity:[1,2,4,2][kind],state:i>=36?4:i%10===5?3:0,accessible:[2,13,29].includes(i),quiet:i%5===3||i%5===4};
});
export const guests=[
 {name:'Oliver',size:1,nights:2,preference:'Individual'},
 {name:'Andrea y Mariana',size:2,nights:3,preference:'Doble'},
 {name:'Familia Horizonte',size:4,nights:2,preference:'Familiar'},
 {name:'Daniel',size:1,nights:1,preference:'Zona tranquila'},
 {name:'Carmen',size:1,nights:2,preference:'Accesibilidad verificada'}
];
type Booking={guest:number;room:number;start:number;end:number};
export function reserveHotel(bookings:Booking[],guest:number,room:number,start:number,condition=rooms[room]?.state){
 const selected=rooms[room],visitor=guests[guest];
 if(!selected||!visitor||!Number.isInteger(start)||start<1||start>7||condition!==0||selected.state===4||selected.capacity<visitor.size||guest===4&&!selected.accessible)return bookings;
 const end=start+visitor.nights;
 if(bookings.some(row=>row.guest===guest||row.room===room&&start<row.end&&row.start<end))return bookings;
 return [...bookings,{guest,room,start,end}];
}
export function bookingPlan(values:string[],conditions?:string[]){
 let bookings:Booking[]=[];
 for(const [guest,entry] of values.entries()){
  if(entry==='-')continue;
  if(!/^\d+:\d+$/.test(entry))return null;
  const [room,start]=entry.split(':').map(Number);
  const next=reserveHotel(bookings,guest,room,start,conditions?Number(conditions[room]):undefined);
  if(next===bookings)return null;
  bookings=next;
 }
 return bookings;
}
export function shownState(index:number,day:number,bookings:Booking[],conditions?:string[]){
 const base=Number(conditions?.[index]??rooms[index].state);
 if(base===4||base===3)return base;
 const booking=bookings.find(b=>b.room===index&&day<b.end);
 if(!booking)return base;
 return day<booking.start?1:2;
}
export function hotelMetrics(total:number,out:number,sold:number,revenue:number){
 const operational=total-out;
 if([total,out,sold,revenue].some(n=>n<0||!Number.isSafeInteger(n))||operational<0||sold>operational)return null;
 return {operational,occupancy:operational?sold*100/operational:null,adr:sold?Math.round(revenue/sold):null,revpar:operational?Math.round(revenue/operational):null};
}
export const landmarks=[
 ['Hotel Gran Horizonte',0,0,0,540,1020,50],['Plaza Mayor',43,48,45,540,1020,55],['Centro Cultural',58,30,90,540,990,30],['Biblioteca',28,28,45,560,970,14],
 ['Mercado Horizonte',26,59,50,540,960,28],['Restaurante Sabores',58,62,60,660,990,22],['Parque Nueva Esperanza',22,81,45,540,1010,35],
 ['Río Horizonte',41,86,45,600,960,18],['Puente Horizonte',62,82,35,540,1000,16],['Centro Tecnológico Nexus',80,41,75,600,980,32],
 ['Galería Prisma',81,67,60,600,1010,21],['Museo de las Profesiones',76,20,90,570,1020,40]
] as const;
const position=[[48,55],...landmarks.slice(1).map(x=>[x[1],x[2]])];
const prices=[0,0,2000,0,0,3500,0,0,0,1800,1500,2500];
export function travelMinutes(a:number,b:number){
 const first=position[a],last=position[b];
 return first&&last?Math.ceil((Math.abs(first[0]-last[0])+Math.abs(first[1]-last[1]))/10)*5:null;
}
export function itinerary(values:string[],budget=15000){
 if(values.length<2||values.length>7)return null;
 let previous=0,end=540,cost=0;
 const seen=new Set<number>(),plan:{id:number;start:number;end:number;travel:number}[]=[];
 for(const value of values){
  if(!/^\d+:\d+$/.test(value))return null;
  const [id,start]=value.split(':').map(Number),stop=landmarks[id],minutes=travelMinutes(previous,id);
  if(!id||!stop||minutes===null||seen.has(id)||start<end+minutes||start<stop[4]||start+stop[3]>Math.min(1020,stop[5]))return null;
  end=start+stop[3];cost+=prices[id];seen.add(id);previous=id;plan.push({id,start,end,travel:minutes});
 }
 const returnTime=travelMinutes(previous,0)!;
 if(end+returnTime>1020||cost>budget)return null;
 return {cost,plan,free:480-plan.reduce((sum,stop)=>sum+stop.end-stop.start+stop.travel,returnTime),returnTime};
}
export function packageCosts(people:number,markup:number,includes=[true,true,true,true,true],nights=0,rooms=0){
 if(!Number.isInteger(people)||people<1||people>20||!Number.isInteger(markup)||markup<0||markup>100||!Number.isInteger(nights)||nights<0||nights>5||!Number.isInteger(rooms)||rooms<0||rooms>20||nights>0&&(rooms<1||rooms*2<people))return null;
 const cost=(includes[0]?12000:0)+(includes[1]?10000:0)+people*((includes[2]?2000:0)+(includes[3]?3500:0)+(includes[4]?500:0))+nights*rooms*12000;
 const perPerson=Math.round(cost/people),price=Math.round(cost*(100+markup)/(people*100)),revenue=price*people;
 return {cost,perPerson,price,revenue,difference:revenue-cost};
}
export const events=[['Exposición cultural',20],['Feria gastronómica',25],['Exposición tecnológica',20],['Actividades educativas',15],['Presentaciones artísticas',20],['Información turística',15],['Materiales accesibles',20],['Participación comunitaria',20],['Promoción',15],['Coordinación ambiental',15]] as const;
export const festivalTimes=[570,660,810,930];
export function eventPlan(values:string[]){
 let cost=0;const used=new Set<number>(),slots=new Set<string>();
 for(const line of values){
  if(!/^\d+:\d+:\d+:\d+:\d+$/.test(line))return null;
  const [id,location,time,attendance,host]=line.split(':').map(Number);
  if(!events[id]||!landmarks[location]||!festivalTimes[time]||festivalTimes[time]<landmarks[location][4]||festivalTimes[time]+45>landmarks[location][5]||attendance<1||attendance>landmarks[location][6]||host>4||used.has(id)||slots.has(location+':'+time)||slots.has('host:'+host+':'+time))return null;
  used.add(id);slots.add(location+':'+time);slots.add('host:'+host+':'+time);cost+=events[id][1];
 }
 return values.length&&cost<=100?{cost,count:used.size}:null;
}
export const optional=['areas','servicios','indicadores','rutas','guia','gastronomia','sostenible','decoracion','jornada','incidencias','folleto'];
export const revisable=['hotel','reservas','itinerario','paquete','festival'];
const numbers=(v:string[],length:number,max:number)=>v.length===length&&v.every(x=>/^\d+$/.test(x)&&Number(x)<=max);
export function validTourism(stage:string,v:string[],data:TourismData){
 switch(stage){
 case 'hotel':return v.length===40&&v.every((state,i)=>rooms[i].state===4?state==='4':state==='0'||rooms[i].state===3&&state==='3')&&(!data.reservas||!!bookingPlan(data.reservas,v));
 case 'reservas':return v.length===5&&!!bookingPlan(v,data.hotel)?.length;
 case 'recepcion':case 'guia':case 'jornada':case 'incidencias':return numbers(v,3,2);
 case 'archivo':return v.length===3&&v.join(':')==='cultura:naturaleza:comunidad';
 case 'itinerario':return !!itinerary(v);
 case 'paquete':return v.length===6&&!!v[0].trim()&&v[0].length<=40&&numbers(v.slice(1,4),3,100)&&/^[01]{5}$/.test(v[4])&&v[4].includes('1')&&/^\d+$/.test(v[5])&&!!packageCosts(Number(v[1]),Number(v[2]),v[4].split('').map(x=>x==='1'),Number(v[3]),Number(v[5]));
 case 'festival':return !!eventPlan(v);
 case 'areas':return v.join(':')==='1:0:3:7:8';
 case 'servicios':return numbers(v,5,8)&&new Set(v).size>=4;
 case 'indicadores':return numbers(v,4,1000000)&&!!hotelMetrics(Number(v[0]),Number(v[1]),Number(v[2]),Number(v[3])*100);
 case 'rutas':return numbers(v.slice(0,1),1,4)&&!!itinerary(v.slice(1));
 case 'gastronomia':return numbers(v,3,2);
 case 'sostenible':return numbers(v,5,2);
 case 'decoracion':return v.length===36&&v.every(x=>['','Planta','Banco','Lámpara','Señal','Mostrador'].includes(x))&&v.includes('Señal')&&v.includes('Mostrador');
 case 'folleto':return v.length===4&&v.slice(0,2).every(x=>x.trim().length>0&&x.length<=45)&&numbers(v.slice(2),2,3);
 default:return false;
 }
}
export const tourismReady=(data:TourismData)=>
 bookingPlan(data.reservas??[],data.hotel)?.length===5&&!!itinerary(data.itinerario??[])&&
 (data.itinerario??[]).some(x=>/^[123]:/.test(x))&&((data.festival??[]).length>=2)&&
 !['recepcion','guia','sostenible','incidencias'].some(key=>data[key]?.includes('2'));
export const money=(value:number|null)=>value===null?'—':'S/ '+(value/100).toFixed(2);
export const clock=(time:number)=>String(Math.floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0');
