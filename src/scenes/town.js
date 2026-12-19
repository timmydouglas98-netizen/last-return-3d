// One texture atlas, stationary camera and a single static batch per venue.
function neighbourhood(cv,scene){
const gl=cv.getContext('webgl',{antialias:false,alpha:false});
if(!gl)return null;
const covers=__ART__,DITHER=1;
let prog=gl.createProgram(),shaders=[];
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s);shaders.push(s)}
// Colour arrives in two parts: col is the surface under the ambient light, lit is what the lamps add. A negative col
// marks something that glows on its own (signs, lit windows, bulbs); col.r < -1.5 marks the sky (exempt from fog).
// The fragment ends in PS1 colour: 15 bits with a 4x4 ordered dither.
shader(gl.VERTEX_SHADER,`attribute vec3 pos,col,lit;attribute vec2 uv;attribute vec4 tile;uniform vec3 eye,fogp;uniform vec4 rot;uniform float stretch;varying vec2 v;varying vec4 t;varying vec3 c,l;varying float fog;
void main(){vec3 p=pos-eye;float x=p.x*rot.x+p.z*rot.y;float z=p.x*rot.y-p.z*rot.x;float d=z*rot.z+p.y*rot.w;gl_Position=vec4(x*1.16,(p.y*rot.z-z*rot.w)*2.06222*stretch,d*1.0073-0.8029,d);v=uv;t=tile;c=col;l=lit;fog=col.r<-1.5?0.:smoothstep(fogp.x,fogp.y,d)*fogp.z;}`);
shader(gl.FRAGMENT_SHADER,`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D tex;uniform vec3 tint,fogc;uniform vec2 lamp;varying vec2 v;varying vec4 t;varying vec3 c,l;varying float fog;
float b2(vec2 a){a=mod(floor(a),2.);return fract(a.x*.5+a.y*.75);}
void main(){vec4 a=texture2D(tex,t.xy+fract(v)*t.zw);if(a.a<.4)discard;
vec3 k=c.r<-1.5?vec3(1.):(c.r<0.?-c:c*tint+l*lamp.x);vec3 o=mix(a.rgb*k,fogc,fog);
if(lamp.y>0.){vec2 q=gl_FragCoord.xy;o=floor(clamp(o,0.,1.)*31.+b2(q*.5)*.25+b2(q))/31.;}
gl_FragColor=vec4(o,1.);}`);
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));shaders.forEach(s=>gl.deleteShader(s));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const eye=gl.getUniformLocation(prog,'eye'),rot=gl.getUniformLocation(prog,'rot'),U={};['tint','fogc','fogp','lamp','stretch'].forEach(k=>U[k]=gl.getUniformLocation(prog,k));const atlas=document.createElement('canvas'),C=atlas.getContext('2d');atlas.width=2048;atlas.height=1024;
let textures={},seed=412,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function tile(id,x,y,w,h,fn){C.save();C.translate(x,y);C.beginPath();C.rect(0,0,w,h);C.clip();fn(w,h);C.restore();textures[id]=[(x+1)/2048,(y+1)/1024,(w-2)/2048,(h-2)/1024]}
function rect(x,y,w,h,c){C.fillStyle=c;C.fillRect(x,y,w,h)}
function material(id,i,base){tile(id,i%8*256,Math.floor(i/8)*256,256,256,()=>{
rect(0,0,256,256,base);
if(id==='brick')for(let j=0;j<16;j++)for(let k=-1;k<6;k++){rect(k*51+(j%2)*25,j*16,50,15,'rgb('+(88+rand()*42)+',54,44)');rect(k*51+(j%2)*25,j*16,50,1,'#ffdfc330')}
if(id==='roof'||id==='wood')for(let n=0;n<256;n+=16){rect(n,0,2,256,'#0006');rect(n+2,0,1,256,'#fff2')}
if(id==='ceiling')for(let n=0;n<256;n+=128){rect(n,0,3,256,'#15162288');rect(0,n,256,3,'#15162288')}
if(id==='carpet')for(let n=0;n<190;n++){C.save();C.translate(rand()*256,rand()*256);C.rotate(rand()*6);rect(0,0,9,2,['#876754','#456087','#775773'][n%3]);C.restore()}
if(scene===2&&id==='carpet'){
 rect(0,0,256,256,'#30213c')
 for(let x=16;x<256;x+=32)for(let y=16;y<256;y+=32){
  sparkle(x,y,6,'#824858')
  rect(x-1,y-1,2,2,'#c18a5c')
 }
}
if(scene===1&&id==='carpet'){
 rect(0,0,256,256,'#542e38')
 for(let i=0;i<256;i+=4)rect(0,i,256,1,'#a969542e')
 for(let x=16;x<256;x+=32)for(let y=16;y<256;y+=32){
  rect(x-4,y-1,8,2,'#985547');rect(x-1,y-4,2,8,'#b57955')
 }
}
if(id==='tree'){C.clearRect(0,0,256,256);rect(125,40,7,216,'#0b0c13');for(let n=0;n<360;n++){let y=rand()*228;C.fillStyle=n%2?'#433c57':'#383756';C.beginPath();C.moveTo(128,y-18);C.lineTo(128+(rand()-.5)*y*1.12,y+32);C.lineTo(128,y+20);C.fill()}}
if(id==='sky'){let grad=C.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#514b97');grad.addColorStop(.67,'#e18495');grad.addColorStop(1,'#ffdd89');rect(0,0,256,256,grad)}
// Painted mortar repairs, softened drip marks and salt bleaching.
if(!scene&&id==='brick'){
 for(let j=0;j<16;j++)for(let k=-1;k<6;k++){
  let x=k*51+(j%2)*25,y=j*16,s=(j*19+k*37+94)%13
  rect(x,y,50,15,s<3?'#dd997139':s===8?'#39213177':'#95484019')
  rect(x,y+13,50,2,'#22152759')
  for(let q=0;q<s;q++)rect(x+(11*q+j*9)%42,y+(q*7+j)%13,2+q%7,1,'#efb59125')
 }
}
if(!scene&&id==='road')for(let i=0;i<118;i++){
 rect((i*43)%256,(i*31)%256,9+i%38,1+i%3,i%5?'#211e2e26':'#aca6b52f')
}
// Scars follow the material, so they stay put when the camera moves.
if(!scene){
 if(id==='brick'||id==='roof'||id==='wood'){
  for(let i=0;i<74;i++){
   let x=rand()*256,y=rand()*256
   rect(x,y,1+rand()*4,rand()*37,'#241c251d')
   rect(x,y,rand()*8,1,rand()<.5?'#f4d3a63b':'#1e1a2755')
  }
  if(id==='roof')for(let x=0;x<256;x+=16){
   rect(x+4,0,2,256,'#eedcb933')
   for(let j=0;j<4;j++){
    rect(x+6,j*64+7,2,2,'#211a27')
    rect(x+5,j*64+9,3,rand()*28,'#8b432843')
   }
  }
 }
 if(id==='road'||id==='concrete'){
  for(let n=0;n<4;n++){
   let x=rand()*256,y=rand()*256
   for(let j=0;j<17;j++){
    let dx=rand()*9-3,dy=rand()*6
    C.beginPath();C.moveTo(x,y);C.lineTo(x+=dx,y+=dy)
    C.strokeStyle='#1f182941';C.lineWidth=.5+rand()*1.7;C.stroke()
   }
  }
  for(let n=0;n<280;n++)rect(rand()*256,rand()*256,rand()*6,rand()*2,n%2?'#352e4145':'#f7e6c62b')
 }
}
if(id!=='white'&&id!=='tree'){
 let tx=i%8*256,ty=Math.floor(i/8)*256,a=C.getImageData(tx,ty,256,256);for(let k=0;k<a.data.length;k+=4){let r=(rand()-.5)*(id==='sky'?5:id==='road'?38:26);for(let j=0;j<3;j++)a.data[k+j]+=r}C.putImageData(a,tx,ty)}
})}
// Reuse the two interior-only floor and ceiling slots while on the street.
function shopGlass(){
 loungeGlass()
 tile('flat',1536,0,256,256,()=>{
  rect(0,0,256,256,'#ffe9c2')
  for(let i=0;i<17;i++){
   rect(0,i*11,256,6,'#965447');rect(0,i*11,256,2,'#d2865c')
  }
  for(let x of [31,221])rect(x,0,3,184,'#603635')
  rect(0,184,256,9,'#6b3d35')
  rect(48,221,47,35,'#4b3030')
  for(let i=-2;i<=2;i++){
   C.save();C.translate(71,224);C.rotate(i*.59);rect(-5,-36,10,39,'#463036');C.restore()
  }
 })
}
function townSigns(){
 // The last sixteen rows sit below the covers. Keep these cards legible at 360p.
 ;['PHONE','LOCAL  25¢','ROUTE  06','LAKE ROAD','ROOM  6','WASH  75¢','DELIVERIES','MAPLE ST','SIDE A','SONG LIST','LAST CALL','UNLEADED','$ 0.89','ON AIR','REWIND','P.L. SANITATION'].forEach((word,i)=>{
  tile('card'+i,i*128,1008,128,16,()=>{
   rect(0,0,128,16,['#286261','#663532','#c98848','#224953'][i%4])
   C.font='bold 13px monospace';C.textAlign='center';C.fillStyle='#fff1bf';C.fillText(word,64,12,112)
  })
 })
 // KPLK station card in the gap directly under the street portraits.
 tile('ident',1984,384,64,64,()=>{
  rect(0,0,64,64,'#1c273a')
  ;['#ede2bd','#dfae45','#62b3b0','#638063','#b66172','#ae4b39','#425a91'].forEach((c,i)=>rect(4+8*i,5,8,12,c))
  let k=[17,18,20,24,20,18,17]
  ;[k,[30,17,17,30,16,16,16],[16,16,16,16,16,16,31],k].forEach((rows,i)=>
   rows.forEach((bits,y)=>{for(let x=0;x<5;x++)if(bits&(16>>x))rect(6+i*14+x*2,22+y*3,2,3,'#ffdfa0')}))
  rect(5,47,53,1,'#e49671')
  C.fillStyle='#eee3bb';C.font='10px monospace';C.textAlign='center';C.fillText('PELL LAKE',32,58,54)
 })
 // Free strip below print0..print5 (y=452) and above s0..s3 (y=512); leaves the tree slot (1792,0,256,256) intact.
 ;['P E L L   R X','LAUNDRY','LAKE  RD','BUS  06','VACANCY','ICE','LATE FEES','24  HRS'].forEach((word,i)=>{
  tile('town'+i,1024+i*128,454,128,56,()=>{
   C.scale(128/244,56/37)
   rect(0,0,244,37,['#684932','#3a777a','#235047','#d8b267','#511932','#a6c4cf','#754039','#253546'][i])
   for(let y of [2,34])rect(3,y,238,1,'#ffe5ae88')
   C.textAlign='center';C.fillStyle=i===3||i===5?'#23232f':'#ffe3aa'
   C.font='bold 27px "LR Dot", monospace';C.fillText(word,122,28,216)
   for(let j=1;j<90;j++)rect(j*59%243,j*41%36,j%15,1,'#40223455')
  })
 })
}
function materials(){
 ['white','brick','road','roof','wood','carpet','ceiling','tree','sky','concrete'].forEach((m,i)=>material(m,i,['#fff','#392628','#545461','#348685','#714432','#645067','#ccc6b6','#222','#111','#a29989'][i]));
 if(!scene)shopGlass()
 if(scene===1)videoPrints()
 if(scene===2)loungePrints()
 signs()
 // Painted face maps. Indoors they sit in row 1 (512..992,256..352); on the street
 // grove0/grove1 occupy that band, so the two shop clerks (face0/face1) sit in the free
 // 64px column to the right of print0..print5 (1984..2048,256..384).
 function paintFace(i,x,y,size){
  tile('face'+i,x,y,size,size,()=>{
   if(size!==96)C.scale(size/96,size/96)
   // Painted lighting and planes, at the same 96px budget as the old faces.
   let skin=['#d19770','#bc8059','#e5aa83','#996449','#e1aa80'][i]
   let hair=['#736158','#312320','#502f26','#302320','#704934'][i]
   rect(0,0,96,96,skin)
   function shape(col,points){
    C.fillStyle=col;C.beginPath();C.moveTo(points[0],points[1])
    for(let j=2;j<points.length;j+=2)C.lineTo(points[j],points[j+1])
    C.fill()
   }
   shape('#63352761',[0,0,20,0,13,44,26,65,40,94,0,96])
   shape('#ffe0ad6b',[51,11,76,19,82,35,61,31,56,47,48,44])
   shape('#71362970',[47,37,51,36,57,62,45,65,43,60,50,59])
   shape('#ffdeb267',[41,57,46,38,49,58])
   shape('#54291e88',[12,69,41,87,72,84,87,65,79,95,21,96])
   for(let a of [27,67]){
    let q=a===27?1:-1
    shape('#52291b66',[a-14,36,a+12,34,a+9,48,a-9,48])
    shape(hair,[a-12,31+q*2,a+8,31-q*2,a+13,36,a-10,35+q])
    rect(a-9,41,17,5,'#ead3b1');rect(a-4,39,7,8,'#372326');rect(a-8,39,17,2,'#402420')
    rect(a-3,40,2,2,'#fff0dc');rect(a-8,49,15,2,'#89473077')
    rect(a-9,56,17,5,i===2?'#be565044':'#f39e7344')
    if(i===0){C.strokeStyle='#47393a';C.lineWidth=3;C.strokeRect(a-14,36,29,18)}
   }
   if(i===0){rect(41,39,12,3,'#403032');shape(hair,[30,71,36,64,54,63,65,71,51,69,48,67,44,69])}
   rect(36,73,23,2,i===2?'#842933':'#814531');rect(56,71,5,2,'#7a382a');rect(38,76,16,2,'#ffc9a6')
   shape(hair,[0,0,96,0,96,42,86,29,76,12,66,16,49,12,25,11,10,31,0,45])
   if(i===1||i===4)shape(hair,[12,2,89,1,63,16,22,29,32,18,5,33])
   if(i===2)shape(hair,[0,0,55,0,21,20,10,65,0,81])
  })
 }
 if(scene)for(let i=0;i<5;i++)paintFace(i,512+i*96,256,96)
 else{
  for(let i=0;i<2;i++)paintFace(i,1984,256+i*64,64)
  townSigns()
 }
 ;['LAKEVIEW','KPLK 1340','COURIER','MOTEL','PIE  $2','VIDEO  CLUB'].forEach((name,i)=>tile('print'+i,1024+i%3*320,256+Math.floor(i/3)*100,320,96,()=>{
  rect(0,0,320,96,i===2?'#d4c6a9':'#3f3030')
  C.fillStyle=i===2?'#312824':'#ffde99';C.font='bold 52px Georgia';C.textAlign='center';C.fillText(name,160,66,300)
 }))
}
// Big painted and neon signs use the serif; small shelf and window cards use the pixel face, which stays legible tiny.
function prefsName(k,def){try{let p=JSON.parse(localStorage.getItem(k)||'{}'),n=p&&(p.storeName||p.barName);return typeof n==='string'&&n.trim()?n.trim().slice(0,28):def}catch(e){return def}}
// The same hand-painted sunset appears on the hoarding and the shop's in-house tape.
// Use the indoor brick and road slots. Keep the town's random sequence untouched.
function videoPrints(){
 let seed=498
 function noise(){seed=seed*16807%2147483647;return seed/2147483647}
 function fir(x,y,h,c){
  rect(x-1,y-h,2,h,c)
  for(let i=1;i<=5;i++){
   let w=i*h*.049,b=y-h+i*h*.18
   C.fillStyle=c;C.beginPath();C.moveTo(x,b-h*.36);C.lineTo(x-w,b);C.lineTo(x+w,b);C.fill()
  }
 }
 tile('inlet',256,0,512,144,()=>{
  const sky=C.createLinearGradient(0,0,0,92)
  ;['#524573','#b46a7e','#fd9968','#ffda89'].forEach((c,i)=>sky.addColorStop(i/3,c))
  rect(0,0,512,144,sky)
  for(let i=0;i<68;i++)rect(noise()*512,noise()*62,noise()*54,1+noise()*2,'#ffc49855')
  for(let i=-26;i<=26;i++){
   let r=Math.sqrt(677-i*i)
   if(i<6||i%5>0)rect(239-r,43+i,r*2,1,'#fff0af')
  }
  for(let i=0;i<3;i++)for(let x=0;x<512;x++){
   let y=54+i*17+Math.sin(x*.046+i)*8+Math.sin(x*.13)*3+Math.cos(x*.022+i)*14+noise()*3
   if(!i)y-=Math.max(0,40-Math.abs(x-326)*.7,32-Math.abs(x-128)*.62)
   rect(x,y,1,110,['#875773','#514564','#283951'][i])
   if(!i&&y<42)rect(x,y,1,(42-y)*(.4+noise()*.38),'#ffd3aa')
   if(i===2&&x%3===0)fir(x,y+4,5+noise()*9,'#283951')
  }
  rect(0,95,512,49,'#486379')
  for(let i=0;i<480;i++){
   let y=noise()*48,x=i%2?239+(noise()-.5)*(50+y*2):noise()*512
   rect(x,95+y,noise()*18,1,Math.abs(x-239)<25+y*.36?'#ffb77c':['#323952','#a8878a','#695675'][i%3])
  }
  for(let s of [0,1])for(let i=0;i<178;i++){
   let x=s?511-i:i,y=101+Math.sin(i*.047)*3+i*.06
   rect(x,y,1,6,'#182d40')
   if(i%3===0)fir(x,y+1,5+noise()*(1-i/178)*35,'#182d40')
   if(noise()<.12){rect(x,y-4,3,2,'#ffce81');rect(x,y+8,2,4,'#eb9565')}
  }
  for(let i=0;i<68;i++){
   let x=noise()*512,h=6+Math.pow(Math.abs(x-256)/256,4)*noise()*142
   fir(x,153,h,'#102531')
  }
  for(let y=0;y<144;y+=4)rect(0,y,512,1,'#3120461a')
 })
 tile('tape',256,144,144,112,()=>{
  C.drawImage(C.canvas,414,3,158,138,0,0,144,112)
  rect(0,0,144,112,'#22498555')
  C.font='bold 12px monospace';C.fillStyle='#fffadd';C.fillText('PLAY >',10,20)
  C.font='italic bold 22px Georgia,serif';C.fillText('Pell Lake',22,86,108)
  for(let y=0;y<112;y+=3)rect(0,y,144,1,'#08123155')
 })
 // Runs of spine-out library copies break up the repeated face-out art.
 for(let j=0;j<3;j++)tile('spines'+j,400+120*j,176,120,76,()=>{
  rect(0,0,120,76,'#181822')
  for(let i=0;i<10;i++){
   let x=i*12+1,y=2+Math.floor(noise()*6)
   rect(x,y,10,76-y,['#7b352b','#202f46','#262128','#434638','#9b713e','#191923'][Math.floor(noise()*6)])
   rect(x+1,y+3,8,6,i%3?'#dfb969':'#ab4a37')
   rect(x+2,59,6,12,'#d2b891')
   for(let k=0;k<7;k++)rect(x+3,y+12+k*5,4,1+noise()*3,noise()<.5?'#dbbf98':'#b39281')
  }
 })
 ;['COMEDY','DRAMA','ACTION','STAFF PICKS'].forEach((name,i)=>tile('genre'+i,400+i*92,144,92,32,()=>{
  rect(0,0,92,32,['#84482f','#513554','#204454','#993f28'][i])
  C.font='bold 16px sans-serif';C.textAlign='center';C.fillStyle='#ffe9be';C.fillText(name,46,22,84)
 }))
}
// The lounge's brass crescent and the little four-point stars on its glass.
function sparkle(x,y,r,c){
 C.fillStyle=c;C.beginPath();C.moveTo(x,y-r)
 for(let i=1;i<=8;i++){
  let a=i*Math.PI/4,d=i%2?r*.25:r
  C.lineTo(x+Math.sin(a)*d*.78,y-Math.cos(a)*d)
 }
 C.fill()
}
function moon(x,y,r,bg){
 C.fillStyle='#ffcf76';C.beginPath();C.arc(x,y,r,0,Math.PI*2);C.fill()
 C.fillStyle=bg;C.beginPath();C.arc(x+r*.4,y-r*.29,r*.86,0,Math.PI*2);C.fill()
 sparkle(x+r*.52,y-r*.12,r*.45,'#fff4c4')
}
function loungeGlass(){
 // Opposite ends of the same room, the back bar on the left and booth on the right.
 for(let i=0;i<2;i++)tile('pane'+i,1280+128*i,0,128,160,()=>{
  let g=C.createLinearGradient(0,0,0,160)
  g.addColorStop(0,'#24182b');g.addColorStop(.54,i?'#e88a60':'#efaa62');g.addColorStop(1,'#56253c')
  rect(0,0,128,160,g)
  if(!i){
   for(let j=0;j<3;j++){
    let y=66+30*j
    rect(0,y,128,4,'#391f2c');rect(0,y+4,128,2,'#ffcf89')
    for(let k=0;k<12;k++){
     let x=k*10+j,h=9+(k*13+j*5)%12
     if((k+3*j)%7===0)continue
     rect(x,y-h,7,h,'#3b2429');rect(x+2,y-h-6,3,7,'#382634');rect(x,y-h+4,7,5,'#c38150')
    }
   }
  }else{
   for(let j=0;j<9;j++)rect(j*15,97,14,55,j%2?'#84253e':'#73233b')
   rect(0,96,128,3,'#ed9457');rect(27,120,94,5,'#381d28');rect(64,125,6,28,'#431e29')
   for(let x of [47,75]){rect(x,102,6,18,'#381731');rect(x+1,98,3,6,'#381731')}
   for(let x of [12,87]){
    rect(x,51,26,37,'#682031');rect(x+3,54,20,28,'#361c31');sparkle(x+12,67,8,'#f4be7e')
   }
  }
  for(let x of [0,9,111,120]){rect(x,0,9,160,'#611b34');rect(x,0,3,160,'#ce594b')}
  let x=i?59:39,h=i?59:27
  rect(x,0,2,h,'#281627')
  for(let j=0;j<17;j++)rect(x-9-j*.54,h+j,18+j*1.08,1,j%5?'#ffbb61':'#cd7045')
  rect(x-19,h+17,38,4,'#fff5bb')
  rect(0,143,128,17,'#281830')
  C.rotate(.33);rect(86,-52,12,206,'#ffe1ad28');rect(103,-52,4,206,'#ffe1ad20')
 })
 tile('lobby',1280,160,128,96,()=>{
  rect(0,0,128,96,'#492138');moon(60,44,36,'#492138')
  for(let x of [16,110])sparkle(x,62,10,'#ffc88e')
  rect(0,89,128,2,'#ffce87')
 })
 tile('bill',1408,160,128,96,()=>{
  rect(0,0,128,96,'#391d30');rect(5,5,118,86,'#fcd893')
  C.textAlign='center';C.font='bold 28px sans-serif';C.fillStyle='#632137'
  C.fillText('OPEN',64,37);C.fillText('MIC',64,69)
  rect(12,76,104,5,'#aa423f')
 })
}
// The bar can use the whole cover row. Only the two boards change after startup.
function lakeAtNight(){
  let g=C.createLinearGradient(0,0,0,164)
  g.addColorStop(0,'#100f2a');g.addColorStop(.5,'#283461');g.addColorStop(.82,'#875275');g.addColorStop(1,'#ff9a65')
  rect(0,0,640,200,g)
  for(let i=0;i<94;i++){
   let x=i*193%640,y=(i*43+i*i*13)%128
   if(i%7===0)sparkle(x,y,3+i%5,'#ffc38e')
   else rect(x,y,2,2,'#fbdbbd')
  }
  for(let x=0;x<640;x++){
   let h=133+12*Math.sin(x*.024)+7*Math.sin(x*.058)+3*Math.sin(x*.34)
   rect(x,h,1,56,'#33294b')
   rect(x,151+6*Math.cos(x*.036)+2*Math.sin(x*2),1,20,'#181b36')
  }
  rect(0,162,640,38,'#2c294a')
  for(let i=0;i<63;i++){
   let x=i*73%640,y=153+Math.sin(i)*4
   rect(x,y,3,2,'#ffc079');rect(x,165,2,i%9,'#af6871')
   rect(i*137%640,164+i*13%35,7+i%26,2,'#7b5169')
  }
}
function loungePrints(){
 tile('nightfall',0,816,640,200,lakeAtNight)
 tile('folio',640,816,256,160,()=>{
  rect(0,0,256,160,'#631e31');rect(7,7,242,146,'#e6b973');rect(10,10,236,140,'#631e31')
  moon(124,48,29,'#631e31')
  C.font='bold 39px Georgia,serif';C.textAlign='center';C.fillStyle='#fff0c2';C.fillText('SONGBOOK',128,124,222)
 })
 tile('clubphone',896,816,128,176,()=>{
  rect(0,0,128,176,'#ffdea0');rect(6,6,116,164,'#351e32')
  rect(42,23,44,73,'#ffdea0');rect(46,31,36,53,'#391e37');moon(63,57,15,'#391e37')
  C.textAlign='center';C.font='bold 24px sans-serif';C.fillStyle='#ffe099'
  C.fillText('PHONE',64,128);C.fillText('REQUESTS',64,154,104)
 })
 chalk([],[])
}
function chalk(names,photos){
 tile('nextup',1024,816,256,192,()=>{
  rect(0,0,256,192,'#1c2834')
  C.textAlign='center';C.fillStyle='#ffcd89';C.font='bold 38px Georgia,serif';C.fillText('Up next',128,43)
  for(let x of [28,227])sparkle(x,30,13,'#ef9a83')
  rect(12,55,232,2,'#c88e67')
  if(!names.length){
   C.fillStyle='#f1e5c3';C.font='italic 30px Georgia,serif'
   C.fillText('Taking',128,108);C.fillText('requests',128,145)
  }
  names.slice(0,3).forEach((n,i)=>{
   rect(12,66+i*41,232,34,i?'#f0ddb4':'#ffc87b')
   C.fillStyle='#411e30';C.font='bold 25px sans-serif';C.fillText((i+1)+'   '+n,128,92+i*41,212)
  })
 })
 tile('regulars',1280,816,320,192,()=>{
  rect(0,0,320,192,'#522939')
  C.textAlign='center';C.fillStyle='#ffd598';C.font='italic bold 34px Georgia,serif';C.fillText('The regulars',160,43)
  if(!photos.length){
   for(let i=0;i<5;i++){
    let x=40+i*60
    C.fillStyle='#241d30';C.beginPath();C.arc(x,112,36,0,Math.PI*2);C.fill()
    C.fillStyle=i%2?'#e9a464':'#c34e52';C.beginPath();C.arc(x,112,15,0,Math.PI*2);C.fill()
    rect(x-2,110,4,4,'#401c2b')
   }
  }
  photos.slice(0,4).forEach((name,i)=>{
   C.save();C.translate(45+76*i,111);C.rotate(i%2?.08:-.09)
   rect(-36,-49,72,109,'#ffe6c0');rect(-31,-44,62,72,'#312543')
   C.drawImage(C.canvas,512+(2+i%3)*96,256,96,96,-24,-39,48,54)
   rect(-27,13,54,14,i%2?'#a34242':'#266668')
   C.fillStyle='#361d2a';C.font='bold 17px sans-serif';C.fillText(name,0,49,64)
   rect(-4,-50,8,9,'#de553b');C.restore()
  })
 })
}
function signs(){
 const SERIF='"LR Sign", Georgia, serif',DOT='"LR Dot", "Courier New", monospace';
 let store=prefsName('fnv-prefs','Friday Night Video'),bar=prefsName('snk-prefs','Saturday Night Karaoke').replace(/\s*karaoke$/i,'')||'Saturday Night';
 let labels=[
  [store,'#f1e4c2','#1c3a33','700 70px '+SERIF,6],
  [bar,'#ffd0d4','#3a1622','italic 600 78px '+SERIF,18],
  ['K A R A O K E','#f3d9a8','#5a2234','700 58px '+SERIF,8],
  ['NEW RELEASES','#efe6cf','#1d2c48','48px '+DOT,2],
  [scene===1?'BROWSE':'ACTION','#efe6cf','#1d2c48','48px '+DOT,2],['COMEDY','#efe6cf','#1d2c48','48px '+DOT,2],['FAVOURITES','#efe6cf','#1d2c48','48px '+DOT,2],
  ['OPEN','#ff7861','#1d101b','bold 83px sans-serif',9],
  ['RETURNS','#201e26','#e8c36a','bold 77px sans-serif',0],
  ['STAFF PICKS','#efe6cf','#24403a','48px '+DOT,2],
  ['','','#221d30','',0], // spare panel used by the lounge cutaways
  ['BE KIND  REWIND','#1f2a44','#e8c36a','bold 68px sans-serif',0]];
 labels.forEach(([txt,fg,bg,font,blur],i)=>tile('s'+i,i%4*512,512+Math.floor(i/4)*96,512,96,()=>{rect(0,0,512,96,bg);
 if(i===10){
  // Smaller copy of the cloth for the street's two lounge cameras.
  if(!scene){C.scale(512/640,96/200);lakeAtNight()}
  return
 }
 if(i===1||i===2){
  const ink='#26172d'
  rect(0,0,512,96,ink)
  if(i===1){
   moon(51,47,39,ink)
   for(let x of [17,86,486])sparkle(x,x===86?21:67,9,'#ed907e')
   C.font='italic 600 77px '+SERIF;C.textAlign='center';C.textBaseline='middle'
   C.fillStyle='#b13557';C.fillText(txt,285,55,378)
   C.fillStyle='#ffdfac';C.fillText(txt,283,48,378)
  }else{
   for(let x of [8,409])for(let j=0;j<3;j++)rect(x,29+j*17,95,5,j===1?'#ffbd6b':'#d8586d')
   C.font='bold 75px sans-serif';C.fillStyle='#ff8990';C.textAlign='center';C.fillText(txt,256,76,284)
  }
  return
 }
 if(i===0){
  rect(0,0,512,96,'#103436')
  ;['#ffdf91','#ec944b','#bb4630'].forEach((c,k)=>{
   rect(0,4+k*4,512,3,c);rect(0,81+k*4,512,3,c)
   rect(0,40+k*7,42,5,c)
  })
  for(let j=-38;j<=38;j++){
   let r=Math.sqrt(1445-j*j)
   if(j<0||j%8<6)rect(53-r,48+j,r*2,1,j<0?'#ffce68':j<16?'#f78c39':'#df5131')
  }
  for(let [x,y] of [[26,53],[74,58],[35,37],[66,41]]){
   C.fillStyle='#103436';C.beginPath();C.moveTo(x,y);C.lineTo(x-14,81);C.lineTo(x+14,81);C.fill()
  }
  C.fillStyle='#fff7c4';C.beginPath();C.moveTo(45,26);C.lineTo(45,69);C.lineTo(67,48);C.fill()
  C.textAlign='center';C.textBaseline='middle';C.font='italic 700 68px '+SERIF
  C.fillStyle='#a3472a';C.fillText(txt,298,55,399)
  C.fillStyle='#fff0c2';C.fillText(txt,296,49,399)
  for(let j=0;j<160;j++)rect(j*73%512,j*j%96,1+j%6,1,'#35232655')
  return
 }
 if(i===3||i===4||i===9){
  rect(0,0,512,96,i===3?'#912f24':'#124043')
  for(let k of [0,1,2])for(let x of [0,445])rect(x,27+k*17,67,11,['#ffda81','#ee8c3c','#db5130'][k])
  C.font='900 64px sans-serif';C.textAlign='center';C.textBaseline='middle';C.fillStyle='#fff0c5';C.fillText(txt,256,52,i===4?234:354)
  return
 }
 C.font=font;C.textAlign='center';C.textBaseline='middle';C.fillStyle=fg;C.shadowColor=fg;C.shadowBlur=blur;C.fillText(txt,256,52,i<3?464:484);C.shadowBlur=0}))
}
function cover(i,img){tile('m'+i,i%16*128,816+Math.floor(i/16)*192,128,192,()=>{if(img)C.drawImage(img,0,0,128,192);else{rect(0,0,128,192,'#222842');C.fillStyle='white';C.font='24px "LR Dot", monospace';C.fillText('VIDEO',4,88,120)}})}
let mesh=[],groups=[],lights=[],halos=[],dynHalos=[],staticMode=true,disposed=false;
const white=[1,1,1],navy=[.095,.27,.29],iron=[.086,.084,.106],amber=[1,.65,.3],warm=[1,.87,.66],red=[1,.13,.055];
let vertices=new Float32Array(163800),used=0,overflow=false;
function putV(x,y,z,cr,cg,cb,lr,lg,lb,u,v,t0,t1,t2,t3){
 if(staticMode){mesh.push(x,y,z,cr,cg,cb,lr,lg,lb,u,v,t0,t1,t2,t3);return}
 if(used+15>vertices.length){overflow=true;return}
 vertices[used++]=x;vertices[used++]=y;vertices[used++]=z;
 vertices[used++]=cr;vertices[used++]=cg;vertices[used++]=cb;
 vertices[used++]=lr;vertices[used++]=lg;vertices[used++]=lb;
 vertices[used++]=u;vertices[used++]=v;
 vertices[used++]=t0;vertices[used++]=t1;vertices[used++]=t2;vertices[used++]=t3;
}
function mul(a,k){return [a[0]*k,a[1]*k,a[2]*k]}
function shade(x,y,z,c){
 let base=z<0&&x>-11.5&&x<1.5?[.67,.56,.51]:[.57,.48,.57],s=[0,0,0];
 for(let l of lights){let d=((x-l[0])**2+(y-l[1])**2+(z-l[2])**2)/l[3];if(d<1){let a=(1-d)**2;for(let j=0;j<3;j++)s[j]+=a*l[4][j]}}
 if(y<.02&&z>1.7){
 let streak=.25+.75*rand(),strength=Math.exp(-.29*(z-1.7))*streak;
 let glow=(a,w)=>strength*Math.exp(-Math.pow((x-a)/w,2));
 let b=glow(-5,3),a=glow(7,1.75),e=glow(10.8,.78);
 s[0]+=a*1.35+b*.34+e*.88;s[1]+=a*.23+b*.33+e*.52;s[2]+=a*.15+b*.66+e*.15;
 if(Math.abs(x+9)<1.23&&z<6.28){s=mul(s,.32);base=mul(base,.32)}
 }
 if(scene&&y<.02){
  let shadows=scene===1?[[-3.85,-3,2,.85],[-.52,-4.42,2,.81],[3.52,-2.21,2.6,1.27],[-1.2,-.2,1.4,.8]]:[[-3.65,-2.21,2.6,1.27],[3.64,-.32,1.9,1.2],[-3.18,-.85,2,.68]]
  for(let [u,v,w,h] of shadows){let k=1-.78*Math.exp(-((x-u)**2/w**2+(z-v)**2/h**2));s=mul(s,k);base=mul(base,k)}
 }
 if(!scene&&y<.02&&z>=0&&z<1.77){
  let fall=.56+.44*Math.min(1,z*1.4)
  for(let u of [-11,-2.2,1,3,10,12.95])fall*=1-.7*Math.exp(-((x-u)**2+(z-.86)**2)*2.6)
  s=mul(s,fall);base=mul(base,fall)
 }
 if(!scene&&y<.02&&z<0){let dx=Math.min(Math.abs(-9-x),Math.abs(-5-x),Math.abs(-1-x));if(dx<1.75){let k=1-.65*Math.exp(-Math.pow((z+5)/.7,2))-.45*Math.exp(-Math.pow((z+11.6)/.7,2));s=mul(s,k);base=mul(base,k)}}
 if(c[0]<0)return [c,[0,0,0]];
 return [[c[0]*base[0],c[1]*base[1],c[2]*base[2]],[c[0]*s[0],c[1]*s[1],c[2]*s[2]]]
}
function lit(x,y,z,r,c,glow){lights.push([x,y,z,r*r,c]);if(glow)halos.push([x,y,z,glow,typeof c==='string'?c:c.map(v=>Math.max(0,Math.min(1,v))*255|0).join(',')])}
function quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i,j){
 let f=i/nx,h=j/ny,x=a[0]+b[0]*f+d[0]*h,y=a[1]+b[1]*f+d[1]*h,z=a[2]+b[2]*f+d[2]*h;
 if(grid){let k=shade(x,y,z,c);putV(x,y,z,k[0][0],k[0][1],k[0][2],k[1][0],k[1][1],k[1][2],f*u,h*v,t0,t1,t2,t3)}
 else putV(x,y,z,c[0],c[1],c[2],0,0,0,f*u,h*v,t0,t1,t2,t3)
}
function quad(a,b,d,tex,c=white,u=1,v=1,grid=0){
 let tile=textures[tex],t0=tile[0],t1=tile[1],t2=tile[2],t3=tile[3];
 let nx=grid?Math.ceil(Math.hypot(b[0],b[1],b[2])/grid):1,ny=grid?Math.ceil(Math.hypot(d[0],d[1],d[2])/grid):1;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i,j);
  quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i+1,j);
  quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i+1,j+1);
  quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i,j);
  quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i+1,j+1);
  quadPt(a,b,d,nx,ny,c,u,v,grid,t0,t1,t2,t3,i,j+1);
 }
}
function face(x,y,z,w,h,t,c=white,g=0,u=1,v=1){quad([x-w/2,y+h/2,z],[w,0,0],[0,-h,0],t,c,u,v,g)}
function side(x,y,z,w,h,t,c=white,g=0,u=1,v=1){quad([x,y+h/2,z-w/2],[0,0,w],[0,-h,0],t,c,u,v,g)}
function floor(x,y,z,w,d,t,c=white,g=0,u=1,v=1){quad([x-w/2,y,z-d/2],[w,0,0],[0,0,d],t,c,u,v,g)}
function box(x,y,z,w,h,d,c,t='white'){
 face(x,y,z+d/2,w,h,t,c);face(x,y,z-d/2,w,h,t,mul(c,.79));side(x-w/2,y,z,d,h,t,mul(c,.64));side(x+w/2,y,z,d,h,t,mul(c,.77));floor(x,y+h/2,z,w,d,t,mul(c,1.18));floor(x,y-h/2,z,w,d,t,mul(c,.43))
}
function batch(zone){let a=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);groups.push([a,mesh.length/15,zone]);mesh=[]}
function shelf(x,z,id){
 // Painted steel uprights, punched slots, brass edge and price tabs.
 for(let s of [-1,1]){
  box(x+s*1.504,.97,z+.36,.066,1.93,.27,navy)
  for(let n=0;n<17;n++)face(x+s*1.504,.2+n*.097,z+.497,.019,.045,'white',iron)
 }
 const pine=[.09,.26,.25]
 box(x,.96,z,3.04,1.92,.44,pine)
 box(x,1.86,z+.17,3.12,.364,.62,[.43,.24,.14],'wood')
 face(x,1.86,z+.49,3.05,.304,'white',pine)
 face(x,1.86,z+.496,2.7,.292,scene===1&&id===9?'genre'+Math.round((x+5)/3.35):'s'+(scene===1&&id===5?3:id),E([1,.91,.76]))
 face(x,2.024,z+.49,3.1,.027,'white',honey)
 for(let row=0;row<4;row++){
 let y=1.498-row*.389;
 for(let j of [-1,0,1]){
  let a=x+j*.967
  face(a,y-.183,z+.486,.193,.041,'white',warm)
  face(a-.067,y-.183,z+.487,.041,.034,'white',wine)
  face(a+.016,y-.183,z+.487,.096,.009,'white',iron)
 }
 box(x,y-.184,z+.32,3.03,.045,.32,pine);face(x,y-.18,z+.484,3,.016,'white',[.83,.57,.14]);
 for(let j=0;j<12;j++){
 let xx=x+(j-5.5)*.243,k=id>=4&&id<=6?(j+row*7+id*5)%16:(j+row*12+id*3)%16;
 if(scene===1&&(id===9||row>=2)&&(j<4&&row%2===0||j>=8&&row%2===1)){
  if(j%4===0)face(xx+.3645,y,z+.334,.96,.333,'spines'+(row+id)%3,mul(white,.96-row*.07))
  continue
 }
 if(scene===1&&id!==9)box(xx,y,z+.286,.225,.337,.09,iron);else face(xx,y,z+.331,.225,.337,'white',iron)
 face(xx,y,z+.334,.213,.324,scene===1&&id===5&&row<2?'release'+(j*2+row):'m'+k,mul(white,.98-row*.075));
 }}
}
const district=typeof WORLD==='object'&&WORLD.district?WORLD.district():{lamp:true}
// A timber gable over the old shop, a pressed tin cornice on the brick hall.
// Keep the skyline asymmetric. All this geometry goes into the static batch.
function lakeRoad(){
 const trim=[.78,.65,.46],cedar=[.45,.28,.19],tin=[.22,.32,.34],slate=[.12,.17,.22]
 // Board and batten. The deep eaves catch the last light.
 for(let i=-22;i<=22;i++){
  let h=2.21-Math.abs(i)*.094,x=-5+i*.232
  face(x,4.43+h/2,-.34,.235,h,'wood',mul([.84,.95,.87],.86+.11*Math.sin(i*46)),.4)
  face(x-.107,4.43+h/2,-.316,.026,h,'white',cedar)
 }
 for(let s of [-1,1]){
  quad([-5,6.86,-.05],[s*5.57,-2.37,0],[0,0,-6],'roof',tin,5,3)
  quad([-5,6.86,-.04],[s*5.57,-2.37,0],[0,-.17,0],'white',trim)
  quad([-5,6.69,-.05],[s*5.57,-2.37,0],[0,-.089,0],'white',slate)
  quad([-5,5.1,-.27],[s*1.53,.87,0],[0,-.096,0],'white',cedar)
 }
 box(-5,4.54,-.22,13.57,.145,.42,tin)
 box(-5,4.445,-.19,13.48,.055,.42,trim)
 for(let x of [-5.48,-4.52]){
  box(x,5.43,-.21,.96,1.21,.19,slate)
  face(x,5.43,-.105,.828,1.08,'flat',E([.95,.73,.47]))
  for(let j of [-1,1])face(x+j*.412,5.43,-.09,.047,1.11,'white',trim)
  glow(x,5.39,.04,1.16,'255,173,88')
 }
 box(-5,4.84,-.052,2.13,.095,.28,cedar)
 for(let x of [-11.34,1.33]){
  box(x,1.47,.15,.24,2.95,.34,cedar,'wood')
  box(x,.28,.15,.39,.56,.42,tin)
 }
 box(-5,2.852,.64,13.53,.158,.26,slate)
 face(-5,2.887,.778,13.5,.04,'white',trim)
 for(let x of [-8.65,-1.32])box(x,.683,.106,5.72,.087,.32,cedar)
 // Recessed glazed doors, kick plates and a pair of worn handles.
 for(let x of [-5.42,-4.58]){
  for(let y of [.17,1.96,2.24])box(x,y,.055,.81,y<1?.31:.064,.1,navy)
  box(x,1.15,.061,.047,2.23,.084,iron)
  face(x,.116,.108,.737,.17,'white',trim)
 }
 box(-5,1.12,.07,.075,2.26,.12,navy)
 for(let x of [-5.12,-4.88])box(x,1.09,.172,.039,.398,.055,E(honey))
 floor(-5,.014,.51,1.81,.84,'white',slate)
 for(let j=0;j<9;j++)floor(-5,.018,.18+j*.08,1.65,.018,'white',iron)
 // A bus stop seat with one freshly replaced board.
 for(let x of [-3.12,-1.34]){
  box(x,.26,1,.07,.52,.47,iron);box(x,.68,.788,.054,.59,.065,iron)
 }
 for(let j=0;j<3;j++){
  box(-2.23,.49,.88+j*.15,2.25,.074,.132,cedar)
  box(-2.23,.63+j*.143,.827,2.25,.115,.062,j===1?trim:cedar)
 }
 // Two courses of corbels, limestone lintels and a patched downpipe.
 box(7,6.76,-.063,9.31,.27,.56,cedar,'brick')
 box(7,6.943,0,9.58,.123,.69,tin)
 box(7,6.36,.12,9.27,.066,.37,trim)
 for(let j=0;j<28;j++)box(2.68+j*.32,6.56,.247,.147,.272,.163,cedar)
 for(let x of [4,7,10]){
  box(x,6.05,.107,1.69,.136,.33,trim)
  box(x,4.232,.094,1.79,.108,.41,cedar)
  for(let s of [-1,1])face(x+s*.756,5.13,.12,.063,1.73,'white',cedar)
 }
 for(let x of [2.69,11.31]){
  box(x,3.19,.17,.128,6.38,.163,tin)
  for(let h of [.47,2.1,4.23,6.15])box(x,h,.18,.166,.077,.21,iron)
 }
 box(9.14,7.24,-1.04,.91,1.51,.8,white,'brick')
 box(9.14,8.02,-1.04,1.13,.147,.97,slate)
 for(let x of [8.925,9.342])box(x,8.22,-1.04,.239,.323,.245,cedar)
 box(7,1.44,.216,1.17,1.09,.087,iron)
 face(7,1.44,.262,1.01,.951,'lobby',E(white))
 for(let x of [6.43,7.57])box(x,1.44,.276,.042,1.07,.042,honey)
 box(7,.507,.211,1.1,.51,.075,wine)
 face(7,.507,.255,1.02,.433,'white',[.236,.091,.123])
 for(let x of [6.09,7.91]){
  box(x,1.19,.21,.212,2.38,.34,wood)
  face(x,1.21,.389,.054,2.27,'white',honey)
  box(x,1.75,.399,.212,.57,.205,iron)
  face(x,1.75,.509,.153,.448,'white',E([1.23,.751,.38]))
  glow(x,1.75,.54,.865)
 }
 floor(7,.019,.719,1.96,1.017,'white',wine)
 for(let j=0;j<3;j++)floor(7,.022,.357+j*.35,1.91,.032,'white',honey)
 box(7,.117,.203,1.37,.148,.047,tin)
 // Wet kerb, pavement joints, storm drains and broken parking paint.
 for(let i=-8;i<=8;i++)floor(i*1.64,.009,.9,.022,1.73,'white',iron)
 for(let x of [-6.4,2.13,10.05]){
  floor(x,-.092,2.05,.84,.47,'white',iron)
  for(let i=-4;i<=4;i++)floor(x+i*.086,-.084,2.05,.027,.422,'white',tin)
 }
 for(let i=-4;i<=4;i++)for(let j=0;j<18;j++){
  let k=Math.sin(i*71+j*39)
  floor(i*3+.009*k,-.091,2.12+j*.246,.077+.019*k,.212+.031*k,'white',[.6,.55,.47],.85)
 }
}
// Each vista is a separate, immutable buffer. Only the selected one is drawn.
const world=typeof WORLD==='object'?WORLD:null
const season=world&&world.season?world.season():'autumn'
const winter=season==='winter',leaf=season==='autumn'?[.89,.44,.19]:season==='spring'?[.64,.79,.44]:[.29,.55,.36]
let decorations='auto'
try{decorations=JSON.parse(localStorage.getItem('fnv-prefs')||'{}').deco||'auto'}catch(e){}
const festive=decorations==='holiday'||(decorations==='auto'&&winter&&new Date().getMonth()===11)
const traces=world&&world.traces?world.traces():{wet:false,snow:false,week:0}

