'use strict';
/* The campaign itself. No screen, no network: every function takes the campaign and gives back a changed copy,
   so the whole game can be run and tested without a browser. It follows the Old World map's rules.
   c = the campaign (plain JSON). g = the board: g[id]={x,y,links:[ids],base,gives,worth,things:[keys]}. */
const RULES=(()=>{
const clone=o=>JSON.parse(JSON.stringify(o)),d=(n,R)=>1+Math.floor(R()*n);
const ROAD={stable:['Stable route',0],long:['Long route',-5],rift:['Across the Great Rift',-10],gate:['Webway gate',0]};
const POINTS=[500,1000,1500,2000,2500,3000];
/* rolled on every jump: d100, two numbers to a line. 1-40 bad, 41-60 quiet, 61-100 good */
const WARP=[
['Gellar field flicker','One unit of your choice starts the battle Battle-shocked.'],['Lost hours','Your opponent chooses who takes the first turn.'],['Whispers in the hull','Take −1 on your first Battle-shock test.'],['Engine sickness','Subtract 1 from your Advance rolls in your first turn.'],['Fuel lines ruptured','Your vehicles are −1" Movement for the battle.'],
['Arrived in pieces','One unit of your opponent’s choice must start in Reserves.'],['Auspex blind','You may make no scout or pre-battle moves.'],['Ration riots','You start the battle with 1 fewer Command point.'],['A hull breach','One unit of your choice starts with one model wounded for 1.'],['Navigator’s migraine','Your opponent chooses their deployment zone.'],
['Munitions jettisoned','One unit of your opponent’s choice is −1 to hit in your first turn.'],['The wrong star','You must finish deploying first.'],['Shadow on the vox','You cannot re-roll dice in your first turn.'],['Daemon in the hold','Your Warlord starts the battle with 1 wound lost.'],['Dead reckoning','Units arriving from Reserves come in one round later than normal.'],
['Drop pods misfiled','−1 to your Charge rolls in your first two turns.'],['Three days adrift','Your opponent may redeploy one unit after both armies are set up.'],['A cold reactor','Subtract 1" from your vehicles’ first move.'],['Bad omens','Your opponent gains 1 Command point.'],['Tail wind of screams','Take a Battle-shock test for one unit of your opponent’s choice before the first turn.'],
['A quiet crossing','No effect.'],['Nothing on the auspex','No effect.'],['Dead stars, passed at night','No effect.'],['A trader’s hail','No effect, but you hear all the gossip.'],['An old beacon still lit','You may re-roll this result once. The second roll stands.'],
['Routine translation','No effect.'],['A hymn over the vox','No effect.'],['Mixed currents','+1 to your first Charge roll and −1 to your first Advance roll.'],['A hard burn','You choose who takes the first turn, but you deploy first.'],['Salvage alongside','You and your opponent each gain 1 Command point.'],
['The tide was with you','+1" to all moves in your first turn.'],['Orbit secured','You choose your deployment zone.'],['Fresh munitions','Re-roll one Hit roll in each of your first two turns.'],['Drilled in transit','One unit of your choice re-rolls Hit rolls of 1 in the first battle round.'],['Clear auspex','You may redeploy one unit after both armies are set up.'],
['Good fuel','Add 1 to your Advance rolls in your first turn.'],['Blessed hulls','Re-roll one saving throw this battle.'],['A signal intercepted','Look at your opponent’s Reserves before you deploy.'],['Early arrival','Your opponent must finish deploying first.'],['Steady hands','Your first Battle-shock test passes automatically.'],
['Veterans woken','One unit of your choice re-rolls Wound rolls of 1 in the first battle round.'],['Orbital picture','You start the battle with 1 extra Command point.'],['Fire plan ready','+1 to hit for one unit of your choice in your first turn.'],['A perfect translation','One unit may make a 6" move before the first turn.'],['The Astronomican blazed','Re-roll one Charge roll this battle.'],
['Caught them refuelling','One enemy unit of your choice starts the battle Battle-shocked.'],['High ground, high orbit','You choose your deployment zone and may redeploy one unit.'],['The fleet sings','Every unit is +1 on its first Battle-shock test.'],['Ghost run','Two units may be set up in Reserves at no cost.'],['The Emperor, or something, provides','Choose any good result from this table.']];
const warpRow=n=>WARP[Math.ceil(n/2)-1],band=n=>n<=40?'bad':n<=60?'quiet':'good';
/* rolled as well when a fleet makes two jumps in a round. Nothing good on it. Higher is milder */
const DEEP=[['Something came back with you','Every unit is −1 on Battle-shock tests for the whole battle.'],['Hull stress','−1 to all your Charge rolls for the battle.'],['Scattered on arrival','Two units of your opponent’s choice must start in Reserves.'],['Burned-out drives','Your vehicles cannot Advance this battle.'],['No time to brief','You start the battle with no Command points.'],
['Stragglers','One unit of your opponent’s choice arrives in round two at the earliest.'],['Weapons unblessed','−1 to hit in your first turn, army-wide.'],['Deployed blind','You must finish deploying first and may not redeploy.'],['Sleepless crews','No Advance rolls in your first turn.'],['Rough, no worse','One unit of your choice starts the battle Battle-shocked.']];
/* rolled from the second round running in one place. Lower is milder; the last two lose the system */
const IDLE=[['Idle hands','You cannot Advance in your first turn.'],['Short rations','You start the battle with 1 fewer Command point.'],['Rust','−1 to hit for one unit of your choice for the battle.'],['Drink and gambling','−1 on your first two Battle-shock tests.'],['Known positions','Your opponent chooses deployment zones.'],['Spare parts gone','One vehicle of your opponent’s choice starts with a third of its wounds lost, or one squad is a model down.'],
['Plague deck','One unit of your opponent’s choice fights a model short, or 2 wounds down.'],['Informers','Your opponent may redeploy two units.'],['Mutinous crew','Your Warlord’s aura abilities do nothing in the first battle round.'],['Sabotage','One unit of your opponent’s choice must start in Reserves.'],
['The system rises','The locals throw you out. The system is lost, and every unit is −1 on its first Battle-shock test.'],['Something wakes below','The system is lost, and you are −1 to hit in your first turn.']];
const WHY={
 capital:['Decapitation strike','This is somebody’s home system or a fully built-up world. The objective nearest the centre is the seat of power. Its owner controls it at the start, and whoever controls it at the end scores 10 extra victory points.'],
 road:['Boarding action','Two fleets met in the void between systems. Play it on a boarding board if you have one, or use corridors and bulkheads. At the end, whoever has more units wholly within 6" of the centre scores 10 extra victory points.'],
 owned:['Planetfall','The attacker is taking somebody’s ground. The defender places one extra piece of terrain in their own half. The attacker scores 5 extra victory points for each objective they hold in the defender’s half at the end.'],
 cornered:['Last stand','One side has no line home. That side cannot use Strategic Reserves, but passes its Battle-shock tests while wholly within its own deployment zone.'],
 claim:['Contested claim','Somebody was planting a flag when the shooting started. Whoever holds more objectives at the end scores 10 extra victory points.'],
 site:['Anomaly','Something out here is worth more than the system. It sets the extra rule for this battle.'],
 open:['First contact','Nobody owns this place yet. Each player secretly names one objective before the first turn, and scores 5 extra victory points for holding it at the end.']};
const UPS=[['drill',12,'Deep-warp drill','When you make two jumps, roll twice on the Deep Jump table and keep the milder result.'],['navigators',14,'Navigator house','Your jumps ignore the first 10 of any route penalty.'],['foragers',14,'Self-sufficient fleet','You are never stranded. A cut supply line gives 0 instead of −10.'],['camp',14,'Orbital dock','Your fleet sits still for two rounds before it has to roll for idleness, not one.'],['ghosts',14,'Ghost runners','Your fleet is never caught on a route. It slips past.'],
 ['quarter',14,'Quartermasters','Your supply reaches two jumps beyond your border, not one.'],['overseers',16,'Overseers','When your fleet rolls for idleness, roll twice and keep the milder result.'],['depots',16,'Supply depots','Your supply bonus can reach 14, not 10.'],['annex',18,'Swift annexation','You claim a system in the same round you jump into it, unless an enemy is there too.'],['siege',20,'Siege specialists','In a Decapitation strike you attack, nobody controls the seat of power at the start.']];
const has=(c,p,u)=>(c.ups[p]||[]).includes(u),player=(c,p)=>c.players.find(x=>x.id===p),name=(c,p)=>player(c,p)?.name||'Nobody';
/* light scrambling, so nobody reads an order by accident. It is not a lock */
const seal=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).split('').reverse().join(''),open=s=>JSON.parse(decodeURIComponent(escape(atob(s.split('').reverse().join('')))));
const others=(c,p,s)=>Object.keys(c.at).filter(q=>q!==p&&c.at[q]===s);
const log=(c,t)=>{c.log.push({r:c.round,t});if(c.log.length>90)c.log.splice(0,c.log.length-90)};
const keep=c=>{const{undo,lists,...r}=c;c.undo=JSON.stringify(r)};
const level=(c,g,s)=>c.dev[s]??g[s].base;

function create({players,seed,size,points,title,anom},R=Math.random){const ord=players.map(p=>p.id);for(let i=ord.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]]}
 const c={v:1,updatedAt:0,title:title||'The campaign',seed,size,points:points||1000,host:players[0].id,pass:null,players:ord.map(i=>players.find(p=>p.id===i)),phase:'draft',draft:0,own:{},at:{},home:{},round:1,orders:{},reveal:null,battles:[],eff:{},idle:{},pts:{},ups:{},dev:{},drift:{},notes:{},stats:[],log:[],undo:null,boon:{},dig:{},gates:[],news:[]};if(anom)N.state(c).rate=N.RATE[anom]?anom:'normal';
 log(c,'The campaign begins. Home systems are being chosen.');return c}
