var foyer=$('foyer'),atDoor=true;
function enterAisle(key){
 atDoor=false;foyer.hidden=true;videoRoom.active(false);
 if(key)selectAisle(key);
 var r=rowKinds.indexOf("shelf");
 if(r>=0){focus={r:r,c:0};applyFocus(true)}
}
function lobby(){
 atDoor=true;clearTimeout(tvTimer);clearTimeout(trailerTimer);$('tvFrame').innerHTML='';tvCurrent=null;
 foyer.hidden=false;videoRoom.active(true)
}
function roomAction(i){
 if(modal||P||osk||trailerView)return;
 audioReady();sfx('press');
 if(i===0)enterAisle();
 if(i===1)enterAisle('new');
 if(i===2)enterAisle('cw');
 if(i===3)searchPanel();
 if(i===4)frontDesk(0);
 if(i===5)clerk();
 if(i===6){enterAisle();rewindPanel()}
 if(i===8)returns();
 if(i===7)FSN.go('street')
}
var videoRoom=roomView(foyer,1,prefs.storeName||'Friday Night Video',[
 [377,584,'Browse the shelves',function(){return items.length+' titles in stock  /  Choose an aisle or pick up a tape'},'Shelves'],
 [930,451,'New releases','See what just came in','New releases'],
 [1442,290,'Continue watching',function(){var a=aisleList('cw');return a.length?'Next tape  /  '+a[0].name:'Your unfinished tapes appear here'},'Continue'],
 [1493,561,'Find a title','Search the catalogue and your add-ons','Search'],
 [1636,733,'Front desk','Stremio sign-in, add-ons and settings','Front desk'],
 [1246,682,'Ask the clerk','A recommendation for tonight','The clerk'],
 [768,809,'Rewind Night',function(){return rewindY?'Set to '+rewindY+'  /  Choose another year':'Pick a year and restock the shop'},'Rewind Night'],
 [154,853,'Back to the Strip','Head over to karaoke','Exit'],
 [1108,841,'Return slot','Look through the tapes you’ve watched','Returns']
],0,roomAction,function(){FSN.go('street')},function(){sfx('tick')},{calm:isCalm});
