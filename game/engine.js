// Core tactics engine: unit creation, movement ranges, combat maths,
// experience and objective checks. Pure logic — rendering lives elsewhere.
import {CLASSES,WEAPONS,ENEMY_TYPES,HEROES,GROWTHS,triangleBonus} from './data-units.js';
import {terrainAt,moveCost,DEPLOY_SPOTS} from './data-maps.js';

let uid=1;
export function makeHero(def,save){
  const s=(save&&save.heroes&&save.heroes[def.id])||{};
  const u={uid:uid++,side:'player',id:def.id,name:def.name,title:def.title,cls:def.cls,
    lv:s.lv??def.lv,hp:s.maxHp??def.hp,maxHp:s.maxHp??def.hp,
    str:s.str??def.str,mag:s.mag??def.mag,skl:s.skl??def.skl,spd:s.spd??def.spd,
    lck:s.lck??def.lck,def:s.def??def.def,res:s.res??def.res,
    exp:s.exp??0,weapon:def.weapon,skill:def.skill,hair:def.hair,skin:def.skin,eye:def.eye,
    x:0,y:0,acted:false,moved:false,alive:true,boss:false};
  const c=CLASSES[u.cls]; u.mov=c.mov; u.tags=c.tags;
  return u;
}
export function makeEnemy(type,x,y,level,bossName=null,weaponOverride=null,skill=null){
  const base=ENEMY_TYPES[type];
  const bonus=Math.max(0,level-2);
  const u={uid:uid++,side:'enemy',id:type,name:bossName||base.name,title:bossName?'Boss of this chapter':base.name,
    cls:base.cls,lv:level,hp:base.hp+bonus*2,maxHp:base.hp+bonus*2,
    str:base.str+((bonus*0.7)|0),mag:base.mag+((bonus*0.6)|0),skl:base.skl+((bonus*0.5)|0),
    spd:base.spd+((bonus*0.5)|0),lck:base.lck+((bonus*0.3)|0),
    def:base.def+((bonus*0.5)|0),res:base.res+((bonus*0.4)|0),
    exp:0,weapon:weaponOverride||base.weapon,skill:skill||null,
    hair:'#2c2c34',skin:'#d8b088',eye:'#8a1f2e',
    x,y,acted:false,moved:false,alive:true,boss:!!bossName};
  if(bossName){ u.maxHp+=14; u.hp=u.maxHp; u.str+=3; u.def+=2; u.res+=2; }
  const c=CLASSES[u.cls]; u.mov=c.mov; u.tags=c.tags;
  return u;
}
export function setupBattle(mission,rosterIds,save){
  const units=[];
  rosterIds.slice(0,mission.slots).forEach((id,i)=>{
    const def=HEROES.find(h=>h.id===id); if(!def) return;
    const u=makeHero(def,save);
    const spot=DEPLOY_SPOTS[i%DEPLOY_SPOTS.length];
    u.x=spot[0]; u.y=spot[1];
    units.push(u);
  });
  for(const [type,x,y] of mission.enemies)
    units.push(makeEnemy(type,x,y,mission.level));
  if(mission.boss){
    const [name,type,x,y,weapon,skill]=mission.boss;
    units.push(makeEnemy(type,x,y,mission.level+2,name,weapon,skill));
  }
  return {mission,map:mission.map,units,turn:1,phase:'player',
          selected:null,hover:null,log:[],over:null,forecast:null,path:null};
}
export const alive=(b,side)=>b.units.filter(u=>u.alive&&(!side||u.side===side));
export const unitAt=(b,x,y)=>b.units.find(u=>u.alive&&u.x===x&&u.y===y)||null;
export const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);