/* home systems: any free one, but not next door to somebody else's */
function draftable(c,g){const all=Object.keys(g).filter(s=>!c.own[s]),homes=Object.values(c.home),ok=all.filter(s=>!g[s].links.some(l=>homes.includes(l)));return ok.length?ok:all}
function draft(c0,g,p,s){const c=clone(c0);if(c.phase!=='draft'||c.players[c.draft]?.id!==p||!draftable(c,g).includes(s))return null;c.own[s]=p;c.at[p]=s;c.home[p]=s;log(c,`${name(c,p)} takes ${g[s].name} as their home system.`);
 if(++c.draft>=c.players.length){c.phase='orders';log(c,'Round 1 begins.')}return c}

const N=ANOMALY,bad=R=>{const n=d(40,R),[t,e]=warpRow(n);return{n,t,e,band:'bad',table:'anomaly'}};
const kind=(g,a,b)=>g[a].gate?.includes(b)?'gate':g[a].north!==g[b].north?'rift':Math.hypot(g[a].x-g[b].x,g[a].y-g[b].y)>24?'long':'stable';
/* the longest unbroken run of your own systems from the fleet back to your home system */
function supply(c,g,p,at=c.at[p]){const mine=s=>c.own[s]===p,home=c.home[p],cap=has(c,p,'depots')?14:10,none={ok:false,len:0,path:[],bonus:has(c,p,'foragers')?0:-10};if(!at||!mine(home))return none;
 let start=mine(at)?[at]:[];if(!start.length){let edge=[at],seen=new Set(edge);for(let i=0;i<(has(c,p,'quarter')?2:1)&&!start.length;i++){const nx=[];for(const s of edge)for(const l of g[s].links)if(!seen.has(l)){seen.add(l);nx.push(l)}start=nx.filter(mine);edge=nx}}
 let best=null,steps=0;const go=(s,path,seen)=>{if(++steps>30000||best&&best.length>=cap)return;if(s===home&&(!best||path.length>best.length))best=[...path];for(const l of g[s].links)if(mine(l)&&!seen.has(l)){seen.add(l);path.push(l);go(l,path,seen);path.pop();seen.delete(l)}};
 for(const s of start)go(s,[s],new Set([s]));return best?{ok:true,len:best.length,path:best,bonus:Math.min(cap,best.length)}:none}
