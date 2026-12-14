// HUD, unit card, forecast window, menus and the campaign world map.
import {panel,text,hpBar,drawPortrait,drawUnit,hash} from './render.js';
import {CLASSES,WEAPONS,SKILLS} from './data-units.js';
import {MISSIONS,terrainAt} from './data-maps.js';

export function topBar(ctx,battle,mission){
  ctx.save();
  const grad=ctx.createLinearGradient(0,0,0,42);
  grad.addColorStop(0,'#3d2c17'); grad.addColorStop(1,'#241a0e');
  ctx.fillStyle=grad; ctx.fillRect(0,0,1280,42);
  ctx.strokeStyle='#c9a24e'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(0,42); ctx.lineTo(1280,42); ctx.stroke();
  text(ctx,'⚑ '+mission.name,14,21,17,'#f2c14e','left',true);
  text(ctx,mission.place,430,21,14,'#d8c9a3');
  const phase=battle.phase==='player'?'PLAYER PHASE':'ENEMY PHASE';
  panel(ctx,640,5,190,32,battle.phase==='player'?'rgba(24,52,96,0.95)':'rgba(96,24,32,0.95)');
  text(ctx,phase,735,21,16,'#fff6dd','center',true);
  text(ctx,`Turn ${battle.turn}`,862,21,16,'#f3e5c3','left',true);
  text(ctx,'◎ '+mission.goal,960,21,14,'#a8e08a');
  ctx.restore();
}
export function unitCard(ctx,u,x,y,w=392){
  panel(ctx,x,y,w,150,u.side==='player'?'rgba(16,30,52,0.94)':'rgba(52,16,24,0.94)');
  drawPortrait(ctx,u,x+10,y+10,92);
  const c=CLASSES[u.cls], wp=WEAPONS[u.weapon];
  text(ctx,u.name,x+114,y+24,21,'#fff6dd','left',true);
  text(ctx,`${c.name}  Lv ${u.lv}`,x+114,y+46,13,'#d8c9a3');
  text(ctx,u.title,x+114,y+64,12,'#b8a888');
  text(ctx,`HP ${u.hp}/${u.maxHp}`,x+114,y+86,15,u.hp<=u.maxHp/4?'#ff8a7a':'#a8e08a','left',true);
  hpBar(ctx,x+190,y+82,180,u.hp,u.maxHp,u.side);
  text(ctx,`⚔ ${wp.name}  Mt ${wp.mt}  Hit ${wp.hit}  Rng ${wp.rng[0]}${wp.rng[1]>wp.rng[0]?'-'+wp.rng[1]:''}`,
       x+114,y+108,13,'#f2c14e');
  if(u.skill) text(ctx,`✦ ${SKILLS[u.skill].name} — ${SKILLS[u.skill].desc}`,x+14,y+132,12,'#c9b8e8');
  // Stat grid on the right of the portrait block
  const stats=[['Str',u.str],['Mag',u.mag],['Skl',u.skl],['Spd',u.spd],
               ['Lck',u.lck],['Def',u.def],['Res',u.res],['Mov',u.mov]];
  stats.forEach(([label,v],i)=>{
    const sx=x+114+(i%4)*68, sy=y+0; // (kept in card via second row below)
  });
  return {stats};
}
export function statGrid(ctx,u,x,y){
  const stats=[['Str',u.str],['Mag',u.mag],['Skl',u.skl],['Spd',u.spd],
               ['Lck',u.lck],['Def',u.def],['Res',u.res],['Mov',u.mov]];
  stats.forEach(([label,v],i)=>{
    const sx=x+(i%4)*96, sy=y+((i/4)|0)*26;
    panel(ctx,sx,sy,88,22,'rgba(0,0,0,0.35)','rgba(201,162,78,0.4)');
    text(ctx,label,sx+8,sy+11,12,'#b8a888');
    text(ctx,String(v),sx+78,sy+11,14,'#fff6dd','right',true);
  });
}
export function forecastWindow(ctx,atk,def,f,x,y){
  panel(ctx,x,y,392,196,'rgba(20,14,8,0.96)');
  text(ctx,'— COMBAT FORECAST —',x+196,y+18,14,'#f2c14e','center',true);
  drawPortrait(ctx,atk,x+12,y+34,64);
  drawPortrait(ctx,def,x+316,y+34,64);
  text(ctx,atk.name,x+44,y+112,13,'#a8c8f2','center',true);
  text(ctx,def.name.length>16?def.name.split(' ').slice(-1)[0]:def.name,
       x+348,y+112,13,'#f2a8a8','center',true);
  text(ctx,`HP ${atk.hp}`,x+44,y+130,13,'#fff6dd','center');
  text(ctx,`HP ${def.hp}`,x+348,y+130,13,'#fff6dd','center');
  const rows=[
    ['DMG',f.heal?`+${f.heal}`:`${f.dmg}${f.doubles?' ×2':''}`,
           f.counter?`${f.counter.dmg}${f.counter.doubles?' ×2':''}`:'—'],
    ['HIT',f.heal?'—':`${f.hit}%`,f.counter?`${f.counter.hit}%`:'—'],
    ['CRIT',f.heal?'—':`${f.crit}%`,f.counter?`${f.counter.crit}%`:'—'],
  ];
  rows.forEach(([label,a,d],i)=>{
    const ry=y+52+i*30;
    text(ctx,label,x+196,ry,13,'#b8a888','center',true);
    text(ctx,a,x+128,ry,18,'#a8e08a','center',true);
    text(ctx,d,x+264,ry,18,'#ff9a8a','center',true);
  });
  if(f.eff) text(ctx,'★ Effective against this foe!',x+196,y+146,13,'#f2c14e','center',true);
  if(f.tri>0) text(ctx,'Weapon triangle advantage ▲',x+196,y+146,13,'#a8e08a','center');
  if(f.tri<0) text(ctx,'Weapon triangle disadvantage ▼',x+196,y+146,13,'#ff9a8a','center');
  text(ctx,'Click / Enter: strike      Esc: back',x+196,y+176,12,'#b8a888','center');
}
export function terrainCard(ctx,map,x,y,px,py){
  const t=terrainAt(map,x,y); if(!t) return;
  panel(ctx,px,py,392,54);
  text(ctx,`⌖ ${t.name}`,px+14,py+18,15,'#f2c14e','left',true);
  text(ctx,`Def +${t.def}   Avoid +${t.avo}${t.heal?'   Heals 20%/turn':''}${t.water?'   Impassable':''}`,
       px+14,py+38,13,'#d8c9a3');
  text(ctx,`(${x},${y})`,px+378,py+18,12,'#b8a888','right');
}
export function button(ctx,x,y,w,h,label,active=false,hot=false){
  ctx.save();
  const grad=ctx.createLinearGradient(x,y,x,y+h);
  if(active){ grad.addColorStop(0,'#8a6238'); grad.addColorStop(1,'#5b3f1e'); }
  else if(hot){ grad.addColorStop(0,'#4a5d7a'); grad.addColorStop(1,'#2c3c52'); }
  else { grad.addColorStop(0,'#3a2f22'); grad.addColorStop(1,'#241a10'); }
  ctx.fillStyle=grad; ctx.strokeStyle=active?'#f2c14e':'#8a744a'; ctx.lineWidth=active?2.5:1.5;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,7); ctx.fill(); ctx.stroke();
  text(ctx,label,x+w/2,y+h/2,15,active?'#fff6dd':'#e8dcc0','center',true);
  ctx.restore();
  return {x,y,w,h,label};
}
export const hitBtn=(b,mx,my)=>b&&mx>=b.x&&mx<=b.x+b.w&&my>=b.y&&my<=b.y+b.h;
// Parchment world map: nine rivers, mountains, forests, chapter nodes.
export function worldMap(ctx,save,selected,time=0){
  ctx.save();
  const grad=ctx.createLinearGradient(0,0,0,480);
  grad.addColorStop(0,'#e8d8ae'); grad.addColorStop(0.6,'#dcc491'); grad.addColorStop(1,'#cbb27e');
  ctx.fillStyle=grad; ctx.fillRect(0,0,1280,480);
  for(let i=0;i<260;i++){ // parchment flecks
    ctx.fillStyle=`rgba(140,110,60,${0.05+hash(i,7)*0.08})`;
    ctx.beginPath(); ctx.arc(hash(i,1)*1280,hash(i,2)*480,1+hash(i,3)*3,0,Math.PI*2); ctx.fill();
  }
  // Nine rivers flowing to the southern sea
  ctx.strokeStyle='rgba(46,110,170,0.75)'; ctx.lineCap='round';
  for(let i=0;i<9;i++){
    const sx=90+i*135;
    ctx.lineWidth=5-i*0.25;
    ctx.beginPath(); ctx.moveTo(sx,-10);
    ctx.bezierCurveTo(sx+70,130,sx-60,300,sx+30,492);
    ctx.stroke();
    ctx.strokeStyle='rgba(120,190,240,0.5)'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(sx-3,-10);
    ctx.bezierCurveTo(sx+66,130,sx-64,300,sx+26,492); ctx.stroke();
    ctx.strokeStyle='rgba(46,110,170,0.75)';
  }
  // Mountain ranges + forests (ink style)
  ctx.fillStyle='rgba(90,80,70,0.85)';
  for(let i=0;i<46;i++){
    const mx=40+hash(i,11)*1200,my=26+hash(i,12)*150,s=12+hash(i,13)*16;
    ctx.beginPath(); ctx.moveTo(mx-s,my+s*0.7); ctx.lineTo(mx,my-s); ctx.lineTo(mx+s,my+s*0.7); ctx.fill();
    ctx.fillStyle='rgba(255,252,240,0.9)';
    ctx.beginPath(); ctx.moveTo(mx-s*0.3,my-s*0.45); ctx.lineTo(mx,my-s); ctx.lineTo(mx+s*0.3,my-s*0.45); ctx.fill();
    ctx.fillStyle='rgba(90,80,70,0.85)';
  }
  for(let i=0;i<70;i++){
    const fx=30+hash(i,21)*1220,fy=210+hash(i,22)*240;
    ctx.fillStyle='rgba(52,96,52,0.8)';
    ctx.beginPath(); ctx.moveTo(fx,fy-13); ctx.lineTo(fx-7,fy+5); ctx.lineTo(fx+7,fy+5); ctx.fill();
    ctx.fillStyle='rgba(90,60,35,0.9)'; ctx.fillRect(fx-1.5,fy+5,3,5);
  }
  // Sea + compass
  ctx.fillStyle='rgba(46,110,170,0.28)'; ctx.fillRect(0,446,1280,34);
  text(ctx,'~  The Southern Sea  ~',640,463,15,'rgba(30,70,110,0.9)','center');
  ctx.strokeStyle='rgba(90,65,35,0.9)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(1216,66,30,0,Math.PI*2); ctx.stroke();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,L=i%2?16:28;
    ctx.beginPath(); ctx.moveTo(1216,66);
    ctx.lineTo(1216+Math.cos(a)*L,66+Math.sin(a)*L); ctx.stroke();
  }
  text(ctx,'N',1216,26,16,'#5b4226','center',true);
  // Chapter road + nodes
  ctx.strokeStyle='rgba(120,80,40,0.85)'; ctx.lineWidth=3; ctx.setLineDash([8,7]);
  ctx.beginPath();
  MISSIONS.forEach((m,i)=>{ const [nx,ny]=m.node; i?ctx.lineTo(nx,ny):ctx.moveTo(nx,ny); });
  ctx.stroke(); ctx.setLineDash([]);
  const buttons=[];
  MISSIONS.forEach((m,i)=>{
    const [nx,ny]=m.node;
    const unlocked=i<=save.chapter, cleared=save.cleared.includes(i);
    const pulse=i===selected?2+Math.sin(time/220)*1.6:0;
    ctx.fillStyle='rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(nx,ny+16,20,6,0,0,Math.PI*2); ctx.fill();
    // little castle
    ctx.fillStyle=unlocked?'#8f8a81':'#a89a80';
    ctx.fillRect(nx-13,ny-12,26,24);
    ctx.fillRect(nx-16,ny-20,9,32); ctx.fillRect(nx+7,ny-20,9,32);
    ctx.fillStyle=unlocked?'#c94f2e':'#9a8a70';
    ctx.beginPath(); ctx.moveTo(nx-17,ny-20); ctx.lineTo(nx-11.5,ny-29); ctx.lineTo(nx-6,ny-20); ctx.fill();
    ctx.beginPath(); ctx.moveTo(nx+6,ny-20); ctx.lineTo(nx+11.5,ny-29); ctx.lineTo(nx+17,ny-20); ctx.fill();
    ctx.fillStyle=cleared?'#3f9e4d':unlocked?'#2e6fd8':'#6e6250';
    ctx.beginPath(); ctx.moveTo(nx,ny-34-pulse); ctx.lineTo(nx+15,ny-29-pulse); ctx.lineTo(nx,ny-24-pulse); ctx.fill();
    ctx.strokeStyle='#5b3a1e'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(nx,ny-34-pulse); ctx.lineTo(nx,ny-12); ctx.stroke();
    ctx.fillStyle=unlocked?'#3a2c17':'#8a7a5e';
    ctx.beginPath(); ctx.arc(nx,ny+22,11,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#f2c14e'; ctx.lineWidth=i===selected?3:1.5; ctx.stroke();
    text(ctx,cleared?'✓':String(i+1),nx,ny+22,13,'#fff6dd','center',true);
    text(ctx,m.place,nx,ny+44,13,unlocked?'#4a3418':'#8a7a5e','center',true);
    buttons.push({x:nx-34,y:ny-38,w:68,h:92,chapter:i,unlocked});
  });
  ctx.restore();
  return buttons;
}
export function minimap(ctx,battle,x,y){
  const W=battle.map[0].length,H=battle.map.length,s=7;
  panel(ctx,x-6,y-6,W*s+12,H*s+12,'rgba(16,12,8,0.9)');
  const colors={'.':'#7fae4e','-':'#c9b183','f':'#3a6e35','T':'#2e5a34','h':'#93a854',
    '^':'#8a8f96','~':'#2e7ab8','=':'#a87848','v':'#e8d8b0','F':'#b0aa9e',
    ':':'#e0cf9e','*':'#c94f6d','g':'#f2c14e'};
  for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){
    ctx.fillStyle=colors[battle.map[ty][tx]]||'#7fae4e';
    ctx.fillRect(x+tx*s,y+ty*s,s-0.5,s-0.5);
  }
  for(const u of battle.units){
    if(!u.alive) continue;
    ctx.fillStyle=u.side==='player'?'#4da3ff':'#ff5a4e';
    ctx.beginPath(); ctx.arc(x+u.x*s+s/2,y+u.y*s+s/2,u.boss?3.4:2.6,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=0.8; ctx.stroke();
  }
}
