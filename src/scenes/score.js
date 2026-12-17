// Original score: Last Return. One tape plays under the whole strip: the street hears it open-air, the video store
// hears it through the wall, the bar hears it on its own speakers. The beat is counted from the wall clock, so when
// you cross the street (a page reload) the song carries on from where it was instead of starting again.
// Late at night it thins out: by 1am the drums have gone home and only the pads and the tune are left.
var SCORE=(function(){
 var ctx=null,master,room,rainBus,band,pad,filter,echo,noise,beat=0,next=0,timer=null,suspendTimer=null,synced=false,ringNodes=[];
 var S={scene:0,door:0,wet:false,level:'on',hush:false};
 var STEP=60/72/4;
 function shouldRun(){return S.level!=='off'&&!S.hush&&!document.hidden}
 function stopTimer(){if(timer){clearInterval(timer);timer=null}synced=false}
 function startTimer(){clearTimeout(suspendTimer);suspendTimer=null;if(!timer)timer=setInterval(schedule,80);schedule()}
 function resync(){
  if(!ctx||ctx.state!=='running')return;
  var now=ctx.currentTime,pos=Date.now()/1000/STEP;
  beat=Math.ceil(pos);next=now+(beat-pos)*STEP+.05;synced=true;
  if(beat%16)padChord(now+.05,chord(),.6);
 }
 function runResume(){
  if(!ctx)return;
  try{
   var p=ctx.resume();
   if(p&&typeof p.then==='function')p.then(function(){if(shouldRun()){synced=false;startTimer();mix()}},function(){});
   else if(shouldRun()){synced=false;startTimer();mix()}
  }catch(e){}
 }
 function runSuspend(){
  if(!ctx)return;
  try{
   var p=ctx.suspend();
   if(p&&typeof p.catch==='function')p.catch(function(){});
  }catch(e){}
 }
 function syncPower(){
  if(!ctx)return;
  if(shouldRun()){
   clearTimeout(suspendTimer);suspendTimer=null;
   if(ctx.state==='suspended')runResume();
   else{startTimer();mix()}
  }else{
   mix();
   if(!suspendTimer){
    suspendTimer=setTimeout(function(){
     suspendTimer=null;
     if(!shouldRun()){stopTimer();runSuspend()}
    },300);
   }
  }
 }
 function wire(a,b){a.connect(b);return a}
 function gain(level,out){var a=ctx.createGain();a.gain.value=level;return wire(a,out)}
 function eq(type,f,q,out){var a=ctx.createBiquadFilter();a.type=type;a.frequency.value=f;a.Q.value=q;return wire(a,out)}
 function panner(out){var p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();wire(p,out);return p}
 function tone(f,t,d,v,out,type,attack,end,pan){
  type=type||'sine';attack=attack||.008;
  var a=ctx.createOscillator(),p=panner(out),g=gain(0,p);if(p.pan)p.pan.value=pan||0;a.type=type;a.frequency.setValueAtTime(f,t);if(end)a.frequency.exponentialRampToValueAtTime(end,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+d);wire(a,g);a.start(t);a.stop(t+d+.02)
 }
 function hiss(f,q,t,d,v,out,attack,pan,loop){
  var a=ctx.createBufferSource(),p=panner(out),g=gain(0,p);if(p.pan)p.pan.value=pan||0;a.buffer=noise;a.loop=true;wire(a,eq('bandpass',f,q,g));
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(attack||.003));a.start(t,Math.random()*2);
  if(!loop){g.gain.exponentialRampToValueAtTime(.00001,t+d);a.stop(t+d)}return p
 }
 function start(){
  if(!shouldRun()){if(ctx)syncPower();return}
  if(ctx){syncPower();return}
  var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{ctx=new AC()}catch(e){return}
  var comp=wire(ctx.createDynamicsCompressor(),ctx.destination);master=gain(0,comp);
  noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);for(var c=0;c<2;c++){var a=noise.getChannelData(c);for(var i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  var ir=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate),rev=wire(ctx.createConvolver(),gain(.36,master));
  for(c=0;c<2;c++){a=ir.getChannelData(c);for(i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*.53))}
  rev.buffer=ir;room=gain(.72,master);wire(room,rev);echo=wire(ctx.createDelay(),room);echo.delayTime.value=.625;wire(echo,gain(.29,echo));
  filter=eq('lowpass',950,.45,room);band=gain(.6,filter);pad=gain(.7,room);rainBus=gain(.7,master);
  var t=ctx.currentTime;hiss(900,.48,t,0,.048,rainBus,.9,0,true);hiss(4700,.8,t,0,.019,rainBus,1,0,true);hiss(122,.7,t,0,.09,room,1,0,true);
  // join the tape where the wall clock says it is once the AudioContext is running
  mix();
  if(ctx.state==='running')startTimer();
  else runResume();
  if(document.addEventListener)document.addEventListener('visibilitychange',syncPower);
 }
 function hour(){return new Date().getHours()}
 function lateness(){var h=hour();return h>=1&&h<5?2:h>=22||h<1?1:0} // 0 evening, 1 late, 2 small hours
 function mix(){
  if(!ctx)return;var t=ctx.currentTime,sc=S.scene,late=lateness();
  var lvl=!shouldRun()?0:S.level==='quiet'?.32:sc===1?.42:sc===2?.6:.74;
  var streetDrums=S.door===1?.63:S.door===2?.22:.28;
  var streetFreq=S.door===1?1100:S.door===2?420:490;
  var drums=(sc===2?1:sc?.52:streetDrums)*(late===2?0:late===1?.55:1);
  var set=[[master.gain,lvl],[rainBus.gain,(S.wet?1:.08)*(sc?.14:1)],[filter.frequency,sc===2?6400:sc?2150:streetFreq],[band.gain,drums],[pad.gain,(sc===2?.45:.85)*(late===2?1.15:1)]];
  for(var i=0;i<set.length;i++)set[i][0].setTargetAtTime(set[i][1],t,set[i][0]===master.gain?.09:.42)
 }
 function hz(n){return 440*Math.pow(2,(n-69)/12)}
 var CHORDS=[
  [41,57,60,64,67],[34,53,57,60,64],[41,57,60,64,67],[36,55,58,62,64],
  [38,53,57,60,64],[34,53,57,60,62],[31,53,57,58,62],[36,55,58,62,65],
  [38,53,57,60,64],[34,53,57,58,62],[31,53,57,58,62],[36,55,58,62,65],
  [41,53,57,60,64],[33,55,57,60,64],[34,53,57,58,62],[36,55,58,62,65]
 ];
 var TUNE=[
  [0,76,74,69],[72,0,69,0],[67,69,0,72],[0,0,0,0],
  [76,77,76,72],[69,0,65,0],[67,70,69,65],[64,0,62,0],
  [0,0,0,0],[69,0,65,0],[0,0,0,0],[67,0,65,62],
  [64,0,0,0],[0,0,0,0],[72,69,0,65],[0,0,0,0]
 ];
 function chord(){return CHORDS[Math.floor(beat/16)%16]}
 function padChord(t,ch,v){
  var wow=1+.0011*Math.sin(t*1.15),wowEnd=1+.0011*Math.sin((t+7)*1.15);
  ch.slice(1).forEach(function(n,k){var f=hz(n);[-1,1].forEach(function(j){tone((f+j*.55)*wow,t+.035*k,7,.033*v,pad,'sine',.78,(f+j*.21)*wowEnd,j*.55)})});
  tone(hz(ch[0])*wow,t,5,.105*v,pad,'sine',.18,hz(ch[0])*wowEnd);
 }
 function schedule(){
  if(!ctx||ctx.state!=='running'){synced=false;return}
  if(!synced)resync();
  var now=ctx.currentTime;if(next<now-.25){var pos=Date.now()/1000/STEP;beat=Math.ceil(pos);next=now+(beat-pos)*STEP+.02}
  while(next<now+.25){
   var t=next,i=beat%16,b=Math.floor(beat/16)%16,ch=CHORDS[b];
   if(!i)padChord(t,ch,1);
   if([0,6,10].indexOf(i)>=0)tone(132,t,.43,.26,band,'sine',.006,32);
   if(i===4||i===12){hiss(1740,.72,t,.31,.16,band);tone(186,t,.17,.075,band,'triangle',.002,121)}
   if(i%2===0||i===15)hiss(7100,1,t+(i%2?.033:0),i===14?.21:.085,i%4?.058:.024,band,.002,.31);
   if([0,7,10].indexOf(i)>=0)tone(hz(ch[0]+(i===7?12:0)),t,1.32,.17,band,'triangle',.03);
   if([2,9,14].indexOf(i)>=0)ch.slice(1).forEach(function(n,k){tone(hz(n),t+.013*k,1.42,.047,band,'sine',.017)});
   var m=TUNE[b][[0,5,8,11].indexOf(i)];
   // on a night when something's slightly off, the tune drifts a little flat
   var ratio=typeof WORLD==='object'&&WORLD.odd('song')?.986:1;
   if(m){var f=hz(m)*ratio;tone(f-.65,t,2.9,.056,room,'sine',.18,f+.65,-.24);tone(f,t,2.3,.044,echo,'sine',.11,0,.35)}
   next+=STEP;beat++
  }
 }
 function stopCue(kind){
  if(kind&&kind!=='ring')return;
  if(!ctx)return;
  var t=ctx.currentTime;
  for(var i=0;i<ringNodes.length;i++){
   var r=ringNodes[i];
   try{r.g.gain.cancelScheduledValues(t);r.g.gain.setTargetAtTime(0,t,.015);r.o.stop(t+.06)}catch(e){}
  }
  ringNodes=[];
 }
 function ringBurst(f,t0){
  var o=ctx.createOscillator(),g=gain(0,room);
  o.type='sine';o.frequency.setValueAtTime(f,t0);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.045,t0+.02);
  g.gain.setValueAtTime(.045,t0+1.12);g.gain.linearRampToValueAtTime(.00001,t0+1.2);
  wire(o,g);o.start(t0);o.stop(t0+1.22);
  ringNodes.push({o:o,g:g});
 }
 function cue(kind){
  if(!ctx||!shouldRun()||ctx.state!=='running')return;var t=ctx.currentTime;
  if(kind==='door'){hiss(410,.7,t,.43,.22,master);[1318,988].forEach(function(f,i){tone(f,t+.17*i,1.56,.064,room);tone(f*2.01,t+.17*i,.62,.014,room)})}
  else if(kind==='car'){var p=hiss(485,.53,t,6,.19,rainBus,2.6,-.95);if(p.pan)p.pan.linearRampToValueAtTime(.95,t+4.2);tone(92,t,5,.048,rainBus,'triangle',2.1,55)}
  else if(kind==='ring'){stopCue('ring');for(var k=0;k<2;k++){ringBurst(440,t+k*3.2);ringBurst(480,t+k*3.2)}}
  else if(kind==='cursor'){tone(620,t,.035,.038,room,'sine',.002,380)}
  else if(kind==='confirm'){tone(523,t,.09,.048,room,'sine',.003);tone(784,t+.045,.16,.042,room,'sine',.005)}
  else if(kind==='cancel'){tone(210,t,.11,.055,room,'sine',.003,115)}
  else if(kind==='paper'){hiss(1850,1.1,t,.14,.065,room,.018)}
  else if(kind==='thunder'){
   var th=ctx.createBufferSource(),tg=gain(0,rainBus);th.buffer=noise;th.loop=true;
   wire(th,eq('lowpass',140,.7,tg));
   tg.gain.setValueAtTime(0,t);tg.gain.linearRampToValueAtTime(.22,t+.45);tg.gain.exponentialRampToValueAtTime(.00001,t+3.2);
   th.start(t,Math.random()*2);th.stop(t+3.25);
   tone(48,t,3.2,.14,rainBus,'triangle',.35,34);
  }
  else if(kind==='foghorn'){
   var lp=eq('lowpass',280,.7,room);
   tone(110,t,4.4,.032,lp,'sawtooth',.8,108.5,-.18);
   tone(165,t,4.4,.018,lp,'sine',.85,163,.18);
  }
  else if(kind==='radio'){
   var bp=eq('bandpass',900,2.2,room);
   hiss(1400,1.4,t,2.8,.012,bp,.25,.25);
   [57,60,64].forEach(function(n){tone(hz(n),t+.05,1.35,.025,bp,'triangle',.18,0,.22)});
   [53,57,62].forEach(function(n){tone(hz(n),t+1.35,1.45,.022,bp,'triangle',.18,0,.22)});
  }
  else{hiss(1150,1,t,.12,.085,master);tone(345,t,.062,.057,room,'sine',.002,165)}
 }
 // o: any of {scene: 0 street | 1 video store | 2 bar, door: which shop you're facing on the street, wet, level, hush}
 function set(o){for(var k in o)S[k]=o[k];if(shouldRun()){if(!ctx)start();else syncPower()}else syncPower()}
 return {start:start,set:set,cue:cue,stopCue:stopCue,mix:mix}
})();
