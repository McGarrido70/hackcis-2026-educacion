import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCampaign} from '../campaign.ts';
import {choose} from '../derecho.ts';
import {officeArt} from '../officeArt.ts';
import {canOccupy} from '../movement.ts';
import {fresh, load, persist} from '../state.ts';
import {assessDesign, planDifferences} from '../architecture.ts';

const raw=JSON.parse(readFileSync(new URL('./expediente.json',import.meta.url),'utf8'));
const story=makeCampaign(raw);
assert.equal(new Set(raw.endings.map(e=>e.id)).size,raw.endings.length);
assert.equal(raw.chapters.length,4);
for(const d of raw.dialogues){
  assert.ok(raw.characters[d.speaker]);
  assert.equal(d.choices.length,3);
  for(const c of d.choices)if(c.next)assert.ok(raw.dialogues.some(n=>n.id===c.next));
}

const noop=new Proxy({}, {get:()=>()=>noop});
const blocks=officeArt({add:{graphics:()=>noop,text:()=>noop}}, {add(){}},story.targets);
for(const t of story.targets)if(t.person)blocks.push({x:t.x-8,y:t.y-7,w:16,h:10});
function reachable(save,target){
  const door={x:533,y:328,w:48,h:8};
  const seen=new Set();
  const queue=[[121,496]];
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    if(Math.hypot(x-target.x,y-target.y)<(target.doc?35:55))return true;
    for(const [dx,dy] of [[0,3],[0,-3],[3,0],[-3,0]]){
      const nx=x+dx,ny=y+dy,key=ny*896+nx;
      if(!seen.has(key)&&canOccupy(nx,ny,880,29,529,blocks,story.interviewOpen(save)?undefined:door)){
        seen.add(key);queue.push([nx,ny]);
      }
    }
  }
  return false;
}
const data=new Map();
globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
function pick(save,id,index){
  const node=story.node(id,save);
  assert.ok(node,'Nodo habilitado: '+id);
  return choose(save,node.choices[index]);
}
for(const [contrast,plan,opening,final,ending] of [
  [0,0,0,0,'favorable'],[2,1,1,0,'favorable-urgencia'],[1,2,0,0,'pending'],[0,0,2,2,'unresolved']
]){
  let s={...fresh('leo'),alias:'Astro'};
  assert.equal(story.chapter(s),'Una visita inesperada');
  assert.equal(story.interviewOpen(s),false);
  assert.equal(story.node('escuchar',s),undefined);
  assert.ok(reachable(s,story.targets[0]));
  s=pick(s,'llegada',0);
  assert.ok(story.interviewOpen(s));
  assert.ok(reachable(s,story.targets.find(t=>t.person==='elena')));
  s=pick(s,'escuchar',1);
  assert.equal(story.chapter(s),'Algo no encaja');
  const item=story.targets.find(t=>t.doc==='carta');
  assert.equal(story.active(item,s),false);
  for(const id of ['expediente','anexo','registro']){
    assert.ok(reachable(s,story.targets.find(t=>t.doc===id)));
    s=story.take(s,id);
    if(id!=='registro')assert.equal(story.node('contrastar',s),undefined);
  }
  assert.equal(story.take(s,'expediente'),s);
  s=pick(s,'contrastar',contrast);
  assert.equal(story.chapter(s),'La carta anónima');
  assert.ok(story.active(item,s)&&reachable(s,item));
  s=story.take(s,'carta');
  s=pick(s,'preparar',plan);
  assert.equal(story.chapter(s),'La decisión');
  assert.ok(reachable(s,story.targets.find(t=>t.person==='torres')));
  s=pick(s,'reunion',opening);
  s=pick(s,'acuerdo',final);
  assert.equal(s.ending,ending);
  assert.equal(s.mission,7);
  assert.equal(s.evidence.length,4);
  assert.ok(story.ending(ending)[1].length);
  persist(s,false,story.id);
  assert.deepEqual(load(false,story.id),s);
  assert.equal(load(false,'original'),null);
}
console.log('Expediente 027: cuatro capítulos, rutas con colisiones, cuatro desenlaces y guardado verificados.');

const updated=JSON.parse(readFileSync(new URL('./expediente-v3.json',import.meta.url),'utf8'));
const campaign=makeCampaign(updated);
const updatedBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets);
for(const t of campaign.targets)if(t.person)updatedBlocks.push({x:t.x-8,y:t.y-7,w:16,h:10});
function checkAccess(save,target,activeCampaign=campaign,obstacles=updatedBlocks){
  const seen=new Set();
  const queue=[[121,496]];
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];
    if(Math.hypot(x-target.x,y-target.y)<(target.doc?35:55))return;
    for(const [dx,dy] of [[0,3],[0,-3],[3,0],[-3,0]]){
      const nx=x+dx,ny=y+dy,key=ny*896+nx;
      if(!seen.has(key)&&canOccupy(nx,ny,880,29,529,obstacles,activeCampaign.interviewOpen(save)?undefined:{x:533,y:328,w:48,h:8})){
        seen.add(key);queue.push([nx,ny]);
      }
    }
  }
  assert.fail('Objetivo inaccesible: '+target.label);
}
for(const [chronology,call,full,final,outcome] of [
  [1,1,true,1,'justice'],[0,1,false,1,'partial'],[1,0,true,1,'lesson'],
  [1,2,true,1,'lesson'],[1,1,true,0,'lesson'],[1,1,true,2,'lesson']
]){
  let s={...fresh('sol'),map:'office',introSeen:true};
  const pick=(id,index)=>{
    const node=campaign.node(id,s);
    assert.ok(node,id);
    assert.equal(node.choices.length,3);
    const target=campaign.targets.find(t=>campaign.targetNode(t,s)===id);
    if(target){assert.ok(campaign.active(target,s));checkAccess(s,target);}
    s=choose(s,node.choices[index]);
  };
  pick('recepcion',0);
  pick('entrevista',0);
  assert.deepEqual(s.evidence,['carta']);
  pick('fechas',chronology);
  pick('supervisor',0);
  pick('archivero',0);
  for(const t of campaign.targets.filter(t=>t.unlock==='archivo'))checkAccess(s,t);
  s=campaign.take(s,'expediente');
  const phone=campaign.targets.find(t=>t.only==='telefono');
  for(const id of ['queja','despido','correo']){
    assert.equal(campaign.active(phone,s),false);
    s=campaign.inspect(s,id);
  }
  pick('telefono',call);
  pick('aviso',0);
  pick('segunda-entrevista',0);
  s=campaign.submit(s,full?Object.fromEntries(updated.items.map(item=>[item.id,item.topic])):{});
  pick('decision',final);
  assert.equal(s.ending,outcome);
  assert.equal(s.mission,updated.missions.length);
  persist(s,false,campaign.id);
  assert.deepEqual(load(false,campaign.id),s);
}
console.log('El expediente 027 renovado: destinos alcanzables, lectura requerida, tablero, tres desenlaces y guardado verificados.');

const clinic=JSON.parse(readFileSync(new URL('./sintoma-invisible.json',import.meta.url),'utf8'));
const medicine=makeCampaign(clinic);
const clinicBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},medicine.targets,medicine.maps.roomNames,medicine.maps.theme);
for(const {x,y,person} of medicine.targets)if(person)clinicBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [interpretation,complete,decision,ending] of [
  [0,true,0,'coordinado'],[0,false,0,'faltante'],[2,true,0,'faltante'],
  [1,true,0,'precipitado'],[0,true,1,'precipitado'],[0,true,2,'precipitado']
]){
  let s={...fresh('sol'),map:'office',introSeen:true};
  const dialogue=(id,index)=>{
    const node=medicine.node(id,s);
    assert.equal(node?.choices.length,3);
    const target=medicine.targets.find(t=>medicine.active(t,s)&&medicine.targetNode(t,s)===id);
    assert.ok(target,id);
    checkAccess(s,target,medicine,clinicBlocks);
    s=choose(s,node.choices[index]);
  };
  dialogue('bienvenida',0);
  dialogue('mateo',1);
  s=medicine.inspect(s,'registro-mateo');
  dialogue('isabel',2);
  assert.equal(medicine.mission(s).id,'comparar');
  assert.equal(medicine.inspect(s,'registro-mateo'),s);
  s=medicine.inspect(s,'registro-isabel');
  assert.equal(medicine.chapter(s),'El tercer registro');
  dialogue('aviso',0);
  dialogue('andres',interpretation);
  dialogue('camila',0);
  dialogue('sofia',0);
  assert.equal(s.evidence.length,5);
  const links=complete?Object.fromEntries(clinic.items.map(item=>[item.id,item.topic])):{};
  s=medicine.submit(s,links);
  dialogue('decision',decision);
  assert.equal(s.ending,ending);
  assert.equal(s.mission,clinic.missions.length);
  persist(s,false,medicine.id);
  assert.deepEqual(load(false,medicine.id),s);
  assert.notEqual(load(false,campaign.id).ending,s.ending);
}
console.log('Medicina Humana: cuatro capítulos, rutas, inventario, tablero, tres desenlaces y guardado independiente verificados.');

const nexus=JSON.parse(readFileSync(new URL('./protocolo-cero.json',import.meta.url),'utf8'));
const systems=makeCampaign(nexus);
const nexusBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},systems.targets,systems.maps.roomNames,systems.maps.theme);
for(const {x,y,person} of systems.targets)if(person)nexusBlocks.push({x:x-8,y:y-7,w:16,h:10});
const componentIds=systems.diagram.components.map(component=>component.id);
for(const {from,to} of systems.diagram.connections)assert.ok(componentIds.includes(from)&&componentIds.includes(to));
assert.equal(nexus.chapters.length,4);
for(const [route,order,matching,complete,choice,ending] of [
  [0,['marcos','hugo','luciana'],true,true,1,'conectado'],
  [2,['luciana','marcos','hugo'],true,true,2,'provisional'],
  [0,['hugo','marcos','luciana'],false,true,1,'pendiente'],
  [2,['hugo','luciana','marcos'],true,false,2,'pendiente'],
  [0,['marcos','luciana','hugo'],true,true,0,'pendiente']
]){
  let s={...fresh('leo'),map:'office',introSeen:true};
  const talk=(id,index=0)=>{
    const node=systems.node(id,s);
    assert.equal(node?.choices.length,3);
    const target=systems.targets.find(t=>systems.active(t,s)&&systems.targetNode(t,s)===id);
    assert.ok(target,id);
    checkAccess(s,target,systems,nexusBlocks);
    s=choose(s,node.choices[index]);
  };
  talk('andrea');
  talk('daniel',route);
  assert.match(systems.objective(s),route===0?/Hugo/:/Luciana/);
  for(const id of order){
    talk(id);
    if(id!==order.at(-1)){
      const count=s.evidence.length;
      talk(id);
      assert.equal(s.evidence.length,count);
      assert.equal(systems.mission(s).id,'areas');
    }
  }
  assert.equal(systems.mission(s).id,'diagrama');
  const terminal=systems.targets.find(target=>target.activity==='diagram');
  assert.ok(systems.active(terminal,s));
  checkAccess(s,terminal,systems,nexusBlocks);
  assert.equal(systems.submitDiagram(s,componentIds.slice(1),systems.diagram.related),s);
  s=systems.submitDiagram(s,componentIds,matching?systems.diagram.related:['auth']);
  talk('compatibilidad');
  talk('camila');
  assert.equal(s.evidence.length,5);
  for(const id of s.evidence)s=systems.inspect(s,id);
  assert.equal(s.inspected.length,5);
  const links=complete?Object.fromEntries(nexus.items.map(item=>[item.id,item.topic])):{};
  s=systems.submit(s,links);
  talk('decision',choice);
  assert.equal(s.ending,ending);
  assert.equal(s.mission,nexus.missions.length);
  persist(s,false,systems.id);
  assert.deepEqual(load(false,systems.id),s);
  assert.ok(load(false,medicine.id)&&load(false,campaign.id));
}
console.log('Protocolo cero: rutas en distinto orden, cinco informes, diagrama, tres desenlaces y guardados separados verificados.');

const newsroom=JSON.parse(readFileSync(new URL('./noticia-nadie-publico.json',import.meta.url),'utf8'));
const journalism=makeCampaign(newsroom);
const pressBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},journalism.targets,journalism.maps.roomNames,journalism.maps.theme);
for(const {person,x,y} of journalism.targets)if(person)pressBlocks.push({x:x-8,y:y-7,w:16,h:10});
const photos=journalism.gallery.photos.map(p=>p.id);
assert.equal(photos.length,6);
assert.equal(newsroom.chapters.length,4);
for(const [headline,choice,verified,docFirst,ending] of [
  ['b',1,true,true,'publicada'],['b',2,true,false,'continua'],
  ['a',1,true,true,'detenida'],['c',1,true,false,'detenida'],
  ['b',1,false,false,'detenida'],['b',0,true,true,'detenida']
]){
  let s={...fresh('sol'),map:'office',introSeen:true};
  const talk=(id,option)=>{
    const node=journalism.node(id,s);
    assert.equal(node?.choices.length,3);
    const target=journalism.targets.find(t=>journalism.active(t,s)&&journalism.targetNode(t,s)===id);
    if(target)checkAccess(s,target,journalism,pressBlocks);
    s=choose(s,node.choices[option]);
    return node.choices[option].next;
  };
  talk('martin',0);
  talk('pista',0);
  const followUp=talk('claudia',2);
  assert.equal(followUp,'repregunta');
  assert.deepEqual(s.evidence,['comunicado']);
  talk(followUp,0);
  assert.deepEqual(s.evidence,['comunicado','testimonio','foto']);
  talk('nicolas',0);
  checkAccess(s,journalism.targets.find(t=>t.activity==='gallery'),journalism,pressBlocks);
  assert.equal(journalism.submitGallery(s,photos.slice(1)),s);
  s=journalism.submitGallery(s,photos);
  const readArchives=()=>{
    const doc=journalism.targets.find(t=>t.doc==='publicaciones');
    assert.ok(journalism.active(doc,s));
    checkAccess(s,doc,journalism,pressBlocks);
    s=journalism.take(s,doc.doc);
    s=journalism.inspect(s,doc.doc);
  };
  if(docFirst)readArchives();
  talk('camila',0);
  talk('esteban',2);
  if(!docFirst)readArchives();
  assert.equal(s.evidence.length,7);
  talk('giro',0);
  const links=verified?Object.fromEntries(newsroom.items.filter(item=>item.topic).map(item=>[item.id,item.topic])):{};
  assert.equal(journalism.submit(s,links),s);
  s=journalism.submit(s,{...links,headline});
  assert.ok(journalism.node('publicacion',s).text.startsWith(newsroom.board.headlines.find(h=>h.id===headline).reaction));
  talk('publicacion',choice);
  assert.equal(s.ending,ending);
  persist(s,false,journalism.id);
  assert.deepEqual(load(false,journalism.id),s);
  assert.ok(load(false,systems.id)&&load(false,medicine.id)&&load(false,campaign.id));
}
console.log('Comunicación: cuatro capítulos, repreguntas, galería, fuentes, titulares, tres desenlaces y guardado verificados.');

const center=JSON.parse(readFileSync(new URL('./detras-del-silencio.json',import.meta.url),'utf8'));
const psychology=makeCampaign(center);
const centerBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},psychology.targets,psychology.maps.roomNames,psychology.maps.theme);
for(const {person,x,y} of psychology.targets)if(person)centerBlocks.push({x:x-8,y:y-7,w:16,h:10});
const pages=psychology.gallery.photos.map(page=>page.id);
const notebook=psychology.targets.find(target=>target.activity==='gallery');
assert.equal(pages.length,4);
assert.equal(center.chapters.length,4);
for(const [opening,choice,complete,alternate,ending] of [
  [0,1,true,false,'voz'],[1,2,true,true,'paso'],[2,0,true,false,'escuchar'],[2,1,false,false,'escuchar']
]){
  let s={...fresh('sol'),map:'office',introSeen:true};
  const talk=(id,option=0)=>{
    const node=psychology.node(id,s);
    assert.equal(node?.choices.length,3);
    const target=psychology.targets.find(t=>psychology.active(t,s)&&psychology.targetNode(t,s)===id);
    if(target)checkAccess(s,target,psychology,centerBlocks);
    s=choose(s,node.choices[option]);
    return node.choices[option].next;
  };
  talk('inicio');
  assert.equal(psychology.active(notebook,s),false);
  assert.equal(psychology.submitGallery(s,pages),s);
  const followUp=talk('consentimiento');
  assert.equal(followUp,'adrian');
  assert.ok(s.flags.includes('permiso-entrevista'));
  talk(followUp,opening);
  assert.ok(s.evidence.includes('conversacion'));
  assert.equal(psychology.node('patricia',s),undefined);
  talk('supervision');
  assert.ok(s.flags.includes('permiso-entorno'));
  for(const id of opening%2?['gabriel','patricia','valentina']:['valentina','gabriel','patricia'])talk(id);
  talk('invitacion');
  assert.equal(psychology.active(notebook,s),false);
  talk('permiso');
  assert.ok(s.flags.includes('permiso-cuaderno'));
  assert.ok(psychology.active(notebook,s));
  checkAccess(s,notebook,psychology,centerBlocks);
  const withoutConsent={...s,flags:[]};
  assert.equal(psychology.submitGallery(withoutConsent,pages),withoutConsent);
  assert.equal(psychology.submitGallery(s,pages.slice(0,3)),s);
  s=psychology.submitGallery(s,pages);
  talk('compartir');
  assert.equal(s.evidence.length,6);
  for(const id of s.evidence)s=psychology.inspect(s,id);
  assert.equal(s.inspected.length,6);
  const links=complete?Object.fromEntries(center.items.filter(item=>item.topic).map(item=>[item.id,(alternate&&item.alternateTopics?.[0])||item.topic])):{};
  s=psychology.submit(s,links);
  talk('decision',choice);
  assert.equal(s.ending,ending);
  persist(s,false,psychology.id);
  assert.deepEqual(load(false,psychology.id),s);
  for(const previous of [journalism,systems,medicine,campaign])assert.ok(load(false,previous.id));
}
console.log('Psicología: cuatro capítulos, consentimiento, perspectivas, cuaderno, tres desenlaces y guardado verificados.');

