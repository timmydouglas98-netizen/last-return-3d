// A suspended or retired room must not resume a scheduled voice.
const assert=require('assert'),fs=require('fs'),vm=require('vm')
const source=fs.readFileSync(__dirname+'/../scenes/score.js','utf8')
let closed=0,resume,decoded,started=0,intervals=0
const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}
function node(){return {connect(){},disconnect(){},stop(){},start(){started++},pan:{...param},frequency:{...param},delayTime:{...param},Q:{...param},gain:{...param},playbackRate:{...param}}}
let state='suspended'
class AC{
 constructor(){
  this.state=state;this.sampleRate=8000;this.currentTime=0
  for(const name of ['Oscillator','BiquadFilter','BufferSource','Gain','Convolver','DynamicsCompressor','Delay'])this['create'+name]=node
 }
 createBuffer(){return {getChannelData(){return new Float32Array(80000)}}}
 resume(){return {then(fn){resume=fn}}}
 decodeAudioData(b,fn){decoded=fn}
 close(){closed++}
}
const env={window:{AudioContext:AC},document:{},setInterval(){return ++intervals},clearInterval(){intervals--},clearTimeout(){},setTimeout(){},FIELD_AUDIO:['AA==','AA=='],atob:()=>String.fromCharCode(0),Date:class extends Date{static now(){return 0}}}
vm.runInNewContext(source.replace('return {view:function(i){','return {broadcast:broadcast,showAt:showAt,view:function(i){'),env)
env.SCORE.set({level:'on'})
env.SCORE.close();resume()
assert.equal(intervals,0)
state='running'
env.SCORE.set({ambientMix:3})
assert.equal(intervals,0)
env.SCORE.set({ambientMix:2})
assert.equal(intervals,1)
assert.equal(typeof decoded,'function')
const before=started
env.SCORE.view(5);decoded({})
assert.equal(started,before)
env.SCORE.close()
assert.equal(intervals,0);assert.equal(closed,2)
console.log('Audio scheduling, silent mode, stale decode and teardown passed')
assert.deepEqual([0,3,7,11,13,17,21,23].map(env.SCORE.showAt),
 ['late','overnight','morning','notices','lunch','drive','requests','late'])
env.KPLK={}
env.SCORE.set({level:'on',ambientMix:1,presenter:true})
decoded=null
env.SCORE.broadcast(1)
env.SCORE.broadcast(6)
assert.equal(typeof decoded,'function')
const pendingID=decoded
env.SCORE.set({presenter:false})
const muted=started
pendingID({})
assert.equal(started,muted)
env.SCORE.close()
assert.equal(intervals,0)
