const cv=$('v'),gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:false}),fx=$('fx').getContext('2d');
if(!gl)throw Error('WebGL 1 unavailable on this device');
let prog=gl.createProgram();
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
shader(gl.VERTEX_SHADER,`attribute vec3 pos,col;attribute vec2 uv;attribute vec4 tile;uniform vec3 eye;uniform vec4 rot;varying vec2 v;varying vec4 t;varying vec3 c;varying float fog;
void main(){vec3 p=pos-eye;float x=p.x*rot.x+p.z*rot.y;float z=p.x*rot.y-p.z*rot.x;float d=z*rot.z+p.y*rot.w;gl_Position=vec4(x*1.16,(p.y*rot.z-z*rot.w)*2.06222,d*1.002-0.105,d);v=uv;t=tile;c=col;fog=smoothstep(13.,49.,d)*.92;}`);
shader(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D tex;varying vec2 v;varying vec4 t;varying vec3 c;varying float fog;void main(){vec4 a=texture2D(tex,t.xy+fract(v)*t.zw);if(a.a<.4)discard;gl_FragColor=vec4(mix(a.rgb*c,vec3(.19,.19,.28),fog),1.);}`);
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const eye=gl.getUniformLocation(prog,'eye'),rot=gl.getUniformLocation(prog,'rot'),atlas=document.createElement('canvas'),C=atlas.getContext('2d');atlas.width=atlas.height=2048;
let textures={},seed=412,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function tile(id,x,y,w,h,fn){C.save();C.translate(x,y);C.beginPath();C.rect(0,0,w,h);C.clip();fn(w,h);C.restore();textures[id]=[(x+1)/2048,(y+1)/2048,(w-2)/2048,(h-2)/2048]}
function rect(x,y,w,h,c){C.fillStyle=c;C.fillRect(x,y,w,h)}
function material(id,i,base){tile(id,i%8*256,Math.floor(i/8)*256,256,256,()=>{
rect(0,0,256,256,base);
if(id==='brick')for(let j=0;j<16;j++)for(let k=-1;k<6;k++){rect(k*51+(j%2)*25,j*16,50,15,'rgb('+(88+rand()*42)+',54,44)');rect(k*51+(j%2)*25,j*16,50,1,'#ffdfc330')}
if(id==='roof'||id==='wood')for(let n=0;n<256;n+=16){rect(n,0,2,256,'#0006');rect(n+2,0,1,256,'#fff2')}
if(id==='ceiling')for(let n=0;n<256;n+=128){rect(n,0,3,256,'#15162288');rect(0,n,256,3,'#15162288')}
if(id==='carpet')for(let n=0;n<190;n++){C.save();C.translate(rand()*256,rand()*256);C.rotate(rand()*6);rect(0,0,9,2,['#876754','#456087','#775773'][n%3]);C.restore()}
if(id==='tree'){C.clearRect(0,0,256,256);rect(125,40,7,216,'#0b0c13');for(let n=0;n<360;n++){let y=rand()*228;C.fillStyle=n%2?'#111720':'#121923';C.beginPath();C.moveTo(128,y-18);C.lineTo(128+(rand()-.5)*y*1.12,y+32);C.lineTo(128,y+20);C.fill()}}
if(id==='sky'){let grad=C.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#080b1a');grad.addColorStop(.67,'#393858');grad.addColorStop(1,'#796173');rect(0,0,256,256,grad)}
if(id!=='white'&&id!=='tree'){let a=C.getImageData(0,0,256,256);for(let k=0;k<a.data.length;k+=4){let r=(rand()-.5)*(id==='sky'?5:id==='road'?38:26);for(let j=0;j<3;j++)a.data[k+j]+=r}C.putImageData(a,0,0)}
})}
function materials(){
 ['white','brick','road','roof','wood','carpet','ceiling','tree','sky','concrete'].forEach((m,i)=>material(m,i,['#fff','#392628','#545461','#263958','#714432','#262948','#ccc6b6','#222','#111','#a29989'][i]));
 let labels=[['///  FRIDAY NIGHT VIDEO','#ffdb60','#193e97'],['Saturday Night','#ff806b','#30101c'],['K A R A O K E','#ff8876','#290d17'],['NEW RELEASES','#fff6cb','#164586'],['ACTION','#ffda58','#133c73'],['COMEDY','#ffda58','#133c73'],['AFTER DARK','#ffda58','#133c73'],['OPEN','#ff564a','#180f23'],['RETURNS','#152234','#ffd05a'],['STAFF PICKS','#fff4c2','#143a7d'],['VHS  •  $3.50','#ffc44c','#261a14'],['BE KIND   REWIND','#183a78','#ffd358']];
 labels.forEach(([txt,fg,bg],i)=>tile('s'+i,i%4*512,512+Math.floor(i/4)*96,512,96,()=>{rect(0,0,512,96,bg);C.font=i===1?'italic bold 76px Georgia':'italic 700 70px Arial';C.textAlign='center';C.textBaseline='middle';C.fillStyle=fg;C.shadowColor=fg;C.shadowBlur=i===1||i===2||i===7?12:4;C.fillText(txt,256,51,480)}))
}
function cover(i,img){tile('m'+i,i%16*128,816+Math.floor(i/16)*192,128,192,()=>{if(img)C.drawImage(img,0,0,128,192);else{rect(0,0,128,192,'#222842');C.fillStyle='white';C.font='18px Arial';C.fillText(movies[i][1],4,88,120)}})}
let mesh=[],groups=[],lights=[],halos=[];
const white=[1,1,1],navy=[.054,.085,.17],iron=[.086,.084,.106],amber=[1,.65,.3],warm=[1,.87,.66],red=[1,.13,.055];
function mul(a,k){return a.map(x=>x*k)}
function shade(x,y,z,c){
 let s=z<0&&x>-11.5&&x<1.5?[.34,.35,.39]:[.21,.215,.32];
 for(let l of lights){let d=((x-l[0])**2+(y-l[1])**2+(z-l[2])**2)/l[3];if(d<1){let a=(1-d)**2;for(let j=0;j<3;j++)s[j]+=a*l[4][j]}}
 if(y<.02&&z>1.7){
 let streak=.25+.75*rand(),strength=Math.exp(-.29*(z-1.7))*streak;
 let glow=(a,w)=>strength*Math.exp(-Math.pow((x-a)/w,2));
 let b=glow(-5,3),a=glow(7,1.75),e=glow(10.8,.78);
 s[0]+=a*1.35+b*.34+e*.88;s[1]+=a*.23+b*.33+e*.52;s[2]+=a*.15+b*.66+e*.15;
 if(Math.abs(x+9)<1.23&&z<6.28)s=mul(s,.32)
 }
 if(y<.02&&z<0){let dx=Math.min(...[-9,-5,-1].map(a=>Math.abs(a-x)));if(dx<1.75)s=mul(s,1-.65*Math.exp(-Math.pow((z+5)/.7,2))-.45*Math.exp(-Math.pow((z+11.6)/.7,2)))}
 return c.map((v,i)=>v*s[i])
}
function lit(x,y,z,r,c,glow){lights.push([x,y,z,r*r,c]);if(glow)halos.push([x,y,z,glow,c])}
function quad(a,b,d,tex,c=white,u=1,v=1,grid=0){
 let tile=textures[tex],nx=grid?Math.ceil(Math.hypot(...b)/grid):1,ny=grid?Math.ceil(Math.hypot(...d)/grid):1;
 function point(i,j){let f=i/nx,h=j/ny,x=a[0]+b[0]*f+d[0]*h,y=a[1]+b[1]*f+d[1]*h,z=a[2]+b[2]*f+d[2]*h;mesh.push(x,y,z,...(grid?shade(x,y,z,c):c),f*u,h*v,...tile)}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){point(i,j);point(i+1,j);point(i+1,j+1);point(i,j);point(i+1,j+1);point(i,j+1)}
}
function face(x,y,z,w,h,t,c=white,g=0,u=1,v=1){quad([x-w/2,y+h/2,z],[w,0,0],[0,-h,0],t,c,u,v,g)}
function side(x,y,z,w,h,t,c=white,g=0,u=1,v=1){quad([x,y+h/2,z-w/2],[0,0,w],[0,-h,0],t,c,u,v,g)}
function floor(x,y,z,w,d,t,c=white,g=0,u=1,v=1){quad([x-w/2,y,z-d/2],[w,0,0],[0,0,d],t,c,u,v,g)}
function box(x,y,z,w,h,d,c,t='white'){
 face(x,y,z+d/2,w,h,t,c);face(x,y,z-d/2,w,h,t,mul(c,.79));side(x-w/2,y,z,d,h,t,mul(c,.64));side(x+w/2,y,z,d,h,t,mul(c,.77));floor(x,y+h/2,z,w,d,t,mul(c,1.18));floor(x,y-h/2,z,w,d,t,mul(c,.43))
}
function batch(zone){let a=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);groups.push([a,mesh.length/12,zone]);mesh=[]}
let racks=[-9,-5,-1],stock=[[7,15,18,2,30,13,29,32,25,38,0,39],[5,11,12,4,21,22,28,34,35,9,10,31],[6,36,37,24,33,14,27,26,17,3,1,20]];
function pick(r,n){
 if(n<12)return stock[r][n];
 if(n<24)return [[1,20,38,10,36,14,19,9,0,15,7,18],[8,16,19,27,26,20,4,12,5,31,9,11],[2,25,18,32,23,15,38,36,37,33,14,24]][r][n-12];
 return ((n-24)*7+r*9)%40
}
function shelf(x,z,id){
 box(x,.96,z,3.04,1.92,.44,navy);box(x,1.94,z+.04,3.12,.13,.62,[.1,.22,.39]);
 face(x,1.81,z+.228,1.67,.23,'s'+id);
 for(let row=0;row<4;row++){
 let y=1.498-row*.389;
 box(x,y-.184,z+.32,3.03,.045,.32,[.115,.21,.39]);face(x,y-.18,z+.484,3,.016,'white',[.83,.57,.14]);
 for(let j=0;j<12;j++){
 let xx=x+(j-5.5)*.243,k=id>=4&&id<=6?pick(id-4,j+row*12):(j+row*12+id*3)%40;
 box(xx,y,z+.286,.225,.337,.09,iron);face(xx,y,z+.334,.213,.324,'m'+k,mul(white,.98-row*.075));
 }}
}
function build(){
 for(let x of racks)for(let z of [-2.5,-7.6,-10.4])lit(x,2.94,z,4.7,[1.02,1.02,1]);
 lit(-5,1.6,.22,4,[.92,.85,.57]);lit(-9,1,.3,3,[.64,.61,.37]);lit(-2,1,.3,3,[.54,.61,.82]);lit(7,2.7,.42,4.5,[1.55,.47,.12],.74);lit(10.8,5.8,3,8,[1.4,.81,.27],1.45);lit(3.4,2.3,.4,3,amber,.57);lit(-10.9,3,1,4,amber,.63);
 for(let x of [-10,-7,-4,-1])lit(x,3.5,.46,2.8,[.25,.36,.8],.85);
 floor(0,-.12,9,65,50,'road',white,.53,19,16);floor(0,0,.85,28,1.84,'concrete',white,.48,14,1);face(0,-.06,1.77,28,.12,'concrete',white,1,15,1);
 for(let i=-4;i<=4;i++)floor(i*3,-.091,4.26,.088,4.5,'white',[.56,.52,.43],.85);
 for(let z of [10.3,10.5])floor(0,-.106,z,50,.05,'white',[.42,.28,.12]);
 for(let i=0;i<4;i++){let a=i*Math.PI/2;quad([-45*Math.cos(a)-45*Math.sin(a),43,45*Math.sin(a)-45*Math.cos(a)],[90*Math.cos(a),0,-90*Math.sin(a)],[0,-56,0],'sky',[1.15,1.11,1.42])}
 for(let i=0;i<88;i++){let x=rand()*58-29,z=i<46?-14-rand()*5:i<64?20+rand()*5:rand()*34-14;if(i>=64)x=(i%2?1:-1)*(15+rand()*8);let h=5+rand()*9;face(x,h/2-.4,z,h*.61,h,'tree');side(x,h/2-.4,z,h*.61,h,'tree')}
 for(let x of [-14,2,16]){box(x,4,-3,.22,8,.22,iron,'wood');box(x,7.7,-3,2.5,.14,.18,iron);for(let h of [7.6,7.9,7.1])for(let i=0;i<12;i++){let y=j=>h-.8*Math.sin(Math.PI*j/12);quad([x+i*16/12,y(i),-3],[16/12,y(i+1)-y(i),0],[0,-.032,0],'white',[.04,.04,.05])}}
 box(11.7,2.96,3,.15,6,.15,iron);box(11.22,6,3,1.12,.1,.14,iron);box(10.8,5.88,3,.6,.16,.41,warm);
 // Open storefront and brick bar
 for(let x of [-11.5,1.5])side(x,1.7,-6,12,3.4,'brick',white,.7,5,2);
 for(let x of [-8.675,-1.325]){
 face(x,.36,0,5.65,.72,'brick',white,.4,3,.48);
 face(x,2.68,0,5.65,.76,'wood',white,.6,4,1);
 for(let j=-2;j<=2;j++)box(x+j*1.4,1.52,0,.068,1.7,.11,iron);
 for(let y of [.72,2.32])box(x,y,0,5.64,.085,.11,iron);
 }
 for(let x of [-5.87,-4.13])box(x,1.2,0,.12,2.4,.17,iron);
 face(-5,2.69,0,1.8,.7,'roof');face(-5,2.55,.03,1.16,.33,'s7');
 quad([-11.7,4.55,-.34],[13.4,0,0],[0,-1.67,1.04],'roof',white,.0+7,1,.45);
 box(-5,3.67,.55,10.3,1.03,.24,navy);face(-5,3.68,.68,10.22,.92,'s0',[1.2,1.2,1.2]);
 for(let [x,k] of [[-10.45,0],[-7.92,1],[-2.66,6],[-.45,7]])face(x,1.37,.085,.83,1.18,'m'+k,[.79,.76,.68]);
 face(7,3.28,0,9,6.56,'brick',white,.45,4,4);for(let x of [2.5,11.5])side(x,3.28,-5,10,6.56,'brick',white,1,5,4);
 for(let x of [4,7,10]){box(x,5.15,.06,1.45,1.77,.16,iron);face(x,5.15,.15,1.26,1.54,'white',x===10?[.57,.35,.17]:[.07,.056,.076]);box(x,5.15,.17,.07,1.55,.06,iron);box(x,5.15,.17,1.33,.069,.06,iron)}
 box(7,6.51,0,9.24,.24,.4,iron);face(7,3.76,.07,6,.82,'s1');face(7,3,.07,5.7,.68,'s2');
 box(7,1.15,.1,1.55,2.3,.18,[.58,.19,.14],'wood');box(7.55,1,.23,.08,.32,.09,amber);
 for(let x of [4.45,9.55]){box(x,1.42,.07,2.15,1.53,.16,iron);face(x,1.43,.166,2,1.38,'roof',[1.14,.49,.29]);box(x,2.47,.23,.52,.09,.45,amber)}
 box(10.77,.9,.56,.92,1.8,.77,navy);face(10.77,1,.96,.76,1.49,'s2');for(let i=0;i<7;i++)box(11.03,1.4-.1*i,1.01,.11,.052,.04,white);
 for(let x of [-10.9,-8.1,-5.76,-4.24,-2,1]){box(x,2.36,.28,.16,.08,.48,iron);box(x,2.314,.41,.17,.03,.19,warm)}
 for(let x of [-10.65,-8.35,-6.6,-3.45,-1.48,.68])box(x,1.58,.027,.034,1.65,.082,iron);
 box(-4.16,1.12,.04,.055,2.19,.06,amber);
 box(8.35,1.17,.055,.62,.84,.05,iron);face(8.35,1.17,.09,.57,.78,'m3');
 
 // Parked hatchback
 for(let x of [-9.84,-8.16])for(let z of [2.95,5.45]){
 for(let j=0;j<12;j++){let a=j*Math.PI/6,b=a+Math.PI/6;
 let u=x+(x< -9?-.25:.25);for(let r of [.336,.196]){
 let v=u+(r<.2?(x< -9?-.01:.01):0);
 for(let angle of [null,a,b])mesh.push(v,.215+(angle===null?0:r*Math.cos(angle)),z+(angle===null?0:r*Math.sin(angle)),...(r<.2?[.22,.22,.24]:[.029,.025,.034]),0,0,...textures.white)}
 }}
 box(-9,.53,4.1,1.96,.58,3.85,[.32,.31,.33]);box(-9,1.04,4.33,1.78,.58,2.12,[.095,.11,.15]);box(-9,1.07,4.31,1.81,.56,.08,iron);box(-9,1.37,4.33,1.84,.09,2.24,[.32,.31,.35]);box(-9,.28,6.04,1.99,.14,.13,iron);
 for(let x of [-9.82,-8.18]){for(let z of [2.95,5.45])box(x,.17,z,.4,.57,.61,[.036,.03,.044]);box(x,.62,6.05,.34,.19,.08,[.54,.059,.039])}face(-9,.59,6.06,.5,.22,'white',[.62,.56,.41]);
 batch(0);
 floor(-5,.003,-6,13,12,'carpet',white,.5,8,8);floor(-5,3.22,-6,13,12,'ceiling',white,.55,9,8);
 face(-5,1.61,-12,13,3.22,'concrete',white,.6,8,2);
 for(let h of [2.32,2.79]){face(-5,h,-11.96,13,h<2.5?.4:.1,'white',h<2.5?navy:amber);for(let x of [-11.47,1.47])side(x,h,-6,12,h<2.5?.4:.1,'white',h<2.5?navy:amber)}
 face(-5,2.49,-11.89,4.17,.59,'s3');
 for(let x of racks){for(let z of [-2.5,-7.6,-10.4]){box(x,3.13,z,1.91,.1,.49,[.37,.38,.4]);for(let dz of [-.12,.12])floor(x,3.067,z+dz,1.78,.085,'white',[1,1,.89])}
 shelf(x,-5,4+racks.indexOf(x));shelf(x,-11.57,9);
 for(let j=0;j<5;j++)face(x+(j-2)*.54,1.17,-5.23,.48,.73,'m'+(j+8*racks.indexOf(x)));
 }
 for(let i=0;i<12;i++)for(let x of [-11.44,1.44])side(x,1.42,-.72-i*.97,.76,1.17,'m'+(i+(x>0?12:0)),[.76,.71,.69]);
 box(.58,.51,-1.44,1.51,1.02,2.35,white,'wood');box(.58,1.06,-1.44,1.69,.11,2.47,[.56,.39,.26]);
 box(.55,1.42,-1.72,.77,.62,.62,iron);side(.15,1.43,-1.72,.51,.45,'white',[.25,.38,.84]);side(-.19,.65,-1.46,1.49,.31,'s8');
 for(let x of [-9,-1])face(x,2.5,-11.91,2.65,.48,x===-9?'s9':'s11');
 batch(1);
}
let loaded=0;materials();buildWhenReady();
function buildWhenReady(){covers.forEach((url,i)=>{let img=new Image();img.onload=()=>done(img);img.onerror=()=>done(null);function done(a){cover(i,a);if(++loaded===covers.length){gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);build();$('err').textContent='';requestAnimationFrame(frame)}}img.src=url})}
const attr=['pos','col','uv','tile'].map(k=>gl.getAttribLocation(prog,k));attr.forEach(i=>gl.enableVertexAttribArray(i));
function draw(){
 gl.clearColor(.125,.135,.22,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(eye,X,Y,Z);gl.uniform4f(rot,Math.cos(A),Math.sin(A),Math.cos(P),Math.sin(P));
 for(let [a,n,id] of groups){gl.bindBuffer(gl.ARRAY_BUFFER,a);[3,3,2,4].forEach((s,i)=>gl.vertexAttribPointer(attr[i],s,gl.FLOAT,false,48,[0,12,24,32][i]));gl.drawArrays(gl.TRIANGLES,0,n)}
}