const meridian=JSON.parse(readFileSync(new URL('./numeros-fantasma.json',import.meta.url),'utf8'));
const accounting=makeCampaign(meridian);
const accountingBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},accounting.targets,accounting.maps.roomNames,accounting.maps.theme);
for(const {person,x,y} of accounting.targets)if(person)accountingBlocks.push({x:x-8,y:y-7,w:16,h:10});
assert.equal(meridian.chapters.length,5);
for(const [opening,choice,complete,ending] of [[0,1,true,'claras'],[1,2,true,'claras'],[2,2,false,'pendiente'],[0,0,true,'costo']]){
  let s={...fresh('leo'),map:'office',introSeen:true};
  const talk=(id,option=0)=>{
    const node=accounting.node(id,s);
    assert.equal(node?.choices.length,3);
    const target=accounting.targets.find(t=>accounting.active(t,s)&&accounting.targetNode(t,s)===id);
    assert.ok(target,id);
    checkAccess(s,target,accounting,accountingBlocks);
    s=choose(s,node.choices[option]);
  };
  talk('inicio',opening);
  talk('carlos');
  talk('luciana');
  talk('emilio');
  const records=accounting.gallery.photos.map(record=>record.id);
  const archive=accounting.targets.find(t=>t.activity==='gallery');
  assert.ok(accounting.active(archive,s));
  checkAccess(s,archive,accounting,accountingBlocks);
  assert.equal(accounting.submitGallery(s,records.slice(1)),s);
  s=accounting.submitGallery(s,records);
  assert.ok(records.every(id=>s.evidence.includes(id)));
  talk('giro');
  const desk=accounting.targets.find(t=>t.activity==='calculation');
  assert.ok(accounting.active(desk,s));
  checkAccess(s,desk,accounting,accountingBlocks);
  assert.equal(accounting.submitCalculation(s,580000,330000),s);
  assert.equal(accounting.submitCalculation(s,850000,330000),s);
  s=accounting.submitCalculation(s,580000,60000);
  assert.ok(s.flags.includes('calculo-revisado'));
  talk('reunion');
  s=accounting.submit(s,complete?Object.fromEntries(meridian.items.filter(item=>item.topic).map(item=>[item.id,item.topic])):{d1:'respaldo'});
  talk('decision',choice);
  assert.equal(s.ending,ending);
  persist(s,false,accounting.id);
  assert.deepEqual(load(false,accounting.id),s);
  for(const prior of [psychology,journalism,systems,medicine,campaign])assert.ok(load(false,prior.id));
}
console.log('Contabilidad: cinco capítulos, seis registros, cálculo, auditoría, tres desenlaces y guardado verificados.');

const institute=JSON.parse(readFileSync(new URL('./precio-de-sobrevivir.json',import.meta.url),'utf8'));
const economics=makeCampaign(institute);
const economicsBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},economics.targets,economics.maps.roomNames,economics.maps.theme);
for(const {person,x,y} of economics.targets)if(person)economicsBlocks.push({x:x-8,y:y-7,w:16,h:10});
const policies=[
  [{alimentos:4000000,rutas:5000000,negocios:1000000},2,true,'recuperacion'],
  [{alimentos:2500000},0,true,'prioridad'],
  [{transporte:2300000,rutas:1000000},1,true,'prioridad'],
  [{alimentos:4000000,rutas:5000000},2,false,'respaldo'],
  [{negocios:3000000},0,true,'respaldo']
];
for(const [allocation,strategy,wellSupported,ending] of policies){
  let s={...fresh('iris'),map:'office',introSeen:true};
  const talk=(id,choice=0)=>{
    const node=economics.node(id,s);
    assert.equal(node?.choices.length,3);
    const target=economics.targets.find(t=>economics.active(t,s)&&economics.targetNode(t,s)===id);
    assert.ok(target,id);
    checkAccess(s,target,economics,economicsBlocks);
    s=choose(s,node.choices[choice]);
  };
  const activity=id=>{
    const target=economics.targets.find(t=>t.activity===id);
    assert.ok(economics.active(target,s));
    checkAccess(s,target,economics,economicsBlocks);
  };
  talk('inicio',strategy);
  for(const id of strategy===1?['sergio','rosa','miguel']:['miguel','rosa','sergio'])talk(id);
  talk('elisa');activity('household');
  assert.equal(economics.submitHousehold(s,2050,50),s);
  assert.equal(economics.submitHousehold(s,1850,150),s);
  s=economics.submitHousehold(s,2050,-50);
  activity('gallery');
  const series=economics.gallery.photos.map(photo=>photo.id);
  assert.equal(economics.submitGallery(s,series.slice(1)),s);
  s=economics.submitGallery(s,series);
  assert.ok(s.evidence.includes('series'));
  activity('diagram');
  s=economics.submitDiagram(s,economics.diagram.components.map(c=>c.id),wellSupported?economics.diagram.related:['fuel']);
  talk('sintesis');talk('clara');activity('policy');
  assert.equal(economics.submitPolicy(s,{alimentos:4000000,rutas:5000000,transporte:2000000}),s);
  assert.equal(economics.submitPolicy(s,{rutas:5100000}),s);
  assert.equal(economics.submitPolicy(s,{alimentos:-100000}),s);
  assert.equal(economics.submitPolicy(s,{alimentos:123}),s);
  s=economics.submitPolicy(s,allocation);
  talk('decision',strategy);
  assert.equal(s.ending,ending);
  persist(s,false,economics.id);
  assert.deepEqual(load(false,economics.id),s);
  for(const prior of [accounting,psychology,journalism,systems,medicine,campaign])assert.ok(load(false,prior.id));
}
console.log('Economía: cuatro capítulos, presupuesto familiar, series, hipótesis, límites de política pública, tres desenlaces y guardado verificados.');

const aurea=JSON.parse(readFileSync(new URL('./los-planos-del-olvido.json',import.meta.url),'utf8'));
const architecture=makeCampaign(aurea);
assert.deepEqual(aurea.characters.victoria,meridian.characters.victoria);
const architectureBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},
  architecture.targets,architecture.maps.roomNames,architecture.maps.theme);
for(const {person,x,y} of architecture.targets)if(person)architectureBlocks.push({x:x-8,y:y-7,w:16,h:10});
const layout=Array(36).fill('');
for(const [index,id] of [[2,'entrada'],[8,'pasillo'],[14,'pasillo'],[20,'pasillo'],[7,'servicios'],
  [9,'local'],[13,'biblioteca'],[15,'patio'],[19,'cultura']])layout[index]=id;
const mirrored=layout.map((_,index)=>layout[Math.floor(index/6)*6+5-index%6]);
const excessive=layout.map(id=>id||'cultura');
assert.equal(assessDesign(layout).used,67);
assert.deepEqual(assessDesign(layout).issues,[]);
assert.deepEqual(assessDesign(mirrored).issues,[]);
assert.ok(assessDesign(excessive).used>100);
const disconnected=layout.slice();
disconnected[14]='';
assert.match(assessDesign(disconnected).issues.join(' '),/pasillos continuos/);
for(const [cells,decision,reason,ending] of [
  [layout,1,1,'integracion'],[mirrored,0,0,'posibilidades'],[layout,2,2,'posibilidades'],
  [excessive,1,1,'revision'],[disconnected,2,2,'revision']
]){
  let s={...fresh('iris'),map:'office',introSeen:true};
  const targetFor=test=>{
    const target=architecture.targets.find(t=>architecture.active(t,s)&&test(t));
    assert.ok(target,architecture.objective(s));
    checkAccess(s,target,architecture,architectureBlocks);
  };
  const talk=(id,index=0,internal=false)=>{
    if(!internal)targetFor(t=>architecture.targetNode(t,s)===id);
    const node=architecture.node(id,s);
    assert.ok(node?.choices[index],id);
    s=choose(s,node.choices[index]);
    return node.choices[index].next;
  };
  talk('inicio',decision);talk('memoria');talk('archivo');
  assert.equal(architecture.inspect(s,'inexistente'),s);
  for(const id of ['original','registro'])s=architecture.inspect(s,id);
  assert.equal(architecture.mission(s).id,'documentos');
  s=architecture.inspect(s,'fotos');targetFor(t=>t.activity==='plans');
  const parts=planDifferences.map(part=>part.id);
  assert.equal(architecture.submitPlans(s,parts.slice(1)),s);
  s=architecture.submitPlans(s,parts);
  assert.ok(s.evidence.includes('recuperado'));
  talk('hallazgo');
  for(const id of decision===1?['bruno','tomas']:['tomas','bruno'])talk(id);
  talk('sintesis');
  let next=talk('cliente');
  while(next)next=talk(next,0,true);
  targetFor(t=>t.activity==='design');
  assert.equal(architecture.submitDesign(s,['pendiente']),s);
  s=architecture.submitDesign(s,cells);
  const defense=talk('decision',decision);
  talk(defense,reason,true);
  assert.equal(s.ending,ending);
  assert.equal(s.mission,aurea.missions.length);
  persist(s,false,architecture.id);
  assert.deepEqual(load(false,architecture.id),s);
  for(const prior of [economics,accounting,psychology,journalism,systems,medicine,campaign])assert.ok(load(false,prior.id));
}
console.log('Arquitectura: capítulos, rutas, archivo, planos, presupuesto, tres desenlaces y guardado verificados.');

const bridge=JSON.parse(readFileSync(new URL('./cimientos-de-la-verdad.json',import.meta.url),'utf8'));
const civil=makeCampaign(bridge);
const bridgeBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},civil.targets,civil.maps.roomNames,civil.maps.theme);
for(const {person,x,y} of civil.targets)if(person)bridgeBlocks.push({x:x-8,y:y-7,w:16,h:10});
assert.equal(bridge.chapters.length,5);
for(const [decision,complete,ending] of [[1,true,'responsabilidad'],[2,true,'tiempo'],[0,true,'apresurada'],[1,false,'apresurada']]){
  let s={...fresh('iris'),map:'office'};
  const talk=(id,option=0,chained=false)=>{
    const node=civil.node(id,s);
    assert.equal(node?.choices.length,3);
    if(!chained){
      const target=civil.targets.find(t=>civil.active(t,s)&&civil.targetNode(t,s)===id);
      assert.ok(target,id);
      checkAccess(s,target,civil,bridgeBlocks);
    }
    s=choose(s,node.choices[option]);
    return node.choices[option].next;
  };
  talk('inicio');talk('jorge');talk('daniela');talk('marcos');talk('paula');
  checkAccess(s,civil.targets.find(t=>t.activity==='gallery'),civil,bridgeBlocks);
  const records=civil.gallery.photos.map(record=>record.id);
  assert.equal(civil.submitGallery(s,records.slice(1)),s);
  s=civil.submitGallery(s,records);
  assert.ok(records.every(id=>s.evidence.includes(id)));
  talk('firma');talk('informe');
  const links=complete?Object.fromEntries(bridge.items.filter(i=>i.topic).map(i=>[i.id,i.topic])):{};
  s=civil.submit(s,links);
  checkAccess(s,civil.targets.find(t=>t.activity==='planning'),civil,bridgeBlocks);
  const stages={documentos:0,evaluacion:1,certificados:1,equipo:decision%2,informe:2,autoridades:3};
  assert.equal(civil.submitReviewPlan(s,{...stages,autoridades:2}),s);
  assert.equal(civil.submitReviewPlan(s,{...stages,certificados:0}),s);
  s=civil.submitReviewPlan(s,stages);
  const next=talk('reunion');
  assert.equal(next,'victoria');
  talk(next,0,true);talk('decision',decision);
  assert.equal(s.ending,ending);
  assert.deepEqual(s.reviewStages,stages);
  persist(s,false,civil.id);
  assert.deepEqual(load(false,civil.id),s);
  assert.ok(load(false,architecture.id));
}
console.log('Ingeniería Civil: cinco capítulos, destinos, documentos, clasificación, revisión paralela y tres desenlaces verificados.');

