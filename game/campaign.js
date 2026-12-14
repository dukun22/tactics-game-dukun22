// Campaign progression + localStorage save: unlocked chapters, hero growth,
// fallen heroes (permadeath), gold, and settings.
import {HEROES} from './data-units.js';
import {MISSIONS} from './data-maps.js';

const KEY='banner-nine-rivers-save-v1';
// Heroes join as the story advances: [heroId, chapterIndexUnlocked]
export const RECRUITMENT=[
  ['rowan',0],['bram',0],['selene',0],['tomas',0],['mira',0],['ansel',0],
  ['lyra',1],['fenn',1],['kaede',3],['goran',2],['isolde',4],['cassian',5],
];
export function freshSave(){
  return {chapter:0,cleared:[],heroes:{},fallen:[],gold:3000,
          permadeath:true,turnsTotal:0,wins:0};
}
export function loadSave(){
  try{
    const raw=localStorage.getItem(KEY);
    if(!raw) return freshSave();
    return Object.assign(freshSave(),JSON.parse(raw));
  }catch(e){ return freshSave(); }
}
export function storeSave(save){
  try{ localStorage.setItem(KEY,JSON.stringify(save)); }catch(e){}
}
export function wipeSave(){ try{ localStorage.removeItem(KEY); }catch(e){} }
export function availableHeroes(save,chapter){
  return RECRUITMENT
    .filter(([,at])=>at<=chapter)
    .map(([id])=>id)
    .filter(id=>!(save.permadeath&&save.fallen.includes(id)));
}
export function defaultRoster(save,chapter){
  const avail=availableHeroes(save,chapter);
  const slots=MISSIONS[chapter].slots;
  const lordFirst=['rowan',...avail.filter(id=>id!=='rowan')];
  return lordFirst.slice(0,slots);
}
export function recordVictory(save,chapter,battle){
  if(!save.cleared.includes(chapter)) save.cleared.push(chapter);
  save.chapter=Math.min(MISSIONS.length-1,Math.max(save.chapter,chapter+1));
  save.wins++;
  save.turnsTotal+=battle.turn;
  save.gold+=1500+chapter*500;
  for(const u of battle.units){
    if(u.side!=='player') continue;
    if(u.alive){
      save.heroes[u.id]={lv:u.lv,maxHp:u.maxHp,str:u.str,mag:u.mag,skl:u.skl,
        spd:u.spd,lck:u.lck,def:u.def,res:u.res,exp:u.exp};
    }else if(save.permadeath&&u.id!=='rowan'&&!save.fallen.includes(u.id)){
      save.fallen.push(u.id);
    }
  }
  storeSave(save);
  return save;
}
export function heroDef(id){ return HEROES.find(h=>h.id===id); }
// Chapter rewards shown on the victory screen.
export function chapterReward(chapter,battle){
  const survivors=battle.units.filter(u=>u.side==='player'&&u.alive).length;
  const rank=battle.turn<=8?'S':battle.turn<=12?'A':battle.turn<=16?'B':'C';
  return {gold:1500+chapter*500,survivors,turns:battle.turn,rank,
          bonus:rank==='S'?'Master Tactician':rank==='A'?'River Strategist':'Banner Bearer'};
}
export const STORY_BLURB=
  'Eight chapters. Twelve heroes. One banner over nine rivers. '+
  'The Dusk Covenant taxes every ford and burns every toll-house; '+
  'Rowan of Emberford raises the old banner and marches from a single '+
  'bridge to the Throne of Ash itself.';
