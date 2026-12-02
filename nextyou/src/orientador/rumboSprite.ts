const palette=['','#11152d','#ffffff','#1545ff','#00d9ff','#ffde00','#8528ff'];
const pixels=[
 '0000000110000000',
 '0000000550000000',
 '0000000110000000',
 '0000011111100000',
 '0001122222211000',
 '0012222222222100',
 '0012333333332100',
 '0112344334432110',
 '0612344334432160',
 '0612333333332160',
 '0112334444332110',
 '0012222222222100',
 '0001122222211000',
 '0000011111100000',
 '0000333333330000',
 '0000000000000000',
];

export function rumboSprite(){
  const sprite=document.createElement('span');
  sprite.className='rumbo-sprite';
  sprite.setAttribute('aria-hidden','true');
  const sheet=document.createElement('canvas');
  sheet.width=96;sheet.height=16;
  const ctx=sheet.getContext('2d');
  const expressions=[
    ['34433443','34433443','33444433'],
    ['33333333','34433443','33444433'],
    ['34433343','34433343','33344333'],
    ['34333443','34333443','33344333'],
    ['34433443','34433443','33444433'],
    ['34433443','34433443','33411433'],
  ];
  if(ctx)expressions.forEach(([eyes,lower,mouth],frame)=>{
    pixels.forEach((row,y)=>{
      const face=y===7?eyes:y===8?lower:y===10?mouth:'';
      const pattern=face?row.slice(0,4)+face+row.slice(12):row;
      [...pattern].forEach((pixel,x)=>{
        if(pixel==='0')return;
        ctx.fillStyle=palette[Number(pixel)];
        ctx.fillRect(frame*16+x,y,1,1);
      });
    });
  });
  sprite.append(sheet);
  return sprite;
}
