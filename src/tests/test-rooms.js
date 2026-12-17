const assert=require('assert'), fs=require('fs'), vm=require('vm')
function element(){
 return {style:{},classList:{add(){},remove(){},toggle(){}},firstChild:{},setAttribute(){},appendChild(){},addEventListener(){},getContext(){return {}},querySelector:element}
}
const env={document:{createElement:element},requestAnimationFrame(){},setInterval(){},clearTimeout(){},setTimeout(){}}
vm.runInNewContext(fs.readFileSync(__dirname+'/../scenes/room.js','utf8'),env)
for(const [scene,n] of [[0,2],[1,9],[2,7]]){
 let selected=[],backs=0
 const view=env.roomView(element(),scene,'test',Array.from({length:n},(_,i)=>[(i*5)%n*150,i*70,'title','sub']),0,i=>selected.push(i),()=>backs++,()=>{},{fitted:true})
 for(const arrow of [39,37]){
   selected=[]
   for(let i=0;i<n;i++){view.key(13);view.key(arrow)}
   assert.equal(new Set(selected).size,n)
   view.key(13);assert.equal(selected[n],0)
 }
 view.key(10009);assert.equal(backs,1)
 view.active(false);assert.equal(view.key(13),false)
}
console.log('All three rooms cycle in both directions and support Samsung Back')
