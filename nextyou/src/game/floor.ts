import type { Save } from './state.ts';
import type { Person } from './derecho.ts';

export const width = 896;
export const height = 560;
export const rooms = [
  { name: 'Biblioteca', color: 0x947355, type: 'library' },
  { name: 'Archivo jurídico', color: 0xa98862, type: 'archive' },
  { name: 'Oficina junior', color: 0x8d745a, type: 'junior' },
  { name: 'Oficina de Valeria', color: 0xa07d59, type: 'valeria' },
  { name: 'Recepción', color: 0x9f7c56, type: 'reception' },
  { name: 'Sala de espera', color: 0x8c775c, type: 'waiting' },
  { name: 'Sala de entrevistas', color: 0xa18463, type: 'interview' },
  { name: 'Sala de negociación', color: 0x987a59, type: 'negotiation' }
].map((room, i) => ({ ...room, x: 16 + (i % 4) * 218, y: i < 4 ? 22 : 328, top: i < 4 }));

export type Target = { x: number; y: number; label: string; person?: Person; node?: string; doc?: string; note?: string; activity?:'diagram'|'gallery'|'calculation'|'household'|'policy'|'plans'|'design'|'planning'|'process'|'mechanics'|'electronics'|'river'|'mining'|'management'|'marketing'|'graphic'|'trade'|'education'|'social'|'nursing'|'nutrition'|'dental'|'software'|'dataScience'|'sentinel'|'marketApp'|'cloud'|'support'|'webDesign'|'automation'|'aurora'|'energy'|'care'|'gastronomy'|'enterprise'|'balance'|'logistics'|'digital'|'tourism'; door?: 'street' | 'office'; unlock?:string; only?:string; hiddenDuring?:string; nodes?:Record<string,string> };
export const targets: Target[] = [
  { x: 109, y: 437, label: 'Recepcionista', person: 'reception', node: 'welcome' },
  { x: 775, y: 139, label: 'Dra. Valeria', person: 'valeria', node: 'brief' },
  { x: 567, y: 435, label: 'Max', person: 'max', node: 'interview' },
  { x: 784, y: 431, label: 'Sr. Torres', person: 'torres', node: 'negotiate' },
  { x: 270, y: 133, label: 'Contrato publicitario', doc: 'contract' },
  { x: 313, y: 133, label: 'Conversación de WhatsApp', doc: 'chat' },
  { x: 357, y: 133, label: 'Registro de publicaciones', doc: 'posts' },
  { x: 400, y: 133, label: 'Comprobante de pago', doc: 'receipt' },
  { x: 100, y: 134, label: 'Estantería', note: 'Entre los libros hay una guía de entrevistas. Una nota recomienda separar lo que alguien recuerda de lo que se puede comprobar.' },
  { x: 540, y: 131, label: 'Escritorio junior', note: 'Una nota de Valeria te da la bienvenida. Puedes consultar tu expediente y el registro de misiones en cualquier momento.' },
  { x: 281, y: 437, label: 'Revistas', note: 'Una revista habla sobre cómo cambiaron las campañas publicitarias con los videos cortos.' }
];
export function nodeForTarget(target: Target, save: Save) {
  if(target.person==='valeria'&&save.mission===4)return 'strategy';
  if(target.person==='valeria'&&save.mission===3)return 'more';
  return target.node;
}
export function nearest(x: number, y: number, save: Save) {
  return targets.filter(t => !t.doc || save.mission >= 3)
    .map(t => ({ t, distance: Math.hypot(x - t.x, y - t.y) }))
    .filter(item => item.distance < (item.t.doc ? 35 : 55))
    .sort((a,b) => a.distance - b.distance)[0]?.t;
}