// Dijkstra over terrain costs; enemies block, allies can be passed through.
export function moveRange(b,unit){
  const W=b.map[0].length,H=b.map.length;
  const cost=new Map(),prev=new Map();
  const key=(x,y)=>y*W+x;
  cost.set(key(unit.x,unit.y),0);
  const queue=[[0,unit.x,unit.y]];
  while(queue.length){
    queue.sort((a,c)=>a[0]-c[0]);
    const [c,x,y]=queue.shift();
    if(c>cost.get(key(x,y))) continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=W||ny>=H) continue;
      const occ=unitAt(b,nx,ny);
      if(occ&&occ.side!==unit.side) continue;
      const step=moveCost(b.map,nx,ny,unit);
      if(step>=99) continue;
      const nc=c+step;
      if(nc>unit.mov) continue;
      if(nc<(cost.get(key(nx,ny))??99)){
        cost.set(key(nx,ny),nc); prev.set(key(nx,ny),key(x,y));
        queue.push([nc,nx,ny]);
      }
    }
  }
  // Tiles occupied by allies are reachable for pathing but not stoppable.
  const stoppable=new Map();
  for(const [k,c] of cost){
    const x=k%W,y=(k/W)|0,occ=unitAt(b,x,y);
    if(!occ||occ===unit) stoppable.set(k,c);
  }
  return {tiles:stoppable,prev,W};
}
export function pathTo(range,unit,tx,ty){
  const {prev,W}=range, path=[];
  let k=ty*W+tx; const start=unit.y*W+unit.x;
  if(k!==start&&!prev.has(k)) return null;
  while(k!==undefined){ path.unshift([k%W,(k/W)|0]); if(k===start) break; k=prev.get(k); }
  return path;
}
export function attackTiles(b,unit,fromX=unit.x,fromY=unit.y){
  const w=WEAPONS[unit.weapon],tiles=[];
  for(let y=0;y<b.map.length;y++)for(let x=0;x<b.map[0].length;x++){
    const d=Math.abs(x-fromX)+Math.abs(y-fromY);
    if(d>=w.rng[0]&&d<=w.rng[1]) tiles.push([x,y]);
  }
  return tiles;
}
export function targetsFrom(b,unit,fromX=unit.x,fromY=unit.y){
  const w=WEAPONS[unit.weapon];
  return alive(b).filter(u=>{
    if(u===unit) return false;
    const d=Math.abs(u.x-fromX)+Math.abs(u.y-fromY);
    if(d<w.rng[0]||d>w.rng[1]) return false;
    return w.type==='staff' ? (u.side===unit.side&&u.hp<u.maxHp) : u.side!==unit.side;
  });
}
// ---- Combat forecast & resolution -------------------------------------------
export function forecast(b,atk,def,ax=atk.x,ay=atk.y){
  const aw=WEAPONS[atk.weapon], dw=WEAPONS[def.weapon];
  const tri=triangleBonus(aw,dw);
  const terr=terrainAt(b.map,def.x,def.y);
  const eff=aw.eff&&def.tags.some(t=>aw.eff.includes(t));
  const atkPow=(aw.magic?atk.mag:atk.str)+aw.mt*(eff?3:1)+tri;
  const defPow=(aw.magic?def.res:def.def)+(aw.magic?0:terr.def);
  const dmg=Math.max(0,atkPow-defPow);
  const hit=Math.max(0,Math.min(100,aw.hit+atk.skl*2+atk.lck+tri*15-(def.spd*2+def.lck+terr.avo)));
  const crit=Math.max(0,Math.min(100,aw.crit+((atk.skl/2)|0)-def.lck+(atk.skill==='wrath'&&atk.hp<atk.maxHp/2?30:0)));
  const doubles=atk.spd>=def.spd+4;
  // Counterattack if defender weapon reaches the attacker's tile.
  const d=Math.abs(def.x-ax)+Math.abs(def.y-ay);
  let counter=null;
  if(dw.type!=='staff'&&d>=dw.rng[0]&&d<=dw.rng[1]){
    const cTri=triangleBonus(dw,aw);
    const aTerr=terrainAt(b.map,ax,ay);
    const cEff=dw.eff&&atk.tags.some(t=>dw.eff.includes(t));
    const cPow=(dw.magic?def.mag:def.str)+dw.mt*(cEff?3:1)+cTri;
    const cDef=(dw.magic?atk.res:atk.def)+(dw.magic?0:aTerr.def);
    counter={dmg:Math.max(0,cPow-cDef),
      hit:Math.max(0,Math.min(100,dw.hit+def.skl*2+def.lck+cTri*15-(atk.spd*2+atk.lck+aTerr.avo))),
      crit:Math.max(0,Math.min(100,dw.crit+((def.skl/2)|0)-atk.lck)),
      doubles:def.spd>=atk.spd+4,weapon:dw};
  }
  return {dmg,hit,crit,doubles,eff,tri,weapon:aw,counter,
          heal:aw.heal?Math.min(aw.heal+((atk.mag/2)|0),def.maxHp-def.hp):0};
}
function strike(b,atk,def,rng,events,half=false){
  const f=forecast(b,atk,def);
  const hitRoll=rng()*100;
  if(hitRoll>=f.hit){ events.push({type:'miss',unit:def,by:atk}); return 0; }
  let dmg=half?Math.ceil(f.dmg/2):f.dmg;
  let crit=false;
  if(rng()*100<f.crit){ dmg*=3; crit=true; }
  if(def.skill==='pavise'&&!WEAPONS[atk.weapon].magic&&rng()*100<def.skl) dmg=Math.ceil(dmg/2);
  if(atk.skill==='luna'&&rng()*100<atk.skl) dmg+=def.def;
  if(atk.skill==='flare'&&rng()*100<atk.skl) dmg+=def.res;
  if(def.skill==='miracle'&&dmg>=def.hp&&rng()*100<def.lck) dmg=def.hp-1;
  def.hp=Math.max(0,def.hp-dmg);
  events.push({type:crit?'crit':'hit',unit:def,by:atk,dmg});
  if(atk.skill==='sol'&&rng()*100<atk.skl&&dmg>0){
    const healed=Math.min(dmg,atk.maxHp-atk.hp); atk.hp+=healed;
    if(healed>0) events.push({type:'heal',unit:atk,by:atk,dmg:healed});
  }
  if(def.hp<=0){ def.alive=false; events.push({type:'die',unit:def,by:atk}); }
  else if(def.skill==='counter'&&dist(atk,def)===1&&dmg>0){
    const back=Math.ceil(dmg/2); atk.hp=Math.max(0,atk.hp-back);
    events.push({type:'hit',unit:atk,by:def,dmg:back});
    if(atk.hp<=0){ atk.alive=false; events.push({type:'die',unit:atk,by:def}); }
  }
  return dmg;
}
export function resolveCombat(b,atk,def,rng=Math.random){
  const events=[];
  const aw=WEAPONS[atk.weapon];
  if(aw.type==='staff'){
    const amount=Math.min(aw.heal+((atk.mag/2)|0),def.maxHp-def.hp);
    def.hp+=amount;
    events.push({type:'heal',unit:def,by:atk,dmg:amount});
    return events;
  }
  const f=forecast(b,atk,def);
  const defenderFirst=def.skill==='vantage'&&def.hp<def.maxHp/2&&f.counter;
  const doStrike=(a,d)=>{
    if(!a.alive||!d.alive) return;
    if(a.skill==='astra'&&rng()*100<a.skl/2){
      for(let i=0;i<5&&d.alive;i++) strike(b,a,d,rng,events,true);
    } else strike(b,a,d,rng,events);
    if(a.skill==='adept'&&d.alive&&rng()*100<a.spd) strike(b,a,d,rng,events);
  };
  if(defenderFirst){ doStrike(def,atk); doStrike(atk,def); }
  else{
    doStrike(atk,def);
    if(def.alive&&atk.alive&&f.counter) doStrike(def,atk);
  }
  if(atk.alive&&def.alive&&f.doubles) doStrike(atk,def);
  else if(atk.alive&&def.alive&&f.counter&&f.counter.doubles) doStrike(def,atk);
  return events;
}
export function gainExp(b,unit,amount,rng=Math.random){
  if(unit.side!=='player'||!unit.alive) return null;
  unit.exp+=amount;
  if(unit.exp<100) return null;
  unit.exp-=100; unit.lv++;
  const gains={};
  for(const stat of Object.keys(GROWTHS)){
    if(rng()<GROWTHS[stat]){ gains[stat]=1; unit[stat==='hp'?'maxHp':stat]++; if(stat==='hp') unit.hp++; }
  }
  if(!Object.keys(gains).length){ gains.hp=1; unit.maxHp++; unit.hp++; }
  return gains;
}
export function expFor(atk,def,killed){
  if(WEAPONS[atk.weapon].type==='staff') return 18;
  let base=killed?34:12;
  base+=Math.max(-8,Math.min(16,(def.lv-atk.lv)*2));
  if(def.boss&&killed) base+=40;
  return Math.max(4,base);
}
export function checkObjective(b){
  const m=b.mission;
  const lord=alive(b,'player').find(u=>u.id==='rowan');
  if(!lord) return 'defeat';
  if(!alive(b,'player').length) return 'defeat';
  const foes=alive(b,'enemy');
  if(m.objective==='rout'&&!foes.length) return 'victory';
  if(m.objective==='boss'&&!foes.some(u=>u.boss)) return 'victory';
  if(m.objective==='seize'){
    const t=b.map[lord.y][lord.x];
    if(t==='g'||t==='*') return 'victory';
  }
  if(m.objective==='escape'){
    const t=b.map[lord.y][lord.x];
    if(t==='F'||t==='g') return 'victory';
  }
  if(m.objective==='defend'&&b.turn>m.turns) return 'victory';
  if(m.objective==='defend'&&!foes.length) return 'victory';
  return null;
}
export function startPhase(b,side){
  b.phase=side;
  for(const u of alive(b,side)){
    u.acted=false; u.moved=false;
    const t=terrainAt(b.map,u.x,u.y);
    if(t.heal&&u.hp<u.maxHp) u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*t.heal));
    if(u.skill==='renewal'&&u.hp<u.maxHp) u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*0.2));
  }
  if(side==='player') b.turn++;
}
