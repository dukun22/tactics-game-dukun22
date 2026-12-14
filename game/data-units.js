// Banner of the Nine Rivers — unit classes, weapons, skills and the hero roster.
// Original names and numbers; weapon triangle: sword > axe > lance > sword.
export const WEAPONS = {
  riverbrand:{name:'Riverbrand',type:'sword',mt:8,hit:90,crit:10,rng:[1,1],uses:40,desc:'Blade of the ford-kings'},
  ironSword:{name:'Iron Sword',type:'sword',mt:5,hit:95,crit:0,rng:[1,1],uses:46},
  steelSword:{name:'Steel Sword',type:'sword',mt:8,hit:85,crit:0,rng:[1,1],uses:30},
  slimSword:{name:'Slim Sword',type:'sword',mt:3,hit:100,crit:5,rng:[1,1],uses:30},
  killingEdge:{name:'Killing Edge',type:'sword',mt:9,hit:80,crit:30,rng:[1,1],uses:20},
  ironLance:{name:'Iron Lance',type:'lance',mt:7,hit:85,crit:0,rng:[1,1],uses:45},
  steelLance:{name:'Steel Lance',type:'lance',mt:10,hit:75,crit:0,rng:[1,1],uses:30},
  javelin:{name:'Javelin',type:'lance',mt:6,hit:70,crit:0,rng:[1,2],uses:20},
  ridersbane:{name:'Ridersbane',type:'lance',mt:8,hit:80,crit:0,rng:[1,1],uses:20,eff:['cavalry']},
  ironAxe:{name:'Iron Axe',type:'axe',mt:8,hit:75,crit:0,rng:[1,1],uses:45},
  steelAxe:{name:'Steel Axe',type:'axe',mt:11,hit:65,crit:0,rng:[1,1],uses:30},
  handAxe:{name:'Hand Axe',type:'axe',mt:7,hit:65,crit:0,rng:[1,2],uses:20},
  hammer:{name:'War Hammer',type:'axe',mt:10,hit:65,crit:0,rng:[1,1],uses:20,eff:['armor']},
  ironBow:{name:'Iron Bow',type:'bow',mt:6,hit:85,crit:0,rng:[2,2],uses:45,eff:['flier']},
  steelBow:{name:'Steel Bow',type:'bow',mt:9,hit:75,crit:0,rng:[2,2],uses:30,eff:['flier']},
  longbow:{name:'Longbow',type:'bow',mt:7,hit:70,crit:0,rng:[2,3],uses:25,eff:['flier']},
  fire:{name:'Fire Tome',type:'tome',mt:5,hit:90,crit:0,rng:[1,2],uses:40,magic:true},
  thunder:{name:'Thunder Tome',type:'tome',mt:8,hit:80,crit:5,rng:[1,2],uses:30,magic:true},
  elwind:{name:'Elwind Tome',type:'tome',mt:6,hit:85,crit:0,rng:[1,2],uses:30,magic:true,eff:['flier']},
  fenrir:{name:'Fenrir Tome',type:'tome',mt:11,hit:70,crit:5,rng:[1,2],uses:20,magic:true},
  heal:{name:'Heal Staff',type:'staff',mt:0,hit:100,crit:0,rng:[1,1],uses:30,heal:12},
  mend:{name:'Mend Staff',type:'staff',mt:0,hit:100,crit:0,rng:[1,1],uses:20,heal:22},
  physic:{name:'Physic Staff',type:'staff',mt:0,hit:100,crit:0,rng:[1,3],uses:15,heal:14},
  dragonfang:{name:'Dragonfang',type:'sword',mt:13,hit:85,crit:15,rng:[1,1],uses:25,desc:'Fang of the river wyrm'},
  tidecaller:{name:'Tidecaller',type:'tome',mt:12,hit:85,crit:10,rng:[1,2],uses:25,magic:true},
  galebow:{name:'Galebow',type:'bow',mt:11,hit:85,crit:10,rng:[2,3],uses:25,eff:['flier']},
};
export const TRIANGLE = {sword:'axe', axe:'lance', lance:'sword'};
export function triangleBonus(a,b){ // +1 advantage, -1 disadvantage
  if(!a||!b) return 0;
  if(TRIANGLE[a.type]===b.type) return 1;
  if(TRIANGLE[b.type]===a.type) return -1;
  return 0;
}
export const SKILLS = {
  charisma:{name:'Charisma',desc:'Allies within 2 tiles: +10 hit/avoid'},
  vantage:{name:'Vantage',desc:'Strikes first when below half HP'},
  adept:{name:'Adept',desc:'Speed% chance to strike twice more'},
  pavise:{name:'Pavise',desc:'Skill% chance to halve physical damage'},
  astra:{name:'Astra',desc:'Skill/2% chance for five half-power strikes'},
  sol:{name:'Sol',desc:'Skill% chance to drain HP equal to damage'},
  luna:{name:'Luna',desc:'Skill% chance to ignore enemy defence'},
  wrath:{name:'Wrath',desc:'+30 crit when below half HP'},
  miracle:{name:'Miracle',desc:'Luck% chance to survive a fatal blow at 1 HP'},
  canto:{name:'Canto',desc:'May move again after attacking'},
  locktouch:{name:'Locktouch',desc:'Opens doors and chests without a key'},
  nihil:{name:'Nihil',desc:'Negates enemy battle skills'},
  counter:{name:'Counter',desc:'Returns half of melee damage taken'},
  renewal:{name:'Renewal',desc:'Restores 20% HP at turn start'},
  deadeye:{name:'Deadeye',desc:'Skill% chance: guaranteed hit, sleep foe'},
  flare:{name:'Flare',desc:'Skill% chance to ignore resistance'},
};
// 14 classes. mov = movement points; tags drive effectiveness and terrain costs.
export const CLASSES = {
  lord:{name:'River Lord',mov:6,tags:['infantry'],color:'#2e6fd8',cape:'#f2c14e',weapon:'sword'},
  knight:{name:'Ford Knight',mov:5,tags:['armor'],color:'#8b93a7',cape:'#5b6478',weapon:'lance'},
  cavalier:{name:'Lance Cavalier',mov:8,tags:['cavalry'],color:'#3f9e4d',cape:'#f2e3b3',weapon:'lance'},
  paladin:{name:'River Paladin',mov:9,tags:['cavalry'],color:'#d8d3c3',cape:'#2e6fd8',weapon:'sword'},
  archer:{name:'Longbow Archer',mov:6,tags:['infantry'],color:'#7a9e43',cape:'#4a5d23',weapon:'bow'},
  sniper:{name:'Marksman',mov:6,tags:['infantry'],color:'#4a7a5b',cape:'#2c4a38',weapon:'bow'},
  mage:{name:'Tide Mage',mov:6,tags:['infantry'],color:'#7a4fd0',cape:'#3d2670',weapon:'tome'},
  sage:{name:'Storm Sage',mov:6,tags:['infantry'],color:'#b08ae0',cape:'#5b3a8a',weapon:'tome'},
  cleric:{name:'Dawn Cleric',mov:6,tags:['infantry'],color:'#f2ead8',cape:'#e0a83c',weapon:'staff'},
  pegasus:{name:'Pegasus Rider',mov:8,tags:['flier'],color:'#e8eef7',cape:'#e88bb0',weapon:'lance'},
  wyvern:{name:'Wyvern Rider',mov:8,tags:['flier'],color:'#5b7a6e',cape:'#31473f',weapon:'axe'},
  thief:{name:'River Thief',mov:7,tags:['infantry'],color:'#6e5a44',cape:'#3a2f22',weapon:'sword'},
  myrmidon:{name:'Blade Dancer',mov:6,tags:['infantry'],color:'#c94f6d',cape:'#f2d3dc',weapon:'sword'},
  fighter:{name:'Axe Fighter',mov:6,tags:['infantry'],color:'#b0622e',cape:'#6e3c1a',weapon:'axe'},
  soldier:{name:'Militia Soldier',mov:6,tags:['infantry'],color:'#9e8a5b',cape:'#6e5f3a',weapon:'lance'},
  brigand:{name:'Brigand',mov:6,tags:['infantry'],color:'#7a4a2e',cape:'#4a2c1a',weapon:'axe'},
  darkmage:{name:'Dusk Cultist',mov:6,tags:['infantry'],color:'#3a2c4a',cape:'#17101f',weapon:'tome'},
  general:{name:'Iron General',mov:5,tags:['armor'],color:'#5b6478',cape:'#8a2e2e',weapon:'axe'},
  boss:{name:'Warlord',mov:6,tags:['infantry'],color:'#8a1f2e',cape:'#1a0d10',weapon:'axe'},
};
// The 12 named heroes of the Nine Rivers company (base stats at join level).
export const HEROES = [
 {id:'rowan',name:'Rowan',title:'Heir of Emberford',cls:'lord',lv:3,hp:24,str:8,mag:2,skl:9,spd:10,lck:8,def:7,res:4,weapon:'riverbrand',skill:'charisma',hair:'#5b3a1e',skin:'#f0c8a0',eye:'#2e6fd8'},
 {id:'bram',name:'Bram',title:'Shield of the Ford',cls:'knight',lv:4,hp:30,str:10,mag:0,skl:6,spd:4,lck:5,def:13,res:2,weapon:'ironLance',skill:'pavise',hair:'#3a3a3a',skin:'#d8a878',eye:'#3a2c1a'},
 {id:'selene',name:'Selene',title:'Captain of Lances',cls:'cavalier',lv:4,hp:26,str:9,mag:1,skl:9,spd:10,lck:7,def:8,res:4,weapon:'steelLance',skill:'canto',hair:'#c94f2e',skin:'#f0c8a0',eye:'#3f9e4d'},
 {id:'tomas',name:'Tomas',title:'The Patient Bow',cls:'archer',lv:3,hp:22,str:8,mag:0,skl:11,spd:9,lck:6,def:6,res:3,weapon:'steelBow',skill:'deadeye',hair:'#8a6e3a',skin:'#e8b888',eye:'#5b3a1e'},
 {id:'mira',name:'Mira',title:'Voice of the Tide',cls:'mage',lv:3,hp:20,str:1,mag:10,skl:9,spd:10,lck:9,def:4,res:9,weapon:'thunder',skill:'flare',hair:'#2e4a8a',skin:'#f2d8b8',eye:'#7a4fd0'},
 {id:'ansel',name:'Ansel',title:'Dawn Healer',cls:'cleric',lv:3,hp:21,str:2,mag:9,skl:7,spd:9,lck:11,def:4,res:11,weapon:'mend',skill:'renewal',hair:'#e8d8a8',skin:'#f0c8a0',eye:'#8a6e3a'},
 {id:'lyra',name:'Lyra',title:'Wing of the Reeds',cls:'pegasus',lv:4,hp:23,str:7,mag:3,skl:10,spd:14,lck:10,def:6,res:9,weapon:'javelin',skill:'adept',hair:'#e88bb0',skin:'#f2d8b8',eye:'#c94f6d'},
 {id:'fenn',name:'Fenn',title:'Smuggler of Siltport',cls:'thief',lv:3,hp:22,str:6,mag:0,skl:8,spd:13,lck:9,def:5,res:3,weapon:'slimSword',skill:'locktouch',hair:'#2c2c34',skin:'#c89870',eye:'#3a3a3a'},
 {id:'kaede',name:'Kaede',title:'Blade of the Falls',cls:'myrmidon',lv:5,hp:24,str:9,mag:1,skl:13,spd:15,lck:8,def:6,res:4,weapon:'killingEdge',skill:'astra',hair:'#1f1f28',skin:'#f0c8a0',eye:'#8a1f2e'},
 {id:'goran',name:'Goran',title:'The Bridge Ox',cls:'fighter',lv:4,hp:32,str:12,mag:0,skl:7,spd:8,lck:5,def:8,res:2,weapon:'handAxe',skill:'wrath',hair:'#6e3c1a',skin:'#d8a878',eye:'#3a2c1a'},
 {id:'isolde',name:'Isolde',title:'Storm Reader',cls:'sage',lv:7,hp:24,str:3,mag:13,skl:11,spd:11,lck:8,def:6,res:12,weapon:'elwind',skill:'nihil',hair:'#d8d3e8',skin:'#f2d8b8',eye:'#5b3a8a'},
 {id:'cassian',name:'Cassian',title:'Oathbound Paladin',cls:'paladin',lv:8,hp:30,str:12,mag:4,skl:11,spd:12,lck:9,def:11,res:8,weapon:'steelSword',skill:'sol',hair:'#a8a8b8',skin:'#e8b888',eye:'#2e4a8a'},
];
// Enemy archetypes: 16 named types scaled by mission level.
export const ENEMY_TYPES = {
  militia:{name:'Dusk Militia',cls:'soldier',hp:22,str:7,mag:0,skl:6,spd:6,lck:3,def:6,res:2,weapon:'ironLance'},
  brigand:{name:'River Brigand',cls:'brigand',hp:26,str:9,mag:0,skl:5,spd:7,lck:2,def:5,res:1,weapon:'ironAxe'},
  cutthroat:{name:'Cutthroat',cls:'thief',hp:21,str:7,mag:0,skl:8,spd:11,lck:4,def:4,res:2,weapon:'ironSword'},
  bowman:{name:'Dusk Bowman',cls:'archer',hp:21,str:7,mag:0,skl:8,spd:7,lck:3,def:5,res:2,weapon:'ironBow'},
  cultist:{name:'Dusk Cultist',cls:'darkmage',hp:20,str:1,mag:8,skl:7,spd:7,lck:3,def:4,res:7,weapon:'fire'},
  hexer:{name:'Hexweaver',cls:'darkmage',hp:22,str:1,mag:10,skl:9,spd:8,lck:4,def:5,res:9,weapon:'fenrir'},
  lancer:{name:'Ash Lancer',cls:'cavalier',hp:25,str:9,mag:0,skl:8,spd:9,lck:4,def:8,res:3,weapon:'steelLance'},
  reaver:{name:'Axe Reaver',cls:'fighter',hp:29,str:11,mag:0,skl:6,spd:7,lck:3,def:7,res:2,weapon:'steelAxe'},
  duelist:{name:'Ash Duelist',cls:'myrmidon',hp:23,str:8,mag:0,skl:11,spd:13,lck:5,def:5,res:3,weapon:'steelSword'},
  wyvern:{name:'Wyvern Raider',cls:'wyvern',hp:27,str:11,mag:0,skl:7,spd:9,lck:3,def:10,res:3,weapon:'handAxe'},
  pegasus:{name:'Fallen Wing',cls:'pegasus',hp:22,str:8,mag:2,skl:9,spd:13,lck:5,def:6,res:8,weapon:'javelin'},
  armored:{name:'Ironclad',cls:'knight',hp:30,str:10,mag:0,skl:5,spd:3,lck:2,def:14,res:2,weapon:'ironLance'},
  sniper:{name:'Ash Marksman',cls:'sniper',hp:23,str:9,mag:0,skl:12,spd:10,lck:5,def:6,res:4,weapon:'longbow'},
  warlock:{name:'Tide Warlock',cls:'sage',hp:23,str:2,mag:12,skl:10,spd:10,lck:5,def:6,res:11,weapon:'thunder'},
  paladin:{name:'Oathbreaker',cls:'paladin',hp:29,str:11,mag:3,skl:10,spd:11,lck:6,def:10,res:7,weapon:'steelSword'},
  general:{name:'Iron General',cls:'general',hp:34,str:13,mag:0,skl:8,spd:5,lck:4,def:16,res:5,weapon:'hammer'},
  boss:{name:'Ashen Sovereign',cls:'boss',hp:40,str:15,mag:6,skl:12,spd:11,lck:8,def:14,res:11,weapon:'dragonfang'},
};
export const GROWTHS = {hp:.75,str:.45,mag:.35,skl:.5,spd:.5,lck:.45,def:.4,res:.35};
