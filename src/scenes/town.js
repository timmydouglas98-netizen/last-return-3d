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
shader(gl.VERTEX_SHADER,`attribute vec3 pos,col,lit;attribute vec2 uv;attribute vec4 tile;uniform vec3 eye,fogp;uniform vec4 rot;varying vec2 v;varying vec4 t;varying vec3 c,l;varying float fog;
void main(){vec3 p=pos-eye;float x=p.x*rot.x+p.z*rot.y;float z=p.x*rot.y-p.z*rot.x;float d=z*rot.z+p.y*rot.w;gl_Position=vec4(x*1.16,(p.y*rot.z-z*rot.w)*2.06222,d*1.0073-0.8029,d);v=uv;t=tile;c=col;l=lit;fog=col.r<-1.5?0.:smoothstep(fogp.x,fogp.y,d)*fogp.z;}`);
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
const eye=gl.getUniformLocation(prog,'eye'),rot=gl.getUniformLocation(prog,'rot'),U={};['tint','fogc','fogp','lamp'].forEach(k=>U[k]=gl.getUniformLocation(prog,k));const atlas=document.createElement('canvas'),C=atlas.getContext('2d');atlas.width=2048;atlas.height=1024;
let textures={},seed=412,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function tile(id,x,y,w,h,fn){C.save();C.translate(x,y);C.beginPath();C.rect(0,0,w,h);C.clip();fn(w,h);C.restore();textures[id]=[(x+1)/2048,(y+1)/1024,(w-2)/2048,(h-2)/1024]}
function rect(x,y,w,h,c){C.fillStyle=c;C.fillRect(x,y,w,h)}
function material(id,i,base){tile(id,i%8*256,Math.floor(i/8)*256,256,256,()=>{
rect(0,0,256,256,base);
if(id==='brick')for(let j=0;j<16;j++)for(let k=-1;k<6;k++){rect(k*51+(j%2)*25,j*16,50,15,'rgb('+(88+rand()*42)+',54,44)');rect(k*51+(j%2)*25,j*16,50,1,'#ffdfc330')}
if(id==='roof'||id==='wood')for(let n=0;n<256;n+=16){rect(n,0,2,256,'#0006');rect(n+2,0,1,256,'#fff2')}
if(id==='ceiling')for(let n=0;n<256;n+=128){rect(n,0,3,256,'#15162288');rect(0,n,256,3,'#15162288')}
if(id==='carpet')for(let n=0;n<190;n++){C.save();C.translate(rand()*256,rand()*256);C.rotate(rand()*6);rect(0,0,9,2,['#876754','#456087','#775773'][n%3]);C.restore()}
if(id==='tree'){C.clearRect(0,0,256,256);rect(125,40,7,216,'#0b0c13');for(let n=0;n<360;n++){let y=rand()*228;C.fillStyle=n%2?'#433c57':'#383756';C.beginPath();C.moveTo(128,y-18);C.lineTo(128+(rand()-.5)*y*1.12,y+32);C.lineTo(128,y+20);C.fill()}}
if(id==='sky'){let grad=C.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#514b97');grad.addColorStop(.67,'#e18495');grad.addColorStop(1,'#ffdd89');rect(0,0,256,256,grad)}
if(id!=='white'&&id!=='tree'){let a=C.getImageData(0,0,256,256);for(let k=0;k<a.data.length;k+=4){let r=(rand()-.5)*(id==='sky'?5:id==='road'?38:26);for(let j=0;j<3;j++)a.data[k+j]+=r}C.putImageData(a,0,0)}
})}
function materials(){
 ['white','brick','road','roof','wood','carpet','ceiling','tree','sky','concrete'].forEach((m,i)=>material(m,i,['#fff','#392628','#545461','#348685','#714432','#645067','#ccc6b6','#222','#111','#a29989'][i]));
 signs()
}
// Big painted and neon signs use the serif; small shelf and window cards use the pixel face, which stays legible tiny.
function prefsName(k,def){try{let p=JSON.parse(localStorage.getItem(k)||'{}'),n=p&&(p.storeName||p.barName);return typeof n==='string'&&n.trim()?n.trim().slice(0,28):def}catch(e){return def}}
function signs(){
 const SERIF='"LR Sign", Georgia, serif',DOT='"LR Dot", "Courier New", monospace';
 let store=prefsName('fnv-prefs','Friday Night Video'),bar=prefsName('snk-prefs','Saturday Night Karaoke').replace(/\s*karaoke$/i,'')||'Saturday Night';
 let labels=[
  [store,'#f1e4c2','#1c3a33','700 70px '+SERIF,6],
  [bar,'#ffd0d4','#3a1622','italic 600 78px '+SERIF,18],
  ['K A R A O K E','#f3d9a8','#5a2234','700 58px '+SERIF,8],
  ['NEW RELEASES','#efe6cf','#1d2c48','48px '+DOT,2],
  ['ACTION','#efe6cf','#1d2c48','48px '+DOT,2],['COMEDY','#efe6cf','#1d2c48','48px '+DOT,2],['FAVOURITES','#efe6cf','#1d2c48','48px '+DOT,2],
  ['OPEN','#ff6a5e','#140d18','64px '+DOT,16],
  ['RETURNS','#1a1d26','#e8c36a','48px '+DOT,0],
  ['STAFF PICKS','#efe6cf','#24403a','48px '+DOT,2],
  ['VHS  ·  $3.50','#f2b25c','#1b1512','48px '+DOT,2],
  ['BE KIND  REWIND','#1f2a44','#e8c36a','48px '+DOT,0]];
 labels.forEach(([txt,fg,bg,font,blur],i)=>tile('s'+i,i%4*512,512+Math.floor(i/4)*96,512,96,()=>{rect(0,0,512,96,bg);C.font=font;C.textAlign='center';C.textBaseline='middle';C.fillStyle=fg;C.shadowColor=fg;C.shadowBlur=blur;C.fillText(txt,256,52,484);C.shadowBlur=0}))
}
function cover(i,img){tile('m'+i,i%16*128,816+Math.floor(i/16)*192,128,192,()=>{if(img)C.drawImage(img,0,0,128,192);else{rect(0,0,128,192,'#222842');C.fillStyle='white';C.font='24px "LR Dot", monospace';C.fillText('VIDEO',4,88,120)}})}
let mesh=[],groups=[],lights=[],halos=[],dynHalos=[];
const white=[1,1,1],navy=[.095,.27,.29],iron=[.086,.084,.106],amber=[1,.65,.3],warm=[1,.87,.66],red=[1,.13,.055];
function mul(a,k){return a.map(x=>x*k)}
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
 if(!scene&&y<.02&&z<0){let dx=Math.min(...[-9,-5,-1].map(a=>Math.abs(a-x)));if(dx<1.75){let k=1-.65*Math.exp(-Math.pow((z+5)/.7,2))-.45*Math.exp(-Math.pow((z+11.6)/.7,2));s=mul(s,k);base=mul(base,k)}}
 if(c[0]<0)return [c,[0,0,0]];
 return [c.map((v,i)=>v*base[i]),c.map((v,i)=>v*s[i])]
}
function lit(x,y,z,r,c,glow){lights.push([x,y,z,r*r,c]);if(glow)halos.push([x,y,z,glow,typeof c==='string'?c:c.map(v=>Math.max(0,Math.min(1,v))*255|0).join(',')])}
function quad(a,b,d,tex,c=white,u=1,v=1,grid=0){
 let tile=textures[tex],nx=grid?Math.ceil(Math.hypot(...b)/grid):1,ny=grid?Math.ceil(Math.hypot(...d)/grid):1;
 function point(i,j){let f=i/nx,h=j/ny,x=a[0]+b[0]*f+d[0]*h,y=a[1]+b[1]*f+d[1]*h,z=a[2]+b[2]*f+d[2]*h;let k=grid?shade(x,y,z,c):[c,[0,0,0]];mesh.push(x,y,z,...k[0],...k[1],f*u,h*v,...tile)}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){point(i,j);point(i+1,j);point(i+1,j+1);point(i,j);point(i+1,j+1);point(i,j+1)}
}
function face(x,y,z,w,h,t,c=white,g=0,u=1,v=1){quad([x-w/2,y+h/2,z],[w,0,0],[0,-h,0],t,c,u,v,g)}
function side(x,y,z,w,h,t,c=white,g=0,u=1,v=1){quad([x,y+h/2,z-w/2],[0,0,w],[0,-h,0],t,c,u,v,g)}
function floor(x,y,z,w,d,t,c=white,g=0,u=1,v=1){quad([x-w/2,y,z-d/2],[w,0,0],[0,0,d],t,c,u,v,g)}
function box(x,y,z,w,h,d,c,t='white'){
 face(x,y,z+d/2,w,h,t,c);face(x,y,z-d/2,w,h,t,mul(c,.79));side(x-w/2,y,z,d,h,t,mul(c,.64));side(x+w/2,y,z,d,h,t,mul(c,.77));floor(x,y+h/2,z,w,d,t,mul(c,1.18));floor(x,y-h/2,z,w,d,t,mul(c,.43))
}
function batch(zone){let a=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);groups.push([a,mesh.length/15,zone]);mesh=[]}
function shelf(x,z,id){
 box(x,.96,z,3.04,1.92,.44,navy);box(x,1.94,z+.04,3.12,.13,.62,[.1,.22,.39]);
 face(x,1.81,z+.228,1.67,.23,'s'+id);
 for(let row=0;row<4;row++){
 let y=1.498-row*.389;
 box(x,y-.184,z+.32,3.03,.045,.32,[.115,.21,.39]);face(x,y-.18,z+.484,3,.016,'white',[.83,.57,.14]);
 for(let j=0;j<12;j++){
 let xx=x+(j-5.5)*.243,k=id>=4&&id<=6?(j+row*7+id*5)%16:(j+row*12+id*3)%16;
 box(xx,y,z+.286,.225,.337,.09,iron);face(xx,y,z+.334,.213,.324,'m'+k,mul(white,.98-row*.075));
 }}
}
function street(){
 for(let x of racks)for(let z of [-2.5,-7.6,-10.4])lit(x,2.94,z,4.7,[1.02,1.02,1]);
 lit(-5,1.6,.22,4,[.92,.85,.57]);lit(-9,1,.3,3,[.64,.61,.37]);lit(-2,1,.3,3,[.54,.61,.82]);lit(7,2.7,.42,4.5,[1.55,.47,.12],.74);lit(10.8,5.8,3,8,[1.4,.81,.27],1.45);lit(3.4,2.3,.4,3,amber,.57);lit(-10.9,3,1,4,amber,.63);
 for(let x of [-10,-7,-4,-1])lit(x,3.5,.46,2.8,[.25,.36,.8],.85);
 floor(0,-.12,9,65,50,'road',white,.53,19,16);floor(0,0,.85,28,1.84,'concrete',white,.48,14,1);face(0,-.06,1.77,28,.12,'concrete',white,1,15,1);
 for(let i=-4;i<=4;i++)floor(i*3,-.091,4.26,.088,4.5,'white',[.56,.52,.43],.85);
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
 for(let i=0;i<88;i++){let x=rand()*58-29,z=i<46?-14-rand()*5:i<64?20+rand()*5:rand()*34-14;if(i>=64)x=(i%2?1:-1)*(15+rand()*8);let h=5+rand()*9;face(x,h/2-.4,z,h*.61,h,'tree');side(x,h/2-.4,z,h*.61,h,'tree')}
 for(let x of [-14,2,16]){box(x,4,-3,.22,8,.22,iron,'wood');box(x,7.7,-3,2.5,.14,.18,iron);for(let h of [7.6,7.9,7.1])for(let i=0;i<12;i++){let y=j=>h-.8*Math.sin(Math.PI*j/12);quad([x+i*16/12,y(i),-3],[16/12,y(i+1)-y(i),0],[0,-.032,0],'white',[.04,.04,.05])}}
 box(11.7,2.96,3,.15,6,.15,iron);box(11.22,6,3,1.12,.1,.14,iron);box(10.8,5.88,3,.6,.16,.41,E(warm));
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
 box(-5,3.67,.55,10.3,1.03,.24,navy);face(-5,3.68,.68,10.22,.92,'s0',E([1.1,1.1,1.1]));
 for(let [x,k] of [[-10.45,0],[-7.92,1],[-2.66,6],[-.45,7]])face(x,1.37,.085,.83,1.18,'m'+k,E([.79,.76,.68]));
 face(7,3.28,0,9,6.56,'brick',white,.45,4,4);for(let x of [2.5,11.5])side(x,3.28,-5,10,6.56,'brick',white,1,5,4);
 for(let x of [4,7,10]){box(x,5.15,.06,1.45,1.77,.16,iron);box(x,5.15,.17,.07,1.55,.06,iron);box(x,5.15,.17,1.33,.069,.06,iron)}
 box(7,6.51,0,9.24,.24,.4,iron);face(7,3.76,.07,6,.82,'s1',E(white));face(7,3,.07,5.7,.68,'s2',E(white));
 box(7,1.15,.1,1.55,2.3,.18,[.58,.19,.14],'wood');box(7.55,1,.23,.08,.32,.09,E(amber));
 for(let x of [4.45,9.55]){box(x,1.42,.07,2.15,1.53,.16,iron);box(x,2.47,.23,.52,.09,.45,amber)}
 for(let x of [4,7]){
  face(x,5.15,.155,1.25,1.54,'white',x===7?[.27,.19,.26]:E([.98,.65,.36]))
  if(x!==7)glow(x,5.15,.26,1.38)
 }
 box(10.77,.9,.56,.92,1.8,.77,navy);face(10.77,1,.96,.76,1.49,'white',E(mint));for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(10.54+j*.156,1.58-i*.205,.98,.117,.16,.06,[peach,warm,wine][(i+j)%3]);for(let i=0;i<7;i++)box(11.03,1.4-.1*i,1.01,.11,.052,.04,white);
 for(let x of [-10.9,-8.1,-5.76,-4.24,-2,1]){box(x,2.36,.28,.16,.08,.48,iron);box(x,2.314,.41,.17,.03,.19,E(warm))}
 for(let x of [-10.65,-8.35,-6.6,-3.45,-1.48,.68])box(x,1.58,.027,.034,1.65,.082,iron);
 box(-4.16,1.12,.04,.055,2.19,.06,amber);
 box(8.35,1.17,.055,.62,.84,.05,iron);face(8.35,1.17,.09,.57,.78,'m3');
 
 // Parked hatchback
 for(let x of [-9.84,-8.16])for(let z of [2.95,5.45]){
 for(let j=0;j<12;j++){let a=j*Math.PI/6,b=a+Math.PI/6;
 let u=x+(x< -9?-.25:.25);for(let r of [.336,.196]){
 let v=u+(r<.2?(x< -9?-.01:.01):0);
 for(let angle of [null,a,b])mesh.push(v,.215+(angle===null?0:r*Math.cos(angle)),z+(angle===null?0:r*Math.sin(angle)),...(r<.2?[.22,.22,.24]:[.029,.025,.034]),0,0,0,0,0,...textures.white)}
 }}
 box(-9,.53,4.1,1.96,.58,3.85,[.82,.37,.22]);box(-9,1.04,4.33,1.78,.58,2.12,[.14,.17,.25]);box(-9,1.07,4.31,1.81,.56,.08,iron);box(-9,1.37,4.33,1.84,.09,2.24,[.32,.31,.35]);box(-9,.28,6.04,1.99,.14,.13,iron);
 for(let x of [-9.82,-8.18]){for(let z of [2.95,5.45])box(x,.17,z,.4,.57,.61,[.036,.03,.044]);box(x,.62,6.05,.34,.19,.08,[.54,.059,.039])}face(-9,.59,6.06,.5,.22,'white',[.62,.56,.41]);
 for(let x of racks)shelf(x,-4,4+racks.indexOf(x))
 face(-5,1.6,-6,13,3.3,'white',E([1,.74,.41]))
 for(let x of [-9,-5,-1]){
  box(x,2.97,-1,2,.1,.25,warm)
  glow(x,2.95,-.8,2.5)
 }
 for(let x of [4.45,9.55]){
  face(x,1.42,.18,1.96,1.36,'white',E([1,.59,.29]))
  for(let j=-1;j<=1;j++)box(x+j*.59,1.42,.2,.045,1.38,.04,wine)
  glow(x,1.43,.26,2)
 }
 for(let x of [-11,1,3,10])plant(x,0,.8,1)
 for(let x of [-14,14,-17,18]){
  box(x,2,.1,.44,5,.44,wood)
  for(let j=0;j<15;j++)ball(x+rand()*3-1.5,4+rand()*3,-rand()*2,1.58,1.3,1.3,[.27+rand()*.21,.41,.34])
 }
 for(let i=0;i<28;i++){
  let x=-12+i*.9,y=7.9-1.8*Math.sin(i*Math.PI/27)
  let next=7.9-1.8*Math.sin((i+1)*Math.PI/27)
  quad([x,y,2],[.9,next-y,0],[0,-.03,0],'white',iron)
  ball(x,y-.09,2,.07,.12,.07,E(warm));glow(x,y-.09,2,.55)
 }
 for(let x of [-7,-3,5,9])box(x,.04,1.55,.15,.1,.42,amber)
 // the payphone past the bar: a post, a hood, a handset, a little lit card that says PHONE
 box(12.95,1.05,.85,.09,2.1,.09,iron);box(12.95,1.78,.98,.66,.96,.36,[.15,.19,.25]);box(12.95,2.3,.98,.74,.08,.44,iron)
 face(12.95,2.12,1.17,.46,.15,'white',E([.37,.77,.72]));box(12.8,1.66,1.17,.1,.36,.07,iron);box(13.08,1.62,1.17,.16,.22,.04,[.3,.32,.36])
 glow(12.95,2.12,1.2,.55,'95,196,184')
}
// E(c): the same colour, marked as glowing on its own (the shader reads a negative colour as emissive)
const E=c=>c.map(v=>-Math.abs(v)),racks=[-9,-5,-1],wood=[.45,.21,.135],wine=[.43,.11,.17],peach=[1,.61,.4],mint=[.21,.64,.54],honey=[1,.78,.37]
function glow(x,y,z,r,c='255,178,78'){halos.push([x,y,z,r,c])}
// Faceted surfaces, with a warm key light from above and left.
function ball(x,y,z,w,h,d,c,n=8){
 function pt(a,b){return [x+w*Math.cos(a)*Math.cos(b),y+h*Math.sin(b),z+d*Math.sin(a)*Math.cos(b)]}
 for(let i=0;i<n;i++)for(let j=-2;j<2;j++){
  let a=i*6.28318/n,b=j*.785398,u=a+6.28318/n,v=b+.785398
  let k=mul(c,.82+.31*Math.sin(b+.39)-.17*Math.cos(a+.4))
  let A=pt(a,b),B=pt(u,b),D=pt(u,v),E=pt(a,v)
  for(let p of [A,B,D,A,E,D])mesh.push(...p,...k,0,0,0,0,0,...textures.white)
 }
}
function plant(x,y,z,s){
 ball(x,y+.23*s,z,.29*s,.36*s,.29*s,[.8,.33,.2])
 for(let i=0;i<10;i++)ball(x+s*Math.sin(i*4)*.24,y+s*(.68+rand()*.48),z+s*Math.cos(i*4)*.24,.13*s,.31*s,.14*s,mul(mint,.45+rand()*.5))
}
function lamp(x,y,z){
 box(x,(y+4.5)/2,z,.024,4.5-y,.024,iron)
 ball(x,y,z,.34,.28,.34,[1,.46,.18]);ball(x,y-.14,z,.26,.16,.26,E(warm))
 glow(x,y-.15,z,1.45)
}
function interior(){
 for(let x of [-5,-2,1,4])for(let z of [-2,-6])lit(x,3,z,4.3,scene===1?[.73,.6,.49]:[.82,.38,.24])
 floor(0,0,-2,14,12,'carpet',scene===1?white:[1,.64,.65],.65,8,8)
 floor(0,4.5,-2,14,12,'ceiling',scene===1?white:[.52,.31,.37],.8,8,7)
 face(0,2.25,-8,14,4.5,scene===1?'concrete':'brick',scene===1?[1.48,1.22,.91]:[1.6,1.35,1.1],.52,7,3)
 for(let x of [-7,7])side(x,2.25,-2,12,4.5,'wood',white,.7,7,2)
 for(let x of [-5,-2,2,5])lamp(x,3.44,-4.6)
 for(let x of [-6.45,6.45])plant(x,0,-5,1.7)
 if(scene===1){
  for(let y of [2.6,3.52])box(0,y,-7.95,14,.14,.13,navy)
  face(-1,3.06,-7.84,4,.68,'s3')
  for(let j=0;j<5;j++){let x=(j-2)*2.68;for(let i=0;i<8;i++)face(x+(i-3.5)*.315,1.58,-7.85,.3,.48,'m'+((i+j*4)%16))}
  for(let x of [-5,-1.65,1.7,5.05])shelf(x,-7.35,9)
  // A bin of ex-rentals in front of the comedy rack.
  box(-1.18,.47,-.28,2.06,.94,.96,navy)
  for(let j=0;j<8;j++)for(let i=0;i<3;i++){
   let x=-2.04+.245*j,z=-.62+i*.27,y=1.1-.055*i+.035*rand()
   box(x,y,z,.23,.36,.09,iron);face(x,y,z+.046,.218,.347,'m'+(j+i*4))
  }
  box(-1.18,.88,.213,2.09,.26,.08,honey)
  face(-1.18,.88,.255,1.25,.215,'s11')
  shelf(-3.85,-3.05,4);shelf(-.52,-4.42,5)
  for(let x of [-4.8,-3.9,-3]){box(x,2.54,-3,.04,1,.03,wood);face(x,2.64,-2.94,.73,1.04,'m'+(8+Math.round(x*1.1)))}
  box(3.42,2.91,-5,1.64,1.26,.92,iron);box(3.42,2.91,-4.53,1.5,1.12,.05,navy)
  for(let x of [3.04,3.8])box(x,3.96,-5,.05,1.08,.05,iron)
  glow(3.42,2.91,-4.44,1.8,'116,211,255')
 }else{
  box(2,.18,-6,6.65,.36,3.7,wood)
  for(let i=0;i<32;i++)box(-1.35+i*.215,2.2,-7.68,.22,4.4,.26+.18*Math.sin(i*2),mul(wine,1+.4*Math.cos(i*2)))
  face(2,2.88,-7.31,4.55,.75,'s1',E(white));face(2,2.19,-7.3,3.32,.52,'s2',E(white))
  for(let x of [-.5,4.6]){box(x,1,-5.7,.84,1.37,.75,iron);for(let y of [.73,1.32])ball(x,y,-5.31,.285,.285,.07,[.22,.16,.2])}
  box(2,1.1,-4.65,.042,1.5,.042,iron);ball(2,1.89,-4.65,.1,.13,.1,warm)
  ball(2,.39,-4.65,.3,.05,.3,iron)
  for(let y of [1.65,2.36,3.07]){
   box(-4.23,y,-7.54,5.1,.09,.7,wood)
   for(let j=0;j<17;j++)bottle(-6.42+j*.27,y+.05,-7.4,j%3)
  }
  for(let x of [-4.6,-3.18,-1.76]){
   box(x,.43,-.85,.12,.86,.12,iron);ball(x,.84,-.85,.45,.12,.45,wine)
  }
  box(4.42,.71,-1.94,3.13,1.42,.56,wine)
  box(4.42,.34,-1.42,3.13,.65,.68,[.66,.2,.24])
  box(3.64,.64,-.32,2.93,.12,1.23,wood)
  box(3.64,.32,-.32,.22,.64,.22,iron)
  bottle(3.43,.71,-.31,1);bottle(4,.71,-.44,0)
  box(2.72,.92,-.25,.35,.42,.06,warm)
  for(let j=0;j<7;j++)for(let k=0;k<7;k++)if(rand()<.55)face(2.63+j*.03,.83+k*.03,-.211,.03,.03,'white',navy)
  for(let i=0;i<8;i++)box(-2.31+(i%2)*.33-.17,1.356,-2.09+.1*Math.floor(i/2),.25,.01,.017,wine)
  box(4.99,2.72,-4,1.58,1.21,.17,wood);face(4.99,2.72,-3.9,1.47,1.08,'white',navy)
  for(let j=0;j<5;j++)box(4.9,3.05-j*.16,-3.87,.65+(j%3)*.17,.04,.025,warm)
  box(.06,4,-2.11,.025,1,.025,iron)
 }
 let x=scene===1?3.52:-3.65
 box(x,.58,-2.21,4.52,1.16,1.18,white,'wood')
 box(x,1.18,-2.2,4.65,.13,1.34,[.71,.42,.24])
 box(x,.97,-1.61,4.52,.047,.06,honey)
 plant(x+1.87,1.25,-2.3,.61)
 if(scene===1){
  face(2.21,.63,-1.6,1.32,.27,'s8');box(2.21,.36,-1.57,1.08,.115,.08,iron)
  box(4.5,1.57,-2.19,.74,.64,.59,[.84,.75,.62]);face(4.5,1.59,-1.88,.61,.45,'white',navy)
  for(let j=0;j<6;j++)box(4.5,1.72-j*.05,-1.87,.33+.1*Math.sin(j),.017,.01,mint)
  for(let i=0;i<4;i++){box(1.7,1.29+i*.079,-1.96,.51,.074,.37,iron);face(1.7,1.29+i*.079,-1.77,.44,.058,'white',i%2?peach:warm)}
 }else{
  box(-2.3,1.29,-1.92,.91,.1,.64,navy);floor(-2.3,1.35,-1.92,.81,.56,'white',warm)
  ball(-4.77,1.34,-1.85,.19,.1,.19,honey)
 }
}
function bottle(x,y,z,i){let c=[mint,peach,honey][i];box(x,y+.16,z,.16,.32,.15,c);box(x,y+.39,z,.067,.17,.067,c);face(x,y+.17,z+.078,.14,.14,'white',warm)}
function person(x,y,z,t,c,hair){
 let nod=.024*Math.sin(t*2.37),look=.041*Math.sin(t*.84)-x*.016
 ball(x,y+1.21,z,.326,.477,.212,c)
 for(let i of [-1,1]){
  ball(x+.316*i,y+1.29,z,.11,.238,.12,c,6)
  ball(x+.32*i,y+1.16+nod,z+.197,.085,.086,.268,peach,6)
 }
 ball(x,y+1.72+nod,z,.253,.291,.244,peach)
 ball(x,y+1.893+nod,z-.025,.279,.191,.273,hair)
 ball(x-.192,y+1.794+nod,z+.106,.085,.144,.132,hair,6)
 for(let i of [-1,1]){
  let dx=.086*i+look
  box(x+dx,y+1.731+nod,z+.26-dx*dx*1.95,.029,t%4.8<.19?.009:.054,.026,iron)
 }
 for(let i of [-1,1])box(x+look+i*.029,y+1.643+nod,z+.247,.036,.015,.019,wine)
 box(x+look,y+1.632+nod,z+.247,.038,.015,.019,wine)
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
function animate(t){
 dynHalos.length=0;
 let isCalm=typeof document==='object'&&document.documentElement&&document.documentElement.classList&&document.documentElement.classList.contains('calm');
 if(!scene){
  // Distant radio tower beacon pulsing gently on a 4-second cycle
  let beacon=.25+.75*Math.pow(.5+.5*Math.sin(t*Math.PI/2),2);
  face(-15,19.1,-37.7,.38,.38,'white',E([beacon,.09*beacon,.07*beacon]));
  dynHalos.push([-15,19.1,-37.7,.65,'255,48,38',.16*beacon*M.glow]);
  // Video Store OPEN sign: occasional subtle 0.12s brightness dip every ~17s (skip in calm)
  let openBri=!isCalm&&t>1&&(t%17)<.12?.42:1;
  face(-5,2.55,.03,1.16,.33,'s7',E([openBri,openBri,openBri]));
  // Upstairs bar apartment window (x = 10): off during small hours (1am-5am), warmly lit otherwise
  let hr=new Date().getHours(),smallHours=hr>=1&&hr<5;
  face(10,5.15,.155,1.25,1.54,'white',smallHours?[.27,.19,.26]:E([.98,.65,.36]));
  if(!smallHours)dynHalos.push([10,5.15,.26,1.38,'255,178,78']);
  // Payphone cyan halo pulse in ring cadence when WORLD.odd('phone') is active
  if(typeof WORLD==='object'&&WORLD&&WORLD.odd&&WORLD.odd('phone')){
   let rc=t%3.2;
   if(rc<1.2){
    let rg=.5+.5*Math.sin(rc*Math.PI/1.2)*(.75+.25*Math.sin(rc*38));
    dynHalos.push([12.95,2.12,1.2,1.15,'95,196,184',.38*rg*M.glow]);
   }
  }
  // Passing traffic: rarer at night, 3 muted 90s body colours, every 3rd car reverses direction
  let period=curMode==='night'?42:24,passIdx=Math.floor((t+15)/period),phase=((t+15)%period+period)%period;
  let dir=((passIdx%3)+3)%3===2?-1:1;
  if(phase*6<31){
   let x=dir===1?phase*6-15:16-phase*6;
   let body=[mint,[.24,.34,.48],[.46,.22,.24]][((passIdx%3)+3)%3];
   box(x,.53,7.3,4,.7,1.66,body);box(x-.23*dir,1.11,7.3,2.18,.65,1.51,navy)
   box(x-.23*dir,1.44,7.3,2.26,.09,1.6,body);box(x-.3*dir,1.1,8.08,.09,.68,.07,body)
   for(let i of [-1,1]){ball(x+i*1.28,.25,8.14,.377,.38,.11,iron);ball(x+i*1.28,.25,8.24,.19,.19,.049,warm);box(x+i*1.85,.63,8.15,.23,.18,.05,E(i===dir?warm:red))}
   let wetBoost=/drizzle|rain|storm/.test(curWx)?1.35:1;
   dynHalos.push([x+dir*3,.08,7.6,2.2,'255,222,156',(curMode==='night'?.34:.2)*wetBoost,1.85,.36]);
   dynHalos.push([x+dir*1.9,.63,8.15,.72,'255,228,164',curMode==='night'?.3:.16,1,.7]);
  }
  // Mr. Hale walks Biscuit left to right along the pavement at the same times every evening (WORLD.walker)
  let walk=typeof WORLD==='object'&&WORLD&&WORLD.walker?WORLD.walker():-1;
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
  if(!(typeof WORLD==='object'&&WORLD&&WORLD.odd&&WORLD.odd('away')))person(3.04+.09*Math.sin(t),.13,-3.37,t,mint,wood)
  // odd('tape'): a lone matte-black unlabelled VHS cassette sitting on the return counter
  if(typeof WORLD==='object'&&WORLD&&WORLD.odd&&WORLD.odd('tape')){
   box(2.21,1.28,-1.78,.48,.068,.28,iron);
   face(2.21,1.28,-1.635,.34,.036,'white',[.92,.87,.72]);
  }
  face(3.42,2.91,-4.48,1.35,.96,'m'+(Math.floor(t/4)%16),E(white))
  face(3.42,2.45+t*.39%.93,-4.47,1.35,.012,'white',E(warm))
  box(-1.77,4.11,-1.45,.075,.74,.075,iron)
  for(let i=0;i<4;i++){
   let a=t*1.82+i*Math.PI/2
   quad([-1.77,3.75,-1.45],[Math.sin(a)*1.15,0,Math.cos(a)*1.15],[.17*Math.cos(a),.028,-.17*Math.sin(a)],'white',wood)
  }
  ball(-1.77,3.71,-1.45,.19,.12,.19,honey)
 }else{
  person(-3.55+.15*Math.sin(.9*t),.1,-3.32,t,wine,iron)
  person(2.88,-.37,-1.4,t+1,mint,wood);person(3.92,-.33,-1.39,t+2,honey,iron)
  ball(.06,3.38,-2.11,.35,.35,.35,[.7,.69,.76])
  for(let j=0;j<44;j++){
   let a=j*.56+t*.79,b=Math.floor(j/11)*.45-.72
   box(.06+.347*Math.sin(a)*Math.cos(b),3.38+.34*Math.sin(b),-2.11+.347*Math.cos(a)*Math.cos(b),.1,.091,.09,E([warm,mint,peach,white][j%4]))
  }
  for(let i=0;i<48;i++){
   let a=i*7.22+t*.29
   let x=1+Math.sin(a)*3.9,z=-4+Math.cos(a)*2.5
   floor(x,z< -4.15&&x> -1.3&&x<5?.371:.015,z,.094,.065,'white',E(i%2?honey:mint))
  }
 }
}
materials()
if(scene!==2)for(let i=0;i<16;i++)cover(i,null)
const tex=gl.createTexture()
gl.bindTexture(gl.TEXTURE_2D,tex)
// nearest-neighbour, no mipmaps: the PS1 way (textures swim a little at a distance, and that's the look)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
function upload(){gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)}
function uploadRect(x,y,w,h){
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
try{if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('700 70px "LR Sign"'),document.fonts.load('italic 600 70px "LR Sign"'),document.fonts.load('48px "LR Dot"')]).then(()=>{signs();uploadRect(0,512,2048,288)},()=>{})}catch(e){}
if(scene!==2&&covers.length){
 let batchCovers=covers.slice(0,16),remaining=batchCovers.length
 batchCovers.forEach((url,i)=>{let img=new Image();img.onload=()=>done(img);img.onerror=()=>done(null);function done(a){cover(i,a);if(!--remaining)uploadRect(0,816,2048,192)}img.src=url})
}
if(scene)interior();else street()
batch(0)
const attr=['pos','col','lit','uv','tile'].map(k=>gl.getAttribLocation(prog,k));attr.forEach(i=>gl.enableVertexAttribArray(i))
const SIZES=[3,3,3,2,4],OFFSETS=[0,12,24,36,44]
const moving=gl.createBuffer()
// Reuse storage for moving geometry on memory-constrained TVs.
let vertices=new Float32Array(163840),used=0
gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW)
// Full buffer: drop the rest of this frame's moving geometry rather than write past the end (drawArrays would fail).
mesh={push(){if(used+arguments.length>vertices.length)return;for(let i=0;i<arguments.length;i++)vertices[used++]=arguments[i]}}
function render(buf,count){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 for(let i=0;i<5;i++)gl.vertexAttribPointer(attr[i],SIZES[i],gl.FLOAT,false,60,OFFSETS[i])
 gl.drawArrays(gl.TRIANGLES,0,count)
}
let X=0,Z=scene?4:17.3,A=0,P=scene?-.092:.054,Y=scene?2.05:2.15,lastT=null
// ---- the light: time of day and weather (outside), or the room's own lamps with a hint of the hour (inside) ----
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const LIGHT={
 day:{sky:['#6c7c8e','#a3adb4','#cdcdc2'],tint:[.92,.95,1],fog:[.68,.71,.73],lamp:.22,glow:.18},
 golden:{sky:['#4c5482','#b88883','#efc48d'],tint:[.95,.86,.8],fog:[.80,.63,.57],lamp:.55,glow:.55},
 sunset:{sky:['#514b97','#e18495','#ffdd89'],tint:[1,1,1],fog:[.88,.54,.52],lamp:1,glow:1},
 night:{sky:['#03050b','#0c1426','#2c3a58'],tint:[.17,.2,.34],fog:[.05,.07,.12],lamp:1.15,glow:1.45}}
