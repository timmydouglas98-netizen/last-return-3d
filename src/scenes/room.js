// Fixed views share one input model. A pin is immediately clickable, including when the labels have faded.
function roomView(root,scene,title,spots,start,choose,back,tick,opts){
 var current=start,timer,active=true,controls,clock,buttons,air,venue=start,weather=1,detail=false;
 opts=opts||{};
 root.classList.add('lr-room');
 root.innerHTML='<canvas class="lr-town" width="960" height="540"></canvas><canvas class="lr-air" width="800" height="450"></canvas><div class="lr-vignette"></div><div class="lr-chrome"><div class="lr-header"><strong></strong><time></time></div><div class="lr-bottom"><div><div class="lr-label"></div><div class="lr-sub"></div></div><div class="lr-controls"></div></div></div>';
 var get=function(s){return root.querySelector(s)};
 var live,cv=get('.lr-town'),startZoom=0,busy=false;
 if(typeof neighbourhood==='function'){
   try{live=neighbourhood(cv,scene)}catch(e){console.warn(e)}
   cv.addEventListener('webglcontextlost',function(){live=null;cv.style.visibility='hidden'})
 }
 if(live){
  var xy=[[[651,435],[1410,435]],[[350,573],[860,410],[1380,312],[1760,529],[1630,687],[1400,510],[655,667],[164,804],[1375,762]],[[521,572],[1224,500],[1652,357],[137,577],[1652,738],[1613,529],[182,818]]][scene];
  spots.forEach(function(s,i){s[0]=xy[i][0];s[1]=xy[i][1]})
 }
 function openSpot(i){
  if(busy)return;
  if(!live||opts.calm&&opts.calm()||i===spots.length-2&&scene===1||scene===2&&i===6){choose(i);return}
  busy=true;startZoom=performance.now();root.classList.add('lr-close');
  setTimeout(function(){busy=false;startZoom=0;root.classList.remove('lr-close');choose(i)},350)
 }
 get('strong').textContent=title;
 function time(){var d=new Date();get('time').textContent=['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()]+'  '+(d.getHours()%12||12)+':'+('0'+d.getMinutes()).slice(-2)+(d.getHours()<12?' AM':' PM')}
 time();setInterval(time,15000);
 function fitRoom(){var scale=Math.min(innerWidth/1920,innerHeight/1080);root.style.transform='translate('+Math.round((innerWidth-1920*scale)/2)+'px,'+Math.round((innerHeight-1080*scale)/2)+'px) scale('+scale+')'}
 if(!opts.fitted){fitRoom();window.addEventListener('resize',fitRoom)}
 function wake(){root.classList.remove('lr-rest');clearTimeout(timer);timer=setTimeout(function(){root.classList.add('lr-rest')},20000)}
 function label(s){return typeof s==='function'?s():s}
 function paint(){
   buttons.forEach(function(b,i){b.classList.toggle('on',i===current);b.setAttribute('aria-pressed',String(i===current))});
   var a=spots[current];get('.lr-label').textContent=label(a[2]);get('.lr-sub').textContent=label(a[3])||'';
   venue=current;wake();
 }
 function focus(i){if(busy)return;if(i===current){wake();return}current=i;paint();tick(i)}
 function key(k){
   if(!active)return false;if(busy)return true;
   wake();
   if(k===13||k===415||k===10252){openSpot(current);return true}
   if(k===10009||k===27||k===8){back();return true}
   if(k<37||k>40)return false;
   if(!scene){focus(1-current);return true}
   if(k===37||k===39){
     var order=spots.map(function(_,i){return i}).sort(function(a,b){return spots[a][0]-spots[b][0]||a-b});
     focus(order[(order.indexOf(current)+order.length+(k===37?-1:1))%order.length]);return true
   }
   var s=spots[current],best=-1,cost=Infinity;
   spots.forEach(function(p,i){var dx=p[0]-s[0],dy=p[1]-s[1],along=k===38?-dy:dy,cross=Math.abs(dx);
     if(along<40||cross>along*2.25)return;
     var score=along+cross*1.95+cross*cross/along;if(score<cost){best=i;cost=score}});
   if(best<0)return true;
   focus(best);return true
 }
 buttons=spots.map(function(a,i){
   var b=document.createElement('button');b.className='lr-pin'+(scene?'':' lr-door');b.style.left=a[0]+'px';b.style.top=a[1]+'px';
   b.innerHTML=(scene?'<span></span>':'')+'<i></i>';if(scene)b.firstChild.textContent=a[4]||label(a[2]);
   b.setAttribute('aria-label',label(a[2]));b.onmouseenter=function(){focus(i)};b.onclick=function(e){e.stopPropagation();focus(i);openSpot(i)};root.appendChild(b);return b
 });
 controls=get('.lr-controls');
 function ctrl(code,cap,txt){var b=document.createElement('button');b.innerHTML='<b>'+cap+'</b>'+txt;b.onclick=function(e){e.stopPropagation();key(code)};controls.appendChild(b)}
 ctrl(37,'◀','');ctrl(39,'▶',scene?'Look around':'Next door');ctrl(13,'OK',scene?'Choose':'Enter');ctrl(27,'BACK',scene?'The Strip':'Exit');
 root.onmousemove=wake;
 root.addEventListener('click',function(e){if(e.target===root)wake()});
 paint();setInterval(function(){if(active&&!root.hidden&&!root.classList.contains('lr-rest'))get('.lr-sub').textContent=label(spots[current][3])||''},3000);
 var g=get('.lr-air').getContext('2d');
 function cue(kind){if(opts.car)opts.car()}
 let last=-1,pass=false,particles=Array.from({length:470},()=>[Math.random()*800,Math.random()*450,Math.random(),Math.random()*6.28]);
function light(x,y,w,h,c,a){
 g.save();g.translate(x,y);g.scale(w,h);let grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba('+c+','+a+')');grad.addColorStop(1,'rgba('+c+',0)');g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
}
function car(x){
 // Project a small saloon along the near lane. Camera faces the shops.
 let p=([u,y,z])=>[400+(x+u-400)*560/(560+z),262+(184-y)*560/(560+z)];
 function poly(c,...v){g.fillStyle=c;g.beginPath();v.map(p).forEach(([a,b])=>g.lineTo(a,b));g.closePath();g.fill()}
 light(x+225,435,212,22,'255,222,156',.39);light(x,443,188,18,'0,0,0',.94);
 let a=[-137,47,0],b=[-86,51,0],c=[-57,85,10],d=[19,84,10],e=[68,49,0],f=[131,41,0],far=([u,y,z])=>[u,y,94-z];
 if(x<400){poly('#22232a',f,far(f),[131,16,94],[131,16,0]);for(let z of [3,69])poly('#ffedba',[132,39,z],[132,39,z+21],[132,29,z+21],[132,29,z])}
 else{poly('#18181e',a,far(a),[-137,17,94],[-137,17,0]);for(let z of [2,62])poly('#a21e17',[-137,44,z],[-137,44,z+30],[-137,33,z+30],[-137,33,z])}
 for(let [l,r,col] of [[a,b,'#323039'],[b,c,'#14141c'],[c,d,'#43404a'],[d,e,'#242634'],[e,f,'#33303a']])poly(col,l,r,far(r),far(l))
 poly('#161721',a,b,c,d,e,f,[131,16,0],[-137,16,0]);poly('#090c13',[-78,52,1],[-54,81,10],[-20,81,10],[-20,52,1]);poly('#0b1019',[-15,52,1],[-15,81,10],[16,81,10],[60,51,1]);
 poly('#080910',[-137,27,0],[131,27,0],[131,20,0],[-137,20,0]);
 for(let u of [-88,84]){for(let [r,col] of [[21,'#07070b'],[12,'#3f3c40'],[9,'#21202a'],[4,'#4b4951']]){g.fillStyle=col;g.beginPath();g.arc(x+u,426,r,0,7);g.fill()}}
 g.fillStyle='#e64a31';g.fillRect(x-137,403,14,8);light(x-132,408,34,16,'255,45,20',.54);g.fillStyle='#ffe9b0';g.fillRect(x+119,407,12,8);light(x+129,411,29,17,'255,213,135',.6)
}
function draw(ms){
 requestAnimationFrame(draw);if(ms-last<(startZoom?32:65)||!active||root.hidden||document.hidden||!root.offsetWidth)return;last=ms;
 var calm=opts.calm&&opts.calm();
 if(calm&&!live){g.clearRect(0,0,800,450);return}
 let t=ms/1000;g.clearRect(0,0,800,450);
 if(live){
  var z=startZoom?Math.min(1,(ms-startZoom)/350):0;
  live(calm?2:t,venue,spots,light,z*z*(3-2*z))
  if(calm)return
  if(scene)return
 }
 if(!scene){
 let q=(t+15)%24;
 if(q<5){if(!pass)cue('car');pass=true;if(!live)car(-190+q*240)}else pass=false;
 if(!live){let pulse=Math.sin(t*4)*.018+(t%11.3<.14?.11:0);
 light(585,189,104,45,'255,62,29',.095+pulse);light(743,43,45,34,'255,185,84',.14+.024*Math.sin(t*6));light(405,162,4,4,'255,30,10',Math.pow(Math.max(0,Math.cos(t*2)),12)*.85);
 light(venue?566:257,272,67,84,venue?'255,130,50':'255,235,154',.16);
 for(let i=0;i<6;i++){g.fillStyle='#ffecba88';g.fillRect(744+Math.sin(t*3+i*3)*13+Math.sin(t*6+i)*4,54+i*4+Math.sin(t*4+i)*11,1,.7)}
 }
 if(weather!==1)for(let [u,v,z,h] of particles){
 let snow=weather===2,x=(u+1600+(snow?Math.sin(t*.75+h)*9:0)+t*(snow?7:22)*(1+z))%800,y=(v+t*(snow?10+z*23:195+z*230))%450;
 let a=(.09+.25*z)*(snow?1:.51);g.fillStyle=g.strokeStyle='rgba(214,227,255,'+a+')';
 if(snow){g.beginPath();g.arc(x,y,.38+z*1.35,0,7);g.fill()}
 else{g.lineWidth=.35+z*.33;g.beginPath();g.moveTo(x,y);g.lineTo(x+.6+z*.6,y+5+z*7);g.stroke();
 if(z<.18){let phase=(t*2+h)%1;g.beginPath();g.ellipse(u,329+v*.245,phase*5,.25+phase,.02,0,7);g.stroke()}}
 }
 }else if(scene===1){
 light(601,95,83,63,'60,100,255',.17+Math.sin(t*7)*.045+Math.sin(t*13)*.03);
 g.fillStyle='#95bcff32';g.fillRect(586,82+t*13%26,32,1.3);
 for(let [x,y,z,h] of particles.slice(0,60)){g.fillStyle='#ffedba42';g.fillRect(x+Math.sin(t*.45+h)*14,(y+t*3*z)%450,.85,.85)}
 }else{
 light(490,206,114,112,'255,87,37',.08+.04*Math.sin(t*2));light(576,192,40,33,'113,96,255',.16+.09*Math.sin(4*t));
 for(let [u,v,z,h] of particles.slice(0,90)){let x=(u+t*(9+5*z))%800,y=v+Math.sin(t*.23+h)*18;
 if(y<80||y>393)continue;g.fillStyle='rgba(255,220,183,'+(.09+.15*Math.sin(t+h))+')';g.beginPath();g.ellipse(x,y,1.8+2*z,1.1,y>260?0:-.42,0,7);g.fill()}
 }
 
}
requestAnimationFrame(draw)

 return {key:key,paint:paint,select:focus,weather:function(n){weather=n},message:function(t){get('.lr-label').textContent=t;wake()},active:function(v){active=v;if(v)paint()}}
}