const frost=[.79,.81,.89],pine=[.15,.28,.28],tin=[.27,.36,.38]
function trees(){
 // Outside, two transparent foliage tiles occupy the portrait slots.
 for(let k=0;k<2;k++)tile('grove'+k,512+240*k,256,240,256,()=>{
  C.clearRect(0,0,240,256)
  let branch=(x,y,u,v,w)=>{C.strokeStyle='#4d3938';C.lineWidth=w;C.beginPath();C.moveTo(x,y);C.lineTo(u,v);C.stroke()}
  branch(120,256,117,31,10)
  for(let i=0;i<42;i++){
   let s=i%2?1:-1,y=192-i*4.1,len=k?y*.51:34+rand()*65
   let x=118+s*len,b=k?y+17:y-18-rand()*37
   branch(118,y,x,b,k?3:2)
   branch(x,b,x+s*(5+rand()*13),b-9-rand()*18,1)
   branch((118+x)/2,(y+b)/2,x-s*16,b-23,1)
   if(!k&&winter)continue
   for(let j=0;j<19;j++){
    let q=rand(),u=118+(x-118)*q,v=y+(b-y)*q
    C.fillStyle=k?(winter&&j%6===0?'#c8d3dc':j%2?'#365255':'#263e40'):['#e8d8b8','#bcac96','#f8efdc','#948a7a'][i%4]
    rect(u-11+rand()*7,v-14+rand()*15,12+rand()*14,6+rand()*10)
   }
  }
 })
}
function grove(x,y,z,h,k){
 face(x,y+h*.5,z,h*(k?.67:.91),h,'grove'+k,k||winter?white:leaf)
}
function horizon(){
 face(0,19,-45,90,54,'sky',[-2,-2,-2])
 for(let k=0;k<2;k++)for(let i=-40;i<=40;i++){
  let h=8+2.2*Math.sin(i*.18+k)+1.6*Math.cos(i*.28)+Math.sin(i*2)*.37-k*3
  face(i,h*.5-1,-39+k*6,1.1,h+2,'white',k?[.145,.2,.26]:[.29,.3,.43])
  if(k)grove(i,0,-32,h+rand()*3,1)
 }
}
function tower(x,y,z){
 for(let s of [-1,1]){
  box(x+s*1.16,y+3.46,z,.13,6.92,.16,iron)
  for(let j=0;j<3;j++)quad([x+s*1.15,y+j*2,z],[-s*2.3,2,0],[0,.079,0],'white',iron)
 }
 box(x,y+7,z,3.51,2.61,2.3,tin,'wood')
 for(let h of [5.76,6.12,8.18])box(x,y+h,z,3.63,.094,2.46,iron)
 face(x,y+7,z+1.16,3.18,.8,'print0',warm)
 for(let i=0;i<5;i++)box(x,y+8.32+i*.16,z,3.85-i*.77,.17,2.63-i*.51,wine)
}
// A short estate car in local coordinates. Its nose is +Z. Transform the
// submitted points in place so the tyres and beams follow the same bend.
function estate(x,y,z,yaw,grade,colour,low){
 const start=used,C=Math.cos(yaw),S=Math.sin(yaw)
 const paint=E(colour),rubber=E([.046,.042,.062]),glass=E([.106,.149,.197])
 floor(0,.032,0,1.79,4.19,'white',rubber)
 box(0,.565,0,1.69,.607,4.05,paint)
 box(0,1.069,-.31,1.542,.507,2.58,glass)
 box(0,1.365,-.37,1.566,.107,2.39,paint)
 quad([-.766,1.331,.806],[1.532,0,0],[0,-.474,.545],'white',glass)
 quad([-.765,1.31,.849],[1.53,0,0],[0,-.068,.081],'white',E([.244,.258,.317]))
 face(0,.575,2.04,.957,.238,'white',rubber)
 for(let j=0;j<3;j++)face(0,.501+.074*j,2.049,.835,.017,'white',tin)
 for(let j=0;j<4;j++)face(0,.949+.088*j,-1.606,1.432,.012,'white',tin)
 quad([-.57,.89,1.332],[.556,.086,-.085],[0,.019,0],'white',rubber)
 face(0,.605,-2.043,1.19,.08,'white',rubber)
 for(let end of [-1,1]){
  box(0,.313,end*2.026,1.748,.137,.115,rubber)
  face(0,.33,end*2.091,.424,.118,'white',E(warm))
  for(let side of [-1,1]){
   let u=side*.844,w=end*1.298
   ball(u,.291,w,.127,.319,.32,rubber,low?5:7)
   ball(side*.946,.291,w,.041,.167,.17,E([.35,.36,.39]),5)
   box(side*.78,1.08,end*.92-.348,.065,.47,.091,paint)
   face(side*.644,.625,end*2.045,.341,.171,'white',E(end===1?warm:red))
  }
 }
 for(let side of [-1,1]){
  box(side*.842,1.019,.826,.188,.107,.152,paint)
  for(let z of [-1.16,-.281])box(side*.861,.77,z,.02,.044,.152,rubber)
  box(side*.784,1.086,-.458,.052,.45,.085,rubber)
  box(side*.849,.532,0,.026,.061,3.83,rubber)
  quad([side*.759,1.327,.81],[.032,0,0],[0,-.476,.544],'white',paint)
 }
 for(let i=start;i<used;i+=15){
  let u=vertices[i],w=vertices[i+2],dz=w*C-u*S
  vertices[i]=x+u*C+w*S
  vertices[i+1]+=y+grade*dz
  vertices[i+2]=z+dz
 }
 for(let side of [-1,1]){
  let u=.644*side,w=C<-.5?-2.06:2.06,dz=w*C-u*S
  if(w<0)dynHalos.push([x+u*C+w*S,y+.625+grade*dz,z+dz,.493,'255,66,38',.38])
  else dynHalos.push([x+u*C+w*S,y+.625+grade*dz,z+dz,.77,'255,222,147',.51])
 }
 if(C>-.5)dynHalos.push([x+3.67*S,y+.09+grade*3.67*C,z+3.67*C,1.78,'255,203,124',.26,1.3,.24])
}
function localTraffic(now,road,low){
 // One passage per block of town time. No timer or replay on camera entry.
 let seconds=now.getTime()/1000,span=road?79:127,block=Math.floor(seconds/span)
 let elapsed=seconds-block*span-(block*17%29)
 if(elapsed<0||elapsed>16)return
 let outbound=block%3===1
 let body=[[.435,.191,.136],[.224,.339,.338],[.363,.368,.446],[.542,.422,.251]][block%4]
 if(road){
  let i=outbound?-4+elapsed*1.83:24-elapsed*1.94
  if(i< -4||i>24)return
  let slope=-.485*Math.cos(i*.25)/1.74
  estate(1.94*Math.sin(i*.25)-.25+(outbound?1.91:-1.56),i*.087,8-i*1.74,
    Math.atan(slope)+(outbound?Math.PI:0),-.05,body,low)
 }else{
  let x=outbound?37-elapsed*3.36:-8+elapsed*3.36
  estate(x,-.095,outbound?2.79:1.47,outbound?-Math.PI/2:Math.PI/2,0,body,low)
 }
}
function roadView(){
 horizon()
 floor(0,-.08,-9,60,44,winter?'white':'concrete',winter?frost:[.47,.47,.39],0,12,12)
 let centre=i=>1.94*Math.sin(i*.25)-.25
 for(let i=-2;i<22;i++){
  let x=centre(i),z=8-i*1.74,y=i*.087,d=[centre(i+1)-x,.087,-1.74]
  quad([x-3.44,y,z],[6.88,0,0],d,'road',white,2,1)
  for(let a of [-3.19,-.08,.08,3.19])quad([x+a,y+.013,z],[.054,0,0],d,'white',Math.abs(a)>1?warm:honey)
  for(let s of [-1,1]){
   quad([x+(s<0?-18:3.44),y-.017,z],[14.56,0,0],d,'concrete',winter?frost:[.45,.42,.44],4,1)
   if(i>10||s>0&&i<5)grove(x+s*(5+rand()*6),y,z,5+rand()*6,i%4?1:0)
   if(i%3===0)box(x+s*3.77,y+.42,z,.1,.84,.12,tin)
   if(i>9)quad([x+s*3.76,y+.64,z],[0,.16,0],d,'white',tin)
  }
 }
 // Two-storey motor court, open gallery and lit stair treads on the left.
 box(-8,3,-6,12,5.75,5,white,'brick')
 for(let h of [.42,3.02,5.91]){
  box(-8,h,-3.15,12.4,.17,2.6,winter?frost:tin)
  if(h>5)continue
  for(let i=0;i<4;i++){
   let x=-12.33+i*2.92
   box(x,h+1.1,-3.39,.94,2.14,.18,navy)
   face(x+.17,h+1.31,-3.29,.22,.11,'white',honey)
   face(x+1.39,h+1.39,-3.37,1.41,1.33,'flat',i===2&&h>1?tin:E(warm))
   box(x-.53,h+1.25,-2,.082,2.55,.082,wood)
   face(x+.12,h+2.23,-3.15,.63,.081,'white',E(warm));glow(x,h+2.21,-3.09,.9)
  }
 }
 for(let i=0;i<15;i++){
  box(-2.52-i*.253,.39+i*.18,-1.31,.271,.108,1.18,tin)
  box(-2.52-i*.253,.87+i*.18,-.78,.039,1,.041,iron)
 }
 quad([-2.43,1.35,-.78],[-3.86,2.74,0],[0,.088,0],'white',wood)
 box(-3.14,3.01,-.33,.17,6,.14,tin)
 box(-3.14,5.37,-.32,3.58,1.89,.3,wine)
 face(-3.14,5.75,-.156,3.39,.82,'print0',E(warm));face(-3.14,4.93,-.156,3.39,.78,'print3',E(peach))
 glow(-3.14,5.01,-.12,2.3,'255,108,72')
 // Service island under a striped canopy.
 for(let x of [6.7,10.1]){
  box(x,2.54,-7.1,.185,4.44,.23,iron)
  box(x,1.39,-6.69,.93,2.14,.62,wine)
  face(x,1.92,-6.36,.82,.79,'white',E(warm))
  face(x,1.97,-6.35,.58,.25,'white',iron)
  box(x,4.36,-6,1.78,.06,.27,E(warm));glow(x,4.25,-6,2.87)
 }
 box(8.74,4.67,-7.4,8,.43,4,wine)
 face(8.74,4.67,-5.38,7.93,.082,'white',E(honey))
 // Independent service station. The cool shop is open behind a row
 // of cans and oil bottles. The roller door next door is shut.
 box(10.38,2.09,-12,10,3.58,3,navy)
 box(10.38,3.922,-11.71,10.31,.18,3.73,winter?frost:tin)
 face(10.38,3.398,-10.456,9.98,.22,'white',E([.71,.25,.128]))
 for(let j=0;j<3;j++){
  let x=6.316+j*1.526
  face(x,1.956,-10.447,1.409,2.04,'white',E([.334,.56,.555]))
  face(x,2.799,-10.399,1.33,.093,'white',E([.84,1,.87]))
  for(let h=0;h<3;h++){
   face(x,1.113+h*.46,-10.343,1.381,.074,'white',iron)
   for(let i=0;i<7;i++){
    let u=x-.555+i*.183,b=1.152+h*.46,k=(j*5+i*7+h)%4
    let height=.189+.046*k
    face(u,b+height/2,-10.358,.145,height,'white',E([wine,tin,honey,pine][k]))
    face(u,b+.116,-10.307,.128,.065,'white',E(warm))
   }
  }
  face(x,2.616,-10.345,1.368,.069,'white',navy)
 }
 box(10.929,1.715,-10.441,1.392,2.69,.12,tin)
 face(10.929,1.998,-10.372,1.18,1.86,'white',E([.36,.54,.56]))
 face(10.929,2.461,-10.344,1.06,.352,'s7',E(white))
 box(10.513,1.649,-10.291,.063,.51,.089,iron)
 for(let i=0;i<12;i++)face(13.43,.534+i*.202,-10.433,3.28,.191,'white',mul(tin,1+.078*(i%2)))
 face(13.41,3.113,-10.411,3.41,.504,'card6',E(warm))
 for(let x of [6.7,10.1]){
  box(x,.352,-6.72,1.58,.151,1.66,tin)
  face(x,1.229,-6.359,.85,.364,'white',E([.71,.67,.511]))
  for(let j=0;j<3;j++)face(x-.203+j*.194,1.979,-6.33,.103,.158,'white',E(warm))
  for(let j=0;j<8;j++){
   let a=Math.PI*j/8,b=Math.PI*(j+1)/8
   limb([x+.64-.181*Math.cos(a),1.789-.982*Math.sin(a),-6.541],
    [x+.64-.181*Math.cos(b),1.789-.982*Math.sin(b),-6.541],.037,iron)
  }
  box(x+.727,1.84,-6.54,.24,.09,.136,iron)
  for(let j=0;j<4;j++)face(x,1.061-j*.078,-6.352,.503,.024,'white',navy)
 }
 for(let j=0;j<7;j++)box(5.85, .384+j*.08,-9.752,.72,.074,.736,j%2?tin:iron)
 glow(8.14,2.64,-10.27,2.69,'138,219,201')
 tower(9,1,-21)
 for(let j=0;j<5;j++){
  let x=7.84+centre(j*4),z=3-j*6
  box(x,3.6+j*.32,z,.17,7.2,.16,wood)
  box(x,6.98+j*.32,z,1.94,.11,.12,iron)
  for(let s of [-.77,.77])quad([x+s,7+j*.32,z],[centre(j*4+4)-centre(j*4),.32,-6],[0,-.034,0],'white',iron)
 }
}
function lakeside(){
 horizon()
 floor(0,0,-12,72,47,'white',[.24,.34,.46])
 face(0,.25,-18,50,.59,'white',pine)
 // Broken reflections below the fir line, overlaid with running ripples.
 for(let i=0;i<76;i++){
  let x=(i-38)*.627
  floor(x,.002,-15.2,.677,3.6+rand()*3.1,'white',mul(pine,.77+rand()*.39))
 }
 for(let i=0;i<14;i++){
  let x=4.1+i*.54
  box(x,.27,-11.7,.17,.72,.17,wood)
  floor(x,.59,-11.7,.555,1.24,'wood',warm)
 }
 box(5.57,2.55,-11.7,.068,4.06,.068,iron)
 for(let j=0;j<10;j++)face(5.43-.128*j,3.72-j*.143,-11.69,.231*j+.061,.153,'white',warm)
 box(5.32,.76,-11.2,3.48,.43,.651,wine)
 face(5.32,.91,-10.868,3.48,.056,'white',warm)
 for(let i=0;i<37;i++)grove(i*1.35-24,.44,-22,3+rand()*4,1)
 for(let i=0;i<13;i++){
  let x=(i-6)*3.18,h=1.23+rand()*1.78
  if(i===3||i===6||i===10){grove(x,.49,-18.14,4+rand()*2,1);continue}
  face(x,.51+h/2,-19.2,2.94,h,'wood',[peach,tin,warm][i%3])
  box(x+.84,h+1,-19.25,.315,1.29,.373,wood)
  face(x,.98,-18.94,.481,1.08,'white',navy)
  for(let j=0;j<9;j++)face(x,h+.59+j*.117,-19,3.24-.36*j,.137,'white',winter?frost:iron)
  for(let s of [-.74,.74])face(x+s,1.4,-18.91,.54,.77,'flat',i%4||s>0?E(warm):iron)
  if(i%2)glow(x,1.41,-18.88,1.65)
 }
 tower(-9,.5,-24)
 // Timbers taper into the lake, with a brass lantern on the last pile.
 for(let j=0;j<29;j++)floor(-2,.37,7-j*.39,2.55,.378,'wood',mul(warm,.72+.25*rand()))
 for(let j=0;j<4;j++)for(let s of [-1,1])box(-2+s*1.31,.65,6-j*3.29,.22,1.38,.22,wood)
 box(-.69,1.61,-3.87,.27,.52,.29,E(honey));box(-.69,1.92,-3.87,.49,.13,.51,iron)
 glow(-.69,1.57,-3.87,1.47)
 for(let s of [-1,1]){
  box(s*8.36,.02,.3,7.2,.54,4.7,pine)
  if(winter)box(s*8.36,.31,.3,7.1,.065,4.6,[.69,.76,.79])
 }
 for(let s of [-1,1])for(let j=0;j<5;j++)grove(s*(6+rand()*2),.22,-1+j*.63,5+rand()*5,1)
 for(let j=0;j<13;j++){
  let x=2+j*.369
  floor(x,.05,5+Math.sin(j)*.3,.218,1.1,'white',pine)
  quad([x,0,4.3],[.037,0,0],[.092,.78+.32*Math.sin(j*2),0],'white',wood)
 }
 for(let i=0;i<55;i++)floor(rand()*28-14,.011,rand()*17-15,.33+rand()*1.63,.034,'white',[.36,.44,.54])
}
// Maple Lane, seen from the wash house, service lane and corner.
function porch(x,z,j){
 let trim=j%2?warm:tin
 box(x,2.64,z+.62,2.18,.16,1.49,trim)
 if(winter)box(x,2.751,z+.62,2.23,.084,1.54,frost)
 for(let s of [-1,1]){
  box(x+s*.89,1.38,z+1.19,.099,2.54,.097,trim)
  for(let y of [1.49,2.018])face(x+s*1.32,y,z+.066,1.046,.048,'white',wood)
  for(let u of [-1,1])face(x+s*1.32+u*.569,1.87,z+.065,.124,1.59,'wood',j%2?wine:navy)
 }
 for(let i=0;i<3;i++)box(x,.041+i*.115,z+1.529-i*.274,1.72,.135,.281,wood)
 box(x,2.39,z+.81,.13,.242,.132,E(honey))
 glow(x,2.32,z+1,1.67,'255,153,57')
 box(x+(j%2?-1.51:1.43),5.14,z-1.14,.46,1.89,.51,wine,'brick')
 if(j%2){
  face(x,4.39,z+.055,.64,.609,'flat',E(peach))
  face(x,4.39,z+.068,.053,.621,'white',wood)
 }
 if(festive&&j%3!==2)for(let k=0;k<19;k++)face(x-1.02+.112*k,2.579-.088*Math.sin(k*.52)**2,z+1.391,.056,.087,'white',E([mint,honey,peach][k%3]))
}
function maple(){

 horizon()
 for(let s of [-1,1])side(s*44,19,0,90,54,'sky',[-2,-2,-2])
 lit(-4,2.2,-1,6,[.45,.9,.79]);lit(5,3,-1,6,[1.64,.72,.35]);lit(16,4,0,8,[1.32,.74,.31])
 floor(5,-.1,-4,55,33,'road',white,1,18,11)
 for(let j=0;j<25;j++)grove(-15+j*1.67,0,-19-j%4,6+rand()*6,1)
 for(let j=0;j<6;j++){
  let x=11+j*4.86,z=-7-j%2*3
  box(x,1.97,z,4.3,4,4,[peach,tin,mint,warm,wine,tin][j],'wood')
  porch(x,z+2,j)
  for(let s of [-1,1]){
   quad([x,5.61,z+2.4],[s*2.5,-1.74,0],[0,0,-4.8],'roof',winter?frost:iron)
   quad([x,5.61,z+2.4],[s*2.5,-1.74,0],[0,-.17,0],'white',warm)
   for(let i=0;i<12;i++)face(x+s*(.09+i*.18),3.97+(12-i)*.065,z+2.02,.184,(12-i)*.13,'wood',tin)
   face(x+s*1.32,1.87,z+2.03,.98,1.33,'flat',j%3||s>0?E(warm):navy)
   face(x+s*1.32,1.87,z+2.055,.043,1.38,'white',iron)
  }
  box(x,.97,z+2.05,.93,2,.16,navy)
  face(x,1.54,z+2.14,.6,.52,'flat',E(peach))
  floor(x,-.05,z+4,1.54,4,'concrete',tin)
  if(winter)floor(x+2.35,-.06,z+4,3.1,3.1,'white',frost)
  grove(x+2.32,0,z+2.6,5+j%3,1)
 }
 for(let x of [17.11,25]){
  box(x,3.14,0,.155,6.48,.155,iron)
  box(x-.51,6.34,0,1.16,.13,.34,iron)
  box(x-.91,6.228,0,.44,.09,.29,E(warm));glow(x-.91,6.16,0,2.45)
 }
 for(let j=0;j<48;j++)if(j%11>1)box(10+j*.44,.46,-2.12,.36,1.06,.08,j%3?tin:wood)
 for(let y of [.35,.76])for(let j=0;j<4;j++)box(12.62+j*4.86,y,-2,3.96,.1,.09,iron)
 for(let i=0;i<15;i++)grove(-10-i*.64,0,-3-i%4,4+i%6,1)
 box(-4,2,-4.7,9,4,5,white,'brick')
 face(-4,1.53,-2.185,8.65,2.7,'white',E([.36,.49,.47]))
 box(-4,3.411,-.668,8.83,.918,.191,navy)
 face(-4,3.416,-.561,8.61,.779,'town1',E(white))
 box(-4,3.884,-.686,8.938,.086,.236,winter?frost:tin)
 box(-4,2.92,-1.42,9,.14,1.67,tin)
 for(let i=0;i<6;i++){
  let x=-7.46+i*1.18
  box(x,1,-1.63,1.14,1.83,.76,E([.53,.68,.58]))
  face(x,1.61,-1.235,1.06,.26,'white',navy)
  face(x-.52,.99,-1.243,.028,1.78,'white',iron)
  face(x,.256,-1.246,1.07,.082,'white',tin)
  face(x,1.786,-1.24,1.09,.026,'white',warm)
  for(let k=0;k<3;k++)face(x+.129+k*.101,1.59,-1.217,.061,.055,'white',k?tin:E(honey))
  face(x-.28,1.61,-1.22,.28,.056,'white',E(mint))
  for(let r of [.46,.39,.33])ball(x,.86,r===.46?-1.23:r===.39?-1.196:-1.154,r,r,.035,r===.46?iron:r===.39?tin:navy,8)
  box(x,2.575,-1.9,.96,.064,.18,E([.73,1,.94]))
 }
 for(let i=0;i<11;i++){
  let x=-8.63+i*.87
  box(x,3.968,-2.22,.844,.09,.36,winter?frost:tin)
  face(x,2.84,-1.27,.73,.059,'white',wood)
 }
 for(let i=0;i<5;i++)box(-8.21+i*2.09,1.4,-.62,.078,3,.107,iron)
 box(-4,.125,-.62,8.56,.49,.24,tin)
 box(-4,2.704,-.62,8.56,.097,.109,iron)

 box(.13,1.38,-.796,1.12,2.8,.209,tin)
 face(.13,1.58,-.677,.89,1.92,'flat',E([.64,.98,.89]))
 box(.41,1.28,-.627,.07,.48,.08,iron)
 for(let i=0;i<9;i++)floor(-4.27+i*.23,-.087,1,.86,.042,'white',E([.27,.37,.36]))
 face(-1,2.23,-.53,1.64,.37,'town7',E(warm))
 glow(-4,2.46,-.78,2,'154,239,201')
 // Steam plant and loading dock beside the laundry.
 box(5,2.76,-5,7.4,5.66,5,white,'brick')
 for(let x of [2.6,5,7.4]){
  face(x,4,-2.46,1.62,1.73,'flat',x===5?iron:E(warm))
  for(let j=0;j<5;j++)face(x,3.38+j*.29,-2.39,1.62,.055,'white',iron)
 }
 box(5,1.21,-2.42,2.18,2.5,.32,navy)
 box(5,2.82,-1.91,3.54,.18,1.64,tin)
 box(5,2.61,-2,.66,.16,.15,E(honey));glow(5,2.52,-1.9,1.67)
 for(let j=0;j<7;j++)box(7.4,.21+j*.382,-1.63,1.1,.36,1,wood,'wood')
 for(let j=0;j<3;j++)box(2.25+j*.37,2.87,-2.27,.19,6,.211,tin)
 box(3,.53,-.54,1.95,1.18,1.42,navy);box(3,1.15,-.54,2.07,.13,1.56,iron)
 for(let j=0;j<10;j++)floor(5.6+.084*j,-.079,.24,.052,.81,'white',iron)
}
function wash(t,view,low){
 if(view===9){
  for(let i=0;i<3;i++)dynHalos.push([-6.8+2.36*i,2.59,-1.18,1.15,'159,232,195',.19,1.82,.58])
 }
 if(view===9)for(let j of [0,2,3,5]){
  let x=-7.46+j*1.18,a=Math.floor(t*7)*.22+j*2
  for(let i=0;i<7;i++){
   let b=a+i*.66
   face(x+Math.sin(b)*.2,.86+Math.cos(b)*.19,-1.1,.151,.159,'white',E(mul([peach,tin,wine,frost][i%4],.53)))
  }
 }
 if(view===10)for(let j=0;j<(low?3:8);j++){
  let f=(j/(low?3:8)+t*.22)%1
  dynHalos.push([6+Math.sin(j+t*.55)*f*.35,1.8*f,.24,.21+.51*f,'244,221,190',.38*(1-f),1,1.8])
 }
 if(view===11){
  face(14.54,1.87,-7.96,.92,1.26,'flat',E([.47,.55+.11*Math.sin(Math.floor(t*4)),.96]))

 }
}

