import re
g=open('game.js').read().replace('export ','')
h=open('public/index.html').read()
board=h[h.index("const track=[]"):h.index("function button(")]
css=h[h.index('<style>'):h.index('</style>')+8]
css=css.replace('body{','html{color-scheme:dark;background:#152a5c}:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{')
page='''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Ludo Darwesh</title>
<meta name="claude:search" content="Ludo Darwesh is a Ludo board game with custom house rules. Two to four people take turns on one phone, in Single or Partnership mode, rolling two dice and tapping tokens to move.">
'''+css+'''
<h1>Ludo Darwesh</h1>
<div id="lobby"><select id="size" aria-label="Players"><option value="2">2 players</option><option value="3">3 players</option><option value="4">4 players</option></select>
<select id="mode" aria-label="Mode"><option value="single">Single</option><option value="partner">Partnership</option></select>
<button id="start">Start game</button></div>
<div id="room" hidden><p id="list"></p><canvas id="board" width="600" height="600"></canvas><p id="status" style="min-height:3em"></p><div id="controls"></div><button id="quit">New game</button></div>
<p id="msg" role="alert"></p>
<script>
'''+g+'''
const $=i=>document.getElementById(i),C=['#e83e8c','#1f9d55','#e6ac00','#1d6fe0'],N=COLORS;
let S=null,sel=0,end=0,sure=0;
'''+board+'''
const who=i=>S.game.seats[i].colors.map(c=>N[c]).join(' + ');
function button(text,fn,on){const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(on)b.className='on';$('controls').append(b)}
function act(fn){fn();end=Date.now()+60000;render()}
function render(){
  const g=S.game;S.you=g.actor;S.moves=legalMoves(g);
  if(!S.moves.some(m=>m.die===sel))sel=S.moves[0]?.die??0;
  draw();$('controls').replaceChildren();
  $('list').textContent=g.seats.map((s,i)=>'Player '+(i+1)+': '+who(i)+(s.out?' (out)':'')).join(', ');
  if(g.phase==='roll')button('Roll dice',()=>act(()=>roll(g)));
  if(g.phase==='move')g.dice.forEach((d,i)=>button('Die '+d,()=>{sel=i;render()},i===sel));
  if(g.phase==='give')g.seats.forEach((s,i)=>{if(!s.out&&!finished(g,i))button('Give '+g.dice[0]+' to '+who(i),()=>act(()=>give(g,i)))});
}
setInterval(()=>{if(!S)return;const g=S.game;
  if(g.phase==='over'){$('status').textContent='Winner: '+g.seats.map((s,i)=>s.team===g.winner?who(i):null).filter(Boolean).join(' and ');return}
  if(Date.now()>=end)act(()=>auto(g));
  if(g.phase==='over')return;
  const p=g.phase==='move'?g.actor:g.turn;
  $('status').textContent=g.log+'. '+who(p)+' to '+g.phase+(g.dice.length?' ['+g.dice.join(', ')+']':'')+', '+Math.max(0,Math.ceil((end-Date.now())/1000))+'s'},200);
$('board').onclick=e=>{if(!S)return;const r=$('board').getBoundingClientRect(),k=600/r.width,a=(e.clientX-r.left)*k,b=(e.clientY-r.top)*k;
  const hit=spots.filter(s=>s.can).find(s=>Math.hypot(s.px-a,s.py-b)<28);if(hit)act(()=>move(S.game,sel,hit.i))};
$('start').onclick=()=>{try{S={game:createGame(+$('size').value,$('mode').value)};$('msg').textContent='';$('lobby').hidden=true;$('room').hidden=false;act(()=>{})}catch(e){$('msg').textContent='Partnership needs 2 or 4 players.'}};
$('quit').onclick=()=>{if(Date.now()>sure){sure=Date.now()+3000;$('msg').textContent='Tap New game again to end this one.';return}S=null;$('msg').textContent='';$('room').hidden=true;$('lobby').hidden=false};
</script>
'''
open('/mnt/user-data/outputs/ludo-darwesh.html','w').write(page)
