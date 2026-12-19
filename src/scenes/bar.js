var barRoom;
function displayBoard(live){
 if(!live.boardDirty)return;
 live.loungeBoard(queue.slice(0,3).map(who),wall.slice(0,4).map(function(w){return w.who}));
 live.boardDirty=false;
}
function paintBar(){
 if(!barRoom){
  var at=[[521,572],[1224,500],[1652,357],[137,577],[1652,738],[1613,529],[182,818]],flat=[[508,842],[1166,501],[1569,390],[262,482],[1577,764],[614,307],[137,765]];
  var points=SPOTS.map(function(s,i){return {at:at[i],flat:flat[i],title:s.t,sub:s.id==='book'?'Choose from the binder, or ask Rhonda for a song':s.s,pin:['Songbook','Stage','Up next','Service bell','Phone requests','Regulars','Door'][i],exit:s.id==='exit'}});
  barRoom=roomView($('scBar'),2,function(){return prefs.barName},points,0,function(i){
    if(!$('modal').hidden||osk||SC!=='bar')return;
    audioReady();sfx('tap');spotAction(SPOTS[i].id)
  },function(){FSN.go('street')},function(){sfx('tick')},{fitted:true,displayBoard:displayBoard,area:'The Strip',covered:function(){return !$('modal').hidden||!!osk},calm:function(){return document.documentElement.classList.contains('calm')}});
 }
 barRoom.paint()
}
function showBar(){go('bar');paintBar();lastCall()}
function spotAction(id){
 if(id==='book'){sfx('flip');fadeThen(showBook)}
 else if(id==='stage'){if(queue.length)startNext();else if(typeof WORLD!=='undefined'&&WORLD.odd&&WORLD.odd('song'))say("Nobody's on the board, love — Marv’s taking requests on KPLK until midnight.",HOST,6500);else say("Nobody's on the list, love. Pick something from the songbook first.")}
 else if(id==='board')openBoardList();
 else if(id==='bell'){sfx('bell');openDesk()}
 else if(id==='phone')openPhoneCard();
 else if(id==='wall')openWall();
 else if(id==='exit')FSN.go('street')
}
// the strip's tape on the bar's own speakers; it stops while someone's singing
prefs.sound=WORLD.sound()!=='off';
function barMusic(){SCORE.set({scene:2,level:WORLD.sound(),wet:/rain|storm|drizzle/.test(WORLD.weather()),hush:SC==='sing'||!!S})}
var barMusicIv=setInterval(barMusic,1000);barMusic();
document.addEventListener('keydown',function(){SCORE.start()},true);
document.addEventListener('click',function(){SCORE.start()},true);
UI.screen();
var barClock=(typeof UI==='object'&&UI.mountClock)?UI.mountClock(document.body):null;
function syncBarClock(){
 if(!barClock)return;
 var inBar=SC==='bar';
 var hasModal=!$('modal').hidden||!!osk;
 if(barClock.hide)barClock.hide(inBar||SC==="book");
 if(barClock.dim)barClock.dim(!inBar&&(SC==='sing'||hasModal));
}
syncBarClock();