function waterLight(t,low){
 for(let i of [-5,-4,-2,-1,1,2,3,5])for(let j=0;j<(low?6:15);j++){
  let wave=Math.sin(j*9+i*4+t*1.37),z=-17+j*1.21+.31*wave
  floor(i*3.18*(8-z)/26.91+wave*.17,.024,z,.47+wave*.33,.18,'white',E(mul(warm,.8-j*.038)))
 }
 for(let j=0;j<8;j++)floor(-.69+j*.047,.026,-3.45+j*.46,.19+.13*Math.cos(t*2+j*4),.06,'white',E(amber))
}
// Street events use wall time. Opening a shop never restarts a performance.
// Authored OBJ components. Convert the indexed mesh once, use the same
// scratch space and the existing triangle stream for every pose.
const parts=__MODELS__,projected=new Float32Array(300)
for(let name in parts){
 let [v,ix]=parts[name],l=[]
 for(let i=0;i<v.length;i++)v[i]/=1000
 for(let j=0;j<ix.length;j+=3){
  let a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3
  let x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
  let u=v[c]-v[a],h=v[c+1]-v[a+1],w=v[c+2]-v[a+2]
  let X=y*w-z*h,Y=z*u-x*w,Z=x*h-y*u
  l.push(.78+(.29*Y-.19*X+.15*Z)/(Math.hypot(X,Y,Z)||1))
 }
 parts[name].push(l)
}
function part(name,x,y,z,c,yaw=0,pitch=0){
 let [v,ix,l]=parts[name],p=projected,C=Math.cos(yaw),S=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch),tile=textures.white
 for(let i=0;i<v.length;i+=3){
  let depth=v[i+2]*a+v[i+1]*b
  p[i]=x+C*v[i]+S*depth;p[i+1]=y+a*v[i+1]-v[i+2]*b;p[i+2]=z-S*v[i]+C*depth
 }
 for(let j=0;j<ix.length;j++){
  let i=ix[j]*3,f=l[(j/3)|0]
  putV(p[i],p[i+1],p[i+2],c[0]*f,c[1]*f,c[2]*f,0,0,0,0,0,tile[0],tile[1],tile[2],tile[3])
 }
}
function ramp(a,b,n){let f=Math.max(0,Math.min(1,(n-a)/(b-a)));return f*f*(3-2*f)}
// Mara, in a plum parka and mustard scarf. Hip and knee joints share
// endpoints so the soles stay planted as she lowers herself onto the seat.
function mara(x,y,z,yaw,t,walk,sit,look,litByDoor,run){
 let C=Math.cos(yaw),S=Math.sin(yaw),stride=walk*Math.sin(t*5.45)
 let hip=y+.85-.282*sit+.024*Math.abs(stride),lum=.47+.47*litByDoor
 let wool=E(mul(run===1?[.15,.52,.51]:run===3?[.287,.442,.711]:[.68,.21,.241],lum)),gold=E(mul(run===1?[.97,.42,.23]:run===3?[.85,.78,.61]:[1,.68,.24],lum)),jeans=E(mul([.23,.31,.41],lum)),shoe=E([.095,.079,.092])
 let bend=.047+.103*sit+.125*look
 part('parka',x,hip,z,wool,yaw,bend)
 part('hood',x,hip,z,wool,yaw,bend)
 part('scarf',x,hip,z,gold,yaw,bend)
 let hx=x+S*bend*.69,hz=z+C*bend*.69,hy=hip+.717-.041*look,turn=yaw+look*.68
 part('head',hx,hy,hz,E(mul([1,.69,.49],lum)),turn)
 part('toque',hx,hy,hz,gold,turn)
 let cs=Math.cos(turn),sn=Math.sin(turn)
 quad([hx-.09*cs+.131*sn,hy+.06,hz+.09*sn+.131*cs],[.18*cs,0,-.18*sn],[0,-.163,0],'face1',E([lum,lum,lum]))
 for(let s of [-1,1]){
  let a=-sit*1.48+s*stride*.38,b=a+sit*1.44+walk*.42*Math.max(0,-s*Math.cos(t*5.45))
  let X=x+s*.103*C,Z=z-s*.103*S
  part('denim',X,hip,Z,jeans,yaw,a)
  let d=-.387*Math.sin(a),k=hip-.387*Math.cos(a)
  part('shin',X+d*S,k,Z+d*C,jeans,yaw,b)
  d-=.354*Math.sin(b)
  part('boot',X+d*S,k-.354*Math.cos(b),Z+d*C,shoe,yaw)
  a=-s*stride*.45-.39*sit-.27*look;b=a-.29-1.05*sit-.98*look
  X=x+s*.244*C;Z=z-s*.244*S
  let shoulder=hip+.48
  part('sleeve',X,shoulder,Z,wool,yaw,a)
  d=-.29*Math.sin(a);k=shoulder-.29*Math.cos(a)
  part('cuff',X+d*S,k,Z+d*C,wool,yaw,b)
  d-=.249*Math.sin(b)
  part('mitt',X+d*S,k-.249*Math.cos(b),Z+d*C,gold,yaw,b)
 }
 if(winter&&t%3.2<1.37){
  let f=t%3.2/1.37
  dynHalos.push([hx+sn*(.21+f*.32),hy-.045+f*.18,hz+cs*(.21+f*.32),.072+f*.115,'220,222,242',.37*(1-f)])
 }
}
function routeSix(x,z,door,t,low,run){
 const cream=E([.81,.684,.463]),trim=E([.105,.31,.303]),black=E([.047,.056,.084])
 part('coach',x,0,z,trim);part('glass',x,0,z,black);part('canopy',x,0,z,cream);part('bumper',x,0,z,black)
 let front=z+1.14
 floor(x,-.064,z,7.67,2.61,'white',iron)
 for(let s of [-1,1]){
  let a=x+s*2.04
  ball(a,.34,front,.446,.44,.093,black,8)
  ball(a,.34,front+.072,.239,.239,.046,tin,6)
  for(let i=0;i<5;i++){
   let r=x*2.3+i*1.257
   face(a+.137*Math.cos(r),.34+.137*Math.sin(r),front+.124,.048,.048,'white',iron)
  }
  face(x+s*3.43,.78,front,.178,.106,'white',E(s<0?red:warm))
  side(x+3.819,.71,z+s*.77,.421,.214,'white',E(warm))
 }
 face(x-.89,1.11,front,5.34,.18,'white',cream)
 face(x-.89,.91,front,5.34,.053,'white',E(peach))
 for(let i=0;i<6;i++){
  let u=x-3.103+i*.879
  let occupied=(i+run)%5===1||i===4&&run!==2
  // Glazed transom, overhead light, handrail and blue seat backs.
  face(u,1.88,front,.795,.972,'white',E(occupied?[.54,.44,.32]:[.74,.55,.33]))
  face(u,2.26,front+.006,.742,.068,'white',E([1,.916,.72]))
  face(u,2.107,front+.009,.795,.042,'white',black)
  face(u-.286,1.839,front+.012,.027,.806,'white',cream)
  face(u+.093,1.577,front+.014,.394,.347,'white',E([.152,.222,.219]))
  face(u+.093,1.746,front+.018,.395,.031,'white',cream)
  face(u,1.28,front,.841,.034,'white',cream)
  if(occupied){
   ball(u,1.78,front+.045,.125,.16,.046,iron,5)
   face(u,1.508,front+.095,.365,.254,'white',navy)
  }
 }
 face(x-1.92,.75,front,.96,.219,'town3',E(warm))
 face(x+2.676,1.389,front,1.62,2.276,'white',black)
 face(x+2.63,2.351,front+.03,1.43,.279,'town2',E(warm))
 if(door>.01){
  face(x+2.65,1.21,front+.014,door*1.32,1.96,'white',E([.93,.577,.227]))
  for(let j=0;j<3;j++)face(x+2.65,.33+.18*j,front+.021,door*1.32,.086,'white',wood)
  for(let j=0;j<8;j++)floor(x+2.65,-.052,front+.19+j*.24,door*(1.24+j*.111),.23,'white',E(mul(honey,.73-j*.078)))
  dynHalos.push([x+2.65,1.4,front+.18,1.86,'255,181,83',door*.49])
 }
 for(let s of [-1,1]){
  let w=.728-.656*door,u=x+2.65+s*(.76-w*.5)
  face(u,1.225,front+.04,w,1.945,'white',trim)
  face(u,1.49,front+.044,w*.79,1.05,'white',black)
  face(u,1.56,front+.048,w*.61,.86,'white',E([.273,.37,.37]))
 }
 box(x+3.646,2.1,front+.135,.128,.344,.11,black)
 face(x+.43,2.686,front,2.14,.233,'town2',E([1.3,1.22,.73]))
 dynHalos.push([x+3.87,.73,z+.93,1.16,'255,230,154',.47],[x+5,.054,z+.63,2.74,'255,213,143',.31,1.74,.29])
 if(!low)for(let j=0;j<4;j++){
  let f=(t*.48+j*.25)%1
  dynHalos.push([x-3.8-f*1.24,.32+f*.69,front,.26+f*.34,'200,201,216',.23*(1-f)])
 }
}
let transit=false,lastBeat=-1,lastRun=-1
function lastBus(sv,low){
 // A run belongs to a date and departure, never to a camera. The same
 // coach can be seen from the window, then from the stop, mid-journey.
 let s=sv.bus,run=sv.run
 let boarding=run===0||run===3,alighting=run===1
 let passing=run===2,end=passing?26:46
 transit=s>=12&&s<end
 if(s<0||s>=end){lastBeat=-1;return}
 if(lastRun!==sv.trip||s<lastBeat)lastBeat=-1
 if(lastBeat>=0&&s-lastBeat<1.55&&typeof SCORE==='object'&&SCORE.cue){
  let cue=(at,id)=>{if(lastBeat<at&&s>=at)SCORE.cue(id)}
  if(passing)cue(16,'car')
  else{
   if(boarding)cue(.8,'boots')
   cue(13,'arrival');cue(22,'brake');cue(24,'slide')
   if(boarding)cue(31,'fare')
   cue(34,'slide');cue(36,'depart')
  }
 }
 lastBeat=s;lastRun=sv.trip
 let f=Math.floor(s*9)/9,open=passing?0:ramp(24,25,s)-ramp(34,35,s)
 if(transit){
  let remain=1-Math.min(1,(s-12)/11)
  let x=passing?-30+4.41*(s-12):-4-22*remain*remain+.295*Math.max(0,s-36)**2
  routeSix(x,7.54,open,s,low,run)
 }
 if(alighting&&s>=25&&s<45){
  let step=ramp(25,27.5,f),turn=ramp(26.8,28,f)
  let x=-1.35+Math.max(0,f-27)*1.12,z=8.29+1.77*step
  floor(x,-.046,z,.59,.41,'white',iron)
  mara(x,-.033+.56*(1-step),z,1.57*turn,f,1,0,ramp(33,34,f)-ramp(35,36,f),open*(1-step),1)
 }
 if(boarding&&s<32){
  let standing=run===3
  let walkIn=Math.max(0,1-f/(standing?10:7)),stand=ramp(19,20,f),sit=standing?0:ramp(7,8,f)-stand
  let approach=ramp(standing?27.8:25,29.4,f),board=ramp(29.4,32,f)
  // The late commuter comes from the east and waits by the kerb.
  let x=standing?-2.15+11.34*walkIn+.8*approach:-4.63-6.24*walkIn+3.28*approach
  let z=10.02+.45*sit-.54*approach-1.23*board
  let look=ramp(9,10,f)-ramp(11,12,f)+ramp(16,17,f)-ramp(18,19,f)
  let yaw=standing?4.71-1.57*ramp(9,10,f)-.65*approach+.65*board:
    1.57+1.57*(ramp(6,7,f)-ramp(23,25,f)+ramp(28,29.4,f))
  floor(x,-.046,z,.59,.41,'white',iron)
  mara(x,-.033+.56*board,z,yaw,f,(walkIn>0||approach>0)?1:0,sit,look,open*approach,run)
 }
}
function nightAir(d){return winter&&d.getMinutes()%15<3}
function shift(d){
 let h=d.getHours(),minute=h*60+d.getMinutes(),s=minute*60+d.getSeconds()+d.getMilliseconds()/1000
 let weekend=d.getDay()===5||d.getDay()===6
 let bus=h<7||h>=23?-1:weekend&&h>=18?s%900:s%1800-900,van=s-16200,taxi=s-85500
 let customer=(s-600+86400)%(weekend?900:1800)
 let trip=Math.floor(d.getTime()/900000)
 // Advance once per half hour and use a different offset on each date.
 let run=(Math.floor(minute/30)+d.getDate()+d.getMonth()+(minute%30<15?2:0))%4
 return {h,minute,bus,van,taxi,customer,weekend,trip,run}
}
function serviceCar(x,z,taxi){
 let w=3.93,body=taxi?honey:warm
 box(x,.81,z,w,1.14,1.68,body)
 box(x,taxi?1.37:1.75,z,w-(taxi?1.47:.21),taxi?.54:1.03,1.56,iron)
 box(x,taxi?1.66:2.32,z,w-(taxi?1.42:.13),.127,1.65,warm)
 if(taxi)box(x,1.79,z,.61,.18,.26,E(honey))
 for(let i=0;i<2;i++){
  let a=x+(i-.5)*1.13
  face(a,taxi?1.37:1.8,z+.788,1,taxi?.41:.76,'white',E([.19,.25,.32]))
 }
 face(x,.92,z+.846,w,.139,'white',wine)
 for(let s of [-1,1]){
  let a=x+s*(w*.5-.81)
  ball(a,.29,z+.84,.387,.39,.097,iron,6)
  ball(a,.29,z+.93,.186,.189,.024,tin,6)
  face(x+s*(w*.5-.16),.66,z+.854,.268,.16,'white',E(s===1?warm:red))
 }
 dynHalos.push([x+w*.5,.45,z+.84,2.4,'255,220,159',.31,1.64,.42])
}
// Simple blocking in seconds, measured from the local clock. Pause at the
// destination, then turn back along the route. No path finding between shots.
function neighbour(sec,start,end,z,coat,hat,job,base=0){
 let travel=Math.abs(end-start)/.84,pause=job===1?21:job===3?9:14
 if(sec<0||sec>=2*travel+pause)return
 let dir=(end>start?1:-1)*(sec>travel+pause?-1:1)
 let dist=Math.min(sec,travel,2*travel+pause-sec),x=start+(end-start)*dist/travel
 let moving=dist<travel,stride=moving?Math.sin(Math.floor(sec*8)*.61):0,reach=moving?0:Math.sin(sec*1.6)*.075
 let y=base+Math.abs(stride)*.045,skin=job===3?[.67,.41,.32]:peach
 floor(x,base+.022,z,.66,.32,'white',[.094,.094,.126])
 for(let s of [-1,1]){
  let u=.218*s*stride,foot=x+u
  limb([x,y+.84,z+s*.095],[foot,base+.09,z+s*.11],.081,navy)
  box(foot+.043*dir,base+.061,z+s*.11,.244,.11,.15,iron)
  let hand=[x-u+.084*dir,y+(moving?.89:1.13+reach),z+s*.21]
  limb([x,y+1.38,z+s*.2],hand,.089,coat)
  ball(...hand,.068,.066,.065,skin,4)
  if(s>0&&job!==2)box(hand[0],hand[1]-.101,hand[2],job===1?.41:.214,.204,.126,job===3?honey:warm)
 }
 suit(x,y+1.42,z,[[-.69,.25,.198],[-.27,.2,.18],[0,.23,.17],[.076,.08,.09]],coat,dir*1.42,0)
 ball(x,y+1.616,z,.145,.156,.13,skin,5)
 ball(x-dir*.027,y+1.715,z,.177,.11,.16,hat,5)
 box(x+dir*.1,y+1.689,z,.234,.031,.27,hat)
 face(x+dir*.086,y+1.621,z+.124,.035,.025,'white',iron)
 box(x,y+1.455,z,.327,.094,.364,hat)
 if(job===1)box(x-dir*.226,y+1.141,z,.164,.453,.39,wine)
 if(!moving&&job===2)box(x+.22*dir,y+1.23,z+.21,.09,.21,.09,E(peach))
}

