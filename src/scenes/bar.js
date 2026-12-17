var barRoom;
function paintBar(){
 if(!barRoom){
  var coords=[[508,842],[1166,501],[1569,390],[262,482],[1577,764],[614,307],[137,765]];
  var points=SPOTS.map(function(s,i){return [coords[i][0],coords[i][1],s.t,s.id==='book'?'Choose from the binder or ask Rhonda for a song':s.s,['Songbook','Stage','Up next','Service bell','Phone requests','Regulars','Exit'][i]]});
  barRoom=roomView($('scBar'),2,prefs.barName,points,0,function(i){
    if(!$('modal').hidden||osk||SC!=='bar')return;
    audioReady();sfx('tap');spotAction(SPOTS[i].id)
  },function(){FSN.go('street')},function(){sfx('tick')},{fitted:true,calm:function(){return document.documentElement.classList.contains('calm')}});
 }
 barRoom.paint()
}
function showBar(){go('bar');paintBar();ambience('in');lastCall()}
function spotAction(id){
 if(id==='book'){sfx('flip');showBook()}
 else if(id==='stage'){if(queue.length)startNext();else say("Nobody's on the list, love. Pick something from the songbook first.")}
 else if(id==='board')openBoardList();
 else if(id==='bell'){sfx('bell');openDesk()}
 else if(id==='phone')openPhoneCard();
 else if(id==='wall')openWall();
 else if(id==='exit')FSN.go('street')
}
