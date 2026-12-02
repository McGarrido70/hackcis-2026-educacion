import { canOccupy, walk } from './movement.ts';
import { desktopSize, layoutMode, worldFrame } from './responsive.ts';
import { choose, documents, getNode } from './derecho.ts';
import { nearest, nodeForTarget, targets } from './floor.ts';
import { collect, fresh } from './state.ts';
import type { Avatar, Save } from './state.ts';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function answer(id: string, save: Save, index: number) {
  const node = getNode(id, save);
  assert(node, 'El nodo debe estar disponible: ' + id);
  assert(node.choices.length === 3, 'Cada nodo ofrece tres respuestas.');
  const option = node.choices[index];
  return { save: choose(save, option), next: option.next };
}
function investigate(avatar: Avatar) {
  let save = fresh(avatar);
  assert(getNode('welcome', save)?.mode === 'cotidiana', 'Recepción usa el mapa para conversar.');
  assert(!getNode('brief', save), 'La supervisión se desbloquea tras recepción.');
  assert(!nearest(270, 154, save)?.doc, 'Las pruebas se desbloquean tras la entrevista.');
  assert(nearest(147, 440, save)?.node === 'welcome', 'Se puede interactuar con recepción.');
  save = answer('welcome', save, 1).save;
  assert(nodeForTarget(targets[1],save) === 'brief', 'Interactuar con Valeria abre el caso.');
  assert(getNode('brief', save)?.mode === 'importante', 'Valeria abre una escena pixel art.');
  save = answer('brief', save, 0).save;
  const first = answer('interview', save, 2);
  assert(first.next === 'timeline', 'Hay una segunda ronda de entrevista.');
  const second = answer(first.next, first.save, 0);
  assert(second.next === 'extra', 'Hay preguntas adicionales.');
  const extra = answer(second.next, second.save, 1);
  assert(extra.next === 'closeInterview', 'Una repregunta permite aclarar más detalles.');
  const complete = answer(extra.next, extra.save, 2).save;
  assert(complete.mission === 3 && !!getNode('more', complete), 'Se puede regresar al archivo antes de la estrategia.');
  return complete;
}
for (const scenario of [
  { avatar: 'iris', count: 4, strategy: 0, opening: 0, final: 0, ending: 'favorable' },
  { avatar: 'sol', count: 4, strategy: 0, opening: 1, final: 1, ending: 'pending' },
  { avatar: 'nico', count: 4, strategy: 2, opening: 2, final: 2, ending: 'unresolved' }
] as const) {
  let save = investigate(scenario.avatar);
  const ids = documents.map(d => d.id);
  for (const id of ids.slice(0,3)) save = collect(save, id);
  assert(save.mission === 3 && !getNode('strategy',save), 'La investigación requiere las cuatro pruebas.');
  save = collect(save, ids[3]);
  save = collect(save, ids[0]);
  assert(save.evidence.length === scenario.count && save.mission === 4, 'El expediente guarda pruebas únicas.');
  save = answer('strategy', save, scenario.strategy).save;
  assert(nearest(778,405,save)?.node === 'negotiate', 'Torres abre la negociación.');
  const opening = answer('negotiate', save, scenario.opening);
  assert(opening.next === 'round', 'La negociación ofrece una segunda ronda.');
  save = answer(opening.next, opening.save, scenario.final).save;
  assert(save.ending === scenario.ending && save.mission === 6, 'Desenlace incorrecto: '+scenario.ending);
  assert(save.x === 177 && save.y === 416, 'Dialogar conserva las coordenadas.');
  assert(save.decisions.length === 9, 'Se conservan las decisiones de todas las rondas.');
}
console.log('Tres recorridos narrativos y sus desenlaces verificados.');

for(const [width,height,mode] of [
  [360,640,'portrait'],[390,844,'portrait'],[412,915,'portrait'],
  [844,390,'landscape'],[1366,768,'desktop'],[1920,1080,'desktop']
] as const){
  assert(layoutMode(width,height,false)===mode,'Modo incorrecto para '+width+' × '+height);
  if(mode==='desktop'){
    assert(layoutMode(width,height,true)==='desktop','El escritorio táctil conserva su diseño.');
    assert(desktopSize.width===480&&desktopSize.height===320,'El tamaño interno de escritorio debe conservarse.');
    continue;
  }
  for(const [mapWidth,mapHeight] of [[896,560],[768,352]]){
    const first=worldFrame(mode,width,height,mapWidth,mapHeight,0,0);
    const last=worldFrame(mode,width,height,mapWidth,mapHeight,mapWidth,mapHeight);
    assert(first.zoom>=1.5,'La cámara móvil debe acercarse.');
    assert(width/first.zoom<480,'La cámara móvil debe mostrar menos anchura del mapa.');
    const close=(a:number,b:number)=>Math.abs(a-b)<.001;
    assert(close(first.x-width/(2*first.zoom),0)&&close(first.y-height/(2*first.zoom),0),'La cámara no debe salir por la esquina inicial.');
    assert(close(last.x+width/(2*last.zoom),mapWidth)&&close(last.y+height/(2*last.zoom),mapHeight),'La cámara no debe salir por la esquina final.');
  }
}
console.log('Seis resoluciones y límites de cámara verificados.');
const wall={x:0,y:0,w:768,h:205};
const bench={x:158,y:236,w:45,h:13};
const streetWalk=(x:number,y:number)=>canOccupy(x,y,758,209,324,[wall,bench]);
const start={x:384,y:215};
const firstStep=walk(start,16,0,-1,streetWalk);
const stop=walk(firstStep,35,0,-1,streetWalk);
assert(firstStep.y===start.y-16*.135&&stop.y===firstStep.y,'El avatar camina a la velocidad original y se detiene ante la fachada.');
assert(walk({x:149,y:244},35,1,0,streetWalk).x===149,'La banca bloquea el movimiento horizontal.');
const door={x:533,y:328,w:48,h:8};
assert(!canOccupy(557,327,880,29,529,[],door)&&canOccupy(557,327,880,29,529,[]),'La puerta bloquea la entrada hasta desbloquearse.');
console.log('Velocidad, obstáculos y puerta de la misión verificados.');