function localLife(t,now,low,view){
 let q=shift(now),night=curMode==='night'
 // Weekend late shows get a second bus and a longer taxi stop.
 lastBus(q,low)
 if(q.van>=0&&q.van<165)serviceCar(4.2-Math.max(0,12-q.van)*2+Math.max(0,q.van-153)*1.5,4.18,false)
 let stay=q.weekend?390:150
 if(q.taxi>=0&&q.taxi<stay)serviceCar(6.78-Math.max(0,11-q.taxi)*2+Math.max(0,q.taxi-stay+11)*1.6,4.87,true)
 // Jo returns a tape after school. Nell stops for a drink on her
 // way to the night shift. The Friday regular arrives in time for a set.
 let seconds=q.minute*60+now.getSeconds()+now.getMilliseconds()/1000
 if(curWx!=='storm'){
  if(now.getDay()%6!==0)neighbour(seconds-56520,-16,-8.9,1.31,honey,wine,1)
  neighbour(seconds-77940,16,10.8,1.36,[.24,.47,.61],navy,2)
  if(q.weekend)neighbour(seconds-70800,16,7,1.38,wine,peach,3)
  if(q.van>=12&&q.van<80)neighbour(q.van-12,4.2,-5,1.38,tin,amber,1)
 }
 if(q.taxi>=11&&q.taxi<stay-11){
  ball(7.56,1.39,5.672,.135,.145,.09,peach,5)
  box(7.55,1.517,5.682,.32,.085,.17,navy)
 }
 if(!low&&q.h>=9&&q.h<23&&!(world&&world.odd&&world.odd('away',now))){
  let run=(seconds+13*now.getDay())%177,px=-6.94+3.3*(ramp(32,39,run)-ramp(80,87,run))
  person(px,0,-2.07,Math.floor(t*7)/7,mint,wood,q.h<17?1:0)
 }
 let a=q.customer
 if(a<25&&q.h>=9&&q.h<=22&&curWx!=='storm'){
  let x=-5+a*.895,z=1.46,bob=.035*Math.abs(Math.sin(a*4.6)),coat=winter?wine:mint
  for(let s of [-1,1]){
   let step=s*.25*Math.sin(a*4.6)
   limb([x,.84+bob,z+s*.079],[x+step,.084,z+s*.079],.084,navy)
   box(x+step+.05,.049,z+s*.079,.246,.095,.106,iron)
   limb([x,1.37+bob,z+s*.168],[x-step*.67,.88+bob,z+s*.209],.081,coat)
  }
  suit(x,1.41+bob,z,[[-.661,.208,.211],[-.28,.149,.183],[0,.168,.191],[.058,.09,.083]],coat,1.43,0)
  ball(x,1.596+bob,z,.126,.151,.128,peach,6);ball(x-.033,1.684+bob,z,.151,.125,.14,wood,6)
  box(x-.164*Math.sin(a*4.6),.845+bob,z+.24,.282,.134,.151,warm)
 }
 if(low)return
 if(season==='autumn'||season==='spring'){
  for(let i=0;i<16;i++){
   let f=(t*.084+i*.173)%1,x=(i%2?11:-12)+Math.sin(i*17+t*.66)*1.26+f*2.7
   face(x,5.3*(1-f),2+i%5,.085,.023+.042*Math.abs(Math.sin(t*3+i)),'white',season==='spring'?[1,.81,.83]:leaf)
  }
 }else if(season==='summer'&&night){
  for(let i=0;i<15;i++)dynHalos.push([Math.sin(i*36)*11+Math.sin(i+t*.76),1.2+.71*Math.cos(t+i),3,.12,'241,229,117',.5+.46*Math.sin(i+t)])
 }
}
// A seam of light on the mountains, broken by the nearer dark tree line.
function highCountry(){
 for(let i=0;i<91;i++){
  let x=i-45
  let peak=u=>11.3+10*Math.exp(-((u+14)**2)/66)+6.7*Math.exp(-((u-3)**2)/58)+9*Math.exp(-((u-28)**2)/76)+1.42*Math.sin(u*.44)+.57*Math.sin(u*1.23)
  let a=peak(x),b=peak(x+1)
  quad([x,a,-41],[1.015,b-a,0],[0,-a,0],'white',E([.138,.174,.266]))
  if(winter&&a>14)quad([x,a,-40.91],[1.01,b-a,0],[.62,-.42-.52*Math.sin(x)**2,0],'white',[.66,.71,.81])
 }
 // The street rising behind the hall, with windows between pine tops.
 for(let i=0;i<12;i++){
  let x=-28+i*5.4,z=-22-i%3,y=7.24+1.67*Math.cos(i*1.27)+.17*i
  face(x,y*.5,z,3.85,y,'wood',tin,0,2,4)
  for(let s of [-1,1]){
   quad([x,y+1.47,z+.1],[s*2.28,-1.58,0],[0,-1.49,0],'wood',tin)
   quad([x,y+1.47,z+.12],[s*2.32,-1.58,0],[0,-.155,0],'white',winter?frost:iron)
   face(x+s*.876,y-.76,z+.15,.61,.81,'flat',i%3===1&&s===1?iron:E(warm))
  }
  box(x+1.32,y+.88,z-.21,.37,1.4,.4,wood)
 }
 // The road climbs towards a break in the firs at the end of the row.
 for(let i=0;i<10;i++){
  let x=13+i*1.64,z=7.85-i*i*.085,y=-.111+i*.22
  quad([x,y,z-2.55],[1.64,.22,-.085*(2*i+1)],[0,0,5.1],'road',white)
  for(let s of [-1,1])quad([x,y+.011,z+s*2.42],[1.64,.22,-.085*(2*i+1)],[0,0,.193],'white',winter?frost:tin)
 }
 for(let x of [-14.81,15.4]){
  box(x,3.76,-1.32,4.4,7.55,6.2,white,'brick')
  for(let j=0;j<3;j++)face(x-1.3+j*1.34,5.17,1.8,.97,1.63,'flat',j===0?iron:E([.78,.51,.32]))
  box(x,3.48,1.96,4.82,.24,.77,navy)
  face(x,2.87,1.84,4.12,.69,x<0?'print4':'town5',E(warm))
  // Pie counter and ice depot have different displays.
  for(let k=0;k<3;k++){
   let u=x+(k-1)*1.23
   face(u,1.26,1.81,1.169,1.72,'flat',E(x<0?[.98,.68,.41]:[.49,.72,.84]))
   face(u,1.973,1.82,1.16,.098,'white',navy)
   if(x<0){
    face(u,.912,1.838,1.17,.089,'white',wood)
    for(let j=0;j<3;j++)face(u-.37+j*.36,1.051,1.835,.274,.162,'white',wine)
   }else face(u,.959,1.832,1.12,.415,'town5',E(white))
  }
 }
 // A bicycle at the news box, including the narrow rims and front fork.
 for(let x of [-8.01,-6.95]){
  for(let i=0;i<14;i++){
   let a=i*Math.PI/7,b=a+Math.PI/7
   quad([x+.335*Math.cos(a),.36+.335*Math.sin(a),1.327],[.335*(Math.cos(b)-Math.cos(a)),.335*(Math.sin(b)-Math.sin(a)),0],[-.046*Math.cos(a),-.046*Math.sin(a),.007],'white',iron)
   if(i%2===0)quad([x,.36,1.325],[.308*Math.cos(a),.308*Math.sin(a),0],[.012,.008,.001],'white',tin)
  }
 }
 for(let [x,y,u,v] of [[-8,.36,.52,0],[-8,.36,.41,.45],[-7.48,.36,-.14,.54],[-7.48,.36,.39,.47],[-7.6,.81,.51,.02],[-6.95,.36,-.23,.68],[-7.18,1.04,.23,.02]])
  quad([x,y,1.349],[u,v,0],[.029,-.033,0],'white',honey)
 box(-7.62,.92,1.35,.23,.059,.13,iron)
 // Posters curl away from the pole.
 for(let j=0;j<3;j++){
  face(-12.85,1.94+j*.32,2.268,.226,.298,'m'+(j+4),warm)
  face(-12.85,2.05+j*.32,2.274,.068,.016,'white',tin)
 }
}
function snowLine(){
 // Taper each segment to the ground. Leave an opening where the plough
 // has pushed through to the two doors and the bus stop.
 for(let [x,z,n,step] of [[-13,2.11,14,.48],[-3.63,2.1,19,.44],[8.3,2.14,11,.51],[-11,9.44,11,.54],[.32,9.62,21,.53]]){
  let top=j=>Math.min(1,j*.57,(n-j)*.56)*(.32+.079*Math.sin(j*1.32+x)+.065*Math.cos(j*4))
  for(let i=0;i<n;i++){
   let h=top(i),d=top(i+1)-h
   quad([x+i*step,h,z],[step,d,0],[0,-.47,.6],'white',mul(frost,1.32),1,.64,.5)
   quad([x+i*step,h,z],[step,d,0],[0,-.47,-.59],'white',frost,1,1,.52)
   quad([x+i*step,h+.005,z-.003],[step,d,0],[0,-.021,.032],'white',mul(frost,.85))
  }
 }
 for(let j=0;j<16;j++){
  let u=j/16,x=-7.88+u*2.86+(j%2?.093:-.093),z=5.73-u*5.36
  floor(x,z>1.78?-.042:.039,z,.108,.206,'white',[.215,.219,.253])
 }
 for(let j=0;j<4;j++){
  let x=-9.84+(j%2)*1.68,z=j<2?2.95:5.45
  floor(x,-.041,z,.94,1,'concrete',frost)
 }
 for(let x of [4,7,10])box(x,4.328,.17,1.83,.078,.47,frost)
 for(let j=0;j<18;j++){
  let x=-11.46+j*.74
  box(x,2.938,.69,.747,.039+.081*Math.sin(j*.83)**2,.15,frost)
  if(j%3===0)face(x,2.851,.74,.039,.216,'white',frost)
 }
}

