import { cityTour,horizonLights,tourismSummary } from './tourismUi.ts';
import { digitalSummary } from './digitalUi.ts';
import { logisticsSummary,routeMap } from './logisticsUi.ts';
import { balanceSummary } from './balanceUi.ts';
import { enterpriseSummary,shopArt } from './enterpriseUi.ts';
import { gastroSummary } from './gastronomyUi.ts';
import { careSummary } from './careUi.ts';
import { energyMap,energySummary } from './energyUi.ts';
import { auroraSummary,carArt } from './auroraUi.ts';
import { factorySummary } from './automationUi.ts';
import { webPreview,webSummary } from './webDesignUi.ts';
import { computerArt,supportSummary } from './supportUi.ts';
import { cloudSummary,networkArt } from './cloudUi.ts';
import { edge,institutions } from './cloud.ts';
import { marketDevice,marketSummary } from './marketAppUi.ts';
import { initialMarket } from './marketApp.ts';
import { marketArt } from './nutritionUi.ts';
import { sentinelMap,sentinelSummary } from './sentinelUi.ts';
import { dataGraph,dataSummary } from './dataScienceUi.ts';
import { roads } from './dataScience.ts';
import { nexusArt } from './softwareUi.ts';
import { testResults } from './software.ts';
import { dentalArt,dentalMaterial,dentalSummary } from './dentalUi.ts';
import { nursingArt } from './nursingUi.ts';
import { neighborhoodArt } from './socialUi.ts';
import { schoolArt } from './educationUi.ts';
import { tradeMap } from './tradeUi.ts';
import { routes } from './trade.ts';
import { graphicGallery } from './graphicUi.ts';
import type { Campaign } from './campaign.ts';
import type { Character, Node } from './derecho.ts';
import type { Save } from './state.ts';
import { returnToQuest } from '../orientador/bridge.ts';
import { element, type MobileUi } from './mobileUi.ts';
import { notebookArt } from './notebookArt.ts';
import { calculator } from './accountingUi.ts';
import { assessDesign } from './architecture.ts';
import { bridgeIllustration } from './civilUi.ts';
import { machineArt } from './mechanicsUi.ts';
import { quantumCity } from './electronicsUi.ts';
import { riverArt } from './riverUi.ts';
import { miningArt } from './miningUi.ts';
import { auroraArt } from './managementUi.ts';
import { brandCard, prismaCinema } from './marketingUi.ts';
import { factoryIllustration, flow } from './productionUi.ts';
import { productionModel } from './production.ts';

export function casePortrait(person:Character,expression:Node['portrait'],reaction:boolean){
  const canvas=element('canvas','','case-portrait');
  canvas.width=24;canvas.height=24;canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const rect=(color:string,x:number,y:number,w:number,h:number)=>{
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  };
  rect('#332644',0,0,24,24);
  rect(person.jacket,4,18,16,6);
  if(person.long)rect(person.hair,5,5,14,13);
  rect(person.hair,7,3,10,4);
  rect(person.skin,7,7,10,10);
  rect(person.skin,10,16,4,4);
  rect(person.hair,6,6,12,3);
  rect(person.hair,7,9,2,2);
  rect('#251e30',9,11,1,2);
  rect('#251e30',14,11,1,2);
  const brows=expression==='sorpresa'?[9,9]:expression==='duda'?[8,10]:expression==='serio'?[10,10]:expression==='preocupado'?[9,10]:undefined;
  if(brows){rect(person.hair,9,brows[0],2,1);rect(person.hair,13,brows[1],2,1);}
  rect('#623840',11,14,expression==='sorpresa'?2:3,expression==='sorpresa'||reaction?2:1);
  if(expression==='tranquilo'){
    rect('#623840',10,13,1,1);rect('#623840',14,13,1,1);
  }
  return canvas;
}

