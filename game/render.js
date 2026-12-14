// Canvas rendering: rich terrain tiles, chibi class figures, portraits,
// banners and panels. Everything is drawn in code — no image files.
import {CLASSES,WEAPONS} from './data-units.js';

export const TILE=36, MAP_X=8, MAP_Y=44;
export const tilePx=(x,y)=>[MAP_X+x*TILE,MAP_Y+y*TILE];
// Deterministic per-tile hash so scenery is stable between frames.
export function hash(x,y,salt=0){
  let h=(x*374761393+y*668265263+salt*974634211)|0;
  h=(h^(h>>13))*1274126177; return ((h^(h>>16))>>>0)/4294967295;
}
export function panel(ctx,x,y,w,h,fill='rgba(24,17,10,0.92)',border='#c9a24e'){
  ctx.save();
  ctx.fillStyle=fill; ctx.strokeStyle=border; ctx.lineWidth=2;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,8); ctx.fill(); ctx.stroke();
  ctx.strokeStyle='rgba(201,162,78,0.35)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.roundRect(x+4,y+4,w-8,h-8,6); ctx.stroke();
  ctx.restore();
}
export function text(ctx,str,x,y,size=14,color='#f3e5c3',align='left',bold=false){
  ctx.save();
  ctx.font=`${bold?'bold ':''}${size}px Georgia,serif`;
  ctx.fillStyle=color; ctx.textAlign=align; ctx.textBaseline='middle';
  ctx.shadowColor='rgba(0,0,0,0.7)'; ctx.shadowBlur=3; ctx.shadowOffsetY=1;
  ctx.fillText(str,x,y);
  ctx.restore();
}
export function hpBar(ctx,x,y,w,hp,maxHp,side){
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,0.65)'; ctx.fillRect(x-1,y-1,w+2,7);
  const frac=Math.max(0,hp/maxHp);
  ctx.fillStyle=frac>0.5?'#58c24e':frac>0.25?'#e8c33c':'#d8452e';
  if(side==='enemy'&&frac>0.5) ctx.fillStyle='#c94f6d';
  ctx.fillRect(x,y,w*frac,5);
  ctx.restore();
}
function tree(ctx,cx,cy,s,pine=false){
  ctx.save();
  ctx.fillStyle='#5b3a1e'; ctx.fillRect(cx-2*s,cy+4*s,4*s,8*s);
  if(pine){
    ctx.fillStyle='#1f4a34';
    for(let i=0;i<3;i++){
      ctx.beginPath();
      ctx.moveTo(cx,cy-(16-i*6)*s);
      ctx.lineTo(cx-(11-i*2.5)*s,cy+(4-i*5)*s);
      ctx.lineTo(cx+(11-i*2.5)*s,cy+(4-i*5)*s);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle='rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(cx,cy-16*s); ctx.lineTo(cx-4*s,cy-8*s); ctx.lineTo(cx+4*s,cy-8*s); ctx.fill();
  }else{
    const greens=['#2e6e35','#3a8a42','#4da653'];
    for(let i=0;i<3;i++){
      ctx.fillStyle=greens[i];
      ctx.beginPath();
      ctx.arc(cx+(i-1)*6*s,cy-(4+i*3)*s,(10-i*2)*s,0,Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle='rgba(255,240,180,0.35)';
    ctx.beginPath(); ctx.arc(cx-4*s,cy-11*s,4*s,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}
function house(ctx,cx,cy,s,roof='#a8502e'){
  ctx.save();
  ctx.fillStyle='#e8d8b0'; ctx.fillRect(cx-11*s,cy-2*s,22*s,13*s);
  ctx.fillStyle=roof;
  ctx.beginPath(); ctx.moveTo(cx-14*s,cy-2*s); ctx.lineTo(cx,cy-13*s); ctx.lineTo(cx+14*s,cy-2*s); ctx.fill();
  ctx.fillStyle='#5b3a1e'; ctx.fillRect(cx-3*s,cy+3*s,6*s,8*s);
  ctx.fillStyle='#ffd76e'; ctx.fillRect(cx-9*s,cy+2*s,4*s,4*s); ctx.fillRect(cx+5*s,cy+2*s,4*s,4*s);
  ctx.restore();
}
export function drawTile(ctx,ch,x,y,time=0){
  const [px,py]=tilePx(x,y), T=TILE, r=hash(x,y);
  ctx.save();
  // Base ground with subtle checker + noise patches.
  const base={'.':['#7fae4e','#74a346'],'-':['#c9b183','#bfa578'],'f':['#5d8f43','#54823c'],
    'T':['#4a7a44','#426e3d'],'h':['#93a854','#879c4c'],'^':['#8a8f96','#7d828a'],
    '~':['#2e7ab8','#2a70ac'],'=':['#2e7ab8','#2a70ac'],'v':['#86b356','#7ba64e'],
    'F':['#9a958c','#8f8a81'],':':['#e0cf9e','#d6c491'],'*':['#6e5a7a','#645270'],
    'g':['#9a958c','#8f8a81']}[ch]||['#7fae4e','#74a346'];
  ctx.fillStyle=base[(x+y)%2]; ctx.fillRect(px,py,T,T);
  ctx.fillStyle='rgba(255,255,220,0.06)';
  if(r>0.5) ctx.fillRect(px+r*20,py+hash(x,y,3)*24,10,5);
  ctx.strokeStyle='rgba(40,60,25,0.25)'; ctx.lineWidth=1;
  ctx.strokeRect(px+0.5,py+0.5,T-1,T-1);
  const cx=px+T/2, cy=py+T/2;
  if(ch==='.'||ch==='v'){
    ctx.strokeStyle='rgba(46,90,35,0.5)';
    for(let i=0;i<3;i++){
      const gx=px+6+hash(x,y,i+5)*24, gy=py+10+hash(x,y,i+9)*20;
      ctx.beginPath(); ctx.moveTo(gx,gy); ctx.lineTo(gx-2,gy-5); ctx.moveTo(gx+3,gy); ctx.lineTo(gx+5,gy-5); ctx.stroke();
    }
    if(r>0.78){ ctx.fillStyle='#f2d3dc'; ctx.beginPath(); ctx.arc(px+8+r*18,py+8+hash(x,y,7)*18,2,0,Math.PI*2); ctx.fill(); }
  }
  if(ch==='-'){
    ctx.fillStyle='rgba(120,95,60,0.35)';
    ctx.fillRect(px,cy-8,T,16);
    ctx.fillStyle='rgba(90,70,45,0.5)';
    for(let i=0;i<3;i++) ctx.fillRect(px+4+i*12,cy-2+((i%2)?3:-3),6,3);
  }
  if(ch==='f'){ tree(ctx,cx-8,cy+2,0.85); tree(ctx,cx+9,cy-4,0.7); tree(ctx,cx+2,cy+9,0.6); }
  if(ch==='T'){ tree(ctx,cx-8,cy+3,0.9,true); tree(ctx,cx+9,cy-3,0.75,true); tree(ctx,cx+1,cy+10,0.6,true); }
  if(ch==='h'){
    ctx.fillStyle='#7d9448';
    ctx.beginPath(); ctx.moveTo(px+3,py+T-4); ctx.quadraticCurveTo(cx,py-6,px+T-3,py+T-4); ctx.fill();
    ctx.fillStyle='#a8bc62';
    ctx.beginPath(); ctx.moveTo(px+10,py+T-6); ctx.quadraticCurveTo(cx,py+2,px+T-10,py+T-6); ctx.fill();
    tree(ctx,cx+10,cy+4,0.5);
  }
  if(ch==='^'){
    ctx.fillStyle='#6e737c';
    ctx.beginPath(); ctx.moveTo(px+1,py+T-2); ctx.lineTo(cx,py+2); ctx.lineTo(px+T-1,py+T-2); ctx.fill();
    ctx.fillStyle='#f4f7fa';
    ctx.beginPath(); ctx.moveTo(cx-6,py+11); ctx.lineTo(cx,py+2); ctx.lineTo(cx+6,py+11);
    ctx.lineTo(cx+2,py+9); ctx.lineTo(cx,py+12); ctx.lineTo(cx-3,py+9); ctx.fill();
    ctx.fillStyle='rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.moveTo(cx,py+2); ctx.lineTo(px+T-1,py+T-2); ctx.lineTo(cx,py+T-2); ctx.fill();
  }
  if(ch==='~'||ch==='='){
    ctx.fillStyle='rgba(160,220,255,0.35)';
    const off=((time/600)+(x+y)*0.37)%1;
    for(let i=0;i<2;i++){
      const wy=py+9+i*16+Math.sin(time/500+x+i)*2;
      ctx.beginPath();
      ctx.ellipse(px+8+((off*20+i*11)%22),wy,7,2,0,0,Math.PI*2); ctx.fill();
    }
  }
  if(ch==='='){
    ctx.fillStyle='#8a6238'; ctx.fillRect(px,py+6,T,T-12);
    ctx.fillStyle='#a87848';
    for(let i=0;i<4;i++) ctx.fillRect(px+2+i*9,py+7,7,T-14);
    ctx.fillStyle='#6e4a28'; ctx.fillRect(px,py+5,T,3); ctx.fillRect(px,py+T-8,T,3);
  }
  if(ch==='v'){ house(ctx,cx-6,cy+2,0.8); house(ctx,cx+11,cy+7,0.55,'#7a5a8a'); }
  if(ch==='F'||ch==='g'){
    ctx.fillStyle='#b0aa9e'; ctx.fillRect(px+3,py+8,T-6,T-10);
    ctx.fillStyle='#8f8a81';
    for(let i=0;i<4;i++) ctx.fillRect(px+3+i*8,py+3,6,7);
    ctx.fillStyle='#4a4238'; ctx.fillRect(cx-5,py+16,10,T-18);
    ctx.fillStyle='#c94f2e';
    ctx.beginPath(); ctx.moveTo(cx,py-2); ctx.lineTo(cx+11,py+2); ctx.lineTo(cx,py+6); ctx.fill();
    ctx.strokeStyle='#5b3a1e'; ctx.beginPath(); ctx.moveTo(cx,py-2); ctx.lineTo(cx,py+10); ctx.stroke();
  }
  if(ch==='*'){
    ctx.fillStyle='#8a2e4a'; ctx.fillRect(px+5,py+6,T-10,T-8);
    ctx.fillStyle='#f2c14e';
    ctx.beginPath(); ctx.moveTo(cx-9,py+12); ctx.lineTo(cx-9,py+4); ctx.lineTo(cx-3,py+9);
    ctx.lineTo(cx,py+2); ctx.lineTo(cx+3,py+9); ctx.lineTo(cx+9,py+4); ctx.lineTo(cx+9,py+12); ctx.fill();
    ctx.fillStyle='#5b3a6e'; ctx.fillRect(cx-6,py+16,12,14);
  }
  if(ch===':'){
    ctx.fillStyle='rgba(190,165,110,0.6)';
    for(let i=0;i<4;i++){ ctx.beginPath(); ctx.arc(px+6+hash(x,y,i)*24,py+8+hash(x,y,i+4)*20,2,0,Math.PI*2); ctx.fill(); }
  }
  ctx.restore();
}
// Chibi class figure: mount/wings behind, cape, body, head, weapon.
export function drawUnit(ctx,u,px,py,time=0,opts={}){
  const c=CLASSES[u.cls], w=WEAPONS[u.weapon];
  const bob=opts.still?0:Math.sin(time/420+u.uid*1.7)*1.4;
  const cx=px+TILE/2, ground=py+TILE-4, cy=ground-14+bob;
  ctx.save();
  if(u.acted&&u.side==='player') ctx.globalAlpha=0.55;
  // Shadow + side ring
  ctx.fillStyle='rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(cx,ground+1,13,4,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle=u.side==='player'?'rgba(80,160,255,0.9)':'rgba(255,80,80,0.9)';
  ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(cx,ground+1,14,5,0,0,Math.PI*2); ctx.stroke();
  const flip=u.side==='enemy'?-1:1;
  ctx.translate(cx,cy); ctx.scale(flip,1);
  // Mounts & wings
  if(c.tags.includes('cavalry')){
    ctx.fillStyle=u.side==='player'?'#8a6238':'#4a3a34';
    ctx.beginPath(); ctx.ellipse(0,8,15,7,0,0,Math.PI*2); ctx.fill();           // horse body
    ctx.beginPath(); ctx.ellipse(13,1,6,4.5,-0.6,0,Math.PI*2); ctx.fill();     // neck/head
    ctx.fillRect(-13,10,3.5,9); ctx.fillRect(9,10,3.5,9);                       // legs
    ctx.strokeStyle='#3a2818'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(-14,5); ctx.quadraticCurveTo(-19,12,-17,18); ctx.stroke(); // tail
    ctx.fillStyle=c.cape; ctx.fillRect(-7,3,14,6);                              // saddle blanket
  }
  if(c.tags.includes('flier')){
    const flap=Math.sin(time/160+u.uid)*4;
    ctx.fillStyle=u.cls==='wyvern'?'#4a6e5e':'#f4f7fa';
    for(const s of[-1,1]){
      ctx.beginPath();
      ctx.moveTo(s*3,-4);
      ctx.quadraticCurveTo(s*20,-16-flap,s*24,-4-flap);
      ctx.quadraticCurveTo(s*14,-2,s*5,4);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle=u.cls==='wyvern'?'#5b7a6e':'#e8eef7';
    ctx.beginPath(); ctx.ellipse(0,9,13,6,0,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12,3,5.5,4,-0.5,0,Math.PI*2); ctx.fill();
  }
  // Cape
  ctx.fillStyle=c.cape;
  ctx.beginPath(); ctx.moveTo(-6,-8); ctx.quadraticCurveTo(-13,4,-10,15);
  ctx.lineTo(2,15); ctx.quadraticCurveTo(-2,2,-1,-8); ctx.fill();
  // Body / armour
  ctx.fillStyle=c.color;
  ctx.beginPath(); ctx.roundRect(-7,-9,14,17,5); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.28)'; ctx.fillRect(-7,-9,5,17);
  ctx.fillStyle='#3a2c1a'; ctx.fillRect(-7,4,14,3);                            // belt
  ctx.fillStyle='#f2c14e'; ctx.fillRect(-2,4,4,3);                             // buckle
  if(c.tags.includes('armor')){
    ctx.fillStyle='#c8ccd6';
    ctx.beginPath(); ctx.arc(-8,-7,5,0,Math.PI*2); ctx.arc(8,-7,5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#9aa0ae'; ctx.fillRect(-8,8,6,8); ctx.fillRect(2,8,6,8);   // greaves
  }
  // Head
  ctx.fillStyle=u.skin;
  ctx.beginPath(); ctx.arc(0,-16,8,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=u.hair;
  ctx.beginPath(); ctx.arc(0,-18.5,8.2,Math.PI*0.95,Math.PI*2.05); ctx.fill();
  ctx.fillRect(-8,-19,3.5,9);                                                  // side hair
  if(u.cls==='lord'||u.boss){                                                  // circlet / crown
    ctx.fillStyle='#f2c14e'; ctx.fillRect(-7,-23,14,3.5);
    ctx.fillStyle=u.boss?'#d8452e':'#2e9ed8';
    ctx.beginPath(); ctx.arc(0,-21,2,0,Math.PI*2); ctx.fill();
  }
  if(u.cls==='knight'||u.cls==='general'){                                     // helm
    ctx.fillStyle='#b8bec9';
    ctx.beginPath(); ctx.arc(0,-17,8.6,Math.PI,Math.PI*2); ctx.fill();
    ctx.fillRect(-8.6,-17,17.2,3);
    ctx.fillStyle='#c94f2e'; ctx.fillRect(-1.5,-29,3,7);                       // plume
  }
  ctx.fillStyle=u.eye; ctx.beginPath(); ctx.arc(3.4,-15.5,1.5,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='rgba(240,140,140,0.55)';
  ctx.beginPath(); ctx.arc(5.5,-12.5,2,0,Math.PI*2); ctx.fill();
  // Weapon in front hand
  ctx.save(); ctx.translate(9,-2); ctx.rotate(opts.attacking?-0.9:-0.35);
  if(w.type==='sword'){
    ctx.fillStyle='#d8dde6'; ctx.beginPath();
    ctx.moveTo(0,0); ctx.lineTo(3,-3); ctx.lineTo(20,-16); ctx.lineTo(22,-13); ctx.lineTo(4,2); ctx.fill();
    ctx.fillStyle='#8a6238'; ctx.fillRect(-4,1,7,3);
  }else if(w.type==='lance'){
    ctx.strokeStyle='#8a6238'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(-6,6); ctx.lineTo(16,-16); ctx.stroke();
    ctx.fillStyle='#d8dde6'; ctx.beginPath();
    ctx.moveTo(16,-16); ctx.lineTo(23,-21); ctx.lineTo(19,-12); ctx.fill();
    ctx.fillStyle=c.cape; ctx.beginPath();
    ctx.moveTo(13,-13); ctx.lineTo(20,-10); ctx.lineTo(13,-7); ctx.fill();    // pennant
  }else if(w.type==='axe'){
    ctx.strokeStyle='#8a6238'; ctx.lineWidth=3.5;
    ctx.beginPath(); ctx.moveTo(-4,7); ctx.lineTo(10,-12); ctx.stroke();
    ctx.fillStyle='#b8bec9'; ctx.beginPath();
    ctx.moveTo(8,-15); ctx.quadraticCurveTo(20,-13,19,-3); ctx.quadraticCurveTo(12,-6,8,-6); ctx.fill();
  }else if(w.type==='bow'){
    ctx.strokeStyle='#6e4a28'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(6,-4,13,-1.15,1.15); ctx.stroke();
    ctx.strokeStyle='rgba(240,240,230,0.9)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(11.5,-15.5); ctx.lineTo(11.5,7.5); ctx.stroke();
    ctx.strokeStyle='#c9b183'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,-4); ctx.lineTo(17,-4); ctx.stroke();
  }else if(w.type==='tome'){
    ctx.fillStyle=u.side==='player'?'#5b3a8a':'#3a1f2e';
    ctx.fillRect(2,-9,11,14);
    ctx.fillStyle='#f3e5c3'; ctx.fillRect(4,-7,7,10);
    ctx.fillStyle='#f2c14e'; ctx.beginPath(); ctx.arc(7.5,-2,2.4,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(160,200,255,0.8)';
    ctx.beginPath(); ctx.arc(15,-13+Math.sin(time/300+u.uid)*2,2.6,0,Math.PI*2); ctx.fill();
  }else if(w.type==='staff'){
    ctx.strokeStyle='#c9a24e'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(2,8); ctx.lineTo(10,-16); ctx.stroke();
    ctx.fillStyle='#7ad8f2';
    ctx.beginPath(); ctx.arc(11,-19,4.2,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(9.8,-20.4,1.5,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
  if(opts.hp!==false) hpBar(ctx,px+3,py+1,TILE-6,u.hp,u.maxHp,u.side);
  if(u.boss) text(ctx,'★',px+TILE-6,py+8,13,'#f2c14e','center',true);
}
// Larger bust portrait for dialog / unit card.
export function drawPortrait(ctx,u,x,y,size=84){
  const c=CLASSES[u.cls], s=size/84;
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  const grad=ctx.createLinearGradient(0,0,0,84);
  grad.addColorStop(0,u.side==='enemy'?'#4a2430':'#2c4a6e');
  grad.addColorStop(1,u.side==='enemy'?'#241016':'#16283c');
  ctx.fillStyle=grad; ctx.beginPath(); ctx.roundRect(0,0,84,84,8); ctx.fill();
  ctx.strokeStyle='#c9a24e'; ctx.lineWidth=2; ctx.stroke();
  ctx.fillStyle=c.cape;                                                        // shoulders/cape
  ctx.beginPath(); ctx.moveTo(14,84); ctx.quadraticCurveTo(20,56,42,54);
  ctx.quadraticCurveTo(64,56,70,84); ctx.fill();
  ctx.fillStyle=c.color;
  ctx.beginPath(); ctx.moveTo(24,84); ctx.quadraticCurveTo(28,60,42,58);
  ctx.quadraticCurveTo(56,60,60,84); ctx.fill();
  ctx.fillStyle='#f2c14e'; ctx.beginPath(); ctx.arc(42,66,4,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=u.skin;                                                        // face
  ctx.beginPath(); ctx.ellipse(42,36,17,20,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=u.hair;                                                        // hair mass
  ctx.beginPath(); ctx.ellipse(42,24,19,14,0,Math.PI,Math.PI*2); ctx.fill();
  ctx.fillRect(23,22,7,30); ctx.fillRect(54,22,7,26);
  ctx.beginPath(); ctx.ellipse(42,17,15,8,0,Math.PI,Math.PI*2); ctx.fill();
  if(u.cls==='lord'||u.boss){
    ctx.fillStyle='#f2c14e'; ctx.fillRect(27,13,30,6);
    ctx.fillStyle=u.boss?'#d8452e':'#2e9ed8';
    ctx.beginPath(); ctx.arc(42,16,3.4,0,Math.PI*2); ctx.fill();
  }
  if(u.cls==='knight'||u.cls==='general'){
    ctx.fillStyle='#b8bec9';
    ctx.beginPath(); ctx.ellipse(42,22,20,13,0,Math.PI,Math.PI*2); ctx.fill();
    ctx.fillStyle='#c94f2e'; ctx.fillRect(39,2,6,12);
  }
  ctx.fillStyle='#fff';                                                        // eyes
  ctx.beginPath(); ctx.ellipse(35,37,4,4.6,0,0,Math.PI*2); ctx.ellipse(49,37,4,4.6,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=u.eye;
  ctx.beginPath(); ctx.arc(35,37.5,2.4,0,Math.PI*2); ctx.arc(49,37.5,2.4,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#1a1a22';
  ctx.beginPath(); ctx.arc(35,37.5,1.1,0,Math.PI*2); ctx.arc(49,37.5,1.1,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='rgba(60,40,25,0.8)'; ctx.lineWidth=1.6;                     // brows + mouth
  ctx.beginPath(); ctx.moveTo(30,31); ctx.lineTo(40,30); ctx.moveTo(44,30); ctx.lineTo(54,31); ctx.stroke();
  ctx.beginPath(); ctx.arc(42,47,4.5,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
  ctx.fillStyle='rgba(240,140,140,0.5)';
  ctx.beginPath(); ctx.arc(30,45,3.6,0,Math.PI*2); ctx.arc(54,45,3.6,0,Math.PI*2); ctx.fill();
  ctx.restore();
}
export function banner(ctx,label,sub,color,time=0){
  ctx.save();
  const w=560,x=640-w/2,y=196;
  ctx.fillStyle='rgba(10,6,4,0.55)'; ctx.fillRect(0,y-8,1280,104);
  const grad=ctx.createLinearGradient(x,0,x+w,0);
  grad.addColorStop(0,'rgba(0,0,0,0)'); grad.addColorStop(0.18,color);
  grad.addColorStop(0.82,color); grad.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=grad; ctx.fillRect(x,y,w,72);
  ctx.strokeStyle='#f2c14e'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x+40,y+6); ctx.lineTo(x+w-40,y+6);
  ctx.moveTo(x+40,y+66); ctx.lineTo(x+w-40,y+66); ctx.stroke();
  text(ctx,label,640,y+30,34,'#fff6dd','center',true);
  if(sub) text(ctx,sub,640,y+56,15,'#f3e5c3','center');
  ctx.restore();
}
