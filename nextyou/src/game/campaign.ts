import {tourismReady,validTourism,optional as tourismExtras,revisable as tourismRevisions} from './tourism.ts';
import {digitalReady,validDigital,optional as digitalExtras,revisable as digitalRevisions} from './digital.ts';
import {logisticsReady,validLogistics,optional as logisticsExtras,revisable as logisticsRevisions} from './logistics.ts';
import { balanceReady,validBalance,extras as balanceExtras,revisions as balanceRevisions } from './balance.ts';
import { enterpriseReady,validEnterprise,supplierCost,sum as enterpriseSum,extras as enterpriseExtras,revisions as enterpriseRevisions } from './enterprise.ts';
import { gastroReady,validGastro,extras as gastroExtras,revisions as gastroRevisions } from './gastronomy.ts';
import { careReady,validCare,extras as careExtras,revisions as careRevisions } from './care.ts';
import { energyReady,energyValid,extras as energyExtras,revisions as energyRevisions } from './energy.ts';
import { auroraReady,validAurora,extras as auroraExtras,revisions as auroraRevisions } from './aurora.ts';
import { automationReady,automationValid,extras as autoExtras,revisions as autoRevisions } from './automation.ts';
import { extras as webExtras,revisions as webRevisions,validWeb,webReady } from './webDesign.ts';
import { extras as supportExtras,revisions as supportRevisions,supportReady,supportValid,ticketStateAllowed } from './support.ts';
import { cloudReady,extras as cloudExtras,revisions as cloudRevisions,validCloud } from './cloud.ts';
import { marketExtras,marketRevisions,readyToDeliver,validMarketStage } from './marketApp.ts';
import { coherent as sentinelCoherent,extras as sentinelExtras,revisions as sentinelRevisions,validSentinel } from './sentinel.ts';
import { evidenceReady,optional,revisions as dataRevisions,validData } from './dataScience.ts';
import { editable,softwareReady,validSoftware } from './software.ts';
import { dentalCoherent,toolStages,validDental } from './dental.ts';
import { nutritionCoherent,validNutrition } from './nutrition.ts';
import { coordinated,reviews,validNursing } from './nursing.ts';
import { projects,validSocial } from './social.ts';
import { activities,archive,coherentLesson,minutes,moments,resourceCost,resources,themes,works } from './education.ts';
import { routes,terms,markets,measures,investments,routeTotals,revisionSteps } from './trade.ts';
import { observations,type Design } from './graphic.ts';
import { functionalChain,type SignalActivity,type ModuleBoard } from './electronics.ts';
import type { River } from './riverUi.ts';
import type { Mining } from './miningUi.ts';
import { deals,months,selectedProjects,swot } from './management.ts';
import { campaignResults,options,profiles,programs } from './marketing.ts';
import { adequateTrials, type Levels, type Mechanics } from './mechanics.ts';
import type { Save } from './state.ts';
import type { Node, Person, Character } from './derecho.ts';
import type { Target } from './floor.ts';
import { documents, endings, getNode, missions, sharedCharacter } from './derecho.ts';
import { nodeForTarget, targets } from './floor.ts';
import { collect } from './state.ts';
import { designEnding, planDifferences, presentationFeedback, validLayout } from './architecture.ts';
import { reviewPlan, type ReviewPlan } from './civilPlan.ts';
import { productionModel, type Production } from './production.ts';

