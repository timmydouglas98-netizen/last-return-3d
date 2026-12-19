// A fixed-camera room. Every scene (the Strip, the video store, the bar) shares this input model and HUD.
// spots: [{ at:[x,y] where the pick sits on the 3D view, flat:[x,y] where it sits on the painted fallback,
//           title, sub (text or a function), pin (short name for the cursor tab), exit:true for the way out }]
// A pick is clickable at once, even when the HUD has faded.
// Use measured presentation intervals, including skipped animation callbacks.
// Ignore sleep and one-off venue switches. Recover more slowly than we shed work.
function roomBudget(){
 var n=0,sum=0,late=0,good=0,prior=0;
 return {tier:0,fps:0,mean:0,slow:0,frames:0,vertices:0,
  sample:function(ms,target,wasDirty){
   var gap=ms-prior;prior=ms;
   if(wasDirty||gap<=0||gap>1500||target<50)return;
   n++;sum+=gap;if(gap>target+36)late++;
   if(n<32)return;
   this.mean=Math.round(sum/n);this.fps=Math.round(1000*n/sum);
   this.slow=late;this.frames=n;
   if(late>=7){this.tier=Math.min(2,this.tier+1);good=0}
   else if(late<2){if(++good>=4){this.tier=Math.max(0,this.tier-1);good=0}}
   else good=0;
   try{if(document.documentElement)document.documentElement.classList.toggle('lr-low',this.tier>=1)}catch(e){}
   n=sum=late=0;
  }
 };
}
function roomView(root,scene,place,spots,start,choose,back,tick,opts){
 var current=start,timer,active=true,controls,buttons,busy=false,startZoom=0,holdZoom=false,holdTimer=null,live=null,msgUntil=0,rafId=0,dirty=true,g=null,lastStock=null,bgCleared=false,destroyed=false;
 var timeIv=0,worldIv=0,subIv=0,fitTimers=[];
 opts=opts||{};
 var hasWorld=typeof WORLD==='object'&&WORLD;
 root.classList.add('lr-room');
 if(!(opts.calm&&opts.calm())){
  root.classList.add('lr-arrive');
  setTimeout(function(){
   if(typeof requestAnimationFrame==='function')requestAnimationFrame(function(){root.classList.remove('lr-arrive')});
   else root.classList.remove('lr-arrive');
  },50);
 }
 root.innerHTML='<canvas class="lr-town" width="'+(opts.res||[640,360])[0]+'" height="'+(opts.res||[640,360])[1]+'"></canvas>'+
  '<canvas class="lr-air" width="800" height="450"></canvas><div class="lr-vignette"></div>'+
  '<div class="lr-hud"><div class="lr-place lr-win"><small></small><b></b></div>'+
  '<div class="lr-clock lr-win"><span class="d"></span><span class="t"></span><span class="w"></span></div>'+
  '<div class="lr-box lr-win"><div class="lr-label"></div><div class="lr-sub"></div><div class="lr-controls"></div></div></div>';
 var get=function(s){return root.querySelector(s)};
 function label(s){return typeof s==='function'?s():s}
 var cv=get('.lr-town');
 function placePins(){
  for(var i=0;i<spots.length;i++){
   var s=spots[i],p=live?s.at:s.flat;
   s.x=p[0];s.y=p[1];
   if(buttons&&buttons[i]){
    buttons[i].style.left=s.x+'px';buttons[i].style.top=s.y+'px';
    buttons[i].classList.toggle('lr-pin-l',s.x<240);
    buttons[i].classList.toggle('lr-pin-r',s.x>1680);
   }
  }
 }
 if(typeof neighbourhood==='function'){
  try{live=neighbourhood(cv,scene)}catch(e){console.warn(e)}
  cv.addEventListener('webglcontextlost',function(e){
   if(e&&e.preventDefault)e.preventDefault();
   if(live&&live.dispose){try{live.dispose()}catch(x){}}
   live=null;bgCleared=false;root.style.backgroundImage='';meter.vertices=0;
   cv.style.visibility='hidden';if(opts.lost)opts.lost();placePins();poke();
  });
  cv.addEventListener('webglcontextrestored',function(){
   if(destroyed)return;
   try{live=neighbourhood(cv,scene)}catch(e){live=null}
   if(live){
    if(live.mood)live.mood(mode,wx);
    if(lastStock&&live.stock)live.stock(lastStock,poke);
    cv.style.visibility='visible';
   }
   placePins();poke();
  });
 }
 // the 3D view and the painted fallback frame the room differently
 placePins();

 // ---- the world outside: light, weather, the clock ----
 var mode='sunset',wx='clear',dayStamp=null;
 function rebuildStreet(){
  if(scene||!live)return;
  if(live.dispose)live.dispose(true);
  try{live=neighbourhood(cv,scene)}catch(e){live=null}
  if(!live){root.style.backgroundImage='';cv.style.visibility='hidden';bgCleared=false}
  placePins()
 }
 function readWorld(){
  if(destroyed)return;
  if(!scene&&hasWorld&&WORLD.traces){
   var local=new Date(),epoch=local.getDate()*6+Math.floor(local.getHours()/4);
   if(dayStamp!==null&&epoch!==dayStamp)rebuildStreet();
   dayStamp=epoch;
  }
  if(hasWorld){try{mode=WORLD.mode();wx=WORLD.weather()}catch(e){}}
  if(live&&live.mood)live.mood(mode,wx);
  root.setAttribute('data-light',mode);root.setAttribute('data-wx',wx);
  poke();
 }
 function time(){
  if(destroyed)return;
  var s;
  if(hasWorld)s=WORLD.stamp();
  else{var d=new Date(),h=d.getHours(),m=d.getMinutes();s={day:['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()],time:((h+11)%12+1)+':'+('0'+m).slice(-2)+(h<12?' AM':' PM'),wx:''}}
  get('.lr-clock .d').textContent=s.day;get('.lr-clock .t').textContent=s.time;get('.lr-clock .w').textContent=s.wx;
 }
 readWorld();time();
 timeIv=setInterval(function(){if(active&&!root.hidden&&!document.hidden)time()},10000);
 worldIv=setInterval(function(){if(active&&!root.hidden&&!document.hidden)readWorld()},30000);
 get('.lr-place small').textContent=opts.area||(hasWorld?WORLD.town:'');
 get('.lr-place b').textContent=label(place);

 var aim=null,returnTime=0;
 function pullBack(){
  if(!live||scene!==1||current>1||still||opts.calm&&opts.calm())return;
  aim=opts.rackAim?opts.rackAim(current):null;
  returnTime=performance.now();
  root.classList.add('lr-close');poke();
 }
 function clearZoom(){returnTime=0;aim=null;startZoom=0;holdZoom=false;clearTimeout(holdTimer);holdTimer=null;root.classList.remove('lr-close')}
 function openSpot(i){
  if(busy||artOpen)return;
  if(scene===1&&i<2&&still){choose(i);return}
  if(!live||opts.calm&&opts.calm()||spots[i].exit&&i!==2){choose(i);return}
  var rack=scene===1&&i<2;
  returnTime=0;
  aim=rack&&opts.rackAim?opts.rackAim(i,true):null;
  busy=true;holdZoom=false;clearTimeout(holdTimer);holdTimer=null;startZoom=performance.now();root.classList.add('lr-close');poke();
  setTimeout(function(){
   busy=false;startZoom=0;holdZoom=true;
   holdTimer=setTimeout(function(){clearZoom();poke()},900);
   choose(i);
  },rack?420:265)
 }
 function fitRoom(){
  var vv=window.visualViewport;
  var vw=(vv&&vv.width)||window.innerWidth||1920,vh=(vv&&vv.height)||window.innerHeight||1080;
  var scale=Math.min(vw/1920,vh/1080);
  root.style.transform='translate('+Math.round((vw-1920*scale)/2)+'px,'+Math.round((vh-1080*scale)/2)+'px) scale('+scale+')';
 }
 if(!opts.fitted){
  fitRoom();window.addEventListener('resize',fitRoom);
  if(window.visualViewport&&window.visualViewport.addEventListener)window.visualViewport.addEventListener('resize',fitRoom);
  [100,400,1000,2500,5000].forEach(function(ms){fitTimers.push(setTimeout(fitRoom,ms))});
 }
 var meter=roomBudget(),view=0,locked=false,changeAt=0,fadeTimer=0;
 var shots=['The Strip','Closing Time','Lake Road','The Payphone','Last Customer','After Hours','Across the Lake','Last Bus','Room Six','Laundry Night','The Back Lane','Maple Street','Passenger Seat','Upstairs','Break Room','Christmas Tree','Empty Booth'];
 var duration=[155,128,195,141,174,152,225,135,164,171,139,184,154,175,162,203,186];
 // Local ambient preferences never replace the store's or bar's sound level.
 var artBank=0,memories=[],presenter=0,artOpen=false,artRow=0,artPanel,artMode=0,artStart=0,artMix=0,artDim=0,artDraft;
 var presets=['Living Town','Still Life','Late Night','Radio','Quiet','Silent'];
 var mixes=['Follow town','KPLK radio','Environment','Silent'];
 if(!scene)try{
  var saved=JSON.parse(localStorage.getItem('pell-art')||'{}');
  function valid(n,max){return n===(n|0)&&n>=0&&n<max?n:0}
  artBank=valid(saved.bank,3);presenter=valid(saved.presenter,2);
  if(Array.isArray(saved.memories))memories=saved.memories.slice(0,3);
  artMode=valid(saved.mode,6);artStart=valid(saved.shot,shots.length);
  artMix=valid(saved.mix,4);artDim=valid(saved.dim,3)
 }catch(ignore){}
 function ambience(on){
  root.classList.toggle('art-evening',on&&artDim===1);
  root.classList.toggle('art-night',on&&artDim===2);
  if(typeof SCORE==='object'&&SCORE&&SCORE.set)SCORE.set({ambientMix:on?artMix:0,presenter:on&&!!presenter})
 }
 function showArt(){
  var p=artDraft;
  var items=[['Programme',presets[p.mode]],['Opening shot',live?shots[p.shot]:'Illustration'],['Sound',mixes[p.mix]],['Brightness',['Normal','Dim','Low'][p.dim]],['Clock',['Local time','Dusk','Night'][p.time]],['Weather',['Town','Clear','Cloudy','Overcast','Mist','Drizzle','Rain','Storm','Snow','Live'][p.sky]],['Season',['Calendar','Spring','Summer','Autumn','Winter'][p.season]],['KPLK host',p.presenter?'On':'Off'],['Memory',['A','B','C'][p.bank]+(memories[p.bank]?'  •':'  +')],['Start','OK']];
  artPanel.innerHTML='<h2>Long Winter <small>PELL LAKE  /  06</small></h2>'+items.map(function(a,i){
   return '<button data-row="'+i+'" class="'+(artRow===i?'here':'')+'">'+a[0]+'<b>'+(i===9?'': '‹  ')+a[1]+(i===9?'':'  ›')+'</b></button>'
  }).join('')+'<p>◀ ▶ Change　 OK Save &amp; play　 BACK Cancel</p>'
 }
 var clocks=['clock','dusk','night'],skies=['town','clear','cloudy','overcast','fog','drizzle','rain','storm','snow','live'],seasons=['calendar','spring','summer','autumn','winter'];
 function artKey(k){
  if(!artOpen){
   if(scene||k!==38||root.classList.contains('lr-rest'))return false;
   clearTimeout(timer);artOpen=true;artRow=0;
   var prefs={};try{prefs=JSON.parse(localStorage.getItem('fnv-prefs')||'{}')||{}}catch(ignore){}
   artDraft={bank:artBank,presenter:presenter,mode:artMode,shot:artStart,mix:artMix,dim:artDim,time:Math.max(0,clocks.indexOf(prefs.time)),sky:Math.max(0,skies.indexOf(prefs.sky)),season:Math.max(0,seasons.indexOf(prefs.season))};
   if(!artPanel){
    artPanel=document.createElement('section');artPanel.className='art-panel';root.appendChild(artPanel);
    artPanel.onclick=function(e){
     var el=e.target.closest('button');if(!el)return;
     e.stopPropagation();artRow=+el.getAttribute('data-row');artKey(artRow===9?13:39)
    }
   }
   artPanel.hidden=false;root.classList.add('art-select');showArt();return true
  }
  var p=artDraft;
  if(k===13||k===10009||k===27||k===8){
   artPanel.hidden=true;artOpen=false;root.classList.remove('art-select');
   if(k!==13){wake();return true}
   artBank=p.bank;presenter=p.presenter;memories[artBank]=p;
   artMode=p.mode;artStart=p.shot;artMix=p.mix;artDim=p.dim;
   var rebuild=false;
   try{
    var store=JSON.parse(localStorage.getItem('fnv-prefs')||'{}')||{};
    rebuild=(store.season||'calendar')!==seasons[p.season]||(store.sky||'town')!==skies[p.sky];
    store.time=clocks[p.time];store.sky=skies[p.sky];store.season=seasons[p.season];
    localStorage.setItem('fnv-prefs',JSON.stringify(store));
    localStorage.setItem('pell-art',JSON.stringify({mode:artMode,shot:artStart,mix:artMix,dim:artDim,bank:artBank,presenter:presenter,memories:memories}))
   }catch(e){}
   if(rebuild)rebuildStreet();
   if(opts.updated)opts.updated();
   readWorld();time();rest();return true
  }
  if(k===38||k===40)artRow=(artRow+(k===38?9:1))%10;
  if((k===37||k===39)&&artRow<9){
   var field=['mode','shot','mix','dim','time','sky','season','presenter','bank'][artRow],count=[6,shots.length,4,3,3,skies.length,5,2,3][artRow];
   p[field]=(p[field]+count+(k===37?-1:1))%count;
   if(artRow===8&&memories[p.bank]){
    var stored=memories[p.bank];
    ['mode','shot','mix','dim','time','sky','season','presenter'].forEach(function(field,i){
     var n=stored[field],max=[6,shots.length,4,3,3,skies.length,5,2][i];
     if(n===(n|0)&&n>=0&&n<max)p[field]=n
    })
   }
   if(!artRow){p.mix=[0,0,2,1,2,3][p.mode];p.dim=p.mode===2?2:0}
  }
  showArt();return true
 }

 window.pellStats=function(){
  return (live?'WebGL  '+cv.width+' × '+cv.height:'Illustrated fallback')+'   '+['Full','Light','Low'][meter.tier]+
   '   '+(scene?place instanceof Function?place():place:shots[view])+'\n'+
   (meter.frames?meter.fps+' fps   '+meter.mean+' ms   '+meter.slow+'/'+meter.frames+' slow   ':'Sampling frames   ')+meter.vertices+' vertices'+(meter.overflow?'  (limit reached)':'');
 };
 function setView(i){
  view=i;changeAt=Date.now()+duration[i]*1000;
  if(!scene&&typeof SCORE==='object'&&SCORE&&SCORE.view)SCORE.view(i);
  poke()
 }
 function switchView(i,manual){
  clearTimeout(fadeTimer);locked=manual;
  if(manual||still){root.classList.remove('lr-dissolve');setView(i);return}
  root.classList.add('lr-dissolve');
  fadeTimer=setTimeout(function(){
   setView(i);
   fadeTimer=setTimeout(function(){root.classList.remove('lr-dissolve')},160)
  },800)
 }
 function rest(){
  if(destroyed||artOpen)return;
  clearTimeout(timer);root.classList.add('lr-rest');
  if(!scene){locked=artMode===1;setView(live?artStart:0);ambience(true)}
  poke()
 }
 function wake(){
  if(artOpen||destroyed)return;
  if(!scene&&root.classList.contains('lr-rest')){
   clearTimeout(fadeTimer);root.classList.remove('lr-dissolve');locked=false;setView(0);ambience(false);
  }
  root.classList.remove('lr-rest');clearTimeout(timer);timer=setTimeout(rest,20000)
 }
 function paint(){
  buttons.forEach(function(b,i){b.classList.toggle('on',i===current);b.setAttribute('aria-pressed',String(i===current))});
  var a=spots[current];
  root.classList.toggle('lr-detail',!!(a.detail||typeof a.sub==='function'));
  if(controls&&controls.children&&controls.children[1]&&controls.children[1].lastChild&&typeof UI==='object')controls.children[1].innerHTML=UI.hint('OK',scene?'Choose':current===2?'Call':'Enter');
  if(Date.now()>msgUntil){get('.lr-label').textContent=label(a.title);get('.lr-sub').textContent=label(a.sub)||''}
  get('.lr-place b').textContent=label(place);
  wake();poke();
 }
 function focus(i){if(busy)return;if(returnTime)clearZoom();if(i===current){wake();poke();return}current=i;msgUntil=0;paint();tick(i)}
 function key(k){
  if(!active)return false;if(busy)return true;
  if(artKey(k))return true;
  var resting=root.classList.contains('lr-rest');
  if(!scene&&live&&resting&&(k===37||k===39)){
   switchView((view+shots.length+(k===37?-1:1))%shots.length,true);return true
  }
  if(!scene&&resting&&locked&&k===40){locked=false;changeAt=Date.now()+duration[view]*1000;return true}
  wake();
  if(!scene&&k===40){if(!resting)rest();return true}
  if(k===13||k===415||k===10252){if(resting)return true;openSpot(current);return true}
  if(k===10009||k===27||k===8){if(resting)return true;back();return true}
  if(k<37||k>40)return false;
  if(resting)return true;
  if(spots.length===2){focus(1-current);return true}
  if(k===37||k===39){
   var order=spots.map(function(_,i){return i}).sort(function(a,b){return spots[a].x-spots[b].x||a-b});
   focus(order[(order.indexOf(current)+order.length+(k===37?-1:1))%order.length]);return true
  }
  var s=spots[current],best=-1,cost=Infinity;
  spots.forEach(function(p,i){var dx=p.x-s.x,dy=p.y-s.y,along=k===38?-dy:dy,cross=Math.abs(dx);
   if(along<40||cross>along*2.25)return;
   var score=along+cross*1.95+cross*cross/along;if(score<cost){best=i;cost=score}});
  if(best>=0)focus(best);
  return true
 }
 buttons=spots.map(function(a,i){
  var b=document.createElement('button');b.className='lr-pin'+(a.door?' lr-door':'');
  b.innerHTML='<span class="lr-win"></span><i></i>';b.firstChild.textContent=label(a.pin||a.title);
  b.setAttribute('aria-label',label(a.title));b.onmouseenter=function(){focus(i)};b.onclick=function(e){e.stopPropagation();focus(i);openSpot(i)};root.appendChild(b);return b
 });
 placePins();
 controls=get('.lr-controls');
 function ctrl(code,cap,txt){
  var b=document.createElement('button');
  b.innerHTML=typeof UI==='object'?UI.hint(cap,txt):'<kbd>'+cap+'</kbd>'+txt;
  b.onclick=function(e){e.stopPropagation();key(code)};controls.appendChild(b)
 }
 ctrl(39,'◀ ▶',spots.length===2?'Next door':'Look around');ctrl(13,'OK',scene?'Choose':'Go in');ctrl(27,'BACK',scene?'Outside':'Leave');
 if(!scene)ctrl(38,'▲','Ambience');
 var pointerX,pointerY;
 root.onmousemove=function(e){
  if(pointerX!==undefined&&(Math.abs(pointerX-e.clientX)+Math.abs(pointerY-e.clientY)>3))wake();
  pointerX=e.clientX;pointerY=e.clientY;
 };
 root.addEventListener('click',function(e){if(e.target===root)wake()});
 paint();
 subIv=setInterval(function(){if(active&&!root.hidden&&!document.hidden&&!root.classList.contains('lr-rest')&&Date.now()>msgUntil)get('.lr-sub').textContent=label(spots[current].sub)||''},3000);

 // ---- the air: glows, weather and passing headlights drawn over the 3D view (or over the painting without WebGL) ----
 g=get('.lr-air').getContext('2d');
 var last=-1,pass=false,particles=[],nextFlash=0,flashUntil=0,thunderAt=0,nextFoghorn=0;
 for(var n=0;n<470;n++)particles.push([Math.random()*800,Math.random()*450,Math.random(),Math.random()*6.28]);
 var stars=[];for(n=0;n<60;n++)stars.push([Math.random()*800,Math.random()*70,Math.random()]);
 var glowCache={},glowKeys=[];
 function glowSprite(c){
  if(glowCache[c])return glowCache[c];
  if(!document||!document.createElement)return null;
  var sc=document.createElement('canvas');
  if(!sc||!sc.getContext)return null;
  sc.width=64;sc.height=64;
  var sg=sc.getContext('2d');
  if(!sg||!sg.createRadialGradient||!sg.fillRect)return null;
  var grad=sg.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba('+c+',1)');grad.addColorStop(1,'rgba('+c+',0)');
  sg.fillStyle=grad;sg.fillRect(0,0,64,64);
  if(glowKeys.length>=16)delete glowCache[glowKeys.shift()];
  glowKeys.push(c);glowCache[c]=sc;
  return sc;
 }
 function light(x,y,w,h,c,a){
  if(meter.tier&&w<6||x+w<0||x-w>800||y+h<0||y-h>450||a<=.001||w<=0||h<=0)return;
  var sp=glowSprite(c);
  if(sp&&g.drawImage){
   g.globalAlpha=a>1?1:a;
   g.drawImage(sp,x-w,y-h,w*2,h*2);
   g.globalAlpha=1;
   return;
  }
  if(!g.save||!g.createRadialGradient)return;
  g.save();g.translate(x,y);g.scale(w,h);var grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba('+c+','+a+')');grad.addColorStop(1,'rgba('+c+',0)');g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
 }
 // the moon over Pell Lake: its real phase tonight (0 new, .5 full)
 function moon(alpha,misty){
  alpha=alpha==null?1:alpha;
  var p=((Date.now()/864e5-10962.7597)/29.530588853)%1;if(p<0)p+=1;
  var x=500,y=42,r=11,waxing=p<.5,k=Math.cos(2*Math.PI*p);
  light(x,y,misty?96:64,misty?96:64,'190,205,255',(.05+.09*(1-k))*(misty?1.25:alpha));
  if(misty){light(x,y,28,28,'220,226,245',.22*alpha);return}
  g.globalAlpha=alpha;
  g.fillStyle='rgba(30,36,58,.7)';g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.fillStyle='#ebe7d6';g.beginPath();
  g.arc(x,y,r,-Math.PI/2,Math.PI/2,!waxing);
  g.ellipse(x,y,Math.max(.01,r*Math.abs(k)),r,0,Math.PI/2,-Math.PI/2,waxing?k>0:k<0);
  g.fill();
  g.globalAlpha=1;
 }
 var rainZ=[.165,.5,.83],rainLo=[0,.33,.66],rainHi=[.33,.66,1.01];
 function weather(t){
  var wet=/drizzle|rain|storm/.test(wx),snow=wx==='snow',fog=wx==='fog'||wx==='overcast'&&mode==='night';
  var night=mode==='night',dusk=mode==='golden'||mode==='sunset',i,b;
  if(night&&!wet&&!snow&&wx!=='fog'&&wx!=='overcast'){
   var sb=['rgba(225,230,255,.32)','rgba(225,230,255,.52)','rgba(225,230,255,.72)'];
   for(b=0;b<3;b++){
    g.fillStyle=sb[b];
    for(i=0;i<stars.length;i++){
     var s=stars[i],a=.25+.35*s[2]+.15*Math.sin(t*1.3+s[0]);
     var bi=a<.42?0:a<.62?1:2;
     if(bi===b)g.fillRect(s[0],s[1],1,1);
    }
   }
   moon(1,false);
  }else if(night&&wx==='fog'){
   moon(.45,true);
  }else if(dusk&&!wet&&!snow&&wx!=='fog'&&wx!=='overcast'){
   moon(.38,false);
  }
  if(fog){
   for(i=0;i<4;i++){var fx=(t*(6+i*2)+i*230)%1100-150;light(fx,240+i*22,300,40,night?'120,130,150':'210,214,218',night?.12:.18)}
  }
  if(wx!=='storm'||root.classList.contains('lr-rest')){nextFlash=0;flashUntil=0;thunderAt=0}
  if(!wet&&!snow)return;
  var count=wx==='drizzle'?160:wx==='storm'?470:snow?300:320;
  count=Math.ceil(count*[1,.63,.36][meter.tier]);
  if(snow){
   for(b=0;b<3;b++){
    var zs=rainZ[b],as=(.09+.25*zs)*(night?1.9:1.4);
    g.fillStyle='rgba(214,227,255,'+as+')';
    g.beginPath();
    for(i=0;i<count;i++){
     var qs=particles[i],z=qs[2];
     if(z<rainLo[b]||z>=rainHi[b])continue;
     var sx=(qs[0]+1600+Math.sin(t*.75+qs[3])*9+t*7*(1+z))%800,sy=(qs[1]+t*(10+z*23))%450,sr=.38+z*1.35;
     g.moveTo(sx+sr,sy);g.arc(sx,sy,sr,0,6.2832);
    }
    g.fill();
   }
  }else{
   // Batch raindrops into 3 depth/alpha buckets (3 stroke calls total instead of up to 470)
   for(b=0;b<3;b++){
    var zb=rainZ[b],al=(.09+.25*zb)*.51*(night?.8:1);
    g.strokeStyle='rgba(214,227,255,'+al+')';
    g.lineWidth=.35+zb*.33;
    g.beginPath();
    for(i=0;i<count;i++){
     var q=particles[i],z=q[2];
     if(z<rainLo[b]||z>=rainHi[b])continue;
     var rx=(q[0]+1600+t*22*(1+z))%800,ry=(q[1]+t*(195+z*230))%450;
     g.moveTo(rx,ry);g.lineTo(rx+.6+z*.6,ry+5+z*7);
    }
    g.stroke();
   }
   // Ground splashes batched into 2 phase buckets
   if(g.ellipse){
    var baseAl=(.09+.25*.09)*.51*(night?.8:1);
    g.lineWidth=.4;
    for(b=0;b<2;b++){
     g.strokeStyle='rgba(214,227,255,'+(baseAl*(b?.28:.72))+')';
     g.beginPath();
     for(i=0;i<count;i++){
      var spq=particles[i];if(spq[2]>=.18)continue;
      var ph=(t*2+spq[3])%1;if(b?ph<.5:ph>=.5)continue;
      var ex=spq[0],ey=329+spq[1]*.245,erx=ph*5,ery=.25+ph;
      g.moveTo(ex+erx,ey);g.ellipse(ex,ey,erx,ery,0,0,6.2832);
     }
     g.stroke();
    }
   }
  }
  if(wx==='storm'&&!root.classList.contains('lr-rest')){
   if(!nextFlash||nextFlash>t+22)nextFlash=t+7+Math.random()*12;
   if(t>=nextFlash){
    flashUntil=t+.08+Math.random()*.07;
    thunderAt=t+1.2+Math.random()*1.6;
    nextFlash=t+7+Math.random()*12;
   }
   if(t<flashUntil){g.fillStyle='rgba(220,226,255,.18)';g.fillRect(0,0,800,450)}
   if(thunderAt&&t>=thunderAt){
    thunderAt=0;
    if(typeof SCORE==='object'&&SCORE&&SCORE.cue)SCORE.cue('thunder');
   }
  }
 }
 function car(x){
  // the painted fallback: a small saloon along the near lane, camera facing the shops
  function p(v){return [400+(x+v[0]-400)*560/(560+v[2]),262+(184-v[1])*560/(560+v[2])]}
  function poly(c){g.fillStyle=c;g.beginPath();for(var i=1;i<arguments.length;i++){var q=p(arguments[i]);g.lineTo(q[0],q[1])}g.closePath();g.fill()}
  light(x+225,435,212,22,'255,222,156',.39);light(x,443,188,18,'0,0,0',.94);
  poly('#161721',[-137,47,0],[-86,51,0],[-57,85,10],[19,84,10],[68,49,0],[131,41,0],[131,16,0],[-137,16,0]);
  var wheels=[-88,84];for(var wi=0;wi<2;wi++){g.fillStyle='#07070b';g.beginPath();g.arc(x+wheels[wi],426,21,0,7);g.fill()}
  g.fillStyle='#e64a31';g.fillRect(x-137,403,14,8);light(x-132,408,34,16,'255,45,20',.54);g.fillStyle='#ffe9b0';g.fillRect(x+119,407,12,8);light(x+129,411,29,17,'255,213,135',.6)
 }
 var still=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 var calmT=0;
 function stopDraw(){clearTimeout(calmT);calmT=0;if(rafId){if(typeof cancelAnimationFrame==='function')cancelAnimationFrame(rafId);rafId=0}}
 // calm holds a still frame, but covers and painted signs arrive late: look again once a second so they land
 function calmAgain(){clearTimeout(calmT);calmT=setTimeout(function(){calmT=0;poke()},1000)}
 function poke(){dirty=true;if(g&&!rafId&&active&&!root.hidden&&!document.hidden)rafId=requestAnimationFrame(draw)||0}
 function draw(ms){
  rafId=0;
  if(!active||root.hidden||document.hidden)return;
  if(!root.offsetWidth){rafId=requestAnimationFrame(draw)||0;return}
  var ambient=!scene&&root.classList.contains('lr-rest');
  if(ambient&&live&&!still&&!(opts.calm&&opts.calm())&&!locked&&changeAt&&Date.now()>=changeAt){
   changeAt=0;switchView((view+1)%shots.length,false)
  }
  var minStep=(startZoom||returnTime)?32:(ambient?83:65)+[0,17,35][meter.tier];
  var wasDirty=dirty;
  if(!dirty&&ms-last<minStep){rafId=requestAnimationFrame(draw)||0;return}
  if(live&&!(opts.calm&&opts.calm()))meter.sample(ms,minStep,wasDirty);
  last=ms;dirty=false;
  var calm=!!(opts.calm&&opts.calm()),t=ms/1000;
  // a panel open over the room: its own window speaks, so the room's label and hints step aside
  var covered=!!(opts.covered&&opts.covered());if(covered!==root.classList.contains('lr-covered'))root.classList.toggle('lr-covered',covered);
  g.clearRect(0,0,800,450);
  if(calm&&!live){calmAgain();return}
  if(live){
   var shelf=scene===1&&current<2;
   var z=holdZoom?1:(startZoom?Math.min(1,Math.max(0,ms-startZoom)/(shelf?385:210)):0);
   if(returnTime){
    z=1-Math.min(1,Math.max(0,ms-returnTime-85)/325);
    if(!z)clearZoom();
   }
   if(opts.displayBoard&&live.loungeBoard)opts.displayBoard(live)
   live(calm?2:t,current,spots,light,scene===1&&current<2?z:(z>0?1:0),ambient&&!calm&&!still&&!locked,aim,view,meter);
   if(!bgCleared){bgCleared=true;root.style.backgroundImage='none'}
   if(shelf&&aim&&aim.covers&&aim.sx&&z>.68){
    g.globalAlpha=Math.min(1,(z-.68)/.28);
    g.fillStyle='#10121b';
    for(var ci=0;ci<aim.covers.length;ci++){
     var cover=aim.covers[ci];
     var cx=aim.u+(cover.x-aim.left)*aim.sx,cy=aim.v+(cover.y-aim.top)*aim.sy;
     var w=aim.w*aim.sx,h=aim.h*aim.sy;
     // The boxes in the model are taller than the printed sleeves.
     var caseH=Math.max(h,aim.py*aim.sy*.84);
     g.fillRect((cx-w/2)*800-1,(cy-caseH/2)*450,w*800+2,caseH*450);
     g.drawImage(cover.img,(cx-w/2)*800,(cy-h/2)*450,w*800,h*450);
    }
    g.globalAlpha=1;
   }
   if(calm){calmAgain();return}
  }
  if(!scene&&view!==5&&view!==16){
   var period=mode==='night'?42:24,q=((t+15)%period+period)%period,passIdx=Math.floor((t+15)/period),carDir=((passIdx%3)+3)%3===2?-1:1;
   var busOn=!!(live&&live.busActive&&live.busActive());
   if(q<5&&!busOn){if(!pass&&opts.car&&view!==6&&view!==2&&(view<9||view===12))opts.car(carDir);pass=true;if(!live)car(carDir===-1?1010-q*240:-190+q*240)}else pass=false;
   if(!live){var pulse=Math.sin(t*4)*.018+(t%11.3<.14?.11:0);
    light(585,189,104,45,'255,62,29',.095+pulse);light(743,43,45,34,'255,185,84',.14+.024*Math.sin(t*6));
    if(current===2)light(748,240,44,58,'95,196,184',.18);
    else light(current?566:257,272,67,84,current?'255,130,50':'255,235,154',.16)}
   if(wx==='fog'&&mode==='night'){
    if(!nextFoghorn)nextFoghorn=t+180+Math.random()*60;
    else if(t>=nextFoghorn){
     nextFoghorn=t+180+Math.random()*60;
     if(typeof SCORE==='object'&&SCORE&&SCORE.cue)SCORE.cue('foghorn');
    }
   }else nextFoghorn=0;
   if(view!==4&&view!==8&&view<12)weather(t);
  }else if(scene===1){
   if(!live)light(601,95,83,63,'60,100,255',.17+Math.sin(t*7)*.045+Math.sin(t*13)*.03);
  }else if(!live){
   light(490,206,114,112,'255,87,37',.1+.025*Math.sin(t*2));
  }
  if(active&&!root.hidden&&!document.hidden)rafId=requestAnimationFrame(draw)||0;
 }
 function onVis(){if(document.hidden)stopDraw();else poke()}
 if(document.addEventListener)document.addEventListener('visibilitychange',onVis);
 poke();

 function dock(i,layout){
  if(!live||scene!==1)return false;
  clearTimeout(holdTimer);holdTimer=null;
  layout.dock=true;
  g.clearRect(0,0,800,450);
  live(performance.now()/1000,i,spots,light,1,false,layout,0,meter);
  return true
 }
 function destroy(){
  if(destroyed)return;
  destroyed=true;active=false;
  stopDraw();clearZoom();clearTimeout(timer);clearTimeout(fadeTimer);
  clearInterval(timeIv);clearInterval(worldIv);clearInterval(subIv);
  fitTimers.forEach(clearTimeout);fitTimers=[];
  if(!opts.fitted){
   window.removeEventListener('resize',fitRoom);
   if(window.visualViewport&&window.visualViewport.removeEventListener)window.visualViewport.removeEventListener('resize',fitRoom);
  }
  if(document.removeEventListener)document.removeEventListener('visibilitychange',onVis);
  if(live&&live.dispose){try{live.dispose()}catch(e){}}
  live=null;
 }
 return {dock:dock,pullBack:pullBack,view:function(){return view},
  redrawSigns:function(){if(live&&live.redrawSigns){live.redrawSigns();poke()}},
  refreshBoard:function(){if(live&&live.loungeBoard){live.boardDirty=true;poke()}},
  stock:function(urls){lastStock=urls;if(live&&live.stock)live.stock(urls,poke)},
  key:key,paint:paint,select:focus,refresh:readWorld,destroy:destroy,
  message:function(t,ms,sub){root.classList.add('lr-detail');get('.lr-label').textContent=t;get('.lr-sub').textContent=sub||'';msgUntil=Date.now()+(ms||3000);wake();setTimeout(function(){if(!destroyed&&Date.now()>=msgUntil)paint()},(ms||3000)+50)},
  active:function(v){active=v;if(v){clearZoom();paint();poke()}else{clearZoom();stopDraw()}}}
}
