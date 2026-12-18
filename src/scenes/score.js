// Original score: Last Return. One tape plays under the whole strip: the street hears it open-air, the video store
// hears it through the wall, the bar hears it on its own speakers. The beat is counted from the wall clock, so when
// you cross the street (a change of room) the song carries on from where it was instead of starting again.
// Late at night it thins out: by 1am the drums have gone home and only the pads and the tune are left.
var SCORE=(function(){
 var ctx=null,master,room,rainBus,band,pad,filter,echo,noise,fogFilter,radioFilter,beat=0,next=0,timer=null,suspendTimer=null,synced=false,ringNodes=[],lastMixKey='';
 var S={scene:0,door:0,wet:false,level:'on',hush:false};
 var STEP=60/72/4;
 var station=true;
 try{station=localStorage.getItem('pell-kplk')!=='off'}catch(e){}
 function toggle(){
  station=!station;try{localStorage.setItem('pell-kplk',station?'on':'off')}catch(e){}
  if(station)cue('radio');else cancelID();
  return station
 }
 // The radio takes a minute off between sets. Sound outside it stays local.
 function tuned(){return S.ambientMix===1||(!S.ambientMix&&station)}
 function airtime(n){return !speaking&&tuned()&&Math.floor(n/256)%4!==3}
 // Sparse, offset phrases share the existing noise buffer and room return.
 // Silence in one layer leaves space for the sounds further down the street.
 var vista=0,field=[],fieldNext=0,fieldVoice=null;
 // Two short, non-looping CC0 excerpts. Decode only the requested scene's
 // recording and let slow or unsupported TV decoders fall back to synthesis.
 function outsideSound(t){
  if(typeof FIELD_AUDIO==='undefined'||!ctx||!shouldRun()||(vista===4||vista===14||vista===15)||(vista===5||vista===16)||t<fieldNext)return;
  var id=vista===6||vista===10||S.wet?1:0,owner=ctx,shot=vista;
  fieldNext=t+14+Math.random()*32;
  function play(buffer){
   if(ctx!==owner||vista!==shot||!shouldRun()||(vista===4||vista===14||vista===15)||(vista===5||vista===16)||fieldVoice)return;
   var a=ctx.createBufferSource(),pan=panner(room);
   fieldVoice=a;a.buffer=buffer;a.playbackRate.value=.89+Math.random()*.18;
   if(pan.pan)pan.pan.value=Math.random()*.82-.41;
   wire(a,gain(id?.18:.15,pan));
   a.onended=function(){if(fieldVoice===a)fieldVoice=null};
   a.start(Math.max(t,ctx.currentTime));
  }
  if(field[id]){play(field[id]);return}
  try{
   var raw=atob(FIELD_AUDIO[id]),bytes=new Uint8Array(raw.length);
   for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   var p=ctx.decodeAudioData(bytes.buffer,function(b){if(ctx===owner){field[id]=b;play(b)}},function(){});
   if(p&&p.catch)p.catch(function(){})
  }catch(ignore){}
 }
 function foley(t,n){
  if(n%16)return;
  outsideSound(t);
  // Environmental cues slip against the radio beat.
  t+=Math.random()*.71;
  if(vista===9&&n%64===0){
   tone(74,t,9,.033,room,'sine',1.3,69,-.51);
   for(var u=0;u<4;u++)hiss(142,1.2,t+u*1.14,.71,.048,room,.18,-.49)
  }
  if(vista!==4&&vista!==5&&!S.scene&&n%1328===0){
   [164,219,277].forEach(function(f){tone(f,t,5.5,.009,room,'sine',1.6,f*.989,-.72)})
  }
  var b=Math.floor(n/16),q=b%17,h=hour(),inside=S.scene===1||(vista===4||vista===14||vista===15),bar=S.scene===2||(vista===5||vista===16);
  if(bar){
   if(q===0||q===9){
    tone(188,t,.14,.039,room,'triangle',.003,84,.57);
    [1480,2338,1723].forEach(function(f,i){tone(f,t+.08+i*.113,.45,.017,room,'sine',.002,f*.985,.52)})
   }
   if(q===4||q===14){
    hiss(423,3.8,t,3.3,.046,room,.42,-.57);hiss(849,3,t+.35,1.76,.021,room,.31,-.53)
   }
   if(q===11){hiss(243,1.6,t,.27,.056,room,.012,.13);tone(106,t+.16,.28,.031,room,'triangle',.013,65,.1)}
  }else if(inside){
   if(q===0){tone(63,t,13,.024,room,'sine',1.6,62,-.72);hiss(159,3,t,12,.055,room,1,-.72)}
   if(q===8||q===15){
    hiss(1450,1.2,t,.32,.041,room,.029,.47)
    tone(227,t+.24,.162,.046,room,'triangle',.004,93,.46)
    tone(121,t+.37,.093,.036,room,'triangle',.004,86,.42)
   }
   if(b%5===1)tone(118,t,12,.009,room,'sine',1,119,.18)
  }else{
   if(b%4===0)hiss(vista===6?630:342,.79,t,10,.053,room,3.1,b%8?.71:-.78)
   if(vista===6&&b%3===1){hiss(1200,1.5,t,2.4,.051,room,.76,-.36);hiss(640,.8,t+1,2,.042,room,.7,.4)}
   if(q===3&&vista!==6)tone(99,t,9,.013,room,'triangle',1.8,99.6,-.74)
   if(b%51===17&&h<23&&vista!==6)for(var k=0;k<2;k++){
    tone(302,t+k*.36,.23,.016,room,'triangle',.05,143,.72)
    hiss(486,2,t+k*.36,.24,.026,room,.034,.72)
   }
   if(q===6&&h<22&&typeof WORLD==='object'&&WORLD.season&&WORLD.season()!=='winter')
    for(var i=0;i<3;i++)tone(1570+i*154,t+i*.17,.21,.011,room,'sine',.025,1760+i*110,.55)
   if(tuned()&&q===13&&vista!==6&&h>=17)for(var j=0;j<3;j++)
    tone([294,349,330][j],t+j*.59,1.2,.021,filter,'triangle',.28,[298,345,327][j],.77)
  }
  if(S.wet&&b%3===0&&vista!==6)for(var r=0;r<3;r++)hiss(2700+r*688,3,t+r*.29,.126,.028,rainBus,.004,r*.56-.72)
 }
 function shouldRun(){return S.ambientMix!==3&&S.level!=='off'&&!S.hush&&!document.hidden}
 function stopTimer(){if(timer){clearInterval(timer);timer=null}synced=false}
 function startTimer(){clearTimeout(suspendTimer);suspendTimer=null;if(!timer)timer=setInterval(schedule,80);schedule()}
 function resync(){
  if(!ctx||ctx.state!=='running')return;
  var now=ctx.currentTime,pos=Date.now()/1000/STEP;
  beat=Math.ceil(pos);next=now+(beat-pos)*STEP+.05;synced=true;
  if(beat%16&&airtime(beat))padChord(now+.05,chord(),.6);
 }
 function runResume(){
  if(!ctx)return;
  try{
   var owner=ctx,p=ctx.resume();
   if(p&&typeof p.then==='function')p.then(function(){if(ctx===owner&&shouldRun()){synced=false;startTimer();mix()}},function(){});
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
  if(!shouldRun()){endBus();cancelID()}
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
  var ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.6),ctx.sampleRate),rev=wire(ctx.createConvolver(),gain(.36,master));
  for(c=0;c<2;c++){a=ir.getChannelData(c);for(i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*.53))}
  rev.buffer=ir;room=gain(.72,master);wire(room,rev);echo=wire(ctx.createDelay(),room);echo.delayTime.value=.625;wire(echo,gain(.29,echo));
  filter=eq('lowpass',950,.45,room);band=gain(.6,filter);pad=gain(.7,room);rainBus=gain(.7,master);
  fogFilter=eq('lowpass',280,.7,room);radioFilter=eq('bandpass',900,2.2,room);
  var t=ctx.currentTime;hiss(900,.48,t,0,.048,rainBus,.9,0,true);hiss(4700,.8,t,0,.019,rainBus,1,0,true);hiss(122,.7,t,0,.09,room,1,0,true);
  // join the tape where the wall clock says it is once the AudioContext is running
  mix();
  if(ctx.state==='running')startTimer();
  else runResume();
  if(document.addEventListener)document.addEventListener('visibilitychange',syncPower);
 }
 function hour(){return new Date().getHours()}
 function lateness(){var h=hour();return h>=1&&h<5?2:h>=22||h<1?1:0} // 0 evening, 1 late, 2 small hours
 function mix(force){
  if(!ctx)return;var t=ctx.currentTime,sc=S.scene||((vista===4||vista===14||vista===15)?1:(vista===5||vista===16)?2:0),late=lateness(),run=shouldRun();
  var key=[run?1:0,sc,S.door,S.wet?1:0,S.level,S.ambientMix,vista,late].join('|');
  if(!force&&key===lastMixKey)return;
  lastMixKey=key;
  var lvl=!run?0:S.level==='quiet'?.32:sc===1?.42:sc===2?.6:.74;
  var streetDrums=S.door===1?.63:S.door===2?.22:.28;
  var streetFreq=S.door===1?1100:S.door===2?420:490;
  var drums=(sc===2?1:sc?.52:streetDrums)*(late===2?0:late===1?.55:1);
  if(vista===6||vista===2){streetFreq=285;drums*=.16}
  if(vista===8){streetFreq=310;drums*=.19;lvl*=.61}
  if(S.ambientMix===1){streetFreq=2700;drums=.59}
  if(S.ambientMix===2)lvl*=.72;
  var set=[[master.gain,lvl],[rainBus.gain,(S.wet?1:.08)*(sc?.14:1)],[filter.frequency,sc===2?6400:sc?2150:streetFreq],[band.gain,drums],[pad.gain,(vista===6?.14:sc===2?.45:.85)*(late===2?1.15:1)]];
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
 // Recorded station IDs are decoded one at a time, only on the street.
 var speaking=null,voiceSerial=0,radioAt=0,bulletin=0;
 function showAt(hour){
  return hour<1?'late':hour<6?'overnight':hour<10?'morning':hour<12?'notices':
   hour<16?'lunch':hour<19?'drive':hour<22?'requests':'late'
 }
 function cancelID(){
  voiceSerial++;
  if(speaking){try{speaking.stop()}catch(ignore){}speaking=null}
 }
 function broadcast(now){
  if(typeof KPLK==='undefined'||S.scene||!tuned()||!S.presenter||!shouldRun()||speaking||now<radioAt)return;
  if(!radioAt){radioAt=now+4;return}
  var slot=bulletin++%4,key=showAt(hour()),owner=ctx,serial=++voiceSerial;
  if(slot===1){
   var sky=WORLD.weather();
   key=sky==='snow'?'snow':sky==='fog'?'mist':S.wet?'wet':sky==='clear'?'clear':'cloud'
  }else if(slot===2)key=hour()<18?'video':'bar';
  else if(slot===3)key='ident';
  radioAt=now+148+Math.random()*97;
  try{
   var raw=atob(KPLK[key]),bytes=new Uint8Array(raw.length);
   for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   var result=owner.decodeAudioData(bytes.buffer,function(buffer){
    if(owner!==ctx||serial!==voiceSerial||!shouldRun()||!tuned()||!S.presenter)return;
    var src=ctx.createBufferSource(),start=ctx.currentTime+.42;
    speaking=src;src.buffer=buffer;
    var volume=S.ambientMix===1?.69:.44;
    wire(src,gain(volume,master));
    [392,523].forEach(function(f,j){tone(f,start-.36+j*.133,.26,.024,radioFilter,'sine')});
    src.onended=function(){if(src===speaking)speaking=null};
    src.start(start)
   },function(){});
   if(result&&result.catch)result.catch(function(){})
  }catch(ignore){}
 }
 var busVoices=[];
 function endBus(){
  busVoices.forEach(function(a){try{a.stop()}catch(ignore){}});busVoices=[];
 }
 function engine(t,length,from,to,pan){
  var a=ctx.createOscillator(),p=panner(master),g=gain(0,p);
  if(p.pan){p.pan.setValueAtTime(pan,t);p.pan.linearRampToValueAtTime(pan<0?-.22:.88,t+length)}
  a.type='triangle';a.frequency.setValueAtTime(from,t);a.frequency.linearRampToValueAtTime(to,t+length);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.102,t+length*.33);
  g.gain.linearRampToValueAtTime(0,t+length);
  wire(a,g);a.start(t);a.stop(t+length+.1);busVoices.push(a)
 }

 function schedule(){
  if(!ctx||ctx.state!=='running'){synced=false;return}
  if(!synced)resync();
  var now=ctx.currentTime;if(next<now-.25){var pos=Date.now()/1000/STEP;beat=Math.ceil(pos);next=now+(beat-pos)*STEP+.02}
  broadcast(now);
  while(next<now+.25){
   var t=next,i=beat%16,b=Math.floor(beat/16)%16,ch=CHORDS[b];
   foley(t,beat)
   if(!airtime(beat)){next+=STEP;beat++;continue}
   if(beat%1024===0)cue('radio')
   if(!i)padChord(t,ch,1);
   if([0,6,10].indexOf(i)>=0)tone(132,t,.43,.26,band,'sine',.006,32);
   if(i===4||i===12){hiss(1740,.72,t,.31,.16,band);tone(186,t,.17,.075,band,'triangle',.002,121)}
   if(i%2===0||i===15)hiss(7100,1,t+(i%2?.033:0),i===14?.21:.085,i%4?.058:.024,band,.002,.31);
   if([0,7,10].indexOf(i)>=0)tone(hz(ch[0]+(i===7?12:0)),t,1.32,.17,band,'triangle',.03);
   if([2,9,14].indexOf(i)>=0)ch.slice(1).forEach(function(n,k){tone(hz(n),t+.013*k,1.42,.047,band,'sine',.017)});
   var m=TUNE[b][[0,5,8,11].indexOf(i)];
   // on a night when something's slightly off, the tune drifts a little flat
   if(m&&typeof KPLK!=='undefined'&&hour()>=6&&hour()<16)m+=12;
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
  var o=ctx.createOscillator(),g=gain(0,room),rec={o:o,g:g};
  o.type='sine';o.frequency.setValueAtTime(f,t0);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.045,t0+.02);
  g.gain.setValueAtTime(.045,t0+1.12);g.gain.linearRampToValueAtTime(.00001,t0+1.2);
  o.onended=function(){var idx=ringNodes.indexOf(rec);if(idx>=0)ringNodes.splice(idx,1);try{g.disconnect()}catch(e){}};
  wire(o,g);o.start(t0);o.stop(t0+1.22);
  ringNodes.push(rec);
 }
 function cue(kind,arg){
  if(!ctx||!shouldRun()||ctx.state!=='running')return;var t=ctx.currentTime;
  if(kind==='boots'){
   for(var i=0;i<9;i++)hiss(460,1.23,t+i*.57,.24,.031,room,.021,-.74+i*.032)
  }else if(kind==='arrival'){endBus();engine(t,11,112,57,-.94)}
  else if(kind==='brake'){hiss(985,.78,t,2.17,.134,room,.18,-.18);engine(t,14,61,59,-.21)}
  else if(kind==='slide'){hiss(610,1.55,t,.82,.13,room,.083,.21);tone(113,t+.82,.25,.073,room,'triangle',.01,53,.21)}
  else if(kind==='fare'){tone(895,t,.43,.067,room);tone(1194,t+.13,.55,.051,room)}
  else if(kind==='depart'){engine(t,8,54,136,.06)}
  else if(kind==='door'){hiss(410,.7,t,.43,.22,master);[1318,988].forEach(function(f,i){tone(f,t+.17*i,1.56,.064,room);tone(f*2.01,t+.17*i,.62,.014,room)})}
  else if(kind==='car'){var sp=arg===-1?.95:-.95,p=hiss(485,.53,t,6,S.wet?.134:.076,room,2.6,sp);if(p.pan){p.pan.setValueAtTime(sp,t);p.pan.linearRampToValueAtTime(-sp,t+4.2)}tone(92,t,5,.037,room,'triangle',2.1,55)}
  else if(kind==='collar'){[1900,2550,1980,2600].forEach(function(f,i){tone(f,t+.19*i,.18,.013,room,'sine',.006,0,-.6+i*.1)})}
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
   tone(110,t,4.4,.032,fogFilter,'sawtooth',.8,108.5,-.18);
   tone(165,t,4.4,.018,fogFilter,'sine',.85,163,.18);
  }
  else if(kind==='radio'){
   hiss(1400,1.4,t,2.8,.012,radioFilter,.25,.25);
   [57,60,64].forEach(function(n){tone(hz(n),t+.05,1.35,.025,radioFilter,'triangle',.18,0,.22)});
   [53,57,62].forEach(function(n){tone(hz(n),t+1.35,1.45,.022,radioFilter,'triangle',.18,0,.22)});
  }
  else{hiss(1150,1,t,.12,.085,master);tone(345,t,.062,.057,room,'sine',.002,165)}
 }
 // o: any of {scene: 0 street | 1 video store | 2 bar, door: which shop you're facing on the street, wet, level, hush}
 function set(o){
  var changed=false;
  for(var k in o){if(S[k]!==o[k]){S[k]=o[k];changed=true}}
  var want=shouldRun();
  if(!want||!S.presenter||!tuned())cancelID();
  if(!want)endBus();
  if(!changed&&ctx&&((want&&ctx.state==='running'&&timer)||(!want&&ctx.state==='suspended'&&!timer))){mix();return}
  if(want){if(!ctx)start();else syncPower()}else syncPower();
 }
 function close(){
  cancelID();endBus();radioAt=0;
  field=[];fieldNext=0;fieldVoice=null;
  stopTimer();clearTimeout(suspendTimer);suspendTimer=null;stopCue('ring');
  if(document.removeEventListener)document.removeEventListener('visibilitychange',syncPower);
  if(ctx){try{var p=ctx.close();if(p&&typeof p.catch==='function')p.catch(function(){})}catch(e){}ctx=null}
  lastMixKey='';
 }
 return {view:function(i){
  if(i!==vista){endBus();fieldNext=0;if(fieldVoice){try{fieldVoice.stop()}catch(e){}fieldVoice=null}}
  vista=i;mix()
 },toggle:toggle,tuned:function(){return station},start:start,set:set,cue:cue,stopCue:stopCue,mix:mix,close:close}
})();