export type Item={id:string;name:string;kind:string;description?:string;pickup?:string;body:string;node?:string;actionLabel?:string;topic?:string;feedback?:string;alternateTopics?:string[];contains?:string[];event?:string;icon?:'folder'|'document'|'letter'|'key'};
export type Mission={id:string;chapter:string;title:string;description:string;objective:string;objectiveByFlag?:Record<string,string>;npc?:Person;items?:string[];inspections?:string[];after?:string[];event?:string;notice?:string;completion?:string};
export type Setting='clinic'|'technology'|'newsroom'|'counseling'|'corporate'|'economics'|'architecture'|'civil'|'industrial'|'mechanical'|'signals'|'terra'|'mining'|'aurora'|'prisma'|'graphic'|'trade'|'school'|'community'|'nutrition'|'dental'|'logistics'|'hotel';
export type Household={mission:string;income:number;rows:{name:string;before:number;after:number}[]};
export type Policy={mission:string;limit:number;step:number;programs:{id:string;name:string;sector:string;max:number;benefit:string;limit:string}[];strategies:{programs:string[];required:string[];balanced?:boolean}[]};
export type Calculation={mission:string;revenue:number;observed:number;expenses:number;completeFlag:string};
export type PhotoGallery={mission:string;title:string;compare?:boolean;award:string;requiredFlag?:string;style?:'notebook'|'records'|'series'|'mechanical'|'signals';photos:{id:string;title:string;body:string;values?:number[]}[]};
type EvidenceBoard={feedback?:boolean;mission:string;topics:Record<string,string>;requires?:string[];completeFlag:string;title?:string;prompt?:string;reviewNode?:string;headlines?:{id:string;title:string;reaction:string}[];headlineCorrect?:string;headlineFlag?:string};
export type SystemDiagram={mission:string;title:string;prompt:string;completeFlag:string;actionLabel?:string;components:{id:string;title:string;body:string}[];connections:{from:string;to:string}[];related:string[]};
type Decision={label:string;reply:string;next?:string;event?:string;flags?:string[];conclude?:boolean;items?:string[];architecture?:{strategy:string;reason:string}};
type Dialogue=Omit<Node,'when'|'choices'> & {mission:string;choices:Decision[]};
type Outcome={any?:string[];id:string;title:string;body:string;flags?:string[]};
export type Story={
  id:string;title:string;profession?:string;city:string;intro:string;scenario:{street:string;office:string;theme?:Setting;startInside?:boolean;roomNames?:Record<string,string>;interviewAfter?:string;targets:Target[]};
  diagram?:SystemDiagram;
  economics?:{household:Household;policy:Policy};
  architecture?:{plans:string;design:string;award:string};
  planning?:ReviewPlan;
  process?:Production;
  mechanics?:Mechanics;
  electronics?:SignalActivity;
  mining?:Mining;
  management?:boolean;
  marketing?:boolean;
  graphic?:boolean;
  trade?:boolean;
  tourism?:boolean;
  digital?:boolean;
  logistics?:boolean;
  balance?:boolean;
  enterprise?:boolean;
  gastronomy?:boolean;
  care?:boolean;
  energy?:boolean;
  aurora?:boolean;
  automation?:boolean;
  webDesign?:boolean;
  support?:boolean;
  cloud?:boolean;
  marketApp?:boolean;
  sentinel?:boolean;
  dataScience?:boolean;
  software?:boolean;
  dental?:boolean;
  nutrition?:boolean;
  nursing?:boolean;
  social?:boolean;
  education?:boolean;
  river?:River;
  gallery?:PhotoGallery;
  calculation?:Calculation;
  presentation?:{opening:string[];epilogue:{title:string;body?:string;file?:boolean;speaker?:Person;art?:'city-sketch'|'archive-photo'|'exhibition'|'electric-vehicle'}[];reflection:{title:string;body:string;questions:string[]};edition?:{ending:string;title:string;body:string}};
  board?:EvidenceBoard;
  chapters:{id:string;title:string}[];characters:Record<string,Character>;guest:Person;
  missions:Mission[];items:Item[];dialogues:Dialogue[];endings:Outcome[];
};
export interface Campaign{
  tourism?:boolean;
  digital?:boolean;
  logistics?:boolean;
  balance?:boolean;
  submitTourism?(save:Save,stage:string,values:string[]):Save;
  submitDigital?(save:Save,stage:string,values:string[]):Save;
  submitLogistics?(save:Save,stage:string,values:string[]):Save;
  submitBalance?(save:Save,stage:string,values:string[]):Save;
  enterprise?:boolean;
  submitEnterprise?(save:Save,stage:string,values:string[]):Save;
  gastronomy?:boolean;
  submitGastro?(save:Save,stage:string,values:string[]):Save;
  care?:boolean;
  submitCare?(save:Save,stage:string,values:string[]):Save;
  energy?:boolean;
  submitEnergy?(save:Save,stage:string,values:string[]):Save;
  aurora?:boolean;
  submitAurora?(save:Save,stage:string,values:string[]):Save;
  automation?:boolean;
  submitAutomation?(save:Save,stage:string,values:string[]):Save;
  webDesign?:boolean;
  submitWeb?(save:Save,stage:string,values:string[]):Save;
  support?:boolean;
  submitSupport?(save:Save,stage:string,values:string[]):Save;
  cloud?:boolean;
  submitCloud?(save:Save,stage:string,values:string[]):Save;
  marketApp?:boolean;
  submitMarket?(save:Save,stage:string,values:string[]):Save;
  sentinel?:boolean;
  submitSentinel?(save:Save,stage:string,values:string[]):Save;
  dataScience?:boolean;
  submitDataScience?(save:Save,stage:string,values:string[]):Save;
  software?:boolean;
  submitSoftware?(save:Save,stage:string,values:string[]):Save;
  dental?:boolean;
  submitDental?(save:Save,stage:string,values:string[]):Save;
  nutrition?:boolean;
  submitNutrition?(save:Save,stage:string,values:string[]):Save;
  nursing?:boolean;
  submitNursing?(save:Save,stage:string,values:string[]):Save;
  social?:boolean;
  submitSocial?(save:Save,stage:string,values:string[]):Save;
  submitEducation?(save:Save,stage:string,values:string[]):Save;
  submitTrade?(save:Save,stage:string,values:string[]):Save;
  submitGraphic?(save:Save,stage:string,design:Design):Save;
  id:string;title:string;city:string;intro:string;maps:Omit<Story['scenario'],'targets'>;guest:Person;targets:Target[];items:Item[];
  presentation?:Story['presentation'];
  board?:Story['board'];
  profession?:string;
  diagram?:SystemDiagram;
  gallery?:PhotoGallery;
  submitGallery?(save:Save,reviewed:string[]):Save;
  economics?:Story['economics'];
  architecture?:Story['architecture'];
  planning?:ReviewPlan;
  submitReviewPlan?(save:Save,stages:Record<string,number>):Save;
  process?:Production;
  mechanics?:Mechanics;
  electronics?:SignalActivity;
  submitElectronics?(save:Save,stage:string,data:string[]|ModuleBoard|number[]):Save;
  river?:River;
  submitRiver?(save:Save,stage:string,values:string[]):Save;
  mining?:Mining;
  submitMining?(save:Save,stage:string,values:string[]):Save;
  management?:boolean;
  submitManagement?(save:Save,stage:string,values:string[]):Save;
  marketing?:boolean;
  graphic?:boolean;
  trade?:boolean;
  education?:boolean;
  submitGraphic?(save:Save,stage:string,design:Design):Save;
  submitMarketing?(save:Save,stage:string,values:string[]):Save;
  submitMechanical?(save:Save,activity:string,values:string[] | Levels[]):Save;
  submitProcess?(save:Save,choice:string):Save;
  submitImprovements?(save:Save,ids:string[],revise?:boolean):Save;
  architectureArt?:typeof import('./architectureArt.ts').architectureArt;
  submitPlans?(save:Save,selected:string[]):Save;
  submitDesign?(save:Save,cells:string[]):Save;
  submitHousehold?(save:Save,expenses:number,balance:number):Save;
  submitPolicy?(save:Save,allocations:Record<string,number>):Save;
  calculation?:Calculation;
  submitCalculation?(save:Save,revenue:number,result:number):Save;
  submitDiagram?(save:Save,reviewed:string[],selected:string[]):Save;
  inspect?(save:Save,id:string):Save;
  submit?(save:Save,links:Record<string,string>):Save;
  character(id:Person):Character;
  interviewOpen(save:Save):boolean;
  mission(save:Save):Mission|undefined;
  journal(save:Save):{mission:Mission;status:'completed'|'active'|'locked'}[];
  chapter(save:Save):string;
  objective(save:Save):string;
  active(target:Target,save:Save):boolean;
  targetNode(target:Target,save:Save):string|undefined;
  node(id:string,save:Save):Node|undefined;
  take(save:Save,id:string):Save;
  ending(id:string):[string,string];
  strategy(save:Save):string|undefined;
}
export function makeCampaign(story:Story):Campaign{
  const mission=(s:Save)=>story.missions[s.mission];
  const chapter=(s:Save)=>story.chapters.find(c=>c.id===(mission(s)??story.missions.at(-1))?.chapter)?.title??story.title;
  function progress(s:Save,event?:string):Save{
    const m=mission(s);
    if(!m||(m.event&&m.event!==event)||!(m.items??[]).every(id=>s.evidence.includes(id)))return s;
    if(!(m.after??[]).every(id=>story.missions.slice(0,s.mission).some(previous=>previous.id===id)))return s;
    return {...s,mission:s.mission+1};
  }
  return {
    board:story.board,presentation:story.presentation,profession:story.profession,diagram:story.diagram,gallery:story.gallery,calculation:story.calculation,economics:story.economics,architecture:story.architecture,planning:story.planning,process:story.process,mechanics:story.mechanics,electronics:story.electronics ,river:story.river,mining:story.mining,management:story.management,marketing:story.marketing,graphic:story.graphic,trade:story.trade,education:story.education,
    social:story.social,nursing:story.nursing,nutrition:story.nutrition,dental:story.dental,
    tourism:story.tourism,
    submitTourism(s,stage,values){
      const current=mission(s)?.id,stored=s.tourismChoices??{};
      const revise=!!s.ending&&tourismRevisions.includes(stage);
      const side=!s.ending&&(tourismExtras.includes(stage)||!!stored[stage]);
      if(!story.tourism||(!revise&&!side&&current!==stage)||!validTourism(stage,values,stored))return s;
      if(!revise&&stage!==current&&JSON.stringify(stored[stage])===JSON.stringify(values))return s;
      const tourismChoices={...stored,[stage]:values};
      if(stage==='reservas'&&stored.reservas&&JSON.stringify(stored.reservas)!==JSON.stringify(values)){
        tourismChoices.historialReservas=[...(stored.historialReservas??[]).slice(-4),stored.reservas.join('|')];
      }
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(tourismReady(tourismChoices))flags.push('verificado');
      const next={...s,tourismChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      return current===stage?progress(next,stage):next;
    },
    digital:story.digital,
    submitDigital(s,stage,values){
      const current=mission(s)?.id,stored=s.digitalChoices??{};
      const revise=!!s.ending&&digitalRevisions.includes(stage);
      const side=!s.ending&&(digitalExtras.includes(stage)||!!stored[stage]);
      if(!story.digital||(!revise&&!side&&current!==stage)||!validDigital(stage,values,stored))return s;
      if(!revise&&stage!==current&&JSON.stringify(stored[stage])===JSON.stringify(values))return s;
      const digitalChoices={...stored,[stage]:values};
      if(stored.lanzamiento&&['campana','optimizacion','mensaje','video','pagina','audiencia'].includes(stage)){
        const {anterior,...baseline}=stored;
        digitalChoices.anterior=[JSON.stringify(baseline)];
      }
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(digitalReady(digitalChoices))flags.push('verificado');
      const next={...s,digitalChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      return current===stage?progress(next,stage):next;
    },
    logistics:story.logistics,
    submitLogistics(s,stage,values){
      const current=mission(s)?.id,stored=s.logisticsChoices??{};
      const revise=!!s.ending&&logisticsRevisions.includes(stage);
      const side=!s.ending&&(logisticsExtras.includes(stage)||!!stored[stage]);
      if(!story.logistics||(!revise&&!side&&current!==stage)||!validLogistics(stage,values,stored))return s;
      if(!revise&&stage!==current&&JSON.stringify(stored[stage])===JSON.stringify(values))return s;
      const logisticsChoices={...stored,[stage]:values};
      if((stage==='rutas'||stage==='flota')&&stored.jornada){
        const archived=JSON.stringify({routes:stored.rutas,fleet:stored.flota,returns:stored.devoluciones,extraDays:[stored.jornada2,stored.jornada3]});
        logisticsChoices.historial=[...(stored.historial??[]).slice(-3),archived];
      }
      let revisionStage='decision';
      if(stage==='rutas'||stage==='flota'){
        delete logisticsChoices.resultados;
        delete logisticsChoices.devoluciones;
        delete logisticsChoices.jornada;
        delete logisticsChoices.jornada2;
        delete logisticsChoices.jornada3;
        revisionStage=stage==='rutas'?'flota':'jornada';
      }
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(logisticsReady(logisticsChoices))flags.push('verificado');
      const next={...s,logisticsChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||current!==stage&&['rutas','flota'].includes(stage)&&!!stored.jornada){
        return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===revisionStage)};
      }
      return current===stage?progress(next,stage):next;
    },
    balance:story.balance,
    submitBalance(s,stage,values){
      const current=mission(s)?.id,stored=s.balanceChoices??{};
      const revise=(s.ending==='pendiente'||s.ending==='mentir')&&balanceRevisions.includes(stage);
      const side=!s.ending&&(balanceExtras.includes(stage)||!!stored[stage]);
      if(!story.balance||(!revise&&!side&&current!==stage)||!validBalance(stage,values,stored))return s;
      const balanceChoices={...stored,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(balanceReady(balanceChoices))flags.push('verificado');
      const next={...s,balanceChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      return current===stage?progress(next,stage):next;
    },
    enterprise:story.enterprise,
    submitEnterprise(s,stage,values){
      const current=mission(s)?.id,stored=s.enterpriseChoices??{};
      const revise=(s.ending==='construccion'||s.ending==='sin-preparacion')&&enterpriseRevisions.includes(stage);
      const side=!s.ending&&(enterpriseExtras.includes(stage)||!!stored[stage]);
      if(!story.enterprise||(!revise&&!side&&current!==stage)||!validEnterprise(stage,values))return s;
      const enterpriseChoices={...stored,[stage]:values};
      if(enterpriseChoices.presupuesto&&enterpriseSum(enterpriseChoices.presupuesto.map(Number))+supplierCost(enterpriseChoices.proveedores??[])>10000)return s;
      const repeat=['precio','proveedores','equipo','presupuesto'].includes(stage)&&!!stored.semana;
      if(repeat)delete enterpriseChoices.semana;
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(enterpriseReady(enterpriseChoices))flags.push('verificado');
      const next={...s,enterpriseChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||repeat&&current!=='semana')return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(repeat?'semana':'decision'))};
      return current===stage?progress(next,stage):next;
    },
    gastronomy:story.gastronomy,
    submitGastro(s,stage,values){
      const current=mission(s)?.id,stored=s.gastroChoices??{};
      const revise=(s.ending==='comenzando'||s.ending==='sin-historia')&&gastroRevisions.includes(stage);
      const side=!s.ending&&(gastroExtras.includes(stage)||!!stored[stage]);
      if(!story.gastronomy||(!revise&&!side&&current!==stage)||!validGastro(stage,values,stored))return s;
      const gastroChoices={...stored,[stage]:values};
      if(stage==='pedidos')for(const id of values){
        const key='pedido-'+id;
        if((id==='3'||id==='4')&&!gastroChoices[key])gastroChoices[key]=stored.creacion??[];
      }
      const represent=['creacion','emplatado','costos','menu'].includes(stage)&&!!stored.festival;
      if(represent)delete gastroChoices.festival;
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(gastroReady(gastroChoices))flags.push('verificado');
      const next={...s,gastroChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||represent&&current!=='festival')return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(represent?'festival':'decision'))};
      return current===stage?progress(next,stage):next;
    },
    care:story.care,
    submitCare(s,stage,values){
      const current=mission(s)?.id,stored=s.careChoices??{};
      const revise=(s.ending==='continua'||s.ending==='perdieron')&&careRevisions.includes(stage);
      const side=!s.ending&&(careExtras.includes(stage)||!!stored[stage]);
      if(!story.care||(!revise&&!side&&current!==stage)||!validCare(stage,values,stored))return s;
      const careChoices={...stored,[stage]:values};
      const retest=(stage==='turno'||stage==='habitacion')&&!!stored.relevo;
      if(retest)delete careChoices.relevo;
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(stage==='atencion'&&values.every(value=>value!=='2')){
        const pending=flags.indexOf('escucha-pendiente');
        if(pending>=0)flags.splice(pending,1);
      }
      if(careReady(careChoices)&&!flags.includes('escucha-pendiente'))flags.push('verificado');
      const next={...s,careChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||retest&&current!=='relevo')return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(retest?'relevo':'decision'))};
      return current===stage?progress(next,stage):next;
    },
    energy:story.energy,
    submitEnergy(s,stage,values){
      const current=mission(s)?.id,stored=s.energyChoices??{};
      const revise=(s.ending==='transformacion'||s.ending==='incompleta')&&energyRevisions.includes(stage);
      const side=!s.ending&&(energyExtras.includes(stage)||!!stored[stage]);
      if(!story.energy||(!revise&&!side&&current!==stage)||!energyValid(stage,values))return s;
      const energyChoices={...stored,[stage]:values};
      const retest=['red','presupuesto'].includes(stage)&&!!stored.pruebas;
      if(retest){delete energyChoices.pruebas;delete energyChoices.monitoreo;}
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(energyReady(energyChoices))flags.push('verificado');
      const next={...s,energyChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||retest&&current!=='pruebas')return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(retest?'pruebas':'decision'))};
      return current===stage?progress(next,stage):next;
    },
    aurora:story.aurora,
    submitAurora(s,stage,values){
      const current=mission(s)?.id,stored=s.auroraChoices??{};
      const revise=(s.ending==='evolucion'||s.ending==='temprano')&&auroraRevisions.includes(stage);
      const side=!s.ending&&(auroraExtras.includes(stage)||!!stored[stage]);
      if(!story.aurora||(!revise&&!side&&current!==stage)||!validAurora(stage,values))return s;
      const auroraChoices={...stored,[stage]:values};
      const retest=stage==='diseno'&&!!stored.pruebas;
      if(retest)delete auroraChoices.pruebas;
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(auroraReady(auroraChoices))flags.push('verificado');
      const next={...s,auroraChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||retest&&current!=='pruebas')return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(retest?'pruebas':'decision'))};
      return current===stage?progress(next,stage):next;
    },
    automation:story.automation,
    submitAutomation(s,stage,values){
      const current=mission(s)?.id,stored=s.automationChoices??{};
      const revise=(s.ending==='desarrollo'||s.ending==='antiguos')&&autoRevisions.includes(stage);
      const side=!s.ending&&(autoExtras.includes(stage)||!!stored[stage]);
      if(!story.automation||(!revise&&!side&&current!==stage)||!automationValid(stage,values,stored))return s;
      const automationChoices={...stored,[stage]:values};
      const retest=['reglas','fabrica'].includes(stage)&&!!stored.produccion;
      if(retest){delete automationChoices.produccion;delete automationChoices.monitoreo;}
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(automationReady(automationChoices))flags.push('verificado');
      const next={...s,automationChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||retest&&current!=='produccion'){
        return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(retest?'produccion':'decision'))};
      }
      return current===stage?progress(next,stage):next;
    },
    webDesign:story.webDesign,
    submitWeb(s,stage,values){
      const current=mission(s)?.id,stored=s.webChoices??{};
      const revise=(s.ending==='evolucion'||s.ending==='atractiva')&&webRevisions.includes(stage);
      const side=!s.ending&&(webExtras.includes(stage)||!!stored[stage]);
      if(!story.webDesign||(!revise&&!side&&current!==stage)||!validWeb(stage,values,stored))return s;
      const webChoices={...stored,[stage]:values};
      const retest=['wireframe','html','css','responsive','javascript','accesibilidad','sitio'].includes(stage)&&!!stored.pruebas;
      if(retest)delete webChoices.pruebas;
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(webReady(webChoices))flags.push('verificado');
      const next={...s,webChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||retest&&current==='decision'){
        return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===(retest?'pruebas':'decision'))};
      }
      return current===stage?progress(next,stage):next;
    },
    support:story.support,
    submitSupport(s,stage,values){
      const current=mission(s)?.id,stored=s.supportChoices??{};
      const revise=(s.ending==='pendientes'||s.ending==='regresaron')&&supportRevisions.includes(stage);
      const side=!s.ending&&(supportExtras.includes(stage)||!!stored[stage]);
      if(!story.support||(!revise&&!side&&current!==stage)||!supportValid(stage,values,stored))return s;
      const supportChoices={...stored,[stage]:values};
      if(stage==='web'||stage==='impresora'){
        if(supportChoices.tickets)supportChoices.tickets=supportChoices.tickets.map((state,i)=>i<8&&!ticketStateAllowed(i,state,supportChoices)?'En revisión':state);
        if(!supportValid('informes',supportChoices.informes??[],supportChoices))delete supportChoices.informes;
      }
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(supportReady(supportChoices))flags.push('verificado');
      const next={...s,supportChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise){
        const target=stage==='web'||stage==='impresora'?'tickets':'decision';
        return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===target)};
      }
      return current===stage?progress(next,stage):next;
    },
    cloud:story.cloud,
    submitCloud(s,stage,values){
      const current=mission(s)?.id,stored=s.cloudChoices??{};
      const revise=(s.ending==='transformacion'||s.ending==='desaparecieron')&&cloudRevisions.includes(stage);
      const side=!s.ending&&(cloudExtras.includes(stage)||!!stored[stage]);
      if(!story.cloud||(!revise&&!side&&current!==stage)||!validCloud(stage,values,stored))return s;
      const cloudChoices={...stored,[stage]:values};
      if(stage==='centro'&&values.join(',')!==stored.centro?.join(',')){
        delete cloudChoices.carga;delete cloudChoices.disponibilidad;delete cloudChoices.ciudad;
      }
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revise||flag!=='responsable'));
      if(cloudReady(cloudChoices))flags.push('verificado');
      const next={...s,cloudChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise||stage==='centro'&&current!==stage&&!cloudChoices.ciudad&&stored.carga){
        const target=stage==='centro'?'carga':'decision';
        return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id===target)};
      }
      return current===stage?progress(next,stage):next;
    },
    marketApp:story.marketApp,
    submitMarket(s,stage,values){
      const current=mission(s)?.id,stored=s.marketChoices??{};
      const revising=(s.ending==='mejorar'||s.ending==='detenido')&&marketRevisions.includes(stage);
      const side=!s.ending&&(marketExtras.includes(stage)||!!stored[stage]);
      if(!story.marketApp||(!revising&&!side&&current!==stage)||!validMarketStage(stage,values,stored))return s;
      if(stage==='aplicacion'&&(!s.market?.products.some(p=>!['A','B','C'].includes(p.id))||!s.market.orders.some(o=>o.state==='Entregado')))return s;
      const marketChoices={...stored,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='verificado'&&(!revising||flag!=='responsable'));
      if(readyToDeliver(marketChoices))flags.push('verificado');
      const next={...s,marketChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revising){
        const target=stage==='codigo'||stage==='depurar'?'pruebas':'decision';
        const index=story.missions.findIndex(m=>m.id===target);
        return {...next,ending:undefined,mission:index};
      }
      return current===stage?progress(next,stage):next;
    },
    sentinel:story.sentinel,
    submitSentinel(s,stage,values){
      const current=mission(s)?.id,stored=s.sentinelChoices??{};
      const revise=(s.ending==='continua'||s.ending==='falsa')&&sentinelRevisions.includes(stage);
      const side=!s.ending&&(sentinelExtras.includes(stage)||!!stored[stage]);
      if(!story.sentinel||(!revise&&!side&&current!==stage)||!validSentinel(stage,values))return s;
      const sentinelChoices={...stored,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='coherente'&&(!revise||flag!=='responsable'));
      if(sentinelCoherent(sentinelChoices,!flags.includes('atribucion-apresurada')))flags.push('coherente');
      const next={...s,sentinelChoices,flags,evidence:[...new Set([...s.evidence,stage])]};
      if(revise)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      return current===stage?progress(next,stage):next;
    },
    dataScience:story.dataScience,
    submitDataScience(s,stage,values){
      const current=mission(s)?.id,stored=s.dataChoices??{};
      const revise=(s.ending==='hipotesis'||s.ending==='equivocada')&&dataRevisions.includes(stage);
      const side=!s.ending&&(optional.includes(stage)||!!stored[stage]);
      if(!story.dataScience||(!revise&&!side&&current!==stage)||!validData(stage,values))return s;
      const dataChoices={...stored,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='evidencia'&&(!revise||flag!=='prudente'));
      if(evidenceReady(dataChoices,!flags.includes('causa-apresurada')))flags.push('evidencia');
      const next={...s,dataChoices,flags};
      if(revise)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      if(current!==stage)return next;
      return progress({...next,evidence:[...new Set([...s.evidence,stage])]},stage);
    },
    software:story.software,
    submitSoftware(s,stage,values){
      const current=mission(s)?.id;
      const stored=s.softwareChoices??{};
      const editing=current==='pruebas'&&editable.includes(stage)&&!!stored[stage];
      if(!story.software||(current!==stage&&!editing)||!validSoftware(stage,values,stored))return s;
      const softwareChoices={...stored,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='listo');
      if(stage==='kanban'&&softwareReady(softwareChoices))flags.push('listo');
      if(editing)return {...s,softwareChoices,flags};
      return progress({...s,softwareChoices,flags,evidence:[...new Set([...s.evidence,stage])]},stage);
    },
    submitDental(s,stage,values){
      const current=mission(s)?.id;
      const stored=s.dentalChoices??{};
      const revising=(s.ending==='transformacion'||s.ending==='espera')&&toolStages.includes(stage);
      const side=!s.ending&&toolStages.includes(stage)&&(!!stored[stage]||['instrumental','observaciones','presupuesto'].includes(stage));
      if(!story.dental||(!revising&&!side&&current!==stage)||!validDental(stage,values))return s;
      const award:Record<string,string>={anatomia:'atlas',instrumental:'instrumental',archivo:'proyecto',odontograma:'registro',observaciones:'observaciones',prevencion:'material'};
      const dentalChoices={...stored,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='coherente'&&(!revising||flag!=='responsable'));
      if(dentalCoherent(dentalChoices,!flags.includes('requiere-escucha')))flags.push('coherente');
      const next={...s,dentalChoices,flags,evidence:award[stage]?[...new Set([...s.evidence,award[stage]])]:s.evidence};
      if(revising)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      return current===stage?progress(next,stage):next;
    },
    submitNutrition(s,stage,values){
      if(!story.nutrition||mission(s)?.id!==stage||!validNutrition(stage,values))return s;
      const award:Record<string,string>={etiquetas:'interpretacion',canasta:'canasta'};
      const nutritionChoices={...s.nutritionChoices,[stage]:values};
      const flags=stage==='recursos'&&nutritionCoherent(nutritionChoices)?[...new Set([...(s.flags??[]),'coherente'])]:s.flags;
      return progress({...s,nutritionChoices,flags,evidence:award[stage]?[...new Set([...s.evidence,award[stage]])]:s.evidence},stage);
    },
    submitNursing(s,stage,values){
      const revising=s.ending==='mejorar'&&reviews.includes(stage);
      if(!story.nursing||(!revising&&mission(s)?.id!==stage)||!validNursing(stage,values))return s;
      const award:Record<string,string>={valoracion:'valoracion',registros:'pendientes',plan:'plan',comunicacion:'relevo'};
      const nursingChoices={...s.nursingChoices,[stage]:values};
      const flags=(s.flags??[]).filter(flag=>flag!=='coordinado'&&(!revising||flag!=='responsable'));
      if(coordinated(nursingChoices,!flags.includes('requiere-apoyo')))flags.push('coordinado');
      const next={...s,nursingChoices,flags,evidence:award[stage]?[...new Set([...s.evidence,award[stage]])]:s.evidence};
      if(revising)return {...next,ending:undefined,mission:story.missions.findIndex(m=>m.id==='decision')};
      return progress(next,stage);
    },
    submitSocial(s,stage,values){
      const stored=s.socialChoices??{};
      if(!story.social||mission(s)?.id!==stage||!validSocial(stage,values,stored))return s;
      const award:Record<string,string>={archivo:'propuesta',mapa:'mapa',diagnostico:'diagnostico'};
      const project=projects.find(p=>p.name===stored.proyecto?.[0]);
      const supported=stage==='evaluacion'&&values[1]===project?.outcome&&stored.presupuesto?.includes('Seguimiento y evaluación')&&
        stored.presupuesto.some(name=>['Accesibilidad y transporte comunitario','Coordinación institucional'].includes(name))&&
        stored.entrevista?.[1]!=='2'&&stored.asamblea?.every(answer=>answer!=='2');
      return progress({...s,socialChoices:{...stored,[stage]:values},
        evidence:award[stage]?[...new Set([...s.evidence,award[stage]])]:s.evidence,
        flags:supported?[...new Set([...(s.flags??[]),'seguimiento'])]:s.flags},stage);
    },
    submitEducation(s,stage,values){
      if(!story.education||mission(s)?.id!==stage)return s;
      let award:string|undefined;
      if(stage==='archivo'){
        if(values.length!==archive.length||!archive.every(item=>values.includes(item)))return s;
        award='cuaderno';
      }else if(stage==='plan'){
        if(values.length!==activities.length+2||minutes(values)>45||!moments.every(moment=>values.includes(moment))||
          !themes.some(([name,goal])=>values[0]===name&&values.at(-1)===goal)||
          values.slice(1,-1).some(v=>v!=='Sin incluir'&&!moments.includes(v)))return s;
      }else if(stage==='clase'){
        if(values.length!==3||values.some(v=>!['0','1','2'].includes(v)))return s;
      }else if(stage==='pizarra'){
        if(values.length!==1||values[0]!=='aplicado')return s;
      }else if(stage==='aula'){
        if(values.length<7||values.some(v=>!v))return s;
      }else if(stage==='evaluacion'){
        if(values.length!==works.length*2||values.some(v=>!v||v==='Elegir'))return s;
        award='evaluacion';
      }else if(stage==='recursos'){
        if(new Set(values).size!==values.length||values.some(v=>!resources.some(([name])=>name===v))||resourceCost(values)>100)return s;
      }else return s;
      const educationChoices={...s.educationChoices,[stage]:values};
      const flags=new Set(s.flags);
      if(stage==='recursos'){
        const data=educationChoices;
        const specific=works.filter((work,i)=>data.evaluacion?.[i*2+1]===work[2]).length;
        if(coherentLesson(data.plan??[])&&data.clase?.filter(v=>v!=='2').length>=2&&
          data.aula?.[3]==='Pasillos despejados'&&data.aula.length>=8&&specific>=3&&
          values.includes('Evaluación y seguimiento')&&values.some(v=>['Recursos de accesibilidad','Acompañamiento educativo'].includes(v)))
          flags.add('coherente');
      }
      return progress({...s,educationChoices,flags:[...flags],evidence:award?[...new Set([...s.evidence,award])]:s.evidence},stage);
    },

    submitTrade(s,stage,values){
      const revising=s.ending==='pendiente'&&story.trade;
      if(!story.trade||(revising?!revisionSteps.includes(stage):mission(s)?.id!==stage))return s;
      const flags=new Set(s.flags);
      let award:string|undefined;
      if(stage==='documentos'){
        if(values.join('|')!=='100|10|Lista de empaque')return s;
        award='inconsistencias';
      }else if(stage==='condiciones'){
        if(values.length!==terms.length||!terms.every(([term])=>values.includes(term)))return s;
      }else if(stage==='mercados'){
        if(values.length!==2||!markets.some(([name])=>name===values[0])||!['Capacidad de adaptación','Costo logístico','Demanda y competencia'].includes(values[1]))return s;
        award='mercado';
      }else if(stage==='ruta'){
        if(values.length!==1||!routes.some(r=>r.id===values[0]))return s;
      }else if(stage==='calculos'){
        if(values.length!==routeTotals.length||routeTotals.some((value,i)=>value!==values[i]))return s;
      }else if(stage==='ajuste'){
        if(values.length!==2||!['Explicar el retraso y la ruta','Proponer entrega parcial o extensión'].includes(values[0])||
          !['Calendario y responsabilidades','Acordar costos de entregas divididas'].includes(values[1]))return s;
        flags.add('transparencia');flags.add('acuerdo');
      }else if(stage==='riesgos'){
        if(values.length<13||values.slice(0,12).some((value,i)=>!(i%2?['Bajo','Medio','Alto']:['Baja','Media','Alta']).includes(value)))return s;
        if(values.slice(12).some(value=>!measures.includes(value))||new Set(values.slice(12)).size!==values.length-12)return s;
        award='riesgos';
      }else if(stage==='presupuesto'){
        const selected=investments.filter(([title])=>values.includes(title));
        if(selected.length!==values.length||selected.reduce((sum,[,cost])=>sum+cost,0)>100)return s;
      }else return s;
      const next={...s,tradeChoices:{...s.tradeChoices,[stage]:values},flags:[...flags],
        evidence:award?[...new Set([...s.evidence,award])]:s.evidence};
      if(revising&&stage==='presupuesto')return {...next,ending:undefined,flags:next.flags.filter(flag=>flag!=='responsable'&&flag!=='fundamentado'),mission:story.missions.findIndex(m=>m.id==='decision')};
      return revising?next:progress(next,stage);
    },
    submitGraphic(s,stage,design){
      const revision=['obra','mensaje'].includes(s.ending??'');
      if(!story.graphic||(revision?!['color','tipo','logo','cartel','formatos','manual','presentacion'].includes(stage):mission(s)?.id!==stage))return s;
      if(stage==='color'&&(!design.palette||design.palette.length<3||design.palette.length>5))return s;
      if(stage==='tipo'&&design.type?.length!==7)return s;
      if(stage==='logo'&&!design.logo?.length)return s;
      if(stage==='formatos'&&Object.values(design.formats??{}).filter(layers=>layers.length>0).length<2)return s;
      const award=stage==='archivo'?'original':stage==='manual'?'guia':undefined;
      const flags=new Set(s.flags);
      if(stage==='presentacion'||stage==='ciudad'){
        flags.delete('claridad');
        if(observations(design).length===0&&s.evidence.includes('original'))flags.add('claridad');
      }
      const next={...s,graphicDesign:design,flags:[...flags],evidence:award?[...new Set([...s.evidence,award])]:s.evidence};
      if(revision&&stage==='presentacion'){
        flags.delete('responsable');
        return {...next,flags:[...flags],ending:undefined,mission:story.missions.findIndex(m=>m.id==='reunion')};
      }
      return revision?next:progress(next,stage);
    },

    submitMarketing(s,stage,values){
      const stages=['estrategia','marca','anuncio','presupuesto','resultados'];
      const revision=s.ending==='descubrir';
      if(!story.marketing||(revision?!stages.includes(stage):mission(s)?.id!==stage))return s;
      const flags=new Set(s.flags??[]);
      const has=(choices:string[],i:number)=>choices.includes(values[i]);
      let next=s;
      if(stage==='embudo'){
        const expected=[4,1.2,166.67,9600];
        if(values.length!==5||expected.some((n,i)=>!values[i]?.trim()||!Number.isFinite(Number(values[i]))||Math.abs(Number(values[i])-n)>.011)||
          !has(['Las vistas prueban el éxito','Hubo visibilidad, pero poca conversión','Las vistas equivalen a compras'],4))return s;
        if(values[4]==='Hubo visibilidad, pero poca conversión')flags.add('metricas-leidas');
        next={...s,evidence:[...s.evidence,'analisis']};
      }else if(stage==='perfiles'){
        if(values.length!==profiles.length||!profiles.every(p=>values.includes(p.name)))return s;
        next={...s,evidence:[...s.evidence,'consumidores']};
      }else if(stage==='estrategia'){
        if(values.length!==5||!has(profiles.map(p=>p.name),0)||![options.feature,options.price,options.channel,options.promotion].every((o,i)=>has(o,i+1)))return s;
        next={...s,mix:values};
      }else if(stage==='marca'){
        if(values.length!==6||!values[0].trim()||values[0].length>24||!values[5].trim()||values[5].length>60||
          ![options.logo,options.color,options.color,options.font].every((o,i)=>has(o,i+1)))return s;
        next={...s,brand:values};
      }else if(stage==='anuncio'){
        if(values.length!==4||![options.image,options.message,options.action,options.format].every((o,i)=>has(o,i)))return s;
        next={...s,ad:values};
      }else if(stage==='presupuesto'){
        const selected=programs.filter(([id])=>values.includes(id));
        if(selected.length!==values.length||selected.reduce((sum,[,,cost])=>sum+cost,0)>100)return s;
        next={...s,marketingBudget:values};
      }else if(stage==='resultados'){
        flags.delete('coherente');
        flags.delete('responsable');
        if(campaignResults(s).coherent&&flags.has('metricas-leidas')&&s.evidence.includes('consumidores'))flags.add('coherente');
        if(revision)return {...s,flags:[...flags],ending:undefined,mission:story.missions.length-1};
      }else return s;
      next={...next,flags:[...flags]};
      return revision?next:progress(next,stage);
    },
    submitManagement(s,stage,values){
      const revision=s.ending==='oportunidad';
      if(!story.management||(revision?!['recursos','meses','negociacion'].includes(stage):mission(s)?.id!==stage))return s;
      let next=s;
      if(stage==='recursos'){
        const projects=selectedProjects(values);
        if(projects.length!==values.length||projects.reduce((sum,p)=>sum+p.cost,0)>100)return s;
        next={...s,managementProjects:values};
      }else if(stage==='meses'){
        if(values.length!==months.length||values.some(value=>!['0','1','2'].includes(value)))return s;
        next={...s,managementMonths:values.map(Number)};
      }else if(stage==='negociacion'){
        if(values.length!==2||!deals.some(([id])=>id===values[0])||!s.evidence.includes(values[1]))return s;
        next={...s,managementDeal:values[0],managementEvidence:values[1]};
        if(revision)return {...next,ending:undefined,flags:(s.flags??[]).filter(flag=>!['responsable','coherente','integral'].includes(flag)),mission:story.missions.length-1};
      }else{
        const award:Record<string,string>={organigrama:'diagnostico',historia:'historico',foda:'foda'};
        if(!award[stage]||(stage==='foda'&&(values.length!==swot.length||swot.some(([,key],i)=>values[i]!==key))))return s;
        next={...s,evidence:[...new Set([...s.evidence,award[stage]])]};
      }
      return revision?next:progress(next,stage);
    },
    submitMining(s,stage,values){
      const c=story.mining;
      const revision=s.ending==='apresurada';
      if(!c||(revision?!['presupuesto','simulador','plan'].includes(stage):mission(s)?.id!==stage))return s;
      let next=s;
      const flags=new Set(s.flags??[]);
      if(stage==='muestras'||stage==='mapa'){
        const expected=stage==='muestras'?c.samples.map((_,i)=>String(i)):c.sectors.map(sector=>sector.id);
        if(values.length!==expected.length||(stage==='muestras'?expected.some((id,i)=>values[i]!==id):expected.some(id=>!values.includes(id))))return s;
        const award=stage==='muestras'?'catalogo':'mapa-documento';
        next={...s,evidence:[...new Set([...s.evidence,award])]};
      }else if(stage==='presupuesto'){
        const programs=c.programs.filter(p=>values.includes(p.id));
        if(programs.length!==values.length||programs.reduce((sum,p)=>sum+p.cost,0)>c.limit)return s;
        next={...s,miningBudget:values};
      }else if(stage==='simulador'){
        const answer=values.at(-1);
        if(values.length!==c.scenarios.length+1||c.scenarios.some((scenario,i)=>values[i]!==String(scenario.income-scenario.cost))||
          !['comparar','optimista','garantia'].includes(answer??''))return s;
        flags.delete('comparacion');
        if(answer==='comparar')flags.add('comparacion');
      }else if(stage==='plan'){
        const protectedIds=['agua','ambiente','seguridad','comunidad','cierre'];
        if(values.length!==c.priorities.length||c.priorities.some((priority,i)=>!['primero','despues','pendiente'].includes(values[i])||
          (values[i]==='pendiente'&&protectedIds.includes(priority.id))))return s;
        const axes=new Set(c.priorities.filter((_,i)=>values[i]==='primero').map(p=>p.axis));
        flags.delete('plan-integral');
        if(axes.size===4&&['geologia','economia','ambiente','comunidad'].every(id=>s.miningBudget?.includes(id)))flags.add('plan-integral');
        next={...s,miningPlan:values};
        if(revision){
          flags.delete('estudiar');flags.delete('revisar');
          return {...next,flags:[...flags],ending:undefined,mission:story.missions.length-1};
        }
      }else return s;
      next={...next,flags:[...flags]};
      return revision?next:progress(next,stage);
    },
    submitRiver(s,stage,values){
      const c=story.river;
      const revision=s.ending==='continua';
      if(!c||(revision?![c.network,c.restoration].includes(stage):mission(s)?.id!==stage))return s;
      const flags=new Set(s.flags??[]);
      let next=s;
      if(stage===c.map||stage===c.lab){
        if(!c.stations.every(station=>values.includes(station.id)))return s;
        if(stage===c.lab&&!['sectores','responsable','color'].includes(values.at(-1)??''))return s;
        if(stage===c.lab&&values.at(-1)==='sectores')flags.add('interpretacion');
        const award=stage===c.map?'monitoreo':'comparativo';
        next={...s,evidence:[...new Set([...s.evidence,award])]};
      }else if(stage===c.network){
        const stations=c.stations.filter(station=>station.cost>0&&values.includes(station.id));
        const temporal=values.includes('tiempo');
        if(stations.length+Number(temporal)!==values.length||
          stations.reduce((sum,station)=>sum+station.cost,temporal?20:0)>c.limit)return s;
        flags.delete('red-completa');
        if(temporal&&stations.some(station=>station.id==='A')&&stations.length>=3)flags.add('red-completa');
        next={...s,riverNetwork:values};
      }else if(stage===c.restoration){
        const measures=c.measures.filter(m=>values.includes(m.id));
        if(measures.length!==values.length)return s;
        flags.delete('medidas-integrales');
        if(new Set(measures.flatMap(m=>m.axes)).size>=4)flags.add('medidas-integrales');
        next={...s,riverMeasures:values};
      }else return s;
      if(revision&&stage===c.restoration){
        flags.delete('responsable');
        return {...next,flags:[...flags],ending:undefined,mission:story.missions.length-1};
      }
      next={...next,flags:[...flags]};
      return revision?next:progress(next,stage);
    },
    submitElectronics(s,stage,data){
      const c=story.electronics;
      const revising=s.ending==='recuperar';
      if(!c||(!revising&&mission(s)?.id!==stage))return s;
      if(stage===c.model&&Array.isArray(data)&&data.length===c.steps.length&&data.every((v,i)=>v===String(i)))
        return progress({...s,evidence:[...new Set([...s.evidence,c.award])]},stage);
      if(stage===c.editor&&!Array.isArray(data)&&functionalChain(c,data))return progress({...s,signalBoard:data},stage);
      if(stage!==c.lab||!Array.isArray(data)||data.length!==c.scenarios.length||!data.every(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=2))return s;
      const flags=(s.flags??[]).filter(flag=>flag!=='ensayos'&&(!revising||flag!=='responsable'));
      if(c.scenarios.every((scene,i)=>data[i]===scene.answer))flags.push('ensayos');
      const next={...s,flags,ending:undefined};
      return revising?{...next,mission:story.missions.length-1}:progress(next,stage);
    },

    submitMechanical(s,activity,values){
      const config=story.mechanics;
      if(!config)return s;
      const revising=s.ending==='hipotesis';
      if(!revising&&mission(s)?.id!==activity)return s;
      if(activity===config.model){
        if(revising||values.length!==config.components.length||!values.every((value,index)=>value===String(index)))return s;
        return progress({...s,evidence:[...new Set([...s.evidence,config.award])]},activity);
      }
      if(activity===config.lab){
        const trials=values as Levels[];
        if(new Set(trials.map(trial=>JSON.stringify(trial))).size<2||
          !trials.every(trial=>Array.isArray(trial)&&trial.length===3&&trial.every(level=>Number.isInteger(level)&&level>=0&&level<=2)))return s;
        const next={...s,mechanicalTrials:trials};
        return revising?next:progress(next,activity);
      }
      if(activity!==config.budget)return s;
      const ids=values as string[];
      const picks=config.programs.filter(program=>ids.includes(program.id));
      if(picks.length!==ids.length||picks.reduce((cost,p)=>cost+p.cost,0)>config.limit)return s;
      const flags=(s.flags??[]).filter(flag=>flag!=='fundamentada'&&(!revising||flag!=='responsable'));
      if(adequateTrials(s.mechanicalTrials??[])&&ids.includes('pruebas')&&
        ids.some(id=>id==='compatibilidad'||id==='termica'||id==='diseno'))flags.push('fundamentada');
      const next={...s,flags,mechanicalBudget:ids,ending:undefined};
      return revising?{...next,mission:story.missions.length-1}:progress(next,activity);
    },

    submitProcess(s,choice){
      const p=story.process;
      if(!p||mission(s)?.id!==p.inspection||!productionModel(p,[]).bottlenecks.some(stage=>stage.id===choice))return s;
      return progress({...s,evidence:[...new Set([...s.evidence,p.award])]},p.inspection);
    },
    submitImprovements(s,ids,revise=false){
      const p=story.process;
      if(!p||(revise?s.ending!=='siguiente':mission(s)?.id!==p.design))return s;
      const baseline=productionModel(p,[]);
      const proposal=productionModel(p,ids);
      if(!proposal.valid)return s;
      const productive=proposal.capacity>baseline.capacity;
      const flags=(s.flags??[]).filter(flag=>!['productividad','equilibrado','responsable'].includes(flag));
      if(productive)flags.push('productividad');
      if(productive&&proposal.quality&&proposal.wellbeing)flags.push('equilibrado');
      const next={...s,flags,improvements:ids,ending:undefined};
      return revise?{...next,mission:story.missions.length-1}:progress(next,p.design);
    },
    submitReviewPlan(s,stages){
      const plan=story.planning;
      if(!plan||mission(s)?.id!==plan.mission||reviewPlan(plan,stages))return s;
      return progress({...s,reviewStages:stages},plan.mission);
    },
    submitPlans(s,selected){
      const activity=story.architecture;
      if(!activity||mission(s)?.id!==activity.plans||selected.length!==planDifferences.length||
        !planDifferences.every(part=>selected.includes(part.id)))return s;
      return progress({...s,evidence:[...new Set([...s.evidence,activity.award])]},activity.plans);
    },
    submitDesign(s,cells){
      const activity=story.architecture;
      if(!activity||mission(s)?.id!==activity.design||!validLayout(cells))return s;
      return progress({...s,design:[...cells]},activity.design);
    },
    submitHousehold(s,expenses,balance){
      const h=story.economics?.household;
      if(!h||mission(s)?.id!==h.mission||expenses!==h.rows.reduce((total,row)=>total+row.after,0)||balance!==h.income-expenses)return s;
      return progress(s,h.mission);
    },
    submitPolicy(s,allocations){
      const policy=story.economics?.policy;
      if(!policy||mission(s)?.id!==policy.mission)return s;
      const entries=policy.programs.map(program=>[program,allocations[program.id]??0] as const);
      if(entries.some(([p,v])=>!Number.isSafeInteger(v)||v<0||v>p.max||v%policy.step!==0)||
        entries.reduce((sum,[,v])=>sum+v,0)>policy.limit)return s;
      return progress({...s,allocations:Object.fromEntries(entries.map(([p,v])=>[p.id,v]))},policy.mission);
    },
    submitCalculation(s,revenue,result){
      const c=story.calculation;
      if(!c||mission(s)?.id!==c.mission||revenue!==c.revenue-c.observed||result!==revenue-c.expenses)return s;
      return progress({...s,flags:[...(s.flags??[]),c.completeFlag]},c.mission);
    },
    submitGallery(s,reviewed){
      const gallery=story.gallery;
      if(!gallery||mission(s)?.id!==gallery.mission||(gallery.requiredFlag&&!s.flags?.includes(gallery.requiredFlag))||
        !gallery.photos.every(photo=>reviewed.includes(photo.id)))return s;
      const records=gallery.style==='records'?gallery.photos.map(record=>record.id):[];
      return progress({...s,evidence:[...new Set([...s.evidence,gallery.award,...records])]},gallery.mission);
    },
    submitDiagram(s,reviewed,selected){
      const diagram=story.diagram;
      if(!diagram||mission(s)?.id!==diagram.mission||!diagram.components.every(component=>reviewed.includes(component.id)))return s;
      const matches=selected.length===diagram.related.length&&diagram.related.every(id=>selected.includes(id));
      return progress({...s,flags:[...(s.flags??[]),...(matches?[diagram.completeFlag]:[])]},diagram.mission);
    },
    inspect(s,id){
      if(!s.evidence.includes(id)||s.inspected?.includes(id))return s;
      const inspected=[...(s.inspected??[]),id];
      const next={...s,inspected};
      const current=mission(s);
      return current?.inspections?.every(doc=>inspected.includes(doc))?progress(next,current.event):next;
    },
    submit(s,links){
      const board=story.board;
      if(!board||mission(s)?.id!==board.mission)return s;
      if(board.headlines&&!board.headlines.some(headline=>headline.id===links.headline))return s;
      const complete=story.items.every(item=>!item.topic||links[item.id]===item.topic||item.alternateTopics?.includes(links[item.id]));
      const qualified=complete&&(board.requires??[]).every(flag=>s.flags?.includes(flag));
      const headline=board.headlineFlag&&links.headline===board.headlineCorrect?[board.headlineFlag]:[];
      return progress({...s,links,flags:[...(s.flags??[]),...(qualified?[board.completeFlag]:[]),...headline]},board.mission);
    },
    id:story.id,title:story.title,city:story.city,intro:story.intro,maps:story.scenario,guest:story.guest,targets:story.scenario.targets,items:story.items,mission,chapter,
    journal(s){return story.missions.map((mission,index)=>({mission,status:index<s.mission?'completed':index===s.mission?'active':'locked'}));},
    character(id){return story.characters[id]??sharedCharacter(id);},
    interviewOpen(s){return !story.scenario.interviewAfter||story.missions.slice(0,s.mission+1).some(m=>m.id===story.scenario.interviewAfter);},
    objective(s){
      const m=mission(s);
      if(!m)return 'Capítulo completado';
      const matched=Object.entries(m.objectiveByFlag??{}).find(([flag])=>s.flags?.includes(flag));
      const text=matched?.[1]??m.objective;
      if(!m.items?.length)return text;
      return text+' · '+m.items.filter(id=>s.evidence.includes(id)).length+'/'+m.items.length;
    },
    active(t,s){return (!t.hiddenDuring||mission(s)?.id!==t.hiddenDuring)&&(!t.only||mission(s)?.id===t.only)&&(!t.unlock||story.missions.slice(0,s.mission+1).some(v=>v.id===t.unlock));},
    targetNode(t,s){return t.nodes?.[mission(s)?.id??'']??t.node;},
    node(id,s){
      const selected=story.dialogues.find(d=>d.id===id&&d.mission===mission(s)?.id);
      if(!selected)return;
      const choices=selected.choices.map((choice,index)=>{
        const managementFlags:string[]=[];
        if(story.trade&&choice.conclude&&index>0){
          const plan=s.tradeChoices??{};
          const route=routes.find(candidate=>candidate.id===plan.ruta?.[0]);
          const negotiated=plan.ajuste?.[0];
          const timing=route&&(route.days<=22||(index===2&&
            (negotiated==='Proponer entrega parcial o extensión'||s.decisions.includes('Negociar entrega parcial o una ampliación.'))));
          if(timing&&s.flags?.includes('transparencia')&&s.flags.includes('acuerdo')&&plan.condiciones?.length===3&&
            plan.calculos?.length===6&&plan.riesgos?.includes('Revisión documental')&&
            plan.presupuesto?.includes('Coordinación logística')&&['inconsistencias','mercado','propuesta','riesgos'].every(id=>s.evidence.includes(id)))
            managementFlags.push('fundamentado');
        }
        if(story.management&&choice.conclude&&index>0){
          managementFlags.push('responsable');
          const aligned=s.managementDeal&&((index===1)===(s.managementDeal==='independiente'));
          if(aligned&&s.managementEvidence&&s.evidence.includes(s.managementEvidence))managementFlags.push('coherente');
          const projects=selectedProjects(s.managementProjects??[]);
          if(['diagnostico','historico','foda'].every(id=>s.evidence.includes(id))&&
            s.managementMonths?.length===months.length&&s.managementMonths.every(month=>month>0)&&
            projects.some(project=>project.gains[0]>0)&&projects.some(project=>project.gains[1]>0)&&
            projects.some(project=>project.gains[2]>0)&&projects.some(project=>project.gains[3]>0)&&
            projects.some(project=>project.gains[4]>0))managementFlags.push('integral');
        }
        const policy=story.economics?.policy;
        const strategy=choice.conclude?policy?.strategies[index]:undefined;
        const funded=policy?.programs.filter(p=>(s.allocations?.[p.id]??0)>0)??[];
        const total=funded.reduce((sum,p)=>sum+(s.allocations?.[p.id]??0),0);
        const aligned=strategy&&total>0&&strategy.required.some(key=>(s.allocations?.[key]??0)>0)&&
          strategy.programs.reduce((sum,key)=>sum+(s.allocations?.[key]??0),0)>=total/2;
        const balanced=aligned&&strategy.balanced&&strategy.required.every(key=>(s.allocations?.[key]??0)>=total/5);
        const flags=[...new Set([...(s.flags??[]),...(choice.flags??[]),...managementFlags,...(aligned?['propuesta-coherente']:[]),...(balanced?['propuesta-equilibrada']:[])])];
        const evidence=[...new Set([...s.evidence,...(choice.items??[])])];
        const advanced=choice.event?progress({...s,flags,evidence},choice.event):{...s,flags,evidence};
        const ending=choice.conclude&&advanced.mission>s.mission?
          choice.architecture&&s.design?designEnding(s.design,choice.architecture.strategy,choice.architecture.reason):
            story.endings.find(end=>(end.flags??[]).every(flag=>flags.includes(flag))&&(!end.any||end.any.some(flag=>flags.includes(flag))))?.id:undefined;
        const reply=choice.architecture&&s.design?presentationFeedback(s.design,choice.architecture.strategy,choice.architecture.reason)+'\n\n'+choice.reply:choice.reply;
        return {...choice,reply,patch:{mission:advanced.mission,flags,evidence,...(ending?{ending:ending as Save['ending']}:{})}};
      }) as Node['choices'];
      const reaction=story.board?.reviewNode===id?story.board.headlines?.find(headline=>headline.id===s.links?.headline)?.reaction:undefined;
      return {...selected,text:reaction?reaction+'\n\n'+selected.text:selected.text,choices,when:save=>mission(save)?.id===selected.mission};
    },
    take(s,id){
      if(!story.items.some(item=>item.id===id)||s.evidence.includes(id))return s;
      const item=story.items.find(entry=>entry.id===id)!;
      return progress({...s,evidence:[...new Set([...s.evidence,id,...(item.contains??[])])]},item.event);
    },
    ending(id){
      const end=story.endings.find(e=>e.id===id)??story.endings.at(-1)!;
      return [end.title,end.body];
    },
    strategy(s){return s.decisions.at(-1);}
  };
}
export const original:Campaign={
  id:'original',title:'El contrato del influencer',city:'Lima',intro:'Hoy comienza tu primer día como abogado junior. Tu primer cliente está esperando.',maps:{street:'horizonte',office:'estudio'},guest:'max',targets,items:documents,
  mission(s){const row=missions[s.mission];return row&&{id:String(s.mission),chapter:'original',title:row[0],description:row[1],objective:row[1],
    npc:([ 'reception','valeria','max',undefined,'valeria','torres'] as const)[s.mission],
    items:s.mission===3?documents.map(d=>d.id):undefined};},
  chapter(){return this.title;},
  journal(s){return missions.map((_,index)=>({mission:this.mission({...s,mission:index})!,status:index<s.mission?'completed':index===s.mission?'active':'locked'}));},
  character:sharedCharacter,
  interviewOpen(s){return s.mission>=2;},
  objective(s){return s.mission===3?'Investiga las pruebas: '+s.evidence.length+'/4.':missions[Math.min(s.mission,6)][1];},
  active(t,s){return !t.doc||s.mission>=3;},
  targetNode:nodeForTarget,node:getNode,take:collect,
  ending(id){return endings[id as keyof typeof endings] as [string,string];},
  strategy(s){return ['Presentaste la autorización de la empresa.','Propusiste negociar las obligaciones de ambas partes.','Pediste retirar el reclamo de inmediato.'][s.strategy];}
};
export const availableCampaigns={
  C40:()=>import('./stories/ciudad-cuarenta-historias.json').then(module=>makeCampaign(module.default as Story)),
  C39:()=>import('./stories/algoritmo-olvidado.json').then(module=>makeCampaign(module.default as Story)),
  C38:()=>import('./stories/destino-equivocado.json').then(module=>makeCampaign(module.default as Story)),
  C37:()=>import('./stories/balance-imposible.json').then(module=>makeCampaign(module.default as Story)),
  C36:()=>import('./stories/de-cero-a-empresario.json').then(module=>makeCampaign(module.default as Story)),
  C35:()=>import('./stories/receta-perdida-horizonte.json').then(module=>makeCampaign(module.default as Story)),
  C34:()=>import('./stories/pacientes-habitacion-siete.json').then(module=>makeCampaign(module.default as Story)),
  C33:()=>import('./stories/ciudad-perdio-luz.json').then(module=>makeCampaign(module.default as Story)),
  C32:()=>import('./stories/automovil-del-manana.json').then(module=>makeCampaign(module.default as Story)),
  C31:()=>import('./stories/fabrica-inteligente.json').then(module=>makeCampaign(module.default as Story)),
  C30:()=>import('./stories/pagina-nadie-visitaba.json').then(module=>makeCampaign(module.default as Story)),
  C29:()=>import('./stories/misterio-error-404.json').then(module=>makeCampaign(module.default as Story)),
  C28:()=>import('./stories/ciudad-desconectada.json').then(module=>makeCampaign(module.default as Story)),
  C27:()=>import('./stories/aplicacion-mil-problemas.json').then(module=>makeCampaign(module.default as Story)),
  C04:()=>import('./stories/proyecto-centinela.json').then(module=>makeCampaign(module.default as Story)),
  C02:()=>import('./stories/patron-invisible.json').then(module=>makeCampaign(module.default as Story)),
  C03:()=>import('./stories/codigo-nadie-comprendia.json').then(module=>makeCampaign(module.default as Story)),
  C14:()=>import('./stories/misterio-sonrisas-perdidas.json').then(module=>makeCampaign(module.default as Story)),
  C15:()=>import('./stories/alimento-detras-etiqueta.json').then(module=>makeCampaign(module.default as Story)),
  C12:()=>import('./stories/horas-nadie-veia.json').then(module=>makeCampaign(module.default as Story)),
  C24:()=>import('./stories/barrio-nadie-escuchaba.json').then(module=>makeCampaign(module.default as Story)),
  C23:()=>import('./stories/salon-dejo-aprender.json').then(module=>makeCampaign(module.default as Story)),
  C20:()=>import('./stories/cargamento-nunca-llego.json').then(module=>makeCampaign(module.default as Story)),
  C26:()=>import('./stories/identidad-olvidada.json').then(module=>makeCampaign(module.default as Story)),
  C19:()=>import('./stories/marca-que-nadie-recuerda.json').then(module=>makeCampaign(module.default as Story)),
  C16:()=>import('./stories/empresa-borde-abismo.json').then(module=>makeCampaign(module.default as Story)),
  C10:()=>import('./stories/secreto-montana.json').then(module=>makeCampaign(module.default as Story)),
  C09:()=>import('./stories/rio-perdio-color.json').then(module=>makeCampaign(module.default as Story)),
  C05:()=>import('./stories/senal-perdida.json').then(module=>makeCampaign(module.default as Story)),
  C08:()=>import('./stories/maquina-imposible.json').then(module=>makeCampaign(module.default as Story)),
  C06:()=>import('./stories/fabrica-que-nunca-duerme.json').then(module=>makeCampaign(module.default as Story)),
  C07:()=>import('./stories/cimientos-de-la-verdad.json').then(module=>makeCampaign(module.default as Story)),
  C25:async()=>{
    const [story,art]=await Promise.all([import('./stories/los-planos-del-olvido.json'),import('./architectureArt.ts')]);
    return {...makeCampaign(story.default as Story),architectureArt:art.architectureArt};
  },
  C18:()=>import('./stories/precio-de-sobrevivir.json').then(module=>makeCampaign(module.default as Story)),
  C17:()=>import('./stories/numeros-fantasma.json').then(module=>makeCampaign(module.default as Story)),
  C13:()=>import('./stories/detras-del-silencio.json').then(module=>makeCampaign(module.default as Story)),
  C22:()=>import('./stories/noticia-nadie-publico.json').then(module=>makeCampaign(module.default as Story)),
  C01:()=>import('./stories/protocolo-cero.json').then(module=>makeCampaign(module.default as Story)),
  C11:()=>import('./stories/sintoma-invisible.json').then(module=>makeCampaign(module.default as Story)),
  C21:()=>import('./stories/expediente-v3.json').then(module=>makeCampaign(module.default as Story)),
  expedienteAnterior:()=>import('./stories/expediente.json').then(module=>makeCampaign(module.default as Story))
} satisfies Record<string,()=>Promise<Campaign>>;