/* anomalies make the way into their system harder, or easier. A gate leads out of one, so only its near end counts */
const siteMod=(c,s)=>{const a=N.live(c).find(a=>a.s===s);return a?N.KINDS[a.k].road:0},aid=(c,p)=>c.boon?.[p]?.light?15:0;
const roadMod=(c,g,p,legs)=>{const m=legs.reduce((t,[a,b])=>t+ROAD[kind(g,a,b)][1]+siteMod(c,b),0);return has(c,p,'navigators')?Math.max(m,Math.min(0,m+10)):m};
/* where a fleet can go: one jump, or two through a system it picks */
function reach(c,g,p){const at=c.at[p],one=g[at].links.slice(),two=[];for(const v of one)if(!N.live(c).some(a=>a.k==='hole'&&a.s===v))for(const t of g[v].links)if(t!==at&&!one.includes(t))two.push({to:t,via:v});return{one,two}}
const canClaim=(c,p)=>c.own[c.at[p]]!==p&&!others(c,p,c.at[p]).length;
function order(c0,g,p,o){const c=clone(c0);if(c.phase!=='orders'||!player(c,p)||c.orders[p])return null;const r=reach(c,g,p);
 if(o.k==='jump'){if(o.via?!r.two.some(t=>t.to===o.to&&t.via===o.via):!r.one.includes(o.to))return null}else if(o.k==='claim'){if(!canClaim(c,p))return null}else if(o.k!=='hold')return null;
 c.orders[p]=seal(o.k==='jump'?{k:'jump',to:o.to,...(o.via?{via:o.via}:{})}:{k:o.k});log(c,`${name(c,p)} has given their orders.`);return c}
