let X=.2,Y=1.88,Z=16.6,A=0,P=.041,mode='lot',aisle=1,slot=4,route=[],held={},holds=[],show=true,q=1,last=0,stamp=0,frames=0,elapsed=0,slow=0,idle=0,walking=0,summary='',peek=false;
const sizes=[640,960,1280],names=['Action','Comedy','After dark'],dust=Array.from({length:340},()=>[rand()*960,rand()*540,rand()]);
function resize(){cv.width=sizes[q];cv.height=sizes[q]*9/16;gl.viewport(0,0,cv.width,cv.height);$('quality').textContent='Q · '+cv.height+'p'}
function pose(){let row=Math.floor(slot/12),x=racks[aisle]+(slot%12-5.5)*.243;return [x,1.498-row*.389,-3.63,0,0]}
function approach(n){aisle=(n+3)%3;slot=5;mode='shelf';route=[[racks[aisle],1.49,-2.07,0,-.21]]}
function enter(){mode='shelf';aisle=1;slot=5;route=[[-5,1.57,2.7,0,-.03],[-5,1.54,-1.3,0,-.135],[-5,1.49,-2.07,0,-.21]]}
function home(){route=[];X=.2;Z=16.6;Y=1.88;A=0;P=.041;mode='lot';venue=0;held={};peek=false}
function selected(){return pick(aisle,slot)}
function button(k,s){return '<button data-k="'+k+'">'+s+'</button>'}
function update(){
 idle=performance.now();$('app').className='';$('loc').textContent=Z>=0?'THE STRIP':'FRIDAY NIGHT VIDEO';$('rain').textContent='W · '+['RAIN','CLEAR','SNOW'][weather];$('mute').textContent=ctx&&!muted?'M · SOUND ON':'M · SOUND OFF';
 let m=mode,k='',p='',i=selected(),a=movies[i],saved=holds.indexOf(i)>=0;
 if(m==='lot'){p=venue?'Saturday Night Karaoke · Exterior':'Friday Night Video';k=button('l','◀')+button('ok',venue?'OK · Approach bar':'OK · Walk inside')+button('r','▶')+button('u','↑ Free walk')}
 if(m==='free'){p=Z<0?'Browse '+names[aisle]:X>2&&Z<5?'Karaoke · Exterior only':'Walk to Friday Night Video';k=button('l','← Turn')+button('u','↑ Walk')+button('d','↓ Reverse')+button('r','Turn →')+button('ok','OK · Guide me')+button('back','Back · Strip')}
 if(m==='shelf'){p=names[aisle];k=button('l','◀ Previous aisle')+button('ok','OK · Browse tapes')+button('r','Next aisle ▶')+button('u','↑ Free walk')+button('back','Back · Exit')}
 if(m==='browse'||m==='case'){p=m==='case'?(saved?'On hold':'Hold this tape'):a[1]+' <b>· '+a[2]+'</b>';k=button('l','◀')+button('r','▶')+(m==='browse'?button('u','▲')+button('d','▼'):'')+button('ok',m==='case'?(saved?'OK · Release':'OK · Hold'):'OK · Pick up')+button('back','Back')}
 if(route.length&&m==='shelf'&&Z>0)p='Friday Night Video';
 $('prompt').innerHTML=button('ok',p);$('keys').innerHTML=k;$('tape').style.display=m==='case'?'flex':'none';
 if(m==='case')$('tape').innerHTML='<img src="'+covers[i]+'"><div><em>/// FRIDAY NIGHT VIDEO</em><h1>'+a[1]+'</h1>'+a[2]+' · '+a[3].join(' / ')+' · '+a[4]+' min<p>'+a[7]+'</p><p>Dir. '+a[5]+'</p><span id="status">'+(saved?'ON HOLD':'IN STOCK')+'</span></div>';
 mix()
}
function action(k,repeat){
 if(!k)return;if(k==='ok'||k==='back')held={};if(k==='m'){if(ctx)muted=!muted;startSound()}else startSound();
 if(k==='q'){q=(q+1)%3;resize()}else if(k==='i'){show=!show;$('perf').textContent=show?'Measuring…':''}else if(k==='w')weather=(weather+1)%3;
 else if(k==='f'){if(document.fullscreenElement)document.exitFullscreen();else if($('app').requestFullscreen)$('app').requestFullscreen()}
 else if(k==='back'){
 if(mode==='case')mode='browse';else if(mode==='browse')approach(aisle);
 else if(mode==='shelf'&&Z<0&&!route.length){mode='lot';route=[[-5,1.55,-2.62,0,-.1],[-5,1.6,2,0,0],[.2,1.88,16.6,0,.041]]}
 else if(mode==='lot'&&!route.length&&window.tizen){try{tizen.application.getCurrentApplication().exit()}catch(e){home()}}
 else home()
 }else if(route.length){if(mode==='browse'||mode==='case'||(mode==='shelf'&&Z< -1.5)){[X,Y,Z,A,P]=route[route.length-1];route=[];return action(k,repeat)}return}
 else if(k==='ok'){
 if(mode==='lot'){if(!venue)enter();else{route=[[7,1.6,4.4,0,.14]];mode='free'}}
 else if(mode==='free'){if(Z>=0){home();enter()}else{X=racks[aisle];Z=-2.72;A=0;approach(aisle)}}
 else if(mode==='shelf'){mode='browse';route=[pose()]}
 else if(mode==='browse')mode='case';
 else {let i=selected(),j=holds.indexOf(i);if(j<0)holds.push(i);else holds.splice(j,1);cue('stamp')}
 }else if(mode==='browse'||mode==='case'){
 slot=(slot+({l:-1,r:1,u:-12,d:12}[k]||0)+48)%48;route=[pose()];cue('tap')
 }else if((mode==='lot'||mode==='shelf')&&(k==='l'||k==='r')){
 if(mode==='lot'){venue=1-venue;route=[[venue?3:-2,1.65,13.5,venue?.17:-.17,.041]]}else approach(aisle+(k==='r'?1:-1));cue('tap')
 }else {mode='free';held[k]=performance.now()+330}
 update()
}
let map={37:'l',38:'u',39:'r',40:'d',13:'ok',32:'ok',8:'back',27:'back',10009:'back',77:'m',81:'q',73:'i',87:'w',70:'f',403:'q',404:'w',405:'m',406:'i',457:'i'};
const remoteNames={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',Enter:'ok',Escape:'back',Backspace:'back',Back:'back',GoBack:'back',Return:'back',BrowserBack:'back'};
let lastInput='Ready',lastMove=0;
function remote(e){
 let k=map[e.keyCode]||remoteNames[e.key];
 if(!k)return;
 e.preventDefault();e.stopPropagation();
 let now=performance.now(),dir=['l','r','u','d'].indexOf(k)>=0;
 lastInput=(e.key||k)+' '+(e.keyCode||'')+' '+(e.type==='keyup'?'UP':e.repeat?'REPEAT':'DOWN');
 if(e.type==='keyup'){delete held[k];return}
 if(dir&&mode==='free'&&!route.length){held[k]=now+2200;idle=now;$('app').className='';return}
 if(e.repeat&&(mode!=='browse'||!dir||now-lastMove<120))return;
 lastMove=now;
 action(k,e.repeat);
 if(dir&&mode==='free'&&!route.length)held[k]=now+2200;
}
window.addEventListener('keydown',remote,true);
window.addEventListener('keyup',remote,true);
document.onclick=e=>{let k=e.target.dataset.k||({info:'i',quality:'q',mute:'m',rain:'w'})[e.target.id];if(k)action(k);else if(e.target.id==='veil')action('ok')};
window.onblur=()=>held={};document.onvisibilitychange=()=>{held={};if(ctx)document.hidden?ctx.suspend():ctx.resume()};
try{['ColorF0Red','ColorF1Green','ColorF2Yellow','ColorF3Blue','Info'].forEach(k=>tizen.tvinputdevice.registerKey(k))}catch(e){}
function safe(x,z){
 if(z>18||z< -11||x< -12.6||x>12.6)return false;
 if(z<.36&&(x>1.16||x< -11.16))return false;
 if(Math.abs(z)<.36&&Math.abs(x+5)>.62)return false;
 if(x>-.51&&z<-.03&&z> -2.95)return false;
 if(z>1.73&&z<6.46&&Math.abs(x+9)<1.34)return false;
 if(z> -5.59&&z< -4.14&&racks.some(r=>Math.abs(x-r)<1.77))return false;
 return true
}
function step(dt,now){
 let old=scene;
 if(route.length){let a=route[0],d=Math.hypot(a[0]-X,a[1]-Y,a[2]-Z),t=Math.min(1,dt*(mode==='browse'||mode==='case'?10:4.5)/Math.max(.001,d),dt*8+.8);if(d<.05)t=1;
 X+=(a[0]-X)*t;Y+=(a[1]-Y)*t;Z+=(a[2]-Z)*t;A+=(a[3]-A)*t;P+=(a[4]-P)*t;if(t===1){route.shift();if(!route.length)update()}
 }else if(mode==='free'){
 let h=k=>+(held[k]>now);A+=(h('r')-h('l'))*dt*1.68;let dist=(h('u')-h('d'))*dt*3.75;
 let x=X+Math.sin(A)*dist,z=Z-Math.cos(A)*dist;if(safe(x,Z))X=x;if(safe(X,z))Z=z;walking+=Math.abs(dist);Y=1.55+Math.sin(walking*6)*.023;P+=( (Z<0?-.115:.015)-P)*dt*5;
 let n=Math.max(0,Math.min(2,Math.round((X+9)/4)));if(n!==aisle||dist||h('l')||h('r')){aisle=n;if(now-idle>200)update()}
 }
 if(ctx&&typeof spatial!=='undefined'&&spatial){let angle=Math.atan2(7-X,Z)-A;spatial.pan.setTargetAtTime(.73*Math.sin(angle),ctx.currentTime,.12);filter.frequency.setTargetAtTime(Z<0?1800:400+2100/(1+Math.hypot(7-X,Z)*.35),ctx.currentTime,.22)}
 scene=Z<0?1:0;if(old!==scene){cue('door');update()}
 if(now-idle>6500&&!route.length&&mode!=='case'&&mode!=='browse')$('app').className='idle'
}
function project(x,y,z){
 let u=x-X,v=y-Y,w=z-Z,d=u*Math.sin(A)-w*Math.cos(A),l=d*Math.cos(P)+v*Math.sin(P);
 return [480+556.8*(u*Math.cos(A)+w*Math.sin(A))/l,270-556.8*(v*Math.cos(P)-d*Math.sin(P))/l,l]
}
function effects(t){
 fx.clearRect(0,0,960,540);
 if(!scene){
 fx.globalCompositeOperation='lighter';
 for(let [x,y,z,r,c] of halos){let [u,v,d]=project(x,y,z);if(d<.45||u<0||u>960)continue;let s=Math.min(180,r*556/d),a=fx.createRadialGradient(u,v,0,u,v,s);a.addColorStop(0,'rgba('+c.map(n=>Math.min(255,Math.floor(n*220))).join(',')+',.19)');a.addColorStop(1,'rgba(50,30,20,0)');fx.fillStyle=a;fx.fillRect(u-s,v-s,2*s,2*s)}
 fx.globalCompositeOperation='source-over';
 if(weather!==1){fx.fillStyle=fx.strokeStyle='rgba(213,226,250,.32)';fx.lineWidth=.64;fx.beginPath();for(let [x,y,k] of dust){let u=(x+t*(weather?8:34)+k*12*Math.sin(t+k*6))%960,v=(y+t*(weather?24:302)*(.5+k))%540;if(weather)fx.fillRect(u,v,1+k*1.7,1+k*1.7);else{fx.moveTo(u,v);fx.lineTo(u+1,v+4+k*8)}}fx.stroke()}
 }
 if(mode==='browse'&&!route.length){let w=131,h=192;fx.strokeStyle='#ffdb63';fx.lineWidth=3;fx.strokeRect(480-w/2,270-h/2,w,h)}
}
function frame(now){
 requestAnimationFrame(frame);if(now-last<30)return;let dt=Math.min(.08,(now-last)/1000);if(last&&now-last>50)slow++;last=now;step(dt,now);draw();effects(now*.001);frames++;
 if(now-stamp>=1500){if(show)$('perf').textContent=Math.round(frames*1000/(now-stamp))+' FPS  ·  '+cv.width+' × '+cv.height+'  ·  '+slow+' slow frames  ·  '+lastInput;frames=slow=0;stamp=now}
}
resize();update()
