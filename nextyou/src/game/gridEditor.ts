import { element, type MobileUi } from './mobileUi.ts';

type Tile={id:string;name:string;symbol:string;color:string};
type Settings={
  size:number;rows?:number;allowReset?:boolean;tiles:readonly Tile[];cells?:string[];
  onChange:(cells:string[])=>void;
};

export function gridEditor(ui:MobileUi,panel:HTMLElement,settings:Settings){
  const {size,tiles,onChange}=settings;
  let cells=settings.cells?.slice()??Array<string>(size*(settings.rows??size)).fill('');
  let tool=tiles[0].id;
  let source:number|undefined;
  const history:string[][]=[];
  const palette=element('div','','design-palette');
  const controls=element('div','','design-controls');
  const grid=element('div','','design-grid');
  grid.style.setProperty('--grid-size',String(size));
  grid.setAttribute('role','group');
  grid.setAttribute('aria-label','Terreno de '+size+' por '+(settings.rows??size)+' casillas');
  const status=element('p');
  status.setAttribute('role','status');
  const tileButtons=new Map<string,HTMLButtonElement>();
  const buttons=cells.map((_,index)=>{
    const button=ui.button({label:'',action:()=>edit(index)});
    grid.append(button);
    return button;
  });
  const undo=ui.button({label:'Deshacer',action:()=>{
    const previous=history.pop();
    if(previous){source=undefined;cells=previous;refresh();onChange(cells.slice());}
  }});
  function addTool(id:string,label:string,group:HTMLElement){
    const button=ui.button({label,action:()=>{tool=id;source=undefined;refresh();}});
    tileButtons.set(id,button);group.append(button);
  }
  for(const tile of tiles)addTool(tile.id,tile.symbol+' · '+tile.name,palette);
  addTool('move','Mover',controls);
  addTool('delete','Eliminar',controls);
  controls.append(undo);
  if(settings.allowReset)controls.append(ui.button({label:'Reiniciar',action:()=>{
    if(!cells.some(Boolean))return;
    history.push(cells);cells=Array<string>(cells.length).fill('');source=undefined;
    refresh();onChange(cells.slice());
  }}));
  function refresh(){
    undo.disabled=history.length===0;
    for(const [id,button] of tileButtons)button.setAttribute('aria-pressed',String(id===tool));
    buttons.forEach((button,index)=>{
      const tile=tiles.find(entry=>entry.id===cells[index]);
      button.textContent=tile?.symbol??'';
      button.style.setProperty('--tile-color',tile?.color??'#263f40');
      button.setAttribute('aria-label','Fila '+(Math.floor(index/size)+1)+', columna '+(index%size+1)+', '+(tile?.name??'vacía'));
      button.classList.toggle('design-source',source===index);
    });
    status.textContent=tool==='move'?(source===undefined?'Elige la casilla de origen.':'Elige el destino. Si está ocupado, se intercambian los elementos.'):
      tool==='delete'?'Toca la casilla que quieres vaciar.':'Coloca '+tiles.find(tile=>tile.id===tool)!.name+' en una casilla.';
  }
  function edit(index:number){
    const previous=cells.slice();
    if(tool==='move'){
      if(source===undefined){if(cells[index])source=index;refresh();return;}
      [cells[source],cells[index]]=[cells[index],cells[source]];
      source=undefined;
    }else cells[index]=tool==='delete'?'':tool;
    if(previous.some((id,i)=>id!==cells[i])){
      history.push(previous);
      onChange(cells.slice());
    }
    refresh();
  }
  panel.append(palette,controls,status,grid);
  refresh();
  onChange(cells.slice());
}