const factory=JSON.parse(readFileSync(new URL('./fabrica-que-nunca-duerme.json',import.meta.url),'utf8'));
const industrial=makeCampaign(factory);
const {productionModel}=await import('../production.ts');
const baseProcess=productionModel(industrial.process,[]);
assert.equal(baseProcess.capacity,700);
assert.equal(baseProcess.bottlenecks[0].id,'ensamblaje');
assert.equal(productionModel(industrial.process,['ensamblaje']).capacity,900);
assert.equal(productionModel(industrial.process,['ensamblaje','calidad']).capacity,1000);
assert.equal(productionModel(industrial.process,['ensamblaje','calidad','almacen','bienestar','empaquetado']).valid,false);
const plantBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},industrial.targets,industrial.maps.roomNames,industrial.maps.theme);
for(const {person,x,y} of industrial.targets)if(person)plantBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [improvements,choice,ending] of [
  [['ensamblaje','calidad','almacen','bienestar'],1,'aprende'],[['ensamblaje'],2,'siguiente'],
  [['empaquetado'],1,'esfuerzo'],[['ensamblaje','calidad','bienestar'],0,'esfuerzo']
]){
  let s={...fresh('iris'),map:'office'};
  const check=filter=>{
    const target=industrial.targets.find(t=>industrial.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,industrial,plantBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    const node=industrial.node(id,s);
    assert.equal(node?.choices.length,3);
    if(!chained)check(t=>industrial.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
    return node.choices[index].next;
  };
  talk('inicio');talk('diego');talk('ramiro');talk('luis');talk('natalia');
  check(t=>t.activity==='process');
  assert.equal(industrial.submitProcess(s,'recepcion'),s);
  s=industrial.submitProcess(s,'ensamblaje');
  assert.ok(s.evidence.includes('diagrama'));
  talk('monica');talk('sintesis');
  check(t=>t.activity==='process');
  assert.equal(industrial.submitImprovements(s,industrial.process.upgrades.map(u=>u.id)),s);
  s=industrial.submitImprovements(s,improvements);
  const next=talk('reunion');assert.equal(next,'ramiro-final');talk(next,0,true);
  talk('decision',choice);
  assert.equal(s.ending,ending);
  if(ending==='siguiente'){
    s=industrial.submitImprovements(s,['ensamblaje','calidad','bienestar'],true);
    talk('decision',1);
    assert.equal(s.ending,'aprende');
  }
  persist(s,false,industrial.id);
  assert.deepEqual(load(false,industrial.id),s);
  assert.ok(load(false,civil.id));
}
console.log('Ingeniería Industrial: cinco capítulos, capacidad, presupuesto, revisión y tres desenlaces verificados.');

const atlas=JSON.parse(readFileSync(new URL('./maquina-imposible.json',import.meta.url),'utf8'));
const mechanical=makeCampaign(atlas);
const atlasBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},mechanical.targets,mechanical.maps.roomNames,mechanical.maps.theme);
for(const {person,x,y} of mechanical.targets)if(person)atlasBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [pattern,programs,decision,ending] of [[0,['pruebas','termica'],1,'comprendida'],[0,['seguimiento'],2,'hipotesis'],[1,['pruebas','termica'],1,'rapida'],[0,['pruebas','termica'],0,'rapida']]){
  let s={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=mechanical.targets.find(t=>mechanical.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,mechanical,atlasBlocks);
  };
  const talk=(id,index=0)=>{
    const node=mechanical.node(id,s);
    assert.equal(node?.choices.length,3);
    access(t=>mechanical.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
  };
  talk('inicio');talk('sofia');talk('mateo');talk('gabriela');talk('esteban');
  access(t=>t.activity==='mechanics');
  assert.equal(mechanical.submitMechanical(s,'modelo',['1']),s);
  s=mechanical.submitMechanical(s,'modelo',['0','1','2','3','4']);
  talk('valeria');access(t=>t.activity==='gallery');
  s=mechanical.submitGallery(s,['a','b','c']);
  talk('patron',pattern);talk('equipo');access(t=>t.activity==='mechanics');
  assert.equal(mechanical.submitMechanical(s,'laboratorio',[[2,2,2]]),s);
  s=mechanical.submitMechanical(s,'laboratorio',[[2,2,2],[2,0,0]]);
  assert.equal(mechanical.submitMechanical(s,'propuesta',atlas.mechanics.programs.map(p=>p.id)),s);
  s=mechanical.submitMechanical(s,'propuesta',programs);
  talk('ramiro');talk('decision',decision);
  assert.equal(s.ending,ending);
  if(ending==='hipotesis'){
    s=mechanical.submitMechanical(s,'laboratorio',[[2,2,2],[2,0,0]]);
    s=mechanical.submitMechanical(s,'propuesta',['pruebas','termica']);
    talk('decision',2);
    assert.equal(s.ending,'comprendida');
  }
  persist(s,false,mechanical.id);
  assert.deepEqual(load(false,mechanical.id),s);
}
console.log('Ingeniería Mecánica: rutas, gráficos, ensayos, presupuesto, revisión y tres desenlaces verificados.');

const quantum=JSON.parse(readFileSync(new URL('./senal-perdida.json',import.meta.url),'utf8'));
const electronics=makeCampaign(quantum);
const quantumBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},electronics.targets,electronics.maps.roomNames,electronics.maps.theme);
for(const {person,x,y} of electronics.targets)if(person)quantumBlocks.push({x:x-8,y:y-7,w:16,h:10});
const signalBoard={cells:['luz','ajuste','procesador','comunicacion','pantalla','','',''],links:[[0,1],[1,2],[2,3],[3,4]]};
for(const [scenarioAnswers,decision,ending] of [[[0,1,2],1,'conectada'],[[0,0,2],2,'recuperar'],[[0,1,2],0,'sin-verificar']]){
  let s={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=electronics.targets.find(t=>electronics.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,electronics,quantumBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    const node=electronics.node(id,s);
    assert.equal(node?.choices.length,3);
    if(!chained)access(t=>electronics.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
    return node.choices[index].next;
  };
  talk('inicio');talk('lucia');talk('samuel');talk('daniel');talk('adrian');
  access(t=>t.activity==='electronics');
  assert.equal(electronics.submitElectronics(s,'recorrido',['1','0','2','3','4']),s);
  s=electronics.submitElectronics(s,'recorrido',['0','1','2','3','4']);
  talk('samuel');access(t=>t.activity==='gallery');
  assert.equal(electronics.submitGallery(s,['a','b']),s);
  s=electronics.submitGallery(s,['a','b','c']);
  talk('patron');talk('giro');
  access(t=>t.activity==='electronics');
  assert.equal(electronics.submitElectronics(s,'editor',{...signalBoard,links:[[0,4]]}),s);
  s=electronics.submitElectronics(s,'editor',signalBoard);
  access(t=>t.activity==='electronics');
  assert.equal(electronics.submitElectronics(s,'laboratorio',[0,1]),s);
  s=electronics.submitElectronics(s,'laboratorio',scenarioAnswers);
  talk(talk('reunion'),0,true);talk('decision',decision);
  assert.equal(s.ending,ending);
  persist(s,false,electronics.id);
  assert.deepEqual(load(false,electronics.id),s);
  if(ending==='recuperar'){
    s=electronics.submitElectronics(s,'laboratorio',[0,1,2]);
    talk('decision',1);
    assert.equal(s.ending,'conectada');
  }
}
console.log('Ingeniería Electrónica: etapas, gráficos, cadena funcional, escenarios y tres desenlaces verificados.');

const terra=JSON.parse(readFileSync(new URL('./rio-perdio-color.json',import.meta.url),'utf8'));
const environmental=makeCampaign(terra);
const terraBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},environmental.targets,environmental.maps.roomNames,environmental.maps.theme);
for(const {person,x,y} of environmental.targets)if(person)terraBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [network,measures,decision,ending] of [
 [['A','B','C','D','tiempo'],['residuos','educacion','seguimiento'],1,'futuro'],
 [['C'],['vegetacion'],2,'continua'],
 [['A','B','D','tiempo'],['residuos','educacion','seguimiento'],0,'sin-evidencia']
]){
  let s={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=environmental.targets.find(t=>environmental.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,environmental,terraBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    const node=environmental.node(id,s);
    assert.equal(node?.choices.length,3);
    if(!chained)access(t=>environmental.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
    return node.choices[index].next;
  };
  const activity=(id,selection)=>{
    access(t=>t.activity==='river');
    const next=environmental.submitRiver(s,id,selection);
    assert.equal(next.mission,s.mission+1);
    s=next;
  };
  talk('inicio');talk('esteban');talk('rosa');talk('camila');talk('gabriel');
  const stations=['A','B','C','D','E'];
  assert.equal(environmental.submitRiver(s,'mapa',stations.slice(1)),s);
  activity('mapa',stations);
  talk('mariana');activity('laboratorio',[...stations,'sectores']);talk('metodo');
  assert.equal(environmental.submitRiver(s,'red',['A','A']),s);
  assert.equal(environmental.submitRiver(s,'red',['E']),s);
  activity('red',network);activity('recuperacion',measures);
  talk(talk('reunion'),0,true);talk('decision',decision);
  assert.equal(s.ending,ending);
  persist(s,false,environmental.id);
  assert.deepEqual(load(false,environmental.id),s);
  if(ending==='continua'){
    s=environmental.submitRiver(s,'red',['A','B','C','tiempo']);
    s=environmental.submitRiver(s,'recuperacion',['residuos','educacion','seguimiento']);
    talk('decision',2);
    assert.equal(s.ending,'futuro');
  }
}
console.log('Ingeniería Ambiental: estaciones, indicadores, red, medidas, revisión y tres desenlaces verificados.');

const cordillera=JSON.parse(readFileSync(new URL('./secreto-montana.json',import.meta.url),'utf8'));
const mining=makeCampaign(cordillera);
const miningBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},mining.targets,mining.maps.roomNames,mining.maps.theme);
for(const {person,x,y} of mining.targets)if(person)miningBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[1,'comprendida'],[2,'diferente'],[0,'apresurada']]){
  let s={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=mining.targets.find(t=>mining.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,mining,miningBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    const node=mining.node(id,s);
    assert.equal(node?.choices.length,3);
    if(!chained)access(t=>mining.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
    return node.choices[index].next;
  };
  const activity=(id,values)=>{
    access(t=>t.activity==='mining');
    const next=mining.submitMining(s,id,values);
    assert.equal(next.mission,s.mission+1);
    s=next;
  };
  const budget=cordillera.mining.programs.map(p=>p.id);
  const priorities=cordillera.mining.priorities.map(()=> 'primero');
  talk('inicio');talk('isabel');talk('luciana');talk('hector');talk('rodrigo');
  assert.equal(mining.submitMining(s,'muestras',['0','1','2','4','3']),s);
  activity('muestras',['0','1','2','3','4']);
  activity('mapa',['A','B','C','D','E']);talk('giro');
  assert.equal(mining.submitMining(s,'presupuesto',[...budget,'geologia']),s);
  activity('presupuesto',budget);
  assert.equal(mining.submitMining(s,'simulador',['60','10','45','comparar']),s);
  activity('simulador',['60','10','-45','comparar']);
  assert.equal(mining.submitMining(s,'plan',priorities.map((v,i)=>i===2?'pendiente':v)),s);
  activity('plan',priorities);
  talk(talk('reunion'),0,true);talk('decision',choice);
  assert.equal(s.ending,ending);
  persist(s,false,mining.id);
  assert.deepEqual(load(false,mining.id),s);
  if(ending==='apresurada'){
    s=mining.submitMining(s,'presupuesto',budget);
    s=mining.submitMining(s,'simulador',['60','10','-45','comparar']);
    s=mining.submitMining(s,'plan',priorities);
    talk('decision',1);
    assert.equal(s.ending,'comprendida');
  }
}
console.log('Ingeniería de Minas: muestras, mapa, presupuesto, balances, salvaguardas, revisión y tres desenlaces verificados.');

const aurora=JSON.parse(readFileSync(new URL('./empresa-borde-abismo.json',import.meta.url),'utf8'));
const management=makeCampaign(aurora);
const {swot,managementMetrics}=await import('../management.ts');
const auroraBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},management.targets,management.maps.roomNames,management.maps.theme);
for(const {person,x,y} of management.targets)if(person)auroraBlocks.push({x:x-8,y:y-7,w:16,h:10});
assert.deepEqual(managementMetrics([],[]),[250,280,68,45,62,80]);
assert.ok(managementMetrics([], [1,1,1])[2]>managementMetrics([], [0,0,0])[2]);
for(const [projects,turns,deal,choice,ending] of [
 [['operaciones','personas','finanzas'],['1','1','1'],'independiente',1,'renacimiento'],
 [['operaciones','personas','finanzas'],['2','2','1'],'alianza',2,'renacimiento'],
 [['finanzas'],['1','0','1'],'adquisicion',2,'oportunidad'],
 [['operaciones','personas','finanzas'],['1','1','1'],'alianza',0,'crisis']
]){
  let s={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=management.targets.find(t=>management.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,management,auroraBlocks);
  };
  const talk=(id,index=0)=>{
    const node=management.node(id,s);
    assert.equal(node?.choices.length,3);
    access(t=>management.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
  };
  const activity=(id,values)=>{
    access(t=>t.activity==='management');
    const next=management.submitManagement(s,id,values);
    assert.equal(next.mission,s.mission+1);
    s=next;
  };
  talk('inicio');talk('fernando');talk('mateo');talk('lucia');talk('daniela');talk('ricardo');
  activity('organigrama',[]);talk('alberto');activity('historia',[]);
  assert.equal(management.submitManagement(s,'foda',['fortalezas']),s);
  activity('foda',swot.map(([,key])=>key));
  assert.equal(management.submitManagement(s,'recursos',['comercial','operaciones','personas','finanzas','coordinacion']),s);
  activity('recursos',projects);activity('meses',turns);talk('victoria');
  activity('negociacion',[deal,'finanzas']);talk('decision',choice);
  assert.equal(s.ending,ending);
  persist(s,false,management.id);
  assert.deepEqual(load(false,management.id),s);
  if(ending==='oportunidad'){
    s=management.submitManagement(s,'recursos',['operaciones','personas','finanzas']);
    s=management.submitManagement(s,'meses',['1','1','1']);
    s=management.submitManagement(s,'negociacion',['independiente','finanzas']);
    talk('decision',1);
    assert.equal(s.ending,'renacimiento');
  }
}
console.log('Administración: cinco capítulos, FODA, presupuesto, turnos, negociación, guardado y tres desenlaces verificados.');

const prisma=JSON.parse(readFileSync(new URL('./marca-que-nadie-recuerda.json',import.meta.url),'utf8'));
const marketing=makeCampaign(prisma);
const {campaignResults}=await import('../marketing.ts');
const prismaBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},marketing.targets,marketing.maps.roomNames,marketing.maps.theme);
for(const {person,x,y} of marketing.targets)if(person)prismaBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [fit,decision,ending] of [[true,1,'identidad'],[false,2,'descubrir'],[true,0,'ruido']]){
  let s={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=marketing.targets.find(t=>marketing.active(t,s)&&filter(t));
    assert.ok(target);
    checkAccess(s,target,marketing,prismaBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    const node=marketing.node(id,s);
    assert.equal(node?.choices.length,3);
    if(!chained)access(t=>marketing.targetNode(t,s)===id);
    s=choose(s,node.choices[index]);
    return node.choices[index].next;
  };
  const activity=(id,values)=>{
    access(t=>t.activity==='marketing');
    const next=marketing.submitMarketing(s,id,values);
    assert.equal(next.mission,s.mission+1);
    s=next;
  };
  talk('inicio');talk('nicolas');talk('luciana');talk('daniela');talk('bruno');talk('valeria');
  const metrics=['4','1.2','166.67','9600','Hubo visibilidad, pero poca conversión'];
  assert.equal(marketing.submitMarketing(s,'embudo',['4','1','166.67','9600',metrics[4]]),s);
  activity('embudo',metrics);
  activity('perfiles',['Andrea','Diego','Mariana','Gabriel']);
  talk('encuesta');
  const mix=['Andrea',fit?'Comodidad':'Diseño','Accesible','Tienda digital','Contenido informativo'];
  const brand=['Ruta','▲','#bd428c','#ffcb68','Moderna','Cada día, una nueva ruta.'];
  const ad=['Uso cotidiano','Comodidad','Conoce el producto','Cuadrada'];
  const budget=['tienda','investigacion','medicion'];
  activity('estrategia',mix);activity('marca',brand);activity('anuncio',ad);
  assert.equal(marketing.submitMarketing(s,'presupuesto',['tienda','investigacion','publicidad','video','medicion']),s);
  activity('presupuesto',budget);
  const metricsPreview=campaignResults(s);
  assert.deepEqual(campaignResults(s),metricsPreview);
  assert.equal(metricsPreview.coherent,fit);
  if(fit){assert.ok(metricsPreview.views<1000000);assert.ok(metricsPreview.purchases>120);}
  activity('resultados',[]);
  talk(talk('reunion'),0,true);talk('decision',decision);
  assert.equal(s.ending,ending);
  persist(s,false,marketing.id);
  assert.deepEqual(load(false,marketing.id),s);
  if(ending==='descubrir'){
    s=marketing.submitMarketing(s,'estrategia',['Andrea','Comodidad',...mix.slice(2)]);
    assert.deepEqual(s.brand,brand);
    s=marketing.submitMarketing(s,'resultados',[]);
    talk('decision',2);assert.equal(s.ending,'identidad');
  }
}
console.log('Marketing: fuentes, embudo, edición, presupuesto, resultados deterministas y tres desenlaces verificados.');

const graphicStory=JSON.parse(readFileSync(new URL('./identidad-olvidada.json',import.meta.url),'utf8'));
const graphic=makeCampaign(graphicStory);
const graphicBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},graphic.targets,graphic.maps.roomNames,graphic.maps.theme);
for(const {person,x,y} of graphic.targets)if(person)graphicBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [clear,choice,ending] of [[true,1,'vive'],[false,2,'obra'],[true,0,'mensaje']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=graphic.targets.find(t=>graphic.active(t,save)&&filter(t));
    assert.ok(target,graphic.mission(save)?.id);checkAccess(save,target,graphic,graphicBlocks);
  };
  const talk=(id,index=0)=>{
    access(t=>graphic.targetNode(t,save)===id);
    save=choose(save,graphic.node(id,save).choices[index]);
  };
  const palette=['#342657','#fff1ce','#eb806e'];
  const poster=['Logotipo','Institución','Título','Subtítulo','Fecha','Lugar'].map((shape,i)=>({shape,x:50,y:12+i*15,size:18,angle:0,color:clear?palette[0]:palette[1]}));
  const design={palette,type:['Display','Sans','26','16','0','center','700'],logo:[{...poster[0],shape:'●'}],poster,formats:{'Cartel vertical':poster,'Publicación cuadrada':poster}};
  const activity=stage=>{
    access(t=>t.activity==='graphic');
    const next=graphic.submitGraphic(save,stage,design);
    assert.equal(next.mission,save.mission+1);save=next;
  };
  talk('inicio');for(const id of ['elena','nicolas','clara','adrian','amelia'])talk(id);
  activity('archivo');talk('giro');
  for(const stage of ['color','tipo','logo','cartel','formatos','manual','presentacion'])activity(stage);
  talk('reunion');activity('ciudad');talk('decision',choice);
  assert.equal(save.ending,ending);
  persist(save,false,graphic.id);assert.deepEqual(load(false,graphic.id),save);
  if(ending!=='vive'){
    const revised=graphic.submitGraphic(save,'presentacion',design);
    assert.equal(revised.ending,undefined);
    assert.deepEqual(revised.graphicDesign,design);
  }
}
console.log('Diseño Gráfico: capítulos, creatividades, contraste, revisión y desenlaces verificados.');