type Entry={label:string;action:()=>void;disabled?:boolean};
type Links=Record<string,string>;
type Actions={next:()=>void;skip:()=>void;summary:()=>void;back:()=>void;saveLinks:(links:Links)=>void;submit:(links:Links)=>void;replay:()=>void;revise:(stage?:string)=>void;saveInterests:(interests:string[])=>void};
export function caseScreen(view:'case-intro'|'board'|'epilogue'|'reflection',ui:MobileUi,campaign:Campaign,save:Save,beat:number,button:(parent:HTMLElement,entry:Entry)=>void,actions:Actions){
  if(view==='case-intro'||view==='epilogue'){
    const architectureArt=campaign.architectureArt;
    const opening=view==='case-intro';
    const presentation=campaign.presentation!;
    const lines:typeof presentation.epilogue=opening?presentation.opening.map(title=>({title})):presentation.epilogue;
    const edition=!opening&&presentation.edition?.ending===save.ending?presentation.edition:undefined;
    if(edition&&beat===0){
      const panel=ui.screen('Edición publicada','case-cinematic');
      if(architectureArt){
        panel.querySelector('h1')!.textContent=edition.title;
        panel.append(architectureArt('model',save.design),element('p',edition.body));
        button(panel,{label:'Continuar',action:actions.next});
        return;
      }
      const front=element('article','','edition-front');
      front.append(element('h2',edition.title),element('p',edition.body));
      panel.append(front);
      button(panel,{label:'Continuar',action:actions.next});
      return;
    }
    if(edition)beat--;
    const current=lines[beat];
    const panel=ui.screen(current.title,'case-cinematic '+(opening?'':current.file?'case-epilogue-office':'case-epilogue'));
    if(current.speaker)panel.append(casePortrait(campaign.character(current.speaker),'serio',false));
    if(current.body)panel.append(element('p',current.body));
    if(current.art==='city-sketch')panel.append(notebookArt('scenery',true));
    if(opening&&architectureArt)panel.append(architectureArt('city'));
    if(opening&&campaign.electronics&&beat<3)panel.append(quantumCity(beat>0));
    if(campaign.river&&beat<2&&opening)panel.append(riverArt(beat===0?'clear':'turbid'));
    if(campaign.river&&beat===0&&!opening)panel.append(riverArt('mountains'));
    if(campaign.mining&&beat<3&&opening)panel.append(miningArt(undefined,beat>0));
    if(campaign.balance&&opening&&beat>0&&beat<3)panel.append(element('span','','item-icon folder case-file'));
    if(campaign.digital&&opening&&beat<3)panel.append(prismaCinema(beat===2));
    if(campaign.logistics&&opening&&beat<3)routeMap(panel,[[1,3]],true);
    if(campaign.tourism&&(opening&&beat<2||!opening&&beat===1))cityTour(panel);
    if(campaign.tourism&&!opening&&beat===2)panel.append(horizonLights());
    if(campaign.tourism&&!opening&&beat===0)panel.append(tourismSummary(save.tourismChoices??{}));
    if(campaign.digital&&!opening&&beat===0)panel.append(digitalSummary(save.digitalChoices??{}));
    if(campaign.logistics&&!opening&&beat===0)panel.append(logisticsSummary(save.logisticsChoices??{}));
    if(campaign.balance&&!opening&&beat===0)panel.append(balanceSummary(save.balanceChoices??{}));
    if(campaign.enterprise&&opening&&beat<3)panel.append(shopArt(Array.from({length:64},(_,i)=>i%7===0?'Estantería':i%11===0?'Mostrador':'')));
    if(campaign.enterprise&&!opening&&beat===0)panel.append(enterpriseSummary(save.enterpriseChoices??{}));
    if(campaign.gastronomy&&opening&&beat<3)panel.append(marketArt());
    if(campaign.gastronomy&&!opening&&beat===0&&save.ending==='sabores')panel.append(gastroSummary(save.gastroChoices??{}));
    if(campaign.care&&opening&&beat<3)panel.append(nursingArt(beat));
    if(campaign.care&&!opening&&beat===0&&save.ending==='escucho')panel.append(careSummary(save.careChoices??{}));
    if(campaign.care&&!opening&&beat===1)panel.append(marketArt());
    if(campaign.energy&&opening&&beat<3)panel.append(energyMap(beat===0?Array(8).fill(true):[false,true,false,false,true,false,true,true]));
    if(campaign.energy&&!opening&&beat===0)panel.append(energySummary(save.energyChoices??{}));
    if(campaign.aurora&&opening&&beat<3)panel.append(carArt(undefined,new Set(),beat));
    if(campaign.aurora&&!opening&&beat===0&&save.ending==='futuro')panel.append(auroraSummary(save.auroraChoices??{}));
    if(campaign.automation&&opening&&beat<3)panel.append(factoryIllustration(beat===2));
    if(campaign.automation&&!opening&&beat===0&&save.ending==='sistema')panel.append(factorySummary(save.automationChoices??{}));
    if(campaign.webDesign&&opening&&beat<4)panel.append(beat===1?marketArt():nexusArt(2));
    if(campaign.webDesign&&!opening&&beat===0&&save.ending==='todos')panel.append(webPreview(save.webChoices??{},390));
    if(campaign.webDesign&&!opening&&beat===1)panel.append(factoryIllustration(true));
    if(campaign.support&&opening&&beat<4)panel.append(beat===2?marketArt():computerArt());
    if(campaign.support&&!opening&&beat===0&&save.ending==='funciona')panel.append(supportSummary(save.supportChoices??{}));
    if(campaign.support&&!opening&&beat===1)panel.append(nexusArt(2));
    if(campaign.cloud&&opening&&beat<4)panel.append(beat===0?nexusArt():networkArt(institutions,institutions.slice(0,7).map((_,i)=>edge(i,7)),beat===1?[0,1,7]:[0,7]));
    if(campaign.cloud&&!opening&&beat===0&&save.ending==='conectada')panel.append(cloudSummary(save.cloudChoices??{}));
    if(campaign.cloud&&!opening&&beat===1)panel.append(nexusArt(2));
    if(campaign.marketApp&&opening&&beat<4)panel.append(beat<2?marketArt():nexusArt(beat));
    if(campaign.marketApp&&!opening&&beat===0&&save.ending==='funciona'&&save.marketChoices?.diseno)
      panel.append(marketDevice(save.marketChoices.personalizar??save.marketChoices.diseno,save.market??initialMarket(),()=>{},(label,action)=>ui.button({label,action}),true));
    if(campaign.marketApp&&!opening&&beat===1)panel.append(nexusArt(3));
    if(campaign.sentinel&&opening&&beat>0&&beat<5)panel.append(beat===1?nexusArt():sentinelMap(beat-2));
    if(campaign.sentinel&&!opening&&beat===0)panel.append(save.ending==='vigilante'?sentinelSummary(save.sentinelChoices??{}):sentinelMap(-1,1,true));
    if(campaign.sentinel&&!opening&&beat===1)panel.append(nexusArt(2));
    if(campaign.dataScience&&opening&&beat>0&&beat<3)panel.append(nexusArt(0));
    if(campaign.dataScience&&opening&&beat>=3&&beat<5)panel.append(dataGraph('Dispersión',roads,{axes:'Pasajeros / minutos'}));
    if(campaign.dataScience&&!opening&&beat===0&&save.ending==='revelado')panel.append(dataSummary(save.dataChoices??{}));
    if(campaign.dataScience&&!opening&&beat===1)panel.append(dentalArt('digital'));
    if(campaign.software&&((opening&&beat>0&&beat<5)||(!opening&&beat===0)))panel.append(nexusArt(beat));
    if(campaign.dental&&opening&&beat>0&&beat<4)panel.append(dentalArt('clinic',-1,1,beat===3?1:0));
    if(campaign.dental&&!opening&&beat===0&&save.ending==='puertas'){
      panel.append(dentalArt('clinic',-1,1,2));
      if(save.dentalChoices?.prevencion)panel.append(dentalMaterial(save.dentalChoices.prevencion));
    }
    if(campaign.dental&&!opening&&beat===1)panel.append(dentalArt('digital'));
    if(campaign.nutrition&&((opening&&beat<5)||(!opening&&beat===0&&save.ending==='informada')))panel.append(marketArt());
    if(campaign.nursing&&opening&&beat<5)panel.append(nursingArt(beat<2?0:beat-1));
    if(campaign.nursing&&!opening&&beat===0&&save.ending==='importar')panel.append(nursingArt(3));
    if(campaign.social&&opening&&beat>0&&beat<5){
      const art=neighborhoodArt([],beat===3?0:-1);
      if(beat===3){
        const photo=element('figure','','community-photo');
        photo.append(art,element('figcaption','Archivo vecinal · Talleres y espacios comunitarios'));
        panel.append(photo);
      }else panel.append(art);
    }
    if(campaign.education&&opening&&beat<5)panel.append(schoolArt(beat<3));
    if(campaign.education&&!opening&&beat===0&&save.ending==='preguntar')panel.append(schoolArt(true));
    if(campaign.trade&&opening&&beat<3)panel.append(tradeMap('Barco','directa',beat!==1));
    if(campaign.trade&&!opening&&beat===0&&save.ending==='horizonte'){
      const route=routes.find(item=>item.id===save.tradeChoices?.ruta?.[0]);
      panel.append(tradeMap(route?.vehicle,route?.id));
    }
    if(campaign.management&&((opening&&beat<3)||(!opening&&beat===0)))panel.append(auroraArt(beat===0,!opening));
    if(campaign.marketing&&opening&&beat<5)panel.append(prismaCinema(beat>=3));
    if(campaign.mechanics&&opening&&beat<3){
      const machine=machineArt();
      machine.classList.toggle('atlas-paused',beat>0);panel.append(machine);
      if(beat>0)panel.append(element('p','Advertencia · Ensayo interrumpido'));
    }
    if(current.art==='electric-vehicle')panel.append(machineArt(true));
    if(opening&&campaign.planning&&beat<3)panel.append(bridgeIllustration());
    if(campaign.process&&((opening&&beat<3)||(!opening&&beat===0)))panel.append(factoryIllustration(!opening));
    if(architectureArt&&(current.art==='archive-photo'||current.art==='exhibition'))panel.append(architectureArt(current.art));
    if(current.file)panel.append(element('span','','item-icon folder case-file'));
    button(panel,{label:'Continuar',action:beat+1<lines.length?actions.next:opening?actions.skip:actions.summary});
    if(opening)button(panel,{label:'Omitir introducción',action:actions.skip});
    return;
  }
  if(view==='board'){
    const board=campaign.board!;
    const panel=ui.screen(board.title??'Tablero de evidencias','quest-overlay case-board');
    panel.append(element('p',board.prompt??'Relaciona cada documento con lo que ayuda a investigar. Puedes presentar el informe aunque queden conexiones pendientes.'));
    const links={...save.links};
    if(campaign.calculation)panel.append(calculator(ui));
    for(const item of campaign.items){
      if(!item.topic||!save.evidence.includes(item.id))continue;
      const row=element('label',item.name,'case-board-row');
      const select=element('select');
      select.add(new Option('Conexión pendiente',''));
      for(const [id,title] of Object.entries(campaign.board!.topics))select.add(new Option(title,id));
      select.value=links[item.id]??'';
      select.addEventListener('change',()=>{links[item.id]=select.value;actions.saveLinks({...links});});
      if(board.headlines||board.feedback||campaign.gallery?.style==='notebook'||campaign.calculation){
        const card=element('details','','editorial-source');
        card.append(element('summary',item.name),element('p',item.body));
        row.firstChild!.textContent='Clasificación · '+item.name;
        row.append(select);panel.append(card,row);
        if(board.feedback){
          const feedback=element('p','','civil-feedback');
          feedback.setAttribute('role','status');
          select.addEventListener('change',()=>{
            feedback.textContent=select.value&&select.value!==item.topic?item.feedback??'Revisa el estado descrito en el documento.':'';
          });
          panel.append(feedback);
        }
      }else{row.append(select);panel.append(row);}
    }
    if(board.headlines){
      const row=element('label','Titular para la revisión','case-board-row editorial-headline');
      const select=element('select');
      select.add(new Option('Elige un titular',''));
      for(const option of board.headlines)select.add(new Option(option.title,option.id));
      select.value=links.headline??'';
      const preview=element('p','','editorial-preview');
      const warning=element('p');
      warning.setAttribute('role','status');
      const update=()=>{preview.textContent=board.headlines?.find(h=>h.id===select.value)?.title??'';warning.textContent='';};
      select.addEventListener('change',()=>{links.headline=select.value;actions.saveLinks({...links});update();});
      update();
      row.append(select);panel.append(row,preview,warning);
      button(panel,{label:'Guardar borrador',action:()=>{
        if(!links.headline){warning.textContent='Elige un titular antes de guardar.';select.focus();return;}
        actions.submit(links);
      }});
    }else button(panel,{label:campaign.gallery?.style==='notebook'?'Guardar observaciones':'Guardar informe',action:()=>actions.submit(links)});
    button(panel,{label:'Volver al inventario',action:actions.back});
    return;
  }
  const [title,body]=campaign.ending(save.ending!);
  const reflection=campaign.presentation!.reflection;
  const panel=ui.screen(reflection.title,'quest-overlay case-reflection');
  panel.append(element('h2',title),element('p',body),element('p',reflection.body));
  if(campaign.architecture){
    const interests=new Set(save.architectureInterests??[]);
    const options=element('fieldset','','architecture-interests');
    options.append(element('legend','Actividades profesionales'));
    for(const activity of reflection.questions){
      const label=element('label');
      const input=element('input');
      input.type='checkbox';input.checked=interests.has(activity);
      input.addEventListener('change',()=>{
        if(input.checked)interests.add(activity);else interests.delete(activity);
        actions.saveInterests([...interests]);
      });
      label.append(input,element('span',activity));options.append(label);
    }
    if(save.ending==='revision'){
      const issues=element('ul');
      for(const issue of assessDesign(save.design??[]).issues)issues.append(element('li',issue));
      panel.append(issues);
      button(panel,{label:'Revisar la propuesta',action:actions.revise});
    }
    panel.append(options,element('p','Tus respuestas registran tus intereses en esta experiencia. Puedes cambiarlas cuando quieras.'));
  }else{
    const questions=element('ul');
    for(const prompt of reflection.questions)questions.append(element('li',prompt));
    panel.append(questions);
  }
  button(panel,{label:'Volver a recomendaciones',action:()=>returnToQuest('caminos')});
  if(campaign.process&&save.ending==='aprende')
    panel.append(flow('Proceso propuesto para la prueba piloto',productionModel(campaign.process,save.improvements??[])));
  if(campaign.electronics&&save.ending==='recuperar')button(panel,{label:'Volver al laboratorio de señales',action:actions.revise});
  if(campaign.river&&save.ending==='continua')button(panel,{label:'Volver a la red de monitoreo',action:actions.revise});
  if(campaign.mining&&save.ending==='apresurada')button(panel,{label:'Revisar la propuesta minera',action:actions.revise});
  if(campaign.management&&save.ending==='oportunidad')button(panel,{label:'Volver al simulador empresarial',action:actions.revise});
  if(campaign.tourism){
    panel.append(tourismSummary(save.tourismChoices??{}));
    for(const [stage,label] of [['museo','Museo de las Profesiones'],['universo','Tu progreso en VocaQuest'],['hotel','Revisar hotel'],['reservas','Revisar reservas'],['itinerario','Editar itinerario'],['paquete','Editar paquete'],['festival','Editar festival']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.digital){
    panel.append(digitalSummary(save.digitalChoices??{}));
    for(const [stage,label] of [['publicacion','Revisar publicación'],['video','Revisar video'],['campana','Ajustar campaña'],['optimizacion','Comparar un ajuste']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.logistics){
    panel.append(logisticsSummary(save.logisticsChoices??{}));
    for(const [stage,label] of [['almacen','Revisar almacén'],['rutas','Editar rutas'],['flota','Reorganizar flota']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.balance){
    panel.append(balanceSummary(save.balanceChoices??{}));
    if(save.ending!=='verdad')for(const [stage,label] of [['diario','Revisar diario'],['bancos','Revisar conciliación'],['estados','Revisar estados'],['errores','Revisar documentos'],['etica','Revisar decisiones']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.enterprise){
    panel.append(enterpriseSummary(save.enterpriseChoices??{}));
    if(save.ending!=='futuro')for(const [stage,label] of [['local','Revisar local'],['equipo','Revisar equipo'],['presupuesto','Revisar presupuesto'],['semana','Repetir semana'],['precio','Revisar precio']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.gastronomy){
    panel.append(gastroSummary(save.gastroChoices??{}));
    if(save.ending!=='sabores')for(const [stage,label] of [['creacion','Revisar plato'],['emplatado','Revisar presentación'],['costos','Revisar costos'],['menu','Revisar menú'],['higiene','Revisar decisiones']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.care){
    panel.append(careSummary(save.careChoices??{}));
    if(save.ending!=='escucho')for(const [stage,label] of [['habitacion','Revisar habitación'],['turno','Revisar turno'],['atencion','Revisar conversaciones'],['relevo','Revisar registro'],['almacen','Revisar almacén']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.energy){
    panel.append(energySummary(save.energyChoices??{}));
    button(panel,{label:'Consultar escenarios',action:()=>actions.revise('pruebas')});
    if(save.ending!=='brilla')for(const [stage,label] of [['red','Revisar la red'],['presupuesto','Revisar recursos'],['seguridad','Revisar decisiones']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.aurora){
    panel.append(auroraSummary(save.auroraChoices??{}));
    button(panel,{label:'Ver mi prototipo',action:()=>actions.revise('pruebas')});
    if(save.ending!=='futuro')for(const [stage,label] of [['diseno','Revisar diseño'],['diagnostico','Revisar diagnóstico'],['tablero','Revisar indicadores'],['atencion','Revisar atención'],['taller','Revisar taller']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.automation){
    panel.append(factorySummary(save.automationChoices??{}));
    button(panel,{label:'Probar mi fábrica',action:()=>actions.revise('produccion')});
    if(save.ending!=='sistema')for(const [stage,label] of [['reglas','Revisar reglas'],['fabrica','Revisar línea'],['monitoreo','Revisar monitoreo'],['seguridad','Revisar seguridad']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.webDesign){
    panel.append(webSummary(save.webChoices??{}));
    button(panel,{label:'Abrir mi página',action:()=>actions.revise('sitio')});
    if(save.ending!=='todos'){
      for(const [stage,label] of [['html','Revisar HTML'],['css','Revisar CSS'],['javascript','Revisar código'],['responsive','Revisar tamaños'],['pruebas','Repetir pruebas']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.support){
    panel.append(supportSummary(save.supportChoices??{}));
    if(save.ending!=='funciona'){
      for(const [stage,label] of [['ensamblaje','Volver al taller'],['escritorio','Revisar escritorio'],['web','Revisar error 404'],['tickets','Revisar mesa de ayuda'],['usuario','Revisar atención'],['informes','Revisar informes']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.cloud){
    panel.append(cloudSummary(save.cloudChoices??{}));
    if(save.ending!=='conectada'){
      for(const [stage,label] of [['red','Revisar la red'],['centro','Revisar centro de datos'],['monitoreo','Revisar monitoreo'],['copias','Revisar copias'],['seguridad','Revisar seguridad'],['ciudad','Repetir verificación']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.marketApp){
    panel.append(marketSummary(save.marketChoices??{},save.market??initialMarket()));
    button(panel,{label:'Abrir mi aplicación',action:()=>actions.revise('aplicacion')});
    if(save.ending!=='funciona'){
      for(const [stage,label] of [['datos','Revisar datos'],['codigo','Revisar bloques'],['depurar','Revisar errores'],['pruebas','Volver a pruebas'],['usuario','Revisar decisiones de uso'],['entrega','Preparar la entrega']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.sentinel){
    panel.append(sentinelSummary(save.sentinelChoices??{}));
    if(save.ending!=='vigilante'){
      for(const [stage,label] of [['registros','Revisar registros'],['riesgos','Revisar riesgos'],['respuesta','Revisar el plan'],['recuperacion','Comparar copias'],['etica','Revisar decisiones éticas'],['centro','Ajustar el centro']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.dataScience){
    panel.append(dataSummary(save.dataChoices??{}));
    if(save.ending!=='revelado'){
      for(const [stage,label] of [['estadistica','Revisar estadística'],['graficos','Revisar gráficos'],['modelo','Revisar el modelo'],['tablero','Revisar el tablero'],['etica','Revisar decisiones de privacidad']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.software){
    const choices=save.softwareChoices??{};
    panel.append(element('p','Pruebas correctas · '+testResults(choices).filter(Boolean).length+' / 8'),
      element('p','Prototipo · '+(choices.prototipo?.[1]??'Sin nombre')),
      element('p','Lanzamiento público · Pendiente de aprobación'));
  }
  if(campaign.dental){
    panel.append(dentalSummary(save.dentalChoices??{}));
    if(save.ending!=='puertas'){
      for(const [stage,label] of [['odontograma','Revisar odontograma'],['prevencion','Editar material'],['presupuesto','Ajustar programa preventivo']]){
        button(panel,{label,action:()=>actions.revise(stage)});
      }
    }
  }
  if(campaign.nursing&&save.ending==='mejorar'){
    for(const [stage,label] of [['plan','Revisar el plan de cuidados'],['turno','Revisar el tablero del turno'],['comunicacion','Revisar el informe de relevo']]){
      button(panel,{label,action:()=>actions.revise(stage)});
    }
  }
  if(campaign.trade&&save.ending==='pendiente')button(panel,{label:'Revisar ruta, costos y negociación',action:actions.revise});
  if(campaign.graphic&&save.graphicDesign)panel.append(graphicGallery(save.graphicDesign));
  if(campaign.graphic&&save.ending!=='vive')button(panel,{label:'Ajustar mis diseños',action:actions.revise});
  if(campaign.marketing&&save.ending==='descubrir')button(panel,{label:'Revisar estrategia y campaña',action:actions.revise});
  if(campaign.marketing&&save.ending==='identidad')for(const place of ['Cartel de Ciudad Horizonte','Tienda digital','Publicación de Prisma'])panel.append(brandCard(save.brand??[],place,save.ad));
  if(campaign.management&&save.ending==='renacimiento')panel.append(auroraArt(true),element('p','Primera etapa · Finanzas, clientes, entregas y bienestar.'));
  if(campaign.river&&save.ending==='futuro')panel.append(element('p','Posible recuperación a largo plazo'),riverArt('clear'));
  if(campaign.electronics&&save.ending==='conectada')panel.append(element('p','Ensayo supervisado · Señal consistente'),element('div','','signal-route'));
  if(campaign.mechanics&&save.ending==='comprendida')panel.append(element('p','Modelo virtual · Ensayo estable'),machineArt());
  if(campaign.mechanics&&save.ending==='hipotesis')button(panel,{label:'Volver al laboratorio',action:actions.revise});
  if(campaign.process&&save.ending==='siguiente')button(panel,{label:'Reorganizar la propuesta',action:actions.revise});
  button(panel,{label:'Volver a jugar',action:actions.replay});
  button(panel,{label:'Explorar otras carreras',action:()=>returnToQuest('carreras')});
}
