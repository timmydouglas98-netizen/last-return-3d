// Original score: Last Return. All times follow one tape transport across scenes.
let spatial,ctx,master,room,rainBus,band,pad,filter,echo,noise,muted=false,beat=0,next;
function wire(a,b){a.connect(b);return a}
function gain(level,out){let a=ctx.createGain();a.gain.value=level;return wire(a,out)}
function eq(type,f,q,out){let a=ctx.createBiquadFilter();a.type=type;a.frequency.value=f;a.Q.value=q;return wire(a,out)}
function tone(f,t,d,v,out,type='sine',attack=.008,end=0,pan=0){
 let a=ctx.createOscillator(),p=ctx.createStereoPanner(),g=gain(0,p);p.pan.value=pan;wire(p,out);a.type=type;a.frequency.setValueAtTime(f,t);if(end)a.frequency.exponentialRampToValueAtTime(end,t+d);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+d);wire(a,g);a.start(t);a.stop(t+d+.02)
}
function hiss(f,q,t,d,v,out,attack=.003,pan=0,loop=false){
 let a=ctx.createBufferSource(),p=wire(ctx.createStereoPanner(),out),g=gain(0,p);p.pan.value=pan;a.buffer=noise;a.loop=true;wire(a,eq('bandpass',f,q,g));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+attack);a.start(t,Math.random()*2);
 if(!loop){g.gain.exponentialRampToValueAtTime(.00001,t+d);a.stop(t+d)}return p
}
function startSound(){
 if(ctx){ctx.resume();return}
 ctx=new (window.AudioContext||window.webkitAudioContext)();let comp=wire(ctx.createDynamicsCompressor(),ctx.destination);master=gain(0,comp);
 noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);for(let c=0;c<2;c++){let a=noise.getChannelData(c);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 let ir=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate),rev=wire(ctx.createConvolver(),gain(.36,master));
 for(let c=0;c<2;c++){let a=ir.getChannelData(c);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*.53))}
 rev.buffer=ir;room=gain(.72,master);wire(room,rev);echo=wire(ctx.createDelay(),room);echo.delayTime.value=.625;wire(echo,gain(.29,echo));
 spatial=wire(ctx.createStereoPanner(),room);filter=eq('lowpass',950,.45,spatial);band=gain(.6,filter);pad=gain(.7,room);rainBus=gain(.7,master);
 let t=ctx.currentTime;hiss(900,.48,t,0,.048,rainBus,.9,0,true);hiss(4700,.8,t,0,.019,rainBus,1,0,true);hiss(122,.7,t,0,.09,room,1,0,true);
 next=t+.06;mix();schedule();setInterval(schedule,80)
}
function mix(){
 if(!ctx)return;let t=ctx.currentTime;
 for(let [p,n] of [[master.gain,muted?0:.74],[rainBus.gain,(weather===0?1:weather===1?.06:.22)*(scene?.14:1)],[filter.frequency,scene===2?6400:scene?2150:venue?1100:490],[band.gain,scene===2?1:scene?.52:venue?.63:.28],[pad.gain,scene===2?.45:.85]])p.setTargetAtTime(n,t,p===master.gain?.09:.42)
}
let hz=n=>440*Math.pow(2,(n-69)/12);
function schedule(){
 let now=ctx.currentTime;if(next<now-.25)next=now+.02;
 while(next<now+.25){
 let t=next,i=beat%16,b=Math.floor(beat/16)%8,ch=[[38,57,60,64,65],[34,53,57,60,64],[41,57,60,64,67],[36,55,58,62,64],[38,53,57,60,64],[34,53,57,60,62],[31,53,57,58,62],[33,55,58,61,64]][b];
 if(!i){ch.slice(1).forEach((n,k)=>{for(let j of [-1,1])tone(hz(n)+j*.55,t+.035*k,7,.033,pad,'sine',.78,hz(n)+j*.21,j*.55)});
 tone(hz(ch[0]),t,5,.105,pad,'sine',.18)}
 if([0,6,10].includes(i))tone(132,t,.43,.26,band,'sine',.006,32);
 if(i===4||i===12){hiss(1740,.72,t,.31,.16,band);tone(186,t,.17,.075,band,'triangle',.002,121)}
 if(i%2===0||i===15)hiss(7100,1,t+(i%2?.033:0),i===14?.21:.085,i%4?.058:.024,band,.002,.31);
 if([0,7,10].includes(i))tone(hz(ch[0]+(i===7?12:0)),t,1.32,.17,band,'triangle',.03);
 if([2,9,14].includes(i))ch.slice(1).forEach((n,k)=>tone(hz(n),t+.013*k,1.42,.047,band,'sine',.017));
 let m=[[0,76,74,69],[72,0,69,0],[67,69,0,72],[0,0,0,0],[76,77,76,72],[69,0,65,0],[67,70,69,65],[64,0,61,0]][b][[0,5,8,11].indexOf(i)];
 if(m){tone(hz(m-1),t,2.9,.056,room,'sine',.18,hz(m+1),-.24);tone(hz(m),t,2.3,.044,echo,'sine',.11,0,.35)}
 next+=60/72/4;beat++
 }}
function cue(kind){
 if(!ctx)return;let t=ctx.currentTime;
 if(kind==='door'){hiss(410,.7,t,.43,.22,master);[1318,988].forEach((f,i)=>{tone(f,t+.17*i,1.56,.064,room);tone(f*2.01,t+.17*i,.62,.014,room)})}
 else if(kind==='car'){let p=hiss(485,.53,t,6,.19,rainBus,2.6,-.95);p.pan.linearRampToValueAtTime(.95,t+4.2);tone(92,t,5,.048,rainBus,'triangle',2.1,55)}
 else if(kind==='stamp'){hiss(620,.7,t,.2,.4,room);tone(114,t,.23,.24,room,'sine',.002,48);hiss(2500,1,t+.1,.12,.08,master)}
 else{hiss(1150,1,t,.12,.085,master);tone(345,t,.062,.057,room,'sine',.002,165)}
}