const atlasTrade=JSON.parse(readFileSync(new URL('./cargamento-nunca-llego.json',import.meta.url),'utf8'));
const trade=makeCampaign(atlasTrade);
const tradeBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},trade.targets,trade.maps.roomNames,trade.maps.theme);
for(const {person,x,y} of trade.targets)if(person)tradeBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [route,choice,ending] of [['directa',1,'horizonte'],['conexion',2,'horizonte'],['conexion',1,'pendiente'],['aerea',0,'detenido']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=trade.targets.find(t=>trade.active(t,save)&&filter(t));
    assert.ok(target,trade.mission(save)?.id);checkAccess(save,target,trade,tradeBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    const node=trade.node(id,save);
    assert.equal(node?.choices.length,3);
    if(!chained)access(t=>trade.targetNode(t,save)===id);
    save=choose(save,node.choices[index]);
    return node.choices[index].next;
  };
  const activity=(stage,values)=>{
    access(t=>t.activity==='trade');
    const next=trade.submitTrade(save,stage,values);
    assert.equal(next.mission,save.mission+1);save=next;
  };
  talk('inicio');for(const id of ['daniela','diego','camila','fernando','oliver'])talk(id);
  assert.equal(trade.submitTrade(save,'documentos',['99','10','Lista de empaque']),save);
  activity('documentos',['100','10','Lista de empaque']);
  talk('original');talk('giro');
  activity('condiciones',['FCA','FOB','CIF']);activity('mercados',['Sudamérica','Costo logístico']);
  activity('ruta',[route]);
  assert.equal(trade.submitTrade(save,'calculos',['38000','12000','37000','13000','46000','5000']),save);
  const costs=['38000','12000','37000','13000','46000','4000'];
  activity('calculos',costs);
  talk(talk('llamada',2),0,true);
  const risks=[...Array.from({length:6},()=>['Media','Alto']).flat(),'Revisión documental'];
  activity('riesgos',risks);
  assert.equal(trade.submitTrade(save,'presupuesto',['Investigación de mercados','Coordinación logística','Revisión documental','Riesgos y seguros','Adaptación del producto']),save);
  activity('presupuesto',['Coordinación logística','Revisión documental']);
  talk('reunion');talk('decision',choice);
  assert.equal(save.ending,ending);
  persist(save,false,trade.id);assert.deepEqual(load(false,trade.id),save);
  if(ending==='pendiente'){
    for(const [stage,values] of [['ruta',['directa']],['calculos',costs],['ajuste',['Explicar el retraso y la ruta','Calendario y responsabilidades']],['riesgos',risks],['presupuesto',['Coordinación logística']]])save=trade.submitTrade(save,stage,values);
    assert.equal(save.ending,undefined);
    talk('decision',1);assert.equal(save.ending,'horizonte');
  }
}
console.log('Negocios Internacionales: documentos, rutas, costos, negociación, riesgos, presupuesto, revisión y tres desenlaces verificados.');

const {archive,themes,works,resources}=await import('../education.ts');
const schoolStory=JSON.parse(readFileSync(new URL('./salon-dejo-aprender.json',import.meta.url),'utf8'));
const school=makeCampaign(schoolStory);
const schoolBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},school.targets,school.maps.roomNames,school.maps.theme);
for(const {person,x,y} of school.targets)if(person)schoolBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[1,'preguntar'],[2,'ajustes'],[0,'pendiente']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=school.targets.find(t=>school.active(t,save)&&filter(t));
    assert.ok(target,school.mission(save)?.id);checkAccess(save,target,school,schoolBlocks);
  };
  const talk=(id,index=0)=>{
    access(t=>school.targetNode(t,save)===id);
    const node=school.node(id,save);
    assert.equal(node?.choices.length,3);
    save=choose(save,node.choices[index]);
  };
  const activity=(stage,values)=>{
    access(t=>t.activity==='education');
    const next=school.submitEducation(save,stage,values);
    assert.equal(next.mission,save.mission+1,stage);save=next;
  };
  talk('inicio');
  for(const id of ['diego','valentina','mateo','adrian','lucia'])talk(id);
  talk('clara');activity('archivo',[...archive]);talk('giro');
  const [topic,goal]=themes[0];
  assert.equal(school.submitEducation(save,'plan',[topic,'Inicio','Inicio','Desarrollo','Desarrollo','Desarrollo','Desarrollo','Desarrollo','Cierre','Cierre',goal]),save);
  activity('plan',[topic,'Inicio','Inicio','Desarrollo','Sin incluir','Sin incluir','Sin incluir','Sin incluir','Cierre','Cierre',goal]);
  activity('clase',['1','1','0']);activity('pizarra',['aplicado']);
  activity('aula',['Semicírculo','Mesa común accesible','Parejas','Pasillos despejados','Frente visible','Disponible de varias maneras','Instrucciones escritas','Tiempo adicional']);
  activity('evaluacion',works.flatMap(work=>['Claridad',work[2]]));
  assert.equal(school.submitEducation(save,'recursos',resources.map(([name])=>name)),save);
  activity('recursos',choice===1?['Recursos de accesibilidad','Evaluación y seguimiento']:[]);
  talk('reunion');talk('decision',choice);
  assert.equal(save.ending,ending);
  assert.ok(save.evidence.includes('cuaderno')&&save.evidence.includes('evaluacion'));
  persist(save,false,school.id);assert.deepEqual(load(false,school.id),save);
}
console.log('Educación: acceso, testimonios, actividades, presupuesto, tres desenlaces y guardado verificados.');

const {records:communityRecords,needs:communityNeeds,places:communityPlaces,cards:communityCards,projects:communityProjects,budget:communityBudget,indicators:communityIndicators,resources:communityResources}=await import('../social.ts');
const communityStory=JSON.parse(readFileSync(new URL('./barrio-nadie-escuchaba.json',import.meta.url),'utf8'));
const community=makeCampaign(communityStory);
const communityBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},community.targets,community.maps.roomNames,community.maps.theme);
for(const {person,x,y} of community.targets)if(person)communityBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [projectIndex,choice,ending] of [[0,1,'acuerdo'],[1,2,'piloto'],[2,0,'pendiente']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=community.targets.find(t=>community.active(t,save)&&filter(t));
    assert.ok(target,community.mission(save)?.id);checkAccess(save,target,community,communityBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    if(!chained)access(t=>community.targetNode(t,save)===id);
    const node=community.node(id,save);
    assert.equal(node?.choices.length,3);
    save=choose(save,node.choices[index]);
    return node.choices[index].next;
  };
  const activity=(stage,values)=>{
    access(t=>t.activity==='social');
    const next=community.submitSocial(save,stage,values);
    assert.equal(next.mission,save.mission+1,stage);save=next;
  };
  talk('inicio',projectIndex);
  for(const id of ['andres','carmen','rosa','lucia','miguel'])talk(id);
  activity('entrevista',['0','1','0']);
  assert.equal(community.submitSocial(save,'archivo',[communityRecords[4][0]]),save);
  activity('archivo',communityRecords.map(([id])=>id));
  talk(talk(talk('giro'),0,true),0,true);
  assert.equal(community.submitSocial(save,'mapa',communityNeeds.map(()=> '0,0')),save);
  activity('mapa',communityNeeds.map(([,options])=>options.slice(-2).join(',')));
  activity('diagnostico',communityCards.map(([,category])=>String(category)));
  const p=communityProjects[projectIndex];
  activity('proyecto',[p.name,p.objective,p.participants[1],...p.activities.slice(0,2),communityPlaces[p.partners.at(-1)][0],communityResources[0],p.outcome]);
  assert.equal(community.submitSocial(save,'presupuesto',communityBudget.map(([name])=>name)),save);
  activity('presupuesto',projectIndex===1?['Capacitación laboral']:['Coordinación institucional','Seguimiento y evaluación']);
  activity('asamblea',['1','0','1']);
  activity('evaluacion',[communityIndicators[0][0],p.outcome,communityIndicators[2][0]]);
  talk('decision',choice);
  assert.equal(save.ending,ending);
  assert.ok(['informe','propuesta','mapa','diagnostico'].every(id=>save.evidence.includes(id)));
  persist(save,false,community.id);assert.deepEqual(load(false,community.id),save);
}
console.log('Trabajo Social: acceso, ocho actividades, tres proyectos, tres desenlaces y guardado verificados.');

const nursingData=await import('../nursing.ts');
const nursingStory=JSON.parse(readFileSync(new URL('./horas-nadie-veia.json',import.meta.url),'utf8'));
const nursing=makeCampaign(nursingStory);
const nursingBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},nursing.targets,nursing.maps.roomNames,nursing.maps.theme);
for(const {person,x,y} of nursing.targets)if(person)nursingBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [recommendation,expected] of [[1,'importar'],[2,'mejorar'],[0,'esperando']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=nursing.targets.find(t=>nursing.active(t,save)&&filter(t));
    assert.ok(target,nursing.mission(save)?.id);checkAccess(save,target,nursing,nursingBlocks);
  };
  const talk=(id,index=0,chained=false)=>{
    if(!chained)access(t=>nursing.targetNode(t,save)===id);
    const node=nursing.node(id,save);
    assert.equal(node?.choices.length,3);
    save=choose(save,node.choices[index]);
    return node.choices[index].next;
  };
  const activity=(stage,values)=>{
    access(t=>t.activity==='nursing');
    const next=nursing.submitNursing(save,stage,values);
    assert.equal(next.mission,save.mission+1,stage);save=next;
  };
  talk('inicio',recommendation);
  for(const id of ['daniel','isabel','carmen','mateo'])talk(id);
  activity('valoracion',nursingData.needs.map(options=>options.slice(0,2).join(',')));
  talk('andres');
  activity('registros',nursingData.findings.map(([,answer])=>answer));
  talk(talk(talk('giro'),0,true),0,true);
  activity('plan',['0,4','1,2','1,3','2,5']);
  const schedule=['Avisado a Elena',nursingData.slots[2][0],nursingData.slots[3][0]];
  assert.equal(nursing.submitNursing(save,'turno',schedule.slice(1)),save);
  assert.equal(nursing.submitNursing(save,'turno',['Avisado a Elena',...nursingData.slots.map(([label])=>label)]),save);
  activity('turno',recommendation===2?[schedule[0],nursingData.slots[0][0]]:schedule);
  const report=nursingData.handoff.map(([,category,verify])=>category+':'+verify);
  assert.equal(nursing.submitNursing(save,'comunicacion',report.map(row=>row.replace(':true',':false'))),save);
  activity('comunicacion',report);
  activity('educacion',['0','1','0']);
  activity('entorno',[nursingData.environment[2][0]]);
  assert.equal(nursing.submitNursing(save,'presupuesto',nursingData.budget.map(([name])=>name)),save);
  activity('presupuesto',['Coordinación de cambios de turno','Seguimiento de necesidades pendientes']);
  talk('decision',recommendation);
  assert.equal(save.ending,expected);
  assert.ok(['informe','valoracion','pendientes','plan','relevo'].every(id=>save.evidence.includes(id)));
  persist(save,false,nursing.id);assert.deepEqual(load(false,nursing.id),save);
  if(expected==='mejorar'){
    const before=save;
    save=nursing.submitNursing(save,'turno',schedule);
    assert.equal(save.ending,undefined);
    assert.deepEqual(save.nursingChoices,{...before.nursingChoices,turno:schedule});
    talk('decision',1);assert.equal(save.ending,'importar');
  }
}
console.log('Enfermería: acceso, ocho actividades, confidencialidad en el relevo, tres desenlaces, revisión y guardado verificados.');

const nutritionData=await import('../nutrition.ts');
const nutritionStory=JSON.parse(readFileSync(new URL('./alimento-detras-etiqueta.json',import.meta.url),'utf8'));
const nutrition=makeCampaign(nutritionStory);
const nutritionBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},nutrition.targets,nutrition.maps.roomNames,nutrition.maps.theme);
for(const {person,x,y} of nutrition.targets)if(person)nutritionBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [index,recommendation,ending] of [[0,1,'informada'],[1,2,'ajustes'],[2,0,'pendiente'],[2,2,'informada']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=nutrition.targets.find(t=>nutrition.active(t,save)&&filter(t));
    assert.ok(target,nutrition.mission(save)?.id);checkAccess(save,target,nutrition,nutritionBlocks);
  };
  const talk=(id,choice=0,chained=false)=>{
    if(!chained)access(t=>nutrition.targetNode(t,save)===id);
    const node=nutrition.node(id,save);
    assert.equal(node?.choices.length,3);
    save=choose(save,node.choices[choice]);
    return node.choices[choice].next;
  };
  const activity=(stage,values)=>{
    access(t=>t.activity==='nutrition');
    const next=nutrition.submitNutrition(save,stage,values);
    assert.equal(next.mission,save.mission+1,stage);save=next;
  };
  talk('inicio',index);
  for(const id of ['elena','carmen','mariana','rosa','miguel'])talk(id);
  activity('envases',nutritionData.labels.map(([name])=>name));
  talk(talk(talk('giro'),0,true),0,true);
  assert.equal(nutrition.submitNutrition(save,'etiquetas',['0','0','0','0']),save);
  activity('etiquetas',nutritionData.claims.map(([,category])=>String(category)));
  activity('mercado',nutritionData.stalls.map(([name])=>name));
  assert.equal(nutrition.submitNutrition(save,'canasta',nutritionData.basket.map(([name])=>name)),save);
  activity('canasta',['Papa','Lentejas','Verduras variadas']);
  activity('preparacion',['Sopa de casa',nutritionData.formats[1],nutritionData.contexts[0],nutritionData.notes[0],'Camote','Papa','Lentejas']);
  activity('orientacion',['0','1','1']);
  const p=nutritionData.projects[index];
  activity('proyecto',[p[0],p[1],nutritionData.audiences[index],p[2],p[3],nutritionData.partners[index],nutritionData.resources[index],p[6]]);
  assert.equal(nutrition.submitNutrition(save,'recursos',nutritionData.budget.map(([name])=>name)),save);
  activity('recursos',ending==='ajustes'?[]:[nutritionData.budget[[0,3,4][index]][0],'Materiales informativos accesibles','Seguimiento y evaluación']);
  talk('decision',recommendation);
  assert.equal(save.ending,ending);
  assert.ok(['encuesta','comunicacion','interpretacion','canasta'].every(id=>save.evidence.includes(id)));
  persist(save,false,nutrition.id);assert.deepEqual(load(false,nutrition.id),save);
}
console.log('Nutrición: acceso, ocho actividades, tres proyectos, límites de presupuesto, desenlaces y guardado verificados.');

const dentalData=await import('../dental.ts');
const dentalStory=JSON.parse(readFileSync(new URL('./misterio-sonrisas-perdidas.json',import.meta.url),'utf8'));
const dental=makeCampaign(dentalStory);
const dentalBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},dental.targets,dental.maps.roomNames,dental.maps.theme);
for(const {person,x,y} of dental.targets)if(person)dentalBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [decision,expected] of [[2,'puertas'],[1,'transformacion'],[0,'espera']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=dental.targets.find(t=>dental.active(t,save)&&filter(t));
    assert.ok(target,dental.mission(save)?.id);checkAccess(save,target,dental,dentalBlocks);
  };
  const talk=(id,choice=0,chained=false)=>{
    if(!chained)access(t=>dental.targetNode(t,save)===id);
    const node=dental.node(id,save);assert.equal(node?.choices.length,3);
    save=choose(save,node.choices[choice]);return node.choices[choice].next;
  };
  const activity=(stage,values,required=true)=>{
    access(t=>t.activity==='dental');
    const next=dental.submitDental(save,stage,values);
    assert.notEqual(next,save);
    assert.equal(next.mission,save.mission+Number(required),stage);save=next;
  };
  talk('inicio',decision);
  for(const id of ['mariana','lucia','rosa','carmen','mateo'])talk(id);
  assert.equal(dental.submitDental(save,'anatomia',[]),save);
  if(decision!==2)activity('instrumental',dentalData.instruments.map(([,,tag])=>String(tag)),false);
  activity('anatomia',dentalData.matches.map(([,answer])=>answer));
  talk('daniel');activity('archivo',dentalData.files.map(([name])=>name));talk(talk('giro'),0,true);
  if(decision!==2)activity('observaciones',dentalData.observations.map(([,tag])=>String(tag)),false);
  activity('odontograma',dentalData.cases.flatMap(([, ...cards])=>cards.map(([,tag])=>String(tag))));
  activity('comunicacion',['0','1','1']);
  assert.equal(dental.submitDental(save,'presupuesto',dentalData.budget.map(([name])=>name)),save);
  if(decision===1)activity('presupuesto',['Talleres de educación bucal'],false);
  activity('prevencion',[dentalData.formats[decision],dentalData.titles[0],dentalData.visuals[0],dentalData.materials[0][0]]);
  talk('decision',decision);assert.equal(save.ending,expected);
  assert.ok(['atlas','proyecto','registro','material'].every(id=>save.evidence.includes(id)));
  persist(save,false,dental.id);assert.deepEqual(load(false,dental.id),save);
  if(expected!=='puertas'){
    const before=save;
    save=dental.submitDental(save,'presupuesto',['Talleres de educación bucal','Coordinación de horarios y citas']);
    assert.equal(save.ending,undefined);
    assert.deepEqual(save.dentalChoices,{...before.dentalChoices,presupuesto:['Talleres de educación bucal','Coordinación de horarios y citas']});
    talk('decision',2);assert.equal(save.ending,'puertas');
  }
}
console.log('Odontología: acceso, herramientas opcionales, anatomía, registros, tres desenlaces, revisión y guardado verificados.');

