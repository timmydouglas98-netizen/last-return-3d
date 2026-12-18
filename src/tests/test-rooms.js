const assert=require('assert'), fs=require('fs'), vm=require('vm')
function element(ctxFactory){
 const classes=new Set(), listeners={}, children=[]
 const el={
  style:{},
  offsetWidth:1920,
  children,
  listeners,
  classList:{
   add(c){classes.add(c)},
   remove(c){classes.delete(c)},
   toggle(c,force){if(force===undefined){if(classes.has(c))classes.delete(c);else classes.add(c)}else if(force)classes.add(c);else classes.delete(c)},
   contains(c){return classes.has(c)}
  },
  firstChild:{},
  setAttribute(){},
  appendChild(c){children.push(c);return c},
  addEventListener(ev,fn){listeners[ev]=fn},
  getContext(){return ctxFactory?ctxFactory():{}},
  querySelector(){return element(ctxFactory)}
 }
 return el
}
let timers=[],rafs=[]
const env={
 document:{createElement:()=>element(),addEventListener(){}},
 window:{innerWidth:1920,innerHeight:1080,addEventListener(){}},
 requestAnimationFrame(fn){rafs.push(fn);return rafs.length},
 cancelAnimationFrame(){},
 setInterval(){},
 clearTimeout(){},
 setTimeout(fn,ms){timers.push({fn,ms});return timers.length}
}
vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/room.js','utf8'),env)
for(const [scene,n] of [[0,3],[1,10],[2,7]]){
 let selected=[],backs=0,ticks=[]
 timers=[];rafs=[]
 const root=element()
 const spots=Array.from({length:n},(_,i)=>({
  at:[i===0?120:i===n-1?1800:(i*5)%n*150+300,i*70],
  flat:[i===0?110:i===n-1?1790:(i*5)%n*150+300,i*70],
  title:'title',sub:'sub'
 }))
 const view=env.roomView(root,scene,'test',spots,0,i=>selected.push(i),()=>backs++,i=>ticks.push(i),{fitted:true})
 // PS1 arrival rhythm: .lr-arrive set on mount, cleared after 50ms timeout + rAF
 assert.equal(root.classList.contains('lr-arrive'),true)
 const arriveTimer=timers.find(t=>t.ms===50)
 assert(arriveTimer,'expected 50ms arrival timer')
 const rafBefore=rafs.length
 arriveTimer.fn()
 assert(rafs.length>rafBefore,'expected rAF after 50ms arrival timer')
 rafs[rafs.length-1]()
 assert.equal(root.classList.contains('lr-arrive'),false)
 // Edge-clamping classes on left/right edge pins
 const pins=root.children
 assert.equal(pins[0].classList.contains('lr-pin-l'),true)
 assert.equal(pins[n-1].classList.contains('lr-pin-r'),true)
 for(const arrow of [39,37]){
  selected=[]
  for(let i=0;i<n;i++){view.key(13);view.key(arrow)}
  assert.equal(new Set(selected).size,n)
  view.key(13);assert.equal(selected[n],0)
 }
 if(!scene){
  view.key(40);assert(root.classList.contains('lr-rest'))
  view.key(40);assert(!root.classList.contains('lr-rest'))
 }
 // Samsung Back (10009), Escape (27), and Backspace (8)
 view.key(10009);assert.equal(backs,1)
 view.key(8);assert.equal(backs,2)
 view.key(27);assert.equal(backs,3)
 // .lr-rest wake-only on OK (13/415/10252) and BACK (10009/27/8)
 const selBefore=selected.length, backsBefore=backs
 for(const okCode of [13,415,10252]){
  root.classList.add('lr-rest')
  assert.equal(view.key(okCode),true)
  assert.equal(root.classList.contains('lr-rest'),false)
  assert.equal(selected.length,selBefore)
 }
 for(const backCode of [10009,27,8]){
  root.classList.add('lr-rest')
  assert.equal(view.key(backCode),true)
  assert.equal(root.classList.contains('lr-rest'),false)
  assert.equal(backs,backsBefore)
 }
 // First press wakes without shifting the selected hotspot.
 const ticksBefore=ticks.length
 root.classList.add('lr-rest')
 assert.equal(view.key(39),true)
 assert.equal(root.classList.contains('lr-rest'),false)
 assert.equal(ticks.length,ticksBefore)
 assert.equal(view.key(39),true)
 assert.equal(ticks.length,ticksBefore+1)

 view.active(false);assert.equal(view.key(13),false)
}

