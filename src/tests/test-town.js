// Build real scene meshes without a display. Check both GPU submissions,
 // including capacity of the reusable animation buffer.
const fs=require('fs'),vm=require('vm'),assert=require('assert')
let batches=[],draws=[]
const noop=()=>{}
const gl=new Proxy({
 getShaderParameter:()=>true,getProgramParameter:()=>true,
 bufferData(_,vertices){assert(vertices.every(Number.isFinite));batches.push(vertices.length)},
 drawArrays(_,start,n){draws.push(n*12)}
},{get:(o,k)=>o[k]||noop})
const ctx=new Proxy({getImageData:()=>({data:[]}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
const env={document:{createElement:()=>({getContext:()=>ctx})},__ART__:[]}
vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/town.js','utf8'),env)
for(let scene=0;scene<3;scene++){
 batches=[];draws=[]
 const cv={style:{},getContext:()=>gl}
 const frame=env.neighbourhood(cv,scene)
 for(let t of [2,11,20])frame(t,0,[[651]],noop,.3)
 assert.equal(cv.style.visibility,'visible')
 assert.equal(draws.length,6)
 assert(batches[0]>0)
 for(let i=0;i<3;i++){
  assert.equal(draws[2*i],batches[0])
  assert.equal(draws[2*i+1],batches[i+1])
 }
 assert(batches.slice(1).every(n=>n>0))
}
assert.equal(env.neighbourhood({getContext:()=>null},0),null)
console.log('Street, store and karaoke geometry and fallback checks passed')
