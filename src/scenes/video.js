var foyer=$('foyer'),atDoor=true;
var persistClock=typeof UI==='object'&&UI.mountClock?UI.mountClock(document.body):null;
function updateClockState(){
 if(!persistClock)return;
 persistClock.hide(!!(atDoor||P||trailerView||demoOn||rewinding));
 persistClock.dim(!!(modal||osk));
}
function syncWorldVisuals(){
 if(typeof videoRoom==='object'&&videoRoom){
  if(videoRoom.refresh)videoRoom.refresh();
  if(videoRoom.paint)videoRoom.paint();
 }
 if(typeof updateLighting==='function')updateLighting();
 storeMusic();
 if(persistClock&&persistClock.update)persistClock.update();
}
function cutView(fn,instant){
 if(!instant&&typeof UI==='object'&&UI.cut)UI.cut(fn);
 else fn();
}
// The shelf close-up stays composited over the catalogue for one short
// dissolve. Stop WebGL first. No framebuffer copies or extra render targets.
// Measure only at the boundary. Both tape rows remain laid out behind
// the foyer. Offset metrics ignore the focused box's raised cover.
function rackAim(i,entering){
 if(entering&&i===1){
  if(aisle!=='new')selectAisle('new');
  $('shelf0').scrollLeft=$('shelf1').scrollLeft=0;
  loadVisibleCovers();
 }
 if(!isTV()||!shelfState.faces||shelfState.nRows!==2)return null;
 var a=$('shelf0'),b=$('shelf1');
 var first=a.querySelector('.tape'),second=b.querySelector('.tape');
 if(!first||!second||!first.nextElementSibling)return null;
 var frame=foyer.getBoundingClientRect(),upper=a.getBoundingClientRect(),lower=b.getBoundingClientRect();
 var px=(first.nextElementSibling.offsetLeft-first.offsetLeft)/frame.width;
 var py=(lower.top+second.offsetTop-upper.top-first.offsetTop)/frame.height;
 if(!(px>.04&&px<.14&&py>.16&&py<.38))return null;
 var left=(upper.left-frame.left+first.offsetLeft+first.offsetWidth/2-a.scrollLeft)/frame.width;
 if(left<0)left+=Math.ceil(-left/px)*px;
 var top=(upper.top-frame.top+first.offsetTop+first.offsetHeight/2)/frame.height;
 // Reuse only decoded images. Keep remote artwork out of the WebGL atlas.
 // Each row scrolls independently, so find its own first visible case.
 var covers=[];
 if(!shelfState.blind)[a,b].forEach(function(row,r){
  var offset=row.getBoundingClientRect().left-frame.left-row.scrollLeft;
  var start=Math.max(0,Math.floor(row.scrollLeft/(px*frame.width)));
  for(var j=start;j<row.children.length&&j<start+14;j++){
   var el=row.children[j],cx=(offset+el.offsetLeft+el.offsetWidth/2)/frame.width;
   if(cx<0||cx>1||el.getAttribute('data-blind'))continue;
   var img=el.querySelector('.cover img');
   if(img&&img.complete&&img.naturalWidth)covers.push({img:img,x:cx,y:top+py*r});
  }
 });
 return {left:left,top:top,px:px,py:py,covers:covers,w:first.offsetWidth/frame.width,h:first.offsetHeight/frame.height};

}
var rememberedTape=null,rackTimer=0;
function endRackCut(){
 clearTimeout(rackTimer);
 foyer.classList.remove('rack-out','rack-in');
 foyer.hidden=!atDoor;
}
function rackCut(go,opening){
 endRackCut();
 go();
 if(isCalm()||window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 foyer.hidden=false;
 if(!opening)videoRoom.pullBack();
 foyer.classList.add(opening?'rack-out':'rack-in');
 rackTimer=setTimeout(endRackCut,245);
}
function enterAisle(key,instant){
 if(key==='cw'&&!aisleList('cw').length){
  toast(account?'Nothing in progress yet — showing New Releases.':'Sign in at the front desk to see Continue Watching.',3500);
  key='new';
 }
 var wasDoor=atDoor;
 function go(){
  atDoor=false;foyer.hidden=true;videoRoom.active(false);
  if(key&&aisle!==key)selectAisle(key);
  var r=rowKinds.indexOf('shelf');
  if(r>=0){
   focus={r:r,c:0};
   if(!key&&rememberedTape&&rememberedTape.aisle===aisle){
    rows.some(function(row,i){
     if(rowKinds[i]!=='shelf')return false;
     return Array.prototype.some.call(row,function(el,j){
      if(el.getAttribute('data-id')!==rememberedTape.id)return false;
      focus={r:i,c:j};return true;
     });
    });
   }
   applyFocus(true);
  }
  if(typeof updateHumLevel==='function')updateHumLevel();
  updateClockState();
 }
 if(wasDoor&&!instant&&(!key||key==='new'))rackCut(go,true);
 else cutView(go,instant||!wasDoor);
}
function lobby(instant){
 var wasDoor=atDoor;
 if(!wasDoor&&rowKinds[focus.r]==='shelf'){
  var tape=rows[focus.r][focus.c];
  if(tape)rememberedTape={aisle:aisle,id:tape.getAttribute('data-id')};
 }
 function go(){
  atDoor=true;
  foyer.hidden=false;videoRoom.active(true);
  if(typeof updateHumLevel==='function')updateHumLevel();
  updateClockState();
 }
 if(!instant&&!wasDoor)rackCut(go,false);
 else {endRackCut();go()}
}
function roomAction(i){
 if(modal||P||osk||trailerView)return;
 audioReady();sfx('press');
 if(i===9){
  var held=aisleList('hold').length?'hold':aisleList('lib').length?'lib':null;
  if(held)enterAisle(held);else toast('Put a tape on hold and we’ll keep it here.',3200)
 }
 if(i===0)enterAisle();
 if(i===1)enterAisle('new');
 if(i===2)enterAisle('cw');
 if(i===3)searchPanel();
 if(i===4)frontDesk(0);
 if(i===5){if(WORLD.odd('away')){sfx('bell');if(typeof SCORE==='object'&&SCORE.cue)SCORE.cue('radio');toast('You ring the bell on the counter. Nobody comes. The radio in the back keeps playing.',5000);return}clerk()}
 if(i===6)rewindPanel();
 if(i===8){if(WORLD.odd('tape'))toast('One tape in the slot has no label and no case. It isn’t one of ours.',5000);returns()}
 if(i===7)FSN.go('street')
}
var videoRoom=roomView(foyer,1,function(){return prefs.storeName||'Friday Night Video'},[
 {at:[350,573],flat:[377,584],title:'Browse the shelves',sub:'',pin:'Shelves'},
 {at:[860,410],flat:[930,451],title:'New releases',sub:'See what just came in',pin:'New releases'},
 {at:[1380,312],flat:[1442,290],title:'Continue watching',sub:function(){var a=aisleList('cw');return a.length?'Next tape  ·  '+a[0].name:'Your unfinished tapes turn up here'},pin:'Continue'},
 {at:[1760,529],flat:[1493,561],title:'Find a title',sub:'Search the catalogue and your add-ons',pin:'Search'},
 {at:[1630,687],flat:[1636,733],title:'Front desk',sub:'Stremio sign-in, add-ons and settings',pin:'Front desk'},
 {at:[1400,510],flat:[1246,682],title:'Ask the clerk',sub:function(){if(WORLD.district().cat)return 'Pepper is asleep by the heater.';if(WORLD.odd('away'))return 'Nobody at the counter. A radio\u2019s playing in the back.';return activeClerk()==='day'?"Dave's on the desk · A recommendation for tonight":"Gus is on the late shift · A recommendation for tonight"},pin:'The clerk'},
 {at:[655,667],flat:[768,809],title:'Rewind Night',sub:function(){return rewindY?'Set to '+rewindY+'  ·  Choose another year':'Pick a year and restock the shop'},pin:'Rewind Night'},
 {at:[164,804],flat:[154,853],title:'Back outside',sub:'The Strip, and the karaoke bar next door',pin:'Door',exit:true},
 {at:[1375,762],flat:[1108,841],title:'Return slot',sub:function(){return WORLD.odd('tape')?'There’s a tape in the slot you don’t remember renting':'Look through the tapes you’ve watched'},pin:'Returns'},
 {at:[1252,548],flat:[1028,602],title:'Reservations',sub:function(){var count=aisleList('hold').length;return count?count+' on hold':aisleList('lib').length?'Your library':'No tapes waiting'},pin:'Holds'}
],0,roomAction,function(){FSN.go('street')},function(){sfx('tick')},{area:'The Strip',calm:isCalm,rackAim:rackAim,covered:function(){return !!(modal||osk||P||demoOn||trailerView)}});
// the strip's tape, heard through the wall; it stops for a film or a trailer
function storeMusic(){SCORE.set({scene:1,level:prefs.sound?(prefs.quiet?'quiet':'on'):'off',wet:/rain|storm|drizzle/.test(WORLD.weather()),hush:!!(P||trailerView)})}
setInterval(storeMusic,1000);storeMusic();
document.addEventListener('keydown',function(){SCORE.start()},true);
document.addEventListener('click',function(){SCORE.start()},true);
UI.screen();
updateClockState();
