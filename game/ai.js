// Enemy AI: every foe picks the move+attack (or heal) that maximises
// expected damage and kill chance, preferring weak and lord targets,
// defensive terrain, and staying in range of allies for support.
import {alive,moveRange,targetsFrom,forecast,unitAt} from './engine.js';
import {WEAPONS} from './data-units.js';
import {terrainAt} from './data-maps.js';

function scoreAction(b,unit,tx,ty,target){
  const f=forecast(b,unit,target,tx,ty);
  if(WEAPONS[unit.weapon].type==='staff') return f.heal*3;
  let score=f.dmg*(f.hit/100)*(f.doubles?1.7:1);
  score+=f.crit*0.06*f.dmg;
  if(f.dmg*(f.doubles?2:1)>=target.hp) score+=60;          // secure the kill
  if(target.id==='rowan') score+=18;                          // hunt the lord
  score+=(target.maxHp-target.hp)*0.35;                       // finish the wounded
  if(f.counter) score-=f.counter.dmg*(f.counter.hit/100)*0.55; // avoid bad trades
  const terr=terrainAt(b.map,tx,ty);
  score+=terr.def*2+terr.avo*0.05;                           // hold good ground
  return score;
}
export function planEnemyTurn(b){
  const plans=[];
  for(const unit of alive(b,'enemy')){
    const range=moveRange(b,unit);
    let best=null;
    for(const k of range.tiles.keys()){
      const x=k%range.W,y=(k/range.W)|0;
      for(const target of targetsFrom(b,unit,x,y)){
        const s=scoreAction(b,unit,x,y,target);
        if(!best||s>best.score) best={unit,x,y,target,score:s};
      }
    }
    if(best){ plans.push(best); continue; }
    // No attack reachable: advance toward the nearest player unit,
    // stopping on the best defensive tile along the way.
    const foes=alive(b,'player');
    if(!foes.length) continue;
    let bestTile=null,bestScore=-1e9;
    for(const k of range.tiles.keys()){
      const x=k%range.W,y=(k/range.W)|0;
      const d=Math.min(...foes.map(f=>Math.abs(f.x-x)+Math.abs(f.y-y)));
      const terr=terrainAt(b.map,x,y);
      const s=-d*3+terr.def*2+terr.avo*0.05;
      if(s>bestScore){ bestScore=s; bestTile={unit,x,y,target:null,score:s}; }
    }
    // Bosses guard their throne instead of chasing.
    if(unit.boss&&bestTile){
      const d0=Math.min(...foes.map(f=>Math.abs(f.x-unit.x)+Math.abs(f.y-unit.y)));
      if(d0>6) bestTile={unit,x:unit.x,y:unit.y,target:null,score:0};
    }
    if(bestTile) plans.push(bestTile);
  }
  return plans;
}
// Difficulty flavour: on later chapters foes focus fire on one target.
export function focusTarget(b){
  const players=alive(b,'player');
  if(!players.length) return null;
  return players.reduce((weakest,u)=>
    (u.hp/u.maxHp)<(weakest.hp/weakest.maxHp)?u:weakest,players[0]);
}
export function describePlan(plan){
  if(!plan) return 'holds position';
  if(plan.target) return `moves to (${plan.x},${plan.y}) and attacks ${plan.target.name}`;
  return `advances to (${plan.x},${plan.y})`;
}
export {unitAt};