const waiting=c=>c.phase==='orders'?c.players.filter(p=>!c.orders[p.id]):[];

function income(c,g,p){const held=Object.keys(c.own).filter(s=>c.own[s]===p&&g[s]),n=held.length,ground=Math.min(n,3)+Math.floor(Math.max(0,n-3)/2),L=supply(c,g,p).len,line=L>=6?2:L>=3?1:0,
 kinds=new Set(held.map(s=>g[s].gives)).size,variety=Math.min(3,Math.floor(kinds/2)),relics=held.reduce((t,s)=>t+g[s].things.length+(c.dig?.[s]||0),0),seats=Math.min(2,held.filter(s=>level(c,g,s)>=4).length);
 return{ground,line,variety,relics,seats,total:ground+line+variety+relics+seats}}

function reveal(c0,g,R=Math.random){const c=clone(c0);if(c.phase!=='orders')return null;keep(c);const O={};for(const p of c.players)O[p.id]=c.orders[p.id]?open(c.orders[p.id]):{k:'hold',missed:true};
 const was={...c.at},own0={...c.own},next={...c.at},moves=[],lines={},revolts=[];
 for(const{id:p}of c.players){const o=O[p],from=was[p];lines[p]=supply(c,g,p);
  if(o.k!=='jump'){if(N.live(c).some(a=>a.s===from)){c.idle[p]=0;moves.push({p,k:o.k,from,to:from,idle:0,roll:null,busy:true,missed:o.missed||false});continue}const idle=(c.idle[p]||0)+1,grace=has(c,p,'camp')?3:2;c.idle[p]=idle;let roll=null;
   if(idle>=grace){let raw=d(10,R);if(has(c,p,'overseers'))raw=Math.min(raw,d(10,R));const n=Math.min(IDLE.length,raw+idle-grace),[t,e]=IDLE[n-1];roll={n,t,e,table:'idle',band:'bad'};c.eff[p]=roll;if(n>=IDLE.length-1&&c.own[from]===p&&c.home[p]!==from)revolts.push([p,from])}
   moves.push({p,k:o.k,from,to:from,idle,roll,missed:o.missed||false});continue}
  c.idle[p]=0;const legs=o.via?[[from,o.via],[o.via,o.to]]:[[from,o.to]],raw=d(100,R),road=roadMod(c,g,p,legs),boon=c.boon?.[p]||{},help=aid(c,p),mod=road+lines[p].bonus+help,n=Math.max(boon.calm?61:1,Math.min(100,raw+mod)),[t,e]=warpRow(n),roll={n,raw,road,line:lines[p].bonus,...(help?{help}:{}),...(boon.calm?{calm:1}:{}),t,e,band:band(n),table:'warp'};if(help)boon.light--;delete boon.calm;
  if(o.via){let q=d(10,R);if(has(c,p,'drill'))q=Math.max(q,d(10,R));roll.deep={n:q,t:DEEP[q-1][0],e:DEEP[q-1][1]}}
  c.eff[p]=roll;next[p]=o.to;moves.push({p,k:'jump',from,via:o.via||null,to:o.to,legs,roll})}
 /* fleets using the same route in the same round meet on it. Run until nothing changes, because a fleet stopped on its first jump never makes its second */
 const run=moves.filter(m=>m.k==='jump'&&!has(c,m.p,'ghosts')),far=new Map(run.map(m=>[m.p,m.legs.length-1])),key=([a,b])=>[a,b].sort().join('|');let caught=new Map();
 for(let i=0;i<run.length+2;i++){const on={};caught=new Map();for(const m of run)m.legs.forEach((l,j)=>{if(j<=far.get(m.p))(on[key(l)]??=[]).push([m,j])});
  for(const u of Object.values(on))if(new Set(u.map(([m])=>m.p)).size>1)for(const[m,j]of u)if(!caught.has(m.p)||j<caught.get(m.p))caught.set(m.p,j);let ch=false;for(const m of run)if(caught.has(m.p)&&caught.get(m.p)<far.get(m.p)){far.set(m.p,caught.get(m.p));ch=true}if(!ch)break}
 const roads={};for(const m of run)if(caught.has(m.p)){const j=caught.get(m.p),l=m.legs[j],k=key(l);(roads[k]??={road:k.split('|'),who:[],home:{},dest:{}});roads[k].who.push(m.p);roads[k].home[m.p]=l[0];roads[k].dest[m.p]=l[1];m.stopped=j;next[m.p]=l[0]}
 c.at=next;const B=[];for(const r of Object.values(roads))if(r.who.length>1)B.push({at:null,...r});const onRoad=new Set(B.flatMap(b=>b.who)),bySys={};for(const p in next)if(!onRoad.has(p))(bySys[next[p]]??=[]).push(p);for(const s in bySys)if(bySys[s].length>1)B.push({at:s,who:bySys[s]});
 /* claims land now, unless somebody else is standing there */
 const took=[],broken=[];for(const m of moves){const s=m.k==='claim'?m.from:m.k==='jump'&&has(c,m.p,'annex')&&m.stopped==null&&c.own[m.to]!==m.p?m.to:null;if(!s)continue;const foes=(bySys[s]||[]).filter(q=>q!==m.p);if(foes.length){broken.push({p:m.p,s,by:foes});continue}if(c.own[s]===m.p)continue;took.push({p:m.p,s,from:c.own[s]||null});capture(c,g,s,m.p)}
 for(const[p,s]of revolts)if(c.own[s]===p)delete c.own[s];
 const seat=s=>Object.keys(c.home).find(p=>c.home[p]===s&&own0[s]===p)||(own0[s]&&level(c0,g,s)>=4?own0[s]:null);
 B.forEach((b,i)=>{b.id=`${c.round}-${i}`;const marched=b.who.filter(p=>O[p].k==='jump');b.att=b.at?marched.filter(p=>own0[b.at]!==p):marched;b.def=b.who.filter(p=>!b.att.includes(p));b.owner=b.at?own0[b.at]||null:null;b.cut=b.who.filter(p=>!lines[p].ok);const br=b.at&&broken.find(x=>x.s===b.at);b.claimant=br?br.p:null;b.seat=b.at?seat(b.at):null;b.siege=!!b.seat&&b.att.some(p=>has(c,p,'siege'));
  b.anom=b.at?N.live(c).find(a=>a.s===b.at)?.k||null:null;b.why=b.seat?'capital':!b.at?'road':b.anom?'site':b.owner?'owned':b.cut.length?'cornered':br?'claim':'open'});
 const purse={};for(const{id:p}of c.players){purse[p]=income(c,g,p);c.pts[p]=(c.pts[p]||0)+purse[p].total}
 c.battles=B;c.phase='revealed';c.orders={};c.reveal={id:c.round+'-'+Math.floor(R()*1e9).toString(36),moves:moves.map(({legs,...m})=>m),took,broken,revolts,purse};
 log(c,`Round ${c.round} revealed: ${moves.filter(m=>m.k==='jump').length} fleets on the move, ${B.length} battle${B.length===1?'':'s'}.`);for(const t of took)log(c,`${name(c,t.p)} claims ${g[t.s].name}${t.from?' from '+name(c,t.from):''}.`);for(const[p,s]of revolts)log(c,`${g[s].name} throws out ${name(c,p)}.`);return c}
