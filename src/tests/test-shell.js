// Fake TV with no network, localStorage or sessionStorage. Late arrivals must
// never swap the active document back to an old room.
const fs=require('fs'),vm=require('vm'),assert=require('assert')
const source=fs.readFileSync(__dirname+'/../loader/shell.html','utf8').split('<script>')[1].split('</script>')[0]
let pack={version:'0.9.0',id:'test',venues:{}}
for(const name of ['video','street','karaoke'])pack.venues[name]={html:name,version:'6',hash:'0123456789'}
let frames=[],panel={hidden:true},timers=new Map(),num=0
let events={}
const env={window:{addEventListener(k,fn){events[k]=fn}},location:{hash:''},
 setTimeout(fn,t){if(!t){fn();return}timers.set(++num,fn);return num},clearTimeout(n){timers.delete(n)},
 document:{getElementById:()=>panel,body:{insertBefore(){}},createElement(){
 let f={focus(){},remove(){this.removed=true},contentWindow:{addEventListener(n,fn){this.key=fn},document:{open(){},write(s){f.html=s},close(){}}}}
 frames.push(f);return f
 }}}
vm.runInNewContext(source.replace('__PACKAGE__',JSON.stringify(pack)),env)
let current=()=>frames[frames.length-1]
const first=current()
assert.equal(first.html,'street')
let disposed=0
first.contentWindow.pellDispose=()=>disposed++
events.pagehide({persisted:true})
assert.equal(disposed,0)
first.contentDocument={activeElement:{tagName:'INPUT'}}
for(let i=0;i<3;i++)first.contentWindow.key({keyCode:73})
assert(panel.hidden)
for(const name of ['video','street','karaoke','street','video']){
 const old=current()
 old.contentWindow.PellHost.go(name)
 assert(old.removed);assert.equal(disposed,1)
 first.contentWindow.PellHost.go('karaoke')
 assert.equal(current().html,name)
 current().contentWindow.PellHost.ready(name,'6')
 assert.equal(timers.size,0)
}
current().contentWindow.pellStats=()=> '12 fps   83 ms'
for(let i=0;i<3;i++)current().contentWindow.key({keyCode:73,preventDefault(){},stopImmediatePropagation(){}})
assert(panel.textContent.includes('12 fps'))
panel.hidden=true
current().contentWindow.PellHost.go('prototype')
assert.equal(current().html,'video')
current().contentWindow.PellHost.ready('video','5')
assert(!panel.hidden&&panel.textContent.includes('Could not open'))
console.log('TV package passed offline switching, stale frame, retry and version mismatch checks')
