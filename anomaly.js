'use strict';
/* Anomalies: things that happen to the galaxy, one after another, and give everyone somewhere to be.
   Each appears in a system, stays a few rounds, pays whoever controls it, and does harm if nobody does.
   A fleet works an anomaly by being alone in the system when a round ends. Effects only: nobody ever needs extra models.
   Like rules.js this has no screen and no network in it. */
const ANOMALY=(()=>{
/* last: rounds it stays. need: rounds to work it. road: added to jump rolls into the system. pts: paid on success. moves: drifts a jump each round */
const KINDS={
 nebula:{n:'Exploding nebula',c:'#ff7a4a',last:4,need:2,road:-10,pts:7,say:'A gas cloud the size of a sector is about to catch light. The gas is worth a fortune until it does.',win:'7 points.',lose:'It explodes. Fleets in the system or one jump away take a bad roll into their next battle, and the system drops two levels.',
  rule:['Burning sky','From the third battle round, each player rolls a D6 at the start of their Command phase for every unit of theirs with no part of it in terrain. On a 1, it takes D3 mortal wounds.']},
 hive:{n:'Tyranid incursion',c:'#c46bff',last:4,need:2,road:-10,pts:7,say:'A splinter of a hive fleet is feeding. No player controls it.',win:'7 points, and the swarm is destroyed.',lose:'The system is stripped, and nobody holds it. The swarm moves next door and starts again, up to twice.',each:'The system drops a level every round it has no fleet to defend it.',
  rule:['Swarm underfoot','At the end of each battle round, each player picks one enemy unit that is more than 6" from every objective and rolls a D6. On a 4+, it takes D3 mortal wounds.']},
 storm:{n:'Warp storm',c:'#ff4fb0',last:5,need:1,road:-15,pts:3,moves:true,say:'A tear in the warp, wandering from star to star. Reach the eye and it can be charted.',win:'3 points, and your next jump roll cannot be lower than 61.',lose:'It blows itself out.',each:'It drifts to a neighbouring system each round.',
  rule:['Reality is thin','At the start of each battle round, roll a D6. On a 1 or 2, every unit is −1 on Battle-shock tests that round. On a 5 or 6, every unit adds 1" to its Move that round.']},
 tomb:{n:'Tomb awakening',c:'#46ffa8',last:4,need:2,road:0,pts:3,say:'Something under the crust has started counting down. The doors are open, for now.',win:'3 points. From then on the system pays 1 extra point a round to whoever holds it.',lose:'The tomb rises. Whoever holds the system loses it, and it drops to nothing.',
  rule:['The guardians stir','At the end of the second and fourth battle rounds, the unit nearest the centre of the table takes D3 mortal wounds.']},
 wreck:{n:'Derelict fleet',c:'#ffb070',last:3,need:1,road:0,pts:5,say:'A lost battlegroup, engines cold and holds full. First there takes the lot.',win:'5 points.',lose:'It slides back into the warp.',
  rule:['Salvage rights','Each time a unit ends its owner’s turn on an objective in no man’s land, that player scores 1 extra victory point, up to 10.']},
 waaagh:{n:'Rogue Waaagh!',c:'#8fe04a',last:5,need:1,road:0,pts:6,moves:true,say:'Orks nobody invited, heading for whatever looks most worth breaking.',win:'6 points, and the Waaagh! falls apart.',lose:'They get bored and start fighting each other.',each:'It moves next door each round, to the most built-up system it can find, and knocks that down a level.',
  rule:['Boyz everywhere','Once per battle round, each player may pick one enemy unit within 9" of a table edge. That unit is −1 to hit until the end of the round.']},
 beacon:{n:'Psychic beacon',c:'#ffe28a',last:4,need:2,road:5,pts:2,say:'A light in the warp nearly as bright as Terra’s. Somebody’s navigators should be standing in it.',win:'2 points, and +15 to your next three jump rolls.',lose:'It gutters out.',
  rule:['Blinding light','Once per battle, each player may re-roll one Battle-shock test, one Charge roll and one Hit roll.']},
 gate:{n:'Webway gate',c:'#6fe0ff',last:4,need:2,road:0,pts:3,say:'A gate has opened onto another one on the far side of the map. While it is open, the two systems are neighbours.',win:'3 points, and the gate stays open for the rest of the campaign.',lose:'Both ends close.',
  rule:['Through the gate','Once per battle, each player may take one of their units off the table at the end of their opponent’s turn and put it into Strategic Reserves at no cost.']},
 hole:{n:'Wandering black hole',c:'#ffa24a',last:5,need:2,road:-15,pts:9,say:'It should not be moving. There are ships frozen on its edge that nobody has ever reached.',win:'9 points.',lose:'It takes a bite out of the system, which drops two levels, and moves on.',each:'Nobody can make a double jump through this system.',
  rule:['Heavy gravity','Subtract 1" from every Move and Charge roll. Ranged weapons have a maximum range of 36".']},
 vault:{n:'Dark Age vault',c:'#9fb4ff',last:6,need:3,road:0,pts:2,say:'A sealed store from before the Imperium. The locks take time, and everybody can see who is working on them.',win:'2 points, and a free permanent upgrade you do not own yet.',lose:'It seals itself for another ten thousand years.',
  rule:['What we found inside','After deployment, each player picks one of their units. Its weapons gain 1 Strength for the battle.']}};
const RATE={off:['Never',0,0],rare:['Rare: one at a time, every few rounds',4,-1],normal:['Regular: a new one about every other round',2,0],often:['Often: something every round',1,1]};
const state=c=>c.anom??={list:[],rate:'normal',next:2,past:[],n:0,won:{}},live=c=>c.anom?.list||[],at=(c,s)=>live(c).find(a=>a.s===s||a.k==='gate'&&a.to===s),rate=c=>c.anom?.rate||'normal';
const cap=c=>{const n=c.players.length,x=RATE[rate(c)][2];return rate(c)==='off'?0:x<0?1:Math.min(4,Math.max(1,Math.min(3,Math.ceil(n/2)))+x)};
/* open gates are routes. Gives back the board with them added, and never changes the one it was given */
function gates(c,g){const E=[...(c?.gates||[]),...live(c||{}).filter(a=>a.k==='gate').map(a=>[a.s,a.to])].filter(([a,b])=>g[a]&&g[b]&&!g[a].links.includes(b));if(!E.length)return g;const o={...g};for(const[a,b]of E)for(const[x,y]of[[a,b],[b,a]])if(!o[x].links.includes(y))o[x]={...o[x],links:[...o[x].links,y],gate:[...(o[x].gate||[]),y]};return o}
function steps(g,from){const d={[from]:0},q=[from];while(q.length){const s=q.shift();for(const l of g[s].links)if(!(l in d)){d[l]=d[s]+1;q.push(l)}}return d}
const homes=c=>new Set(Object.values(c.home)),free=(c,g,s)=>!homes(c).has(s)&&!at(c,s);
/* somewhere at least two fleets could race for: near the point where two are equally far away, and not under anybody's nose */
function site(c,g,R){const D=Object.values(c.at).map(s=>steps(g,s)),all=Object.keys(g).filter(s=>free(c,g,s)&&!g[s].things.length&&D.every(d=>s in d));if(!all.length)return null;
 const score=s=>{const v=D.map(d=>d[s]).sort((a,b)=>a-b),a=v[0],b=v[1]??a;return(a<1?9:a<2?3:0)+b+(b-a)*1.6+(c.own[s]?1:0)+R()*2.2};return all.map(s=>[score(s),s]).sort((a,b)=>a[0]-b[0])[0][1]}
function spawn(c,g,R,k,s){const A=state(c),pick=L=>L[Math.floor(R()*L.length)];s??=site(c,g,R);if(!s||!g[s]||at(c,s))return null;const on=A.list.map(a=>a.k),all=Object.keys(KINDS);
 if(!k||!KINDS[k]){const fresh=all.filter(x=>!on.includes(x)&&!A.past.includes(x));k=pick(fresh.length?fresh:all)}
 const a={id:'a'+ ++A.n,k,s,left:KINDS[k].last,prog:{}};if(k==='gate'){const d=steps(g,s),far=Object.keys(g).filter(x=>x!==s&&free(c,g,x)&&d[x]>3&&!g[s].links.includes(x)).sort((x,y)=>d[y]-d[x]);if(!far.length){a.k='beacon';a.left=KINDS.beacon.last}else a.to=pick(far.slice(0,Math.max(3,Math.ceil(far.length/3))))}
 A.list.push(a);A.past=[...A.past,a.k].slice(-5);return a}
/* the end of a round, once every battle is settled. H is what rules.js lends: level, name, log, bad, UPS, has */
function turn(c,g,R,H){const A=state(c),news=[],say=(k,s,t,x={})=>{news.push({k,s,t,...x});H.log(c,t)},nm=s=>g[s].name,drop=(s,n,min=0)=>{const l=H.level(c,g,s),v=Math.max(min,l-n);if(v!==l)c.dev[s]=v;return v!==l},pick=L=>L[Math.floor(R()*L.length)],hurt=p=>{c.eff[p]=H.bad(R)};
 for(const a of[...A.list]){const K=KINDS[a.k],gone=()=>{A.list=A.list.filter(x=>x!==a)},p=Object.keys(c.at).find(p=>c.at[p]===a.s);
  if(p){a.prog[p]=(a.prog[p]||0)+1;c.pts[p]=(c.pts[p]||0)+1;
   if(a.prog[p]>=K.need){c.pts[p]+=K.pts;(A.won[p]??=[]).push(a.k);let x='';
    if(a.k==='storm')(c.boon[p]??={}).calm=1;if(a.k==='beacon')(c.boon[p]??={}).light=3;if(a.k==='tomb')c.dig[a.s]=(c.dig[a.s]||0)+1;if(a.k==='gate')(c.gates??=[]).push([a.s,a.to]);
    if(a.k==='vault'){const u=H.UPS.filter(u=>!H.has(c,p,u[0]));if(u.length){const z=pick(u);(c.ups[p]??=[]).push(z[0]);x=` Inside: ${z[2]}.`}else c.pts[p]+=8}
    gone();say('won',a.s,`${H.name(c,p)} wins the ${K.n} at ${nm(a.s)}.${x}`,{p,a:a.k});continue}
   say('work',a.s,`${H.name(c,p)} is working the ${K.n} at ${nm(a.s)}, ${a.prog[p]} of ${K.need} rounds.`,{p,a:a.k})}
  if(--a.left<=0){gone();const o=c.own[a.s];
   if(a.k==='nebula'){drop(a.s,2);const hit=Object.keys(c.at).filter(p=>c.at[p]===a.s||g[a.s].links.includes(c.at[p]));hit.forEach(hurt);say('burst',a.s,`The nebula at ${nm(a.s)} explodes${hit.length?', catching '+hit.map(p=>H.name(c,p)).join(' and '):' with nobody near it'}.`,{a:a.k})}
   else if(a.k==='hive'){delete c.own[a.s];c.dev[a.s]=0;const to=g[a.s].links.filter(l=>free(c,g,l)&&!Object.values(c.at).includes(l)),n=(a.gen||0)+1;if(n<3&&to.length){const s=pick(to);A.list.push({id:'a'+ ++A.n,k:'hive',s,left:3,prog:{},gen:n});say('burst',a.s,`The hive fleet strips ${nm(a.s)} bare and moves on to ${nm(s)}.`,{a:a.k,to:s})}else say('burst',a.s,`The hive fleet strips ${nm(a.s)} bare and vanishes into the dark.`,{a:a.k})}
   else if(a.k==='tomb'){delete c.own[a.s];c.dev[a.s]=0;if(p)hurt(p);say('burst',a.s,`The tomb at ${nm(a.s)} rises${o?', and '+H.name(c,o)+' loses the system':''}.`,{a:a.k})}
   else if(a.k==='hole'){drop(a.s,2);say('burst',a.s,`The black hole takes what it wants from ${nm(a.s)} and moves on.`,{a:a.k})}
   else say('gone',a.s,`${K.n} at ${nm(a.s)}: ${K.lose[0].toLowerCase()+K.lose.slice(1)}`,{a:a.k});continue}
  if(a.k==='hive'&&!p&&drop(a.s,1))say('harm',a.s,`The hive fleet is eating ${nm(a.s)}.`,{a:a.k});
  if(K.moves){const L=g[a.s].links.filter(l=>free(c,g,l));if(L.length){const top=Math.max(...L.map(l=>H.level(c,g,l))),to=a.k==='waaagh'?pick(L.filter(l=>H.level(c,g,l)===top)):pick(L),from=a.s;a.s=to;a.prog={};const hit=a.k==='waaagh'&&drop(to,1);say('move',to,`${K.n==='Warp storm'?'The warp storm':'The Waaagh!'} moves from ${nm(from)} to ${nm(to)}${hit?' and starts breaking things':''}.`,{a:a.k,from})}}}
 if(rate(c)!=='off'&&c.round>=A.next&&A.list.length<cap(c)){const a=spawn(c,g,R);if(a){A.next=c.round+RATE[rate(c)][1];say('new',a.s,`${KINDS[a.k].n} at ${nm(a.s)}${a.to?', leading to '+nm(a.to):''}.`,{a:a.k})}}
 c.news=news}
return{KINDS,RATE,state,live,at,rate,cap,gates,spawn,turn,steps}})();
