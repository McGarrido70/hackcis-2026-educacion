import {exploration} from '../orientador/museumProgress.ts';
import { tourismScreen } from './tourismUi.ts';
import { digitalScreen } from './digitalUi.ts';
import { logisticsScreen } from './logisticsUi.ts';
import { balanceScreen } from './balanceUi.ts';
import { enterpriseScreen } from './enterpriseUi.ts';
import { gastroScreen } from './gastronomyUi.ts';
import { careScreen } from './careUi.ts';
import { energyScreen } from './energyUi.ts';
import { auroraScreen } from './auroraUi.ts';
import { automationScreen } from './automationUi.ts';
import { webScreen } from './webDesignUi.ts';
import { supportScreen } from './supportUi.ts';
import { cloudScreen } from './cloudUi.ts';
import { marketScreen } from './marketAppUi.ts';
import { initialMarket } from './marketApp.ts';
import { sentinelScreen } from './sentinelUi.ts';
import { dataScienceScreen } from './dataScienceUi.ts';
import { softwareScreen } from './softwareUi.ts';
import { dentalScreen } from './dentalUi.ts';
import { nutritionScreen } from './nutritionUi.ts';
import { nursingScreen } from './nursingUi.ts';
import { socialScreen } from './socialUi.ts';
import { educationScreen } from './educationUi.ts';
import { tradeScreen } from './tradeUi.ts';
import { revisionSteps } from './trade.ts';
import { graphicGallery, graphicScreen } from './graphicUi.ts';
import { audioSettings } from './audioSettings.ts';
import { casePortrait, caseScreen } from './caseUi.ts';
import { diagramScreen } from './systemDiagram.ts';
import { photoGallery } from './photoGallery.ts';
import { accountingScreen } from './accountingUi.ts';
import { reviewScreen } from './civilUi.ts';
import { mechanicsScreen } from './mechanicsUi.ts';
import { electronicsScreen } from './electronicsUi.ts';
import { riverScreen } from './riverUi.ts';
import { miningScreen } from './miningUi.ts';
import { managementScreen } from './managementUi.ts';
import { marketingScreen } from './marketingUi.ts';
import { productionScreen } from './productionUi.ts';
import { householdScreen, policyScreen } from './economicsUi.ts';
import { fonts, palette } from '../design.ts';
import { inQuest, returnToQuest } from '../orientador/bridge.ts';
import Phaser from 'phaser';
import { audioManager } from './audio.ts';
import type { cinematic } from './cinematics.ts';
import type { Campaign } from './campaign.ts';
import { choose, people } from './derecho.ts';
import type { Node } from './derecho.ts';
import type { Target } from './floor.ts';
import { cream, pixelPanel, professionArt, professionThumbnail } from './panels.ts';
import { professions } from './professions.ts';
import { sprite } from './sprites.ts';
import { avatars, fresh, load, persist } from './state.ts';
import type { Save } from './state.ts';
import { city, street } from './streets.ts';
import { insideSpawn, World } from './world.ts';
import { currentLayout, desktopSize } from './responsive.ts';
import { element, MobileUi } from './mobileUi.ts';
import { dialogueDelay } from './dialogueUi.ts';

type View='title'|'avatar'|'profession'|'intro'|'world'|'dialog'|'pause'|'settings'|'controls'|'inventory'|'missions'|'document'|'note'|'resolution'|'end'|'case-intro'|'board'|'epilogue'|'reflection'|'diagram'|'gallery'|'calculation'|'household'|'policy'|'plans'|'design'|'planning'|'process'|'mechanics'|'electronics'|'river'|'mining'|'management'|'marketing'|'graphic'|'trade'|'education'|'social'|'nursing'|'nutrition'|'dental'|'software'|'dataScience'|'sentinel'|'marketApp'|'cloud'|'support'|'webDesign'|'automation'|'aurora'|'energy'|'care'|'gastronomy'|'enterprise'|'balance'|'logistics'|'digital'|'tourism'|'museo'|'universo'|'exit';
type Conversation={node:Node;draft:Save;reaction?:string;next?:string;closing?:boolean};
type Entry={label:string;action:()=>void;disabled?:boolean};
type Button={draw:(active:boolean)=>void;activate:()=>void;disabled:boolean};
const color={cream:'#fff7d6',muted:'#c8b4bd',gold:'#fff2a1',dark:'#172554',rose:'#f1b6a7'};

const officeMaps:Record<string,()=>Promise<typeof import('./officeArt.ts').officeArt>>={estudio:()=>import('./officeArt.ts').then(module=>module.officeArt)};

export class Rpg extends Phaser.Scene {
  private view:View='title';
  private save:Save|null;
  private campaign:Campaign;
  private cinematic?:typeof cinematic;
  private selected=0;
  private world?:World;
  private backdrop?:Phaser.GameObjects.Container;
  private ui!:Phaser.GameObjects.Container;
  private animation?: (time:number)=>void;
  private stage?:ReturnType<typeof cinematic>;
  private alias!:HTMLInputElement;
  private choice=0;
  private buttons:Button[]=[];
  private chat?:Conversation;
  private text?:Phaser.GameObjects.Text;
  private line='';
  private typed=0;
  private nextType=0;
  private textDelay=24;
  private continueMark?:Phaser.GameObjects.Text;
  private readonly reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  private keys!:Record<string,Phaser.Input.Keyboard.Key>;
  private touch=new Set<string>();
  private objectiveText?:Phaser.GameObjects.Text;
  private areaText?:Phaser.GameObjects.Text;
  private interaction?:Phaser.GameObjects.Text;
  private lastStep=0;
  private blocked=false;
  private mode=currentLayout();
  private hudCamera!:Phaser.Cameras.Scene2D.Camera;
  private mobileUi!:MobileUi;
  private mobileHud?:ReturnType<MobileUi['explore']>;
  private mobileDialog?:ReturnType<MobileUi['dialog']>;
  private pauseReturn:View='world';
  private optionsReturn:View='title';
  private docReturn:View='world';
  private docIndex=0;
  private galleryReturn:'world'|'document'='world';
  private revisingProcess=false;
  private revisingMechanics=false;
  private mechanicsStep='';
  private electronicsStep='';
  private riverStep='';
  private miningStep='';
  private managementStep='';
  private marketingStep='';
  private graphicStep='';
  private tradeStep='';
  private tourismStep='';
  private tourismOrigin='';
  private museumUi?:typeof import('./museumUi.ts');
  private digitalStep='';
  private digitalOrigin='';
  private logisticsStep='';
  private logisticsOrigin='';
  private balanceStep='';
  private balanceOrigin='';
  private enterpriseStep='';
  private enterpriseOrigin='';
  private gastroStep='';
  private gastroOrigin='';
  private careStep='';
  private careOrigin='';
  private energyStep='';
  private energyOrigin='';
  private auroraStep='';
  private auroraOrigin='';
  private automationStep='';
  private automationOrigin='';
  private webStep='';
  private webOrigin='';
  private supportStep='';
  private supportOrigin='';
  private cloudStep='';
  private cloudOrigin='';
  private marketStep='';
  private marketOrigin='';
  private sentinelStep='';
  private sentinelOrigin='';
  private dataStep='';
  private softwareStep='';
  private dentalStep='';
  private nutritionStep='';
  private nursingStep='';
  private socialStep='';
  private educationStep='';
  private audioEngine=audioManager;
  private saveAvailable=true;
  private beat=0;
  private introTimer?:Phaser.Time.TimerEvent;
  private caseNotice?:{key:string;mission:number;title:string;body:string;objective?:string;sound:'mission'|'complete'};
  private activeNotice?:HTMLElement;
  private noticeTimer?:Phaser.Time.TimerEvent;
  private get quietCase(){return !!this.campaign.presentation;}
  private architectureUi?:typeof import('./architectureUi.ts');
  private play(effect:Parameters<typeof audioManager.play>[0]){
    if(!this.quietCase)this.audioEngine.play(effect);
  }

  constructor(campaign:Campaign){super('Rpg');this.campaign=campaign;this.save=load(undefined,campaign.id);}

