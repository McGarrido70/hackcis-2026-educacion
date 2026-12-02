import { signalGraph } from './electronicsUi.ts';
import type { PhotoGallery } from './campaign.ts';
import { element, type MobileUi } from './mobileUi.ts';
import { notebookArt } from './notebookArt.ts';
import { periodChart } from './economicsUi.ts';

function festivalPhoto(id:string){
  const canvas=element('canvas','','festival-photo');
  canvas.width=120;canvas.height=72;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx)return canvas;
  const rect=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const person=(x:number,y:number,jacket:string)=>{
    rect('#584457',x-1,y,6,5);rect('#da9e74',x,y+2,4,4);
    rect(jacket,x-2,y+6,8,7);rect('#344260',x,y+13,2,4);rect('#344260',x+3,y+13,2,4);
  };
  const booth=(x:number,c:string,name:string)=>{
    rect('#d7a678',x,19,29,30);rect(c,x-2,19,33,8);
    rect('#35455e',x+4,30,21,11);rect('#fff0ab',x+2,42,25,4);
    ctx.fillStyle='#fff4d5';ctx.font='5px monospace';ctx.fillText(name,x+3,25);
  };
  rect('#75b4df',0,0,120,72);rect('#e6c891',0,36,120,36);
  rect('#ffe6a6',98,6,12,10);
  for(let x=0;x<120;x+=15){rect('#7c785c',x,26,4,14);rect('#4d8f82',x-4,18,13,13);}
  for(let x=7;x<120;x+=16)rect('#bb946e',x,54+(x%5)*2,10,2);
  switch(id){
    case 'opening':
    case 'music':
    case 'team':
      rect('#413e66',28,14,62,38);rect('#c8e8ed',32,18,54,23);rect('#99675a',24,46,70,6);
      ctx.fillStyle='#344768';ctx.font='6px monospace';ctx.fillText('FESTIVAL',44,26);
      for(let i=0;i<(id==='team'?5:3);i++)person(38+i*10, id==='team'?32:29,['#e06860','#5780bd','#7164ab'][i%3]);
      if(id==='opening')rect('#ff786b',31,42,56,2);
      if(id==='music'){rect('#323859',70,36,7,9);rect('#ffcf74',48,38,12,3);}
      if(id!=='team')for(let i=0;i<5;i++)person(12+i*22,51+(i%2)*4,'#7b5eaa');
      break;
    case 'aid':
      booth(73,'#637fb4','ASISTENCIA');
      rect('#886958',35,54,26,4);person(44,41,'#a26780');
      person(33,37,'#e5f6ea');person(57,39,'#d8f1ed');
      rect('#f4eee4',69,50,8,6);rect('#d55f63',72,51,2,4);
      break;
    case 'closed':
      booth(74,'#617d9b','LATERAL');
      for(const x of [25,57,92])rect('#465371',x,40,3,25);
      rect('#f7c44c',24,47,71,4);
      for(let x=27;x<94;x+=9)rect('#654f5d',x,47,3,4);
      person(15,41,'#9783ba');
      break;
    default:
      booth(8,'#b95970','COMIDA');booth(47,'#4a759e','BEBIDAS');booth(85,'#9a677c','PUESTO');
      for(let i=0;i<7;i++)person(12+i*15,43+(i%3)*4,['#749a9b','#a76a79','#776baf'][i%3]);
  }
  return canvas;
}

export function photoGallery(ui:MobileUi,gallery:PhotoGallery,submit:((reviewed:string[])=>void)|undefined,back:()=>void){
  const panel=ui.screen(gallery.title,'quest-overlay festival-gallery');
  const preview=element('figure','','festival-preview');
  const grid=element('div','','festival-grid');
  const status=element('p');
  status.setAttribute('role','status');
  const reviewed=new Set<string>();
  const notebook=gallery.style==='notebook';
  const series=gallery.style==='series';
  const records=gallery.style==='records';
  const signals=gallery.style==='signals';
  const mechanical=gallery.style==='mechanical';
  const comparison=records&&gallery.compare;
  let previous:number|undefined;
  const counter=signals||series||mechanical?'Gráficos revisados ':records?'Registros revisados ':notebook?'Páginas revisadas ':'Fotografías revisadas ';
  const frames=records||signals||series||mechanical?[]:gallery.photos.map(photo=>notebook?notebookArt(photo.id):festivalPhoto(photo.id));
  const buttons:HTMLButtonElement[]=[];
  const finish=ui.button({label:signals||mechanical?'Guardar informe comparativo':series?'Guardar series':records?'Guardar expediente':notebook?'Guardar resumen autorizado':'Guardar archivo fotográfico',action:()=>submit?.([...reviewed])},'mobile-primary');
  finish.disabled=true;
  gallery.photos.forEach((photo,index)=>{
    const button=ui.button({label:(index+1)+'. '+photo.title,action:()=>{
      reviewed.add(photo.id);
      for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(i===index));
      const caption=element('figcaption');
      caption.append(element('strong',photo.title),element('p',photo.body));
      if(signals)preview.replaceChildren(caption,signalGraph([photo]));
      else if(mechanical){
        preview.replaceChildren(caption);
        for(const [index,title] of ['Temperatura relativa','Vibración relativa'].entries()){
          const row=element('div','','atlas-trend');
          row.append(element('strong',title));
          for(const [point,value] of (photo.values??[]).slice(index*3,index*3+3).entries()){
            const bar=element('span', ['Inicio','Mitad','Final'][point]+' · '+value+' puntos');
            bar.style.setProperty('--level',value+'%');row.append(bar);
          }
          preview.append(row);
        }
      }else if(series)preview.replaceChildren(caption,periodChart(photo.values??[],value=>value+' puntos'));
      else if(records){
        preview.replaceChildren(caption);
        if(comparison&&previous!==undefined&&previous!==index){
          const other=gallery.photos[previous];
          const reference=element('div','','civil-reference');
          reference.append(element('strong','Comparar con · '+other.title),element('p',other.body));
          preview.append(reference);
        }
        if(comparison)previous=index;
      }else preview.replaceChildren(frames[index],caption);
      status.textContent=counter+reviewed.size+'/'+gallery.photos.length;
      finish.disabled=reviewed.size!==gallery.photos.length;
    }});
    button.setAttribute('aria-pressed','false');
    buttons.push(button);grid.append(button);
  });
  preview.append(element('p',mechanical?'Compara índices ficticios. Los puntos muestran cambios relativos.':series?'Selecciona un indicador para comparar ambos periodos.':records?'Selecciona un registro para leer su contenido y el respaldo disponible.':notebook?'Abre las páginas que Adrián eligió mostrar. El resumen es solo para Mariana.':'Selecciona una fotografía para ver la toma y su ficha.'));
  status.textContent=counter+'0/'+gallery.photos.length;
  panel.append(grid);
  if(signals){
    panel.append(ui.button({label:'Superponer los tres registros',action:()=>{
      preview.replaceChildren(signalGraph(gallery.photos),element('p','Cian: original · Lila: procesada · Dorado: recibida. Un hueco indica un dato ausente.'));
    }}));
  }
  panel.append(preview);
  if(submit)panel.append(status,finish);
  panel.append(ui.button({label:'Volver',action:back}));
}
