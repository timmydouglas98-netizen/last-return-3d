// Build real scene meshes without a display. Check both GPU submissions,
// 2048x1024 atlas + texSubImage2D partial uploads, capacity of the reusable
// animation buffer, skybox & Pell Lake horizon bounds, halo colours, and WORLD.odd() props.
const fs=require('fs'),vm=require('vm'),assert=require('assert')
let latest
let batches=[],draws=[],staticMeshes=[],allocBytes=0,deletedShaders=0,fullUploads=0,subUploads=[],clearCol=null,videoPlaceholders=0,createdCanvases=[],atlasTiles=[],usedTiles=new Map()
function recordTiles(data){
 for(let i=0;i<data.length;i+=15){
  const x=Math.round(data[i+11]*2048-1),y=Math.round(data[i+12]*1024-1)
  const w=Math.round(data[i+13]*2048+2),h=Math.round(data[i+14]*1024+2)
  const k=`${x},${y},${w},${h}`
  if(!usedTiles.has(k))usedTiles.set(k,{x,y,w,h})
 }
}
const noop=()=>{}
const gl=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:()=>true,
 deleteShader(){deletedShaders++},
 clearColor(r,g,b,a){clearCol=[r,g,b,a]},
 texImage2D(){fullUploads++},
 texSubImage2D(_t,_l,x,y,_f,_ty,src){subUploads.push({x,y,w:src&&src.width,h:src&&src.height})},
 bufferData(_,data){
  if(typeof data==='number'){assert(data>0);allocBytes=data;return}
  assert(data.every(Number.isFinite))
  recordTiles(data)
  batches.push(data.length)
  staticMeshes.push(data)
 },
 bufferSubData(_,offset,data){
  latest=data
  assert.equal(offset,0)
  assert(data.byteLength+6*15*4<allocBytes)
  assert(data.every(Number.isFinite))
  recordTiles(data)
  batches.push(data.length)
 },
 drawArrays(_,start,n){draws.push(n*15)}
},{get:(o,k)=>o[k]||noop})
let ctxDepth=0,tileOrigin=[0,0],tileBox=[0,0,0,0]
const ctx=new Proxy({
 save(){ctxDepth++},
 restore(){ctxDepth=Math.max(0,ctxDepth-1)},
 translate(x,y){if(ctxDepth===1)tileOrigin=[x,y]},
 rect(x,y,w,h){if(ctxDepth===1)tileBox=[x,y,w,h]},
 clip(){
  if(ctxDepth===1)atlasTiles.push({x:tileOrigin[0]+tileBox[0],y:tileOrigin[1]+tileBox[1],w:tileBox[2],h:tileBox[3]})
 },
 getImageData:()=>({data:[]}),
 createLinearGradient:()=>({addColorStop:noop}),
 fillText(txt){if(txt==='VIDEO')videoPlaceholders++},
 drawImage:noop
},{get:(o,k)=>o[k]||noop})
let activeOdd=null
const env={
 document:{createElement:()=>{const c={width:0,height:0,getContext:()=>ctx};createdCanvases.push(c);return c}},
 localStorage:{getItem:()=>null},
 WORLD:{odd:k=>k===activeOdd,season:()=>'winter'},
 __MODELS__:JSON.parse(require('child_process').execFileSync('python3',[__dirname+'/../pack_models.py'],{encoding:'utf8'})),
 __ART__:[]
}
vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/town.js','utf8'),env)
const pins=[{x:700},{x:1465},{x:1800}]
for(let scene=0;scene<3;scene++){
 batches=[];draws=[];staticMeshes=[];allocBytes=0;deletedShaders=0;fullUploads=0;subUploads=[];clearCol=null;videoPlaceholders=0;createdCanvases=[];activeOdd=null;atlasTiles=[];usedTiles=new Map();ctxDepth=0
 const haloColors=new Set()
 const cv={style:{},getContext:()=>gl}
 const frame=env.neighbourhood(cv,scene)
 assert.equal(deletedShaders,2)
 assert(allocBytes>0)
 // Verify halved 2048x1024 atlas and skipped VIDEO cover placeholders in Bar (scene === 2)
 assert.equal(createdCanvases[0].width,2048)
 assert.equal(createdCanvases[0].height,1024)
 assert.equal(fullUploads,1)
 assert.equal(videoPlaceholders,scene===2?0:16)
 for(let mood of ['night|fog','day|clear','sunset|rain'])frame.mood(...mood.split('|'))
 if(scene===0){
  // Sky updates should use texSubImage2D on (0,256,256,256), not full texImage2D
  assert.equal(fullUploads,1)
  assert.equal(subUploads.length,3)
  assert(subUploads.every(u=>u.x===0&&u.y===256&&u.w===256&&u.h===256))
 }
 const staticCount=batches.length
 assert.equal(staticCount,scene?1:5)
 const times=[2,11,20]
 for(let i=0;i<3;i++)frame(times[i],i,pins,(_u,_v,_w,_h,c)=>haloColors.add(c),i===2?0:.3)
 assert.equal(cv.style.visibility,'visible')
 assert.equal(draws.length,6)
 assert(batches[0]>0)
 for(let i=0;i<3;i++){
  assert.equal(draws[2*i],batches[0])
  assert.equal(draws[2*i+1],batches[i+staticCount])
 }
 assert(batches.slice(1).every(n=>n>0))
 if(scene>0){
  // Indoors uses deep neutral dark clearColor [.05, .06, .09] instead of sunset pink
  assert.deepEqual(clearCol,[.05,.06,.09,1])
 }
 if(scene===0){
  // During rain the traffic, reflected light and smoke share the two
  // existing batches. Neither the weather nor the camera uploads a new atlas.
  let positions=[],before=draws.length
  gl.uniform3f=(_,x,y,z)=>positions.push([x,y,z])
  for(let t of [10,11,12])frame(t,0,pins,noop,0,true)
  assert.equal(draws.length-before,6)
  assert.equal(fullUploads,1)
  assert(positions[2][2]<positions[0][2]&&positions[2][2]>16.5)
  gl.uniform3f=noop
  // A change of position must not allocate a new atlas or draw other sets.
  for(let view=0;view<17;view++)for(let tier of [0,2]){
   let m={tier},n=draws.length
   frame(11,0,pins,noop,0,true,null,view,m)
   assert.equal(draws.length,n+2)
   assert.equal(draws[n],staticMeshes[view===2?1:view===6?2:view===5||view===16?3:view>=9&&view<=11?4:0].length)
   assert(!m.overflow);assert(m.vertices>0&&m.vertices<80000)
   assert.equal(fullUploads,1)
  }
  // Winter, service vehicles and scheduled visitors must fit the moving buffer.
  let worst=0
  for(let [h,m,s,v] of [[4,30,21,0],[15,42,12,0],[19,40,16,0],[21,39,9,0],[23,45,16,0],[18,0,4,0],[13,10,9,7],[10,0,8,2]]){
   env.Date=class extends Date{constructor(){super(2026,11,18,h,m,s)}}
   let stats={tier:0}
   frame(12,0,pins,noop,0,true,null,v,stats)
   assert(!stats.overflow&&stats.vertices<80000)
   worst=Math.max(worst,stats.vertices)
  }
  // The scheduled service can overlap any selected foreground, even on a low tier.
  for(let view=0;view<17;view++)for(let tier of [0,2])for(let second of [18,27,31]){
   env.Date=class extends Date{constructor(){super(2026,11,18,19,15,second)}}
   const stats={tier},n=draws.length
   frame(50+second,0,pins,noop,0,true,null,view,stats)
   assert.equal(draws.length,n+2)
   assert(!stats.overflow&&stats.vertices<80000,'scheduled bus in view '+view)
   worst=Math.max(worst,stats.vertices)
  }
  // Do not bring the karaoke bar's window texture to the service station.
  const road=staticMeshes[1]
  for(let i=0;i<road.length;i+=15)assert(!(road[i+11]===1281/2048&&road[i+12]===1/1024))
  function renderAt(view,h,m,s,t=20,tier=0){
   env.Date=class extends Date{constructor(){super(2026,11,18,h,m,Math.floor(s),Math.round(s%1*1000))}}
   const stats={tier},n=draws.length
   frame(t,0,pins,noop,0,true,null,view,stats)
   assert(!stats.overflow&&stats.vertices<80000,'over budget at '+[view,h,m,s])
   assert.equal(draws.length,n+2)
   worst=Math.max(worst,stats.vertices)
   return frame.busActive()
  }
  function foreground(){
   const result=[]
   for(let i=0;i<latest.length;i+=15){
    const [x,y,z]=latest.subarray(i,i+3)
    if(x< -2.65&&x> -3.37&&z>13.14&&z<13.49&&y>5.055&&y<5.6)result.push(...latest.subarray(i,i+15))
   }
   return result
  }
  renderAt(13,18,12,10)
  const foliage=foreground()
  assert(foliage.length>1200)
  for(let i=0;i<24;i++){
   renderAt(13,18,15,i,20+i*.3,i%3)
   assert.deepEqual(foreground(),foliage)
  }
  // Scan a full traffic period for a moving vehicle shadow.
  for(let view of [2,11]){
   const samples=[]
   for(let i=0;i<144;i++){
    renderAt(view,20,2,i,i,2)
    for(let j=0;j<latest.length;j+=15){
     if(Math.abs(latest[j+3]+.046)<.00001&&Math.abs(latest[j+4]+.042)<.00001){
      samples.push(latest[j+(view===2?2:0)])
      break
     }
    }
   }
   assert(samples.length>8&&Math.max(...samples)-Math.min(...samples)>24)
  }
  const sounds=[]
  env.SCORE={cue:id=>sounds.push(id)}
  for(let second=0;second<48;second++){
   const stats={tier:0}
   env.Date=class extends Date{constructor(){super(2026,11,18,19,45,second)}}
   frame(100+second,0,pins,noop,0,true,null,7,stats)
   assert(!stats.overflow&&stats.vertices<80000,'bus performance '+second)
   assert.equal(frame.busActive(),second>=12&&second<46)
   worst=Math.max(worst,stats.vertices)
  }
  assert.deepEqual(sounds,['boots','arrival','brake','slide','fare','slide','depart'])
  sounds.length=0
  assert(renderAt(7,18,15,24))
  assert(renderAt(2,18,15,25)===false)
  assert(renderAt(7,18,15,26))
  assert(renderAt(8,18,15,28))
  assert(renderAt(7,18,15,29))
  assert(!renderAt(7,18,15,48))
  assert(!renderAt(7,23,15,24))
  assert(!renderAt(7,6,45,25))
  assert(!renderAt(7,13,0,24))
  assert.deepEqual(sounds,[])
  for(let minute of [0,15,30,45]){
   sounds.length=0
   for(let s=0;s<48;s++){
    const active=renderAt(7,18,minute,s,s)
    assert.equal(active,s>=12&&s<(minute===45?26:46))
   }
   assert.equal(sounds.includes('fare'),minute===0||minute===30)
   assert.equal(sounds.includes('slide'),minute!==45)
  }
  delete env.SCORE
  delete env.Date
  console.log("Largest scheduled sample",worst,"vertices")
  // Verify skybox vertices fall inside z_ndc <= 1.0 and cover y = -8..46,
  // and verify distant Pell Lake horizon/ridge geometry at z ~ -38
  const m=staticMeshes[0]
  let skyVerts=0,ridgeVerts=0,minY=Infinity,maxY=-Infinity
  const X=0,Y=2.15,Z=17.3,P=0.054,cp=Math.cos(P),sp=Math.sin(P)
  for(let i=0;i<m.length;i+=15){
   const vx=m[i],vy=m[i+1],vz=m[i+2]
   if(vz>=-39&&vz<=-37){
    ridgeVerts++
    const d=(Z-vz)*cp+(vy-Y)*sp
    const zNdc=(d*1.0073-0.8029)/d
    assert(zNdc>=-1.0&&zNdc<=1.0,'horizon vertex clipped: z_ndc='+zNdc+' d='+d)
   }
   if(m[i+3]<-1.5){
    skyVerts++
    if(vy<minY)minY=vy
    if(vy>maxY)maxY=vy
    for(const A of [0,0.02,-0.02]){
     const sa=Math.sin(A),ca=Math.cos(A)
     const px=vx-X,py=vy-Y,pz=vz-Z
     const z=px*sa-pz*ca,d=z*cp+py*sp
     if(d>0.4){
      const zNdc=(d*1.0073-0.8029)/d
      assert(zNdc>=-1.0&&zNdc<=1.0,'skybox vertex clipped: z_ndc='+zNdc+' d='+d)
     }
    }
   }
  }
  assert.equal(skyVerts,24)
  assert.equal(minY,-8)
  assert.equal(maxY,46)
  assert(ridgeVerts>0,'expected distant Pell Lake ridge/shoreline vertices near z=-38')
  // Verify true RGB halo colours from lit() (e.g. teal sign halo '58,124,135')
  assert(haloColors.has('58,124,135'),'expected teal sign halo colour, got: '+[...haloColors].join(' | '))
  // Verify WORLD.odd('phone') adds pulsing cyan payphone halo during ring cadence
  let cyanCallsNormal=0,cyanCallsRing=0
  frame(0.5,2,pins,(_u,_v,_w,_h,c)=>{if(c==='95,196,184')cyanCallsNormal++},0)
  activeOdd='phone'
  frame(0.5,2,pins,(_u,_v,_w,_h,c)=>{if(c==='95,196,184')cyanCallsRing++},0)
  activeOdd=null
  assert(cyanCallsRing>cyanCallsNormal,'expected extra pulsing cyan halo when WORLD.odd("phone") is active')
 }
 if(scene===1){
  let eyes=[]
  gl.uniform3f=(_,x,y,z)=>eyes.push([x,y,z])
  for(let rack of [0,1]){
   eyes=[]
   for(let zoom of [.1,.5,1])frame(2,rack,pins,noop,zoom)
   assert(eyes[0][2]>eyes[1][2]&&eyes[1][2]>eyes[2][2])
   assert(eyes[0][0]>eyes[1][0]&&eyes[1][0]>eyes[2][0])
   assert.equal(eyes[2][0],rack?-.52:-3.85)
   let aim={left:.092,top:.44,px:.073,py:.264},stretch
   gl.uniform1f=(_,v)=>stretch=v
   frame(2,rack,pins,noop,1,false,aim)
   let [x,y,z]=eyes[3],d=z-(rack?-4.42:-3.05)-.334
   for(let j of [0,1,11])for(let r of [0,1]){
    let u=.5+.58*((rack?-.52:-3.85)+(j-5.5)*.243-x)/d
    let v=.5-1.03111*stretch*(1.498-r*.389-y)/d
    assert(Math.abs(u-aim.left-aim.px*j)<.0001&&Math.abs(v-aim.top-aim.py*r)<.0001)
   }
   gl.uniform1f=noop
  }
  gl.uniform3f=noop
  const cases=Array.from({length:28},(_,i)=>({x:.046+(i%14)*.07,y:.44+Math.floor(i/14)*.264}))
  const dock={left:.046,top:.44,px:.07,py:.264,h:.19,w:.063,dock:true,cases}
  frame(12,1,pins,noop,1,false,dock,0,{tier:1})
  assert(dock.lens>0);assert.equal(fullUploads,1)
  frame.stock(Array.from({length:24},(_,i)=>({name:'Tape '+i,url:''})),noop)
  assert(subUploads.some(u=>u.x===1792&&u.w===240&&u.h===160))
  // Verify WORLD.odd('tape') renders the matte-black VHS cassette on the return counter
  let normalLen=0,tapeLen=0
  const origSub=gl.bufferSubData
  batches=[]
  activeOdd=null
  frame(2,0,pins,noop,0)
  normalLen=batches[batches.length-1]
  activeOdd='tape'
  frame(2,0,pins,noop,0)
  tapeLen=batches[batches.length-1]
  activeOdd=null
  assert(tapeLen>normalLen,'expected WORLD.odd("tape") to add VHS cassette geometry on return counter')
 }
 if(scene===2){
  const before=subUploads.length
  frame.loungeBoard([],[])
  assert.equal(subUploads.length,before)
  frame.loungeBoard(['Jo & Eli','Pat'],['Sam'])
  assert.deepEqual(subUploads.slice(before),[{x:1024,y:816,w:576,h:192}])
  frame.loungeBoard(['Jo & Eli','Pat'],['Sam'])
  assert.equal(subUploads.length,before+1,'unchanged singers should reuse the painted board')
  frame.loungeBoard([],[])
  assert.equal(subUploads.length,before+2)
  assert.equal(fullUploads,1)
  const meter={}
  for(let choice=0;choice<7;choice++){
   frame(12,choice,pins,noop,1,false,null,0,meter)
   assert(!meter.overflow&&meter.vertices<80000)
  }
  console.log('Karaoke room sample',meter.vertices,'vertices')
 }
 // Verify no rendered texture tile in this scene was overwritten by a different atlas tile
 for(const r of usedTiles.values()){
  assert(r.x>=0&&r.y>=0&&r.x+r.w<=2048&&r.y+r.h<=1024,`tile out of atlas bounds: ${JSON.stringify(r)}`)
  let lastIdx=-1
  for(let k=0;k<atlasTiles.length;k++){
   const t=atlasTiles[k]
   if(t.x===r.x&&t.y===r.y&&t.w===r.w&&t.h===r.h)lastIdx=k
  }
  assert(lastIdx>=0,`scene ${scene}: rendered tile not painted in atlas: ${JSON.stringify(r)}`)
  for(let k=lastIdx+1;k<atlasTiles.length;k++){
   const o=atlasTiles[k]
   const overlaps=r.x<o.x+o.w&&o.x<r.x+r.w&&r.y<o.y+o.h&&o.y<r.y+r.h
   assert(!overlaps,`scene ${scene}: rendered tile (${r.x},${r.y},${r.w},${r.h}) overwritten by (${o.x},${o.y},${o.w},${o.h})`)
  }
 }
 if(scene===0){
  // Confirm outdoor tree slot (1792,0,256,256) and clerk face slots remain intact
  assert(usedTiles.has('1792,0,256,256'),'expected street scene to render tree tile at (1792,0,256,256)')
  assert(usedTiles.has('1984,256,64,64')||usedTiles.has('1984,320,64,64'),'expected street scene to render clerk face tile at (1984,256..384)')
 }
}
assert.equal(env.neighbourhood({getContext:()=>null},0),null)
console.log('Street, store and karaoke geometry, 2048x1024 atlas, partial uploads, Pell Lake horizon, WORLD.odd props and fallback checks passed')