function mainStreet(){
 highCountry()
 if(winter)snowLine()
 // A boarded pharmacy transom, worn brass and the old enamel street blade.
 // A pair of sash windows above the old shop.
 for(let x of [-5.48,-4.52]){
  face(x,5.55,-.08,.89,.068,'white',wood)
  face(x,5.43,-.08,.041,1.11,'white',wood)
  for(let k=0;k<4;k++)face(x,5.94-k*.056,-.069,.88,.03,'white',navy)
 }
 box(-5,4.76,-.09,2.26,.096,.36,navy)
 for(let s of [-1,1]){
  let x=-5+3.27*s
  for(let i=0;i<6;i++)face(x,4.81+i*.076,-.18,.6,.052,'white',i%2?iron:tin)
  box(-5+4.68*s,3.692,.808,.057,1.36,.049,honey)
 }
 // A high timber pole, ceramic insulators and slack service lines.
 box(-12.85,4.31,2.13,.23,8.9,.24,[.48,.37,.33],'wood')
 box(-12.85,8.11,2.13,2.85,.135,.19,wood)
 for(let i=-1;i<2;i++){
  let x=-12.83+i*1.13,y=8.24+.23*i
  box(x,8.23,2.13,.139,.32,.153,tin)
  for(let j=0;j<18;j++){
   let h=n=>y-1.47*Math.sin(n*Math.PI/18)+n*.085
   quad([x+j*1.85,h(j),2.13+i*.22],[1.85,h(j+1)-h(j),0],[0,-.035,0],'white',iron)
  }
 }
 face(-12.39,3.26,2.3,1.88,.37,'town2',E([.76,.78,.72]))
 for(let i=0;i<4;i++)face(-12.85,1+i*.19,2.26,.2,.14,'white',i%2?iron:honey)
 // Glazed entry and canopy trim. Rounded highlights link the two painted signs.
 for(let y of [3.04,4.344])box(-5,y,.903,9.47,.032,.041,honey)
 for(let x of [-9.68,-.32])for(let i=0;i<5;i++)face(x,3.22+i*.233,.837,.046,.046,'white',E(warm))
 for(let x of [3.1,10.88]){
  box(x,3.43,.13,.24,1.05,.22,wine)
  face(x,3.48,.26,.115,.68,'white',E(peach));glow(x,3.45,.35,.83,'255,135,68')
 }
 for(let i=0;i<27;i++)face(3.1+i*.294,2.4,.864,.055,.04,'white',E(honey))
 // A TV seen through the shop window, counter and a pile of returns.
 box(-3.31,.56,-1.24,1.59,1.11,.62,wood)
 box(-3.62,1.42,-1.17,.78,.63,.65,iron)
 for(let i=0;i<4;i++)box(-2.99,1.14+i*.078,-1.11,.32,.071,.23,i%2?wine:navy)
 for(let i=0;i<7;i++)face(-3.33,1.42+i*.025,-.839,.1,.011,'white',tin)
 for(let i=0;i<12;i++){
  let x=-10.8+i*.96
  face(x,2.215,.075,.82,.033,'white',E([.69,.94,.81]))
 }
 // Rust at the kerb and sloping drain cover.
 for(let i=0;i<12;i++)floor(1.62+i*.079,-.093,1.98,.046,.36,'white',iron)
 for(let i=0;i<6;i++)for(let s of [-1,1]){
  let x=-8.95+3.58*i+s*1.28
  floor(x,-.103,4.1,.061,3.72,'white',[.49,.42,.31])
  floor(x,-.101,6,.35,.065,'white',[.56,.47,.32])
 }
 for(let i=0;i<58;i++){
  let x=(i*73%161)*.17-13.56
  floor(x,-.088,1.86+i%4*.048,.28+i%3*.1,.11,'white',winter||traces.snow?[.52,.5,.51]:[.21,.17,.2])
 }
 if(winter||traces.snow)for(let i=0;i<28;i++){
  let x=-13+i*.97,h=.08+.085*(1+Math.cos(i*1.7))
  if(Math.abs(x+5)<1.6||Math.abs(x-7)<1.1)continue
  quad([x,-.07,2.34],[.96,0,0],[.09,h,-.51],'concrete',frost,1,.35,.4)
 }
 // Room six faces the shop from across the road, behind the street camera.
 for(let i=0;i<8;i++)for(let s of [-1,1])
  box(4.04+s*(.624+.05*i),4.17,18.36+.048*(i%2),.056,1.52,.062,i%2?wine:wood)
 for(let y of [3.77,4.68])box(4.04,y,18.38,1.93,.055,.149,wood)
 box(4.18,4.2,18.38,.033,1.3,.049,iron)
 // View 7 uses the same roadside as the wide shot.
 for(let j=0;j<4;j++){
  box(-4.62,.411,10.317+j*.129,2.06,.075,.117,wood)
  box(-4.62,.552+j*.135,10.81,.0+2.06,.112,.07,j===2?tin:wood)
 }
 for(let x of [-5.38,-3.86]){
  box(x,.18,10.54,.072,.52,.48,iron);box(x,.584,10.78,.084,1.06,.086,iron)
 }
 box(-6.25,1.44,10.72,.084,3.11,.085,iron)
 box(-6.25,2.57,10.77,1.42,.54,.084,navy)
 face(-6.25,2.68,10.823,1.35,.25,'card2',E(white))
 face(-6.25,2.44,10.823,1.35,.19,'card3',E(warm))
 if(winter)box(-6.25,2.86,10.77,1.44,.06,.119,frost)
 for(let x of [-5.38,-3.86])for(let j=0;j<3;j++)face(x,.552+j*.135,10.852,.034,.034,'white',tin)
 face(-6.25,1.58,10.79,.416,.61,'print2',warm)
 if(winter)box(-4.62,1.001,10.8,2.104,.063,.146,frost)
 // Opposite sidewalk.
 for(let x of [-6.6,-2.3])box(x,1.35,18.9,.11,2.88,.11,navy)
 box(-5.74,1.38,17.58,.074,2.86,.08,navy)
 box(-4.45,2.84,18.6,4.93,.14,2.21,navy)
 face(-5.46,1.87,17.64,.742,.208,'town3',E(warm))
 box(-4.38,.48,19.22,3.3,.15,.52,wood)
 for(let x of [-5.6,-3.17])box(x,.2,19.22,.1,.47,.45,iron)
}
function dressStreet(){
 mainStreet()
 // View back through the shop front. The lake occupies the gap opposite.
 floor(-5,.019,-2.62,12.8,5.16,'wood',warm,.72,7,4)
 floor(-5,3.36,-2,12.8,5,'concrete',warm,.66,6,3)
 for(let i=0;i<28;i++)grove(-24+i*1.75,0,24+rand()*3,3+rand()*6,i%4?1:0)
 for(let i=0;i<7;i++){
  let x=-16+i*4.5
  box(x,1.31,21,3.69,2.83,3,[.43,.28,.21],'wood')
  face(x,1.5,19.47,1.45,1.23,'flat',E(warm))
  box(x,2.81,21,4.1,.28,3.6,winter?frost:navy)
 }
 // Wheel tracks, ploughed edges, a cap of snow on the eaves.
 if(winter){
  for(let z of [1.85,9.15,11.74])floor(0,-.073,z,35,z===1.85?.32:1.57,'concrete',frost,.65,14,1)
  for(let z of [6.56,8.05])floor(0,-.104,z,37,.31,'road',[.45,.48,.59],0,20,1)
  box(-5,4.64,-.21,13.62,.105,.5,frost)
  box(7,7.063,0,9.6,.114,.73,frost)
  box(-9,1.45,4.33,1.87,.073,2.24,frost)
  for(let s of [-1,1])quad([-5,6.96,.01],[s*5.57,-2.37,0],[0,-.116,0],'white',frost)
  for(let i=0;i<18;i++)box(-12+i*1.42,.013,1.78,.32+rand()*.59,.12+rand()*.14,.26,frost)
 }
 if(festive){
  for(let i=0;i<48;i++){
   let x=-11.47+i*.273
   face(x,2.77-.102*Math.sin(i*.69),.82,.077,.109,'white',E([honey,mint,red,warm][i%4]))
  }
  grove(1.22,0,1.16,2.66,1)
  for(let i=0;i<22;i++)face(1.22+.53*Math.sin(i*2.2)*(1-i/25),.52+i*.09,1.21,.078,.091,'white',E(i%3?amber:red))
 }
}
function street(){
 for(let x of racks)for(let z of [-2.5,-7.6,-10.4])lit(x,2.94,z,4.7,[1.02,1.02,1]);
 lit(-5,1.6,.22,4,[.78,1.04,.88]);lit(-9,1,.3,3,[.64,.61,.37]);lit(-2,1,.3,3,[.54,.61,.82]);lit(7,2.7,.42,4.5,[1.55,.47,.12],.74);if(district.lamp)lit(10.8,5.8,3,8,[1.4,.81,.27],1.45);lit(3.4,2.3,.4,3,amber,.57);lit(-10.9,3,1,4,amber,.63);
 for(let x of [-10,-7,-4,-1])lit(x,3.5,.46,2.8,[.23,.49,.53],.66);
 lit(4.5,1.27,.82,3.65,[1.12,.51,.24]);lit(9.46,1.35,.81,3.7,[1.18,.58,.22])
 lit(-3.7,1.63,-.71,2.1,[.27,.48,.85]);lit(1.95,4.58,-1,4.24,[.29,.38,.46])
 dressStreet()
 // The old motel beyond the access lane, the store noticeboard and a fabric awning.
 box(1.96,4.2,-8,.16,8.4,.14,wood)
 box(1.96,7.55,-8,3.25,1.68,.33,wine)
 face(1.96,7.91,-7.82,3.13,.69,'print0',E(warm));face(1.96,7.17,-7.82,3.14,.72,'print3',E(peach))
 box(-8.9,.43,.63,1.51,.86,.72,navy)
 face(-8.9,.64,1.01,1.37,.34,'print2')
 box(-8.9,.26,1.01,1.2,.21,.03,iron)
 for(let j=0;j<13;j++){
  let c=j%2?wine:[.279,.082,.157]
  quad([2.92+j*.613,2.87,.02],[.614,0,0],[0,-.35,.83],'white',c)
  face(3.227+j*.613,2.455,.86,.614,.15,'white',c)
  face(3.227+j*.613,2.413,.866,.609,.031,'white',honey)
  face(2.963+j*.613,2.455,.868,.036,.146,'white',peach)
 }
 for(let x of [4,10]){
  for(let i=0;i<3;i++)box(x-.45+i*.45,4.69,.25,.19,.36+.08*i,.22,wood)
  box(x,4.38,.29,1.74,.11,.48,wood)
 }
 for(let i=0;i<(district.cones||0);i++){
  let x=-3.1+i*2.6
  box(x,-.06,3.2,.5,.08,.5,iron)
  for(let j=0;j<6;j++)box(x,j*.11,3.2,.38-.05*j,.11,.38-.05*j,j===3?warm:[1,.27,.07])
 }

 // Only the pools of light beside the pavement need closely spaced samples.
 floor(0,-.12,4.5,36,12,'road',white,.62,11,4)
 floor(0,-.12,18,36,15,'road',white,2.6,11,5)
 floor(0,0,.85,28,1.84,'concrete',white,.48,14,1);face(0,-.06,1.77,28,.12,'concrete',white,1,15,1);
 lakeRoad()
 for(let z of [10.3,10.5])floor(0,-.106,z,50,.05,'white',[.42,.28,.12]);
 for(let i=0;i<4;i++){let a=i*Math.PI/2;quad([-45*Math.cos(a)-45*Math.sin(a),46,45*Math.sin(a)-45*Math.cos(a)],[90*Math.cos(a),0,-90*Math.sin(a)],[0,-54,0],'sky',[-2,-2,-2])}
 // Distant Pell Lake water band, dark pine-ridge shoreline, three cabin lights and radio tower at z = -38
 floor(0,-.14,-27,92,22,'white',[.09,.13,.21]);
 face(0,1.9,-37.95,92,4.2,'white',[.11,.16,.24]);
 let ridge=[-46,8.2,-36,10.6,-24,9.2,-12,11.8,0,9.6,12,11.2,24,8.9,36,10.8,46,8.4];
 for(let i=0;i<ridge.length-2;i+=2){
  let x0=ridge[i],h0=ridge[i+1],x1=ridge[i+2],h1=ridge[i+3],hm=(h0+h1)*.5;
  face((x0+x1)*.5,3.5+(hm-3.5)*.5,-38,x1-x0+.2,hm-3.5,'white',[.07,.09,.13]);
 }
 for(let [lx,ly] of [[-38.5,4.1],[6.4,3.8],[39.5,4.3]])face(lx,ly,-37.6,.42,.32,'white',E([1,.76,.42]));
 face(-15,13.5,-37.8,.18,11,'white',[.06,.07,.11]);
 // Fir-covered slopes above the lake, with a saddle behind the motel.
 for(let j=0;j<2;j++)for(let i=0;i<110;i++){
  let x=i*.81-44,y=13.6+2.9*Math.sin(x*.16+j)+1.16*Math.cos(x*.44)+.61*Math.sin(x*.73)-j*2
  face(x,y/2,-36+j*4,.831,y,'white',j?[.145,.171,.238]:[.28,.31,.39])
 }
 for(let i=0;i<88;i++){let x=rand()*58-29,z=i<46?-14-rand()*5:i<64?20+rand()*5:rand()*34-14;if(i>=64)x=(i%2?1:-1)*(20+rand()*6);let h=5+rand()*9;face(x,h/2-.4,z,h*.61,h,'tree');side(x,h/2-.4,z,h*.61,h,'tree')}
 for(let x of [-14,2,16]){box(x,4,-3,.22,8,.22,iron,'wood');box(x,7.7,-3,2.5,.14,.18,iron);for(let h of [7.6,7.9,7.1])for(let i=0;i<12;i++){let y=j=>h-.8*Math.sin(Math.PI*j/12);quad([x+i*16/12,y(i),-3],[16/12,y(i+1)-y(i),0],[0,-.048,0],'white',[.04,.04,.05])}}
 box(11.7,2.96,3.79,.15,6,.15,iron);box(11.22,6,3.79,1.12,.1,.14,iron);box(10.8,5.88,3.79,.6,.16,.41,district.lamp?E(warm):iron);
 // Open storefront and brick bar
 for(let x of [-11.5,1.5])side(x,1.7,-6,12,3.4,'brick',white,.7,5,2);
 for(let x of [-8.675,-1.325]){
 face(x,.36,0,5.65,.72,'brick',white,.4,3,.48);
 face(x,2.68,0,5.65,.76,'wood',white,.6,4,1);
 for(let j=-2;j<=2;j++)box(x+j*1.4,1.52,0,.068,1.7,.11,iron);
 for(let y of [.72,2.32])box(x,y,0,5.64,.085,.11,iron);
 }
 for(let x of [-5.87,-4.13])box(x,1.2,0,.12,2.4,.17,iron);
 face(-5,2.69,0,1.8,.7,'roof');
 quad([-11.7,4.55,-.34],[13.4,0,0],[0,-1.67,1.04],'roof',white,.0+7,1,.45);
 // Enamel lightbox on projecting brackets, with ribbed end panels.
 box(-5,3.692,.62,9.35,1.36,.38,iron)
 face(-5,3.69,.82,9.19,1.242,'s0',E([1.08,1.03,.94]))
 for(let y of [3.019,4.368])box(-5,y,.745,9.52,.078,.31,navy)
 for(let s of [-1,1]){
  let x=-5+s*5.56
  box(x,3.69,.363,1.74,1.26,.18,navy)
  for(let i=0;i<10;i++)face(x-.81+i*.18,3.69,.462,.039,1.24,'white',iron)
  for(let i=0;i<3;i++)box(x,3.84-i*.15,.512,1.79,.11,.107,E([[.96,.71,.32],[.89,.37,.13],[.69,.15,.075]][i]))
  let jamb=-5+s*.974
  box(jamb,1.36,.14,.18,2.71,.29,navy)
  for(let y of [.43,2.24])box(jamb,y,.15,.207,.068,.317,honey)
  box(jamb,.28,.14,.24,.51,.36,iron)
  for(let i=0;i<3;i++)face(-5+s*3.8,2.21-i*.062,.076,5.34,.043,'white',[honey,amber,wine][i])
 }
 for(let x of [-9.25,-5,-.75]){
  box(x,2.741,.411,2.33,.077,.49,iron)
  face(x,2.706,.659,2.17,.051,'white',E(warm))
  glow(x,2.61,.612,1.43)
 }
 for(let x of [-5.42,-4.58]){
  face(x,.45,.124,.762,.164,'white',navy)
  for(let i=0;i<3;i++)face(x,.5-i*.046,.132,.754,.033,'white',[honey,amber,wine][i])
 }
 face(-5.59,1.51,.134,.31,.112,'print5',E(warm))
 face(-4.41,1.34,.136,.267,.17,'print2',E(warm))
 for(let [x,k] of [[-10.45,(traces.week+(new Date().getHours()>=5?1:0))%6],[-7.92,(traces.week+3)%6],[-2.66,6],[-.45,7]]){
  for(let s of [-1,1]){
   box(x+s*.445,1.37,.092,.054,1.29,.077,navy)
   box(x,1.37+s*.616,.092,.939,.065,.077,navy)
   face(x+s*.415,1.37,.136,.019,1.21,'white',honey)
  }
  box(x,2.038,.134,.951,.083,.22,iron)
  face(x,2,.249,.836,.027,'white',E(warm))
  face(x,1.37,.085,.83,1.18,'m'+k,E([.79,.76,.68]))
  face(x,1.37,.069,-.83,1.18,'m'+k,E([.66,.61,.55]))
 }
 face(7,3.28,0,9,6.56,'brick',white,.45,4,4);for(let x of [2.5,11.5])side(x,3.28,-5,10,6.56,'brick',white,1,5,4);
 for(let x of [4,7,10]){box(x,5.15,.06,1.45,1.77,.16,iron);box(x,5.15,.17,.07,1.55,.06,iron);box(x,5.15,.17,1.33,.069,.06,iron)}
 box(7,6.51,0,9.24,.24,.4,iron);
 // A stepped enamel marquee with two banks of small incandescent lamps.
 box(7,3.523,.147,7.69,1.306,.254,[.148,.089,.171])
 for(let y of [2.902,4.14])box(7,y,.295,7.779,.054,.102,honey)
 for(let s of [-1,1]){
  for(let j=0;j<3;j++){
   let x=7+s*(3.37+j*.207)
   box(x,3.515,.314,.188,1.19-.17*j,.145,wine)
   face(x,3.515,.391,.048,1.089-.17*j,'white',E(peach))
  }
  for(let j=0;j<6;j++)face(7+s*3.139,3.062+j*.184,.343,.071,.066,'white',E(honey))
 }
 face(7,3.728,.302,5.984,.786,'s1',E(white))
 face(7,3.112,.302,5.32,.428,'s2',E(white))
 box(7,1.15,.1,1.55,2.3,.18,[.58,.19,.14],'wood');box(7.55,1,.23,.08,.32,.09,E(amber));
 for(let x of [4.45,9.55]){box(x,1.42,.07,2.15,1.53,.16,iron);box(x,2.47,.23,.52,.09,.45,amber)}
 for(let x of [4,7]){
  face(x,5.15,.155,1.25,1.54,'flat',x===7?[.27,.19,.26]:E([.98,.65,.36]))
  if(x!==7)glow(x,5.15,.26,1.38)
 }
 box(10.77,.9,.56,.92,1.8,.77,navy);face(10.77,1,.96,.76,1.49,'white',E(mint));for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(10.54+j*.156,1.58-i*.205,.98,.117,.16,.06,[peach,warm,wine][(i+j)%3]);for(let i=0;i<7;i++)box(11.03,1.4-.1*i,1.01,.11,.052,.04,white);
 for(let x of [-10.9,-8.1,-5.76,-4.24,-2,1]){box(x,2.36,.28,.16,.08,.48,iron);box(x,2.314,.41,.17,.03,.19,E(warm))}
 for(let x of [-10.65,-8.35,-6.6,-3.45,-1.48,.68])box(x,1.58,.027,.034,1.65,.082,iron);
 box(-4.16,1.12,.04,.055,2.19,.06,amber);
 box(8.19,1.257,.16,.334,.615,.125,iron);face(8.19,1.257,.229,.302,.564,'bill',E(warm))
 
 // Parked hatchback
 for(let x of [-9.84,-8.16])for(let z of [2.95,5.45]){
 for(let j=0;j<12;j++){let a=j*Math.PI/6,b=a+Math.PI/6;
 let u=x+(x< -9?-.25:.25);for(let r of [.336,.196]){
 let v=u+(r<.2?(x< -9?-.01:.01):0);
 for(let angle of [null,a,b])mesh.push(v,.215+(angle===null?0:r*Math.cos(angle)),z+(angle===null?0:r*Math.sin(angle)),...(r<.2?[.22,.22,.24]:[.029,.025,.034]),0,0,0,0,0,...textures.white)}
 }}
 box(-9,.53,4.1,1.96,.58,3.85,[.82,.37,.22]);box(-9,1.04,4.33,1.78,.58,2.12,[.14,.17,.25]);box(-9,1.07,4.31,1.81,.56,.08,iron);box(-9,1.37,4.33,1.84,.09,2.24,[.32,.31,.35]);box(-9,.28,6.04,1.99,.14,.13,iron);
 face(-9,.462,6.047,1.96,.047,'white',iron)
 for(let x of [-9.85,-8.15])box(x,1.067,5.39,.082,.58,.082,[.57,.26,.17])
 for(let y of [.998,1.083,1.168])face(-9,y,5.402,1.64,.01,'white',[.37,.28,.23])
 quad([-9.68,.881,5.427],[.69,.14,0],[.012,-.033,0],'white',iron)
 side(-8.005,.49,4.08,3.86,.056,'white',iron)
 for(let z of [3.91,4.91])side(-8.009,.721,z,.167,.042,'white',iron)
 box(-8.042,.92,3.51,.236,.14,.19,iron)

 for(let x of [-9.82,-8.18]){for(let z of [2.95,5.45])box(x,.17,z,.4,.57,.61,[.036,.03,.044]);box(x,.62,6.05,.34,.19,.08,[.54,.059,.039])}face(-9,.59,6.06,.5,.22,'white',[.62,.56,.41]);
 for(let x of racks)shelf(x,-4,4+racks.indexOf(x))
 face(-5,1.6,-6,13,3.3,'white',E([.71,.58,.35]))
 for(let i=0;i<13;i++){
  face(-11+i,2.77,-5.97,.985,.44,i%3?'wood':'s3',E([.9,.7,.57]))
  face(-11+i,2.51,-5.97,.975,.043,'white',E(warm))
 }
 for(let i=0;i<6;i++)box(-6.13+i*.37,.74,-5.76,.32,1.46,.52,i%2?navy:tin)
 for(let i=0;i<4;i++)face(-5,1.94-i*.22,-5.43,1.64,.181,'wood',warm)
 for(let x of [-9,-5,-1]){
  box(x,2.97,-1,2,.1,.25,warm)
  glow(x,2.95,-.8,2.5)
 }
 for(let x of [4.45,9.55]){
  face(x,1.42,.18,1.96,1.36,x<7?'pane0':'pane1',E(white))
  for(let s of [-1,1]){
   box(x+s*.82,1.42,.232,.063,1.38,.092,wine)
   face(x+s*.88,1.42,.292,.022,1.38,'white',honey)
  }
  box(x,1.823,.215,2.084,.053,.109,wine)
  face(x,.366,.127,2.076,.543,'wood',wine)
  for(let y of [.151,.59])face(x,y,.134,2.023,.035,'white',honey)
  box(x,.69,.27,2.22,.09,.42,wood)
  box(x,2.09,.24,2.18,.067,.21,wine)
  glow(x,1.43,.26,2)
 }
 for(let x of [-11,1,3,10])plant(x,0,.8,1)
 for(let x of [-14,14,-17,18]){
  for(let j=0;j<5;j++)grove(x+rand()*3-1.5,-.13,-rand()*5,5+rand()*5,j%2)
 }
 for(let i=0;i<28;i++){
  let x=-12+i*.9,y=7.9-1.8*Math.sin(i*Math.PI/27)
  let next=7.9-1.8*Math.sin((i+1)*Math.PI/27)
  quad([x,y,2],[.9,next-y,0],[0,-.03,0],'white',iron)
  face(x,y-.092,2,.116,.181,'white',E(warm));glow(x,y-.09,2,.55)
 }
 for(let x of [-7,-3,5,9])box(x,.04,1.55,.15,.1,.42,amber)
 // the payphone past the bar: a post, a hood, a handset, a little lit card that says PHONE
 box(12.95,1.05,1.85,.09,2.1,.09,iron);box(12.95,1.78,1.98,.66,.96,.36,[.15,.19,.25]);box(12.95,2.3,1.98,.74,.08,.44,iron)
 face(12.95,2.12,2.17,.46,.15,'white',E([.37,.77,.72]));box(12.8,1.66,2.17,.1,.36,.07,iron);box(13.08,1.62,2.17,.16,.22,.04,[.3,.32,.36])
 for(let i=0;i<9;i++)face(13.037+i%3*.043,1.689-Math.floor(i/3)*.051,2.198,.03,.035,'white',E([.83,.84,.71]))
 for(let h of [1.51,1.81]){
  box(12.8,h,2.221,.129,.098,.118,iron)
  face(12.8,h+.028,2.283,.107,.012,'white',tin)
 }
 face(12.79,1.674,2.212,.019,.216,'white',tin)
 for(let j=0;j<13;j++)quad([12.8+j*.016,1.45-.258*Math.sin(j*.241),2.19],[.017,-.258*(Math.sin((j+1)*.241)-Math.sin(j*.241)),0],[0,-.022,0],'white',iron)
 face(12.95,2.12,2.18,.57,.14,'card0',E(white))
 face(13.03,1.92,2.18,.32,.082,'card1',E(warm))
 box(12.95,.11,1.85,.37,.22,.37,tin)
 for(let x of [12.63,13.27])box(x,1.82,2.17,.026,.95,.32,tin)
 box(12.95,2.26,2.2,.65,.019,.18,E(mint))
 glow(12.95,2.12,2.2,.55,'95,196,184')
}
// E(c): the same colour, marked as glowing on its own (the shader reads a negative colour as emissive)
const E=c=>[-Math.abs(c[0]),-Math.abs(c[1]),-Math.abs(c[2])],racks=[-9,-5,-1],wood=[.45,.21,.135],wine=[.43,.11,.17],peach=[1,.61,.4],mint=[.21,.64,.54],honey=[1,.78,.37]
function glow(x,y,z,r,c='255,178,78'){halos.push([x,y,z,r,c])}
// Faceted surfaces, with a warm key light from above and left.
function ball(x,y,z,w,h,d,c,n=8){
 let wt=textures.white,t0=wt[0],t1=wt[1],t2=wt[2],t3=wt[3],step=6.28318/n;
 for(let i=0;i<n;i++){
  let a=i*step,u=a+step,ca=Math.cos(a),sa=Math.sin(a),cu=Math.cos(u),su=Math.sin(u);
  for(let j=-2;j<2;j++){
   let b=j*.785398,v=b+.785398,cb=Math.cos(b),sb=Math.sin(b),cv=Math.cos(v),sv=Math.sin(v);
   let sh=.82+.31*Math.sin(b+.39)-.17*Math.cos(a+.4),cr=c[0]*sh,cg=c[1]*sh,cbl=c[2]*sh;
   let ax=x+w*ca*cb,ay=y+h*sb,az=z+d*sa*cb;
   let bx=x+w*cu*cb,by=ay,bz=z+d*su*cb;
   let dx=x+w*cu*cv,dy=y+h*sv,dz=z+d*su*cv;
   let ex=x+w*ca*cv,ey=dy,ez=z+d*sa*cv;
   putV(ax,ay,az,cr,cg,cbl,0,0,0,0,0,t0,t1,t2,t3);
   putV(bx,by,bz,cr,cg,cbl,0,0,0,0,0,t0,t1,t2,t3);
   putV(dx,dy,dz,cr,cg,cbl,0,0,0,0,0,t0,t1,t2,t3);
   putV(ax,ay,az,cr,cg,cbl,0,0,0,0,0,t0,t1,t2,t3);
   putV(ex,ey,ez,cr,cg,cbl,0,0,0,0,0,t0,t1,t2,t3);
   putV(dx,dy,dz,cr,cg,cbl,0,0,0,0,0,t0,t1,t2,t3);
  }
 }
}
function plant(x,y,z,s){
 ball(x,y+.23*s,z,.29*s,.36*s,.29*s,[.8,.33,.2])
 for(let i=0;i<10;i++)ball(x+s*Math.sin(i*4)*.24,y+s*(.68+rand()*.48),z+s*Math.cos(i*4)*.24,.13*s,.31*s,.14*s,mul(mint,.45+rand()*.5))
}
// Saturday Night. The same room is also seen from the booth and after closing.
function lounge(){
 const plum=[.22,.067,.132],blue=[.094,.105,.19],brass=[.73,.432,.207],oak=[.354,.167,.115]
 // Coffered ceiling, pendant shades and a low brass picture rail.
 for(let z of [-7.4,-5,-2.36]){
  box(0,4.32,z,14,.31,.27,oak)
  face(0,4.21,z+.14,14,.036,'white',brass)
 }
 for(let x of [-5.6,-2.8,0,2.8,5.6])box(x,4.34,-3.9,.154,.17,8.1,oak)
 for(let x of [-6.95,6.95]){
  side(x,.69,-3,10,1.38,'wood',plum,0,5,1)
  box(x,1.4,-3,.09,.062,10,brass)
 }
 for(let [x,y,z] of [[-4.77,3.17,-3.12],[-2.11,3.17,-3.12],[4.09,3.57,-2.04]]){
  box(x,(y+4.5)/2,z,.022,4.5-y,.022,iron)
  box(x,y+.17,z,.106,.17,.106,brass)
  for(let j=0;j<8;j++){
   let a=j*Math.PI/4,b=a+Math.PI/4
   function rim(r,h,v){return [x+r*Math.sin(v),y+h,z+r*Math.cos(v)]}
   let p=rim(.21,.149,a),q=rim(.21,.149,b),u=rim(.349,-.17,a),v=rim(.349,-.17,b)
   let color=E(j%2?[.94,.46,.22]:[1.14,.69,.31])
   // Two triangles form each facet.
   function panel(a,b,c){
    let uv=textures.white
    for(let k of [a,b,c])putV(k[0],k[1],k[2],color[0],color[1],color[2],0,0,0,0,0,uv[0],uv[1],uv[2],uv[3])
   }
   panel(p,q,v);panel(p,v,u)
  }
  ball(x,y-.177,z,.364,.039,.364,brass)
  ball(x,y-.209,z,.306,.064,.306,E([1.25,1.02,.63]))
  glow(x,y-.17,z,1.61,'255,171,79')
 }
 // Recessed stage. Brass footlights and a lead that follows the floor to the amp.
 box(2,.18,-6,6.65,.36,3.7,oak)
 floor(2,.364,-6,6.62,3.68,'wood',[.93,.78,.89],.46,3,1)
 face(2,.175,-4.139,6.64,.31,'white',plum)
 for(let y of [.059,.326])face(2,y,-4.131,6.64,.026,'white',brass)
 for(let i=0;i<10;i++){
  let x=-.98+i*.66
  face(x,.194,-4.128,.215,.082,'white',iron)
  face(x,.194,-4.122,.148,.049,'white',E(honey))
 }
 for(let j=0;j<19;j++){
  let a=j*.39
  quad([2+.122*j,.377,-4.65-.24*Math.sin(a)],[.123,0,.24*(Math.sin(a)-Math.sin(a+.39))],[0,0,.026],'white',iron)
 }
 face(2,2.34,-7.64,6.7,3.94,'white',blue)
 for(let x of [.3,3.7])glow(x,2.63,-7.02,1.63,'238,94,88')
 face(2,2.08,-7.61,5.75,3.4,scene?'nightfall':'s10',E([.88,.85,1]))
 // Padded proscenium and gathered velvet. Each fold fans out above the tieback.
 for(let s of [-1,1]){
  let edge=2+s*3.39
  box(edge,2.31,-7.11,.29,3.94,.5,oak)
  face(edge,2.3,-6.849,.069,3.84,'white',brass)
  for(let j=0;j<9;j++){
   let x=edge-s*(.16+j*.072),z=-7.19+Math.sin(j*2.5)*.085
   let c=mul(wine,.72+.49*Math.sin(j*2.6))
   quad([x,1.69,z],[s*.141,0,.02],[-s*j*.069,2.43,0],'white',c)
   quad([x,1.69,z],[s*.141,0,.02],[-s*j*.057,-1.33,.01],'white',mul(c,.85))
  }
  box(edge-s*.38,1.71,-7.062,.734,.109,.141,brass)
  box(edge-s*.65,1.54,-6.989,.059,.32,.049,honey)
 }
 box(2,3.954,-7.077,7.06,.477,.419,plum)
 for(let i=0;i<5;i++){
  let x=-.8+i*1.4
  ball(x,3.788,-7.014,.711,.29,.226,wine)
  face(x,3.847,-6.77,.107,.107,'white',E(honey))
 }
 box(2,3.083,-7.39,4.39,.837,.123,blue)
 face(2,3.083,-7.318,4.32,.783,'s1',E(white))
 face(2,2.49,-7.316,3.45,.378,'s2',E(white))
 for(let x of [-.5,4.6]){
  box(x,1.051,-5.7,.88,1.37,.75,iron)
  face(x,1.051,-5.316,.784,1.261,'white',blue)
  for(let y of [.79,1.387]){
   let r=y<1?.291:.182
   ball(x,y,-5.31,r,r,.042,[.35,.24,.24])
   ball(x,y,-5.283,r*.86,r*.86,.05,iron)
   ball(x,y,-5.242,r*.37,r*.37,.041,[.2,.16,.19])
  }
  face(x,1.616,-5.223,.206,.05,'white',brass)
 }
 box(2,1.103,-4.65,.046,1.502,.046,iron)
 box(2,1.33,-4.65,.068,.093,.068,brass)
 ball(2,.398,-4.65,.304,.052,.302,iron)
 limb([1.891,1.809,-4.64],[2.104,1.951,-4.65],.046,iron)
 ball(2.116,1.957,-4.65,.093,.1,.095,[.89,.76,.66])
 // The bar mirror, three staggered shelves and a row of little golden lights.
 box(-4.23,2.37,-7.82,5.09,3.23,.23,oak)
 face(-4.23,2.36,-7.69,4.89,2.97,'white',blue)
 for(let x of [-6.5,-4.99,-3.47,-1.96])box(x,2.41,-7.44,.074,2.97,.46,brass)
 for(let k=0;k<3;k++){
  let y=1.58+k*.723
  box(-4.23,y,-7.39,4.97,.097,.626,oak)
  face(-4.23,y,-7.071,4.93,.034,'white',brass)
  face(-4.23,y+.104,-7.65,4.71,.102,'white',E([.98,.52,.19]))
  for(let j=0;j<15;j++){
   if((j+2*k)%6===1||j===4&&k===1)continue
   let x=-6.322+j*.298
   bottle(x,y+.05,-7.31,(j*7+k+j%2)%3)
   if((j+k)%4===0)box(x,y+.546,-7.31,.064,.081,.064,brass)
  }
 }
 for(let i=0;i<4;i++){
  let x=-5.67+i*.936
  box(x,1.217,-7.42,.869,.552,.639,[.32,.156,.118])
  face(x,1.232,-7.09,.236,.047,'white',brass)
 }
 for(let x of [-5.73,-4.23,-2.73])glow(x,2.14,-7,1.6,'255,152,68')
 for(let x of [-4.6,-3.18,-1.76]){
  ball(x,.049,-.85,.367,.042,.367,iron)
  box(x,.43,-.85,.12,.86,.12,iron)
  ball(x,.697,-.85,.427,.057,.427,brass)
  ball(x,.818,-.85,.45,.141,.45,wine)
  ball(x,.923,-.85,.357,.056,.357,[.62,.167,.189])
 }
 if(scene){
  // Channel-tufted banquette and the tent card for phone requests.
  box(4.42,.74,-1.94,3.13,1.48,.56,plum)
  for(let i=0;i<11;i++){
   let x=2.996+i*.284
   box(x,1.04,-1.652,.269,.776,.128,mul(wine,1+.073*(i%2)))
   face(x,1.123,-1.58,.035,.035,'white',brass)
  }
  box(4.42,1.478,-1.91,3.18,.039,.57,brass)
  box(4.42,.34,-1.42,3.13,.65,.68,[.54,.147,.202])
  box(3.64,.64,-.32,2.93,.12,1.23,oak)
  face(3.64,.647,.309,2.92,.041,'white',brass)
  box(3.64,.32,-.32,.22,.64,.22,iron)
  for(let x of [3.43,4])ball(x,.706,-.33,.162,.009,.162,warm)
  bottle(3.43,.715,-.33,1);bottle(4,.715,-.33,0)
  box(2.72,.977,-.25,.406,.546,.06,plum)
  face(2.72,.977,-.214,.381,.516,'clubphone',E(warm))
  box(2.72,.722,-.25,.49,.042,.229,brass)
  // A pencil on a half-filled request slip.
  floor(2.586,.71,.103,.43,.279,'white',warm)
  for(let j=0;j<4;j++)floor(2.555,.715,.014+.048*j,.29,.012,'white',wine)
  limb([2.723,.727,.186],[2.92,.727,-.075],.014,honey)
  for(let x of [4.28,5.7])box(x,1.31,-4.18,.1,2.62,.1,oak)
  box(4.99,1.69,-4,1.73,.913,.17,oak)
  face(4.99,1.69,-3.9,1.622,.839,'regulars',E(warm))
 }
 box(4.99,2.81,-4,1.73,1.311,.17,oak)
 face(4.99,2.81,-3.908,1.64,1.233,'white',brass)
 face(4.99,2.81,-3.901,1.568,1.155,scene?'nextup':'white',scene?E(warm):blue)
 for(let x of [4.33,5.65])box(x,3.951,-4,.026,1.094,.029,brass)
 box(.06,4,-2.11,.025,1,.025,iron)
}
function interior(){
 // A neighbourhood noticeboard, transistor radio and the heater under the posters.
 let rx=scene===1?3.8:-4.18
 box(rx,1.43,-2.23,.62,.37,.33,iron)
 face(rx,1.47,-2.055,.55,.16,'print1',E(warm))
 for(let j=0;j<4;j++)face(rx,1.36-j*.025,-2.05,.53,.012,'white',wood)
 box(rx-.27,1.84,-2.25,.013,.55,.013,iron)
 if(scene===1){
  box(-2.6,.25,-2.14,1,.49,.28,[.71,.63,.5])
  for(let j=0;j<11;j++)box(-3+j*.08,.26,-1.99,.026,.34,.015,wood)

  if(district.tin)box(2.58,1.33,-2,.36,.18,.36,wine)
 }else{
  lit(2,2,-5.49,3.19,[.25,.25,.78])
  lit(-3.65,1.5,-1.96,2.7,[1,.52,.28])
 }

 for(let x of [-5,-2,1,4])for(let z of [-2,-6])lit(x,3,z,4.3,scene===1?[.73,.6,.49]:[.57,.32,.31])
 floor(0,0,-2,14,12,scene?'carpet':'wood',scene===1?white:[1,.83,.94],.65,8,8)
 floor(0,4.5,-2,14,12,scene?'ceiling':'concrete',scene===1?[.46,.38,.34]:[.25,.19,.293],.8,8,7)
 face(0,2.25,-8,14,4.5,scene===1?'concrete':'brick',scene===1?[.41,.29,.26]:[1.6,1.35,1.1],.52,7,3)
 for(let x of [-7,7])side(x,2.25,-2,12,4.5,'wood',white,.7,7,2)
 for(let x of [-6.45,6.45])plant(x,0,-5,scene===1?1.26:1.7)
 if(scene===1){
  // A panoramic print in stained pine surrounds, washed by a row of tube lights.
  face(0,3.12,-7.88,13.82,2.16,'inlet',E([.94,.86,.78]))
  for(let y of [2.034,4.221]){
   box(0,y,-7.87,14,.121,.164,wood)
   face(0,y,-7.78,14,.032,'white',honey)
  }
  for(let x of [-6.88,-3.48,3.48,6.88])box(x,3.12,-7.834,.064,2.14,.069,wood)
  for(let z of [-7.4,-4.31,-1.22]){
   box(0,4.314,z,14,.365,.29,[.39,.224,.14])
   face(0,4.181,z+.149,14,.061,'white',iron)
  }
  for(let x of [-5.54,-2.69,0,2.69,5.54])box(x,4.396,-3.8,.143,.18,8.39,wood)
  for(let z of [-6.27,-2.31])for(let x of (z<-5?[-4.7,0,4.7]:[-3.88,1.93])){
   for(let j of [-1,1])box(x+j*.79,4.19,z,.021,.62,.021,iron)
   box(x,3.889,z,2.38,.147,.57,iron)
   box(x,3.858,z,2.33,.096,.59,[.57,.44,.32])
   for(let s of [-1,1]){
    floor(x,3.806,z+s*.115,2.19,.158,'white',E([1.23,1.11,.88]))
    face(x,3.797,z+s*.115,2.19,.032,'white',E(warm))
   }
   glow(x,3.745,z,1.62,'255,208,142')
  }
  for(let [x,z,w] of [[-3.85,-3.05,3.22],[-.52,-4.42,3.22],[-1.18,-.28,2.24],[3.52,-2.21,4.69],[0,-7.35,13.5]]){
   floor(x,.008,z,w,1.44,'white',[.127,.073,.079])
   floor(x,.014,z,w-.09,1.23,'white',iron)
  }
  for(let x of [-5,-1.65,1.7])shelf(x,-7.35,9)
  // Pinboard behind the till. Leave a quiet patch behind the clerk.
  box(5.07,1.046,-7.33,3.46,2.072,.45,wood)
  face(5.07,1.39,-7.081,3.31,1.214,'white',[.25,.137,.107])
  for(let j of [0,1,2,3]){
   let x=[3.71,4.14,5.92,6.395][j],y=1.55+Math.sin(j*4)*.143
   face(x,y,-7.052,.394,.59,'white',j%2?peach:warm)
   face(x,y+.143,-7.047,.34,.077,'white',wine)
   for(let i=0;i<4;i++)face(x,y+.026-i*.064,-7.046,.237+.06*Math.sin(i),.017,'white',iron)
   face(x,y+.265,-7.044,.043,.042,'white',red)
  }
  // A bin of ex-rentals in front of the comedy rack.
  box(-1.18,.47,-.28,2.06,.94,.96,[1.23,1.06,.88],'wood')
  box(-1.18,.132,-.28,2.104,.208,.989,iron)
  for(let s of [-1,1]){
   box(-1.18+s*1.01,.62,-.28,.082,1.067,1.02,wood)
   box(-1.18+s*1.01,1.174,-.28,.105,.062,1.05,honey)
  }
  face(-1.18,.462,.217,1.882,.296,'s0',E([.94,.85,.74]))
  for(let j=0;j<8;j++)for(let i=0;i<3;i++){
   let x=-2.04+.245*j,z=-.62+i*.27,y=1.1-.055*i+.035*rand()
   box(x,y,z,.23,.36,.09,iron);face(x,y,z+.046,.218,.347,'m'+(j+i*4))
  }
  box(-1.18,.88,.213,2.09,.26,.08,navy)
  face(-1.18,.88,.255,1.25,.215,'s11')
  shelf(-3.85,-3.05,4);shelf(-.52,-4.42,5)
  // Two suspended poster frames leave the sunset visible down the centre aisle.
  for(let x of [-4.79,-3.79]){
   for(let s of [-1,1])box(x+s*.324,3.764,-3,.016,1.44,.016,iron)
   box(x,2.744,-3,.965,1.332,.096,iron)
   face(x,2.744,-2.94,.896,1.265,'white',warm)
   face(x,2.744,-2.93,.844,1.216,'m'+(x<-4?3:5))
  }
  box(3.42,2.91,-5,1.69,1.29,.92,iron)
  box(3.42,2.91,-4.53,1.6,1.18,.05,[.21,.205,.223])
  face(3.324,2.91,-4.497,1.36,1.059,'white',iron)
  for(let x of [2.81,4.03])box(x,3.96,-5,.05,1.08,.05,iron)
  for(let j=0;j<11;j++)face(4.099,3.33-j*.044,-4.49,.132,.022,'white',iron)
  for(let y of [2.55,2.74])ball(4.099,y,-4.49,.073,.074,.044,iron)
  face(4.095,2.427,-4.49,.054,.028,'white',E(red))
  glow(3.42,2.91,-4.44,1.8,'116,211,255')
 }else{
  lounge()
 }
 let x=scene===1?3.52:-3.65
 box(x,.58,-2.21,4.52,1.16,1.18,white,'wood')
 box(x,1.18,-2.2,4.65,.13,1.34,[.71,.42,.24])
 box(x,.97,-1.61,4.52,.047,.06,honey)
 // An enamel coffee mug on a cork mat, next to the radio.
 let cup=scene===1?3.53:-3.06
 ball(cup,1.254,-1.81,.161,.009,.152,wood)
 box(cup,1.343,-1.81,.16,.179,.157,warm)
 floor(cup,1.434,-1.81,.133,.126,'white',iron)
 for(let y of [1.38,1.305])box(cup+.115,y,-1.81,.08,.018,.026,warm)
 box(cup+.15,1.343,-1.81,.019,.094,.026,warm)
 face(cup,1.338,-1.729,.153,.034,'white',navy)
 // Kick rail and scuffed trim on the front of the desk.
 for(let a of [-2.16,-.74,.74,2.16])box(x+a,.52,-1.609,.061,.89,.039,wood)
 box(x,.13,-1.584,4.51,.16,.078,iron)
 box(x,1.117,-1.533,4.64,.032,.043,honey)
 if(scene===1)plant(x+1.87,1.25,-2.3,.61)
 if(scene===1){
  box(-1.12,1.153,.128,.266,.399,.096,[.71,.48,.29])
  face(-1.12,1.15,.18,.02,.41,'white',warm)
  face(-1.12,1.17,.183,.27,.019,'white',warm)
  box(-1.815,2.079,-3.938,.049,.354,.063,iron)
  box(-1.815,2.238,-3.938,1.23,.313,.067,wood)
  face(-1.815,2.238,-3.898,1.168,.27,'genre3',E(warm))
  box(3.42,2.225,-5,1.79,.085,1.13,navy)
  // Green reading lamp and the rental club's painted counter panels.
  for(let a of [-1.45,0,1.45]){
   face(x+a,.558,-1.566,1.326,.754,'white',navy)
   for(let y of [.212,.898])face(x+a,y,-1.556,1.24,.019,'white',honey)
  }
  for(let j=0;j<3;j++)for(let i=0;i<7;i++)
   face(x-.52+i*.173,.736-j*.159,-1.55,.134,.043,'white',iron)
  ball(1.47,1.27,-2.42,.192,.041,.174,iron)
  box(1.47,1.57,-2.42,.044,.621,.044,honey)
  ball(1.47,1.91,-2.42,.302,.146,.173,navy)
  box(1.47,1.842,-2.42,.562,.053,.347,E(warm))
  glow(1.47,1.793,-2.42,.97)
  lit(1.47,1.77,-2.42,1.65,[1,.55,.19])
  box(-1.96,1.24,-.37,.38,.47,.066,wood)
  face(-1.96,1.24,-.33,.344,.411,'white',warm)
  face(-1.96,1.39,-.322,.34,.084,'white',wine)
  for(let i=0;i<28;i++)face(-2.096+i%7*.045,1.289-Math.floor(i/7)*.059,-.318,.024,.031,'white',i%7?iron:wine)
  box(2.27,1.274,-1.79,.49,.046,.39,wine)
  floor(2.27,1.302,-1.79,.458,.354,'white',warm)
  for(let j=0;j<7;j++)floor(2.27,1.306,-1.94+.045*j,.411,.006,'white',wood)
  for(let i=0;i<4;i++)face(1.82,1.29+i*.079,-1.765,.078,.081,'white',honey)
  face(2.07,.66,-1.546,1.085,.223,'s8')
  box(2.07,.41,-1.513,1.083,.16,.092,iron)
  face(2.07,.476,-1.461,1.086,.027,'white',honey)
  box(4.48,1.326,-1.844,.847,.158,.544,[.76,.69,.54])
  for(let i=0;i<9;i++)for(let j=0;j<3;j++)box(4.16+i*.078,1.412,-1.638-j*.074,.064,.033,.058,i===8?wine:iron)
  box(4.5,1.57,-2.19,.74,.64,.59,[.84,.75,.62]);face(4.5,1.59,-1.88,.61,.45,'white',navy)
  for(let j=0;j<6;j++)box(4.5,1.72-j*.05,-1.87,.33+.1*Math.sin(j),.017,.01,mint)
  for(let i=0;i<4;i++){box(1.7,1.29+i*.079,-1.96,.51,.074,.37,iron);face(1.7,1.29+i*.079,-1.77,.44,.058,'white',i%2?peach:warm)}
 }else{
  for(let j=0;j<3;j++){
   let u=x+(j-1)*1.44
   face(u,.574,-1.571,1.332,.714,'white',[.234,.082,.118])
   for(let i=0;i<13;i++)face(u-.594+i*.099,.574,-1.56,.026,.68,'white',wood)
  }
  box(x,.273,-1.367,4.39,.064,.068,honey)
  for(let i of [-2,0,2])box(x+i,.27,-1.48,.074,.067,.227,wood)
  box(-2.3,1.31,-1.92,1.025,.126,.744,wine)
  // An angled binder rest keeps the gold cover visible from the doorway.
  for(let u of [-2.727,-1.873])box(u,1.48,-2.19,.049,.241,.056,honey)
  quad([-2.806,1.627,-2.245],[1.012,0,0],[0,-.245,.671],scene?'folio':'wood',E(warm))
  face(-2.3,1.306,-1.542,.949,.059,'white',warm)
  for(let j of [-1,1])box(-2.3,1.307+j*.05,-1.539,1.023,.028,.025,wine)
  ball(-4.77,1.278,-1.85,.235,.036,.228,iron)
  ball(-4.77,1.347,-1.85,.193,.134,.191,honey)
  box(-4.77,1.502,-1.85,.052,.08,.052,iron)
  ball(-4.77,1.552,-1.85,.069,.026,.069,warm)
  glow(-4.77,1.55,-1.77,.49)
 }
}
function bottle(x,y,z,i){let c=[mint,peach,honey][i];box(x,y+.16,z,.135,.32,.137,mul(c,.59));box(x,y+.39,z,.057,.16,.061,mul(c,.63))
 box(x,y+.326,z,.098,.046,.096,mul(c,.73))
 box(x,y+.46,z,.069,.036,.072,honey)
 face(x,y+.17,z+.07,.134,.133,'white',warm)
 face(x,y+.19,z+.073,.13,.047,'white',i?wine:pine)
 face(x-.048,y+.279,z+.072,.012,.067,'white',warm)}
