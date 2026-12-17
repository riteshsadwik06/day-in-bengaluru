const D=require("../data.js"),E=require("../engine.js"),B=require("../bots.js"),assert=require("assert");
// data parity with the simulated v1 numbers
for(const p of D.order)assert.equal(Object.keys(D.costs[p]).length,12);
let u=0,agg={};
function game(n,seed){const ev=[];const push=(a,by)=>{ev.push({...a,by,u:"e"+u++,at:1});};
 push({a:"create",seed},"h");for(let i=0;i<n;i++)push({a:"join",name:"P"+i},"p"+i);let S=E.replay(ev),guard=0;
 const run=()=>{let idle=0;while(idle<3&&guard++<900){let did=false;for(let i=0;i<n;i++){const m=B.move(S,"p"+i);if(m){const before=ev.length;push(m,"p"+i);S=E.replay(ev);did=true;check(S);}}if(!did)idle++;}};
 while(S.phase!=="end"){assert(guard<900,"stuck "+S.phase+S.round);run();const a={lobby:"next",between:"next",news:"go",act:"bell",vote:S.vote&&S.vote.win===undefined?"count":"close"}[S.phase];push({a},"h");S=E.replay(ev);check(S);}
 assert.deepEqual(JSON.stringify(E.replay(ev)),JSON.stringify(S));return[S,ev];}
function check(S){for(const p of Object.values(S.players)){for(const k of E.K)assert(p.m[k]>=0&&p.m[k]<=10&&Number.isInteger(p.m[k]),JSON.stringify(p.m));assert(p.acts<=3);assert(Object.keys(p.done).length<=20);}}
for(let n=4;n<=8;n++){const a={},yes=[0,0];for(let g=0;g<25;g++){const[S,ev]=game(n,g*7+n);for(const p of Object.values(S.players)){const s=E.score(p);(a[p.persona]=a[p.persona]||[]).push(s);}S.trades.forEach(t=>yes[t.status==="yes"?0:1]++);}
 console.log(n,Object.entries(a).map(([k,v])=>k+" score "+(v.reduce((x,y)=>x+y.total,0)/v.length).toFixed(1)+" tasks "+(v.reduce((x,y)=>x+y.tasks,0)/v.length).toFixed(1)).join(" | "),"trades yes/no",yes.join("/"));}