/* taking a world by force from another player costs it a level of development */
function capture(c,g,s,p){const o=c.own[s];if(o&&o!==p)c.dev[s]=Math.max(1,level(c,g,s)-1);c.own[s]=p}
const place=(b,g)=>b.at?g[b.at].name:`the route between ${g[b.road[0]].name} and ${g[b.road[1]].name}`;

/* where a beaten fleet goes: own ground, then nobody's, then a third party's (bad roll), else pinned where it stands (worse) */
function retreat(c,g,p,s,wins,bar=[]){const adj=g[s].links.filter(l=>!bar.includes(l)),clear=L=>{const e=L.filter(l=>!others(c,p,l).length);return e.length?e:L},own=adj.filter(l=>c.own[l]===p),none=adj.filter(l=>!c.own[l]),foe=adj.filter(l=>c.own[l]&&c.own[l]!==p&&!wins.includes(c.own[l]));
 return own.length?{tier:'own',opts:clear(own)}:none.length?{tier:'free',opts:clear(none)}:foe.length?{tier:'enemy',pen:40,opts:clear(foe)}:{tier:'pinned',pen:20,opts:[s]}}
function settle(c0,g,id,res,R=Math.random){const c=clone(c0),b=c.battles.find(x=>x.id===id);if(!b||c.phase!=='revealed')return null;const wins=res.win?[res.win]:[],fell=[];if(res.win&&!b.who.includes(res.win))return null;keep(c);
 for(const p of[...b.who].sort((x,y)=>wins.includes(y)-wins.includes(x))){if(wins.includes(p)){if(!b.at)c.at[p]=b.dest[p];continue}
  let s=b.at,bar=[];if(!b.at){const back=b.home[p];if(!others(c,p,back).length){c.at[p]=back;delete c.eff[p];fell.push({p,to:back,tier:'own'});continue}s=back;bar=[b.dest[p]]}
  const o=retreat(c,g,p,s,wins,bar),to=o.opts[Math.floor(R()*o.opts.length)];c.at[p]=to;delete c.eff[p];if(o.pen){const n=d(o.pen,R),[t,e]=warpRow(n);c.eff[p]={n,t,e,band:'bad',table:'retreat'}}fell.push({p,to,tier:o.tier})}
 if(res.take&&res.win&&b.at&&c.own[b.at]!==res.win)capture(c,g,b.at,res.win);
 c.battles=c.battles.filter(x=>x!==b);const busy=new Set(c.battles.filter(x=>x.at).map(x=>x.at)),road=new Set(c.battles.filter(x=>!x.at).flatMap(x=>x.who)),by={};for(const p in c.at)if(!road.has(p))(by[c.at[p]]??=[]).push(p);let k=0;
 for(const s in by)if(by[s].length>1){const ex=c.battles.find(x=>x.at===s);if(ex){for(const p of by[s])if(!ex.who.includes(p)){ex.who.push(p);ex.att.push(p)}}else c.battles.push({id:id+'+'+k++,at:s,who:by[s],att:by[s].filter(p=>c.own[s]!==p),def:by[s].filter(p=>c.own[s]===p),owner:c.own[s]||null,cut:[],claimant:null,seat:null,siege:false,...(k=>({anom:k,why:k?'site':c.own[s]?'owned':'open'}))(N.live(c).find(a=>a.s===s)?.k||null)})}
 const pay={};for(const p of b.who){pay[p]=2+(wins.includes(p)?3:0);c.pts[p]=(c.pts[p]||0)+pay[p]}
 c.stats.push({r:c.round,at:b.at,road:b.road||null,who:b.who,win:res.win||null,vp:res.vp||{},kills:res.kills||{},note:(res.note||'').slice(0,600)});
 log(c,`Battle at ${place(b,g)}: ${res.win?name(c,res.win)+' wins':'nobody holds the field'}${res.take&&res.win&&b.at?' and takes the system':''}. ${fell.map(f=>f.tier==='pinned'?`${name(c,f.p)} is pinned there`:`${name(c,f.p)} falls back to ${g[f.to].name}`).join(', ')}.`);return c}