// Cut cloth between shoulder, elbow and hand. The forearms actually reach the counter.
function limb(a,b,r,c){
 let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz)||1
 let h=Math.hypot(dy,dz)||1
 let u=[0,dz/h,-dy/h],v=[-h/d,dx*dy/(d*h),dx*dz/(d*h)]
 function ring(i){return u.map((n,k)=>r*(n*Math.cos(i)+v[k]*Math.sin(i)))}
 for(let i=0;i<6;i++){
  let p=ring(i*Math.PI/3),q=ring((i+1)*Math.PI/3)
  quad(a.map((n,k)=>n+p[k]),q.map((n,k)=>n-p[k]),[dx,dy,dz],'white',mul(c,.78+.23*Math.cos(i)))
 }
}
// Rings in model space, clockwise from the left temple. Keep a continuous
// UV across the cheekbones, instead of sticking a flat portrait on the skull.
function suit(x,y,z,rings,color,yaw,tilt,skinMap){
 const sn=Math.sin(yaw),cs=Math.cos(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
 const profile=[[-.84,.62],[-.45,.91],[0,1],[.45,.91],[.84,.62],[1,.04],[.72,-.74],[0,-1],[-.72,-.74],[-1,.04]]
 function ring(row){
  let [h,w,d,shift]=row
  return profile.map(function(p){
   let a=p[0]*w,b=p[1]*d+(shift||0),c=b*ct+h*st
   return [x+a*cs+c*sn,y+h*ct-b*st,z+c*cs-a*sn]
  })
 }
 let prev=ring(rings[0])
 for(let j=1;j<rings.length;j++){
  let next=ring(rings[j])
  for(let i=0;i<10;i++){
   let k=(i+1)%10,front=skinMap&&i<4
   let tex=textures[front?skinMap:'white'],shade=(i===0?.79:i===1?.97:i===2?1:.72)*(rings[j][5]||1)
   let rgb=mul(front?white:color,shade),t0=tex[0],t1=tex[1],t2=tex[2],t3=tex[3]
   let l=i/4*.999,r=k/4*.999,b=(rings[j-1][4]||0)*.999,tt=(rings[j][4]||0)*.999
   let pi=prev[i],pk=prev[k],nk=next[k],ni=next[i]
   putV(pi[0],pi[1],pi[2],rgb[0],rgb[1],rgb[2],0,0,0,l,b,t0,t1,t2,t3)
   putV(pk[0],pk[1],pk[2],rgb[0],rgb[1],rgb[2],0,0,0,r,b,t0,t1,t2,t3)
   putV(nk[0],nk[1],nk[2],rgb[0],rgb[1],rgb[2],0,0,0,r,tt,t0,t1,t2,t3)
   putV(pi[0],pi[1],pi[2],rgb[0],rgb[1],rgb[2],0,0,0,l,b,t0,t1,t2,t3)
   putV(nk[0],nk[1],nk[2],rgb[0],rgb[1],rgb[2],0,0,0,r,tt,t0,t1,t2,t3)
   putV(ni[0],ni[1],ni[2],rgb[0],rgb[1],rgb[2],0,0,0,l,tt,t0,t1,t2,t3)
  }
  prev=next
 }
}
function person(x,y,z,t,c,hair,id){
 t=Math.floor(t*8)/8
 let gus=id===0,dave=id===1,rhonda=id===2,seated=id>=3
 let phase=(t+id*4.2)%19,task=Math.pow(Math.max(0,Math.sin(phase*.39)),2)
 let glance=Math.min(1,Math.max(0,2-Math.abs(phase-12)))
 let skin=[[.83,.54,.37],[.72,.45,.3],[.84,.6,.45],[.56,.35,.27],[.91,.72,.54]][id]
 let yaw=seated?(id===3?.64:-.78)*(1-.65*glance):(rhonda?.15:-.19)+glance*(rhonda?-.52:.55)
 let tilt=seated?.04:.06+task*(gus?.27:.15)
 let shoulders=y+(dave?1.57:gus?1.43:1.49),h=shoulders+.221-task*.022
 let hx=x+.025*Math.sin(t*.63+id),hz=z+(gus?.119:.065)+task*.039
 let shirt=[[.25,.39,.3],[.29,.46,.58],[.49,.17,.2],[.21,.42,.43],[.71,.47,.25]][id]
 let locks=[[.35,.3,.26],[.13,.09,.07],[.21,.102,.076],[.12,.09,.08],[.36,.2,.105]][id]
 let w=gus?.286:rhonda?.228:.259
 suit(x,shoulders,z,[[-.61,w*.83,.143,0,0,.63],[-.38,w*.9,.163,0,0,.79],[-.15,w,.179,.011],[-.031,w,.136,.02],[.028,.101,.1,.03]],shirt,0,0)
 limb([x,shoulders-.048,z+.03],[hx,h-.058,hz],.077,mul(skin,.81))
 for(let sign of [-1,1]){
  let sx=x+sign*(w-.012),ex=x+sign*(w+.038),reach=z+(rhonda?.52:gus?.48:.41)
  let handX=x+sign*.184+(rhonda&&sign===1?.176*Math.sin(t*2.2)*task:0)
  let hy=seated?.816+(id===3?.12*glance:0):1.286+(gus?.126*task:dave?.07*task:0)
  let elbow=[ex,shoulders-.31,z+.09],hand=[handX,hy,reach]
  limb([sx,shoulders-.075,z+.015],elbow,.088,rhonda?warm:shirt)
  limb(elbow,hand,.059,gus?mul(shirt,1.18):skin)
  ball(handX,hy,reach,.064,.047,.074,skin,5)
  if(rhonda&&sign===1)box(handX,1.258,reach,.28,.022,.176,warm)
  quad([x+sign*.013,shoulders-.135,z+.205],[sign*.12,.119,-.039],[sign*.023,-.074,.011],'white',rhonda?warm:mul(shirt,1.32))
 }
 if(!seated){
  face(x+.115,shoulders-.182,z+.195,.098,.044,'white',warm)
  for(let j=0;j<3;j++)face(x,shoulders-.195-j*.079,z+.197-j*.006,.013,.013,'white',warm)
 }
 let jaw=gus?.102:.085
 suit(hx,h,hz,[[-.147,.05,.058,.041,1,.82],[-.11,jaw,.093,.018,.86],[-.029,.123,.128,0,.55],[.058,.12,.13,0,.24],[.128,.109,.105,0,0]],skin,yaw,tilt,'face'+id)
 suit(hx,h,hz,[[.066,.129,.131,-.005,0,.84],[.132,.137,.136,-.01],[.177,.099,.104,-.012,0,1.2],[.194,0,0,-.013]],locks,yaw,tilt)
 for(let s of [-1,1]){
  ball(hx+s*.117*Math.cos(yaw),h-.007,hz-s*.117*Math.sin(yaw),.023,.039,.027,skin,4)
  if(!gus)limb([hx+s*.105,h+.099,hz],[hx+s*.117,h+(rhonda?-.109:.008),hz-.03],rhonda?.049:.027,locks)
 }
 if(rhonda)ball(hx-.056,h+.115,hz-.124,.087,.098,.09,locks,6)
 if(gus){
  let py=1.286+.126*task
  for(let sign of [-1,1]){
   let u=[sign*.216,-.01,-.046],v=[0,-.213,.091]
   quad([x,py+.115,z+.52],u,v,'white',mul(warm,sign<0?.8:.95))
   for(let j=0;j<4;j++)quad([x+sign*.017,py+.042-j*.029,z+.554+j*.013],[sign*.158,0,-.032],[0,-.009,.004],'white',wood)
  }
  face(x,py+.076,z+.547,.318,.064,'print2')
 }else if(dave)box(x,1.30+.07*task,z+.42,.36,.083,.22,iron)
}
// Mr. Hale and Biscuit, walking the Strip: a parka, a red hat, a golden dog that is friendly, just loud.
// Flat limbs facing the camera, boxes for the rest: the PS1 way of drawing someone across the road.
function hale(x,z,ph){
 let coat=[.86,.66,.43],legs=[.34,.34,.42],skin=peach,hat=[.92,.2,.16],dog=[1,.74,.42],dogDark=[.66,.42,.2]
 let sw=Math.sin(ph),bob=Math.abs(Math.cos(ph))*.035
 for(let i of [-1,1])quad([x-.07+i*.06,.86+bob,z+.03*i],[.13,0,0],[sw*i*.2,-.86,0],'white',legs)
 for(let i of [-1,1])box(x+sw*i*.2+.04,.04,z+.03*i,.2,.08,.13,iron)
 box(x,1.2+bob,z,.5,.78,.32,coat)
 for(let i of [-1,1])quad([x-.04+i*.27,1.52+bob,z+.05],[.11,0,0],[-sw*i*.16,-.58,0],'white',coat)
 ball(x,1.75+bob,z,.24,.27,.23,skin)
 box(x,1.91+bob,z,.27,.14,.26,hat);box(x,2.01+bob,z,.09,.06,.09,hat)
 box(x+.02,1.58+bob,z+.02,.42,.08,.34,[.9,.86,.74])
 // his torch, in the left hand, pointing at the pavement ahead
 let tx=x-.27-.16*sw;box(tx,.95+bob,z+.12,.09,.09,.2,iron);box(tx+.06,.95+bob,z+.22,.05,.07,.03,E(warm))
 // the lead, from his right hand to the dog's collar
 let hx=x+.27+.16*sw,hy=.95+bob,dx=x+1.35,dz=z+.12,step=Math.sin(ph*1.6),db=Math.abs(Math.cos(ph*1.6))*.03
 quad([hx,hy,z+.06],[dx+.3-hx,.52+db-hy,dz-z-.06],[0,-.018,0],'white',iron)
 box(dx,.42+db,dz,.64,.24,.24,dog)
 box(dx+.38,.56+db,dz,.24,.21,.2,dog);box(dx+.53,.51+db,dz,.13,.1,.13,dogDark);box(dx+.6,.53+db,dz,.04,.04,.05,iron)
 box(dx+.33,.69+db,dz,.07,.09,.16,dogDark)
 for(let i of [-1,1])for(let j of [-.22,.22])quad([dx+j-.035,.32+db,dz+.07*i],[.07,0,0],[step*i*.09*(j>0?1:-1),-.32,0],'white',dog)
 quad([dx-.32,.5+db,dz],[.04,0,0],[-.16,.12+.06*Math.sin(ph*5),0],'white',dog)
}
// Foreground sets are submitted only for their shot. All are in world
// space, so the windshield, cup and pine branches can occlude the street.
// Pleated paper shade, dark brass foot and a pool of light on the table.
function paperLamp(x,y,z,s,t){
 box(x,y+.027*s,z,.26*s,.054*s,.23*s,wood)
 box(x,y+.26*s,z,.033*s,.49*s,.033*s,honey)
 for(let j=0;j<14;j++){
  let a=j*Math.PI/7,b=a+Math.PI/7
  for(let k=0;k<4;k++){
   let r=(.216-.021*k)*s
   quad([x+r*Math.cos(a),y+s*(.352+.071*k),z+r*Math.sin(a)],
    [r*(Math.cos(b)-Math.cos(a)),0,r*(Math.sin(b)-Math.sin(a))],
    [-.021*s*Math.cos(a),.075*s,-.021*s*Math.sin(a)],'white',E(mul(j%2?peach:honey,1-.063*k)))
  }
 }
 dynHalos.push([x,y+.44*s,z,.57*s,'255,147,58',.44+.012*Math.sin(t)])
 dynHalos.push([x,y+.08*s,z,.54*s,'255,138,47',.31,1,.36])
}
function cutaway(v,t,low){
 if(v===1){
  // Drop slot and hours card at the entrance.
  box(-3.12,.81,1.11,.79,1.62,.58,navy)
  box(-3.12,1.63,1.11,.87,.084,.69,tin)
  face(-3.12,1.41,1.412,.74,.162,'s8',E(warm))
  face(-3.12,1.19,1.414,.62,.115,'white',iron)
  box(-3.12,1.27,1.43,.69,.05,.13,tin)
  face(-3.12,.59,1.417,.62,.14,'s11',warm)
  if(winter)box(-3.12,1.69,1.1,.82,.054,.58,frost)
  dynHalos.push([-5,2.55,.31,.86,'255,84,39',.22])
 }
 if(v===2){
  face(7.417,4.364,-5.31,3.97,.526,'card11',E(warm))
  box(4.23,1.32,-4.48,.118,2.42,.13,iron)
  face(4.23,2.41,-4.37,1.8,.56,'card12',E(white))
  for(let s of [-1,1])for(let j=0;j<6;j++){
   let x=s*3.77+1.94*Math.sin(j*.25)-.25
   box(x,.226+j*.087,8-j*1.74,.091,.51,.095,iron)
   face(x,.433+j*.087,8.072-j*1.74,.106,.093,'white',E(peach))
  }
  for(let j=0;j<9;j++)face(-4.68+j*.385,6.25,-.15,.068,.067,'white',E(honey))
 }
 if(v===3){
  dynHalos.push([12.95,2.12,2.2,.59,'100,245,218',.26])
  for(let j=0;j<3;j++)face(13.04,1.822-j*.022,2.175,.19-j*.036,.009,'white',warm)
 }
 if(v===4){
  // Unsorted returns seen from behind the counter.
  box(-3.86,.462,-1.85,1.66,.91,.76,white,'wood')
  box(-3.86,.957,-1.85,1.72,.094,.84,wood)
  for(let i=0;i<8;i++){
   let x=-4.41+i*.076
   box(x,1.198,-1.97,.069,.382,.28,[navy,wine,pine,iron][i%4])
   face(x,1.21,-2.12,.049,.226,'white',warm)
   face(x,1.306,-2.123,.041,.038,'white',i%2?mint:peach)
  }
  face(-4.13,.834,-2.238,-.789,.124,'s8',E(warm))
  paperLamp(-3.655,1.01,-1.746,.812,t)
  floor(-5,.036,-.56,1.91,.87,'white',wine)
  for(let i=0;i<8;i++)floor(-5,.041,-.91+i*.1,1.85,.033,'white',iron)
  face(-5,2.37,-.119,-1.29,.25,'s11',E(warm))
  dynHalos.push([-5,2.51,-.16,.76,'252,185,120',.17])
 }
 if(v===5||v===16){
  for(let j=0;j<10;j++)dynHalos.push([-.98+j*.66,.194,-4.12,.34,'252,129,48',.31])
  for(let x of [-.2,4.18])dynHalos.push([x,2.46,-7.14,1.74,'255,99,64',.21,1,1.72])
  face(4.99,3.12,-3.81,1.38,.271,'card9',E(warm))
  for(let j=0;j<3;j++){
   let y=2.854-j*.194
   face(4.99,y,-3.813,1.087,.154,'white',j===1?peach:warm)
   face(4.598,y,-3.804,.047,.149,'white',wine)
   face(4.938,y,-3.804,.516-j*.064,.026,'white',wood)
  }
  if(v===5){
   for(let j=0;j<3;j++){
    let x=-3.9+j*1.05
    bottle(x,1.247,-1.96,j)
    floor(x+.31,1.262,-1.97,.24,.24,'white',warm)
   }
  }
 }
 if(v===6){
  for(let j=0;j<4;j++)for(let s of [-1,1]){
   let x=-2+s*1.31,z=6-j*3.29
   box(x,1.39,z,.253,.089,.251,winter?frost:tin)
   for(let y of [1.06,1.123])box(x,y,z,.237,.04,.237,warm)
   if(j<3)for(let k=0;k<8;k++){
    let f=k*Math.PI/8
    quad([x,1.09-.44*Math.sin(f),z-.41125*k],[0,.44*(Math.sin(f)-Math.sin(f+Math.PI/8)),-.41125],[0,.043,0],'white',warm)
   }
  }
  for(let s of [-1,1])for(let j=0;j<13;j++){
   let x=s*(4.82+.23*Math.sin(j*5)),z=-2+j*.4
   ball(x,.16,z,.52,.29+.19*Math.cos(j*3),.521,winter?frost:tin,5)
  }
  for(let j=0;j<19;j++){
   let x=2.04+.147*j,z=2.73+.31*Math.sin(j*4)
   quad([x,0,z],[.02,0,0],[.09,.39+.33*Math.sin(j*17),0],'white',wood)
  }
  for(let i=0;i<6;i++)for(let j=0;j<9;j++){
   let z=-16+j*1.19
   floor((i*3.18-8.64)*(8-z)/27+.09*Math.sin(t+j),.044,z,.28+.21*Math.cos(t+i+j),.08,'white',E(mul(peach,.68-.056*j)))
  }
 }
 if(v===7){
  face(-6.25,1.59,10.801,.452,.656,'white',warm)
  for(let i=0;i<9;i++)face(-6.25,1.84-i*.062,10.809,.367,i%3?.017:.042,'white',i%3?iron:wine)
  for(let i=0;i<3;i++)box(-4.01,.477+i*.037,10.52,.357,.035,.24,i?warm:tin)
 }
 if(v===8){
  for(let s of [-1,1])box(4.04+s*1.43,4.21,18.32,1.07,1.86,.082,wine)
  box(4,3.41,18.33,3.33,.66,.244,wood)
  box(4,3.776,18.44,2.23,.073,.34,wood)
  paperLamp(3.39,3.814,18.49,.69,t)
  box(4.474,3.833,18.54,.187,.035,.089,wine)
  face(4.474,3.835,18.588,.168,.029,'card4',E(warm))
  floor(4.353,3.82,18.54,.095,.028,'white',honey)
 }
 if(v===9){
  // Chrome trim, wash prices and a slatted bench.
  for(let x of [-7.82,-6.19])box(x,.198,.27,.09,.49,.57,iron)
  for(let j=0;j<4;j++)box(-7,.445,.046+j*.146,2.12,.071,.13,wood)
  for(let j=0;j<3;j++)box(-7,.63+j*.163,.054,2.12,.13,.09,wood)
  for(let j=0;j<6;j++){
   let x=-7.46+j*1.18
   face(x,1.361,-1.181,1.06,.035,'white',warm)
   box(x+.412,.96,-1.12,.042,.21,.072,tin)
   face(x,1.932,-1.208,1.15,.046,'white',warm)
  }
  face(-6.98,2.227,-.525,1.76,.36,'card5',E(white))
  for(let j=0;j<18;j++)floor(-4.57+Math.sin(j*23)*.37,-.067,.18+j*.27,1.4+.95*Math.sin(j*14),.099,'white',E(mul(mint,.56-j*.024)))
 }
 if(v===10){
  face(5,2.079,-2.24,1.71,.34,'card6',E(warm))
  for(let j=0;j<9;j++)face(5,.14+j*.187,-2.245,2.14,.02,'white',iron)
  box(5.83,1.08,-2.177,.047,.32,.079,tin)
  for(let j=0;j<4;j++){
   box(2.26+j*.46,.57,.189,.052,.99,.05,tin)
   for(let k=0;k<3;k++)box(2.25+k*.37,1.24+j*1.28,-2.27,.228,.09,.26,iron)
  }
  face(3,.73,.219,.85,.178,'card15',warm)
  for(let j=0;j<14;j++)floor(5+.21*Math.sin(j*14),-.068,-1.47+j*.21,1.16+.62*Math.cos(j),.099,'white',E(mul(peach,.48-.021*j)))
  dynHalos.push([5,2.09,-1.84,1.86,'255,150,65',.29,.79,1.3])
 }
 if(v===11){
  face(17.1,3.81,.104,2.17,.44,'card7',E(white))
  for(let j=0;j<3;j++){
   let x=12.13+j*4.86
   box(x,.524,-1.506,.094,1.26,.106,wood)
   box(x,1.14,-1.506,.49,.355,.51,j?pine:wine)
   box(x,1.339,-1.506,.539,.055,.58,winter?frost:tin)
   face(x,1.16,-1.233,.21,.063,'white',warm)
   box(x+.27,1.34,-1.487,.036,.425,.048,iron)
   face(x+.355,1.501,-1.458,.16,.104,'white',red)
  }
 }

 if(v===12){
  let x=4,z=13.48
  box(x,.87,z,3.68,.35,.64,iron)
  box(x,1.054,z-.13,3.67,.052,.28,navy)
  for(let s of [-1,1])box(x+s*1.424,1.481,z,.557,1.213,.151,iron)
  face(x,2.093,13.59,3.84,.48,'white',iron)
  for(let s of [-1,1])quad([x+s*.86,1.94,13.54],[s*.34,-1.06,.06],[s*.139,0,0],'white',iron)
  box(x-.18,1.816,13.68,.36,.105,.061,iron)
  face(x-.18,1.815,13.712,.32,.083,'white',E([.19,.24,.34]))
  for(let j=0;j<7;j++)face(x-.30+j*.039,1.796+.009*Math.sin(j),13.716,.02,.012,'white',E(j%2?honey:peach))
  box(x,.93,13.76,2.5,.26,.13,navy)
  for(let j=0;j<5;j++)face(x+.02,.966+j*.014,13.832,.34,.006,'white',iron)
  for(let j=0;j<6;j++)face(x+.306+.045*j,.946,13.835,.034,.028,'white',j===3?E(peach):tin)
  face(x+.425,1.009,13.837,.324,.074,'print1',E(honey))
  dynHalos.push([x+.42,1,13.84,.19,'255,148,62',.27])
  let swing=.019*Math.sin(t*.69)
  quad([x-.18,1.77,13.7],[.004,0,0],[swing,-.127,0],'white',iron)
  for(let j=0;j<3;j++)face(x-.18+swing,1.626-.027*j,13.706,.043+j*.022,.031,'white',pine)
  box(x-.18,1.94,13.68,.019,.197,.017,iron)

  for(let j=0;j<24;j++){
   let a=j*Math.PI/12,b=a+Math.PI/12
   quad([x-.418+.248*Math.cos(a),.921+.224*Math.sin(a),13.86],[.248*(Math.cos(b)-Math.cos(a)),.224*(Math.sin(b)-Math.sin(a)),0],[-.029*Math.cos(a),-.029*Math.sin(a),0],'white',iron)
  }
  let interval=curWx==='storm'?4.9:curWx==='rain'?8.1:21
  let sweep=/rain|snow|drizzle|storm/.test(curWx)?1.22*Math.sin(Math.PI*ramp(0,2.33,t%interval)):0
  for(let s of [-.25,.58]){
   let a=sweep+.052
   quad([x+s,1.088,13.32],[-.79*Math.cos(a),.79*Math.sin(a),0],[.009,.018,0],'white',iron)
  }
 }
 if(v===13){
  let x=-2,z=13.3
  box(x,4.76,z,4.63,.108,.51,white,'wood')
  box(x,4.18,z,4.63,1.08,.32,wood)
  for(let s of [-1,1])box(x+s*1.647,5.35,z,.779,1.96,.128,wood)
  for(let s of [-1,1]){
   box(x+s*1.287,5.35,z,.08,1.68,.106,wood)
   for(let j=0;j<6;j++)box(x+s*(1.16+j*.062),5.32,z+.26+.031*Math.cos(j*3),.068,1.84,.072,j%2?wine:wood)
  }
  box(x+.62,5.476,z,.054,1.48,.079,wood)
  for(let j=0;j<3;j++)box(x,5.91+j*.075,z,2.9,.044,.136,wood)
  for(let j=0;j<2;j++)box(x+.87,4.851+.075*j,z+.071,.521,.072,.299,j?pine:wine)
  for(let j=0;j<2;j++)face(x+.87,4.851+.075*j,z+.225,.4,.046,'white',warm)
  // Broad folded leaves with a fixed silhouette. No random numbers,
  // wind, or per-frame rotations in this foreground.
  let px=x-1.098
  box(px,4.921,z,.231,.211,.229,wood)
  box(px,5.028,z,.261,.052,.25,[.69,.356,.229])
  face(px,4.963,z+.118,.229,.018,'white',honey)
  floor(px,5.058,z,.209,.188,'white',iron)
  for(let [dx,dy,dz] of [[-.214,.183,-.037],[.168,.241,-.059],[-.089,.345,.018],[.225,.131,.034],[.039,.277,.067],[-.174,.126,.104],[.094,.156,.128]]){
   let a=[px,5.063,z],b=[dx*.48,dy*.72,dz*.51]
   let w=dx<0?-.043:.043,fold=[w,-Math.abs(dx)*.093,-.018]
   let mid=[px+b[0],a[1]+b[1],z+b[2]]
   let tip=[dx-b[0],dy-b[1],dz-b[2]]
   let leaf=dz>.05?[.149,.397,.283]:[.091,.309,.239]
   for(let side of [-1,1]){
    let edge=[side*fold[0],side*fold[1],fold[2]]
    quad(a,b,edge,'white',mul(leaf,side>0?.75:1.07))
    quad(mid,tip,edge,'white',mul(leaf,side>0?.89:1.29))
   }
  }
  for(let j=0;j<3;j++){
   let xx=x+.325+j*.127,h=.139+.115*Math.sin(1+j*2)**2
   box(xx,4.818+h/2,z+.065,.094,h,.096,warm)
   ball(xx,4.847+h,z+.065,.017,.037+.002*Math.sin(t*1.48+j),.017,E(honey),5)
   dynHalos.push([xx,4.851+h,z+.095,.185,'255,162,65',.41+.025*Math.sin(t*1.29+j)])
  }

 }
 if(v===14){
  box(-5.39,.921,-.91,3.68,.096,1.11,white,'wood')
  box(-5.39,.415,-.91,3.61,.916,1.045,wood)
  for(let j=0;j<3;j++)face(-5.54+j*.85,.742,-1.448,.718,.166,'white',navy)
  box(-5.98,1.344,-.81,.89,.735,.57,tin)
  face(-5.98,1.384,-1.11,.757,.516,'white',iron)
  let signal=Math.floor(t/47)%3
  face(-5.98,1.382,-1.117,-.684,.442,'white',E([.34,.46,.61]))
  face(-5.98,1.382,-1.124,-.682,.44,signal===0?'ident':signal===1?'grove1':'sky',E([.83,.94,1]))
  if(signal!==0)face(-5.98,1.238,-1.128,-.617,.057,'print1',E(warm))
  for(let j=0;j<3;j++)face(-5.74+j*.056,1.04,-1.134,.04,.03,'white',j?navy:E(red))
  dynHalos.push([-5.98,1.37,-1.13,.66,'129,187,243',.15+.04*Math.sin(8*t)])
  for(let j=0;j<6;j++)face(-5.99,1.048+j*.009,-1.121,.266,.004,'white',iron)
  for(let j=0;j<2;j++)ball(-6.286+j*.095,1.057,-1.132,.034,.033,.016,iron,6)
  box(-5.98,1.745,-.922,.49,.058,.32,navy)
  face(-5.98,1.747,-1.09,-.39,.039,'card8',warm)
  for(let s of [-1,1])limb([-5.98,1.756,-.85],[-5.98+s*.27,2.018,-.83],.005,tin)
  for(let j=0;j<3;j++)face(-5.402,1+j*.07,-.98,-.282,.046,j===1?'card14':'white',warm)
  box(-5.013,1.076,-.987,.18,.21,.18,warm)
  floor(-5.013,1.184,-.987,.152,.156,'white',iron)
  for(let h of [1.026,1.122])box(-4.894,h,-.987,.079,.018,.026,warm)
  box(-4.86,1.074,-.987,.018,.111,.026,warm)
  face(-5.013,1.08,-1.082,-.171,.045,'print1',E(warm))
  paperLamp(-4.47,.97,-.93,.87,t)
  floor(-5.23,.978,-1.197,.235,.149,'white',warm)
  for(let j=0;j<5;j++)floor(-5.23,.98,-1.24+.019*j,.16,.006,'white',iron)
  for(let j=0;j<3;j++)dynHalos.push([-5+.021*Math.sin(j+t),1.2+.26*((t*.39+j/3)%1),-.986,.034,'252,226,196',.13])
  for(let j=0;j<3;j++)box(-5.412,1+j*.07,-.86,.34,.064,.22,j===1?wine:navy)
 }
 if(v===15){
  let x=-7.68,z=-.738
  box(x,.38,z,.14,.77,.14,wood)
  // Overlapping whorls of shaded boughs. Bulbs sit just outside each skirt.
  for(let j=0;j<7;j++){
   let y=.293+j*.251,r=.732-.094*j
   for(let i=0;i<12;i++){
    let a=i*Math.PI/6+j*.27,b=a+Math.PI/6
    let dx=r*Math.cos(a),dz=r*Math.sin(a)
    let c=mul([.079,.325,.225],.76+.23*Math.sin(i*51+j)+.26*Math.cos(a))
    quad([x+dx,y,z+dz],[r*Math.cos(b)-dx,.052*Math.sin(i*4),r*Math.sin(b)-dz],[-dx*.59,.365,-dz*.59],'white',c)
    if(dz<.09){
     let u=x+dx*1.04,h=y+.06*Math.sin(i*2+j),w=z+dz*1.06-.059
     let col=(j+i)%4
     face(u,h,w,.048,.067,'white',E([peach,honey,mint,warm][col]))
     if(!low||i%2)dynHalos.push([u,h,w,.132,col===2?'137,245,204':'255,162,53',.37+.12*Math.sin(t*1.44+i)])
     if(i%3===1)ball(u,h+.088,w,.048,.055,.05,col%2?wine:honey,5)
    }
   }
  }
  for(let j=0;j<5;j++){
   let a=j*1.2566
   quad([x,2.304,z],[.134*Math.sin(a),.134*Math.cos(a),0],[.042*Math.cos(a)-.068*Math.sin(a),-.042*Math.sin(a)-.068*Math.cos(a),0],'white',E(honey))
  }
  dynHalos.push([x,2.304,z,.235,'255,183,56',.67])
  for(let j=0;j<4;j++){
   let u=x+.61-.398*j,h=.24+j%3*.106,w=z-.55-.05*Math.cos(j)
   box(u,.025+h/2,w,.399,h,.356,[wine,pine,wood,navy][j])
   face(u,.025+h/2,w-.184,.054,h,'white',warm)
   floor(u,.03+h,w,.058,.36,'white',warm)
   face(u,.03+.69*h,w-.185,.399,.043,'white',warm)
  }

 }
 if(v===16){
  box(2,.735,-.81,2.65,.119,1.31,white,'wood')
  box(2,.725,-.141,2.65,.033,.023,honey)
  for(let s of [-1,1]){
   box(2+s*1.24,.674,-.89,.216,1.58,1.74,wine)
   box(2+s*1.24,1.48,-.89,.236,.047,1.76,wood)
   for(let j=0;j<8;j++)box(2+s*1.122,1.122,-1.61+.213*j,.055,.656,.186,mul(wine,1+.16*Math.sin(j)))
  }
  paperLamp(1.19,.801,-1.12,.91,t)
  bottle(2.75,.798,-.97,0)
  bottle(2.986,.798,-.776,1)
  for(let j=0;j<2;j++){
   let x=1.53+.84*j,z=-.432-.32*j
   floor(x,.801,z,.31,.409,'white',warm)
   floor(x,.804,z-.146,.265,.059,'card9',white)
   for(let i=0;i<6;i++)floor(x-.025,.806,z-.074+i*.042,.19+.037*Math.sin(i),.009,'white',iron)
   limb([x+.139,.819,z-.105],[x+.206,.819,z+.174],.012,j?wine:navy)
  }

 }
}

function mirrorBall(t){
 ball(.06,3.38,-2.11,.334,.334,.334,[.3,.27,.32])
 for(let j=0;j<6;j++){
  let b=(j-2.5)*.436,r=.329*Math.cos(b),y=3.38+.329*Math.sin(b)
  for(let i=0;i<14;i++){
   let a=i*Math.PI/7+t*.213+j*.056,s=Math.sin(a),c=Math.cos(a)
   let h=.13*Math.cos(b),w=.426*r,dr=.131*Math.sin(b)
   let value=.48+.17*Math.sin(i*23+j*8)+.62*Math.pow(Math.max(0,Math.cos(a*3+j*.57)),6)
   let color=mul([warm,[.67,.83,.97],peach,white][(i+j)%4],value)
   quad([.06+(r+dr/2)*s-w*c/2,y-h/2,-2.11+(r+dr/2)*c+w*s/2],[w*c,0,-w*s],[-dr*s,h,-dr*c],'white',E(color))
  }
 }
}
function animate(t,view,low){
 dynHalos.length=0;
 let now=new Date();
 let isCalm=typeof document==='object'&&document.documentElement&&document.documentElement.classList&&document.documentElement.classList.contains('calm');
 if(!scene){
  transit=false
  if(view===2||view===5||view===6||view===16||(view>=9&&view<=11))lastBeat=-1
  if(view>=9&&view<=11){
   wash(t,view,low)
   if(!isCalm&&(view===10||view===11))localTraffic(now,false,low)
   return
  }
  if(view===6){waterLight(t,low);return}
  if(view===2){
   // The owner makes a round of the gallery every quarter hour.
   if(now.getHours()>=7&&now.getHours()<22)
    neighbour((now.getMinutes()%15)*60+now.getSeconds()+now.getMilliseconds()/1000,-12.32,-4.4,-2.68,mint,wood,0,.52)
   if(!isCalm)localTraffic(now,true,low)
   return
  }
  if(view===5||view===16){
   for(let j=0;j<(low?8:29);j++){
    let a=t*.22+j*5.8
    floor(2+Math.sin(a)*2.8,.376,-6+1.34*Math.cos(a*1.75),.089,.075,'white',E(j%2?peach:mint))
   }
   mirrorBall(t)
   for(let j=0;j<4;j++){
    let a=t*.42+j*1.571
    quad([2.06,3.68,-4.66],[Math.cos(a)*1.29,0,Math.sin(a)*1.29],[-Math.sin(a)*.18,.02,Math.cos(a)*.18],'white',wood)
   }
   return
  }
  localLife(t,now,low,view)
  let flicker=isCalm?.61:.59+.065*Math.sin(Math.floor(t*3)*.91)+.033*Math.cos(t*11)
  face(-3.68,1.43,-.836,.556,.433,'white',E([.32,flicker,.76]))
  if(!low){
   for(let j=0;j<5;j++)face(-3.68,1.31+j*.053,-.832,.54,.012,'white',E([.29,.43,.53]))
   dynHalos.push([-3.67,1.36,-.64,1.09,'115,185,255',flicker*.35])
  }
  if(now.getHours()>=16||now.getHours()<1){
   face(7,5.15,.157,1.25,1.54,'flat',E([.37,flicker,.94]))
   dynHalos.push([7,5.15,.24,1.66,'134,161,244',.34*flicker])
  }
  if(!low&&season==='spring'){
   for(let j=0;j<5;j++){
    let a=(t*.77+j*.38)%1
    face(-8.2+j*.689,2.8-2.69*a*a,.82,.027,.103,'white',E([.52,.65,.75]))
   }
  }
  if(!low&&nightAir(now))for(let i=0;i<5;i++){
   let a=(i/5+t*.39)%1
   dynHalos.push([-8.52+a*.39,.09+.45*a,6.19+a*.76,.135+.36*a,'195,201,225',.18*(1-a)])
  }
  // The two chimney pots share a plume. Project through the same camera
  // as the roofs, including the slight change of view while idling.
  for(let i=0;i<(low?4:9);i++){
   let a=(t*.093+i/(low?4:9))%1
   dynHalos.push([9.14-a*(1.54+.36*Math.sin(t*.48+i)),8.39+a*2.75,-1.04,
    .21+a*.68,'202,194,184',.21*(1-a),1.15,1.36])
  }
  // Short broken strips of reflected light. No reflection render pass.
  if(traces.wet||/drizzle|rain|storm/.test(curWx)){
   for(let [x,c] of [[-5,[.51,.28,.21]],[4.43,[.56,.31,.15]],[9.57,[.61,.38,.18]],[10.83,[.25,.41,.37]]]){
    for(let j=0;j<17;j+=low?2:1){
     let z=1.98+j*.324,phase=t*1.43+j*98+x
     floor(x*(1-z/17.3)+Math.sin(phase*.73)*.22,-.097,z,
      .43+.31*Math.sin(phase),.074+.043*Math.cos(phase*.47),'white',E(mul(c,(.8-j*.029)*(.48+.39*M.glow))))
    }
   }
  }
  // Distant radio tower beacon pulsing gently on a 4-second cycle
  let beacon=.25+.75*Math.pow(.5+.5*Math.sin(t*Math.PI/2),2);
  face(-15,19.1,-37.7,.38,.38,'white',E([beacon,.09*beacon,.07*beacon]));
  dynHalos.push([-15,19.1,-37.7,.65,'255,48,38',.16*beacon*M.glow]);
  // Video Store OPEN sign: occasional subtle 0.12s brightness dip every ~17s (skip in calm)
  let openBri=!isCalm&&Math.sin(t*.736)+Math.sin(t*.169)>1.993?.78:1;
  face(-5,2.55,.13,1.49,.39,'s7',E([openBri,openBri,openBri]));
  // Upstairs bar apartment window (x = 10): off during small hours (1am-5am), warmly lit otherwise
  let hr=now.getHours(),smallHours=hr>=1&&hr<5;
  face(10,5.15,.155,1.25,1.54,'flat',smallHours?[.27,.19,.26]:E([.98,.65,.36]));
  if(hr>=21||hr<6){
   let pulled=hr===21?.3:.574
   for(let s of [-1,1])face(10+s*(.62-pulled/2),5.15,.163,pulled,1.54,'wood',wine)
  }
  if(!smallHours)dynHalos.push([10,5.15,.26,1.38,'255,178,78']);
  // Payphone cyan halo pulse in ring cadence when WORLD.odd('phone') is active
  if(typeof WORLD==='object'&&WORLD&&WORLD.odd&&WORLD.odd('phone',now)){
   let rc=t%3.2;
   if(rc<1.2){
    let rg=.5+.5*Math.sin(rc*Math.PI/1.2)*(.75+.25*Math.sin(rc*38));
    dynHalos.push([12.95,2.12,2.2,1.15,'95,196,184',.38*rg*M.glow]);
   }
  }
  // At closing, the hall empties. A porch lamp is left on for the cab.
  let clock=hr*60+now.getMinutes()
  if(clock>=1425||clock<330){
   for(let x of [4.45,9.55]){
    face(x,1.41,.219,1.94,1.35,x<7?'pane0':'pane1',E([.35,.29,.27]))
    for(let i=0;i<4;i++)face(x-.74+i*.48,1.19,.233,.074,.72,'white',iron)
   }
   if(clock>1431||clock<330){
    face(7,3.728,.31,5.984,.786,'s1',E([.37,.32,.36]))
    face(7,3.112,.31,5.32,.428,'s2',E([.37,.32,.36]))
   }
  }
  if(hr>=5&&hr<10){
   for(let j=0;j<3;j++)box(1.92,.17+j*.34,.68,.74,.33,.63,wood,'wood')
  }
  // Passing traffic: rarer at night, 3 muted 90s body colours, every 3rd car reverses direction
  let period=curMode==='night'?42:24,passIdx=Math.floor((t+15)/period),phase=((t+15)%period+period)%period;
  let dir=((passIdx%3)+3)%3===2?-1:1;
  if(phase*6<31&&!transit){
   let x=dir===1?phase*6-15:16-phase*6;
   let body=[mint,[.24,.34,.48],[.46,.22,.24]][((passIdx%3)+3)%3];
   // Low beltline, sloped pillars and steel wheels on a passing estate car.
   let panel=(u,y,w,h,c,z=8.153)=>face(x+dir*u,y,z,w,h,'white',c)
   floor(x,-.09,7.33,4.28,1.92,'white',[.055,.05,.075])
   box(x,.475,7.3,4.08,.565,1.66,body)
   box(x-.23*dir,1.372,7.32,2.18,.087,1.49,body)
   let glass=[.075,.105,.154],wt=textures.white
   let pane=[[-1.75,.75,8.13],[-1.32,1.35,8.05],[.842,1.35,8.05],[1.42,.75,8.13]]
   for(let i of [0,1,2,2,3,0]){
    let p=pane[i]
    putV(x+dir*p[0],p[1],p[2],glass[0],glass[1],glass[2],0,0,0,0,0,wt[0],wt[1],wt[2],wt[3])
   }
   for(let [a,b] of [[-1.75,-1.32],[-1.32,-.9],[-.159,-.159],[1.42,.842]]){
    quad([x+a*dir,.75,8.143],[.068*dir,0,0],[(b-a)*dir,.6,-.08],'white',body)
   }
   for(let [a,b] of [[-1.75,-1.32],[1.42,.842]])
    quad([x+a*dir,.753,8.117],[0,0,-1.62],[(b-a)*dir,.6,-.064],'white',glass)
   panel(0,.742,4.02,.038,mul(body,1.34))
   panel(0,.413,4.19,.082,iron)
   panel(-.158,.492,.022,.484,mul(body,.46))
   for(let u of [-.91,.076])panel(u,.628,.157,.038,iron)
   panel(1.067,.86,.178,.1,body,8.179)
   for(let i of [-1,1]){
    let wx=x+i*1.28
    ball(wx,.25,8.14,.377,.38,.11,iron)
    ball(wx,.25,8.24,.208,.208,.049,[.49,.49,.44])
    ball(wx,.25,8.292,.079,.079,.018,[.16,.176,.2],5)
    panel(i*1.894,.602,.262,.147,E(i===1?warm:red))
    panel(i*1.946,.514,.147,.041,E(amber))
   }
   if(!low&&curMode!=='day'){
    let reach=x+dir*3.65
    dynHalos.push([reach,1.09,.88,2.7,'255,228,170',.23,1.5,.53])
    for(let j=0;j<6;j++)floor(reach+dir*j*.58,-.077,6.52-j*.22,.68,.076,'white',E(mul(warm,.51-j*.055)))
   }
   let wetBoost=/drizzle|rain|storm/.test(curWx)?1.35:1;
   dynHalos.push([x+dir*3,.08,7.6,2.2,'255,222,156',(curMode==='night'?.34:.2)*wetBoost,1.85,.36]);
   dynHalos.push([x+dir*1.9,.63,8.15,.72,'255,228,164',curMode==='night'?.3:.16,1,.7]);
  }
  // Mr. Hale walks Biscuit left to right along the pavement at the same times every evening (WORLD.walker)
  let walk=typeof WORLD==='object'&&WORLD&&WORLD.walker?WORLD.walker(now):-1;
  if(walk>=0){let wx=-17.5+walk*35;hale(wx,1.38,wx*2.6)
   if(curMode==='night'||curMode==='sunset')dynHalos.push([wx+1.1,.06,1.95,1.2,'255,236,196',.26,1.7,.42],[wx-.2,.95,1.62,.35,'255,236,196',.35])}
  // Birds only in daytime / golden hour and dry-ish weather
  if((curMode==='day'||curMode==='golden')&&curWx!=='storm'&&curWx!=='snow'&&curWx!=='rain'){
   for(let i=0;i<5;i++){
    let a=(t*1.76+5+i*1.28)%55-27,y=9+Math.sin(i*5+t*.6)
    for(let j of [-1,1])quad([a,y,-9],[.28*j,.17*Math.sin(t*5+i),.04],[0,-.055,0],'white',wine)
   }
  }
 }else if(scene===1){
  // the clerk, unless tonight is the night they've stepped out
  if(!(typeof WORLD==='object'&&WORLD&&WORLD.odd&&WORLD.odd('away')))person(3.04,.13,-3.19,t,mint,wood,typeof activeClerk==='function'&&activeClerk()==='day'?1:0)
  if(district.cat){
   let grey=[.51,.49,.46]
   ball(-2.6,.16,-1.63,.343,.156+.009*Math.sin(t*3),.22,grey)
   ball(-2.36,.219,-1.51,.135,.124,.13,grey)
   for(let i of [-1,1]){box(-2.36+i*.071,.332,-1.51,.049,.099,.058,grey);box(-2.36+i*.053,.218,-1.389,.035,.01,.013,iron)}
  }
  // odd('tape'): a lone matte-black unlabelled VHS cassette sitting on the return counter
  if(typeof WORLD==='object'&&WORLD&&WORLD.odd&&WORLD.odd('tape')){
   box(2.21,1.28,-1.78,.48,.068,.28,iron);
   face(2.21,1.28,-1.635,.34,.036,'white',[.92,.87,.72]);
  }
  face(3.324,2.91,-4.48,1.282,.974,'tape',E([.94,.99,1.14]))
  let tracking=t*.12%2
  if(tracking<.954)face(3.324,2.435+tracking,-4.47,1.28,.012,'white',E([.61,.63,.72]))
  box(-1.77,4.11,-1.45,.075,.74,.075,iron)
  for(let i=0;i<4;i++){
   let a=t*.81+i*Math.PI/2
   quad([-1.77,3.75,-1.45],[Math.sin(a)*1.15,0,Math.cos(a)*1.15],[.17*Math.cos(a),.028,-.17*Math.sin(a)],'white',wood)
  }
  ball(-1.77,3.71,-1.45,.19,.12,.19,honey)
 }else{
  person(-3.55,.1,-3.13,t,wine,iron,2)
  let hour=now.getHours()
  if(hour>=15||hour<2)person(2.88,-.37,-1.4,t+1,mint,wood,3)
  if(hour>=18||hour<1)person(3.92,-.33,-1.39,t+2,honey,iron,4)
  mirrorBall(t)
  for(let j=0;j<5;j++)dynHalos.push([-.98+j*1.32,.2,-4.1,.68,'255,129,43',.24])
  for(let i=0;i<(low?16:48);i++){
   let a=i*7.22+t*.103
   let x=1+Math.sin(a)*3.9,z=-4+Math.cos(a)*2.5
   floor(x,z< -4.15&&x> -1.3&&x<5?.371:.015,z,.094,.065,'white',E(i%2?honey:mint))
  }
 }
}
materials()
if(!scene)trees()
if(scene!==2)for(let i=0;i<16;i++)cover(i,null)
// The last four pairs are printed labels in the indoor tree slot.
function releaseTile(i,paint){
 let x=i<16?512+i%8*60:1792+i%4*60
 let y=i<16?352+Math.floor(i/8)*80:Math.floor((i-16)/4)*80
 tile('release'+i,x,y,60,80,paint)
}
if(scene===1)for(let i=0;i<24;i++)releaseTile(i,()=>{
 rect(0,0,60,80,['#26313e','#71362a','#435449'][i%3]);rect(3,42,54,15,'#ebcb81')
})
const tex=gl.createTexture()
gl.bindTexture(gl.TEXTURE_2D,tex)
// nearest-neighbour, no mipmaps: the PS1 way (textures swim a little at a distance, and that's the look)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
function upload(){if(disposed||(gl.isContextLost&&gl.isContextLost()))return;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)}
function uploadRect(x,y,w,h){
 if(disposed||(gl.isContextLost&&gl.isContextLost()))return;
 if(typeof gl.texSubImage2D!=='function'){upload();return}
 gl.bindTexture(gl.TEXTURE_2D,tex);
 try{
  let sub=document.createElement('canvas'),sc=sub&&sub.getContext&&sub.getContext('2d');
  if(sc&&sc.drawImage){
   sub.width=w;sub.height=h;sc.drawImage(atlas,x,y,w,h,0,0,w,h);
   gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,sub);
   sub.width=sub.height=0;
   return;
  }
  gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,C.getImageData(x,y,w,h));
 }catch(e){upload()}
}
upload()
// the signs were painted before the page's fonts had loaded: paint them again once they have
try{if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('700 70px "LR Sign"'),document.fonts.load('italic 600 70px "LR Sign"'),document.fonts.load('48px "LR Dot"')]).then(()=>{if(disposed)return;signs();uploadRect(0,512,2048,288);if(!scene){townSigns();uploadRect(1024,454,1024,56)}},()=>{})}catch(e){}
if(scene!==2&&covers.length){
 let batchCovers=covers.slice(0,16),remaining=batchCovers.length
 batchCovers.forEach((url,i)=>{let img=new Image();img.onload=()=>done(img);img.onerror=()=>done(null);function done(a){if(disposed)return;cover(i,a);if(!--remaining)uploadRect(0,816,2048,192)}img.src=url})
}
const glows=[]
function setBuild(id,make){
 halos=[];lights=[];make();glows[id]=halos;batch(id)
}
setBuild(0,scene?interior:street)
if(!scene){
 setBuild(1,roadView)
 setBuild(2,lakeside)
 setBuild(3,()=>{
  interior()
  box(2.06,4.095,-4.66,.06,.83,.06,iron)
  ball(2.06,3.68,-4.66,.195,.153,.195,honey)
 })
 setBuild(4,maple)
}
staticMode=false;
const attr=['pos','col','lit','uv','tile'].map(k=>gl.getAttribLocation(prog,k));attr.forEach(i=>gl.enableVertexAttribArray(i))
const SIZES=[3,3,3,2,4],OFFSETS=[0,12,24,36,44]
const moving=gl.createBuffer()
// Reuse storage for moving geometry on memory-constrained TVs.
gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW)
// Full buffer: drop the rest of this frame's moving geometry rather than write past the end (drawArrays would fail).
mesh={push(){if(used+arguments.length>vertices.length)return;for(let i=0;i<arguments.length;i++)vertices[used++]=arguments[i]}}
function render(buf,count){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 for(let i=0;i<5;i++)gl.vertexAttribPointer(attr[i],SIZES[i],gl.FLOAT,false,60,OFFSETS[i])
 gl.drawArrays(gl.TRIANGLES,0,count)
}
let drift=0,X=0,Z=scene?4:17.3,A=0,P=scene?-.092:.054,Y=scene?2.05:2.15,lastT=null
// ---- the light: time of day and weather (outside), or the room's own lamps with a hint of the hour (inside) ----
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const LIGHT={
 day:{sky:['#6c7c8e','#a3adb4','#cdcdc2'],tint:[.92,.95,1],fog:[.68,.71,.73],lamp:.22,glow:.18},
 golden:{sky:['#4c5482','#b88883','#efc48d'],tint:[.95,.86,.8],fog:[.80,.63,.57],lamp:.55,glow:.55},
 sunset:{sky:['#434e7d','#c78189','#ffca88'],tint:[1,1,1],fog:[.88,.54,.52],lamp:1,glow:1},
 night:{sky:['#03050b','#0c1426','#2c3a58'],tint:[.29,.33,.52],fog:[.09,.11,.19],lamp:1.08,glow:1.19}}
