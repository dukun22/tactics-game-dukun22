// Tiny WebAudio synth: UI blips, sword clashes, heal chimes, phase horns.
// No audio files, no network — everything is generated.
let ctx=null, master=null, muted=false;
export function initAudio(){
  if(ctx) { if(ctx.state==='suspended') ctx.resume(); return; }
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain(); master.gain.value=0.22; master.connect(ctx.destination);
  }catch(e){ ctx=null; }
}
export function toggleMute(){ muted=!muted; return muted; }
function tone(freq,dur,type='sine',vol=0.5,slideTo=null,delay=0){
  if(!ctx||muted) return;
  const t=ctx.currentTime+delay;
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur,vol=0.4,freq=1800,delay=0){
  if(!ctx||muted) return;
  const t=ctx.currentTime+delay;
  const len=Math.max(1,(ctx.sampleRate*dur)|0);
  const buf=ctx.createBuffer(1,len,ctx.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
  const src=ctx.createBufferSource(); src.buffer=buf;
  const f=ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq;
  const g=ctx.createGain(); g.gain.value=vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
export const sfx={
  cursor(){ tone(880,0.05,'square',0.12); },
  select(){ tone(660,0.07,'triangle',0.25); tone(990,0.09,'triangle',0.2,null,0.05); },
  cancel(){ tone(440,0.08,'triangle',0.2,330); },
  move(){ noise(0.12,0.08,600); },
  sword(){ noise(0.14,0.35,3200); tone(2200,0.12,'square',0.08,900); },
  bow(){ tone(1200,0.16,'sawtooth',0.1,300); noise(0.1,0.15,2400,0.02); },
  magic(){ tone(520,0.3,'sine',0.3,1560); tone(780,0.3,'triangle',0.2,2080,0.05); },
  heal(){ [523,659,784,1046].forEach((f,i)=>tone(f,0.28,'sine',0.22,null,i*0.09)); },
  hurt(){ tone(180,0.18,'sawtooth',0.3,90); noise(0.12,0.2,500); },
  crit(){ noise(0.25,0.5,4200); tone(1600,0.3,'square',0.18,400); },
  die(){ tone(392,0.5,'triangle',0.3,98); },
  levelup(){ [523,659,784,1046,1318].forEach((f,i)=>tone(f,0.32,'triangle',0.28,null,i*0.1)); },
  horn(){ tone(196,0.5,'sawtooth',0.22); tone(294,0.5,'sawtooth',0.18,null,0.02); tone(392,0.7,'sawtooth',0.2,null,0.28); },
  darkHorn(){ tone(147,0.6,'sawtooth',0.24); tone(220,0.6,'sawtooth',0.16,null,0.02); tone(185,0.8,'sawtooth',0.2,null,0.3); },
  fanfare(){ [392,523,659,784].forEach((f,i)=>tone(f,0.45,'triangle',0.3,null,i*0.16)); tone(1046,0.9,'triangle',0.32,null,0.68); },
  defeat(){ [392,370,349,311].forEach((f,i)=>tone(f,0.55,'triangle',0.28,null,i*0.3)); },
};
// A gentle lute-like arpeggio loop for menus; battle uses a minor variant.
let musicTimer=null, step=0;
const MENU=[262,330,392,523,392,330,294,392,262,330,392,587,523,392,330,294];
const BATTLE=[220,262,330,262,196,262,330,392,220,262,330,440,392,330,262,247];
export function startMusic(mode='menu'){
  stopMusic(); if(!ctx) return;
  const seq=mode==='battle'?BATTLE:MENU;
  musicTimer=setInterval(()=>{
    if(muted) return;
    tone(seq[step%seq.length],0.42,'triangle',0.10);
    if(step%4===0) tone(seq[step%seq.length]/2,0.9,'sine',0.08);
    step++;
  },340);
}
export function stopMusic(){ if(musicTimer){ clearInterval(musicTimer); musicTimer=null; } }
