export const COLORS=['Pink','Green','Yellow','Blue'],SAFE=[0,8,13,21,26,34,39,47],DONE=57;
export function createGame(n,mode){
  if(![2,3,4].includes(n)||(mode==='partner'&&n===3))throw Error('Invalid player count');
  const sets=n===2?(mode==='partner'?[[0,2],[1,3]]:[[0],[2]]):[[0],[1],[2],[3]].slice(0,n);
  return {seats:sets.map((colors,i)=>({colors,team:mode==='partner'?i%2:i,unlocked:false,entered:false,captured:false,out:false})),
    open:[],tokens:sets.flatMap((c,s)=>c.flatMap(color=>[0,1,2,3].map(()=>({seat:s,color,pos:-1})))),
    turn:0,actor:0,phase:'roll',dice:[],bonus:false,winner:null,log:'Game started'};
}
const mine=(g,s)=>g.tokens.filter(t=>t.seat===s);
export const finished=(g,s)=>mine(g,s).every(t=>t.pos===DONE);
const cell=(color,pos)=>(color*13+pos)%52;
function target(g,t,d,o){
  if(t.pos<0)return o?0:null;
  if(t.pos>=52)return t.pos+d<=DONE?t.pos+d:null;
  if(g.seats[t.seat].unlocked&&t.pos<=50&&t.pos+d>50)return t.pos+d+1<=DONE?t.pos+d+1:null;
  return (t.pos+d)%52;
}
function victims(g,t,to){
  if(to>=52||SAFE.includes(cell(t.color,to)))return [];
  return g.tokens.filter(o=>o.pos>=0&&o.pos<52&&g.seats[o.seat].team!==g.seats[t.seat].team&&cell(o.color,o.pos)===cell(t.color,to));
}
export function canCapture(g,i){
  const t=g.tokens[i],seen=new Set();
  const go=(pos,rest)=>{
    const key=pos+'|'+rest.map(r=>r.join()).sort().join(';');
    if(seen.has(key))return false;seen.add(key);
    return rest.some(([d,o],k)=>{
      const u={...t,pos},to=target(g,u,d,o);
      if(to===null)return false;
      if(victims(g,u,to).length)return true;
      return go(to,rest.filter((_,j)=>j!==k));
    });
  };
  return go(t.pos,g.dice.map((d,k)=>[d,g.open[k]]));
}
export function legalMoves(g){
  if(g.phase!=='move')return [];
  return g.dice.flatMap((d,die)=>g.tokens.flatMap((t,token)=>{
    if(t.seat!==g.actor)return [];
    const to=target(g,t,d,g.open[die]);
    return to===null?[]:[{die,token,to,capture:victims(g,t,to).length>0}];
  }));
}
function next(g){
  g.dice=[];g.open=[];g.phase='roll';
  if(g.bonus&&!finished(g,g.turn)&&!g.seats[g.turn].out){g.bonus=false;g.actor=g.turn;return;}
  g.bonus=false;
  do g.turn=(g.turn+1)%g.seats.length;while(g.seats[g.turn].out);
  g.actor=g.turn;
}
function settle(g){
  const teams=[...new Set(g.seats.map(s=>s.team))];
  const done=teams.filter(k=>g.seats.every((s,i)=>s.team!==k||finished(g,i)));
  if(done.length){
    g.seats.forEach(s=>{if(!done.includes(s.team)&&!g.seats.some(x=>x.team===s.team&&x.captured))s.out=true;});
    g.winner??=done[0];
  }
  const alive=new Set(g.seats.filter((s,i)=>!s.out&&!finished(g,i)).map(s=>s.team));
  const partner=g.seats.some((s,i)=>g.seats.some((x,j)=>i!==j&&x.team===s.team));
  if(alive.size<=1||(partner&&done.length)){g.winner??=[...alive][0];g.phase='over';}
}
export function roll(g,rnd=()=>1+Math.floor(Math.random()*6)){
  if(g.phase!=='roll')throw Error('Not time to roll');
  if(finished(g,g.turn)){g.dice=[rnd()];g.raw=[...g.dice];g.open=[g.dice[0]===6];g.phase='give';return;}
  const one=mine(g,g.turn).every(t=>t.pos>=52);
  const r=one?[rnd()]:[rnd(),rnd()];
  g.raw=g.dice.length?[...g.raw,...r]:[...r];g.dice.push(...(r[0]===r[1]?[6,6]:r));g.open.push(...r.map(v=>v===6||r[0]===r[1]));g.log='Rolled '+r.join(' and ');
  if(r[0]===r[1])return;
  g.phase='move';skip(g);
}
function skip(g){if(g.phase==='move'&&!legalMoves(g).length)next(g);}
export function give(g,seat){
  if(g.phase!=='give'||!Number.isInteger(seat)||!g.seats[seat]||seat===g.turn||g.seats[seat].out||finished(g,seat))throw Error('Choose another active player');
  g.actor=seat;g.phase='move';skip(g);
}
export function move(g,die,token){
  const all=legalMoves(g),m=all.find(x=>x.die===die&&x.token===token);
  if(!m)throw Error('Illegal move');
  const capable=g.tokens.map((x,i)=>i).filter(i=>g.tokens[i].seat===g.actor&&canCapture(g,i));
  const t=g.tokens[token],seat=g.seats[t.seat],hit=victims(g,t,m.to);
  t.pos=m.to;g.log='Moved';
  if(m.to>=52)seat.entered=true;
  if(m.to===DONE&&g.actor===g.turn)g.bonus=true;
  if(hit.length){
    hit.forEach(o=>o.pos=-1);seat.captured=seat.unlocked=true;g.log='Capture!';
    if(g.actor===g.turn)g.bonus=true;
  }
    g.seats.forEach((s,i)=>{if(!s.entered&&mine(g,i).every(x=>x.pos<0))s.unlocked=false;});
  g.dice.splice(die,1);g.open.splice(die,1);
  if(!hit.length)capable.forEach(i=>{if(!canCapture(g,i)){g.tokens[i].pos=-1;g.log='Missed capture: token sent to base'}});
  g.seats.forEach((s,i)=>{if(!s.entered&&mine(g,i).every(x=>x.pos<0))s.unlocked=false;});
  settle(g);
  if(g.phase==='over')return;
  if(!g.dice.length)next(g);else skip(g);
}
export function auto(g){
  if(g.phase==='roll')roll(g);
  else if(g.phase==='give')give(g,g.seats.findIndex((s,i)=>!s.out&&!finished(g,i)));
  else if(g.phase==='move'){const a=legalMoves(g),m=a.find(x=>x.capture)||a[0];move(g,m.die,m.token);}
}

export function combo(g,token){
  const c=structuredClone(g),seq=[];
  for(let k=g.dice.length;k>0;k--){
    const a=legalMoves(c).filter(m=>m.token===token),m=a.find(x=>x.capture)||a.find(x=>{const d=structuredClone(c);move(d,x.die,token);return d.tokens[token].pos>=0&&canCapture(d,token)})||a[0];
    if(!m)return null;
    move(c,m.die,token);seq.push(m.die);
    if(k>1&&c.tokens[token].pos<0)return null;
  }
  return seq;
}