const softwareData=await import('../software.ts');
const softwareStory=JSON.parse(readFileSync(new URL('./codigo-nadie-comprendia.json',import.meta.url),'utf8'));
const software=makeCampaign(softwareStory);
const softwareBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},software.targets,software.maps.roomNames,software.maps.theme);
for(const {person,x,y} of software.targets)if(person)softwareBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [decision,ready,expected] of [[2,true,'demostracion'],[2,false,'revision'],[1,true,'revision'],[0,true,'bloqueado']]){
  let save={...fresh('iris'),map:'office'};
  const access=filter=>{
    const target=software.targets.find(t=>software.active(t,save)&&filter(t));
    assert.ok(target,software.mission(save)?.id);checkAccess(save,target,software,softwareBlocks);
  };
  const talk=(id,choice=0,chained=false)=>{
    if(!chained)access(t=>software.targetNode(t,save)===id);
    const node=software.node(id,save);assert.equal(node?.choices.length,3);
    save=choose(save,node.choices[choice]);return node.choices[choice].next;
  };
  const activity=(stage,values)=>{
    access(t=>t.activity==='software');
    const next=software.submitSoftware(save,stage,values);
    assert.equal(next.mission,save.mission+1,stage);save=next;
  };
  talk('inicio',decision);
  for(const id of ['valeria','marcos','hugo','luciana','bruno'])talk(id);
  activity('requisitos',[...softwareData.requirements.map((_,i)=>i<6?'Funcional':'No funcional'),softwareData.precise[0]]);
  activity('codigo',['0','1','1']);
  activity('repositorio',softwareData.versions.map(([id])=>id));talk(talk('giro'),0,true);
  activity('depurar',['1','1','1','1']);
  activity('arquitectura',['Entrada','Núcleo','Apoyo','Apoyo','Apoyo','Apoyo','0:1','1:2','1:3','1:4']);
  const pending=softwareData.testResults(save.softwareChoices);
  assert.equal(pending[2],false);
  assert.equal(software.submitSoftware(save,'pruebas',Array(8).fill('true')),save);
  const editing=software.submitSoftware(save,'codigo',['0','0','1']);
  assert.equal(editing.mission,save.mission);
  save=editing;
  const results=softwareData.testResults(save.softwareChoices);
  assert.ok(results.every(Boolean));
  activity('pruebas',results.map(String));
  activity('versiones',['desarrollo',...softwareData.changes]);
  const [project,first,second]=softwareData.projects[decision];
  activity('prototipo',[project,project,'Cian','◆',softwareData.homes[0],softwareData.navigation[0],first,second]);
  const assignments=softwareData.tasks.map((_,i)=>i===5||(ready&&i===6)?'Completado':'Pendiente');
  assert.equal(software.submitSoftware(save,'kanban',[...assignments,...softwareData.capacity.map(([name])=>name)]),save);
  activity('kanban',[...assignments,'Pruebas automatizadas',...(ready?['Revisión de privacidad']:[])]);
  talk('decision',decision);assert.equal(save.ending,expected);
  persist(save,false,software.id);assert.deepEqual(load(false,software.id),save);
}
console.log('Ingeniería de Software: acceso, nueve actividades, pruebas dependientes de decisiones, revisión, lanzamiento y guardado verificados.');

const ds=await import('../dataScience.ts');
const close=(value,expected,tolerance=1e-8)=>assert.ok(Math.abs(value-expected)<tolerance,value+' ≠ '+expected);
assert.deepEqual(ds.descriptive(ds.times),{average:33,median:30,mode:[30],min:20,max:50,range:30,variance:81,deviation:9});
const line=ds.linear([1,2,3],[4,6,8]);
close(line.slope,2);close(line.intercept,2);close(line.correlation,1);
close(ds.linear([1,2,3],[8,6,4]).correlation,-1);
assert.equal(ds.linear([1,1,1],[4,6,8]).correlation,null);
close(1-ds.normalCdf(1),.158655,1e-6);
close(ds.normalCdf(1)-ds.normalCdf(-1),.682689,1e-6);
assert.deepEqual(Object.values(ds.splits).map(rows=>rows.length),[42,9,9]);
assert.equal(new Set(Object.values(ds.splits).flat().map(row=>row.id)).size,60);
const exact=ds.fit([{x:[0,0],y:3},{x:[1,0],y:5},{x:[0,1],y:7},{x:[1,1],y:9}],[0,1]);
close(exact([2,3]),19);close(ds.mae([{x:[0,0],y:2},{x:[1,0],y:8}],exact),2);
const errors=ds.models.map(model=>ds.mae(ds.splits.validation,ds.fits(model,[0,1,2,3])));
assert.ok(errors[2]<errors[1]&&errors[1]<errors[0]);

const dataStory=JSON.parse(readFileSync(new URL('./patron-invisible.json',import.meta.url),'utf8'));
const dataCampaign=makeCampaign(dataStory);
const dataBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},dataCampaign.targets,dataCampaign.maps.roomNames,dataCampaign.maps.theme);
for(const {person,x,y} of dataCampaign.targets)if(person)dataBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'revelado'],[1,'hipotesis'],[0,'equivocada']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=dataCampaign.targets.find(t=>dataCampaign.active(t,save)&&filter(t));
  assert.ok(target,dataCampaign.mission(save)?.id);checkAccess(save,target,dataCampaign,dataBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>dataCampaign.targetNode(t,save)===id);
  const node=dataCampaign.node(id,save);assert.equal(node?.choices.length,3);
  save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='dataScience');
  const next=dataCampaign.submitDataScience(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);
  save=next;
 };
 talk('inicio',choice);
 for(const id of ['clara','diego','valeria','alejandro','daniel'])talk(id);
 assert.equal(dataCampaign.submitDataScience(save,'limpieza',ds.cleanActions.map((v,i)=>i===1?'Sustituir por cero':v)),save);
 activity('limpieza',ds.cleanActions);
 activity('estadistica',['Mediana','Moda','La media sube'],false);
 activity('normal',['Modelo aproximado'],false);
 activity('graficos',['Dispersión','Viajes','Turquesa','Completa','Todos','Etiquetas',...ds.chartTypes,'Interpretado','Vehículos']);
 talk('hipotesis',1);activity('regresion',['Asociación, no causalidad','45'],false);
 activity('obras',['Comparado']);talk('giro');
 activity('modelo',choice===1?[ds.models[0]]:[ds.models[2],'0','1','2','3']);
 activity('sobreajuste',['Comparar validación'],false);
 activity('tablero',['Viajes','Violeta','Media','Registros válidos','Gráfico','Mapa','Tabla','Todos','Todas']);
 activity('etica',['1','0','1']);talk('decision',choice);
 assert.equal(save.ending,ending);
 persist(save,false,dataCampaign.id);assert.deepEqual(load(false,dataCampaign.id),save);
 if(ending!=='revelado'){
  const before=save;
  save=dataCampaign.submitDataScience(save,'modelo',[ds.models[2],'0','1','2','3']);
  assert.equal(save.ending,undefined);
  assert.deepEqual(save.dataChoices,{...before.dataChoices,modelo:[ds.models[2],'0','1','2','3']});
  talk('decision',2);assert.equal(save.ending,'revelado');
 }
}
console.log('Ciencia de Datos: estadística, regresión, probabilidad, particiones, tres modelos, acceso, revisión, desenlaces y guardado verificados.');

const sentinelData=await import('../sentinel.ts');
assert.equal(await sentinelData.fingerprint('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
assert.notEqual(await sentinelData.fingerprint('Copia A'),await sentinelData.fingerprint('Copia B'));
const sentinelStory=JSON.parse(readFileSync(new URL('./proyecto-centinela.json',import.meta.url),'utf8'));
const sentinel=makeCampaign(sentinelStory);
const sentinelBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},sentinel.targets,sentinel.maps.roomNames,sentinel.maps.theme);
for(const {person,x,y} of sentinel.targets)if(person)sentinelBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'vigilante'],[1,'continua'],[0,'falsa']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=sentinel.targets.find(t=>sentinel.active(t,save)&&filter(t));
  assert.ok(target,sentinel.mission(save)?.id);checkAccess(save,target,sentinel,sentinelBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>sentinel.targetNode(t,save)===id);
  const node=sentinel.node(id,save);assert.equal(node?.choices.length,3);
  save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='sentinel');
  const next=sentinel.submitSentinel(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);
 for(const id of ['valeria','hugo','sofia','luciana','daniel'])talk(id);
 activity('alertas',sentinelData.alerts.map(([,tag])=>sentinelData.classifications[tag]));
 activity('principios',sentinelData.situations.map(([,tags])=>tags.join(',')));
 activity('registros',['E03','E04','E05']);talk('sospecha',1);talk('gabriel');talk('giro');
 assert.equal(sentinel.submitSentinel(save,'permisos',Array(25).fill('Administrar')),save);
 activity('permisos',sentinelData.access.flat().map(id=>sentinelData.permissions[id]));
 activity('riesgos',sentinelData.risks.map(([, ,p,i,measure])=>[sentinelData.levels[p],sentinelData.levels[i],measure].join('|')));
 if(choice!==0){
  activity('red',sentinelData.defenses.map(row=>sentinelData.nodes[row[2]]),false);
  activity('cripto',['Cifrado','Huella','Firma','Autenticación'],false);
  assert.equal(sentinel.submitSentinel(save,'centro',sentinelData.budget.map(([name])=>name)),save);
  activity('centro',sentinelData.budget.slice(0,3).map(([name])=>name),false);
 }
 talk('andrea');
 activity('respuesta',sentinelData.response.map(([,id])=>sentinelData.stages[id]));
 activity('recuperacion',[choice===1?'B':'C']);
 activity('etica',['1','0','1']);talk('decision',choice);
 assert.equal(save.ending,ending);
 assert.ok(save.evidence.includes('registros')&&save.evidence.includes('accesos'));
 persist(save,false,sentinel.id);assert.deepEqual(load(false,sentinel.id),save);
 if(ending!=='vigilante'){
  const before=save;
  save=sentinel.submitSentinel(save,'recuperacion',['C']);
  assert.deepEqual(save.sentinelChoices,{...before.sentinelChoices,recuperacion:['C']});
  assert.deepEqual(save.evidence,before.evidence);
  talk('decision',2);assert.equal(save.ending,'vigilante');
 }
}
console.log('Centinela: acceso, doce actividades, SHA-256, presupuesto, recuperación, revisión, tres desenlaces y guardado verificados.');

const app=await import('../marketApp.ts');
const market=app.initialMarket(),product={id:'X',name:'Prueba',category:'Mercado',price:150,stock:4};
assert.equal(app.addProduct(market,{...product,name:''}),market);
assert.equal(app.addProduct(market,{...product,price:1.5}),market);
assert.equal(app.addProduct(market,{...product,stock:-1}),market);
const catalog=app.addProduct(market,product);
assert.equal(app.addProduct(catalog,product),catalog);
assert.equal(app.addProduct(catalog,{...product,price:200},true).products.at(-1).price,200);
assert.equal(app.confirmOrder(catalog,'P-1',{A:2,C:6}),catalog);
assert.equal(app.confirmOrder(catalog,'P-1',{A:1.5}),catalog);
const ordered=app.confirmOrder(catalog,'P-1',{A:2,B:1,C:3});
assert.equal(ordered.orders[0].total,4300);
assert.equal(ordered.products[2].stock,2);
assert.equal(app.confirmOrder(ordered,'P-1',{A:2}),ordered);
const cancelled=app.updateOrder(ordered,'P-1','Cancelado');
assert.deepEqual(cancelled.products,catalog.products);
assert.equal(app.updateOrder(cancelled,'P-1','Cancelado'),cancelled);
const delivered=app.updateOrder(ordered,'P-1','Entregado');
assert.equal(app.updateOrder(delivered,'P-1','Cancelado'),delivered);
assert.deepEqual(app.sales(delivered),{registered:1,pending:0,delivered:1,total:4300,available:4});

const marketStory=JSON.parse(readFileSync(new URL('./aplicacion-mil-problemas.json',import.meta.url),'utf8'));
const pixelworks=makeCampaign(marketStory);
const marketBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},pixelworks.targets,pixelworks.maps.roomNames,pixelworks.maps.theme);
for(const {person,x,y} of pixelworks.targets)if(person)marketBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'funciona'],[1,'mejorar'],[0,'detenido']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=pixelworks.targets.find(t=>pixelworks.active(t,save)&&filter(t));
  assert.ok(target,pixelworks.mission(save)?.id);checkAccess(save,target,pixelworks,marketBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>pixelworks.targetNode(t,save)===id);
  const node=pixelworks.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='marketApp');
  const next=pixelworks.submitMarket(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);
 for(const id of ['valentina','mateo','diego','lucia','rosa'])talk(id);
 activity('tareas',[...Array(8).fill('Pendiente'),...app.dependencies.map(([,target])=>target)],false);
 activity('datos',[...app.types.flat(),...app.relations]);
 const design=['Punto Local',app.themes[4],app.icons[0],app.placements[1],'#8877aa','Productos','Pedidos','Resumen'];
 activity('diseno',design);
 activity('codigo',choice===1?['0','1','0','0']:Array(4).fill('0'));
 activity('archivo',app.files.map(([name])=>name));talk('giro');
 activity('depurar',Array(5).fill('1'));
 assert.equal(pixelworks.submitMarket(save,'aplicacion',['Pedido entregado']),save);
 save={...save,market:delivered};
 activity('aplicacion',['Pedido entregado']);
 activity('pruebas',app.runMarketTests(save.marketChoices).map(String));
 activity('usuario',['0','1','0']);
 activity('personalizar',design,false);
 activity('entrega',app.delivery,false);
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,pixelworks.id);assert.deepEqual(load(false,pixelworks.id),save);
 if(ending!=='funciona'){
  const before=save;
  save=pixelworks.submitMarket(save,'codigo',Array(4).fill('0'));
  assert.deepEqual(save.market,before.market);
  assert.deepEqual(save.marketChoices.personalizar,before.marketChoices.personalizar);
  activity('pruebas',app.runMarketTests(save.marketChoices).map(String));
  activity('usuario',before.marketChoices.usuario);
  talk('decision',2);assert.equal(save.ending,'funciona');
 }
}
console.log('Desarrollo de Software: catálogo, importe, transacciones, cancelación, doce actividades, tres desenlaces y guardado verificados.');

const cloudData=await import('../cloud.ts');
assert.deepEqual([...cloudData.reachable(['0:1','1:2','2:3'],0)], [0,1,2,3]);
assert.deepEqual([...cloudData.reachable(['0:1','1:2','2:3'],0,1)], [0]);
assert.equal(cloudData.reachable(cloudData.topologies.Malla,1,0).size,4);
assert.equal(cloudData.reachable(cloudData.topologies.Estrella,1,0).size,1);
assert.deepEqual(cloudData.loadCycle([0,2,7],60),{available:40,processed:40,pending:20,utilization:100});
assert.equal(cloudData.capacity([0,1,2,7]),100);
assert.equal(cloudData.capacity([0,1,2,6,7]),110);
assert.equal(cloudData.capacity([1,2]),0);
assert.equal(cloudData.capacity([1,2,7],'Mantenimiento'),0);
assert.equal(cloudData.capacity([1,2,3,7],'Mantenimiento'),60);
assert.equal(cloudData.capacity([0,1,2,6,7],'Máquina fuera'),40);
assert.equal(cloudData.cost([1,2,4,5,7]),85);
assert.equal(cloudData.verified([1,2,7],0),false);
const cloudStory=JSON.parse(readFileSync(new URL('./ciudad-desconectada.json',import.meta.url),'utf8'));
const cloudCampaign=makeCampaign(cloudStory);
const cloudBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},cloudCampaign.targets,cloudCampaign.maps.roomNames,cloudCampaign.maps.theme);
for(const {person,x,y} of cloudCampaign.targets)if(person)cloudBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'conectada'],[1,'transformacion'],[0,'desaparecieron']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=cloudCampaign.targets.find(t=>cloudCampaign.active(t,save)&&filter(t));
  assert.ok(target,cloudCampaign.mission(save)?.id);checkAccess(save,target,cloudCampaign,cloudBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>cloudCampaign.targetNode(t,save)===id);
  const node=cloudCampaign.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='cloud');
  const next=cloudCampaign.submitCloud(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['rosa','adrian','diego','valentina','mateo','andrea'])talk(id);
 activity('dispositivos',cloudData.functions);
 assert.equal(cloudCampaign.submitCloud(save,'red',['0','0:1']),save);
 activity('red',['0','0:4','1:4','2:4','3:4','4:5']);
 activity('topologias',['Estrella','Mantenimiento y dependencias'],false);
 activity('diagnostico',cloudData.diagnostics.map(row=>row[1]));
 activity('archivo',cloudData.docs.map(row=>row[0]));talk('giro');
 activity('nube',cloudData.cloudModels);
 assert.equal(cloudCampaign.submitCloud(save,'centro',cloudData.resources.map((_,i)=>String(i))),save);
 const full=['1','2','4','5','7'];
 activity('centro',choice===1?['0','2','7']:full);
 activity('monitoreo',['Investigar capacidad','Revisar recursos alternativos','Confirmar dependencias'],false);
 activity('copias',['Verificada'],false);activity('seguridad',['0','1','0'],false);
 const runChecks=()=>{
  activity('carga',['20','60','120']);activity('disponibilidad',cloudData.events.slice(1));
  const picks=save.cloudChoices.centro.map(Number);
  activity('ciudad',cloudData.institutions.map((_,i)=>cloudData.verified(picks,i)?'Verificado':'En pruebas'));
 };
 runChecks();talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,cloudCampaign.id);assert.deepEqual(load(false,cloudCampaign.id),save);
 if(ending!=='conectada'){
  const before=save;save=cloudCampaign.submitCloud(save,'centro',full);
  assert.deepEqual(save.cloudChoices.red,before.cloudChoices.red);
  runChecks();talk('decision',2);assert.equal(save.ending,'conectada');
 }
}
console.log('Atlas: conexiones, capacidad, disponibilidad, presupuesto, trece actividades, tres desenlaces y guardado verificados.');

