import express from 'express';
import {createServer} from 'http';
import {Server} from 'socket.io';
import {randomBytes,randomInt} from 'crypto';
import * as G from './game.js';
const app=express(),http=createServer(app),io=new Server(http,{cors:{origin:true,methods:['GET','POST']}}),rooms=new Map();
app.use(express.static(new URL('public',import.meta.url).pathname));
const die=()=>randomInt(1,7);
function send(r){
  const g=r.game;
  r.players.forEach((p,i)=>p.socket&&io.to(p.socket).emit('state',{code:r.code,you:i,host:r.players.findIndex(x=>x.socket)===i,mode:r.mode,size:r.size,
    players:r.players.map(x=>({name:x.name,online:!!x.socket})),game:g,moves:g?G.legalMoves(g):[],left:Math.max(0,r.deadline-Date.now())}));
}
function arm(r){
  clearTimeout(r.timer);
  if(r.game.phase==='over'){r.deadline=0;r.timerKey=null;return;}
  // The 60-second clock belongs to a turn/actor, not each individual click.
  const key=`${r.game.turn}:${r.game.actor}`;
  if(r.timerKey!==key){r.timerKey=key;r.deadline=Date.now()+60000;}
  const wait=Math.max(0,r.deadline-Date.now());
  r.timer=setTimeout(()=>{
    try{G.auto(r.game);}catch(e){console.error('Timeout action failed:',e);r.timerKey=null;r.deadline=Date.now()+60000;}
    arm(r);send(r);
  },wait);
}
io.on('connection',s=>{
  let r,p;
  const on=(ev,fn)=>s.on(ev,d=>{try{fn(d||{});}catch(e){s.emit('problem',e.message);}});
  const enter=(room,player)=>{r=room;p=player;p.socket=s.id;clearTimeout(r.expiry);s.emit('session',{code:r.code,token:p.token});send(r);};
  const add=(room,name)=>{const x={name:String(name||'Player').slice(0,14),token:randomBytes(16).toString('hex')};room.players.push(x);enter(room,x);};
  on('create',d=>{
    if(r)throw Error('Already in a room');
    const size=Number(d.size),mode=d.mode==='partner'?'partner':'single';
    G.createGame(size,mode);
    let code;do code=randomBytes(3).toString('hex').toUpperCase();while(rooms.has(code));
    const room={code,size,mode,players:[],game:null,deadline:0,timer:null,timerKey:null};rooms.set(code,room);add(room,d.name);
  });
  on('join',d=>{
    if(r)throw Error('Already in a room');
    const room=rooms.get(String(d.code).toUpperCase());
    if(!room)throw Error('Room not found');
    const old=room.players.find(x=>x.token===d.token);
    if(old)return enter(room,old);
    if(room.game||room.players.length>=room.size)throw Error('Room is full or started');
    add(room,d.name);
  });
  on('start',()=>{
    if(!r||r.game||r.players.find(x=>x.socket)!==p)throw Error('Only the host can start');
    if(r.players.length!==r.size)throw Error('Waiting for players');
    r.game=G.createGame(r.size,r.mode);arm(r);send(r);
  });
  const act=fn=>d=>{
    const g=r?.game;
    if(!g||g.phase==='over'||r.players.indexOf(p)!==(g.phase==='move'?g.actor:g.turn))throw Error('Not your turn');
    fn(g,d);arm(r);send(r);
  };
  on('roll',act(g=>G.roll(g,die)));
  on('give',act((g,d)=>G.give(g,d.seat)));
  on('move',act((g,d)=>G.move(g,d.die,d.token)));
  s.on('disconnect',()=>{
    if(!r||p.socket!==s.id)return;
    p.socket=null;send(r);
    if(r.players.every(x=>!x.socket))r.expiry=setTimeout(()=>{clearTimeout(r.timer);rooms.delete(r.code);},600000);
  });
});
http.listen(process.env.PORT||3000,()=>console.log('Ludo Darwesh on http://localhost:'+(process.env.PORT||3000)));