  create(){
    this.alias=document.querySelector<HTMLInputElement>('#alias')!;
    this.hudCamera=this.cameras.add(0,0,this.scale.width,this.scale.height);
    this.mobileUi=new MobileUi(()=>{this.audioEngine.enable();this.play('select');},()=>!this.blocked);
    const resize=()=>this.resizeLayout();
    const observer=new ResizeObserver(resize);
    observer.observe(this.mobileUi.root.parentElement!);
    window.addEventListener('resize',resize);
    this.events.once('shutdown',()=>{observer.disconnect();window.removeEventListener('resize',resize);this.dismissCaseNotice();});
    this.keys=this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,Z,ENTER,I,M,ESC,ONE,TWO,THREE',true) as typeof this.keys;
    this.input.addPointer(2);
    this.input.on('pointerdown',()=>this.audioEngine.enable());
    this.input.keyboard!.on('keydown',(e:KeyboardEvent)=>{
      if(e.target===this.alias||e.target instanceof HTMLSelectElement||
        ((this.view==='diagram'||this.view==='gallery'||this.view==='calculation'||this.view==='household'||this.view==='policy'||this.view==='plans'||this.view==='design'||e.target instanceof HTMLInputElement)&&e.code!=='Escape')) return;
      if(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space')) return;
      this.audioEngine.enable();
      if(!e.repeat) this.command(e.code);
    });
    this.alias.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Enter'){e.preventDefault();this.confirmAvatar();}
      if(e.key==='Escape')this.show('title');
    });
    window.addEventListener('pagehide',()=>this.write());
    const clearTouch=()=>this.touch.clear();
    window.addEventListener('blur',clearTouch);
    this.events.once('shutdown',()=>window.removeEventListener('blur',clearTouch));
    this.show('title');
    if(inQuest()&&this.save)this.resume();
  }
  private resizeLayout(){
    const frame=this.mobileUi.root.parentElement!;
    const next=currentLayout();
    const wasMobile=this.mode!=='desktop';
    this.mode=next;
    frame.dataset.layout=next;
    const bounds=frame.getBoundingClientRect();
    if(bounds.width<1||bounds.height<1)return;
    this.scale.setParentSize(bounds.width,bounds.height);
    const {width,height}=next==='desktop'?desktopSize:{width:frame.clientWidth,height:frame.clientHeight};
    if(width>0&&height>0&&(this.scale.width!==width||this.scale.height!==height))this.scale.setGameSize(width,height);
    this.hudCamera.setSize(this.scale.width,this.scale.height);
    this.world?.frame(this.cameras.main,this.mode);
    if(wasMobile!==(next!=='desktop'))this.show(this.view);
  }
  private mobileButton(parent:HTMLElement,entry:Entry,className=''){
    const button=this.mobileUi.button(entry,className);
    const activate=()=>button.click();
    const index=this.buttons.length;
    const draw=(active:boolean)=>button.classList.toggle('key-selected',active);
    this.buttons.push({activate,draw,disabled:!!entry.disabled});
    button.addEventListener('focus',()=>this.focus(index));
    parent.append(button);
    return button;
  }
  private mobileStage(){
    const chat=this.chat!;
    this.backdrop=this.add.container(0,0).setDepth(-1);
    this.backdrop.cameraFilter|=this.cameras.main.id;
    this.stage=this.cinematic!(this,this.backdrop,chat.node,chat.draft.avatar,this.campaign.guest,id=>this.campaign.character(id),()=>{
      const width=this.scale.width,height=this.scale.height;
      const frameHeight=this.mobileUi.root.clientHeight;
      return {width,height,artHeight:this.mobileDialog&&frameHeight?this.mobileDialog.dialog.offsetTop*height/frameHeight:height/2};
    },this.campaign.maps.theme);
  }
  private mobileCity(){
    this.backdrop=this.add.container(0,0).setDepth(-1);
    this.backdrop.cameraFilter|=this.cameras.main.id;
    const animate=city(this,this.backdrop,true);
    this.animation=t=>{
      const scale=Math.max(this.scale.width/768,this.scale.height/352);
      this.backdrop?.setScale(scale).setPosition(Math.round((this.scale.width-768*scale)/2),0);
      animate(t);
    };
  }
  private mobileChoices(){
    const chat=this.chat!;
    const dialog=this.mobileDialog!;
    const options=dialog.options;
    options.replaceChildren();
    this.buttons=[];
    if(chat.reaction||chat.closing)
      this.mobileButton(options,{label:'Continuar',action:()=>this.advance()},'mobile-primary');
    else chat.node.choices.forEach((choice,i)=>this.mobileButton(options,{
      label:(i+1)+'. '+choice.label,action:()=>this.answer(i)
    }));
    options.style.visibility='hidden';
    options.inert=true;
  }
  private mobileView(view:View){
    const s=this.save;
    if(view==='world'&&s){
      const objective=s.map==='street'?(s.mission===0?'Entra al estudio jurídico.':'Regresa al estudio jurídico.'):
        this.campaign.objective(s);
      const chapter=this.campaign.board?this.campaign.title+' · '+this.campaign.chapter(s):this.campaign.chapter(s);
      this.mobileHud=this.mobileUi.explore(chapter,objective,s.alias??people[s.avatar].name,()=>this.show('inventory'),
        ()=>this.interact(),()=>this.back(),()=>this.show('missions'),(dir,id,down)=>{
          const key=dir+':'+id;
          if(down){this.audioEngine.enable();this.touch.add(key);}else this.touch.delete(key);
        });
      return;
    }
    if(view==='dialog'||view==='resolution'){
      const chat=this.chat!;
      const dialogue=this.mobileUi.dialog(view==='resolution'?'Desenlace':this.campaign.character(chat.node.speaker).name);
      this.mobileDialog=dialogue;
      const back=this.mobileUi.button({label:'B',action:()=>this.back()},'mobile-dialog-back');
      back.setAttribute('aria-label',view==='resolution'?'B · Continuar al resumen':'B · Pausa');
      dialogue.header.append(back);
      if(this.cinematic&&(view==='resolution'||chat.node.mode==='importante'))this.mobileStage();
      if(this.campaign.board||this.campaign.architecture){
        dialogue.dialog.classList.add('case-dialog');
        dialogue.header.prepend(casePortrait(this.campaign.character(chat.node.speaker),chat.node.portrait,!!chat.reaction));
      }
      if(view==='resolution'){
        const [title,body]=this.campaign.ending(chat.draft.ending!);
        if(this.campaign.presentation)dialogue.header.querySelector('strong')!.textContent=title;
        dialogue.line.textContent=body;
        this.mobileButton(dialogue.options,{label:'Continuar',action:()=>this.fade(()=>this.finishCase())},'mobile-primary');
      } else {
        this.line=chat.closing?chat.node.followUp??'':chat.reaction??chat.node.text;
        this.typed=0;this.nextType=0;this.textDelay=dialogueDelay();
        dialogue.line.dataset.full=this.line;
        dialogue.line.append(element('span'));
        dialogue.line.setAttribute('aria-label',this.line);
        this.mobileChoices();
        const skip=this.mobileUi.button({label:'Mostrar texto',action:()=>this.finishTyping()},'mobile-skip');
        dialogue.header.insertBefore(skip,back);
        dialogue.line.addEventListener('click',()=>{
          if(this.blocked)return;
          if(this.typed<this.line.length)this.finishTyping();
          else if(chat.reaction||chat.closing)this.advance();
        });
      }
      return;
    }
    if(view==='title'){
      this.mobileCity();
      const panel=this.mobileUi.screen('MI PRIMER DÍA','mobile-title');
      panel.append(element('p','Descubre tu futuro','mobile-subtitle'));
      this.mobileButton(panel,{label:'Jugar',action:()=>this.newSelection()},'mobile-primary');
      this.mobileButton(panel,{label:'Continuar',action:()=>this.resume(),disabled:!s});
      this.mobileButton(panel,{label:'Configuración',action:()=>this.options('settings','title')});
      this.mobileButton(panel,{label:'Controles',action:()=>this.options('controls','title')});
      this.mobileButton(panel,{label:'Cambiar de caso',action:()=>this.switchCase()});
      return;
    }
    if(view==='avatar'){
      const panel=this.mobileUi.screen('Elige a tu protagonista','mobile-avatar');
      const id=avatars[this.selected];
      const art=element('div','','mobile-avatar-art');
      panel.append(art);
      const portrait=sprite(this,this.ui,0,0,id,2);
      const walker=sprite(this,this.ui,0,0,id,1.35);
      this.animation=t=>{
        const bounds=art.getBoundingClientRect(),frame=this.mobileUi.root.getBoundingClientRect();
        const x=bounds.left-frame.left,y=bounds.top-frame.top;
        if(bounds.bottom>frame.bottom||bounds.top<frame.top){portrait.body.setVisible(false);walker.body.setVisible(false);return;}
        const scale=Math.min(3.6,bounds.height/51);
        portrait.body.setVisible(true).setPosition(x+bounds.width*.32,y+bounds.height*.91).setScale(scale);
        walker.body.setVisible(true).setPosition(x+bounds.width*.72+Math.round(Math.sin(t/420)*16),y+bounds.height*.88).setScale(scale*.68);
        portrait.pose('front',0,t%3400<100);
        walker.pose(Math.cos(t/420)>0?'right':'left',[0,2,0,-2][Math.floor(t/120)%4]);
      };
      const options=element('div','','mobile-alias-row');
      const prev=this.mobileButton(options,{label:'‹',action:()=>this.switchAvatar(-1)});
      prev.setAttribute('aria-label','Personaje anterior');
      this.alias.hidden=false;this.alias.placeholder=people[id].name;
      options.append(this.alias);
      const next=this.mobileButton(options,{label:'›',action:()=>this.switchAvatar(1)});
      next.setAttribute('aria-label','Personaje siguiente');
      panel.append(element('label','Alias ficticio','mobile-alias-label'),options);
      (panel.querySelector('label') as HTMLLabelElement).htmlFor='alias';
      this.mobileButton(panel,{label:'Confirmar personaje',action:()=>this.confirmAvatar()},'mobile-primary');
      this.focus(2);
      return;
    }
    if(view==='profession'){
      const panel=this.mobileUi.screen('¿Qué profesión explorarás?','mobile-professions');
      const list=element('div','','mobile-profession-list');
      for(const p of professions){
        const card=this.mobileButton(list,{label:p.name,disabled:!p.available,action:()=>this.fade(()=>this.show('intro'))},'mobile-profession');
        const art=element('canvas');art.setAttribute('aria-hidden','true');
        professionThumbnail(art,p.color,p.icon);
        card.prepend(art);
        card.append(element('small',p.available?'Disponible':'Próximamente'));
      }
      panel.append(list);
      this.mobileButton(panel,{label:'B · Volver',action:()=>this.show('avatar')});
      return;
    }
    if(view==='intro'){
      const panel=this.mobileUi.screen(this.campaign.profession??(this.campaign.maps.theme==='clinic'?'Medicina Humana':'Derecho'));
      panel.append(element('p',this.campaign.intro));
      if(s)panel.append(element('p','Comenzar reemplazará tu partida guardada.'));
      this.mobileButton(panel,{label:'Comenzar',action:()=>this.startNew()},'mobile-primary');
      this.mobileButton(panel,{label:'B · Volver',action:()=>this.show('profession')});
      return;
    }
    if(view==='end'&&s?.ending){
      this.mobileCity();
      const end=this.campaign.ending(s.ending);
      const panel=this.mobileUi.screen('Capítulo completado');
      panel.append(element('h2',end[0]),element('p',end[1]),element('p',s.evidence.length+' objetos revisados. Desenlace de un caso ficticio.'));
      this.mobileButton(panel,{label:'Volver a jugar',action:()=>this.replay()},'mobile-primary');
      this.mobileButton(panel,{label:'Elegir otra profesión',action:()=>this.changeProfession()});
      this.mobileButton(panel,{label:'Menú principal',action:()=>this.leaveGame()});
      return;
    }
    const headings:Partial<Record<View,string>>={pause:'Partida en pausa',settings:'Configuración',controls:'Controles',
      note:this.campaign.architecture?'Estudio de Arquitectura Áurea':this.campaign.economics?'Instituto de Estudios Económicos':this.campaign.calculation?'Grupo Meridian':this.campaign.maps.theme==='counseling'?'Centro de orientación':this.campaign.maps.theme==='newsroom'?'Diario El Horizonte':'Estudio jurídico'};
    const panel=this.mobileUi.screen(headings[view]??'');
    if(view==='pause'){
      this.mobileButton(panel,{label:'Reanudar',action:()=>this.show(this.pauseReturn)},'mobile-primary');
      this.mobileButton(panel,{label:'Controles',action:()=>this.options('controls','pause')});
      this.mobileButton(panel,{label:'Configuración',action:()=>this.options('settings','pause')});
      this.mobileButton(panel,{label:'Guardar partida',action:()=>{panel.querySelector('[role=status]')?.remove();const status=element('p',this.save&&persist(this.save,undefined,this.campaign.id)?'Partida guardada.':'No se pudo guardar en este navegador.');status.setAttribute('role','status');panel.append(status);}});
      this.mobileButton(panel,{label:'Reiniciar historia',action:()=>{if(window.confirm('¿Reiniciar esta historia?'))this.replay();}});
      this.mobileButton(panel,{label:'Salir de la simulación',action:()=>this.show('exit')});
      return;
    }
    if(view==='controls'){
      panel.append(element('p','Mantén presionada una dirección para caminar. Usa A para interactuar, B para pausar o volver, y toca una alternativa para responder.'));
      panel.append(element('p','También puedes usar WASD o flechas, E o Enter, I para el inventario y M para las misiones.'));
    }
    if(view==='note')panel.append(element('p',this.line));
    this.mobileButton(panel,{label:'B · Volver',action:()=>this.back()});
  }

  private questOverlay(view:View){
    const item=this.campaign.items[this.docIndex];
    const title=view==='missions'?'Registro de misiones':view==='inventory'?'Inventario':item?.name??'Objeto';
    const panel=this.mobileUi.screen(title,'quest-overlay');
    if(view==='inventory'){
      if(this.campaign.board&&this.campaign.mission(this.save!)?.id===this.campaign.board.mission)
        this.mobileButton(panel,{label:this.campaign.board.title?'Abrir '+this.campaign.board.title.toLowerCase():'Abrir tablero de evidencias',action:()=>this.show('board')},'mobile-primary');
      const items=this.campaign.items.filter(entry=>this.save?.evidence.includes(entry.id));
      panel.append(element('p',items.length+(items.length===1?' objeto guardado':' objetos guardados')));
      if(!items.length)panel.append(element('p','Aquí aparecerán las pistas y objetos que recojas.'));
      for(const entry of items){
        const b=this.mobileButton(panel,{label:entry.name,action:()=>{
          this.docIndex=this.campaign.items.indexOf(entry);this.docReturn='inventory';this.inspect(entry.id);this.show('document');
        }},'quest-item');
        const icon=element('span','','item-icon '+(entry.icon??'document'));
        icon.setAttribute('aria-hidden','true');b.prepend(icon);
      }
    }
    if(view==='missions'&&this.save){
      const m=this.campaign.mission(this.save);
      panel.append(element('h2',this.campaign.chapter(this.save)),element('p',m?.title??'Caso completado'),
        element('p',m?.description??'El desenlace se guardó en tu aventura.'),
        element('p',m?this.campaign.objective(this.save):'Objetivo completado'));
      const journal=element('ul','','quest-journal');
      for(const {mission,status} of this.campaign.journal(this.save)){
        if(status==='locked')continue;
        const row=element('li');
        row.append(element('span',mission.title),element('small',status==='completed'?'Completada':'En curso'));
        journal.append(row);
      }
      panel.append(journal);
    }
    if(view==='document'&&item){
      const icon=element('span','','item-icon '+(item.icon??'document'));
      icon.setAttribute('aria-hidden','true');panel.prepend(icon);
      panel.append(element('p',item.kind));
      if(item.description)panel.append(element('p',item.description,'quest-item-description'));
      panel.append(element('p',item.body),element('small','Guardado en el inventario'));
      const node=item.node&&this.campaign.node(item.node,this.save!);
      if(node)this.mobileButton(panel,{label:item.actionLabel??'Examinar pista',action:()=>this.openNode(node)},'mobile-primary');
      if(item.id==='guia'&&this.campaign.graphic&&this.save?.graphicDesign)panel.append(graphicGallery(this.save.graphicDesign));
      if(item.id===this.campaign.gallery?.award)this.mobileButton(panel,{label:this.campaign.gallery.style==='series'?'Consultar los tres gráficos':this.campaign.gallery.style==='records'?(this.campaign.gallery.compare?'Comparar los cuatro documentos':'Consultar los seis registros'):this.campaign.gallery.style==='notebook'?'Ver las cuatro páginas autorizadas':'Ver las seis fotografías',action:()=>{
        this.galleryReturn='document';this.show('gallery');
      }});
    }
    this.mobileButton(panel,{label:'Volver',action:()=>this.back()});
  }
  private dismissCaseNotice(){
    this.noticeTimer?.remove();
    this.noticeTimer=undefined;
    this.activeNotice?.remove();
    this.activeNotice=undefined;
  }
  private flushCaseNotice(){
    const notice=this.caseNotice,save=this.save;
    if(!notice||!save||this.blocked||this.view!=='world')return;
    this.caseNotice=undefined;
    if(save.mission!==notice.mission||save.notices?.includes(notice.key))return;
    this.dismissCaseNotice();
    const card=element('aside','','case-notice');
    const message=element('div');
    message.setAttribute('role','status');
    message.append(element('strong',notice.title),element('p',notice.body));
    if(notice.objective)message.append(element('p','Siguiente objetivo: '+notice.objective));
    const close=element('button','×');
    close.type='button';
    close.setAttribute('aria-label','Cerrar notificación');
    close.addEventListener('click',()=>this.dismissCaseNotice());
    card.append(message,close);
    this.mobileUi.root.parentElement!.append(card);
    this.activeNotice=card;
    this.noticeTimer=this.time.delayedCall(4000,()=>this.dismissCaseNotice());
    this.commit({...save,notices:[...(save.notices??[]),notice.key]});
    this.audioEngine.playMilestone(notice.sound);
  }
  private notify(...messages:string[]){
    const frame=this.mobileUi.root.parentElement!;
    let list=frame.querySelector<HTMLElement>('.quest-notices');
    if(!list){
      list=element('div','','quest-notices');list.setAttribute('role','status');
      frame.append(list);
    }
    for(const message of messages.filter(Boolean)){
      const toast=element('div',message,'quest-toast');
      list.append(toast);
      this.time.delayedCall(3900,()=>toast.remove());
    }
  }
  private progression(old:Save,next:Save,detail?:string){
    if(old.mission===next.mission)return false;
    this.play('complete');
    if(!next.ending&&!this.quietCase){this.audioEngine.cue('mission');this.play('mission');}
    const previous=this.campaign.mission(old);
    const mission=this.campaign.mission(next);
    if(this.quietCase){
      if(next.ending){this.audioEngine.playMilestone('complete');return false;}
      this.caseNotice={key:'completed:'+old.mission,mission:next.mission,title:'Misión completada',
        body:previous?.completion??detail??(previous?.title??'Objetivo completado'),
        objective:mission?.objectiveByFlag?this.campaign.objective(next):mission?.objective,sound:'complete'};
      return !!mission&&this.campaign.chapter(old)!==this.campaign.chapter(next);
    }
    this.notify(previous?.notice??'Objetivo completado',
      mission&&this.campaign.chapter(old)!==this.campaign.chapter(next)?'Nuevo capítulo desbloqueado · '+this.campaign.chapter(next):'',
      mission?'Nueva misión: '+mission.title:'Caso completado');
    return !!mission&&this.campaign.chapter(old)!==this.campaign.chapter(next);
  }

  private write(){if(this.save)this.saveAvailable=persist(this.save,undefined,this.campaign.id);}
  private commit(save:Save){this.save=save;this.world?.setSave(save);this.write();}
  private command(code:string){
    if(this.blocked)return;
    if(code==='KeyI'&&this.view==='inventory'){this.show('world');return;}
    if(code==='KeyM'&&this.view==='missions'){this.show('world');return;}
    const confirm=['Enter','KeyE','KeyZ','Space'].includes(code);
    if(code==='Escape'){this.back();return;}
    if(this.view==='world'){
      if(confirm)this.interact();
      if(code==='KeyI')this.show('inventory');
      if(code==='KeyM')this.show('missions');
      return;
    }
    if(this.view==='avatar'&&(code==='ArrowLeft'||code==='ArrowRight')){
      this.switchAvatar(code==='ArrowLeft'?-1:1);return;
    }
    if(this.view==='dialog'){
      if(code==='ArrowUp'||code==='ArrowDown'){this.navigate(code==='ArrowUp'?-1:1);return;}
      if(['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(code)){
        if(this.typed<this.line.length) this.finishTyping();
        if(this.chat&&!this.chat.reaction&&!this.chat.closing)this.answer(Number(code.at(-1))-1);
        return;
      }
      if(confirm){
        if(this.typed<this.line.length)this.finishTyping();
        else this.buttons[this.choice]?.activate();
      }
      return;
    }
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
      this.navigate(code==='ArrowUp'||code==='ArrowLeft'?-1:1);
    } else if(confirm) this.buttons[this.choice]?.activate();
  }
  private navigate(delta:number){
    if(!this.buttons.length)return;
    let next=this.choice;
    for(let i=0;i<this.buttons.length;i++){
      next=(next+delta+this.buttons.length)%this.buttons.length;
      if(!this.buttons[next].disabled){this.focus(next);return;}
    }
  }
  private focus(i:number){this.choice=i;this.buttons.forEach((b,index)=>b.draw(index===i));}
  private back(){
    const here=this.view;
    if(here==='exit'){this.show('pause');return;}
    if(here==='museo'||here==='universo'){this.show('reflection');return;}
    if(here==='tourism'){
      if(this.tourismOrigin&&this.tourismOrigin!==this.tourismStep){this.tourismStep=this.tourismOrigin;this.show('tourism');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='digital'){
      if(this.digitalOrigin&&this.digitalOrigin!==this.digitalStep){this.digitalStep=this.digitalOrigin;this.show('digital');}
      else this.show(this.save?.ending?'resolution':'world');
      return;
    }
    if(here==='logistics'){
      if(this.logisticsOrigin&&this.logisticsOrigin!==this.logisticsStep){this.logisticsStep=this.logisticsOrigin;this.show('logistics');}
      else this.show(this.save?.ending?'resolution':'world');
      return;
    }
    if(here==='balance'){
      if(this.balanceOrigin&&this.balanceOrigin!==this.balanceStep){this.balanceStep=this.balanceOrigin;this.show('balance');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='enterprise'){
      if(this.enterpriseOrigin&&this.enterpriseOrigin!==this.enterpriseStep){this.enterpriseStep=this.enterpriseOrigin;this.show('enterprise');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='gastronomy'){
      if(this.gastroOrigin&&this.gastroOrigin!==this.gastroStep){this.gastroStep=this.gastroOrigin;this.show('gastronomy');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='care'){
      if(this.careOrigin&&this.careOrigin!==this.careStep){this.careStep=this.careOrigin;this.show('care');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='energy'){
      if(this.energyOrigin&&this.energyOrigin!==this.energyStep){this.energyStep=this.energyOrigin;this.show('energy');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='aurora'){
      if(this.auroraOrigin&&this.auroraOrigin!==this.auroraStep){this.auroraStep=this.auroraOrigin;this.show('aurora');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='automation'){
      if(this.automationOrigin&&this.automationOrigin!==this.automationStep){this.automationStep=this.automationOrigin;this.show('automation');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='webDesign'){
      if(this.webOrigin&&this.webOrigin!==this.webStep){this.webStep=this.webOrigin;this.show('webDesign');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='support'){
      if(this.supportOrigin&&this.supportOrigin!==this.supportStep){this.supportStep=this.supportOrigin;this.show('support');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='cloud'){
      if(this.cloudOrigin&&this.cloudOrigin!==this.cloudStep){this.cloudStep=this.cloudOrigin;this.show('cloud');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='marketApp'){
      if(this.marketOrigin&&this.marketOrigin!==this.marketStep){this.marketStep=this.marketOrigin;this.show('marketApp');}
      else this.show(this.save?.ending?'reflection':'world');
      return;
    }
    if(here==='sentinel'){
      if(this.save?.ending)this.show('reflection');
      else if(this.sentinelOrigin&&this.sentinelOrigin!==this.sentinelStep){this.sentinelStep=this.sentinelOrigin;this.show('sentinel');}
      else this.show('world');
      return;
    }
    if(here==='dataScience'){
      const current=this.save&&this.campaign.mission(this.save)?.id;
      if(this.save?.ending)this.show('reflection');
      else if(current&&['limpieza','graficos','obras','modelo','tablero','etica'].includes(current)&&current!==this.dataStep){this.dataStep=current;this.show('dataScience');}
      else this.show('world');
      return;
    }
    if(here==='software'){
      const current=this.save&&this.campaign.mission(this.save)?.id;
      if(current==='pruebas'&&this.softwareStep!==current){this.softwareStep=current;this.show('software');}
      else this.show('world');
      return;
    }
    if(here==='dental'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='nutrition'){this.show('world');return;}
    if(here==='nursing'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='social'||here==='education'){this.show('world');return;}
    if(here==='trade'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='graphic'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='marketing'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='management'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='mining'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='river'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='electronics'){this.show(this.save?.ending?'reflection':'world');return;}
    if(here==='mechanics'){this.show(this.revisingMechanics?'reflection':'world');return;}
    if(here==='process'){this.show(this.revisingProcess?'reflection':'world');return;}
    if(here==='planning'){this.show('world');return;}
    if(here==='world'||here==='dialog'){this.pauseReturn=here;this.show('pause');return;}
    if(here==='pause'){this.show(this.pauseReturn);return;}
    if(here==='settings'||here==='controls'){this.show(this.optionsReturn);return;}
    if(here==='gallery'){this.show(this.galleryReturn);return;}
    if(here==='calculation'||here==='household'||here==='policy'||here==='plans'||here==='design'){this.show('world');return;}
    if(here==='inventory'||here==='note'||here==='missions'||here==='diagram'){this.show('world');return;}
    if(here==='document'){this.show(this.docReturn);return;}
    if(here==='resolution'){this.finishCase();return;}
    if(here==='board'){this.show('inventory');return;}
    if(here==='case-intro'){this.endCaseIntro();return;}
    if(here==='epilogue'){this.show('reflection');return;}
    if(here==='reflection'){this.leaveGame();return;}
    if(here==='avatar'||here==='profession'||here==='intro'||here==='end')this.show('title');
  }
  private fade(action:()=>void|Promise<void>,style:'black'|'bands'='black'){
    if(this.blocked)return;
    this.blocked=true;this.touch.clear();this.alias.style.visibility='hidden';
    if(this.reduceMotion.matches){
      void (async()=>{
        try{await action();}catch{this.notify('No se pudo cargar la escena. Intenta de nuevo.');}
        finally{this.alias.style.visibility='';this.blocked=false;}
      })();
      return;
    }
    this.play('transition');
    const shade=this.add.graphics().setDepth(100);
    this.cameras.main.ignore(shade);
    const cover=element('div','','mobile-fade');
    cover.style.opacity='0';
    this.mobileUi.root.parentElement!.append(cover);
    const paint=(progress:number,closing:boolean)=>{
      const w=this.scale.width,h=this.scale.height;
      shade.clear().fillStyle(0x17162b);
      if(style==='black'||!closing)shade.fillStyle(0x151525,progress).fillRect(0,0,w,h);
      else for(let i=0;i<8;i++)shade.fillRect(i%2?w-Math.ceil(progress*w):0,i*h/8,Math.ceil(progress*w),Math.ceil(h/8));
      cover.style.opacity=String(progress);
    };
    this.tweens.addCounter({from:0,to:1,duration:440,onUpdate:t=>{
      paint(t.getValue()??0,true);
    },onComplete:async()=>{
      try{await action();}catch{this.notify('No se pudo cargar la escena. Intenta de nuevo.');}
      this.tweens.addCounter({from:1,to:0,duration:430,onUpdate:t=>paint(t.getValue()??0,false),
        onComplete:()=>{shade.destroy();cover.remove();this.alias.style.visibility='';this.blocked=false;}});
    }});
  }
  private label(x:number,y:number,value:string,size=12,opts:{center?:boolean;fill?:string;bold?:boolean;wrap?:number;stroke?:string;font?:string}={}){
    const family=opts.font??(size>=17?fonts.title:fonts.ui);
    const pixels=family===fonts.title&&!opts.font?Math.round(size*.74):size;
    const label=this.add.text(x,y,value,{fontFamily:family,fontSize:pixels+'px',color:opts.fill??color.cream,
      fontStyle:opts.bold?'bold':'normal',align:opts.center?'center':'left',wordWrap:{width:opts.wrap??480,useAdvancedWrap:false},
      stroke:opts.stroke,strokeThickness:opts.stroke?3:0,lineSpacing:2}).setOrigin(opts.center?.5:0,0);
    this.ui.add(label);return label;
  }
  private graphics(){
    const g=this.add.graphics();this.ui.add(g);return g;
  }
  private panel(x:number,y:number,w:number,h:number,light=false){pixelPanel(this.graphics(),x,y,w,h,light);}
  private button(x:number,y:number,w:number,h:number,entry:Entry,light=false){
    const {label,action,disabled=false}=entry;
    const box=this.graphics();
    const index=this.buttons.length;
    const size=light&&h<=22?9:11;
    const twoLines=label.length>(w-19)/(size*.62);
    const text=this.label(x+10,y+(twoLines?0:Math.floor((h-size-2)/2)),label,size,{wrap:w-19,bold:true,fill:disabled?color.muted:light?color.dark:color.cream});
    const draw=(active:boolean)=>{
      box.clear().fillStyle(light?0xca9b8e:palette.deep).fillRect(x,y,w,h);
      box.fillStyle(active?(light?0xffe3a4:palette.gold):light?0xf5d9ad:0x244998).fillRect(x+2,y+2,w-4,h-4);
      if(active)box.fillStyle(light?0x825070:cream).fillRect(x+3,y+4,2,h-8);
      text.setColor(disabled?color.muted:(light||active)?color.dark:color.cream);
    };
    const activate=()=>{if(!disabled&&!this.blocked){this.play('select');action();}};
    const zone=this.add.zone(x+w/2,y+h/2,w,h);this.ui.add(zone);
    if(!disabled)zone.setInteractive({useHandCursor:true}).on('pointerover',()=>this.focus(index)).on('pointerdown',activate);
    this.buttons.push({draw,activate,disabled});draw(index===this.choice&&!disabled);
  }
  private darkBackdrop(){
    const g=this.graphics().fillStyle(palette.deep).fillRect(0,0,480,320);
    for(let x=10;x<480;x+=19)for(let y=8;y<320;y+=19)if((x+y)%3===0)g.fillStyle(0x344997,.75).fillRect(x,y,2,2);
    g.fillStyle(palette.violet).fillRect(0,49,480,2).fillRect(0,286,480,2);
  }
  private titleArt(){
    this.backdrop=this.add.container(-80,0).setDepth(-1);
    this.backdrop.cameraFilter|=this.cameras.main.id;
    this.animation=city(this,this.backdrop,true);
    const shade=this.graphics();
    shade.fillStyle(0x252541,.14).fillRect(0,0,480,320);
    for(let y=200;y<320;y+=12)shade.fillStyle(0x25213a,(y-187)/155).fillRect(0,y,480,12);
    this.label(240,35,'MI PRIMER DÍA',25,{center:true,fill:color.gold,stroke:'#3b304b',font:fonts.title});
    this.label(240,83,this.campaign.title.toUpperCase(),13,{center:true,bold:true,stroke:'#47405e'});
    this.panel(147,156,186,147);
    const entries:Entry[]=[
      {label:'JUGAR',action:()=>this.newSelection()},
      {label:'CONTINUAR',disabled:!this.save,action:()=>this.resume()},
      {label:'CONFIGURACIÓN',action:()=>this.options('settings','title')},
      {label:'CONTROLES',action:()=>this.options('controls','title')}
    ];
    entries.forEach((e,i)=>this.button(160,168+i*31,160,27,e));
    this.button(344,278,125,27,{label:'Cambiar de caso',action:()=>this.switchCase()});
  }
  private selection(){
    this.darkBackdrop();this.label(240,17,'ELIGE A TU PROTAGONISTA',19,{center:true,bold:true,fill:color.gold});
    const id=avatars[this.selected];
    this.panel(32,65,202,137);this.panel(246,65,202,137);
    this.label(133,76,'RETRATO',11,{center:true,fill:color.muted});
    this.label(347,76,'VISTA EN MOVIMIENTO',11,{center:true,fill:color.muted});
    const portrait=sprite(this,this.ui,133,185,id,2.08);
    const walker=sprite(this,this.ui,347,174,id,1.52);
    this.animation=t=>{
      portrait.pose('front',0,t%3400<100);
      const step=Math.floor(t/120)%4;
      walker.body.x=347+Math.round(Math.sin(t/420)*26);
      walker.pose(Math.cos(t/420)>0?'right':'left',[0,2,0,-2][step]);
    };
    this.label(240,208,'Alias ficticio',11,{center:true,fill:color.muted});
    this.alias.placeholder=people[id].name;
    this.alias.hidden=false;
    this.button(32,231,39,25,{label:'‹',action:()=>this.switchAvatar(-1)});
    this.button(409,231,39,25,{label:'›',action:()=>this.switchAvatar(1)});
    this.button(143,264,194,27,{label:'CONFIRMAR PERSONAJE',action:()=>this.confirmAvatar()});
    this.focus(2);
  }
  private switchAvatar(delta:number){
    this.play('select');this.selected=(this.selected+delta+avatars.length)%avatars.length;this.show('avatar');
  }
  private confirmAvatar(){
    if(this.view==='avatar'&&!this.blocked)this.fade(()=>this.show('profession'));
  }
  private professionMenu(){
    this.darkBackdrop();this.label(240,24,'¿QUÉ PROFESIÓN EXPLORARÁS?',18,{center:true,bold:true,fill:color.gold});
    professions.forEach((p,i)=>{
      const x=20+i*149;
      this.panel(x,80,142,150);
      professionArt(this.graphics(),x+6,88,p.color,p.icon);
      this.label(x+71,168,p.name,16,{center:true,bold:true});
      this.button(x+10,194,122,25,{label:p.available?'ELEGIR':'PRÓXIMAMENTE',disabled:!p.available,action:()=>this.fade(()=>this.show('intro'))});
    });
    this.button(20,258,100,29,{label:'VOLVER',action:()=>this.show('avatar')});
  }
  private showIntro(){
    this.darkBackdrop();
    const clinical=this.campaign.maps.theme==='clinic';
    const profession=professions[clinical?1:0];
    professionArt(this.graphics(),175,55,profession.color,profession.icon);
    this.label(240,138,(this.campaign.profession??(clinical?'Medicina Humana':'Derecho')).toUpperCase(),this.campaign.profession?13:clinical?16:23,{center:true,bold:true,fill:color.gold,font:fonts.title});
    this.panel(42,176,396,112,true);
    this.label(59,192,this.campaign.intro,13,{fill:color.dark,wrap:360});
    this.button(163,250,154,25,{label:'COMENZAR',action:()=>this.startNew()},true);
    if(this.save)this.label(240,295,'Comenzar reemplazará tu partida guardada.',10,{center:true,fill:color.muted});
  }
  private startNew(){
    const id=avatars[this.selected];
    const alias=this.alias.value.trim().replace(/\s+/g,' ').slice(0,18)||people[id].name;
    this.fade(async()=>{
      this.commit({...fresh(id),alias,appearance:this.save?.appearance,priorExploration:this.save?exploration(this.save):undefined,careerId:this.save?.careerId,recommendationIds:this.save?.recommendationIds,
        ...(this.campaign.maps.startInside?{map:'office',...insideSpawn}:{map:'street',...street.spawn})});
      await this.openWorld();this.beginCase();
    });
  }
  private resume(){
    if(!this.save)return;
    this.fade(async()=>{
      if(this.save?.ending){this.show(this.campaign.presentation?'reflection':'end');return;}
      await this.openWorld();this.beginCase();
    });
  }
  private async openWorld(){
        const save=this.save;
    const drawOffice=save?.map==='street'?undefined:await officeMaps[this.campaign.maps.office]?.();
    this.world?.destroy();
    this.world=save?new World(this,save,this.campaign,drawOffice):undefined;
    if(this.world){
      this.world.layer.setDepth(-2);
      this.world.layer.cameraFilter|=this.hudCamera.id;
      this.world.frame(this.cameras.main,this.mode);
    }
  }
  private drawHud(){
    const s=this.save!;
    const mission=s.map==='street'?(s.mission===0?'Entra al estudio jurídico.':'Regresa al estudio jurídico.'):
      this.campaign.objective(s);
    const g=this.graphics();
    if(this.campaign.presentation){
      g.fillStyle(0x25253e,.9).fillRect(8,8,218,38).fillRect(234,8,238,48).fillRect(8,283,106,29);
      this.label(16,13,this.campaign.title.toUpperCase(),this.campaign.maps.theme==='newsroom'?7:8,{fill:color.gold,font:fonts.title});
      this.label(16,28,this.campaign.chapter(s),11,{fill:color.cream});
      this.label(242,12,'OBJETIVO',8,{fill:color.gold,font:fonts.title});
      this.label(242,24,mission,10,{fill:color.cream,wrap:222});
      this.label(15,285,'I · Expediente ('+s.evidence.length+')',10,{fill:color.cream})
        .setInteractive({useHandCursor:true}).on('pointerdown',()=>this.show('inventory'));
      this.label(15,298,'M · Misiones',10,{fill:color.cream})
        .setInteractive({useHandCursor:true}).on('pointerdown',()=>this.show('missions'));
      this.interaction=this.label(272,293,'',11,{center:true,stroke:'#3a2c46',bold:true});
      this.interaction.setInteractive({useHandCursor:true}).on('pointerdown',()=>this.interact());
      return;
    }
    g.fillStyle(0x25253e,.9).fillRect(8,8,350,34).fillRect(373,8,99,46);
    g.fillStyle(0xd5a48c).fillRect(8,40,350,2).fillRect(373,52,99,2);
    this.label(17,11,this.campaign.chapter(s),9,{fill:color.gold,wrap:330,font:fonts.title});
    this.objectiveText=this.label(17,25,mission,10,{fill:color.cream,wrap:330});
    const bag=this.label(382,12,'I  EXPEDIENTE',10,{fill:color.cream,bold:true});
    this.label(382,26,(s.alias??people[s.avatar].name).slice(0,14),9,{fill:color.gold});
    this.label(382,38,'M  MISIONES',10,{fill:color.cream,bold:true}).setInteractive({useHandCursor:true}).on('pointerdown',()=>this.show('missions'));
    bag.setInteractive({useHandCursor:true}).on('pointerdown',()=>this.show('inventory'));
    this.interaction=this.label(240,291,'',11,{center:true,stroke:'#3a2c46',bold:true});
    this.interaction.setInteractive({useHandCursor:true}).on('pointerdown',()=>this.interact());
  }
  private interact(){
    if(this.view!=='world'||this.blocked)return;
    const t=this.world?.near,s=this.save;
    if(!t||!s)return;
    const gallery=this.campaign.gallery;
    const mechanics=this.campaign.mechanics;
    const electrical=this.campaign.electronics;
    const step=this.campaign.mission(s)?.id;
    if(t.activity==='tourism'&&this.campaign.tourism&&step){this.tourismOrigin=step;this.tourismStep=step;this.show('tourism');return;}
    if(t.activity==='digital'&&this.campaign.digital&&step){this.digitalOrigin=step;this.digitalStep=step;this.show('digital');return;}
    if(t.activity==='logistics'&&this.campaign.logistics&&step){this.logisticsOrigin=step;this.logisticsStep=step;this.show('logistics');return;}
    if(t.activity==='balance'&&this.campaign.balance&&step){this.balanceOrigin=step;this.balanceStep=step;this.show('balance');return;}
    if(t.activity==='enterprise'&&this.campaign.enterprise&&step){this.enterpriseOrigin=step;this.enterpriseStep=step;this.show('enterprise');return;}
    if(t.activity==='gastronomy'&&this.campaign.gastronomy&&step){this.gastroOrigin=step;this.gastroStep=step;this.show('gastronomy');return;}
    if(t.activity==='care'&&this.campaign.care&&step){this.careOrigin=step;this.careStep=step;this.show('care');return;}
    if(t.activity==='energy'&&this.campaign.energy&&step){this.energyOrigin=step;this.energyStep=step;this.show('energy');return;}
    if(t.activity==='aurora'&&this.campaign.aurora&&step){this.auroraOrigin=step;this.auroraStep=step;this.show('aurora');return;}
    if(t.activity==='automation'&&this.campaign.automation&&step){this.automationOrigin=step;this.automationStep=step;this.show('automation');return;}
    if(t.activity==='webDesign'&&this.campaign.webDesign&&step){this.webOrigin=step;this.webStep=step;this.show('webDesign');return;}
    if(t.activity==='support'&&this.campaign.support&&step){this.supportOrigin=step;this.supportStep=step;this.show('support');return;}
    if(t.activity==='cloud'&&this.campaign.cloud&&step){this.cloudOrigin=step;this.cloudStep=step;this.show('cloud');return;}
    if(t.activity==='marketApp'&&this.campaign.marketApp&&step){this.marketOrigin=step;this.marketStep=step;this.show('marketApp');return;}
    if(t.activity==='sentinel'&&this.campaign.sentinel&&step){this.sentinelOrigin=step;this.sentinelStep=step;this.show('sentinel');return;}
    if(t.activity==='dataScience'&&this.campaign.dataScience&&step){this.dataStep=step;this.show('dataScience');return;}
    if(t.activity==='software'&&this.campaign.software&&step){this.softwareStep=step;this.show('software');return;}
    if(t.activity==='dental'&&this.campaign.dental&&step){this.dentalStep=step;this.show('dental');return;}
    if(t.activity==='nutrition'&&this.campaign.nutrition&&step){this.nutritionStep=step;this.show('nutrition');return;}
    if(t.activity==='nursing'&&this.campaign.nursing&&step){this.nursingStep=step;this.show('nursing');return;}
    if(t.activity==='social'&&this.campaign.social&&step){this.socialStep=step;this.show('social');return;}
    if(t.activity==='education'&&this.campaign.education&&step){this.educationStep=step;this.show('education');return;}
    if(t.activity==='trade'&&this.campaign.trade&&step){this.tradeStep=step;this.show('trade');return;}
    if(t.activity==='graphic'&&this.campaign.graphic&&step){this.graphicStep=step;this.show('graphic');return;}
    if(t.activity==='marketing'&&this.campaign.marketing&&step){this.marketingStep=step;this.show('marketing');return;}
    if(t.activity==='management'&&this.campaign.management&&step){this.managementStep=step;this.show('management');return;}
    if(t.activity==='mining'&&this.campaign.mining&&step){this.miningStep=step;this.show('mining');return;}
    if(t.activity==='river'&&this.campaign.river&&step){this.riverStep=step;this.show('river');return;}
    if(t.activity==='electronics'&&electrical&&step&&[electrical.model,electrical.editor,electrical.lab].includes(step)){
      this.electronicsStep=step;this.show('electronics');return;
    }
    const mission=this.campaign.mission(s)?.id;
    if(t.activity==='mechanics'&&mechanics&&[mechanics.model,mechanics.lab,mechanics.budget].some(step=>step===mission)){
      this.revisingMechanics=false;this.mechanicsStep=mission!;this.show('mechanics');return;
    }
    const process=this.campaign.process;
    if(t.activity==='process'&&process&&[process.inspection,process.design].includes(this.campaign.mission(s)?.id??'')){
      this.revisingProcess=false;this.show('process');return;
    }
    if(t.activity==='planning'&&this.campaign.planning?.mission===this.campaign.mission(s)?.id){this.show('planning');return;}
    const architecture=this.campaign.architecture;
    if((t.activity==='plans'||t.activity==='design')&&architecture?.[t.activity]===this.campaign.mission(s)?.id){
      this.openArchitecture(t.activity);return;
    }
    if((t.activity==='household'||t.activity==='policy')&&this.campaign.economics?.[t.activity].mission===this.campaign.mission(s)?.id){
      this.show(t.activity);return;
    }
    if(t.activity==='calculation'&&this.campaign.calculation?.mission===this.campaign.mission(s)?.id){this.show('calculation');return;}
    if(t.activity==='gallery'&&gallery?.mission===this.campaign.mission(s)?.id&&
      (!gallery?.requiredFlag||s.flags?.includes(gallery.requiredFlag))){
      this.galleryReturn='world';this.show('gallery');return;
    }
    if(t.activity==='diagram'&&this.campaign.diagram?.mission===this.campaign.mission(s)?.id){this.show('diagram');return;}
    if(t.door){
      this.fade(async()=>{
        this.commit({...s,map:t.door,...(t.door==='office'?insideSpawn:{x:384,y:255})});
        await this.openWorld();this.show('world');
      });
      return;
    }
    if(t.doc){
      this.docIndex=this.campaign.items.findIndex(d=>d.id===t.doc);
      this.docReturn='world';
      const next=this.campaign.take(s,t.doc);
      const item=this.campaign.items[this.docIndex];
      if(!this.quietCase&&next!==s){this.play(item.icon==='letter'?'clue':'pickup');this.audioEngine.cue('evidence');}
      if(!this.quietCase&&next!==s)this.notify(item.pickup??'Has obtenido '+item.name,...(s.evidence.length?[]:['Presiona I para revisar tus documentos']));
      const changed=this.progression(s,next,'Encontraste '+item.name+' en el archivo.');
      if(this.campaign.gallery&&next!==s&&next.mission===s.mission)
        this.caseNotice={key:'evidence:'+item.id,mission:next.mission,title:'Nuevo documento',body:item.name,sound:'mission'};
      this.commit(next);
      if(this.campaign.board){
        if(changed)this.fade(()=>this.show('inventory'),'bands');else this.show('inventory');
        return;
      }
      if(changed)this.fade(()=>this.show('document'),'bands');else this.show('document');
      return;
    }
    if(t.note){this.line=t.note;this.show('note');return;}
    this.openChat(t);
  }
  private openChat(t:Target){
    const s=this.save!;
    const id=this.campaign.targetNode(t,s);
    const node=id&&this.campaign.node(id,s);
    if(!node){
      this.line=t.person==='reception'&&!this.campaign.board?'La doctora Valeria te espera en su oficina.':'Consulta el objetivo actual para saber qué hacer a continuación.';
      this.show('note');return;
    }
    this.openNode(node);
  }
  private openNode(node:Node){
    const open=()=>{this.play('conversation');this.chat={node,draft:this.save!};this.show('dialog');};
    if(node.mode==='importante')this.fade(async()=>{this.cinematic??=(await import('./cinematics.ts')).cinematic;open();},'bands');else open();
  }
  private drawDialogue(){
    const chat=this.chat!;
    const isMajor=chat.node.mode==='importante';
    if(isMajor){
      this.backdrop=this.add.container(0,0).setDepth(-1);
      this.backdrop.cameraFilter|=this.cameras.main.id;
      this.stage=this.cinematic!(this,this.backdrop,chat.node,chat.draft.avatar,this.campaign.guest,id=>this.campaign.character(id));
    }
    this.panel(9,198,462,120,true);
    this.panel(18,181,161,24);
    this.label(26,187,this.campaign.character(chat.node.speaker).name,11,{bold:true,fill:color.gold});
    this.line=chat.closing?chat.node.followUp??'':chat.reaction??chat.node.text;
    this.typed=0;this.nextType=0;this.textDelay=dialogueDelay();
    this.text=this.label(22,210,'',15,{fill:color.dark,wrap:430,font:fonts.story});
    this.continueMark=this.label(451,289,'▼',13,{fill:'#86546a',bold:true});
    const zone=this.add.zone(240,231,452,52).setInteractive();this.ui.add(zone);
    zone.on('pointerdown',()=>{
      if(this.blocked)return;
      if(this.typed<this.line.length)this.finishTyping();
      else if(chat.reaction||chat.closing)this.advance();
    });
    this.label(22,288,'E / Z / ENTER',9,{fill:'#86546a'});
  }
  private finishTyping(){
    if(this.mobileDialog&&this.view==='dialog'){
      this.typed=this.line.length;
      this.mobileDialog.line.firstElementChild!.textContent=this.line;
      this.mobileDialog.options.style.visibility='';
      this.mobileDialog.options.inert=false;
      this.mobileDialog.header.querySelector('.mobile-skip')?.remove();
      this.focus(0);
      return;
    }
    if(this.typed===this.line.length&&this.buttons.length)return;
    this.typed=this.line.length;this.text?.setText(this.line);this.continueMark?.setVisible(false);
    if(this.chat?.reaction||this.chat?.closing){
      this.button(345,276,110,24,{label:'CONTINUAR',action:()=>this.advance()},true);
    }else this.chat?.node.choices.forEach((c,i)=>this.button(20,249+22*i,440,21,{label:(i+1)+'. '+c.label,action:()=>this.answer(i)},true));
    this.focus(0);
  }
  private answer(index:number){
    const chat=this.chat;
    if(!chat||chat.reaction||chat.closing||this.blocked)return;
    const choice=chat.node.choices[index];
    if(!choice)return;
    this.play('confirm');
    this.chat={node:chat.node,draft:choose(chat.draft,choice),reaction:choice.reply,next:choice.next};
    this.show('dialog');
  }
  private advance(){
    const chat=this.chat;
    if(!chat||this.blocked)return;
    if(chat.node.followUp&&!chat.closing){
      this.chat={...chat,closing:true};this.show('dialog');return;
    }
    const next=chat.next&&this.campaign.node(chat.next,chat.draft);
    if(next){this.chat={node:next,draft:chat.draft};this.show('dialog');return;}
    const added=this.campaign.items.filter(item=>chat.draft.evidence.includes(item.id)&&!this.save?.evidence.includes(item.id));
    if(added.length&&!this.quietCase){
      this.play('pickup');
      this.notify(...added.map(item=>'Nuevo objeto · '+item.name),this.mode==='desktop'?'Presiona I para revisar tus documentos':'Abre Expediente para revisar tus documentos');
    }
    const changed=this.save?this.progression(this.save,chat.draft,added.length?'Has obtenido '+added.map(item=>item.name).join(', ')+'.':undefined):false;
    if((this.campaign.diagram||this.campaign.gallery||this.campaign.architecture)&&added.length&&this.save?.mission===chat.draft.mission){
      this.caseNotice={key:'evidence:'+added[0].id,mission:chat.draft.mission,title:'Nuevo informe',body:added.map(item=>item.name).join(', '),sound:'mission'};
    }
    this.commit(chat.draft);
    const done=()=>{
      if(chat.draft.ending){this.show('resolution');return;}
      this.chat=undefined;this.show('world');
    };
    if(chat.node.mode==='importante'||changed)this.fade(done,'bands');else done();
  }
  private options(view:'controls'|'settings',from:View){this.optionsReturn=from;this.show(view);}
  private menuOverlay(){
    const view=this.view;
    if(!this.world||!this.world.layer.visible)this.darkBackdrop();
    else this.graphics().fillStyle(0x292341,.47).fillRect(0,0,480,320);
    this.panel(54,40,372,240);
    const heading:Partial<Record<View,string>>={pause:'PARTIDA EN PAUSA',settings:'CONFIGURACIÓN',controls:'CONTROLES',note:this.campaign.architecture?'ESTUDIO ÁUREA':this.campaign.economics?'INSTITUTO ECONÓMICO':this.campaign.calculation?'GRUPO MERIDIAN':this.campaign.maps.theme==='counseling'?'CENTRO DE ORIENTACIÓN':this.campaign.maps.theme==='newsroom'?'DIARIO EL HORIZONTE':'ESTUDIO JURÍDICO'};
    this.label(240,56,heading[view]??'',17,{center:true,fill:color.gold,bold:true});
    if(view==='controls'){
      ['WASD / Flechas     Caminar','E / Z / Enter      Interactuar y continuar','↑ / ↓ y Enter      Elegir una respuesta','1 / 2 / 3          Respuesta directa','I / M              Inventario / Misiones','Esc                Pausa / Volver'].forEach((s,i)=>this.label(76,91+i*22,s,11));
    }
    if(view==='pause'){
      const entries:Entry[]=[
        {label:'REANUDAR',action:()=>this.show(this.pauseReturn)},
        {label:'CONTROLES',action:()=>this.options('controls','pause')},
        {label:'CONFIGURACIÓN',action:()=>this.options('settings','pause')},
        {label:inQuest()?'GUARDAR Y VOLVER A NEXTYOU':'GUARDAR Y VOLVER AL MENÚ',action:()=>this.leaveGame()}
      ];
      entries.forEach((e,i)=>this.button(98,93+i*38,284,31,e));
      return;
    }
    if(view==='note')this.label(78,107,this.line,13,{wrap:320});
    this.button(171,244,138,27,{label:'VOLVER',action:()=>this.back()});
  }
  private resolution(){
    const chat=this.chat!;
    const end=this.campaign.ending(chat.draft.ending!);
    this.backdrop=this.add.container(0,0).setDepth(-1);
    this.backdrop.cameraFilter|=this.cameras.main.id;
    this.stage=this.cinematic!(this,this.backdrop,chat.node,chat.draft.avatar,this.campaign.guest,id=>this.campaign.character(id));
    this.panel(9,198,462,120,true);
    this.panel(18,181,161,24);
    this.label(26,187,'DESENLACE',11,{bold:true,fill:color.gold});
    this.label(22,212,end[1],15,{fill:color.dark,wrap:430,font:fonts.story});
    this.button(334,280,120,25,{label:'CONTINUAR',action:()=>this.fade(()=>{
      this.chat=undefined;this.show('end');
    })},true);
  }
  private ending(){
    const s=this.save!;
    const end=this.campaign.ending(s.ending!);
    this.backdrop=this.add.container(-111,0).setDepth(-1);
    this.backdrop.cameraFilter|=this.cameras.main.id;
    this.animation=city(this,this.backdrop,true);
    this.graphics().fillStyle(0x25213a,.60).fillRect(0,0,480,320);
    this.panel(36,27,408,265);
    this.label(240,44,'CAPÍTULO COMPLETADO',13,{center:true,bold:true,fill:color.gold});
    this.label(240,68,end[0],20,{center:true,bold:true});
    this.label(56,104,end[1],12,{wrap:370});
    const strategy=this.campaign.strategy(s);
    this.label(56,158,s.evidence.length+' objetos revisados. '+(strategy??''),10,{fill:color.muted,wrap:370});
    this.label(56,183,'Desenlace de un caso ficticio.',10,{fill:color.muted});
    this.button(52,215,177,30,{label:'VOLVER A JUGAR',action:()=>this.replay()});
    this.button(235,215,193,30,{label:'ELEGIR OTRA PROFESIÓN',action:()=>this.changeProfession()});
    this.button(151,251,178,27,{label:'MENÚ PRINCIPAL',action:()=>this.leaveGame()});
  }
  private inspect(id:string){
    const old=this.save!;
    const next=this.campaign.inspect?.(old,id);
    if(!next||next===old)return;
    this.commit(next);
    if(next.mission!==old.mission){
      this.progression(old,next);

    }
  }
  private beginCase(){
    if(this.campaign.presentation&&!this.save?.introSeen){
      this.beat=0;
      this.show('case-intro');
      return;
    }
    this.show('world');
    if(this.save?.mission===0){
      const mission=this.campaign.mission(this.save);
      if(this.quietCase&&mission)this.caseNotice={key:'start',mission:0,title:'Nueva misión',body:mission.objective,sound:'mission'};
      else if(mission)this.notify('Nueva misión: '+mission.title);
    }
  }
  private endCaseIntro(){
    this.commit({...this.save!,introSeen:true});
    this.fade(()=>this.beginCase());
  }
  private finishCase(){
    this.chat=undefined;
    this.beat=0;
    this.show(this.campaign.presentation?'epilogue':'end');
  }
  private switchCase(){
    if(this.campaign.maps.theme){returnToQuest('carreras');return;}
    const url=new URL(location.href);
    if(this.campaign.id==='original')url.searchParams.set('caso','anterior');
    else if(this.campaign.id==='expediente-027')url.searchParams.delete('caso');
    else url.searchParams.set('caso','original');
    location.assign(url);
  }
  private newSelection(){this.fade(()=>{this.alias.value='';this.selected=0;this.show('avatar');});}
  private leaveGame(){this.write();this.chat=undefined;const origin=new URLSearchParams(location.search).get('origen');inQuest()?returnToQuest(origin==='caminos'||origin==='diario'?origin:'carreras'):this.show('title');}
  private replay(){
    const s=this.save!;
    this.alias.value=s.alias??'';this.selected=avatars.indexOf(s.avatar);this.startNew();
  }
  private openArchitecture(view:'plans'|'design',revise=false){
    this.fade(async()=>{
      this.architectureUi??=await import('./architectureUi.ts');
      if(revise){
        const mission=this.campaign.journal(this.save!).findIndex(entry=>entry.mission.id===this.campaign.architecture!.design);
        this.commit({...this.save!,mission,ending:undefined});
        if(!this.world)await this.openWorld();
      }
      this.show(view);
    });
  }
  private changeProfession(){
    const s=this.save!;
    this.alias.value=s.alias??'';this.selected=avatars.indexOf(s.avatar);this.show('profession');
  }
  private show(view:View){
    const previous=this.view;
    this.introTimer?.remove();
    this.introTimer=undefined;
    if(previous!==view){
      if(view==='inventory')this.play('inventory');
      if(previous==='inventory'&&view!=='document')this.play('close');
      if(view==='resolution')this.play('ending');
    }
    if(view!=='world')this.dismissCaseNotice();
    if(view==='title'||view==='case-intro')this.caseNotice=undefined;
    this.view=view;this.alias.hidden=true;this.touch.clear();
    this.mobileUi.root.parentElement!.append(this.alias);
    this.mobileUi.reset(view);
    this.mobileUi.root.classList.toggle('case-ui',!!(this.campaign.board||this.campaign.architecture));
    this.mobileUi.root.classList.toggle('architecture-ui',!!this.campaign.architecture);
    this.mobileUi.root.hidden=this.mode==='desktop';
    this.mobileHud=undefined;this.mobileDialog=undefined;
    this.ui?.destroy();this.backdrop?.destroy();this.backdrop=undefined;
    this.ui=this.add.container(0,0);this.buttons=[];this.choice=0;this.animation=undefined;this.stage=undefined;
    this.ui.cameraFilter|=this.cameras.main.id;
    this.text=undefined;this.objectiveText=undefined;this.areaText=undefined;this.interaction=undefined;this.continueMark=undefined;
    const menu=['title','avatar','profession','intro','end'].includes(view)||
      ((view==='controls'||view==='settings')&&this.optionsReturn==='title');
    this.world?.layer.setVisible(!menu);
    if(this.quietCase)this.audioEngine.track='silence';
    else if(view==='title')this.audioEngine.track='title';
    else if(view==='avatar')this.audioEngine.track='avatar';
    else if(view==='resolution'||view==='end')this.audioEngine.track='ending';
    else if(view==='dialog'&&this.chat?.node.mode==='importante')this.audioEngine.track='scene';
    else if(view==='world'||view==='case-intro'){
      this.audioEngine.track=this.campaign.mission(this.save!)?.id==='carta'?'mystery':'world';
    }
    if(view==='settings'){
      this.mobileUi.root.hidden=false;
      const settings=this.mobileUi.screen('Configuración de audio','quest-overlay');
      settings.append(audioSettings(this.audioEngine));
      this.mobileButton(settings,{label:'Volver',action:()=>this.back()});
      return;
    }
    if(view==='inventory'||view==='document'||view==='missions'){this.mobileUi.root.hidden=false;this.questOverlay(view);return;}
    if(view==='exit'){
      this.mobileUi.root.hidden=false;
      const panel=this.mobileUi.screen('¿Deseas guardar tu progreso antes de salir?');
      this.mobileButton(panel,{label:'Guardar y salir',action:()=>{
        if(this.save&&persist(this.save,undefined,this.campaign.id))this.leaveGame();
        else if(!panel.querySelector('[role=status]')){const status=element('p','No se pudo guardar. Puedes cancelar o volver al último punto guardado.');status.setAttribute('role','status');panel.append(status);}
      }});
      this.mobileButton(panel,{label:'Salir sin guardar los últimos cambios',action:()=>{this.save=load(undefined,this.campaign.id);this.leaveGame();}});
      this.mobileButton(panel,{label:'Cancelar',action:()=>this.show('pause')});
      return;
    }
    if(view==='museo'||view==='universo'){
      this.mobileUi.root.hidden=false;
      const render=()=>{
        if(this.view!==view||!this.save)return;
        this.museumUi!.museumScreen(this.mobileUi,this.save,view==='universo',()=>this.show('reflection'),
          ()=>this.show(view==='museo'?'universo':'museo'),()=>this.replay(),intereses=>{
            const save=this.save!;
            this.commit({...save,tourismChoices:{...save.tourismChoices,intereses}});
          });
      };
      if(this.museumUi)render();
      else void import('./museumUi.ts').then(module=>{this.museumUi=module;render();});
      return;
    }
    if(view==='tourism'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      tourismScreen(this.mobileUi,this.tourismStep,main,previous.tourismChoices??{},values=>{
        const next=this.campaign.submitTourism!(previous,this.tourismStep,values);
        if(next===previous||this.save!==previous)return;
        if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission){this.back();}
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.tourismStep=stage;this.show('tourism');});
      return;
    }
    if(view==='digital'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      digitalScreen(this.mobileUi,this.digitalStep,main,previous.digitalChoices??{},values=>{
        const next=this.campaign.submitDigital!(previous,this.digitalStep,values);
        if(next===previous||this.save!==previous)return;
        if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(this.digitalStep==='lanzamiento'){this.digitalOrigin='';this.digitalStep='tablero';this.show('digital');return;}
        if(previous.mission===next.mission){this.back();}
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.digitalStep=stage;this.show('digital');});
      return;
    }
    if(view==='logistics'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      logisticsScreen(this.mobileUi,this.logisticsStep,main,previous.logisticsChoices??{},values=>{
        const next=this.campaign.submitLogistics!(previous,this.logisticsStep,values);
        if(next===previous||this.save!==previous)return;
        if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission){this.back();}
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.logisticsStep=stage;this.show('logistics');});
      return;
    }
    if(view==='balance'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      balanceScreen(this.mobileUi,this.balanceStep,main,previous.balanceChoices??{},values=>{
        const next=this.campaign.submitBalance!(previous,this.balanceStep,values);
        if(next===previous)return;
        if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.balanceStep=stage;this.show('balance');});
      return;
    }
    if(view==='enterprise'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      enterpriseScreen(this.mobileUi,this.enterpriseStep,main,previous.enterpriseChoices??{},values=>{
        const next=this.campaign.submitEnterprise!(previous,this.enterpriseStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.enterpriseStep=stage;this.show('enterprise');});
      return;
    }
    if(view==='gastronomy'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      gastroScreen(this.mobileUi,this.gastroStep,main,previous.gastroChoices??{},values=>{
        const next=this.campaign.submitGastro!(previous,this.gastroStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.gastroStep=stage;this.show('gastronomy');});
      return;
    }
    if(view==='care'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      careScreen(this.mobileUi,this.careStep,main,previous.careChoices??{},values=>{
        const next=this.campaign.submitCare!(previous,this.careStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.careStep=stage;this.show('care');});
      return;
    }
    if(view==='energy'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      energyScreen(this.mobileUi,this.energyStep,main,previous.energyChoices??{},values=>{
        const next=this.campaign.submitEnergy!(previous,this.energyStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.energyStep=stage;this.show('energy');});
      return;
    }
    if(view==='aurora'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      auroraScreen(this.mobileUi,this.auroraStep,main,previous.auroraChoices??{},values=>{
        const next=this.campaign.submitAurora!(previous,this.auroraStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.auroraStep=stage;this.show('aurora');});
      return;
    }
    if(view==='automation'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      automationScreen(this.mobileUi,this.automationStep,main,previous.automationChoices??{},values=>{
        const next=this.campaign.submitAutomation!(previous,this.automationStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.automationStep=stage;this.show('automation');});
      return;
    }
    if(view==='webDesign'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      webScreen(this.mobileUi,this.webStep,main,previous.webChoices??{},values=>{
        const next=this.campaign.submitWeb!(previous,this.webStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.webStep=stage;this.show('webDesign');});
      return;
    }
    if(view==='support'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      supportScreen(this.mobileUi,this.supportStep,main,previous.supportChoices??{},values=>{
        const next=this.campaign.submitSupport!(previous,this.supportStep,values);
        if(next===previous)return;
        if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        const item=this.campaign.items.find(item=>next.evidence.includes(item.id)&&!previous.evidence.includes(item.id));
        if(!changed&&item)this.caseNotice={key:'evidence:'+item.id,mission:next.mission,title:'Nuevo documento',body:item.name,sound:'mission'};
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.supportStep=stage;this.show('support');});
      return;
    }
    if(view==='cloud'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      cloudScreen(this.mobileUi,this.cloudStep,main,previous.cloudChoices??{},values=>{
        const next=this.campaign.submitCloud!(previous,this.cloudStep,values);
        if(next===previous)return;
        if(previous.ending||next.mission<previous.mission){
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.cloudStep=stage;this.show('cloud');});
      return;
    }
    if(view==='marketApp'){
      this.mobileUi.root.hidden=false;
      const main=this.campaign.mission(this.save!)?.id??'';
      marketScreen(this.mobileUi,this.marketStep,main,this.save!.marketChoices??{},this.save!.market??initialMarket(),
        market=>this.commit({...this.save!,market}),values=>{
          const previous=this.save!;
          const next=this.campaign.submitMarket!(previous,this.marketStep,values);
          if(next===previous)return;
          if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
          const changed=this.progression(previous,next);
          const item=this.campaign.items.find(item=>next.evidence.includes(item.id)&&!previous.evidence.includes(item.id));
          if(!changed&&item)this.caseNotice={key:'evidence:'+item.id,mission:next.mission,title:'Nuevo documento',body:item.name,sound:'mission'};
          this.commit(next);
          if(previous.mission===next.mission)this.back();
          else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
        },()=>this.back(),stage=>{this.marketStep=stage;this.show('marketApp');});
      return;
    }
    if(view==='sentinel'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      sentinelScreen(this.mobileUi,this.sentinelStep,main,previous.sentinelChoices??{},values=>{
        const next=this.campaign.submitSentinel!(previous,this.sentinelStep,values);
        if(next===previous)return;
        if(previous.ending){
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        const newItem=this.campaign.items.find(item=>next.evidence.includes(item.id)&&!previous.evidence.includes(item.id));
        if(!changed&&newItem)this.caseNotice={key:'evidence:'+newItem.id,mission:next.mission,title:'Nueva evidencia',body:newItem.name,sound:'mission'};
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.sentinelStep=stage;this.show('sentinel');});
      return;
    }
    if(view==='dataScience'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,main=this.campaign.mission(previous)?.id??'';
      dataScienceScreen(this.mobileUi,this.dataStep,main,previous.dataChoices??{},values=>{
        const next=this.campaign.submitDataScience!(previous,this.dataStep,values);
        if(next===previous)return;
        if(previous.ending){
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission)this.back();
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.dataStep=stage;this.show('dataScience');});
      return;
    }
    if(view==='software'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      softwareScreen(this.mobileUi,this.softwareStep,previous.softwareChoices??{},values=>{
        const next=this.campaign.submitSoftware!(previous,this.softwareStep,values);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(previous.mission===next.mission){this.softwareStep='pruebas';this.show('software');}
        else if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),stage=>{this.softwareStep=stage;this.show('software');});
      return;
    }
    if(view==='dental'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      const main=this.campaign.mission(previous)?.id??'';
      dentalScreen(this.mobileUi,this.dentalStep,main,previous.dentalChoices??{},values=>{
        const next=this.campaign.submitDental!(previous,this.dentalStep,values);
        if(next===previous)return;
        if(previous.ending){
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        const newItem=this.campaign.items.find(item=>next.evidence.includes(item.id)&&!previous.evidence.includes(item.id));
        if(!changed&&newItem)this.caseNotice={key:'evidence:'+newItem.id,mission:next.mission,title:'Nuevo documento',body:newItem.name,sound:'mission'};
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');
        else if(main!==this.dentalStep){this.dentalStep=main;this.show('dental');}
        else this.show('world');
      },()=>this.back(),stage=>{this.dentalStep=stage;this.show('dental');});
      return;
    }
    if(view==='nutrition'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      nutritionScreen(this.mobileUi,this.nutritionStep,values=>{
        const next=this.campaign.submitNutrition!(previous,this.nutritionStep,values);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='nursing'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      nursingScreen(this.mobileUi,this.nursingStep,previous.nursingChoices?.[this.nursingStep]??[],values=>{
        const next=this.campaign.submitNursing!(previous,this.nursingStep,values);
        if(next===previous)return;
        if(previous.ending){
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='social'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      socialScreen(this.mobileUi,this.socialStep,previous.socialChoices??{},values=>{
        const next=this.campaign.submitSocial!(previous,this.socialStep,values);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back(),()=>{
        const group=element('div','','community-assembly');
        for(const id of ['mariana','rosa','miguel','carmen','lucia','gabriel','clara','andres','victoria']){
          const character=this.campaign.character(id);
          const seat=element('figure');
          seat.append(casePortrait(character,'serio',false),element('figcaption',character.name));
          group.append(seat);
        }
        return group;
      });
      return;
    }
    if(view==='education'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      educationScreen(this.mobileUi,this.educationStep,previous.educationChoices??{},values=>{
        const next=this.campaign.submitEducation!(previous,this.educationStep,values);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='trade'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      tradeScreen(this.mobileUi,this.tradeStep,previous.tradeChoices??{},values=>{
        const next=this.campaign.submitTrade!(previous,this.tradeStep,values);
        if(next===previous)return;
        if(previous.ending){
          const following=revisionSteps[revisionSteps.indexOf(this.tradeStep)+1];
          if(following){this.commit(next);this.tradeStep=following;this.show('trade');}
          else this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='graphic'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      graphicScreen(this.mobileUi,this.graphicStep,previous.graphicDesign??{},design=>{
        const next=this.campaign.submitGraphic!(previous,this.graphicStep,design);
        if(next===previous)return;
        if(previous.ending){
          const stages=['color','tipo','logo','cartel','formatos','manual','presentacion'];
          const following=stages[stages.indexOf(this.graphicStep)+1];
          if(following){this.commit(next);this.graphicStep=following;this.show('graphic');}
          else this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='marketing'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      marketingScreen(this.mobileUi,this.marketingStep,previous,values=>{
        const next=this.campaign.submitMarketing!(previous,this.marketingStep,values);
        if(next===previous)return;
        if(previous.ending){
          const revision=['estrategia','marca','anuncio','presupuesto','resultados'];
          const following=revision[revision.indexOf(this.marketingStep)+1];
          if(following){this.commit(next);this.marketingStep=following;this.show('marketing');}
          else this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='management'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      managementScreen(this.mobileUi,this.managementStep,previous.managementProjects??[],values=>{
        const next=this.campaign.submitManagement!(previous,this.managementStep,values);
        if(next===previous)return;
        if(previous.ending){
          const following=this.managementStep==='recursos'?'meses':this.managementStep==='meses'?'negociacion':undefined;
          if(following){this.commit(next);this.managementStep=following;this.show('management');}
          else this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='mining'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      miningScreen(this.mobileUi,this.campaign.mining!,this.miningStep,previous.miningBudget??[],previous.miningPlan??[],values=>{
        const next=this.campaign.submitMining!(previous,this.miningStep,values);
        if(next===previous)return;
        if(previous.ending){
          const step=this.miningStep==='presupuesto'?'simulador':this.miningStep==='simulador'?'plan':undefined;
          if(step){this.commit(next);this.miningStep=step;this.show('mining');}
          else this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='river'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!,river=this.campaign.river!;
      const initial=this.riverStep===river.network?previous.riverNetwork:previous.riverMeasures;
      riverScreen(this.mobileUi,river,this.riverStep,initial??[],values=>{
        const next=this.campaign.submitRiver!(previous,this.riverStep,values);
        if(next===previous)return;
        if(previous.ending){
          if(this.riverStep===river.network){this.commit(next);this.riverStep=river.restoration;this.show('river');}
          else this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
          return;
        }
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='electronics'){
      this.mobileUi.root.hidden=false;
      const previous=this.save!;
      electronicsScreen(this.mobileUi,this.campaign.electronics!,this.electronicsStep,previous.signalBoard,data=>{
        const next=this.campaign.submitElectronics!(previous,this.electronicsStep,data);
        if(next===previous)return;
        if(previous.ending){this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;}
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='mechanics'){
      this.mobileUi.root.hidden=false;
      const config=this.campaign.mechanics!;
      const pending=this.save!;
      mechanicsScreen(this.mobileUi,config,this.mechanicsStep,pending.mechanicalTrials??[],pending.mechanicalBudget??[],values=>{
        const next=this.campaign.submitMechanical!(pending,this.mechanicsStep,values);
        if(next===pending)return;
        if(this.revisingMechanics&&this.mechanicsStep===config.lab){
          this.commit(next);this.mechanicsStep=config.budget;this.show('mechanics');return;
        }
        if(this.revisingMechanics){
          this.revisingMechanics=false;
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});return;
        }
        const changed=this.progression(pending,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='process'){
      this.mobileUi.root.hidden=false;
      const process=this.campaign.process!;
      const previous=this.save!;
      const finish=(next:Save,detail?:string)=>{
        if(next===previous)return;
        const changed=this.progression(previous,next,detail);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      };
      productionScreen(this.mobileUi,process,this.campaign.mission(previous)?.id===process.inspection,previous.improvements??[],{
        inspect:id=>finish(this.campaign.submitProcess!(previous,id)),
        submit:ids=>{
          const next=this.campaign.submitImprovements!(previous,ids,this.revisingProcess);
          if(next===previous)return;
          if(!this.revisingProcess){finish(next);return;}
          this.revisingProcess=false;
          this.fade(async()=>{this.commit(next);await this.openWorld();this.show('world');});
        },
        back:()=>this.back()
      });
      return;
    }
    if(view==='planning'){
      this.mobileUi.root.hidden=false;
      reviewScreen(this.mobileUi,this.campaign.planning!,stages=>{
        const previous=this.save!;
        const next=this.campaign.submitReviewPlan!(previous,stages);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='plans'||view==='design'){
      this.mobileUi.root.hidden=false;
      const finish=(next:Save)=>{
        const previous=this.save!;
        if(next===previous)return;
        const changed=this.progression(previous,next,view==='plans'?'Recuperaste el plano del patio central.':undefined);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      };
      if(view==='plans')this.architectureUi!.comparePlans(this.mobileUi,selected=>finish(this.campaign.submitPlans!(this.save!,selected)),()=>this.back());
      else this.architectureUi!.architectureEditor(this.mobileUi,this.save!.design,cells=>{
        this.commit({...this.save!,design:cells});
      },cells=>finish(this.campaign.submitDesign!(this.save!,cells)),()=>this.back());
      return;
    }
    if(view==='household'||view==='policy'){
      this.mobileUi.root.hidden=false;
      const economy=this.campaign.economics!;
      const finish=(next:Save)=>{
        const old=this.save!;
        if(next===old)return;
        const changed=this.progression(old,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      };
      if(view==='household')householdScreen(this.mobileUi,economy.household,(expenses,balance)=>{
        finish(this.campaign.submitHousehold!(this.save!,expenses,balance));
      },()=>this.back());
      else policyScreen(this.mobileUi,economy.policy,allocations=>{
        finish(this.campaign.submitPolicy!(this.save!,allocations));
      },()=>this.back());
      return;
    }
    if(view==='calculation'){
      this.mobileUi.root.hidden=false;
      accountingScreen(this.mobileUi,this.campaign.calculation!,(revenue,result)=>{
        const old=this.save!;
        const next=this.campaign.submitCalculation!(old,revenue,result);
        if(next===old)return;
        const changed=this.progression(old,next,'Comparaste los resultados de ambos escenarios.');
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='gallery'){
      this.mobileUi.root.hidden=false;
      photoGallery(this.mobileUi,this.campaign.gallery!,this.galleryReturn==='document'?undefined:reviewed=>{
        const previous=this.save!;
        const next=this.campaign.submitGallery!(previous,reviewed);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='diagram'){
      this.mobileUi.root.hidden=false;
      const reports=this.campaign.items.filter(item=>this.save!.evidence.includes(item.id));
      diagramScreen(this.mobileUi,this.campaign.diagram!,reports,(reviewed,selected)=>{
        const previous=this.save!;
        const next=this.campaign.submitDiagram!(previous,reviewed,selected);
        if(next===previous)return;
        const changed=this.progression(previous,next);
        this.commit(next);
        if(changed)this.fade(()=>this.show('world'),'bands');else this.show('world');
      },()=>this.back());
      return;
    }
    if(view==='case-intro'||view==='board'||view==='epilogue'||view==='reflection'){
      this.mobileUi.root.hidden=false;
      const next=()=>{this.beat++;this.show(view);};
      if(view==='case-intro'&&!this.campaign.architecture)this.introTimer=this.time.delayedCall(2600,()=>{
        if(this.beat+1===this.campaign.presentation!.opening.length)this.endCaseIntro();
        else next();
      });
      caseScreen(view,this.mobileUi,this.campaign,this.save!,this.beat,(parent,entry)=>this.mobileButton(parent,entry),{
        next,
        skip:()=>this.endCaseIntro(),
        summary:()=>this.fade(()=>this.show('reflection')),
        back:()=>this.show('inventory'),
        saveLinks:links=>this.commit({...this.save!,links}),
        submit:links=>{
          const next=this.campaign.submit!(this.save!,links);
          this.progression(this.save!,next);this.commit(next);this.show('world');
        },
        replay:()=>this.replay(),
        revise:stage=>{
          if(this.campaign.tourism&&stage){
            if(stage==='museo'||stage==='universo')this.show(stage);
            else{this.tourismOrigin='';this.tourismStep=stage;this.show('tourism');}
          }else if(this.campaign.digital&&stage){
            this.digitalOrigin='';this.digitalStep=stage;this.show('digital');
          }else if(this.campaign.logistics&&stage){
            this.logisticsOrigin='';this.logisticsStep=stage;this.show('logistics');
          }else if(this.campaign.balance&&stage){
            this.balanceOrigin='';this.balanceStep=stage;this.show('balance');
          }else if(this.campaign.enterprise&&stage){
            this.enterpriseOrigin='';this.enterpriseStep=stage;this.show('enterprise');
          }else if(this.campaign.gastronomy&&stage){
            this.gastroOrigin='';this.gastroStep=stage;this.show('gastronomy');
          }else if(this.campaign.care&&stage){
            this.careOrigin='';this.careStep=stage;this.show('care');
          }else if(this.campaign.energy&&stage){
            this.energyOrigin='';this.energyStep=stage;this.show('energy');
          }else if(this.campaign.aurora&&stage){
            this.auroraOrigin='';this.auroraStep=stage;this.show('aurora');
          }else if(this.campaign.automation&&stage){
            this.automationOrigin='';this.automationStep=stage;this.show('automation');
          }else if(this.campaign.webDesign&&stage){
            this.webOrigin='';this.webStep=stage;this.show('webDesign');
          }else if(this.campaign.support&&stage){
            this.supportOrigin='';this.supportStep=stage;this.show('support');
          }else if(this.campaign.cloud&&stage){
            this.cloudOrigin='';this.cloudStep=stage;this.show('cloud');
          }else if(this.campaign.marketApp&&stage){
            this.marketOrigin='';this.marketStep=stage;this.show('marketApp');
          }else if(this.campaign.sentinel&&stage){
            this.sentinelOrigin='';this.sentinelStep=stage;this.show('sentinel');
          }else if(this.campaign.dataScience&&stage){
            this.dataStep=stage;this.show('dataScience');
          }else if(this.campaign.dental&&stage){
            this.dentalStep=stage;this.show('dental');
          }else if(this.campaign.nursing&&stage){
            this.nursingStep=stage;this.show('nursing');
          }else if(this.campaign.trade){
            this.tradeStep='ruta';this.show('trade');
          }else if(this.campaign.graphic){
            this.graphicStep='color';this.show('graphic');
          }else if(this.campaign.marketing){
            this.marketingStep='estrategia';this.show('marketing');
          }else if(this.campaign.management){
            this.managementStep='recursos';this.show('management');
          }else if(this.campaign.mining){
            this.miningStep='presupuesto';this.show('mining');
          }else if(this.campaign.river){
            this.riverStep=this.campaign.river.network;this.show('river');
          }else if(this.campaign.electronics){
            this.electronicsStep=this.campaign.electronics.lab;this.show('electronics');
          }else if(this.campaign.mechanics){
            this.revisingMechanics=true;this.mechanicsStep=this.campaign.mechanics.lab;this.show('mechanics');
          }else if(this.campaign.process){
            this.revisingProcess=true;this.show('process');
          }else this.openArchitecture('design',true);
        },
        saveInterests:architectureInterests=>this.commit({...this.save!,architectureInterests})
      });
      return;
    }
    if(view==='pause'||this.mode!=='desktop'||((this.campaign.board||this.campaign.architecture||this.campaign.process||this.campaign.mechanics||this.campaign.electronics||this.campaign.river||this.campaign.mining||this.campaign.management||this.campaign.marketing||this.campaign.graphic||this.campaign.trade||this.campaign.education||this.campaign.social||this.campaign.nursing||this.campaign.nutrition||this.campaign.dental||this.campaign.software||this.campaign.dataScience||this.campaign.sentinel||this.campaign.marketApp||this.campaign.cloud||this.campaign.support||this.campaign.webDesign||this.campaign.automation||this.campaign.aurora||this.campaign.energy||this.campaign.care||this.campaign.gastronomy||this.campaign.enterprise||this.campaign.balance||this.campaign.logistics||this.campaign.digital||this.campaign.tourism)&&(view==='dialog'||view==='resolution'))){this.mobileUi.root.hidden=false;this.mobileView(view);return;}
    switch(view){
      case 'title':this.titleArt();break;
      case 'avatar':this.selection();break;
      case 'profession':this.professionMenu();break;
      case 'intro':this.showIntro();break;
      case 'world':this.drawHud();break;
      case 'dialog':this.drawDialogue();break;
      case 'resolution':this.resolution();break;
      case 'end':this.ending();break;
      default:this.menuOverlay();
    }
  }
  update(t:number,dt:number){

    this.animation?.(t);
    this.flushCaseNotice();
    this.stage?.(t,!!this.chat?.reaction);
    if(this.view==='dialog'&&!this.blocked&&(this.text||this.mobileDialog)&&this.typed<this.line.length&&t>=this.nextType){
      const instant=this.reduceMotion.matches||!this.textDelay;
      this.typed=instant?this.line.length:Math.min(this.line.length,this.typed+2);
      const line=this.line.slice(0,this.typed);
      this.text?.setText(line);
      if(this.mobileDialog)this.mobileDialog.line.firstElementChild!.textContent=line;
      if(!instant&&this.typed%8===0)this.play('type');
      this.nextType=t+this.textDelay;
      if(this.typed===this.line.length)this.finishTyping();
    }
    this.continueMark?.setAlpha(this.reduceMotion.matches?1:.8+Math.sin(t/280)*.2);
    if(!this.world||this.view!=='world'||this.blocked)return;
    const down=(dir:string,key:string)=>this.keys[dir].isDown||this.keys[key].isDown||[...this.touch].some(code=>code.startsWith(dir+':'));
    const dx=Number(down('RIGHT','D'))-Number(down('LEFT','A'));
    const dy=Number(down('DOWN','S'))-Number(down('UP','W'));
    this.world.update(t,dt,dx,dy,(x,y)=>{
      if(!this.save)return;
      this.save.x=x;this.save.y=y;
      if(t-this.lastStep>230){this.lastStep=t;this.play('step');}
      
    });
    this.world.frame(this.cameras.main,this.mode,dt);
    if(this.mobileHud){
      const hint=this.world.near?.label??'';
      if(this.mobileHud.area.textContent!==this.world.area)this.mobileHud.area.textContent=this.world.area;
      this.mobileHud.hint.hidden=!hint;
      if(this.mobileHud.hint.textContent!==hint)this.mobileHud.hint.textContent=hint;
    }
    this.areaText?.setText(this.world.area);
    this.interaction?.setText(this.world.near?'E · '+this.world.near.label:this.saveAvailable?'':'Guardado local no disponible');
  }
}