const supportData=await import('../support.ts');
assert.ok(supportData.compatible([0,3,5,7,9]));
assert.equal(supportData.compatible([0,1,3,5,9]),false);
assert.equal(supportData.compatible([2,4,6,8,9]),false);
assert.ok(supportData.suitable(1,[0,3,5,8,9]));
assert.equal(supportData.suitable(1,[0,3,5,7,9]),false);
assert.equal(supportData.resolveWeb(supportData.webActions[0]),'Verificado');
assert.equal(supportData.resolveWeb(supportData.webActions[1]),'Derivado');
assert.equal(supportData.resolveWeb(supportData.webActions[2]),'Pendiente');
assert.equal(supportData.printReady([]),false);
assert.deepEqual(supportData.readings(0,'Revisar aplicaciones activas'),{cpu:48,ram:60,space:47});
assert.deepEqual(supportData.readings(2,'Revisar temporales ficticios'),{cpu:44,ram:46,space:31});
assert.equal(supportData.ticketStateAllowed(0,'Resuelto',{}),false);
assert.equal(supportData.ticketStateAllowed(4,'Resuelto',{}),false);
assert.equal(supportData.supportValid('diagnostico',Array(6).fill('0'),{}),false);
const supportStory=JSON.parse(readFileSync(new URL('./misterio-error-404.json',import.meta.url),'utf8'));
const helpdesk=makeCampaign(supportStory);
const helpdeskBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},helpdesk.targets,helpdesk.maps.roomNames,helpdesk.maps.theme);
for(const {person,x,y} of helpdesk.targets)if(person)helpdeskBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'funciona'],[1,'pendientes'],[0,'regresaron']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=helpdesk.targets.find(t=>helpdesk.active(t,save)&&filter(t));
  assert.ok(target,helpdesk.mission(save)?.id);checkAccess(save,target,helpdesk,helpdeskBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>helpdesk.targetNode(t,save)===id);
  const node=helpdesk.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='support');
  const next=helpdesk.submitSupport(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['lucia','rosa','clara','hugo','gabriel','mateo'])talk(id);
 activity('hardware',supportData.parts.map(row=>row[1]));
 activity('ensamblaje',['0','0','3','5','7','9'],false);activity('escritorio',supportData.desk,false);
 activity('diagnostico',supportData.symptoms.map(([,tags])=>tags.join(',')));
 activity('archivo',supportData.files.map(row=>row[0]));talk('giro');
 activity('web',[supportData.webActions[choice===1?1:0]]);
 activity('impresora',supportData.printCases.map(row=>row[1]));
 activity('rendimiento',supportData.performance.map(row=>row[4]),false);
 const recordCases=()=>{
  const web=supportData.resolveWeb(save.supportChoices.web[0]);
  activity('tickets',[web==='Verificado'?'Resuelto':'Derivado a un especialista','Resuelto','Resuelto',...Array(5).fill('En revisión'),'Alta','Normal','Normal','Normal','Normal','Normal','Alta','Alta']);
  activity('usuario',['0','1','0']);activity('informes',['404',web,'Impresión','Verificado']);
 };
 recordCases();
 activity('mantenimiento',supportData.maintenance.map((_,i)=>i%2?'Mensual':'Semanal'),false);
 assert.equal(helpdesk.submitSupport(save,'taller',[...supportData.furniture,...supportData.workshop.map(row=>row[0])]),save);
 activity('taller',['Mesa de trabajo','Computadora','Diagnóstico','Documentación','Prevención'],false);
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,helpdesk.id);assert.deepEqual(load(false,helpdesk.id),save);
 if(ending!=='funciona'){
  const before=save;save=helpdesk.submitSupport(save,'web',[supportData.webActions[0]]);
  assert.deepEqual(save.supportChoices.taller,before.supportChoices.taller);
  recordCases();talk('decision',2);assert.equal(save.ending,'funciona');
 }
}
console.log('Soporte TI: compatibilidad, diagnóstico, estados, soluciones, catorce actividades, tres desenlaces y guardado verificados.');

const webData=await import('../webDesign.ts');
const {contrast:webContrast}=await import('../graphic.ts');
assert.equal(webContrast('#ffffff','#000000'),21);
assert.ok(webContrast('#777777','#ffffff')<4.5);
assert.equal(webData.products('  PAN  ','Todas')[0][0],'Pan artesanal');
assert.equal(webData.products('pan','Canastas').length,0);
assert.equal(webData.products('','Canastas').length,2);
assert.ok(webData.validateForm('Pedir información',20));
for(const value of [0,21,1.5,NaN])assert.equal(webData.validateForm('Pedir información',value),false);
assert.equal(webData.validateForm('',2),false);
assert.deepEqual([390,768,1440].map(width=>webData.columns(width,true,3)),[1,2,3]);
assert.equal(webData.columns(390,false,3),3);
assert.equal(webData.pageWeight([]),11.6);
assert.equal(webData.pageWeight([webData.optimizations[0]]),3.6);
const layouts=webData.defaultLayout.map(row=>row.map(name=>name+':1').join(','));
assert.ok(webData.layoutValid(layouts));
assert.equal(webData.layoutValid(layouts.map((row,i)=>i===1?row+',script:1':row)),false);

const webStory=JSON.parse(readFileSync(new URL('./pagina-nadie-visitaba.json',import.meta.url),'utf8'));
const webCampaign=makeCampaign(webStory);
const webBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},webCampaign.targets,webCampaign.maps.roomNames,webCampaign.maps.theme);
for(const {person,x,y} of webCampaign.targets)if(person)webBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'todos'],[1,'evolucion'],[0,'atractiva']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=webCampaign.targets.find(t=>webCampaign.active(t,save)&&filter(t));
  assert.ok(target,webCampaign.mission(save)?.id);checkAccess(save,target,webCampaign,webBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>webCampaign.targetNode(t,save)===id);
  const node=webCampaign.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='webDesign');
  const next=webCampaign.submitWeb(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['sofia','gabriel','nicolas','mateo','valeria','bruno','rosa'])talk(id);
 activity('auditoria',webData.issues);activity('ux',webData.journeys.map(route=>route.join(' → ')));
 activity('wireframe',layouts);activity('html',webData.htmlTasks.map(row=>row[2].join(',')));
 activity('css',['Ciruela','Sans','16','12','8','3','Flex']);
 activity('archivo',webData.docs.map(row=>row[0]));talk('giro');
 activity('responsive',['Adaptar','Proporcional','Menú accesible','Controles amplios']);
 activity('javascript',choice===1?['1','0','0','0','0']:Array(5).fill('0'));
 activity('accesibilidad',['Ciruela','Decorativa: alternativa vacía',...webData.a11y.map(row=>row[1])]);
 activity('sitio',['Mi Mercado','◆','Contorno','Con galería']);
 activity('rendimiento',[webData.optimizations[0]],false);
 activity('seo',webData.seo.map(row=>row[1]),false);
 activity('publicacion',webData.release,false);
 activity('pruebas',webData.webTests(save.webChoices).map(String));
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,webCampaign.id);assert.deepEqual(load(false,webCampaign.id),save);
 if(ending!=='todos'){
  const before=save;save=webCampaign.submitWeb(save,'javascript',Array(5).fill('0'));
  assert.deepEqual(save.webChoices.sitio,before.webChoices.sitio);
  assert.equal(save.webChoices.pruebas,undefined);
  activity('pruebas',webData.webTests(save.webChoices).map(String));
  talk('decision',2);assert.equal(save.ending,'todos');
 }
}
console.log('Diseño Web: catálogo, formularios, contraste, responsive, catorce actividades, tres desenlaces y guardado verificados.');

const auto=await import('../automation.ts');
const rules=['0','0','0','0'];
assert.ok(auto.validGrid(auto.defaultGrid));
assert.ok(auto.validGrid([...auto.defaultGrid,'7:0']));
assert.equal(auto.validGrid(auto.defaultGrid.filter(row=>row!=='1:17')),false);
assert.equal(auto.validGrid([...auto.defaultGrid,'6:16']),false);
const incomplete=auto.simulate(2,rules,auto.defaultGrid);
assert.deepEqual([incomplete.input,incomplete.correct,incomplete.pending,incomplete.incorrect,incomplete.recorded,incomplete.rate],[25,20,5,0,20,80]);
assert.equal(incomplete.states.filter(v=>v==='Revisión').length,5);
assert.equal(auto.simulate(1,['0','0','1','0'],auto.defaultGrid).incorrect,10);
assert.equal(auto.simulate(0,['0','0','0','1'],auto.defaultGrid).recorded,40);
assert.ok(auto.simulate(0,rules,[]).states.every(v=>v==='En espera'));
assert.equal(auto.total(['Revisión de sensores','Integración de sistemas']),50);
assert.equal(auto.automationValid('presupuesto',auto.budget.map(row=>row[0]),{}),false);
assert.deepEqual(auto.quality.reduce((counts,item)=>({...counts,[item.status]:(counts[item.status]??0)+1}),{}),{'Conforme':6,'Pendiente de revisión':2,'Inconsistencia detectada':2});
const autoStory=JSON.parse(readFileSync(new URL('./fabrica-inteligente.json',import.meta.url),'utf8'));
const autoCampaign=makeCampaign(autoStory);
const autoBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},autoCampaign.targets,autoCampaign.maps.roomNames,autoCampaign.maps.theme);
for(const {person,x,y} of autoCampaign.targets)if(person)autoBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'sistema'],[1,'desarrollo'],[0,'antiguos']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=autoCampaign.targets.find(t=>autoCampaign.active(t,save)&&filter(t));
  assert.ok(target,autoCampaign.mission(save)?.id);checkAccess(save,target,autoCampaign,autoBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>autoCampaign.targetNode(t,save)===id);
  const node=autoCampaign.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='automation');
  const next=autoCampaign.submitAutomation(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['gabriela','luis','natalia','adrian','mateo','lucia'])talk(id);
 activity('componentes',auto.functions);activity('sensores',['Color','Presencia','Identificación + tamaño']);
 activity('proceso',auto.signalTasks.map((_,i)=>auto.chain[i%3]));
 activity('archivo',auto.docs.map(row=>row[0]));talk('giro');
 activity('reglas',choice===1?['1','0','0','0']:rules);activity('fabrica',auto.defaultGrid);
 const checks=()=>{
  activity('produccion',auto.scenarios);
  activity('diagnostico',auto.problems.map(row=>row[2]));
  activity('calidad',auto.quality.map(row=>row.status+'|'+row.reason));
  activity('seguridad',['0','1','0']);
 };
 checks();activity('monitoreo',auto.scenarios,false);
 activity('presupuesto',['Revisión de sensores','Control de calidad'],false);
 activity('centro',['Nova','Ámbar',...Array(3).fill(auto.defaultGrid.join(','))],false);
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,autoCampaign.id);assert.deepEqual(load(false,autoCampaign.id),save);
 if(ending!=='sistema'){
  const before=save;save=autoCampaign.submitAutomation(save,'reglas',rules);
  assert.deepEqual(save.automationChoices.centro,before.automationChoices.centro);
  assert.equal(save.automationChoices.produccion,undefined);
  checks();talk('decision',2);assert.equal(save.ending,'sistema');
 }
}
console.log('Automatización: rutas, clasificación, contadores, calidad, presupuesto, trece actividades, tres desenlaces y guardado verificados.');

const auroraData=await import('../aurora.ts');
const auroraDesign=['Nova','Compacta','Eléctrica','Rojo','Blanco','Urbanas','Rectas','Claro','◆','Capacidad de transporte','0'];
assert.ok(auroraData.validAurora('diseno',auroraDesign));
assert.equal(auroraData.validAurora('diseno',auroraDesign.slice(0,10)),false);
assert.ok(auroraData.trial(auroraDesign,0).verified);
assert.equal(auroraData.trial(auroraDesign,1).verified,false);
assert.equal(auroraData.validAurora('diagnostico',Array(5).fill('Resultado virtual verificado')),false);
assert.equal(auroraData.validAurora('tablero',Array(3).fill('Registrar lo observado')),false);
assert.equal(auroraData.cost(['Diagnóstico virtual','Documentación']),40);
assert.equal(auroraData.validAurora('taller',['Nova','Rojo',...auroraData.furniture,...auroraData.workshop.map(row=>row[0])]),false);
const auroraStory=JSON.parse(readFileSync(new URL('./automovil-del-manana.json',import.meta.url),'utf8'));
const autoAurora=makeCampaign(auroraStory);
const automotiveBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},autoAurora.targets,autoAurora.maps.roomNames,autoAurora.maps.theme);
for(const {person,x,y} of autoAurora.targets)if(person)automotiveBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'futuro'],[1,'evolucion'],[0,'temprano']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=autoAurora.targets.find(t=>autoAurora.active(t,save)&&filter(t));
  assert.ok(target,autoAurora.mission(save)?.id);checkAccess(save,target,autoAurora,automotiveBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>autoAurora.targetNode(t,save)===id);
  const node=autoAurora.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='aurora');
  const next=autoAurora.submitAurora(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['valeria','gabriel','lucia','mateo','camila','andres'])talk(id);
 activity('componentes',auroraData.parts.map(row=>row[1]));
 activity('sistemas',auroraData.parts.map(row=>auroraData.systems[row[2]]));
 activity('tecnologias',auroraData.vehicles.map(row=>row[1]),false);
 activity('sensores',auroraData.sensorAnswers);
 activity('archivo',auroraData.docs.map(row=>row[0]));talk('giro');
 activity('diagnostico',auroraData.logs.map(row=>auroraData.logTypes[row[2]]));
 activity('tablero',auroraData.dashboards.map(row=>row[2]));
 activity('diseno',auroraDesign.map((v,i)=>i===9&&choice===1?'Diseño visual':v));
 activity('usuarios',['Compacta','Familiar','Deportiva'],false);
 activity('casos',auroraData.cases.map(row=>row[2]),false);
 activity('mantenimiento',auroraData.maintenance.map((_,i)=>auroraData.intervals[i%4]),false);
 activity('taller',['Aurora','Azul','Estanterías','Recepción','Documentación'],false);
 const finish=()=>{activity('pruebas',auroraData.tests);activity('atencion',['0','1','0']);};
 finish();talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,autoAurora.id);assert.deepEqual(load(false,autoAurora.id),save);
 if(ending!=='futuro'){
  const previous=save;save=autoAurora.submitAurora(save,'diseno',auroraDesign);
  assert.deepEqual(save.auroraChoices.taller,previous.auroraChoices.taller);
  finish();talk('decision',2);assert.equal(save.ending,'futuro');
 }
}
console.log('Aurora: configuraciones, registros, indicadores, pruebas virtuales, recursos, catorce actividades, tres desenlaces y guardado verificados.');

