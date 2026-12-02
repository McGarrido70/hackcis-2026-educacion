import type {Avatar} from '../game/state.ts';
export const styles=['Camiseta','Chaqueta','Sudadera','Formal','Vestido','Jardinera'];
export const bottoms=['Jeans','Pantalón','Short','Falda'];
export const accessories=['Ninguno','Gorra','Gafas','Mochila','Audífonos'];
export const shoes=['Zapatos','Zapatillas','Botas'];
export type Appearance={hair:string;skin:string;top:string;bottom:string;shoe:string;accent:string;cut:number;style:number;lower:number;foot:number;accessory:number};
export const defaultAppearance=(avatar:Avatar):Appearance=>({hair:'#473044',skin:'#bf8261',top:avatar==='iris'?'#8b5cf6':'#2563eb',bottom:'#273554',shoe:'#24283c',accent:'#facc15',cut:avatar==='iris'?1:0,style:0,lower:0,foot:0,accessory:0});
export function drawAvatar(rect:(x:number,y:number,w:number,h:number,color:string)=>void,p:Appearance,back=false,step=0){
 const dress=p.style===4,overalls=p.style===5;
 if(back&&p.accessory===3)rect(-12,-28,24,19,p.accent);
 rect(-8,-15+step,7,11,p.lower===2||p.lower===3||dress?p.skin:p.bottom);
 rect(2,-15-step,7,11,p.lower===2||p.lower===3||dress?p.skin:p.bottom);
 rect(-10,-5+step,8,p.foot===2?6:4,p.shoe);rect(2,-5-step,8,p.foot===2?6:4,p.shoe);
 if(p.foot===1){rect(-10,-1+step,8,2,p.accent);rect(2,-1-step,8,2,p.accent);}
 rect(-10,-25,20,13,p.top);rect(-12,-22,4,9,p.skin);rect(8,-22,4,9,p.skin);
 if(dress||p.lower===3){rect(-10,-15,20,5,dress?p.top:p.bottom);rect(-12,-11,24,3,dress?p.top:p.bottom);}
 if(overalls){rect(-6,-24,3,12,p.bottom);rect(3,-24,3,12,p.bottom);rect(-7,-17,14,6,p.bottom);}
 if(p.style===1||p.style===3)rect(-1,-24,2,10,p.accent);
 if(p.style===2)rect(-5,-15,10,3,p.accent);
 rect(-9,-43,18,p.cut===1?20:15,p.hair);
 if(p.cut===2)rect(-5,-47,10,6,p.hair);
 if(!back){rect(-7,-39,14,11,p.skin);rect(-5,-35,2,2,'#231c30');rect(3,-35,2,2,'#231c30');rect(-2,-30,4,1,'#914b4d');}
 if(p.accessory===1){rect(-9,-45,18,5,p.accent);rect(-12,-41,23,2,p.accent);}
 if(!back&&p.accessory===2){rect(-7,-36,6,2,p.accent);rect(1,-36,6,2,p.accent);}
 if(p.accessory===4){rect(-9,-45,18,2,p.accent);rect(-11,-39,3,7,p.accent);rect(8,-39,3,7,p.accent);}
}