function nextRound(c0,g,R=Math.random){const c=clone(c0);if(c.phase!=='revealed'||c.battles.length)return null;keep(c);c.boon??={};c.dig??={};c.round++;N.turn(c,g,R,{level,name,log,bad,UPS,has});c.phase='orders';c.orders={};c.reveal=null;const jumped=[];for(const k of c.hulks||[])if(R()<1/3){c.drift[k]=(c.drift[k]||0)+1;jumped.push(k)}
 log(c,`Round ${c.round} begins.${jumped.length?` ${jumped.map(k=>k.split('/').pop()).join(' and ')} ${jumped.length===1?'has':'have'} drifted through the warp.`:''}`);return c}
const devCost=l=>6+2*l;
function buy(c0,g,p,what,s){const c=clone(c0);if(c.phase==='draft')return null;if(what==='develop'){const l=level(c,g,s),k=devCost(l);if(c.own[s]!==p||l>=4||(c.pts[p]||0)<k)return null;c.pts[p]-=k;c.dev[s]=l+1;log(c,`${name(c,p)} builds up ${g[s].name}.`);return c}
 const u=UPS.find(u=>u[0]===what);if(!u||has(c,p,what)||(c.pts[p]||0)<u[1])return null;c.pts[p]-=u[1];(c.ups[p]??=[]).push(what);log(c,`${name(c,p)} buys ${u[2]}.`);return c}