// targeted rule checks
{const ev=[];let i=0;const go=(a,by)=>{ev.push({...a,by,u:"t"+i++,at:1});return E.replay(ev)};go({a:"create",seed:6},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);
 let S=go({a:"bell"},"T");assert.equal(S.phase,"lobby");S=go({a:"next"},"T");assert.equal(S.phase,"lobby","only host");
 S=go({a:"next"},"h");S=go({a:"go"},"h");const act=S.phase;if(act==="act"){
 let t0={...S.players.T.m},s0={...S.players.S.m};S=go({a:"ask",kind:"square",sq:"household",to:"S",price:2},"T");const id=Object.keys(S.asks)[0];assert.equal(S.players.T.m.m,t0.m);
 S=go({a:"answer",id,yes:true},"K");assert.equal(S.asks[id].status,"open","only the helper can answer");
 S=go({a:"answer",id,yes:true},"S");assert.equal(S.players.T.m.m,t0.m-2);assert.equal(S.players.S.m.m,s0.m+2);assert.equal(S.players.S.m.e,s0.e-1);assert(S.players.T.done.household);
 const b=JSON.stringify(S.players.K.m);S=go({a:"tick",sq:"family"},"K");S=go({a:"tick",sq:"family"},"K");assert.equal(S.players.K.acts,1);S=go({a:"undo"},"K");assert.equal(JSON.stringify(S.players.K.m),b);assert(!S.players.K.done.family);
 S=go({a:"ask",kind:"square",sq:"delivery",to:"T",k:"s"},"M");const sid=Object.keys(S.asks).pop();const tm=S.players.T.m.t;S=go({a:"answer",id:sid,yes:true,k:"t"},"T");assert(S.players.M.done.delivery,"swap with anyone if no twin");assert.equal(S.players.T.m.t,tm+1);assert(!S.players.T.done.delivery);
 }else console.log("election first",act);}
{ // a City card that empties a meter must lead to a loan or a rest, and resting must help
  let seen=0,rest=0;for(let g=0;g<80;g++){const[S]=game(4,g+500);for(const p of Object.values(S.players)){if(p.loan)seen++;if(p.sat)rest++;}assert(Object.values(S.players).every(p=>!p.loan||p.loan.round<=D.rules.lastLoanRound));}console.log("loans",seen,"rested",rest);assert(seen&&rest);}
{ const ev=[];let i=0;const go=(a,by)=>{ev.push({...a,by,u:"u"+i++,at:1});return E.replay(ev)};go({a:"create",seed:6},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);go({a:"next"},"h");let S=go({a:"go"},"h");if(S.phase==="vote"){go({a:"vote",card:S.vote.cards[0]},"T");go({a:"count"},"h");S=go({a:"close"},"h");}
  const k=JSON.stringify(S.players.S);go({a:"tick",sq:"water"},"S");S=go({a:"undo"},"S");assert.equal(JSON.stringify(S.players.S),k,"undo is complete");
  S=go({a:"tick",sq:"safe"},"T");assert(!S.players.T.done.safe,"not dark yet");const m=S.players.K.m.m;S=go({a:"give",to:"K",k:"m"},"T");assert.equal(S.players.K.m.m,m+1);
  S=go({a:"tick",sq:"shift"},"M");S=go({a:"tick",sq:"shift"},"M");assert.equal(S.players.M.acts,1,"one shift a round");}
{ const n={};for(let g=0;g<60;g++){const[S]=game(g%2?4:8,g+900);for(const p of Object.values(S.players)){const x=n[p.persona]=n[p.persona]||{c:0,s:0,t:0,l:0,r:[0,0,0,0,0,0]};const s=E.score(p);x.c++;x.s+=s.total;x.t+=s.tasks;x.l+=s.low;Object.values(p.done).forEach(d=>x.r[d.round-1]++);}}for(const k in n)console.log(k,"score",(n[k].s/n[k].c).toFixed(1),"tasks",(n[k].t/n[k].c).toFixed(1),"low",(n[k].l/n[k].c).toFixed(1),"new tasks by round",n[k].r.map(v=>(v/n[k].c).toFixed(1)).join(" "));}
{ // leaving and coming back
  const ev=[];let i=0;const go=(a,by)=>{ev.push({...a,by,u:"v"+i++,at:1});return E.replay(ev)};go({a:"create",seed:6,pin:"x"},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);go({a:"next"},"h");let S=go({a:"go"},"h");
  S=go({a:"tick",sq:"family"},"K");S=go({a:"ask",kind:"square",sq:"delivery",to:"M",price:1},"S");const m=JSON.stringify(S.players.S.m);S=go({a:"leave"},"M");assert(Object.values(S.asks).every(a=>a.status!=="open"),"asks to someone who left are closed");assert.equal(E.alive(S).length,3);assert(!E.helpers(S,S.players.S,"delivery").length);
  S=go({a:"leave"},"K");S=go({a:"claim"},"K");assert.equal(S.players.K.acts,1,"same round: no extra turns");S=go({a:"leave"},"K");go({a:"bell"},"h");go({a:"next"},"h");S=go({a:"go"},"h");const t=JSON.stringify(S.players.K.m);S=go({a:"join",name:"K"},"K");assert.equal(JSON.stringify(S.players.K.m),t);assert.equal(S.players.K.acts,0);assert(S.players.K.done.family,"keeps finished tasks");
  S=go({a:"remove",who:"T"},"S");assert(!S.players.T.gone,"only the host removes");S=go({a:"remove",who:"T"},"h");assert(S.players.T.removed);}
{ // fixes from the four-game playtest
  const ev=[];let i=0;const go=(a,by)=>{ev.push({...a,by,u:"w"+i++,at:1});return E.replay(ev)};go({a:"create",seed:6},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);let S,r=0;
  const hurts=()=>!D.city[S.city].election&&["S","K"].some(x=>D.city[S.city][S.players[x].persona][0].t<0),start=()=>{S=go({a:"next"},"h");const before={S:S.players.S.m.t,K:S.players.K.m.t};S=go({a:"go"},"h");if(S.phase==="vote"){go({a:"count"},"h");S=go({a:"close"},"h");}return before;};
  for(let seed=1;seed<60;seed++){ev.length=0;go({a:"create",seed},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);S=go({a:"next"},"h");if(hurts()){S=go({a:"go"},"h");break;}}
  const q=S.players.S.cityT?"S":"K",lost=S.players[q].cityT,t=S.players[q].m.t;assert(lost>0);S=go({a:"shield",to:q},"M");assert.equal(S.players[q].m.t,t+lost,"a tip-off still works after the round starts");S=go({a:"shield",to:q==="S"?"K":"S"},"M");assert.equal(Object.keys(S.shield).length,1,"only one a round");
  S=go({a:"ask",kind:"square",sq:"delivery",to:"M",price:1},"T");S=go({a:"ask",kind:"square",sq:"household",to:"S",price:2},"T");const x=Object.values(S.asks);assert.deepEqual(x.map(a=>a.status),["gone","open"],"a new request replaces the old one");
  S=go({a:"answer",id:x[0].id,yes:true},"M");assert(!S.players.T.done.delivery,"the replaced one can't be accepted");S=go({a:"answer",id:x[1].id,yes:true},"S");assert(S.players.T.done.household);
  S=go({a:"ask",kind:"square",sq:"delivery",to:"M",price:1},"T");S=go({a:"enough",on:true},"T");assert.equal(E.busy(S,S.players.T),undefined);assert(E.blocked(S,S.players.T));S=go({a:"enough"},"T");assert.equal(E.blocked(S,S.players.T),"");S=go({a:"enough",on:true},"T");
  S=go({a:"again",seed:9},"h");assert.equal(S.round,1,"only once the day is over");
  while(S.phase!=="end"){go({a:S.phase==="vote"?"count":"x"},"h");if(S.phase==="vote")S=go({a:"close"},"h");else S=go({a:{between:"next",news:"go",act:"bell"}[S.phase]},"h");if(S.phase==="act"&&S.round===2)assert.equal(S.players.T.enough,false,"reset each round");}
  S=go({a:"again",seed:9},"T");assert.equal(S.phase,"end","only the host");S=go({a:"again",seed:9},"h");assert.equal(S.phase,"lobby");assert.deepEqual(S.order.map(i=>S.players[i].persona),["shantha","kavya","manju","tanya"]);assert(S.order.every(i=>!Object.keys(S.players[i].done).length));S=go({a:"next"},"h");S=go({a:"go"},"h");assert.equal(S.round,1);
}
{ // fixes from the second playtest pack
  const ev=[];let i=0,S;const go=(a,by)=>{ev.push({...a,by,u:"x"+i++,at:1});return S=E.replay(ev)};
  const setup=seed=>{ev.length=0;go({a:"create",seed},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);go({a:"next"},"h");go({a:"go"},"h");};
  for(let seed=1;seed<40;seed++){setup(seed);assert(D.city[S.cityDeck[4]].election,"second vote is always in round 5");assert.equal(S.cityDeck.filter(c=>D.city[c].election).length,1);assert.equal(new Set(S.cityDeck).size,D.city.length);}
  go({a:"ask",kind:"square",sq:"household",to:"S",price:1},"T");let x=Object.values(S.asks).pop(),m=S.players.T.m.m;go({a:"answer",id:x.id,want:1},"S");assert.equal(S.asks[x.id].status,"no","asking for no more than was offered is just a no");
  go({a:"ask",kind:"square",sq:"household",to:"S",price:1},"T");x=Object.values(S.asks).pop();const ref=S.players.S.refused;go({a:"answer",id:x.id,want:3},"S");assert.equal(S.asks[x.id].status,"more");assert.equal(S.players.S.refused,ref,"a counter-offer is not a refusal");assert.equal(S.players.T.m.m,m,"no money moves yet");assert(!S.players.T.done.household);
  go({a:"answer",id:x.id,yes:true},"S");assert(!S.players.T.done.household,"can't agree to a withdrawn price");go({a:"ask",kind:"square",sq:"household",to:"S",price:3},"T");x=Object.values(S.asks).pop();go({a:"answer",id:x.id,yes:true},"S");assert.equal(S.players.T.m.m,m-3);
  // sitting out, loans after round 4, and people with nothing to give
  let sat=0,late=0,cant=0;
  for(let g=0;g<150;g++){setup(g+300);let n=0;while(S.phase!=="end"&&n++<60){if(S.phase==="vote"){go({a:S.vote.win===undefined?"count":"close"},"h");continue;}
    if(S.phase==="act"){for(const id of["T","S","K","M"]){const p=()=>S.players[id];if(p().sit){if([2,4].includes(S.round)){sat++;assert.equal(p().life,null,"no hidden life card while sitting out");}continue;}if(p().life)go({a:"life",o:0},id);for(const q of["shift","papers","skill","reach","doctor","rent"])go({a:"tick",sq:q},id);}
      const h=S.players.M;if(h.m.e<1&&!E.blocked(S,S.players.K)&&!S.players.K.done.delivery){go({a:"ask",kind:"square",sq:"delivery",to:"M",price:0},"K");const y=Object.values(S.asks).pop();if(y.status==="open"){go({a:"answer",id:y.id},"M");assert.equal(S.asks[y.id].status,"cant");cant++;}}}
    if(S.phase==="news"&&S.round===5)for(const p of Object.values(S.players))if(p.dry){const k=p.dry[0];go({a:"dry",loan:true,k},p.id);assert.equal(S.players[p.id].m[k],3,"a loan offered after round 4 still works on the round 5 news screen");late++;}
    go({a:{between:"next",news:"go",act:"bell"}[S.phase]},"h");}}
  console.log("sat through a life round",sat,"late loans",late,"couldn't help",cant);assert(sat&&late&&cant);
}
{ // third playtest: either laptop button settles "Laptop crash"
  let hit=0;for(let seed=1;seed<400&&hit<6;seed++){const ev=[];let i=0,S;const go=(a,by)=>{ev.push({...a,by,u:"y"+i++,at:1});return S=E.replay(ev)};go({a:"create",seed},"h");for(const[k,id]of[["tanya","T"],["shantha","S"],["kavya","K"],["manju","M"]])go({a:"join",name:id,persona:k},id);for(const a of["next","go","bell","next","go"])go({a},"h");
    const c=E.lifeCard(S.players.K);if(!c||!c.ask||!c.ask.laptop)continue;const kind=hit++%2?"laptop":"life",m=JSON.stringify(S.players.K.m);go({a:"ask",kind,to:"T"},"K");go({a:"answer",id:Object.keys(S.asks).pop(),yes:true},"T");assert(S.players.K.life.done,kind);assert(S.players.K.laptop,kind);assert.equal(JSON.stringify(S.players.K.m),m);assert.equal(E.blocked(S,S.players.K),"");}
  assert(hit>=2);
}
{ // a balanced cast, and requests nobody closes
  const ev=[];let i=0,S;const go=(a,by)=>{ev.push({...a,by,u:"z"+i++,at:1});return S=E.replay(ev)},per=()=>S.order.map(x=>S.players[x].persona).join();
  go({a:"create",seed:3},"h");go({a:"join",name:"A"},"a");go({a:"persona",persona:"manju"},"a");assert.equal(S.players.a.persona,"manju","the first one in can choose freely");for(const x of["b","c","d"])go({a:"join",name:x},x);assert.equal(new Set(per().split(",")).size,4);
  go({a:"persona",persona:"tanya"},"a");assert.equal(S.players.a.persona,"manju","can't take someone's place");go({a:"leave"},"b");go({a:"persona",persona:"tanya"},"a");assert.equal(S.players.a.persona,"tanya","an empty place is free to take");go({a:"join",name:"E",persona:"shantha"},"e");assert.equal(E.alive(S).filter(p=>p.persona==="shantha").length,2);go({a:"persona",persona:"manju"},"e");assert.equal(new Set(E.alive(S).map(p=>p.persona)).size,4,"doubles can move to the empty place");
  go({a:"next"},"h");go({a:"go"},"h");go({a:"ask",kind:"square",sq:"household",to:"c",price:0},"e");const id=Object.keys(S.asks)[0];go({a:"expire",id},"c");assert.equal(S.asks[id].status,"open","only the host");go({a:"expire",id},"h");assert.equal(S.asks[id].status,"gone");
  ev.length=0;go({a:"create",seed:3},"h");for(const[x,k]of[["a","tanya"],["b","tanya"],["c","shantha"],["d","kavya"]])go({a:"join",name:x,persona:k},x);let n=0;while(S.phase!=="end"&&n++<60)go({a:S.phase==="vote"?(S.vote.win===undefined?"count":"close"):{lobby:"next",between:"next",news:"go",act:"bell"}[S.phase]},"h");const was=per().split(",");go({a:"again",seed:4},"h");assert.equal(new Set(per().split(",")).size,4,"play again evens out the cast");assert(per().split(",").every((k,i)=>k!==was[i]),"and everyone is someone new");
}
{ // ties are drawn by lot, the same on every screen, and not always the first card
  const firsts=new Set();for(let seed=1;seed<30;seed++){const ev=[];let i=0,S;const go=(a,by)=>{ev.push({...a,by,u:"tie"+i++,at:1});return S=E.replay(ev)};go({a:"create",seed},"h");for(const x of["a","b","c","d"])go({a:"join",name:x},x);for(const a of["next","go","bell","next","go","bell","next","go","bell"])go({a},"h");assert.equal(S.phase,"vote");const c=S.vote.cards;go({a:"vote",card:c[1]},"a");go({a:"vote",card:c[2]},"b");go({a:"count"},"h");assert.equal(S.vote.tied,2);assert(S.vote.win===c[1]||S.vote.win===c[2]);firsts.add(c.indexOf(S.vote.win));assert.equal(E.replay(ev).vote.win,S.vote.win);}
  assert.equal(firsts.size,2);
}
console.log("ok");