const GREY={clear:0,cloudy:.2,overcast:.55,fog:.7,drizzle:.55,rain:.65,storm:.8,snow:.5}
let M=scene?{tint:[1,1,1],fog:[.05,.06,.09],fogp:[18,59,.57],lamp:1,glow:1}:{tint:[1,1,1],fog:[.88,.54,.52],fogp:[18,59,.57],lamp:1,glow:1},moodKey='',curMode='sunset',curWx='clear'
function skyTile(stops){tile('sky',0,256,256,256,()=>{let grad=C.createLinearGradient(0,0,0,256);grad.addColorStop(0,stops[0]);grad.addColorStop(.67,stops[1]);grad.addColorStop(1,stops[2]);rect(0,0,256,256,grad)
 // The front of the sky box shows rows 85–175. Keep the cloud banks
 // below the zenith and let the evening light pick out their underside.
 for(let i=0;i<32;i++){
  let x=(i*73)%266-20,y=83+(i*37)%60,w=7+(i*11)%45
  rect(x,y,w,1+i%3,curMode==='night'?'#1112224f':'#4d455e24')
  rect(x+4,y+1+i%3,w*.72,1,curMode==='night'?'#baaaca0a':'#ffe8c935')
 }
 let a=C.getImageData(0,256,256,256);for(let k=0;k<a.data.length;k+=4){let r=(rand()-.5)*5;for(let j=0;j<3;j++)a.data[k+j]+=r}C.putImageData(a,0,256)})}
