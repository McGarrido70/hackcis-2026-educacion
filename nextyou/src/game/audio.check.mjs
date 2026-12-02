import assert from 'node:assert/strict';

const memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};
globalThis.document={hidden:false,addEventListener(){}};
let tick,cueReturns;
globalThis.window={setInterval:callback=>{tick=callback;},setTimeout:callback=>{cueReturns=callback;return 1;}};
const contexts=[];
class Parameter{
  value=1;events=[];
  setValueAtTime(value,t){this.value=value;this.events.push(['set',value,t]);}
  linearRampToValueAtTime(value,t){this.events.push(['fade',value,t]);}
  setTargetAtTime(value,t){this.events.push(['target',value,t]);}
  exponentialRampToValueAtTime(){}
  cancelScheduledValues(){}
}
globalThis.AudioContext=class{
  currentTime=1;state='running';destination={};gains=[];notes=0;
  constructor(){contexts.push(this);}
  createGain(){
    const node={gain:new Parameter(),connect(){},disconnect(){node.disconnected=true;}};
    this.gains.push(node);return node;
  }
  createOscillator(){
    return {frequency:{},connect(){},disconnect(){},start:()=>{this.notes++;},stop(){}};
  }
};
const {audioManager:audio}=await import('./audio.ts');
assert.equal(contexts.length,0);
audio.enable();audio.enable();tick();
const ctx=contexts[0];
assert.equal(contexts.length,1);
assert.ok(ctx.notes>0);
const before=ctx.gains.length;
audio.track='title';
assert.equal(ctx.gains.length,before);
audio.track='interview';
assert.ok(ctx.gains[3].gain.events.some(([event,value])=>event==='fade'&&value===0));
audio.cue('evidence');
audio.track='world';
assert.equal(audio.track,'world');
cueReturns();
audio.setVolume('master',.27);
audio.toggle('effects');
const notesBefore=ctx.notes;
audio.play('pickup');
assert.equal(ctx.notes,notesBefore);
assert.equal(JSON.parse(memory.get('vocaquest-audio-v4')).levels.master,.27);
assert.equal(JSON.parse(memory.get('vocaquest-audio-v4')).effects,false);
audio.track='silence';
ctx.currentTime+=1;
tick();
assert.equal(ctx.notes,notesBefore);
audio.playMilestone('complete');
assert.equal(ctx.notes,notesBefore);
audio.toggle('effects');
audio.playMilestone('complete');
audio.playMilestone('pickup');
assert.equal(ctx.notes,notesBefore+1);
ctx.currentTime+=1;
tick();
assert.equal(ctx.notes,notesBefore+1);
audio.playMilestone('mission');
assert.equal(ctx.notes,notesBefore+2);
console.log('Audio: inicio por interacción, pistas sin reiniciar, crossfade, efectos y volumen persistente verificados.');
