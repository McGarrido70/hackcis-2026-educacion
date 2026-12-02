import { resolve } from './state.ts';
import type { Save } from './state.ts';

export const profession = { name: 'Derecho', chapter: 'El contrato del influencer' };
export const missions = [
  ['Tu primer día', 'Habla con la recepcionista en la entrada.'],
  ['Recibir el caso', 'Entra en la oficina de la Dra. Valeria.'],
  ['Entrevistar al cliente', 'Busca a Max en la sala de entrevistas.'],
  ['Investigar las pruebas', 'Lee y guarda los cuatro documentos del archivo.'],
  ['Preparar la estrategia', 'Consulta a Valeria. Lleva el expediente completo.'],
  ['Negociar con la empresa', 'Entra en la sala de negociación.'],
  ['Resolución', 'Revisa el desenlace del caso.']
];
export const documents = [
  { id: 'contract', name: 'Contrato publicitario', kind: 'Contrato', body: 'Max se compromete a publicar tres videos antes del viernes. La empresa se compromete a entregar los materiales necesarios para producirlos.' },
  { id: 'chat', name: 'Conversación de WhatsApp', kind: 'Mensajes', body: 'Empresa (viernes): «Recién tenemos listo el material».\nMax: «¿Puedo publicar mañana?»\nEmpresa: «Sí, está bien».' },
  { id: 'posts', name: 'Registro de publicaciones', kind: 'Registro', body: 'Primer video: miércoles.\nSegundo video: jueves.\nTercer video: sábado.' },
  { id: 'receipt', name: 'Comprobante de pago', kind: 'Transferencia', body: 'Transferencia de S/10.000 a Max por servicios publicitarios.' }
];
export const people = {
  iris: { name: 'Iris', role: 'Abogada junior', jacket: '#476653', hair: '#201912', skin: '#b77653', long: true },
  leo: { name: 'Leo', role: 'Abogado junior', jacket: '#466c98', hair: '#392513', skin: '#dca982', long: false },
  sol: { name: 'Sol', role: 'Abogada junior', jacket: '#c17258', hair: '#674038', skin: '#e5aa76', long: true },
  nico: { name: 'Nico', role: 'Abogado junior', jacket: '#8f6a9f', hair: '#242437', skin: '#976145', long: false },
  reception: { name: 'Recepcionista', role: 'Recepción', jacket: '#ad763e', hair: '#302117', skin: '#a56142', long: true },
  valeria: { name: 'Dra. Valeria', role: 'Abogada supervisora', jacket: '#30466e', hair: '#261f1c', skin: '#bb805c', long: true },
  elena: { name: 'Elena Ríos', role: 'Clienta del estudio', jacket: '#c35570', hair: '#40273e', skin: '#d79874', long: true },
  max: { name: 'Max', role: 'Cliente', jacket: '#8657a2', hair: '#55351f', skin: '#e2a573', long: false },
  torres: { name: 'Sr. Torres', role: 'Representante de la empresa', jacket: '#666675', hair: '#403c38', skin: '#ba8568', long: false }
};
export type Character = typeof people.iris;
export type Person = string;
export const sharedCharacter=(id:Person):Character=>people[id as keyof typeof people]??people.reception;
type Scene = 'reception' | 'valeria' | 'interview' | 'negotiation';
type Choice = { label: string; reply: string; next?: string; patch?: Partial<Save> };
export type Node = {
  id: string; speaker: Person; scene: Scene; mode?: 'cotidiana' | 'importante'; expression: 'serena' | 'preocupado' | 'firme';
  portrait?:'neutral'|'preocupado'|'sorpresa'|'duda'|'serio'|'tranquilo';
  remote?:boolean;
  text: string; followUp?: string; choices: [Choice, Choice, Choice]; when: (save: Save) => boolean;
};
const at = (mission: number) => (s: Save) => s.mission === mission;
const c = (label: string, reply: string, next?: string, patch?: Partial<Save>): Choice => ({ label, reply, next, patch });
const extra = [
  c('¿Cuándo llegó el material?', 'El viernes. El mensaje donde me avisan nos puede ayudar a reconstruir la fecha.'),
  c('¿Te dieron permiso para el sábado?', 'Pregunté por mensaje y me dijeron que sí. Guardé la conversación.'),
  c('¿Quién debía enviar el material?', 'La empresa. Revisemos la cláusula para confirmar cómo se comprometió a entregarlo.')
] as const;
const nodes: Node[] = [
  { id: 'welcome', mode: 'cotidiana', speaker: 'reception', scene: 'reception', expression: 'serena', when: at(0),
    text: '¡Buenos días! Tú debes ser el nuevo abogado. La doctora Valeria te está esperando en su oficina.', choices: [
      c('Muchas gracias, iré a verla.', '¡Mucha suerte en tu primer día!', undefined, { mission: 1 }),
      c('¿Dónde queda su oficina?', 'Cruza el pasillo central. La oficina de Valeria está arriba, a la derecha.', undefined, { mission: 1 }),
      c('¿Sabes qué caso me asignarán hoy?', 'Tenemos un cliente bastante preocupado. La doctora te contará los detalles.', undefined, { mission: 1 })
    ] },
  { id: 'brief', followUp: 'Max está esperando en la sala de entrevistas. Averigua qué ocurrió.', speaker: 'valeria', scene: 'valeria', expression: 'serena', when: at(1),
    text: 'Bienvenido. Tenemos un influencer que necesita ayuda. Una empresa le exige devolver S/10.000 por incumplir un contrato.', choices: [
      c('¿Qué obligaciones tenía nuestro cliente?', 'Debía publicar tres videos publicitarios. Necesitamos revisar las condiciones del contrato.', undefined, { mission: 2 }),
      c('¿Qué pruebas tiene la empresa?', 'La empresa tiene registros de las publicaciones. Debemos contrastarlos con otros documentos.', undefined, { mission: 2 }),
      c('Prefiero escuchar primero al cliente.', 'Me parece bien. Escuchar al cliente es un paso importante antes de sacar conclusiones.', undefined, { mission: 2 })
    ] },
  { id: 'interview', speaker: 'max', scene: 'interview', expression: 'preocupado', when: at(2),
    text: '¡Abogado, estoy en problemas! Una empresa me pagó por publicar tres videos y ahora quiere que le devuelva todo.', choices: [
      c('Cuéntame qué acordaron exactamente.', 'Eran tres videos promocionales por S/10.000, con una fecha límite el viernes.', 'timeline'),
      c('¿Cumpliste con todas las publicaciones?', 'Sí, las tres siguen publicadas. Tengo las fechas de cada una.', 'timeline'),
      c('¿Tienes el contrato y las conversaciones?', 'Sí, traje el contrato, los mensajes y el comprobante de la transferencia.', 'timeline')
    ] },
  { id: 'timeline', speaker: 'max', scene: 'interview', expression: 'preocupado', when: at(2),
    text: 'Publiqué dos videos a tiempo, pero el último salió el sábado porque la empresa me entregó tarde el material.', choices: [
      c('¿Puedes demostrar cuándo recibiste el material?', extra[0].reply, 'extra'),
      c('¿La empresa autorizó el cambio de fecha?', extra[1].reply, 'extra'),
      c('¿Qué establece el contrato sobre los retrasos?', 'No recuerdo una cláusula específica sobre retrasos. Sí recuerdo que la empresa debía darme el material.', 'extra')
    ] },
  { id: 'extra', speaker: 'max', scene: 'interview', expression: 'serena', when: at(2),
    text: 'Dejé una copia de todo en el archivo. Si queda alguna duda sobre la entrega, puedo aclararla ahora.', choices: [
      c(extra[0].label, extra[0].reply, 'closeInterview'),
      c(extra[1].label, extra[1].reply, 'closeInterview'),
      c('Gracias, iré a revisar las pruebas.', 'Encontrarás todo sobre la mesa del archivo.', undefined, { mission: 3 })
    ] },
  { id: 'closeInterview', speaker: 'max', scene: 'interview', expression: 'serena', when: at(2),
    text: '¿Algo más antes de que revises la carpeta?', choices: [
      c(extra[2].label, extra[2].reply, 'closeInterview'),
      c('¿Dónde está registrado el pago?', 'En el comprobante de transferencia, junto con las otras pruebas.', 'closeInterview'),
      c('Por ahora tengo lo necesario.', 'Gracias por escucharme. Nos vemos después.', undefined, { mission: 3 })
    ] },
  { id: 'more', speaker: 'valeria', scene: 'valeria', expression: 'serena', when: at(3),
    text: 'Antes de preparar una estrategia, revisemos los cuatro documentos. Cada uno responde una pregunta distinta.', choices: [
      c('Volveré al archivo.', 'Busca la mesa con las cuatro pruebas reunidas.'),
      c('¿Por qué importa el registro?', 'Permite comparar las fechas reales de publicación con el plazo acordado.'),
      c('¿Qué puede demostrar el comprobante?', 'Confirma cuánto pagó la empresa y por qué concepto.')
    ] },
  { id: 'strategy', speaker: 'valeria', scene: 'valeria', expression: 'serena', when: at(4),
    text: 'Ya tenemos la versión del cliente y las pruebas. ¿Cómo propones abordar el conflicto?', choices: [
      c('Presentar los mensajes donde se autorizó cambiar la fecha.', 'Buena estrategia. Debemos revisar el contexto y la validez de esos mensajes.', undefined, { strategy: 0, mission: 5 }),
      c('Proponer una negociación considerando las obligaciones de ambas partes.', 'Podría ser una buena forma de proteger los intereses del cliente y evitar un conflicto prolongado.', undefined, { strategy: 1, mission: 5 }),
      c('Exigir que la empresa retire inmediatamente su reclamo.', 'Debemos tener cuidado. Antes de exigir algo, necesitamos argumentos suficientes.', undefined, { strategy: 2, mission: 5 })
    ] },
  { id: 'negotiate', speaker: 'torres', scene: 'negotiation', expression: 'firme', when: at(5),
    text: 'El último video fue publicado fuera del plazo. Exigimos que nuestro dinero sea devuelto.', choices: [
      c('Tenemos mensajes donde su empresa autorizó el cambio de fecha.', 'Necesito ver quién respondió y cuándo lo hizo.', 'round', { opening: 0 }),
      c('Nuestro cliente realizó las publicaciones. Propongo buscar una solución razonable.', 'Podemos escuchar una propuesta si reconoce el efecto del retraso en la campaña.', 'round', { opening: 1 }),
      c('No estamos dispuestos a negociar. Resolveremos el conflicto por otra vía.', 'La empresa mantiene su reclamo. Antes de terminar, ¿tienen alguna propuesta concreta?', 'round', { opening: 2 })
    ] }
];
export function getNode(id: string, save: Save): Node | undefined {
  if (id === 'round' && save.mission === 5) {
    const chat = save.evidence.includes('chat');
    return { id, mode: 'importante', speaker: 'torres', scene: 'negotiation', expression: 'firme', when: at(5),
      text: save.opening === 2 ? 'Todavía podemos dejar una propuesta por escrito. ¿Qué quieren hacer?' :
        chat ? 'El mensaje menciona el sábado. Antes de cerrar, revisemos qué ocurrió con la campaña.' :
        'Todavía falta confirmar el alcance de esa autorización. ¿Cómo proponen continuar?',
      choices: [
        c(chat ? 'Revisar la autorización y cerrar el reclamo por escrito.' : 'Contrastar las fechas y solicitar confirmación de la autorización.',
          chat ? 'Revisaré si podemos cerrar con esa constancia.' : 'Necesitamos confirmar la conversación primero.', undefined, { mission: 6, ending: resolve(save, 0) }),
        c(save.strategy === 1 ? 'Acordar una compensación en servicios y conservar el pago.' : 'Pedir otra reunión para revisar el impacto del retraso.',
          'Voy a transmitir esa propuesta a la empresa.', undefined, { mission: 6, ending: resolve(save, 1) }),
        c('Dar por terminada la negociación.', 'Dejaremos constancia de que la reunión terminó sin acuerdo.', undefined, { mission: 6, ending: resolve(save, 2) })
      ] };
  }
  const node = nodes.find(n => n.id === id && n.when(save));
  return node && { ...node, mode: node.mode ?? 'importante' };
}
export function choose(save: Save, choice: Choice): Save {
  return { ...save, ...choice.patch, decisions: [...save.decisions, choice.label] };
}
export const endings = {
  favorable: ['Acuerdo favorable', 'Las partes reconocieron las circunstancias del retraso y acordaron cerrar el reclamo sin exigir la devolución total.'],
  pending: ['Negociación pendiente', 'Las partes necesitan revisar más información. Dejaron la conversación abierta para una próxima reunión.'],
  unresolved: ['Conflicto sin resolver', 'La reunión terminó sin acuerdo. Las partes consideran continuar por la vía judicial.']
};
