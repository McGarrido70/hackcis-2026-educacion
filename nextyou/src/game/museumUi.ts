import {careers} from '../orientador/catalog.ts';
import {artwork} from '../orientador/art.ts';
import {launchMission,returnToQuest} from '../orientador/bridge.ts';
import {museumProgress} from '../orientador/museumProgress.ts';
import {element,type MobileUi} from './mobileUi.ts';
import type {Save} from './state.ts';
import {cityTour} from './tourismUi.ts';
const halls=['Tecnología','Ingeniería','Salud','Empresas','Sociedad y cultura','Creatividad','Servicios'];
const hallById=[
 [1,2,3,4,27,28,29,30],
 [5,6,7,8,9,10,31,32,33],
 [11,12,13,14,15,34],
 [16,17,18,19,20,36,37,38],
 [21,22,23,24],
 [25,26,39],
 [35,40]
];
const hall=(id:string)=>hallById.findIndex(ids=>ids.includes(Number(id.slice(1))));
export function museumScreen(ui:MobileUi,save:Save,universe:boolean,back:()=>void,switchView:()=>void,replay:()=>void,saveInterests:(interests:string[])=>void){
 const panel=ui.screen(universe?'Tu historia todavía no está escrita':'Museo de las Profesiones','quest-overlay economic-screen tour-screen');
 const demo=new URLSearchParams(location.search).has('demo');
 const progress=museumProgress(careers,demo);
 const button=(label:string,action:()=>void)=>ui.button({label,action});
 if(!universe)cityTour(panel);
 if(universe){
  panel.append(element('p','40 profesiones · 40 historias · 40 experiencias · Una ciudad'));
  const interests=element('fieldset');interests.append(element('legend','Temas que te interesa seguir explorando'));
  const checks=halls.map(name=>{
   const label=element('label','','case-board-row'),input=element('input');input.type='checkbox';input.checked=save.tourismChoices?.intereses?.includes(name)??false;
   label.append(input,document.createTextNode(name));interests.append(label);return input;
  });
  interests.append(button('Guardar mis intereses',()=>{
   saveInterests(halls.filter((_,i)=>checks[i].checked));status.textContent='Intereses guardados.';
  }));panel.append(interests);
 }
 const status=element('p');status.setAttribute('role','status');
 panel.append(element('p',progress.explored+' exploradas · '+progress.completed+' completadas · '+progress.pending+' sin completar · '+progress.activities+' actividades registradas · '+progress.projects+' proyectos guardados'),status);
 const controls=element('div','','dental-tools');
 const select=(label:string,names:string[],initial:string)=>{
  const field=element('select');field.setAttribute('aria-label',label);names.forEach((name,i)=>field.add(new Option(name,String(i))));field.value=initial;controls.append(field);return field;
 };
 const type=select('Tipo de carrera',['Todas','Universitarias','Técnicas'],'0');
 const area=select('Exposición',['Todas las exposiciones',...halls],'0');
 const state=select('Estado',['Todos los estados','Exploradas','Pendientes'],'0');
 const collection=element('div','','tour-museum-grid');
 panel.append(controls,collection);
 function render(){
  collection.replaceChildren();
  for(const entry of progress.entries){
   const c=entry.career,group=hall(c.id),technical=c.tipo.toLowerCase().includes('técn');
   if(type.value==='1'&&technical||type.value==='2'&&!technical||area.value!=='0'&&Number(area.value)!==group+1||state.value==='1'&&!entry.explored||state.value==='2'&&entry.completed)continue;
   const card=element('article','','tour-exhibit');
   if(!universe)card.append(artwork('career',Number(c.id.slice(1))));
   card.append(element('small',(entry.completed?'✓ Completada':entry.explored?'◇ En progreso':'○ Por descubrir')+' · '+halls[group]),
    element('h3',c.nombre),element('p',entry.mission.chapter),element('p',c.salidas_laborales.slice(0,2).join(' · ')),
    button('Experimentar '+c.nombre,()=>launchMission(c.id,{avatar:save.avatar,apodo:save.alias??''},save.recommendationIds??[],demo)));
   collection.append(card);
  }
  if(!collection.childElementCount)collection.append(element('p','No hay profesiones con estos filtros.'));
 }
 [type,area,state].forEach(f=>f.addEventListener('change',render));render();
 panel.append(button(universe?'Museo de las Profesiones':'Ver mi progreso',switchView),
  button('Seguir explorando',()=>returnToQuest('carreras')),button('Mis recomendaciones',()=>returnToQuest('caminos')),
  button('Repetir experiencia',replay),button('Menú principal',()=>returnToQuest('inicio')),button('Volver',back));
}