function mood(mode,wx){
 curMode=mode||'sunset';curWx=wx||'clear';
 let key=curMode+'|'+curWx;if(key===moodKey)return;moodKey=key
 let L=LIGHT[curMode]||LIGHT.sunset,grey=GREY[curWx]||0,night=curMode==='night'
 if(scene){
  // indoors: the shop's own lamps. Slightly dimmer/warmer at night, subtly cooler in snow or storm.
  let tint=night?[.91,.85,.78]:[1,1,1];
  if(curWx==='snow'||curWx==='storm')tint=mixc(tint,[.88,.93,1],night?.18:.22);
  M={tint:tint,fog:[.05,.06,.09],fogp:[18,59,.57],lamp:1,glow:night?1.12:1}
  return
 }
 let dull=night?hex('#121826'):hex('#a6abb0'),fog=mixc(L.fog,dull,grey*.8)
 if(curWx==='snow')fog=mixc(fog,night?[.12,.14,.2]:[.82,.84,.88],.5)
 M={tint:mixc(L.tint,night?L.tint:[.86,.88,.92],grey*.6),fog:fog,
  fogp:curWx==='fog'?[5,30,.9]:curWx==='snow'||curWx==='storm'?[10,44,.75]:grey>.5?[14,52,.65]:[18,59,.57],
  lamp:L.lamp*(night||grey<.5?1:1.15),glow:L.glow*(curWx==='fog'?1.25:1)}
 if(!night){
  let bias=season==='autumn'?[1,.76,.55]:season==='winter'?[.7,.77,.96]:season==='spring'?[.82,.98,.92]:[1,.85,.69]
  M.tint=mixc(M.tint,bias,.36)
 }
 let st=L.sky.map(h=>{let c=mixc(hex(h),fog,grey*.75);return 'rgb('+c.map(v=>Math.round(v*255)).join(',')+')'})
 skyTile(st);uploadRect(0,256,256,256)
}
// Each cut is an eye point and a physical target in the same coordinate system as the furniture.
const cuts=[
 [[-2.3,1.62,6,-5,1.8,0],[4.65,1.55,5.25,7,1.94,0],[11.62,1.63,3.55,12.95,1.72,1]],
 [[-2.5,1.42,-.65,-3.9,1.17,-3],[-1.22,1.52,-1.72,-.52,1.16,-4.11],[2,1.65,-1.15,3.4,2.91,-4.5],[3.57,1.69,-.55,4.5,1.54,-2],[2.2,1.77,.23,3.6,1.34,-2.3],[2.58,1.66,-1.14,3.06,1.75,-3.37],[-.5,1.85,1.2,-1.2,.96,-.24],null,[2.71,.83,-.12,2.07,.51,-1.54],[1.93,1.69,-.9,1.7,1.39,-1.96],[-1.9,2.18,-.91,-1.815,2.238,-3.9],[-1.53,1.41,1.09,-1.25,1.16,-.1]],
 [[-1.95,2.32,-.95,-2.3,1.28,-1.9],[.78,1.23,-1.8,2,1.67,-5.3],[3.61,1.71,-.93,4.99,2.81,-4],[-3.86,1.83,-.64,-4.7,1.34,-1.9],[2.11,1.33,.84,2.72,.977,-.21],[1.76,1.38,.9,4.99,1.69,-4],null]
]
// A row of clamshells, recessed rails and brass shelf lips in the real
// shop. Cover art stays in the DOM at panel resolution. Convert the visible
// rectangles back to world coordinates at the plane of the case fronts.
function casework(aim,choice){
 let z=(choice?-4.42:-3.05)+.545,d=Z-z,unitX=d/.58,unitY=d/(1.03111*aim.lens)
 let dy=aim.h*unitY
 // Cover the fixed rack title all the way to the top of the TV frame.
 let fascia=choice?[.48,.112,.075]:[.058,.191,.192]
 face(X,Y+.347*unitY,z-.012,unitX*1.12,.354*unitY,'white',fascia)
 for(let y of [.297,.456])face(X,Y+y*unitY,z-.008,unitX*1.1,.008*unitY,'white',honey)
 for(let s of [-1,1])for(let i=0;i<3;i++)
  face(X+s*.371*unitX,Y+(.399-i*.023)*unitY,z-.005,.206*unitX,.013*unitY,'white',[honey,amber,wine][i])
 for(let row=0;row<2;row++){
  let y=Y+(.5-aim.top-row*aim.py)*unitY
  face(X,y,z-.05,unitX*1.1,aim.py*unitY*1.09,'wood',[.54,.49,.43])
  for(let i=0;i<4;i++)face(X,y+dy*(i-1.5)*.284,z-.047,unitX*1.1,.007,'white',iron)
  box(X,y-dy*.558,z-.023,unitX*1.07,.028,.128,navy)
  face(X,y-dy*.553,z+.042,unitX*1.07,.009,'white',honey)
 }
 for(let c of aim.cases){
  let x=X+(c.x-.5)*unitX,y=Y+(.5-c.y)*unitY,w=aim.w*unitX
  box(x,y,z-.017,w*1.05,dy*1.047,.034,iron)
  face(x,y+dy*.511,z+.002,w*.985,.004,'white',[.39,.43,.48])
  face(x-w*.513,y,z+.002,.005,dy*.978,'white',[.24,.23,.29])
 }
 for(let side of [-1,1]){
  let x=X+side*.454*(Z-z-.066)/.58
  face(x+side*.068*unitX,Y-.18*unitY,z+.052,.138*unitX,.93*unitY,'wood',[.44,.43,.38])
  box(x,Y-.19*unitY,z+.038,.079,.916*unitY,.056,navy)
  for(let i=0;i<15;i++)face(x,Y+(.238-i*.051)*unitY,z+.069,.021,.028,'white',iron)
 }
}
const views=[null,[-1.57,1.49,8.35,-5.1,2.42,0],[.56,1.52,8.38,.7,3.98,-6],[14.05,1.54,3.86,11.67,1.69,1.12],[-4.54,1.39,-3.57,-4.91,1.15,1],[3.24,1.82,2.55,.39,1.66,-4.5],[.64,1.86,7.66,-.35,2.29,-17],
 [.28,1.39,14.67,-3.43,1.46,9.13],[4.31,4.18,19.44,-1.48,2.32,0],
 [-1.52,1.25,6.09,-3.81,1.84,-1],[1.92,1.19,5.59,5.81,1.91,-1],[10.65,1.48,6.38,15.74,2.29,-6],
 [4,1.371,14.94,5.78,1.84,0],[-2,5.46,14.95,-3.88,2.72,0],
 [-5.26,1.55,-2.76,-5.58,1.14,1],[-6.46,1.31,-3.594,-6.92,1.171,0],
 [1.65,1.42,1.24,2.38,1.28,-5.88]]
const frame=function(t,choice,pins,light,zoom,rest,aim,view=0,meter){
 if(disposed||(gl.isContextLost&&gl.isContextLost()))return;
 const index=view===2?1:view===6?2:view===5||view===16?3:view>=9&&view<=11?4:0,group=groups[index],low=meter&&meter.tier

 let stretch=1
 let dt=lastT===null?.065:Math.min(.1,Math.max(.008,t-lastT));lastT=t
 let shot=views[view]||(zoom&&cuts[scene][choice])
 if(shot&&scene===1&&choice<2){
  // Start from the room. The shelf plane fills the frame as the
  // camera comes level with the top row. Use actual TV row pitches.
  let f=zoom*zoom*(3-2*zoom),rack=choice?-.52:-3.85
  let depth=aim ? .58*.243/aim.px:1.686
  let dx=aim?(.5-aim.left)*.243/aim.px-5.5*.243:0
  let targetY=aim?1.498+(aim.top-.5)*.389/aim.py:1.423
  let targetZ=(choice?-4.42:-3.05)+.334+depth
  X=(rack+dx)*f
  Y=2.05+(targetY-2.05)*f
  Z=4+(targetZ-4)*f
  A=0;P=-.092*(1-f)
  if(aim){
   stretch+=f*(aim.py*depth/(.389*1.03111)-1)
   // Project the two rows onto the existing low-resolution air canvas.
   // The lens reaches the catalogue's own spacing at the last frame.
   let ratio=depth/(Z-(choice?-4.42:-3.05)-.334)
   aim.sx=ratio;aim.sy=ratio*stretch*.389*1.03111/(aim.py*depth)
   aim.u=.5+.58*(rack-5.5*.243-X)*ratio/depth
   aim.v=.5-1.03111*stretch*(1.498-Y)*ratio/depth+P*1.03111
  }
 }else if(shot){
  X=shot[0];Y=shot[1];Z=shot[2]
  let dx=shot[3]-X,dz=Z-shot[5]
  A=Math.atan2(dx,dz);P=Math.atan2(shot[4]-Y,Math.hypot(dx,dz))
 }else{X=scene?0:2.64;Y=scene?2.05:1.68;Z=scene?4:17.28;A=scene?0:-.129;P=scene?-.092:.084}
 if(!scene){
  drift+=((rest&&!shot?1:0)-drift)*(1-Math.exp(-dt*(rest?.27:5)))
  if(!shot){
   X+=drift*.09*Math.sin(t*.041)
   Z-=drift*(.14+.047*Math.cos(t*.065))
   P+=drift*(.008+.001*Math.sin(t*.056))
  }
 }
 let sa=Math.sin(A),ca=Math.cos(A),sp=Math.sin(P),cp=Math.cos(P)
 let fogc=view===5||view===16?[.05,.06,.09]:M.fog,fogp=view===5||view===16?[18,59,.57]:M.fogp
 gl.clearColor(fogc[0],fogc[1],fogc[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform3fv(U.tint,view===5||view===16?[.98,.82,.76]:M.tint);gl.uniform3fv(U.fogc,fogc);gl.uniform3fv(U.fogp,fogp);gl.uniform2f(U.lamp,view===5||view===16?1:M.lamp,low===2?0:DITHER)
 gl.uniform1f(U.stretch,stretch)
 gl.uniform3f(eye,X,Y,Z);gl.uniform4f(rot,ca,sa,cp,sp)
 render(group[0],group[1])
 if(aim&&aim.dock){dynHalos.length=0;aim.lens=stretch;casework(aim,choice)}
 else {animate(t,view,low);if(view)cutaway(view,t,low)}
 if(meter){meter.vertices=group[1]+used/15;meter.overflow=overflow}
 overflow=false
 gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices.subarray(0,used))
 render(moving,used/15);used=0
 // Keep projected street lights behind the foreground at the window.
 function behindSill(z,u,v){
  return view===13&&z<13&&(u<186||u>760||v>273||(u<247&&v>151))
 }
 for(let [x,y,z,r,c] of glows[index]){
  // The exterior bulbs are behind the windscreen header or curtains.
  if(z===2&&r===.55&&(view===8||view===12||view===13))continue
  let h=(x-X)*sa-(z-Z)*ca,d=h*cp+(y-Y)*sp
  if(d<.5)continue
  let u=400+464*((x-X)*ca+(z-Z)*sa)/d,v=225-464*((y-Y)*cp-h*sp)/d
  if(behindSill(z,u,v))continue
  light(u,v,464*r/d,464*r/d,typeof c==='string'?c:'255,173,88',(.265+.026*Math.sin(t*2+x))*M.glow)
 }
 for(let item of dynHalos){
  let x=item[0],y=item[1],z=item[2],r=item[3],c=item[4],a=item[5],wx=item[6]||1,hy=item[7]||1;
  let h=(x-X)*sa-(z-Z)*ca,d=h*cp+(y-Y)*sp
  if(d<.5)continue
  let u=400+464*((x-X)*ca+(z-Z)*sa)/d,v=225-464*((y-Y)*cp-h*sp)/d
  if(behindSill(z,u,v))continue
  light(u,v,464*r*wx/d,464*r*hy/d,typeof c==='string'?c:'255,173,88',a!=null?a:(.265+.026*Math.sin(t*2+x))*M.glow)
 }
 if(cv.style.visibility!=='visible')cv.style.visibility='visible'
}
// The atlas stays origin-clean. Failed or non-CORS posters keep the local artwork.
// Update only when the visible singers change. The shared street never sees names.
let lastChalk='[[],[]]'
frame.boardDirty=scene===2
frame.loungeBoard=function(names,photos){
 if(scene!==2||disposed)return
 let key=JSON.stringify([names,photos])
 if(key===lastChalk)return
 lastChalk=key
 chalk(names,photos)
 uploadRect(1024,816,576,192)
}
let lastStock='',generation=0
frame.stock=function(list,wake){
 let key=JSON.stringify(list)
 if(scene!==1||!list.length||key===lastStock)return
 lastStock=key
 let gen=++generation,next=0
 function sleeve(i,img){
  let movie=list[i%list.length]
  releaseTile(i,()=>{
   if(img){C.drawImage(img,0,0,60,80);return}
   // Two-colour sleeve designs for unillustrated titles, seeded by the title.
   let code=0
   for(let k=0;k<movie.name.length;k++)code=(31*code+movie.name.charCodeAt(k))>>>0
   let ink=['#203846','#722c2e','#734734','#313451','#24504b','#241f28'][code%6]
   let print=['#dd9749','#cc6747','#6b9192','#cfad7d'][(code>>>4)%4]
   rect(0,0,60,80,ink)
   for(let n=0;n<60;n++){
    let h=code%3===0?Math.abs(n-30)*.64:code%3===1?18-n*.27:Math.sqrt(Math.max(0,361-(n-30)*(n-30)))
    rect(n,28-h,1,h,print)
   }
   rect(0,30,60,29,'#100e2066')
   rect(3,63,54,13,'#e8d4a1')
   C.textAlign='center';C.font='bold 10px monospace';C.fillStyle='#1c1613';C.fillText('VHS '+(movie.year||''),30,73,51)
   C.fillStyle='#fff2c9';C.font='bold 12px Georgia'
   let words=movie.name.split(' '),mid=Math.ceil(words.length/2)
   C.fillText(words.slice(0,mid).join(' '),30,40,55);C.fillText(words.slice(mid).join(' '),30,54,55)
  })
 }
 for(let i=0;i<24;i++)sleeve(i,null)
 uploadRect(1792,0,240,160)
 uploadRect(512,352,480,160);wake()
 function load(){
  if(gen!==generation||next>=Math.min(16,list.length))return
  let i=next++
  if(!/^https:\/\//.test(list[i].url)){load();return}
  let im=new Image()
  im.crossOrigin='anonymous'
  im.onload=function(){
   if(disposed||gen!==generation)return
   sleeve(i,im);uploadRect(512+i%8*60,352+Math.floor(i/8)*80,60,80);wake();load()
  }
  im.onerror=load;im.src=list[i].url
 }
 load();load()
}
frame.mood=mood
frame.busActive=function(){return transit}
frame.redrawSigns=function(){if(disposed||(gl.isContextLost&&gl.isContextLost()))return;signs();uploadRect(0,512,2048,288)}
frame.dispose=function(reuseContext){
 if(disposed)return;
 disposed=true;generation++;
 try{
  for(let gr of groups)if(gr&&gr[0])gl.deleteBuffer(gr[0]);
  groups.length=0;
  gl.deleteBuffer(moving);gl.deleteTexture(tex);gl.deleteProgram(prog);
  let ext=gl.getExtension&&gl.getExtension('WEBGL_lose_context');
  if(!reuseContext&&ext&&ext.loseContext)ext.loseContext();
 }catch(e){}
 try{atlas.width=atlas.height=0}catch(e){}
}
return frame
}