const GREY={clear:0,cloudy:.2,overcast:.55,fog:.7,drizzle:.55,rain:.65,storm:.8,snow:.5}
let M=scene?{tint:[1,1,1],fog:[.05,.06,.09],fogp:[18,59,.57],lamp:1,glow:1}:{tint:[1,1,1],fog:[.88,.54,.52],fogp:[18,59,.57],lamp:1,glow:1},moodKey='',curMode='sunset',curWx='clear'
function skyTile(stops){tile('sky',0,256,256,256,()=>{let grad=C.createLinearGradient(0,0,0,256);grad.addColorStop(0,stops[0]);grad.addColorStop(.67,stops[1]);grad.addColorStop(1,stops[2]);rect(0,0,256,256,grad);let a=C.getImageData(0,256,256,256);for(let k=0;k<a.data.length;k+=4){let r=(rand()-.5)*5;for(let j=0;j<3;j++)a.data[k+j]+=r}C.putImageData(a,0,256)})}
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
 let st=L.sky.map(h=>{let c=mixc(hex(h),fog,grey*.75);return 'rgb('+c.map(v=>Math.round(v*255)).join(',')+')'})
 skyTile(st);uploadRect(0,256,256,256)
}
const frame=function(t,choice,pins,light,zoom){
 let dt=lastT===null?.065:Math.min(.1,Math.max(.008,t-lastT));lastT=t
 let aim=scene?(pins[choice].x-960)/960:Math.max(-1,Math.min(1.45,(pins[choice].x-960)/520))
 X+=(aim*(scene?.18:.52)-X)*(1-Math.exp(-3.24*dt))
 Z=(scene?4:17.3)-zoom*(scene?.89:3.5)
 A+=(aim*(scene?.009:.014)+zoom*aim*.32-A)*(1-Math.exp(-9.77*dt))
 let sa=Math.sin(A),ca=Math.cos(A),sp=Math.sin(P),cp=Math.cos(P)
 gl.clearColor(M.fog[0],M.fog[1],M.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform3fv(U.tint,M.tint);gl.uniform3fv(U.fogc,M.fog);gl.uniform3fv(U.fogp,M.fogp);gl.uniform2f(U.lamp,M.lamp,DITHER)
 gl.uniform3f(eye,X,Y,Z);gl.uniform4f(rot,ca,sa,cp,sp)
 render(groups[0][0],groups[0][1])
 animate(t)
 gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices.subarray(0,used))
 render(moving,used/15);used=0
 for(let [x,y,z,r,c] of halos){
  let h=(x-X)*sa-(z-Z)*ca,d=h*cp+(y-Y)*sp
  if(d<.5)continue
  let u=400+464*((x-X)*ca+(z-Z)*sa)/d,v=225-464*((y-Y)*cp-h*sp)/d
  light(u,v,464*r/d,464*r/d,typeof c==='string'?c:'255,173,88',(.265+.026*Math.sin(t*2+x))*M.glow)
 }
 for(let item of dynHalos){
  let x=item[0],y=item[1],z=item[2],r=item[3],c=item[4],a=item[5],wx=item[6]||1,hy=item[7]||1;
  let h=(x-X)*sa-(z-Z)*ca,d=h*cp+(y-Y)*sp
  if(d<.5)continue
  let u=400+464*((x-X)*ca+(z-Z)*sa)/d,v=225-464*((y-Y)*cp-h*sp)/d
  light(u,v,464*r*wx/d,464*r*hy/d,typeof c==='string'?c:'255,173,88',a!=null?a:(.265+.026*Math.sin(t*2+x))*M.glow)
 }
 if(cv.style.visibility!=='visible')cv.style.visibility='visible'
}
frame.mood=mood
return frame
}
