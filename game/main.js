// Banner of the Nine Rivers — a complete turn-based tactics campaign.
// Title → world map → story dialog → deployment → grid battle → victory.
// Mouse + keyboard, offline, saves to localStorage.
import {HEROES,CLASSES,WEAPONS,SKILLS} from './data-units.js';
import {MISSIONS,terrainAt} from './data-maps.js';
import {setupBattle,alive,unitAt,moveRange,pathTo,targetsFrom,attackTiles,
        forecast,resolveCombat,gainExp,expFor,checkObjective,startPhase,makeHero} from './engine.js';
import {planEnemyTurn} from './ai.js';
import {loadSave,storeSave,wipeSave,availableHeroes,defaultRoster,recordVictory,
        chapterReward,heroDef,STORY_BLURB} from './campaign.js';
import {TILE,MAP_X,MAP_Y,tilePx,drawTile,drawUnit,drawPortrait,panel,text,banner,hash} from './render.js';
import {topBar,unitCard,statGrid,forecastWindow,terrainCard,button,hitBtn,worldMap,minimap} from './ui.js';
import {initAudio,sfx,startMusic,stopMusic,toggleMute} from './audio.js';

const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const params=new URLSearchParams(location.search);
const SHOT=params.get('shot');
let seed=parseInt(params.get('seed')||'1',10)||1;
const rng=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };

const G={
  screen:'title', save:loadSave(), chapter:0, roster:[], battle:null,
  dialog:[], dialogIdx:0, dialogNext:null, buttons:[], mouse:{x:0,y:0},
  cursor:{x:2,y:5}, range:null, pendingMove:null, forecastTarget:null,
  bannerText:null, bannerUntil:0, anims:[], floaters:[], enemyQueue:[],
  busyUntil:0, message:'', messageUntil:0, result:null, time:0,
};
const now=()=>performance.now();
function say(msg,ms=2600){ G.message=msg; G.messageUntil=now()+ms; }
function showBanner(label,sub,color,ms=1500){
  G.bannerText={label,sub,color}; G.bannerUntil=now()+ms;
}
function heroUnit(id){
  const u=makeHero(heroDef(id),G.save); u.x=0; u.y=0; return u;
}
function startChapter(ch){
  G.chapter=ch;
  G.roster=defaultRoster(G.save,ch);
  G.dialog=MISSIONS[ch].intro; G.dialogIdx=0;
  G.dialogNext=()=>{ G.screen='deploy'; };
  G.screen='dialog';
  startMusic('menu');
}
function beginBattle(){
  G.battle=setupBattle(MISSIONS[G.chapter],G.roster,G.save);
  G.battle.turn=0; startPhase(G.battle,'player');
  G.screen='battle'; G.range=null; G.pendingMove=null; G.forecastTarget=null;
  showBanner('PLAYER PHASE',MISSIONS[G.chapter].goal,'rgba(24,52,96,0.92)');
  sfx.horn(); startMusic('battle');
  say('Select a blue unit. Click a highlighted tile to move, then a foe to attack.');
}
function endBattle(result){
  const b=G.battle;
  if(result==='victory'){
    G.result=chapterReward(G.chapter,b);
    recordVictory(G.save,G.chapter,b);
    G.dialog=MISSIONS[G.chapter].outro; G.dialogIdx=0;
    G.dialogNext=()=>{ G.screen='victory'; };
    G.screen='dialog'; sfx.fanfare(); stopMusic();
  }else{
    G.screen='defeat'; sfx.defeat(); stopMusic();
  }
}
function afterAction(){
  const b=G.battle;
  const verdict=checkObjective(b);
  if(verdict){ endBattle(verdict); return true; }
  if(b.phase==='player'&&alive(b,'player').every(u=>u.acted)) endPlayerPhase();
  return false;
}
function endPlayerPhase(){
  const b=G.battle;
  G.range=null; G.pendingMove=null; G.forecastTarget=null;
  startPhase(b,'enemy');
  showBanner('ENEMY PHASE','The Dusk Covenant moves…','rgba(96,24,32,0.92)');
  sfx.darkHorn();
  G.enemyQueue=planEnemyTurn(b);
  G.busyUntil=now()+1100;
}
function finishEnemyPhase(){
  const b=G.battle;
  const verdict=checkObjective(b);
  if(verdict){ endBattle(verdict); return; }
  startPhase(b,'player');
  showBanner('PLAYER PHASE',`Turn ${b.turn} — ${MISSIONS[G.chapter].goal}`,'rgba(24,52,96,0.92)');
  sfx.horn();
}
function floatText(x,y,str,color='#fff6dd'){
  G.floaters.push({x,y,str,color,until:now()+1100,born:now()});
}
function playEvents(events,attacker){
  for(const e of events){
    const [px,py]=tilePx(e.unit.x,e.unit.y);
    if(e.type==='hit'){ floatText(px+18,py-2,`-${e.dmg}`,'#ffd76e'); sfx.sword(); }
    if(e.type==='crit'){ floatText(px+18,py-6,`CRIT -${e.dmg}`,'#ff8a5a'); sfx.crit(); }
    if(e.type==='miss'){ floatText(px+18,py-2,'MISS','#c9d4e8'); sfx.cancel(); }
    if(e.type==='heal'){ floatText(px+18,py-2,`+${e.dmg}`,'#8ae89a'); sfx.heal(); }
    if(e.type==='die'){ floatText(px+18,py-8,e.unit.name+' falls','#ff9a8a'); sfx.die(); }
    G.anims.push({unit:e.unit,until:now()+420,kind:e.type});
  }
  if(attacker&&attacker.side==='player'){
    const killed=events.some(e=>e.type==='die'&&e.unit.side==='enemy');
    const target=events.find(e=>e.by===attacker)?.unit;
    if(target){
      const gains=gainExp(G.battle,attacker,expFor(attacker,target,killed),rng);
      if(gains){
        sfx.levelup();
        const [px,py]=tilePx(attacker.x,attacker.y);
        floatText(px+18,py-14,`LEVEL UP! Lv ${attacker.lv}`,'#f2c14e');
        say(`${attacker.name} reaches level ${attacker.lv}! `+
            Object.keys(gains).map(s=>s.toUpperCase()+' +1').join(', '),3400);
      }
    }
  }
}
function doAttack(attacker,target){
  const events=resolveCombat(G.battle,attacker,target,rng);
  playEvents(events,attacker);
  attacker.acted=true;
  G.range=null; G.pendingMove=null; G.forecastTarget=null;
  G.busyUntil=now()+650;
  setTimeout(()=>{ if(G.screen==='battle') afterAction(); },680);
}
// ---- Input ------------------------------------------------------------------
function canvasPos(e){
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*480/r.height};
}
canvas.addEventListener('mousemove',e=>{
  G.mouse=canvasPos(e);
  const tx=Math.floor((G.mouse.x-MAP_X)/TILE), ty=Math.floor((G.mouse.y-MAP_Y)/TILE);
  if(tx>=0&&tx<24&&ty>=0&&ty<12) G.cursor={x:tx,y:ty};
});
canvas.addEventListener('contextmenu',e=>{ e.preventDefault(); cancelOrWait(); });
canvas.addEventListener('click',e=>{ initAudio(); handleClick(canvasPos(e)); });
window.addEventListener('keydown',e=>{
  initAudio();
  const k=e.key.toLowerCase();
  if(k==='m'){ say(toggleMute()?'Sound off':'Sound on'); return; }
  if(G.screen==='dialog'&&(k==='enter'||k===' ')){ advanceDialog(); return; }
  if(G.screen!=='battle') return;
  const c=G.cursor;
  if(k==='arrowleft'||k==='a') c.x=Math.max(0,c.x-1);
  else if(k==='arrowright'||k==='d') c.x=Math.min(23,c.x+1);
  else if(k==='arrowup'||k==='w') c.y=Math.max(0,c.y-1);
  else if(k==='arrowdown'||k==='s') c.y=Math.min(11,c.y+1);
  else if(k==='enter'||k===' '){
    const [px,py]=tilePx(c.x,c.y);
    handleClick({x:px+TILE/2,y:py+TILE/2});
  }
  else if(k==='escape') cancelOrWait();
  else if(k==='e') endPlayerPhase();
  else if(k==='tab'){ e.preventDefault(); cycleUnit(); }
});
function cycleUnit(){
  const ready=alive(G.battle,'player').filter(u=>!u.acted);
  if(!ready.length) return;
  const u=ready[0]; G.cursor={x:u.x,y:u.y}; selectUnit(u);
}
function advanceDialog(){
  sfx.select();
  G.dialogIdx++;
  if(G.dialogIdx>=G.dialog.length&&G.dialogNext) G.dialogNext();
}
function selectUnit(u){
  G.battle.selected=u;
  G.range=moveRange(G.battle,u);
  G.pendingMove=null; G.forecastTarget=null;
  sfx.select();
}
function cancelOrWait(){
  if(G.screen!=='battle') return;
  const b=G.battle;
  if(G.forecastTarget){ G.forecastTarget=null; sfx.cancel(); return; }
  if(G.pendingMove){
    const u=b.selected;
    u.x=G.pendingMove.fromX; u.y=G.pendingMove.fromY;
    G.pendingMove=null; G.range=moveRange(b,u); sfx.cancel(); return;
  }
  if(b.selected&&!b.selected.acted){
    b.selected.acted=true; b.selected=null; G.range=null;
    say('Unit waits.'); afterAction();
  }
}
function handleClick(p){
  for(const btn of G.buttons){
    if(hitBtn(btn,p.x,p.y)){ btn.action&&btn.action(); return; }
  }
  if(G.screen==='dialog'){ advanceDialog(); return; }
  if(G.screen!=='battle') return;
  const b=G.battle;
  if(b.phase!=='player'||now()<G.busyUntil) return;
  const tx=Math.floor((p.x-MAP_X)/TILE), ty=Math.floor((p.y-MAP_Y)/TILE);
  if(tx<0||tx>=24||ty<0||ty>=12) return;
  G.cursor={x:tx,y:ty};
  const clicked=unitAt(b,tx,ty);
  // Confirm forecast by clicking the target again.
  if(G.forecastTarget&&clicked===G.forecastTarget){
    doAttack(b.selected,G.forecastTarget); return;
  }
  // After moving: pick a target or wait.
  if(G.pendingMove){
    const targets=targetsFrom(b,b.selected);
    if(clicked&&targets.includes(clicked)){
      G.forecastTarget=clicked; sfx.cursor(); return;
    }
    if(tx===b.selected.x&&ty===b.selected.y){ cancelOrWait(); return; }
    say('Choose a highlighted target, or right-click to wait.');
    return;
  }
  // Select own ready unit.
  if(clicked&&clicked.side==='player'&&!clicked.acted){ selectUnit(clicked); return; }
  if(clicked){ b.selected=clicked; G.range=null; sfx.cursor(); return; }
  // Move selected unit.
  if(b.selected&&b.selected.side==='player'&&!b.selected.acted&&G.range){
    const key=ty*G.range.W+tx;
    if(G.range.tiles.has(key)){
      const path=pathTo(G.range,b.selected,tx,ty);
      G.pendingMove={fromX:b.selected.x,fromY:b.selected.y,path};
      b.selected.x=tx; b.selected.y=ty; b.selected.moved=true;
      sfx.move();
      const targets=targetsFrom(b,b.selected);
      if(!targets.length){
        // No target in range: offer wait, keep pending so player can undo.
        say('No foe in range — right-click / Esc to wait, or click the unit again.');
      }else say('Choose a target in red, or right-click to wait.');
      return;
    }
  }
  b.selected=null; G.range=null;
}
function stepEnemy(){
  const b=G.battle;
  if(!G.enemyQueue.length){ finishEnemyPhase(); return; }
  const plan=G.enemyQueue.shift();
  const u=plan.unit;
  if(!u.alive){ G.busyUntil=now()+60; return; }
  // Re-validate destination (board may have changed).
  const occ=unitAt(b,plan.x,plan.y);
  if(!occ||occ===u){ u.x=plan.x; u.y=plan.y; }
  sfx.move();
  if(plan.target&&plan.target.alive){
    const targets=targetsFrom(b,u);
    if(targets.includes(plan.target)){
      const events=resolveCombat(b,u,plan.target,rng);
      playEvents(events,u);
    }
  }
  u.acted=true;
  G.busyUntil=now()+620;
  if(checkObjective(b)){ setTimeout(()=>endBattle(checkObjective(b)),650); }
}
// ---- Drawing ----------------------------------------------------------------
function drawBattle(){
  const b=G.battle, mission=MISSIONS[G.chapter];
  ctx.fillStyle='#1d150d'; ctx.fillRect(0,0,1280,480);
  topBar(ctx,b,mission);
  for(let y=0;y<12;y++)for(let x=0;x<24;x++) drawTile(ctx,b.map[y][x],x,y,G.time);
  // Movement + attack highlights
  const sel=b.selected;
  if(sel&&sel.side==='player'&&!sel.acted&&b.phase==='player'){
    if(G.range&&!G.pendingMove){
      ctx.fillStyle='rgba(70,150,255,0.42)';
      for(const k of G.range.tiles.keys()){
        const x=k%G.range.W,y=(k/G.range.W)|0,[px,py]=tilePx(x,y);
        ctx.fillRect(px+1,py+1,TILE-2,TILE-2);
      }
      // Attack reach from every reachable tile (pale red fringe)
      ctx.fillStyle='rgba(255,90,80,0.20)';
      const seen=new Set();
      for(const k of G.range.tiles.keys()){
        const x=k%G.range.W,y=(k/G.range.W)|0;
        for(const [ax,ay] of attackTiles(b,sel,x,y)){
          const kk=ay*24+ax;
          if(seen.has(kk)||G.range.tiles.has(kk)) continue;
          seen.add(kk);
          const [px,py]=tilePx(ax,ay);
          ctx.fillRect(px+1,py+1,TILE-2,TILE-2);
        }
      }
      // Path preview to cursor
      if(G.range.tiles.has(G.cursor.y*G.range.W+G.cursor.x)){
        const path=pathTo(G.range,sel,G.cursor.x,G.cursor.y);
        if(path&&path.length>1){
          ctx.strokeStyle='#fff6dd'; ctx.lineWidth=3; ctx.setLineDash([6,4]);
          ctx.beginPath();
          path.forEach(([x,y],i)=>{
            const [px,py]=tilePx(x,y);
            i?ctx.lineTo(px+TILE/2,py+TILE/2):ctx.moveTo(px+TILE/2,py+TILE/2);
          });
          ctx.stroke(); ctx.setLineDash([]);
          const [lx,ly]=tilePx(G.cursor.x,G.cursor.y);
          ctx.fillStyle='#fff6dd';
          ctx.beginPath(); ctx.arc(lx+TILE/2,ly+TILE/2,5,0,Math.PI*2); ctx.fill();
        }
      }
    }
    if(G.pendingMove){
      ctx.fillStyle='rgba(255,70,60,0.45)';
      for(const t of targetsFrom(b,sel)){
        const [px,py]=tilePx(t.x,t.y);
        ctx.fillRect(px+1,py+1,TILE-2,TILE-2);
        ctx.strokeStyle='#ff5a4e'; ctx.lineWidth=2.5;
        ctx.strokeRect(px+2,py+2,TILE-4,TILE-4);
      }
    }
  }
  // Cursor + selection frame
  const [cpx,cpy]=tilePx(G.cursor.x,G.cursor.y);
  ctx.strokeStyle='#fff6dd'; ctx.lineWidth=2.5;
  ctx.strokeRect(cpx+1.5,cpy+1.5,TILE-3,TILE-3);
  if(sel){
    const [px,py]=tilePx(sel.x,sel.y);
    ctx.strokeStyle='#f2c14e'; ctx.lineWidth=3;
    const pulse=2+Math.sin(G.time/180)*1.2;
    ctx.strokeRect(px+pulse,py+pulse,TILE-pulse*2,TILE-pulse*2);
  }
  // Units sorted by row for overlap
  const units=[...b.units].filter(u=>u.alive).sort((a,c)=>a.y-c.y);
  for(const u of units){
    const [px,py]=tilePx(u.x,u.y);
    const anim=G.anims.find(a=>a.unit===u&&a.until>now());
    drawUnit(ctx,u,px+(anim&&anim.kind==='hit'?2:0),py,G.time,
             {attacking:!!anim});
  }
  // Right HUD column
  const hx=880;
  const focus=G.forecastTarget||sel||unitAt(b,G.cursor.x,G.cursor.y);
  G.buttons=[];
  if(G.forecastTarget&&sel){
    const f=forecast(b,sel,G.forecastTarget);
    forecastWindow(ctx,sel,G.forecastTarget,f,hx,44);
    G.buttons.push({...button(ctx,hx,248,190,40,'⚔  STRIKE!',true),
      action:()=>doAttack(sel,G.forecastTarget)});
    G.buttons.push({...button(ctx,hx+202,248,190,40,'Back'),
      action:()=>{G.forecastTarget=null;}});
  }else if(focus){
    unitCard(ctx,focus,hx,44);
    statGrid(ctx,focus,hx,202);
    terrainCard(ctx,b.map,G.cursor.x,G.cursor.y,hx,262);
  }else{
    panel(ctx,hx,44,392,150);
    text(ctx,mission.name,hx+16,70,17,'#f2c14e','left',true);
    text(ctx,'◎ '+mission.goal,hx+16,98,15,'#a8e08a');
    text(ctx,`Foes remaining: ${alive(b,'enemy').length}`,hx+16,124,14,'#f2a8a8');
    text(ctx,`Allies standing: ${alive(b,'player').length}`,hx+16,148,14,'#a8c8f2');
    text(ctx,'Hover a unit to inspect it.',hx+16,174,13,'#b8a888');
    terrainCard(ctx,b.map,G.cursor.x,G.cursor.y,hx,262);
  }
  minimap(ctx,b,hx+8,326);
  const ready=alive(b,'player').filter(u=>!u.acted).length;
  text(ctx,`Ready: ${ready}/${alive(b,'player').length}`,hx+196,338,14,'#d8c9a3');
  text(ctx,`Gold: ${G.save.gold}g`,hx+196,362,14,'#f2c14e');
  text(ctx,G.save.permadeath?'☠ Permadeath ON':'Permadeath off',hx+196,386,12,'#b8a888');
  G.buttons.push({...button(ctx,hx+196,404,196,34,'End Turn  (E)',false,b.phase==='player'),
    action:()=>{ if(b.phase==='player') endPlayerPhase(); }});
  G.buttons.push({...button(ctx,hx,442,190,30,'Wait / Undo (Esc)'),
    action:()=>cancelOrWait()});
  G.buttons.push({...button(ctx,hx+202,442,190,30,'Retreat'),
    action:()=>{ G.screen='world'; stopMusic(); }});
  if(G.message&&now()<G.messageUntil){
    panel(ctx,120,438,640,34,'rgba(16,12,8,0.88)');
    text(ctx,G.message,440,455,14,'#fff6dd','center');
  }
  drawFloaters();
  if(G.bannerText&&now()<G.bannerUntil)
    banner(ctx,G.bannerText.label,G.bannerText.sub,G.bannerText.color,G.time);
}
function drawFloaters(){
  for(const f of G.floaters){
    if(now()>f.until) continue;
    const t=(now()-f.born)/1100;
    ctx.save(); ctx.globalAlpha=1-t*t;
    text(ctx,f.str,f.x,f.y-t*34,17,f.color,'center',true);
    ctx.restore();
  }
  G.floaters=G.floaters.filter(f=>now()<=f.until);
}
function drawTitle(){
  const grad=ctx.createLinearGradient(0,0,0,480);
  grad.addColorStop(0,'#2c3c5e'); grad.addColorStop(0.55,'#7a5a7e'); grad.addColorStop(1,'#e8a86e');
  ctx.fillStyle=grad; ctx.fillRect(0,0,1280,480);
  ctx.fillStyle='#ffd76e';
  ctx.beginPath(); ctx.arc(1010,120,46,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='rgba(255,215,110,0.3)';
  ctx.beginPath(); ctx.arc(1010,120,70,0,Math.PI*2); ctx.fill();
  // Layered hills + river + castle silhouette
  const hill=(base,amp,color,ph)=>{
    ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(0,480);
    for(let x=0;x<=1280;x+=32) ctx.lineTo(x,base+Math.sin(x/190+ph)*amp);
    ctx.lineTo(1280,480); ctx.fill();
  };
  hill(300,26,'#4a5d7a',1); hill(356,20,'#3a5d44',3); hill(414,14,'#2c4a34',5);
  ctx.strokeStyle='rgba(140,205,245,0.85)'; ctx.lineWidth=15; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(760,300);
  ctx.bezierCurveTo(700,370,860,410,790,486); ctx.stroke();
  ctx.fillStyle='#241a2e';
  ctx.fillRect(150,238,90,80); ctx.fillRect(132,206,30,112); ctx.fillRect(228,206,30,112);
  ctx.beginPath(); ctx.moveTo(128,206); ctx.lineTo(147,172); ctx.lineTo(166,206); ctx.fill();
  ctx.beginPath(); ctx.moveTo(224,206); ctx.lineTo(243,172); ctx.lineTo(262,206); ctx.fill();
  ctx.fillStyle='#ffd76e';
  [[146,238],[238,238],[188,268]].forEach(([x,y])=>ctx.fillRect(x,y,9,13));
  ctx.strokeStyle='#f2c14e'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(195,238); ctx.lineTo(195,182); ctx.stroke();
  ctx.fillStyle='#2e6fd8';
  ctx.beginPath(); ctx.moveTo(195,182);
  ctx.quadraticCurveTo(232,188+Math.sin(G.time/300)*4,258,196);
  ctx.quadraticCurveTo(228,204,195,206); ctx.fill();
  // Hero line-up along the bottom
  ['rowan','selene','mira','kaede','lyra','bram'].forEach((id,i)=>{
    const u=heroUnit(id);
    drawUnit(ctx,u,880+i*62,404,G.time,{hp:false});
  });
  panel(ctx,300,58,680,196,'rgba(18,12,8,0.82)');
  text(ctx,'⚑  BANNER OF THE',640,102,30,'#d8c9a3','center',true);
  text(ctx,'NINE RIVERS',640,146,58,'#f2c14e','center',true);
  text(ctx,'A turn-based tactics campaign in eight chapters',640,188,17,'#f3e5c3','center');
  text(ctx,'12 heroes · 19 classes · 26 weapons · 16 skills · permadeath',640,216,14,'#b8a888','center');
  G.buttons=[];
  G.buttons.push({...button(ctx,470,286,340,48,G.save.cleared.length?'▶  CONTINUE CAMPAIGN':'▶  BEGIN CAMPAIGN',true),
    action:()=>{ G.screen='world'; startMusic('menu'); }});
  G.buttons.push({...button(ctx,470,344,164,40,'New Game'),
    action:()=>{ wipeSave(); G.save=loadSave(); say('Save erased. A new banner rises.'); }});
  G.buttons.push({...button(ctx,646,344,164,40,G.save.permadeath?'☠ Permadeath: ON':'Permadeath: OFF'),
    action:()=>{ G.save.permadeath=!G.save.permadeath; storeSave(G.save); }});
  panel(ctx,300,404,680,58,'rgba(18,12,8,0.75)');
  text(ctx,'Mouse / arrows + Enter: move & attack   ·   E: end turn   ·   Esc: wait/undo   ·   M: mute',
       640,424,13,'#d8c9a3','center');
  text(ctx,'Blue tiles = movement · red = attack range · weapon triangle: sword > axe > lance > sword',
       640,446,13,'#b8a888','center');
  if(G.message&&now()<G.messageUntil) text(ctx,G.message,640,272,14,'#a8e08a','center',true);
}
function drawWorld(){
  const nodes=worldMap(ctx,G.save,G.chapter,G.time);
  panel(ctx,330,14,620,64,'rgba(36,26,14,0.92)');
  text(ctx,'⚑  THE NINE RIVERS',640,36,24,'#f2c14e','center',true);
  text(ctx,`Gold ${G.save.gold}g · Chapters cleared ${G.save.cleared.length}/8 · `+
           (G.save.fallen.length?`Fallen: ${G.save.fallen.map(id=>heroDef(id).name).join(', ')}`:'No hero has fallen'),
       640,62,13,'#d8c9a3','center');
  const m=MISSIONS[G.chapter];
  panel(ctx,290,384,700,86,'rgba(36,26,14,0.94)');
  text(ctx,m.name,640,406,18,'#fff6dd','center',true);
  text(ctx,`◎ ${m.goal}   ·   Deploy ${m.slots} heroes   ·   Foes ${m.enemies.length+1} incl. ${m.boss[0]}`,
       640,430,14,'#a8e08a','center');
  G.buttons=nodes.filter(n=>n.unlocked).map(n=>({...n,
    action:()=>{ G.chapter=n.chapter; sfx.cursor(); }}));
  G.buttons.push({...button(ctx,520,442,240,0,'') ,action:()=>{}});
  G.buttons.pop();
  G.buttons.push({...button(ctx,1010,396,220,52,'▶  MARCH!',true),
    action:()=>startChapter(G.chapter)});
  G.buttons.push({...button(ctx,50,396,170,52,'← Title'),
    action:()=>{ G.screen='title'; }});
}
function drawDialog(){
  // Battle/map backdrop dimmed, big portraits + speech panel.
  if(G.battle&&(G.dialogNext&&G.screen==='dialog')&&G.result!==null&&G.battle.units.length)
    drawBattleBackdrop();
  else{
    const grad=ctx.createLinearGradient(0,0,0,480);
    grad.addColorStop(0,'#2c3c5e'); grad.addColorStop(1,'#57406e');
    ctx.fillStyle=grad; ctx.fillRect(0,0,1280,480);
    for(let i=0;i<90;i++){
      ctx.fillStyle=`rgba(255,246,221,${0.25+hash(i,4)*0.6})`;
      ctx.beginPath(); ctx.arc(hash(i,1)*1280,hash(i,2)*300,1.3,0,Math.PI*2); ctx.fill();
    }
    hillSilhouette();
  }
  const [speakerId,line]=G.dialog[G.dialogIdx]||['rowan','…'];
  const speaker=heroUnit(speakerId);
  // Companion portrait opposite
  const otherId=G.dialog.find(([id])=>id!==speakerId)?.[0];
  if(otherId){
    ctx.save(); ctx.globalAlpha=0.55;
    drawPortrait(ctx,heroUnit(otherId),1080,150,150);
    ctx.restore();
    text(ctx,heroDef(otherId).name,1155,316,15,'#b8a888','center',true);
  }
  drawPortrait(ctx,speaker,70,120,190);
  panel(ctx,60,330,1160,122,'rgba(18,12,8,0.94)');
  panel(ctx,84,312,240,38,'rgba(24,52,96,0.97)');
  text(ctx,`${speaker.name} — ${speaker.title}`,204,331,15,'#fff6dd','center',true);
  wrapText(line,100,378,1080,21,'#f3e5c3');
  text(ctx,`▼ click / Enter   (${G.dialogIdx+1}/${G.dialog.length})`,1180,432,13,'#b8a888','right');
  text(ctx,MISSIONS[G.chapter].name,640,44,22,'#f2c14e','center',true);
  G.buttons=[];
}
function hillSilhouette(){
  ctx.fillStyle='#241a2e';
  ctx.beginPath(); ctx.moveTo(0,480);
  for(let x=0;x<=1280;x+=32) ctx.lineTo(x,356+Math.sin(x/210)*22);
  ctx.lineTo(1280,480); ctx.fill();
  ctx.fillRect(560,268,110,80); ctx.fillRect(538,232,34,116); ctx.fillRect(658,232,34,116);
  ctx.beginPath(); ctx.moveTo(534,232); ctx.lineTo(555,196); ctx.lineTo(576,232); ctx.fill();
  ctx.beginPath(); ctx.moveTo(654,232); ctx.lineTo(675,196); ctx.lineTo(696,232); ctx.fill();
  ctx.fillStyle='#ffd76e';
  [[550,268],[668,268],[606,296]].forEach(([x,y])=>ctx.fillRect(x,y,10,14));
}
function drawBattleBackdrop(){
  const b=G.battle;
  ctx.fillStyle='#1d150d'; ctx.fillRect(0,0,1280,480);
  for(let y=0;y<12;y++)for(let x=0;x<24;x++) drawTile(ctx,b.map[y][x],x,y,G.time);
  for(const u of b.units) if(u.alive){
    const [px,py]=tilePx(u.x,u.y); drawUnit(ctx,u,px,py,G.time,{});
  }
  ctx.fillStyle='rgba(10,6,10,0.45)'; ctx.fillRect(0,0,1280,480);
}
function wrapText(str,x,y,maxW,size,color){
  ctx.save();
  ctx.font=`${size}px Georgia,serif`;
  const words=str.split(' '); let line='',ly=y;
  for(const w of words){
    if(ctx.measureText(line+w).width>maxW){ text(ctx,line,x,ly,size,color); line=''; ly+=size+7; }
    line+=w+' ';
  }
  text(ctx,line,x,ly,size,color);
  ctx.restore();
}
function drawDeploy(){
  const mission=MISSIONS[G.chapter];
  const grad=ctx.createLinearGradient(0,0,0,480);
  grad.addColorStop(0,'#2c2417'); grad.addColorStop(1,'#171008');
  ctx.fillStyle=grad; ctx.fillRect(0,0,1280,480);
  text(ctx,'⚑  PREPARATIONS',640,34,28,'#f2c14e','center',true);
  text(ctx,`${mission.name} · ${mission.place} · ◎ ${mission.goal}`,640,64,15,'#d8c9a3','center');
  text(ctx,`Choose ${mission.slots} heroes to deploy (${G.roster.length}/${mission.slots} selected) — Rowan must march`,
       640,88,14,'#a8e08a','center');
  const avail=availableHeroes(G.save,G.chapter);
  G.buttons=[];
  avail.forEach((id,i)=>{
    const u=heroUnit(id);
    const col=i%6,row=(i/6)|0;
    const x=44+col*202,y=108+row*158;
    const chosen=G.roster.includes(id);
    panel(ctx,x,y,190,146,chosen?'rgba(24,52,96,0.95)':'rgba(30,24,16,0.9)',
          chosen?'#f2c14e':'#6e5a3a');
    drawPortrait(ctx,u,x+10,y+10,74);
    text(ctx,u.name,x+94,y+26,17,'#fff6dd','left',true);
    text(ctx,`${CLASSES[u.cls].name}`,x+94,y+46,11,'#d8c9a3');
    text(ctx,`Lv ${u.lv}  HP ${u.maxHp}`,x+94,y+64,12,'#a8e08a');
    text(ctx,`⚔ ${WEAPONS[u.weapon].name}`,x+12,y+100,12,'#f2c14e');
    text(ctx,`✦ ${SKILLS[u.skill].name} · Str ${u.str} Spd ${u.spd} Def ${u.def}`,x+12,y+120,11,'#c9b8e8');
    if(chosen) text(ctx,'✓ DEPLOYED',x+178,y+136,11,'#8ae89a','right',true);
    G.buttons.push({x,y,w:190,h:146,action:()=>{
      if(id==='rowan'){ say('Rowan leads the banner — he always marches.'); return; }
      if(chosen) G.roster=G.roster.filter(r=>r!==id);
      else if(G.roster.length<mission.slots) G.roster.push(id);
      else { say(`Only ${mission.slots} may deploy. Bench someone first.`); return; }
      sfx.select();
    }});
  });
  // Foe preview strip
  const boss=mission.boss;
  panel(ctx,44,428,820,40,'rgba(52,16,24,0.9)');
  text(ctx,`Foes: ${mission.enemies.length+1} Dusk Covenant troops · Boss: ${boss[0]} (${CLASSES[heroClassOfBoss(boss)].name}) with ${WEAPONS[boss[4]].name}`,
       60,448,14,'#f2a8a8');
  G.buttons.push({...button(ctx,890,420,346,48,'▶  TO BATTLE!',G.roster.length>0),
    action:()=>{ if(G.roster.length) beginBattle(); }});
  G.buttons.push({...button(ctx,44,20,150,36,'← World Map'),
    action:()=>{ G.screen='world'; }});
  if(G.message&&now()<G.messageUntil) text(ctx,G.message,640,412,14,'#ffd76e','center',true);
}
function heroClassOfBoss(boss){
  const type=boss[1];
  return {brigand:'brigand',lancer:'cavalier',reaver:'fighter',hexer:'darkmage',
          paladin:'paladin',general:'general',warlock:'sage',boss:'boss'}[type]||'soldier';
}
function drawVictory(){
  const grad=ctx.createLinearGradient(0,0,0,480);
  grad.addColorStop(0,'#3a5d8a'); grad.addColorStop(0.6,'#c9863c'); grad.addColorStop(1,'#f2c14e');
  ctx.fillStyle=grad; ctx.fillRect(0,0,1280,480);
  hillSilhouette();
  banner(ctx,'VICTORY!',MISSIONS[G.chapter].name,'rgba(24,72,40,0.94)',G.time);
  const r=G.result||{gold:0,survivors:0,turns:0,rank:'C',bonus:''};
  panel(ctx,440,300,400,120,'rgba(18,12,8,0.92)');
  text(ctx,`Tactics rank:  ${r.rank}  —  ${r.bonus}`,640,330,19,'#f2c14e','center',true);
  text(ctx,`Turns: ${r.turns}    Heroes standing: ${r.survivors}`,640,360,15,'#f3e5c3','center');
  text(ctx,`Spoils: +${r.gold} gold    Treasury: ${G.save.gold}g`,640,386,15,'#a8e08a','center');
  G.buttons=[];
  const last=G.chapter>=MISSIONS.length-1;
  G.buttons.push({...button(ctx,470,432,340,40,last?'⚑  THE RIVERS ARE FREE':'▶  RETURN TO WORLD MAP',true),
    action:()=>{ G.screen='world'; G.chapter=Math.min(MISSIONS.length-1,G.chapter+1); startMusic('menu'); }});
}
function drawDefeat(){
  ctx.fillStyle='#17101a'; ctx.fillRect(0,0,1280,480);
  hillSilhouette();
  banner(ctx,'THE BANNER FALLS','Rowan has fallen — the rivers mourn','rgba(72,20,28,0.94)',G.time);
  G.buttons=[];
  G.buttons.push({...button(ctx,380,340,240,46,'↻  RETRY CHAPTER',true),
    action:()=>startChapter(G.chapter)});
  G.buttons.push({...button(ctx,660,340,240,46,'World Map'),
    action:()=>{ G.screen='world'; }});
}
// ---- Deterministic screenshot scenes (?shot=...) -----------------------------
function setupShot(){
  if(!SHOT) return;
  G.save={...G.save,chapter:7,cleared:[0,1,2,3,4,5,6],gold:12400,fallen:[]};
  if(SHOT==='world'){ G.screen='world'; G.chapter=4; return; }
  if(SHOT==='deploy'){
    G.chapter=3; G.roster=defaultRoster(G.save,3); G.screen='deploy'; return;
  }
  if(SHOT==='dialog'){
    G.chapter=7; G.dialog=MISSIONS[7].intro; G.dialogIdx=0; G.screen='dialog'; return;
  }
  if(SHOT==='boss'){
    G.chapter=7; G.roster=defaultRoster(G.save,7);
    G.battle=setupBattle(MISSIONS[7],G.roster,G.save);
    G.battle.turn=4; startPhase(G.battle,'player'); G.battle.turn=5;
    const b=G.battle;
    // Stage a dramatic throne-room clash.
    const place=(id,x,y,hp)=>{ const u=b.units.find(v=>v.id===id); if(u){u.x=x;u.y=y;if(hp)u.hp=hp;} return u; };
    const hero=place('rowan',11,3);
    hero.lv=15; hero.str=19; hero.skl=18; hero.spd=16; hero.hp=34; hero.maxHp=34; hero.def=13;
    place('selene',8,6,19); place('kaede',13,4,17);
    place('mira',9,7); place('ansel',8,8); place('bram',11,6,22);
    place('lyra',14,3); place('cassian',15,6); place('isolde',12,8); place('goran',7,5,25);
    const boss=b.units.find(u=>u.boss);
    boss.hp=41; boss.def=16; boss.res=10; boss.str=13; boss.spd=12;
    const rowan=b.units.find(u=>u.id==='rowan');
    b.selected=rowan; G.cursor={x:boss.x,y:boss.y};
    G.pendingMove={fromX:10,fromY:5,path:[[10,5],[10,4]]};
    G.forecastTarget=boss;
    G.screen='battle';
    say('Rowan faces Sovereign Malachar before the Throne of Ash!');
    return;
  }
  // Default cover: chapter 1 mid-battle, Selene selected with ranges shown.
  G.chapter=0; G.roster=defaultRoster(G.save,0);
  G.battle=setupBattle(MISSIONS[0],G.roster,G.save);
  G.battle.turn=1; startPhase(G.battle,'player'); G.battle.turn=2;
  const b=G.battle;
  const place=(id,x,y,hp)=>{ const u=b.units.find(v=>v.id===id); if(u){u.x=x;u.y=y;if(hp)u.hp=hp;} return u; };
  place('rowan',9,5); place('bram',10,6,26); place('selene',11,4);
  place('tomas',8,4); place('mira',8,7); place('ansel',7,6);
  const selene=b.units.find(u=>u.id==='selene');
  b.selected=selene; G.range=moveRange(b,selene);
  G.cursor={x:14,y:4};
  G.screen='battle';
  say('Selene: blue = movement, red fringe = lance reach. Strike the brigands!');
}
function frame(t){
  G.time=t;
  if(G.screen==='battle'&&G.battle&&G.battle.phase==='enemy'&&now()>=G.busyUntil&&!SHOT)
    stepEnemy();
  ctx.clearRect(0,0,1280,480);
  if(G.screen==='title') drawTitle();
  else if(G.screen==='world') drawWorld();
  else if(G.screen==='dialog') drawDialog();
  else if(G.screen==='deploy') drawDeploy();
  else if(G.screen==='battle') drawBattle();
  else if(G.screen==='victory') drawVictory();
  else if(G.screen==='defeat') drawDefeat();
  requestAnimationFrame(frame);
}
setupShot();
requestAnimationFrame(frame);