const power=await import('../energy.ts');
assert.deepEqual(power.energy(100,5),{wh:500,kwh:.5});
assert.deepEqual(power.demands.map(power.sum),[145,130,115]);
assert.equal(power.sum(power.previous),100);
const order=power.buildings.map((_,i)=>String(i));
const reserve=power.scenario(0,['Almacenamiento'],order);
assert.equal(reserve.generation,100);
assert.equal(reserve.discharged,15);
assert.equal(reserve.remaining,0);
assert.equal(reserve.pending,30);
assert.ok(reserve.covered[1]&&reserve.covered[7]);
assert.equal(power.scenario(2,['Fuente solar'],order).generation,100);
assert.equal(power.scenario(0,['Eficiencia'],order).demand[1],25);
assert.equal(power.energyValid('presupuesto',power.resources.map(row=>row[0])),false);
const powerStory=JSON.parse(readFileSync(new URL('./ciudad-perdio-luz.json',import.meta.url),'utf8'));
const energyCampaign=makeCampaign(powerStory);
const energyBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},energyCampaign.targets,energyCampaign.maps.roomNames,energyCampaign.maps.theme);
for(const {person,x,y} of energyCampaign.targets)if(person)energyBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'brilla'],[1,'transformacion'],[0,'incompleta']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=energyCampaign.targets.find(t=>energyCampaign.active(t,save)&&filter(t));
  assert.ok(target,energyCampaign.mission(save)?.id);checkAccess(save,target,energyCampaign,energyBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>energyCampaign.targetNode(t,save)===id);
  save=choose(save,energyCampaign.node(id,save).choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='energy');
  const next=energyCampaign.submitEnergy(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);
 for(const id of ['valeria','lucia','clara','rosa','elena','andres','gabriela'])talk(id);
 activity('componentes',power.componentAnswers);activity('fundamentos',power.units.map(row=>row[1]),false);
 activity('consumo',['500','0.5','2000','2','30000','30']);
 activity('demanda',['45','Planta Nova','Colegio y alumbrado']);
 activity('archivo',power.docs.map(row=>row[0]));talk('giro');
 activity('red',order);
 const plan=['Ampliación de suministro','Eficiencia','Documentación'];
 activity('presupuesto',choice===1?['Almacenamiento']:plan);
 activity('renovables',['Solar','Eólica','Combinar fuentes'],false);
 activity('eficiencia',['Iluminación equivalente','Pausar recursos no esenciales','Revisar tiempos de uso'],false);
 activity('mantenimiento',power.maintenance.map((_,i)=>i%2?'Mensual':'Semanal'),false);
 activity('centro',['Horizonte','Azul','Monitoreo','Mapa energético'],false);
 const verify=()=>{
  activity('pruebas',power.scenarios);activity('monitoreo',power.scenarios,false);
  activity('diagnostico',power.diagnosis.map(row=>row[1]));activity('seguridad',['0','1','0']);
 };
 verify();talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,energyCampaign.id);assert.deepEqual(load(false,energyCampaign.id),save);
 if(ending!=='brilla'){
  const before=save;save=energyCampaign.submitEnergy(save,'presupuesto',plan);
  assert.deepEqual(save.energyChoices.centro,before.energyChoices.centro);
  assert.equal(save.energyChoices.pruebas,undefined);
  verify();talk('decision',2);assert.equal(save.ending,'brilla');
 }
}
console.log('Electricidad Industrial: consumo, asignación, reserva, presupuesto, escenarios, desenlaces y guardado verificados.');

const care=await import('../care.ts');
const room07=['Menta','Cama','','Almohada','Ropa de cama','Cortina','','Mesa auxiliar','','','','Comunicación','','','','',''];
assert.ok(care.validRoom(room07));
assert.equal(care.validRoom(room07.map((x,i)=>i===2?'Silla':x)),false);
const delivery07=care.deliver([],'2');
assert.deepEqual(delivery07,['2']);assert.equal(care.deliver(delivery07,'2'),delivery07);
assert.equal(care.deliver(delivery07,'8'),delivery07);
assert.equal(care.inventory(delivery07)[0],16);
assert.equal(care.validCare('almacen',['0','1','1'],{}),false);
assert.equal(care.validCare('personalizar',['Menta',...care.budget.map(x=>x[0])],{}),false);
const turn07=[care.notice,care.tasks[2][0],care.tasks[3][0],care.tasks[5][0]];
assert.equal(care.minutes(turn07),35);
assert.equal(care.validCare('turno',turn07.slice(1),{}),false);
assert.equal(care.validCare('turno',[care.notice,...care.tasks.map(x=>x[0])],{}),false);
assert.equal(care.handoff(turn07)[6][1],4);assert.equal(care.handoff([])[2][1],1);
const careStory=JSON.parse(readFileSync(new URL('./pacientes-habitacion-siete.json',import.meta.url),'utf8'));
const careCampaign=makeCampaign(careStory);
const wardBlocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},careCampaign.targets,careCampaign.maps.roomNames,careCampaign.maps.theme);
for(const {person,x,y} of careCampaign.targets)if(person)wardBlocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'escucho'],[1,'continua'],[0,'perdieron']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=careCampaign.targets.find(t=>careCampaign.active(t,save)&&filter(t));
  assert.ok(target,careCampaign.mission(save)?.id);checkAccess(save,target,careCampaign,wardBlocks);
 };
 const talk=(id,index=0)=>{
  access(t=>careCampaign.targetNode(t,save)===id);
  save=choose(save,careCampaign.node(id,save).choices[index]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='care');
  const next=careCampaign.submitCare(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['lucia','carmen','gabriel','isabel','mateo'])talk(id);
 activity('materiales',care.materials.map(([,category])=>care.shelves[category]));
 activity('carrito',care.carts.map(([, ...items])=>items.sort().join('|')),false);
 activity('habitacion',room07);activity('archivo',care.docs.map(row=>row[0]));talk('giro');
 activity('necesidades',care.situations.map(([,i])=>care.needs[i]));
 activity('turno',choice===1?[care.notice,care.tasks[2][0]]:turn07);
 activity('atencion',['0','1','0']);
 const record=()=>activity('relevo',care.handoff(save.careChoices.turno).map(([,i])=>care.recordStates[i]));
 record();activity('almacen',['0','1','2'],false);activity('personalizar',['Violeta','Privacidad'],false);
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,careCampaign.id);assert.deepEqual(load(false,careCampaign.id),save);
 if(ending!=='escucho'){
  save=careCampaign.submitCare(save,'turno',turn07);
  assert.deepEqual(save.careChoices.almacen,['0','1','2']);
  assert.equal(save.careChoices.relevo,undefined);
  record();talk('decision',2);assert.equal(save.ending,'escucho');
 }
}
console.log('Enfermería Técnica: materiales, entregas, turno, relevo, presupuesto, tres desenlaces y guardado verificados.');

{
const g=await import('../gastronomy.ts');
const dish=['Mesa de Amelia','Propuesta familiar','Quinua','Pollo','Limón','Ácido','Inspiración de la cosecha local','Canela'];
assert.ok(g.validGastro('creacion',dish));
assert.equal(g.validGastro('cocina',['Quinua','Quinua','Mezclar','Emplatar']),false);
assert.equal(g.validGastro('emplatado',['Artesanal','4','4','0','Grande','7','Hierba']),false);
assert.deepEqual(g.plateCost(2000),{ingredients:1000,other:600,total:1600,margin:20});
assert.equal(g.plateCost(0).margin,null);
const delivered=g.serve([],'4',[],dish);
assert.deepEqual(delivered,['4']);assert.equal(g.serve(delivered,'4',[],dish),delivered);
assert.equal(g.serve(delivered,'8',[],dish),delivered);
assert.equal(g.inventory(delivered,[],dish)[2],14);
assert.equal(g.inventory(delivered,['2'],dish)[2],19);
assert.equal(g.validGastro('pedidos',['0','0','1']),false);
assert.equal(g.validGastro('restaurante',['Aurora','Oliva','◆',...g.decor,...g.upgrades.map(row=>row[0])]),false);
const story=JSON.parse(readFileSync(new URL('./receta-perdida-horizonte.json',import.meta.url),'utf8'));
const campaign=makeCampaign(story);
const geometry=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
for(const {person,x,y} of campaign.targets)if(person)geometry.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[2,'sabores'],[1,'comenzando'],[0,'sin-historia']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=campaign.targets.find(t=>campaign.active(t,save)&&filter(t));
  assert.ok(target,campaign.mission(save)?.id);checkAccess(save,target,campaign,geometry);
 };
 const talk=(id,i=0)=>{access(t=>campaign.targetNode(t,save)===id);save=choose(save,campaign.node(id,save).choices[i]);};
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='gastronomy');
  const next=campaign.submitGastro(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['valeria','ernesto','rosa','mateo','elena','lucia'])talk(id);
 activity('mercado',g.stalls.map(row=>row[0]));
 activity('sabores',g.pairs.map(row=>row[2]),false);
 activity('tradiciones',g.traditions.slice(0,3).map(row=>row[0]),false);
 activity('cocina',['Quinua','Limón','Mezclar','Emplatar']);
 activity('archivo',g.docs.map(row=>row[0]));talk('giro');
 activity('creacion',dish);
 activity('emplatado',['Artesanal','4','5','0','Grande','7','Hierba']);
 activity('costos',['1000','1600',choice===1?'1200':'2000']);
 activity('menu',['Casa Aurora','Oliva','◆','Clásica',g.allergenNotes[0],'Tarjetas']);
 activity('higiene',['0','1','0']);
 activity('pedidos',['0','1','4'],false);
 activity('despensa',['2'],false);
 activity('clientes',['0','1','0'],false);
 activity('restaurante',['Casa Aurora','Oliva','◆','Mesas','Plantas','Recepción','Productores locales'],false);
 activity('festival',['Productores locales']);
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,campaign.id);assert.deepEqual(load(false,campaign.id),save);
 if(ending!=='sabores'){
  save=campaign.submitGastro(save,'costos',['1000','1600','2000']);
  assert.deepEqual(save.gastroChoices.creacion,dish);
  activity('festival',['Tradición familiar']);talk('decision',2);assert.equal(save.ending,'sabores');
 }
}
console.log('Gastronomía: ingredientes, emplatado, costos, inventario, pedidos, presupuesto, desenlaces y guardado verificados.');
}

{
const e=await import('../enterprise.ts');
assert.equal(e.difference(30,25),-5);
assert.equal(e.ratios(15,20).margin,25);
assert.ok(Math.abs(e.ratios(15,20).markup-100/3)<1e-9);
assert.equal(e.cashBalance(2500,1200,[600,300]),2800);
assert.equal(e.breakEven(25,15,1000),100);
assert.equal(e.breakEven(15,15,1000),null);
assert.equal(e.validEnterprise('proveedores',['Urgente','1','50']),false);
assert.equal(e.validEnterprise('proveedores',['Planificada','1','49']),false);
assert.ok(e.validEnterprise('proveedores',['Planificada','1','50']));
assert.equal(e.validEnterprise('presupuesto',['10001','0','0','0','0','0','0','0']),false);
const raw=JSON.parse(readFileSync(new URL('./de-cero-a-empresario.json',import.meta.url),'utf8'));
const campaign=makeCampaign(raw);
const blocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
for(const {person,x,y} of campaign.targets)if(person)blocks.push({x:x-8,y:y-7,w:16,h:10});
const layout=Array(64).fill('');layout[1]='Estantería';layout[14]='Caja';layout[48]='Almacén';
assert.ok(e.validEnterprise('local',layout));
assert.equal(e.validEnterprise('local',layout.map((x,i)=>i===3?'Planta':x)),false);
for(const [choice,ending] of [[2,'futuro'],[1,'construccion'],[0,'sin-preparacion']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=campaign.targets.find(t=>campaign.active(t,save)&&filter(t));
  assert.ok(target,campaign.mission(save)?.id);checkAccess(save,target,campaign,blocks);
 };
 const talk=(id,i=0)=>{access(t=>campaign.targetNode(t,save)===id);const node=campaign.node(id,save);assert.equal(node?.choices.length,3);save=choose(save,node.choices[i]);};
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='enterprise');
  const next=campaign.submitEnterprise(save,stage,values);
  assert.notEqual(next,save);assert.equal(next.mission,save.mission+Number(main),stage);save=next;
 };
 talk('inicio',choice);for(const id of ['alberto','diego','lucia','rosa','daniela','mateo','fernando'])talk(id);
 activity('areas',e.duties.map(([,i])=>e.areas[i]));
 activity('inventario',e.stock.map(([,a,b])=>String(b-a)));
 activity('proveedores',['Urgente','0','20']);
 activity('precio',['15','35']);
 activity('archivo',e.docs.map(row=>row[0]));talk('giro');
 activity('negocio',['0','Punto Aurora']);activity('local',layout);
 activity('equipo',e.assignments);
 assert.equal(campaign.submitEnterprise(save,'presupuesto',['9900','0','0','0','0','0','0','0']),save);
 activity('presupuesto',['900','100','0','0','0','0','1000','0']);
 activity('semana',Array(7).fill(choice===1?'1':'0'));
 const runs=e.week(save.enterpriseChoices);
 assert.equal(runs.length,7);assert.ok(runs.every(r=>r.stock>=0&&r.sold<=r.demand));
 if(choice===1)assert.equal(runs.at(-1).owing,450);
 activity('clientes',e.clients.map(x=>x[1]),false);
 activity('caja',['2800','Cobro','Pago','Gasto'],false);
 activity('resultados',['700','Resultado y caja son distintos'],false);
 activity('equilibrio',['100'],false);
 activity('problemas',['0','1','0'],false);
 activity('campana',['Aurora local','Comunidad','200','Productos locales'],false);
 talk('decision',choice);assert.equal(save.ending,ending);
 persist(save,false,campaign.id);assert.deepEqual(load(false,campaign.id),save);
 if(ending!=='futuro'){
  save=campaign.submitEnterprise(save,'presupuesto',['900','100','0','0','0','0','1000','0']);
  assert.deepEqual(save.enterpriseChoices.local,layout);
  activity('semana',Array(7).fill('0'));
  talk('decision',2);assert.equal(save.ending,'futuro');
 }
}
console.log('Administración técnica: compras, inventario, margen, caja, siete jornadas, desenlaces y guardado verificados.');
}

{
const b=await import('../balance.ts');
const blank={};
assert.equal(b.post(blank,'A01','0:6:10000'),blank);
let journal=blank;
const entries=b.operations.map(([id,,rows])=>{
 const encoded=b.encode(rows);
 journal=b.post(journal,id,encoded);
 assert.equal(b.post(journal,id,encoded),journal);
 return encoded;
});
const ledger=b.ledger(journal);
assert.equal(ledger[0].balance,7300);
assert.equal(ledger[1].balance,2350);
assert.equal(ledger[2].balance,500);
const debit=ledger.reduce((sum,row)=>sum+row.debit,0);
const credit=ledger.reduce((sum,row)=>sum+row.credit,0);
assert.equal(debit,credit);
assert.deepEqual(b.statements(journal),{assets:11150,liabilities:1000,capital:10000,equity:10150,sales:2000,gross:850,result:150});
assert.deepEqual(b.bank(),{statement:5200,books:5200});
assert.deepEqual(b.inventory(12),{quantity:18,cost:180,value:270});
assert.equal(b.inventory(31),undefined);
assert.equal(b.applyMovement(100,101),100);
assert.equal(b.applyMovement(200,100),100);

const raw=JSON.parse(readFileSync(new URL('./balance-imposible.json',import.meta.url),'utf8'));
const campaign=makeCampaign(raw);
const blocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
for(const {person,x,y} of campaign.targets)if(person)blocks.push({x:x-8,y:y-7,w:16,h:10});
for(const [choice,ending] of [[1,'verdad'],[2,'pendiente'],[0,'mentir']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const target=campaign.targets.find(t=>campaign.active(t,save)&&filter(t));
  assert.ok(target,campaign.mission(save)?.id);
  checkAccess(save,target,campaign,blocks);
 };
 const talk=(id,i=0)=>{
  access(t=>campaign.targetNode(t,save)===id);
  const node=campaign.node(id,save);
  assert.equal(node?.choices.length,3);
  save=choose(save,node.choices[i]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='balance');
  const next=campaign.submitBalance(save,stage,values);
  assert.notEqual(next,save,stage);
  assert.equal(next.mission,save.mission+Number(main),stage);
  save=next;
 };
 for(const id of ['inicio','daniela','rosa','gabriel','diego','elena','luciana'])talk(id);
 activity('documentos',b.documents.map(r=>r[1]));
 activity('cuentas',[...b.classes.map(i=>b.types[i]),'15000']);
 activity('partida',entries.slice(0,4));
 activity('venta',entries.slice(4,5));
 activity('diario',entries);
 activity('mayor',ledger.map(r=>String(r.balance)));
 activity('archivo',b.corrections);
 talk('giro');
 activity('bancos',['5200','5200']);
 activity('cobrar',['300','500','100'],false);
 activity('pagar',['300','800','300','200'],false);
 activity('existencias',['18','180','270'],false);
 activity('comprobacion',[String(debit),String(credit),'Revisar evidencia']);
 activity('estados',['2000','850','150','11150','1000','10150']);
 activity('errores',b.review.map(([,i])=>b.statuses[i]));
 activity('etica',ending==='pendiente'?['0','1','2']:['0','1','0']);
 talk('decision',choice);
 assert.equal(save.ending,ending);
 persist(save,false,campaign.id);
 assert.deepEqual(load(false,campaign.id),save);
 if(ending!=='verdad'){
  save=campaign.submitBalance(save,'etica',['0','1','0']);
  assert.deepEqual(save.balanceChoices.diario,entries);
  talk('decision',1);
  assert.equal(save.ending,'verdad');
 }
}
console.log('Contabilidad Técnica: partida doble, mayor, conciliación, auxiliares, estados, tres desenlaces y guardado verificados.');
}