function standings(c,g){return c.players.map(p=>{const held=Object.keys(c.own).filter(s=>c.own[s]===p.id&&g[s]),f=c.stats.filter(b=>b.who.includes(p.id));return{p,systems:held.length,prizes:(c.anom?.won?.[p.id]||[]).length,worth:held.reduce((t,s)=>t+g[s].worth+2*g[s].things.length,0)+3*(c.anom?.won?.[p.id]||[]).length,won:f.filter(b=>b.win===p.id).length,fought:f.length,vp:f.reduce((t,b)=>t+(+b.vp?.[p.id]||0),0),kills:f.reduce((t,b)=>t+(+b.kills?.[p.id]||0),0)}}).sort((a,b)=>b.worth-a.worth||b.won-a.won||b.vp-a.vp)}
function undo(c){if(!c.undo)return null;const o=JSON.parse(c.undo);o.undo=null;if(c.lists)o.lists=c.lists;log(o,'The host undid the last step.');return o}
/* the host can send one, or call one off */
function summon(c0,g,k,s,R=Math.random){const c=clone(c0);if(c.phase!=='orders'||s&&Object.values(c.home).includes(s))return null;keep(c);const a=N.spawn(c,g,R,k,s||undefined);if(!a)return null;log(c,`The host sends a ${N.KINDS[a.k].n} to ${g[a.s].name}.`);c.news=[{k:'new',s:a.s,a:a.k,t:`${N.KINDS[a.k].n} at ${g[a.s].name}${a.to?', leading to '+g[a.to].name:''}.`}];return c}
function dispel(c0,g,id){const c=clone(c0),a=N.live(c).find(a=>a.id===id);if(!a||c.phase!=='orders')return null;keep(c);c.anom.list=c.anom.list.filter(x=>x!==a);log(c,`The host ends the ${N.KINDS[a.k].n} at ${g[a.s].name}.`);return c}
return{summon,dispel,siteMod,aid,create,draft,draftable,order,waiting,reveal,settle,nextRound,buy,supply,reach,kind,roadMod,canClaim,income,standings,undo,level,devCost,place,retreat,log,name,has,clone,ROAD,WHY,UPS,POINTS,WARP,DEEP,IDLE,open}
})();