// Verify calm skips .lr-arrive, sprite-cached halos avoid per-frame createRadialGradient, and storm rain batches strokes
{
 let mainGrads=0,spriteGrads=0,drawImages=0,strokes=0,drawFn=null
 const makeCtx=(isSprite)=>({
  globalAlpha:1,
  clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},arc(){},ellipse(){},fill(){},save(){},restore(){},translate(){},scale(){},
  stroke(){if(!isSprite)strokes++},
  drawImage(){if(!isSprite)drawImages++},
  createRadialGradient(){if(isSprite)spriteGrads++;else mainGrads++;return {addColorStop(){}}}
 })
 const env2={
  document:{createElement:(tag)=>tag==='canvas'?element(()=>makeCtx(true)):element(),addEventListener(){}},
  window:{innerWidth:1920,innerHeight:1080,addEventListener(){}},
  WORLD:{mode:()=>'night',weather:()=>'storm',town:'Pell Lake',stamp:()=>({day:'FRI 18 DEC',time:'9:00 PM',wx:'STORM'})},
  requestAnimationFrame(fn){drawFn=fn;return 1},
  cancelAnimationFrame(){},
  setInterval(){},clearTimeout(){},setTimeout(){}
 }
 vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/room.js','utf8'),env2)
 const calmRoot=element(()=>makeCtx(false))
 env2.roomView(calmRoot,0,'test',[{at:[100,100],flat:[100,100],title:'a',sub:'b'},{at:[200,100],flat:[200,100],title:'c',sub:'d'}],0,()=>{},()=>{},()=>{},{fitted:true,calm:()=>true})
 assert.equal(calmRoot.classList.contains('lr-arrive'),false)

 const stormRoot=element(()=>makeCtx(false))
 env2.roomView(stormRoot,0,'test',[{at:[100,100],flat:[100,100],title:'a',sub:'b'},{at:[200,100],flat:[200,100],title:'c',sub:'d'}],0,()=>{},()=>{},()=>{},{fitted:true})
 // Render 3 storm frames
 drawFn(1000);const gradsAfter1=spriteGrads
 drawFn(1200);drawFn(1400)
 assert.equal(mainGrads,0,'expected 0 radial gradients on main air canvas when sprite cache is active')
 assert(drawImages>0,'expected cached halo sprites drawn via drawImage')
 assert.equal(spriteGrads,gradsAfter1,'expected halo sprites to be reused across frames')
 // 3 frames x (3 rain buckets + 2 splash buckets) = 15 stroke calls total (vs ~1600 unbatched!)
 assert(strokes>0&&strokes<=15,'expected batched rain strokes (<=15 for 3 storm frames), got '+strokes)
}
// Calm holds a still frame but must keep looking: covers and painted signs arrive after the first frame.
{
 let drawFn=null,timer=null,liveCalls=0
 const env3={
  document:{createElement:()=>element(),addEventListener(){}},
  window:{innerWidth:1920,innerHeight:1080,addEventListener(){}},
  WORLD:{mode:()=>'night',weather:()=>'clear',town:'Pell Lake',stamp:()=>({day:'FRI 18 DEC',time:'9:00 PM',wx:'CLEAR'})},
  requestAnimationFrame(fn){drawFn=fn;return 1},
  cancelAnimationFrame(){},
  setInterval(){},clearTimeout(){timer=null},setTimeout(fn,ms){if(ms===1000)timer=fn;return 7}
 }
 vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/room.js','utf8'),env3)
 const root=element(()=>({clearRect(){},fillRect(){},beginPath(){},arc(){},fill(){}}))
 env3.roomView(root,0,'test',[{at:[100,100],flat:[100,100],title:'a',sub:'b'}],0,()=>{},()=>{},()=>{},{fitted:true,calm:()=>true,live:()=>{liveCalls++}})
 assert(drawFn,'calm room asks for a first frame')
 const first=drawFn;drawFn=null;first(1000)
 assert(timer,'calm room schedules another look after its still frame')
 timer();assert(drawFn,'and that look asks for a frame')
 drawFn(3000);assert(timer,'calm keeps looking, once a second')
}
console.log('All three rooms cycle in both directions, wake safely from rest, clamp edge pins, support arrival rhythm, sprite-cached halos, batched rain, keep calm rooms painting and handle Samsung Back + Backspace')

// The automatic cycle never wakes the HUD. A manual change holds the view
// until Down resumes rotation. The first OK after a long idle is wake-only.
{
 const b=env.roomBudget()
 let t=100
 for(let i=0;i<64;i++)b.sample(t+=145,65)
 assert.equal(b.tier,2)
 b.sample(t+=5000,65)
 for(let i=0;i<256;i++)b.sample(t+=67,65)
 assert.equal(b.tier,0)
 assert.equal(b.fps,15)
 let now=100000,draw,chosen=0,views=[]
 const root=element(()=>({clearRect(){}}))
 let sceneEnv={...env,Date:{now:()=>now},WORLD:{mode:()=>'day',weather:()=>'clear',stamp:()=>({})},
  window:{...env.window},neighbourhood:()=>function(t,c,p,l,z,rest,aim,v){views.push(v)},
  requestAnimationFrame(fn){draw=fn;return 1}}
 vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/room.js','utf8'),sceneEnv)
 const v=sceneEnv.roomView(root,0,'Lake',[{at:[1,1],flat:[1,1],title:'A'}],0,()=>chosen++,()=>{},()=>{},{fitted:true})
 v.key(40);draw(now)
 for(let i=1;i<=12;i++){v.key(39);draw(now+=110);assert.equal(views.pop(),i%12)}
 v.key(37);draw(now+=600000);assert.equal(views.pop(),11)
 assert(!root.classList.contains('lr-dissolve'))
 v.key(40);draw(now+=240000);assert(root.classList.contains('lr-dissolve'))
 timers.filter(t=>t.ms===800).pop().fn()
 draw(now+=820);assert.equal(views.pop(),0)
 v.key(13);assert.equal(chosen,0);assert(!root.classList.contains('lr-rest'))
 const prefs={}
 sceneEnv.localStorage={getItem:k=>prefs[k],setItem(k,x){prefs[k]=x}}
 v.key(38);assert(root.classList.contains('art-select'))
 v.key(39);v.key(40);v.key(37);v.key(13)
 assert.equal(JSON.parse(prefs['pell-art']).shot,11)
 draw(now+=800000);assert.equal(views.pop(),11)
 assert(!root.classList.contains('lr-dissolve'))
 v.key(27);v.key(38);v.key(39);v.key(27)
 assert(!root.classList.contains('art-select'))
 assert.equal(JSON.parse(prefs['pell-art']).mode,1)
}
