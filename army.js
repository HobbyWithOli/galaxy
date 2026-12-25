'use strict';
/* Army lists. The catalogue (armies.js) is only fetched when somebody opens a list. Points and names come from Wahapedia;
   the rules stay there, one tap away. A list: {a: army, ch: chapter, d: [detachments], u: [{i: unit, s: size, w: {wargear: how many}, e: enhancement, q: 1 if allied}], t: total} */
const ARMYLIST=(()=>{
const A={},U={},D={},E={};let date='',wait=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function load(){return wait??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='armies.js';s.onload=()=>{read(window.ARMIES);window.ARMIES=null;ok()};s.onerror=()=>{wait=null;s.remove();no(Error('no catalogue'))};document.head.append(s)})}
function read(L){date=L[0].date;for(const r of L.slice(1))if(r.army){A[r.army]={...r,units:[]};for(const[id,n,dp,use]of r.dets)D[id]={id,n,dp,use,of:r.army};for(const[id,n,cost,det,up]of r.enh)E[id]={id,n,cost,det,up:!!up}}else{U[r.id]=r;A[r.of].units.push(r)}}
/* the two battle sizes in the core rules. Anything smaller than 2,000 follows the 1,000 point line */
const limits=p=>p>=2000?{dp:3,enh:4,unit:3}:{dp:2,enh:2,unit:2};
const isChar=u=>u.k==='char'||!!u.c&&u.k!=='epic',prices=(u,q)=>q&&u.q||u.p;
const most=(u,L)=>u.k==='epic'?1:L.unit*(u.k==='line'||u.k==='transport'?2:1);
const enhFor=(u,l)=>u.k==='epic'?[]:Object.values(E).filter(e=>l.d.includes(e.det)&&(e.up||isChar(u)));
/* what each entry costs: the price can go up from the third copy or so */
function add(l,points){const n={},L=limits(points),out=[],P=[];let total=0;
 for(const x of l.u){const u=U[x.i];if(!u){out.push({x,gone:true,cost:0});P.push('A unit in this list is no longer in the catalogue. Remove it.');continue}
  const k=n[u.n]=(n[u.n]||0)+1,T=prices(u,x.q),t=[...T].reverse().find(t=>t[0]<=k)||T[0],i=Math.max(0,T[0][1].findIndex(o=>o[0]===x.s)),o=t[1].find(o=>o[0]===x.s)||t[1][i]||t[1][0];let c=o[1];const b=T[0][1][i]?.[1]??c;
  for(const[w,q]of Object.entries(x.w||{}))c+=(u.w?.find(g=>g[0]===w)?.[1]||0)*q;const e=E[x.e];if(e)c+=e.cost;total+=c;out.push({x,u,cost:c,size:T[0][1][i][0],extra:o[1]-b,e})}
 const say=(t,...v)=>P.push(t),dp=l.d.reduce((s,d)=>s+(D[d]?.dp||0),0),En=out.filter(o=>o.e),used=new Set(En.map(o=>o.e.id)),count=En.filter(o=>!o.e.up).length+[...used].filter(i=>E[i].up).length;
 if(total>points)say(`${total-points} points over the ${points.toLocaleString('en-GB')} limit.`);
 if(!l.d.length)say('Choose a detachment.');else if(dp>L.dp&&!(l.d.length===1&&points<2000))say(`${dp} detachment points used, and you have ${L.dp}.`);
 if(count>L.enh)say(`${count} enhancements, and the limit is ${L.enh}.`);
 for(const i of used){const c=En.filter(o=>o.e.id===i).length;if(c>(E[i].up?3:1))say(`${E[i].n} is taken ${c} times. The limit is ${E[i].up?3:1}.`)}
 for(const o of En)if(!l.d.includes(o.e.det))say(`${o.e.n} belongs to a detachment you have not chosen.`);
 const seen={};for(const o of out)if(o.u)(seen[o.u.n]??=[]).push(o.u);for(const[k,v]of Object.entries(seen)){const m=most(v[0],L);if(v.length>m)say(`${v.length} of ${k}. The limit is ${m}.`)}
 if(l.u.length&&!out.some(o=>o.u&&!o.x.q&&(o.u.k==='epic'||isChar(o.u))))say('Your warlord has to be a character, and there is none yet.');
 for(const o of out)if(o.u?.ch&&!o.x.q&&!o.u.ch.includes(l.ch))say(`${o.u.n} is for ${o.u.ch.join(' or ')} only.`);
 return{total,rows:out,dp,L,count,problems:[...new Set(P)],legends:out.filter(o=>o.u?.x).length}}
/* units on offer. A chapter's own version of a unit replaces the common one */
function offer(l,from,q,old){const a=A[from];if(!a)return[];const w=q.trim().toLowerCase().split(/\s+/).filter(Boolean),ok=a.units.filter(u=>(old||!u.x)&&(!u.ch||u.ch.includes(l.ch))),own=new Set(ok.filter(u=>u.ch).map(u=>u.n));return ok.filter(u=>(u.ch||!own.has(u.n))&&w.every(k=>u.n.toLowerCase().includes(k)))}
const chapters=a=>[...new Set((A[a]?.units||[]).flatMap(u=>u.ch||[]))].sort(),link=u=>`https://wahapedia.ru/wh40k11ed/factions/${A[u.of].slug}/${u.l}`,book=a=>`https://wahapedia.ru/wh40k11ed/factions/${A[a].slug}/`;
function text(l,points,who){const r=add(l,points);return[`${who}: ${A[l.a].n}${l.ch?' ('+l.ch+')':''}, ${r.total}/${points} points`,l.d.length?'Detachments: '+l.d.map(d=>`${D[d]?.n} (${D[d]?.dp})`).join(', '):'','',...r.rows.filter(o=>o.u).map(o=>`${o.u.n}, ${o.size}: ${o.cost}${Object.entries(o.x.w||{}).filter(x=>x[1]).map(([w,n])=>`, ${n} x ${w}`).join('')}${o.e?', '+o.e.n:''}`),'','Points from Wahapedia, '+date].join('\n')}
return{load,read,add,offer,chapters,link,book,text,limits,enhFor,prices,A,U,D,E,esc,ready:()=>!!date,date:()=>date}})();