{
const l=await import('../logistics.ts');
assert.equal(l.routeDistance([3,1,2,4]),20);
assert.equal(l.routeDistance([4,2,1,3]),20);
assert.equal(l.referenceLoad,45);
assert.equal(l.transportCost(20,1),4000);
assert.equal(l.reorderPoint(10,3,5),35);
assert.deepEqual(l.initial.slice(0,4),[35,65,25,15]);
assert.equal(l.moveStock(l.initial,0,-36),l.initial);
assert.equal(l.moveStock(l.initial,0,1.5),l.initial);
assert.equal(l.reserve(l.initial,[[0,10],[0,26]]),l.initial);
assert.equal(l.reserve(l.initial,[[1,-5]]),l.initial);
assert.deepEqual(l.reserve(l.initial,[[0,10],[0,15]]).slice(0,2),[10,65]);
const prepared=l.prepare(l.initial,[],0,[10,15]);
assert.deepEqual(prepared.stock.slice(0,2),[25,50]);
assert.deepEqual(prepared.records[0].history,[0,1,2,3,4]);
assert.equal(l.transition(prepared.records[0],7),prepared.records[0]);
assert.equal(l.prepare(prepared.stock,prepared.records,0,[10,15]).stock,prepared.stock);
assert.equal(l.prepare(l.initial,[],0,[10,16]).stock,l.initial);
assert.equal(l.prepare([1,65,25,15],[],0,[10,15]).records.length,0);
const routes=['2','0','1','3'];
const base={rutas:routes,flota:['0','1','0','0'],pedidos:l.orders.slice(0,4).map(o=>o.items.map(([,n])=>n).join(':'))};
assert.equal(l.validLogistics('flota',['1','1','1','1'],base),false);
assert.equal(l.validLogistics('jornada2',['0','1','2','3'],base),false);
assert.ok(l.validLogistics('jornada2',['1','3','2','1'],base));
assert.equal(l.metrics(base).delivered,0);
const executed={...base,jornada:['confirmar']};
const metrics=l.metrics(executed);
assert.equal(metrics.delivered,4);
assert.equal(metrics.pending,0);
assert.equal(metrics.km,31);
assert.equal(metrics.cost,8100);
assert.deepEqual(metrics.records[0].history,[0,1,2,3,4,5,6,7]);
assert.equal(l.validLogistics('devoluciones',['HZ-027','HZ-027'],executed),false);
const returned=l.metrics({...executed,devoluciones:['HZ-027']});
assert.equal(returned.delivered,4);
assert.equal(returned.correct,3);
assert.equal(returned.returns,1);
assert.deepEqual(returned.stock,metrics.stock);
assert.deepEqual(returned.records[0].history,[0,1,2,3,4,5,6,7,8,9]);

const raw=JSON.parse(readFileSync(new URL('./destino-equivocado.json',import.meta.url),'utf8'));
const campaign=makeCampaign(raw);
const blocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
const layout=Array(80).fill('');
l.warehouse.slice(0,6).forEach((tile,i)=>layout[i+1]=tile);
for(const [choice,ending] of [[1,'destino'],[2,'creciendo'],[0,'misterio']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const open=campaign.targets.filter(t=>campaign.active(t,save));
  const target=open.find(filter);
  assert.ok(target,campaign.mission(save)?.id);
  const obstacles=open.filter(t=>t.person).map(({x,y})=>({x:x-8,y:y-7,w:16,h:10}));
  checkAccess(save,target,campaign,[...blocks,...obstacles]);
 };
 const talk=(id,pick=0)=>{
  access(t=>campaign.targetNode(t,save)===id);
  assert.equal(campaign.node(id,save)?.choices.length,3);
  save=choose(save,campaign.node(id,save).choices[pick]);
 };
 const activity=(stage,data)=>{
  assert.equal(campaign.mission(save)?.id,stage);
  access(t=>t.activity==='logistics');
  const next=campaign.submitLogistics(save,stage,data);
  assert.equal(next.mission,save.mission+1,stage);
  save=next;
 };
 talk('inicio');
 for(const id of ['rosa','mateo','lucia','andres','daniela','gabriel','valeria'])talk(id);
 activity('cadena',l.sequence(9));
 activity('recepcion',['30','45','18','5','2','Solicitar confirmación de diferencias']);
 activity('almacen',layout);
 activity('expediente',l.discrepancies);
 talk('giro');
 activity('pedidos',base.pedidos);
 activity('rutas',routes);
 activity('flota',ending==='creciendo'?['0','1','0','-']:base.flota);
 activity('jornada',['confirmar']);
 assert.equal(campaign.submitLogistics(save,'jornada',['confirmar']),save);
 activity('resultados',ending==='creciendo'?['3','1']:['4','0']);
 talk('decision',choice);
 assert.equal(save.ending,ending);
 persist(save,false,campaign.id);
 assert.deepEqual(load(false,campaign.id),save);
 if(ending==='creciendo'){
  save=campaign.submitLogistics(save,'flota',base.flota);
  assert.deepEqual(save.logisticsChoices.almacen,layout);
  assert.deepEqual(save.logisticsChoices.rutas,routes);
  activity('jornada',['confirmar']);
  activity('resultados',['4','0']);
  talk('decision',1);
  assert.equal(save.ending,'destino');
 }
}
console.log('Logística y Operaciones: 20 km, carga de 45, reservas, capacidad, trazabilidad, devoluciones, tres desenlaces y guardado verificados.');
}


{
const d=await import('../digital.ts');
assert.deepEqual(d.digitalMetrics(d.original),{engagement:5,visitRate:.32,conversion:1.875,cpa:20000,revenue:120000,roas:.4});
assert.deepEqual(d.digitalMetrics({...d.original,views:0,visits:0,purchases:0,spend:0}),{engagement:null,visitRate:null,conversion:null,cpa:null,revenue:0,roas:null});
assert.deepEqual(d.funnelCounts,[250000,null,null,800,15,null]);
assert.deepEqual(d.abRates(),[[2,5],[3,6]]);
assert.ok(d.validDigital('ab',['0','1'],{}));
assert.equal(d.validDigital('ab',['0','0'],{}),false);
const design=['1','0|50|53|28|0|1|Mochila Aurora','1|50|20|20|0|3|Tu día organizado'];
const video=['0','0:5','3:5','5:5'];
const identity=['Conexión Urbana','Casa Aurora','Tu día organizado','0','1','0','0'];
const message=['Mochila Aurora','Bolsillos para tus apuntes','Ver mochila','Explora la ficha'];
const strong=['1','1','1','7','5','80','5','0','10','0','0'];
const weak=['0','0','0','3','100','0','0','0','0','0','0'];
assert.ok(d.validDesign(design));
assert.equal(d.validDesign(design.map((v,i)=>i===1?v.replace('|50|','|96|'):v)),false);
assert.equal(d.validDesign([design[0],design[1],design[1]]),false);
assert.ok(d.validVideo(video));
assert.equal(d.validVideo(['0','0:4','3:5','5:5']),false);
assert.equal(d.validVideo(['0','0:9','3:3','5:3']),false);
assert.ok(d.validCalendar(['','0:1:0:2','','','','','']));
assert.equal(d.validCalendar(Array(7).fill('')),false);
assert.equal(d.validCalendar(['','0:4:0:2','','','','','']),false);
assert.ok(d.validBudget(strong.slice(4)));
assert.equal(d.validBudget(['101','0','0','0','0','0','0']),false);
assert.equal(d.validBudget(['99','0','0','0','0','0','0']),false);
assert.equal(d.validBudget(['98.5','1.5','0','0','0','0','0']),false);
const sample={audiencia:['0','1','1'],publicacion:design,video,mensaje:message,campana:strong};
const outcome=d.campaignRun(sample);
assert.deepEqual(outcome,d.campaignRun(sample));
assert.equal(outcome.spend,80000);
assert.equal(outcome.days.length,7);
assert.equal(outcome.days.reduce((n,i)=>n+i,0),outcome.purchases);
assert.ok(outcome.purchases>d.campaignRun({...sample,campana:weak}).purchases);
assert.ok(outcome.purchases>d.original.purchases);
assert.equal(d.validDigital('lanzamiento',['confirmar'],{...sample,video:undefined}),false);

const raw=JSON.parse(readFileSync(new URL('./algoritmo-olvidado.json',import.meta.url),'utf8'));
const campaign=makeCampaign(raw);
const blocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
for(const [pick,ending] of [[1,'conecta'],[2,'evolucion'],[0,'miradas']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const targets=campaign.targets.filter(t=>campaign.active(t,save)),target=targets.find(filter);
  assert.ok(target,campaign.mission(save)?.id);
  checkAccess(save,target,campaign,[...blocks,...targets.filter(t=>t.person).map(({x,y})=>({x:x-8,y:y-7,w:16,h:10}))]);
 };
 const talk=(id,choice=0)=>{
  access(t=>campaign.targetNode(t,save)===id);
  const options=campaign.node(id,save)?.choices;
  assert.equal(options?.length,3);
  save=choose(save,options[choice]);
 };
 const activity=(stage,values,main=true)=>{
  if(main)access(t=>t.activity==='digital');
  const next=campaign.submitDigital(save,stage,values);
  assert.notEqual(next,save,stage);
  assert.equal(next.mission,save.mission+Number(main),stage);
  save=next;
 };
 talk('inicio');
 for(const id of ['nicolas','bruno','luciana','valeria','adrian','mateo','daniela'])talk(id);
 activity('redes',['0','1','2'],false);
 activity('metricas',['5','0.32','1.875','200','1200','0.4']);
 activity('embudo',['0','3'],false);
 activity('audiencia',sample.audiencia);
 activity('archivo',['24','15','10','contrastar']);
 talk('giro');
 activity('identidad',identity);
 activity('publicacion',design);
 activity('mensaje',message);
 activity('video',video);
 activity('calendario',['0:1:1:2','','','','','',''],false);
 activity('ab',['1','1'],false);
 activity('campana',ending==='evolucion'?weak:strong);
 activity('lanzamiento',['confirmar']);
 assert.equal(campaign.submitDigital(save,'lanzamiento',['confirmar']),save);
 talk('decision',pick);
 assert.equal(save.ending,ending);
 persist(save,false,campaign.id);
 assert.deepEqual(load(false,campaign.id),save);
 if(ending==='evolucion'){
  save=campaign.submitDigital(save,'campana',strong);
  assert.deepEqual(save.digitalChoices.publicacion,design);
  assert.deepEqual(save.digitalChoices.video,video);
  assert.deepEqual(JSON.parse(save.digitalChoices.anterior[0]).campana,weak);
  talk('decision',1);
  assert.equal(save.ending,'conecta');
 }
}
console.log('Marketing Digital y Publicidad: métricas, embudo, edición, presupuesto, A/B, guardado y tres desenlaces verificados.');
}

{
const t=await import('../tourism.ts');
const states=t.rooms.map(r=>String(r.state));
assert.equal(t.rooms.length,40);
assert.equal(new Set(t.rooms.map(r=>r.id)).size,40);
assert.deepEqual(t.roomKinds.map((_,id)=>t.rooms.filter(r=>r.kind===id).length),[12,16,8,4]);
assert.equal(states.filter(x=>x!=='4').length,36);
const m=t.hotelMetrics(40,4,24,480000);
assert.equal(m.operational,36);
assert.ok(Math.abs(m.occupancy-66.66666666666667)<1e-9);
assert.equal(m.adr,20000);
assert.equal(m.revpar,13333);
assert.equal(t.hotelMetrics(40,4,37,0),null);
assert.deepEqual(t.hotelMetrics(4,4,0,0),{operational:0,occupancy:null,adr:null,revpar:null});
assert.deepEqual(t.packageCosts(4,20),{cost:46000,perPerson:11500,price:13800,revenue:55200,difference:9200});
assert.equal(t.packageCosts(5,20,undefined,1,2),null);
const first=t.reserveHotel([],0,0,1);
assert.equal(first.length,1);
assert.equal(t.reserveHotel(first,0,1,3),first);
assert.equal(t.reserveHotel(first,3,0,2),first);
assert.equal(t.reserveHotel(first,3,0,3).length,2);
assert.equal(t.reserveHotel(first,2,12,2),first);
assert.equal(t.reserveHotel(first,3,36,1,0),first);
assert.equal(t.reserveHotel(first,4,1,1),first);
assert.equal(t.reserveHotel(first,3,5,1),first);
assert.equal(t.reserveHotel(first,3,4,0),first);
assert.equal(t.reserveHotel(first,3,4,1.5),first);
assert.equal(t.shownState(0,1,first),2);
assert.equal(t.shownState(36,1,first),4);
assert.equal(t.shownState(5,1,first),3);
assert.equal(t.shownState(0,1,t.reserveHotel([],0,0,3)),1);
const route=['1:550','2:620','5:740'];
const match=t.itinerary(route);
assert.equal(match.cost,5500);
assert.ok(match.plan.every(x=>x.travel>0));
assert.equal(t.itinerary(['1:540','2:620']),null);
assert.equal(t.itinerary(['1:550','2:595']),null);
assert.equal(t.itinerary(['1:550','1:700']),null);
assert.equal(t.itinerary(['1:550','5:970']),null);
assert.equal(t.itinerary(route,5400),null);
const event=['0:2:1:20:2','5:1:1:40:0'];
assert.deepEqual(t.eventPlan(event),{cost:35,count:2});
assert.equal(t.eventPlan(['0:2:1:31:2']),null);
assert.equal(t.eventPlan(['0:2:0:20:2','5:1:0:40:2']),null);
assert.equal(t.eventPlan(['1:5:0:15:0']),null);
assert.equal(t.eventPlan(['0:1:0:10:0','1:2:0:10:1','2:3:0:10:2','3:4:0:10:3','4:6:0:10:4','5:7:1:10:0']),null);
const raw=JSON.parse(readFileSync(new URL('./ciudad-cuarenta-historias.json',import.meta.url),'utf8')),campaign=makeCampaign(raw);
const blocks=officeArt({add:{graphics:()=>noop,text:()=>noop}},{add(){}},campaign.targets,campaign.maps.roomNames,campaign.maps.theme);
const fullReservations=['0:1','12:1','28:1','4:2','2:3'];
for(const [choice,ending] of [[1,'historias'],[2,'aprende'],[0,'descubrir']]){
 let save={...fresh('iris'),map:'office'};
 const access=filter=>{
  const targets=campaign.targets.filter(t=>campaign.active(t,save));
  const target=targets.find(filter);
  assert.ok(target,campaign.mission(save)?.id);
  const occupants=targets.filter(t=>t.person).map(({x,y})=>({x:x-8,y:y-7,w:16,h:10}));
  checkAccess(save,target,campaign,[...blocks,...occupants]);
 };
 const talk=(id,i=0)=>{
  access(x=>campaign.targetNode(x,save)===id);
  const options=campaign.node(id,save)?.choices;
  assert.equal(options?.length,3);
  save=choose(save,options[i]);
 };
 const activity=(stage,values,main=true)=>{
  if(main){assert.equal(campaign.mission(save)?.id,stage);access(x=>x.activity==='tourism');}
  const next=campaign.submitTourism(save,stage,values);
  assert.notEqual(next,save,stage);
  assert.equal(next.mission,save.mission+Number(main),stage);
  save=next;
 };
 talk('inicio');
 for(const id of ['valentina','lucia','mateo','gabriel','rosa','amelia','isabel','sofia'])talk(id);
 activity('hotel',states);
 activity('indicadores',['40','4','24','4800'],false);
 activity('reservas',ending==='aprende'?['0:1','-','-','-','-']:fullReservations);
 activity('recepcion',['0','1','0']);
 activity('archivo',['cultura','naturaleza','comunidad']);
 talk('giro');
 activity('itinerario',route);
 activity('paquete',['Descubre Horizonte','4','20','0','11111','0']);
 activity('festival',event);
 talk('decision',choice);
 assert.equal(save.ending,ending);
 persist(save,false,campaign.id);
 assert.deepEqual(load(false,campaign.id),save);
 if(ending==='aprende'){
  save=campaign.submitTourism(save,'reservas',fullReservations);
  assert.deepEqual(save.tourismChoices.itinerario,route);
  assert.deepEqual(save.tourismChoices.historialReservas,['0:1|-|-|-|-']);
  talk('decision',1);assert.equal(save.ending,'historias');
 }
}
console.log('Turismo y Hotelería: habitaciones, fechas, indicadores, itinerarios, costos, festival, tres desenlaces y guardado verificados.');
}
