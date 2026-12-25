'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fail=m=>{$('lmsg').textContent=m};
if(!window.THREE)fail('The 3D engine did not load. Check your connection and reload.');
else try{start()}catch(e){console.error(e);fail('This browser could not start 3D graphics (WebGL). Try another browser or device.')}

function start(){
const T=THREE,V3=T.Vector3;T.ColorManagement.enabled=false;
/* ---------- saved state (this browser only) ---------- */
const KEY='hwo-galaxy-v1';let st={seed:'Hobby With Oli',hold:{},notes:{},opt:{},drift:{},wake:{},use:{},dev:{},size:'medium',fleets:null};
try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.seed)st={...st,...j}}catch(e){}
let sand=st;/* the free map, set aside while a campaign is on screen */
const save=()=>{if(PLAY.on)sand.opt=st.opt;try{localStorage.setItem(KEY,JSON.stringify(PLAY.on?sand:st))}catch(e){}};
const holder=w=>PLAY.on?(w.sys?.camp&&w.use?PLAY.holder(w.sys.id):'none'):FACTIONS[st.hold[w.key]]?st.hold[w.key]:w.holder0;
/* unclaimed worlds in a campaign still look lived in, by whoever is there in the free map */
const skin=w=>PLAY.on&&holder(w)==='none'?w.holder0:holder(w);
const level=w=>{const f=skin(w);if(f==='none')return 0;if(PLAY.on)return PLAY.level(w.sys,w)??baseLevel(w,w.holder0);return st.dev[w.key]??baseLevel(w,f)};
function rule(s){const m=s.worlds.find(w=>w.main)||s.worlds[0];s.now=holder(m);s.war=PLAY.on?PLAY.battleAt(s.id):new Set(s.worlds.filter(w=>w.use).map(holder).filter(h=>h!=='none')).size>1}

/* ---------- renderer ---------- */
const cv=$('gl'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;R.setClearColor(0x070609);
const lab=$('lab'),g2=lab.getContext('2d'),cam=new T.PerspectiveCamera(46,1,.05,4000);
let W=1,H=1,dpr=1,cap=innerWidth<760?1.75:2;
function size(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,cap);R.setPixelRatio(dpr);R.setSize(W,H,false);const d=Math.min(devicePixelRatio||1,2);lab.width=W*d;lab.height=H*d;g2.setTransform(d,0,0,d,0,0);cam.aspect=W/H;}
addEventListener('resize',size);size();
const small=()=>W<=760;
const col=h=>new T.Color(h),vec=(h,o=new V3())=>{const c=col(h);return o.set(c.r,c.g,c.b)};
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.18,'#aaa');g.addColorStop(.45,'#333');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const glow=(c,s,o=1)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));m.scale.setScalar(s);return m};
const ADD={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
const pxU={value:1},dprU={value:1},time={value:0};

/* ---------- galaxy scene ---------- */
const G=new T.Scene();
const RT=new T.WebGLRenderTarget(1024,1024,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
{const s=new T.Scene();s.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:QVS,fragmentShader:GAS_FS,depthTest:false})));R.setRenderTarget(RT);R.render(s,new T.Camera());R.setRenderTarget(null)}
const flat=(m,y,s=212)=>{const p=new T.Mesh(new T.PlaneGeometry(s,s),m);p.rotation.x=-Math.PI/2;p.position.y=y;return p};
const layer=(k,cut)=>new T.ShaderMaterial({vertexShader:LAYER_VS,fragmentShader:LAYER_FS,uniforms:{t:{value:RT.texture},k:{value:k},cut:{value:cut}},side:T.DoubleSide,...ADD});
[[0,.42,0],[1.6,.24,.05],[-1.6,.24,.05],[3.4,.2,.14],[-3.4,.2,.14],[5.6,.16,.32],[-5.6,.16,.32]].forEach(([y,k,c])=>G.add(flat(layer(k,c),y)));
const riftMat=new T.ShaderMaterial({vertexShader:LAYER_VS,fragmentShader:RIFT_FS,uniforms:{uT:time,k:{value:.8},pt:{value:RIFT.map(p=>new T.Vector2(...p))}},side:T.DoubleSide,...ADD});
G.add(flat(riftMat,.6,200));{const m=riftMat.clone();m.uniforms.uT=time;m.uniforms.k={value:.32};G.add(flat(m,3.2,200))}
G.add(glow(0xffc890,30,.3));
function points(P,C,S,k,mn){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('col',new T.Float32BufferAttribute(C,3));g.setAttribute('sz',new T.Float32BufferAttribute(S,1));
 const p=new T.Points(g,new T.ShaderMaterial({vertexShader:STAR_VS,fragmentShader:STAR_FS,uniforms:{px:pxU,mn:{value:mn},k:{value:k}},...ADD}));p.frustumCulled=false;return p}
{const r=rng('stars'),P=[],C=[],S=[],n=small()?24000:46000,gs=()=>(r()+r()+r()-1.5)/1.5;
 for(let i=0;i<n;i++){let d,a,y;const core=r()<.2;
  if(core){d=Math.pow(r(),1.6)*20;a=r()*6.283;y=gs()*7*Math.exp(-d/13)}
  else{d=8+Math.sqrt(r())*94;const arm=Math.floor(r()*2)*Math.PI;a=3.1*Math.log(d/106+.09)+arm+gs()*(r()<.35?2.6:.75);y=gs()*(2.2+3*Math.exp(-d/30))}
  P.push(Math.cos(a)*d,y,-Math.sin(a)*d);const t=r(),w=core?[1,.8,.56]:t<.62?[.66,.77,1]:t<.86?[1,.9,.74]:t<.94?[1,.55,.42]:[1,.62,.8],b=.3+r()*r()*.9;C.push(w[0]*b,w[1]*b,w[2]*b);S.push(.16+r()*r()*r()*.6)}
 /* rift embers, rising out of the disc */
 for(let i=0;i<(small()?2500:5000);i++){const x=-78+r()*170,z=riftY(x)+gs()*(4+7*Math.exp(-((x+61)**2)/160)),b=.4+r()*.7;P.push(x,gs()*6,-z);C.push(b,.18*b,.6*b);S.push(.2+r()*.35)}
 G.add(points(P,C,S,.85,1.3))}
const sky=(()=>{const r=rng('sky'),P=[],C=[],S=[];for(let i=0;i<3200;i++){const u=r()*2-1,a=r()*6.283,q=Math.sqrt(1-u*u),b=.25+r()*r()*.75;P.push(q*Math.cos(a)*1500,u*1500,q*Math.sin(a)*1500);C.push(b,b*(.85+r()*.15),b*(.8+r()*.2));S.push(2+r()*r()*7)}return points(P,C,S,.9,1.2)})();
/* Terra's beacon */
const beacon=new T.Group();beacon.position.set(-36,0,0);beacon.add(glow(0xffe6b0,13,.8));{const m=new T.Mesh(new T.CylinderGeometry(.03,.5,24,12,1,true),new T.MeshBasicMaterial({color:0xffe2a0,opacity:.28,side:T.DoubleSide,...ADD}));m.position.y=12;beacon.add(m)}G.add(beacon);
/* segmentum borders and names lying on the disc */
const seg=new T.Group();G.add(seg);
{const P=[],C=(cx,cy,r)=>{for(let i=0;i<160;i++)for(const k of[i,i+1])P.push(cx+Math.cos(k/160*6.2832)*r,0,-(cy+Math.sin(k/160*6.2832)*r))};C(-36,0,27);C(0,0,100);
 for(const a of[52,152,218,305]){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);let k=27;while(Math.hypot(-36+c*k,s*k)<100)k+=.5;P.push(-36+c*27,0,-s*27,-36+c*k,0,-s*k)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));seg.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0xe9dfc8,transparent:true,opacity:.3,depthWrite:false})))}
const segNames=[];
document.fonts?.load('700 60px "Grenze Gotisch"').catch(()=>{}).finally(()=>{for(const[n,x,y,w]of[['Segmentum Solar',-36,-20,38],['Segmentum Obscurus',-26,79,54],['Segmentum Pacificus',-78,-24,40],['Segmentum Tempestus',-30,-86,50],['Ultima Segmentum',42,-84,58]]){
 const c=document.createElement('canvas');c.width=1024;c.height=128;const q=c.getContext('2d');q.font='700 92px "Grenze Gotisch",Georgia,serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#e9dfc8';q.fillText(n,512,66,1010);
 const m=new T.Mesh(new T.PlaneGeometry(w,w/8),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(x,.2,-y);seg.add(m)}});

let things=[],minis=[],won=false,ships=[],flt=null,aim=null,stacks,stackEdge,view='control';
let S=[],byId={},sysPts,terr,routes,only=null;const dyn=new T.Group();G.add(dyn);
function wipe(o){omens=[];omenKey='';minis=[];ships=[];tiles=[];orr.clear();o.traverse(c=>{if(c.geometry&&!MODELS.keep(c.geometry)&&!ball.includes(c.geometry)&&c.geometry!==orbGeo&&c.geometry!==wakeGeo&&!c.isSprite)c.geometry.dispose();const m=c.material;if(m){if(m.map&&m.map!==glowTex)m.map.dispose();m.dispose()}});o.clear()}
/* who is in play. Runs again whenever the campaign's size or a system's place in it changes */
function plot(){for(const s of S)s.worlds=s.worlds.filter(w=>!w.thing);pickCampaign(S,st.size,st.use);placeThings(S,things,st.drift);for(const s of S)for(const w of s.worlds){w.sys=s;if(w.thing)w.use=true}S.forEach(rule);
 if(!st.fleets)st.fleets=firstFleets(S);else if(!st.v2&&!PLAY.on)st.fleets.push(...firstFleets(S).filter(f=>['marines','sisters','guard'].includes(f.f)&&!st.fleets.some(x=>x.id===f.id)));st.v2=1;
 if(!PLAY.on&&!st.v3){st.fleets.push(...firstFleets(S).filter(f=>BERTH[f.f]&&!st.fleets.some(x=>x.f===f.f)));st.v3=1}for(const f of st.fleets)if(!byId[f.at]?.camp){const o=byId[f.at]||S[0];f.at=S.filter(s=>s.camp).sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y))[0].id}}
function build(){
 wipe(dyn);S=buildGalaxy(st.seed);byId={};
 for(const s of S){byId[s.id]=s;s.p=new V3(s.x,s.h,-s.y);s.links=[];}
 const E=[];things=makeThings(st.seed);plot();for(const[a,b]of makeRoutes(S))E.push(...a.p.toArray(),...b.p.toArray());
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(E,3));routes=new T.LineSegments(g,new T.LineBasicMaterial({color:0xa9bce0,opacity:.5,transparent:true,depthWrite:false}));dyn.add(routes);
 g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(S.flatMap(s=>s.p.toArray()),3));
 for(const[n,k]of[['col',3],['sz',1],['dim',1],['war',1]])g.setAttribute(n,new T.Float32BufferAttribute(new Float32Array(S.length*k),k));
 sysPts=new T.Points(g,new T.ShaderMaterial({vertexShader:SYS_VS,fragmentShader:SYS_FS,uniforms:{px:pxU,dpr:dprU},transparent:true,depthWrite:false}));sysPts.frustumCulled=false;sysPts.renderOrder=5;
 terr=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowTex,opacity:.3,side:T.DoubleSide,...ADD}),S.length);terr.frustumCulled=false;
 stacks=new T.InstancedMesh(new T.CylinderGeometry(1.25,1.25,.62,6),new T.MeshBasicMaterial({transparent:true,opacity:.92}),S.length*4);stacks.frustumCulled=false;stacks.renderOrder=4;stackEdge=new T.InstancedMesh(new T.CylinderGeometry(1.34,1.34,.12,6),new T.MeshBasicMaterial({color:0x0b090c}),S.length*4);stackEdge.frustumCulled=false;stackEdge.renderOrder=4;
 dyn.add(terr,sysPts,stacks,stackEdge);models();paint();opts()}
/* small models of the hulks and fortresses, floating beside their system */
const zero=new V3();
function structMat(w,l){return new T.ShaderMaterial({vertexShader:STRUCT_VS,fragmentShader:STRUCT_FS,side:T.DoubleSide,uniforms:{uS:{value:new V3(w.seed%50,w.seed%31,w.seed%17)},style:{value:w.type==='hulk'?0:1},uT:time,hi:{value:1},oct:{value:5},rust:{value:1},sm:{value:0},wcol:{value:new V3()},sunC:{value:l.a},sunB:{value:l.b},sA:{value:l.pa},sB:{value:l.pb}}})}
function kitMat(f,l,seed=1){const m=structMat({seed,type:'hulk'},l),k=KIT[f];m.uniforms.rust.value=k.rust;m.uniforms.sm.value=k.sm;m.uniforms.wcol.value=new V3(...k.win);return m}
const mapLight={a:new V3(1.5,1.4,1.25),b:new V3(.5,.55,.8),pa:new V3(40,120,60),pb:new V3(-90,20,40)};
/* ---------- fleets on the map ---------- */
const WING=[[-.46,-.05,-.18,.38],[.48,.04,-.26,.38],[-.26,.14,-.66,.28],[.30,-.12,-.70,.28]];
function escorts(m){const R=m.geometry.userData.R,g=new T.Group();for(const[x,y,z,k]of WING){const e=new T.Mesh(m.geometry,m.material);e.scale.setScalar(k);e.position.set(x/R,y/R,z/R);e.renderOrder=m.renderOrder;g.add(e)}m.add(g);return g}
const wakeGeo=new T.CylinderGeometry(.015,.13,1,14,1,true).rotateX(-Math.PI/2).translate(0,0,-.5);
function shipModel(o){const m=new T.Mesh(MODELS.get('ship:'+LOOK_(o),1),kitMat(o.f,mapLight));m.renderOrder=7;const e=glow(KIT[o.f].eng,.62,.75);const R=m.geometry.userData.R;e.position.z=-.50/R;
 const w=new T.Mesh(wakeGeo,new T.ShaderMaterial({vertexShader:LAYER_VS,fragmentShader:WAKE_FS,uniforms:{uC:{value:vec(KIT[o.f].eng)}},side:T.DoubleSide,...ADD}));w.position.z=-.47/R;w.renderOrder=6;m.add(e,w);const esc=escorts(m);esc.visible=false;dyn.add(m);return{o,m,w,esc,p:new V3(),trip:null,ang:0}}
function fleets(){for(const s of ships){dyn.remove(s.m);s.m.traverse(o=>o.material?.dispose())}ships=[];yard=[];
 /* a hull takes a moment to build, so new ones join the map one per frame */
 for(const f of st.fleets)if(still||PLAY.on||MODELS.has('ship:'+LOOK_(f)+1))ships.push(shipModel(f));else yard.push(f)}
let yard=[],tock=false;
function launch(f){const i=f?yard.indexOf(f):0;if(i<0||!yard.length)return;const[o]=yard.splice(i,1);ships.push(shipModel(o))}
/* a picture of one ship, for the panels */
const shots=new Map();let booth=null;
function portrait(f,h){const id=h?painted(f,h):f;if(shots.has(id))return shots.get(id);const w=600,k=250;
 if(!booth){const s=new T.Scene(),c=new T.PerspectiveCamera(15,w/k,.1,50);c.position.set(4.1,1.5,2.3);c.lookAt(0,.06,0);booth={s,c,t:new T.WebGLRenderTarget(w,k,{samples:4}),v:document.createElement('canvas')};booth.v.width=w;booth.v.height=k}
 const B=booth,m=new T.Mesh(MODELS.get('ship:'+id,1),kitMat(id,{a:new V3(1.75,1.65,1.5),b:new V3(.55,.62,.95),pa:new V3(60,90,70),pb:new V3(-60,10,-50)})),e=glow(KIT[id].eng,.62,.8);m.scale.setScalar(.86);e.position.z=-.50/m.geometry.userData.R;m.add(e);B.s.add(m);
 const old=R.getRenderTarget();R.setRenderTarget(B.t);R.clear();R.render(B.s,B.c);const px=new Uint8Array(w*k*4);R.readRenderTargetPixels(B.t,0,0,w,k,px);R.setRenderTarget(old);B.s.remove(m);m.material.dispose();e.material.dispose();
 const x=B.v.getContext('2d'),im=x.createImageData(w,k);for(let y=0;y<k;y++)im.data.set(px.subarray((k-1-y)*w*4,(k-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);const u=B.v.toDataURL('image/jpeg',.86);if(shots.size>40)shots.delete(shots.keys().next().value);shots.set(id,u);return u}
const shipPic=(f,h)=>{try{return`<img class="port" src="${portrait(f,h)}" alt="${esc(FACTIONS[f].n)} ship in these colours" width="300" height="125">`}catch(e){return''}}
const fleetsAt=s=>st.fleets.filter(f=>f.at===s.id);
const _d=new V3();
function sail(dt){const k=Math.min(3.9,Math.max(1.5,C.d*.0215)),n={},near=C.d<78;for(const s of ships){const at=byId[s.o.at],i=n[at.id]=(n[at.id]??-1)+1;s.m.visible=!only||s.o.f===only;
  if(s.trip){const t=s.trip;t.t+=dt/t.time;const q=Math.min(1,t.t),e=q*q*(3-2*q)*(t.path.length-1),j=Math.min(t.path.length-2,Math.floor(e)),f=e-j,a=t.path[j].p,b=t.path[j+1].p;_d.copy(b).sub(a);s.p.copy(a).addScaledVector(_d,f);s.p.y+=k*.7+Math.sin(f*Math.PI)*1.5;
   let r=Math.atan2(_d.x,_d.z)-s.m.rotation.y;r=Math.atan2(Math.sin(r),Math.cos(r));s.m.rotation.y+=r*Math.min(1,dt*7);if(t.follow)A.t.copy(s.p);if(q>=1){dyn.remove(t.line);t.line.geometry.dispose();t.line.material.dispose();s.trip=null;s.home=null;t.done?.()}}
  else{if(!still&&flt!==s.o)s.ang+=dt*.12;const a=2.6+i*1.35+s.ang,q=Math.max(k*1.25,orr.has(at)?4:0),x=Math.cos(a)*q,z=-Math.sin(a)*q;_d.set(at.p.x+x,at.p.y+k*.35,at.p.z+z);const go=s.home===at.id||still?1:1-Math.exp(-dt*2.2);if(go<1){s.p.lerp(_d,go);if(s.p.distanceTo(_d)<.25)s.home=at.id}else{s.p.copy(_d);s.home=at.id}s.m.rotation.y=Math.atan2(-Math.sin(a),-Math.cos(a))}
  /* close up, the flagship brings its escorts */
  s.esc.visible=near&&(s.o===flt||s.p.distanceToSquared(C.t)<900);
  s.w.scale.z=s.trip?3.4:.75+(still?0:.08*Math.sin(time.value*9+i));s.m.rotation.z+=((s.trip?.12*Math.sin(time.value*1.7):0)-s.m.rotation.z)*Math.min(1,dt*3);
  s.m.position.copy(s.p);s.m.scale.setScalar(k*(flt===s.o?1.25:1)*1)}}
function send(f,to){const path=route(byId[f.at],to);aim=null;if(!path||path.length<2){fly(f);return}const s=ships.find(s=>s.o===f);f.at=to.id;save();flt=f;
 const g=new T.BufferGeometry().setFromPoints(path.map(s=>s.p)),line=new T.Line(g,new T.LineBasicMaterial({color:FACTIONS[f.f].c,transparent:true,depthTest:false}));dyn.add(line);
 A.d=Math.min(A.d,58);s.trip={path,t:still?1:0,time:.7+path.length*.75,line,follow:true,done:()=>{if(flt===f)panel()}};panel();crumb()}
function fly(f){launch(f);PLAY.view='';flt=f;sys=null;won=false;aim=null;legend();if(mode==='galaxy'){const s=ships.find(x=>x.o===f),c=byId[f.at].p;A.t.copy(c);if(s&&!s.trip){const v=s.p.clone().sub(c);v.y=0;if(v.lengthSq()<1)v.set(-3.4,0,-2);A.t.addScaledVector(v.normalize(),2.6)}A.d=Math.min(A.d,small()?24:17);A.ph=Math.max(A.ph,1.05)}panel();crumb()}
/* ---------- close up, a system in play is a real little sun with its worlds going round it ---------- */
const orr=new Map(),orbGeo=(()=>{const P=[];for(let i=0;i<=72;i++)P.push(Math.cos(i/36*Math.PI),0,Math.sin(i/36*Math.PI));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));return g})();
function orrery(s){const g=new T.Group(),sun=vec(s.star[1]),l={a:sun.clone().lerp(new V3(1,1,1),.6).multiplyScalar(1.1),b:new V3(),pa:s.p,pb:new V3()},parts=[],k=.62*Math.min(1.45,s.star[2]),orb=(c,r)=>{const m=new T.Mesh(ball[0],new T.ShaderMaterial({vertexShader:VS,fragmentShader:SUN_FS,uniforms:{uT:time,uC:{value:vec(c)}}}));m.scale.setScalar(r);m.add(glow(col(c),5.4,.6));g.add(m);return m};
 if(s.twin){const a=orb(s.star[1],k*.72),b=orb(s.twin[1],.45*Math.min(1.45,s.twin[2]));parts.push(t=>{a.position.set(Math.cos(t*.5)*.55,0,-Math.sin(t*.5)*.55);b.position.set(-Math.cos(t*.5)*.6,0,Math.sin(t*.5)*.6)})}
 else if(s.star[3]==='hole'){const m=new T.Mesh(ball[0],new T.MeshBasicMaterial({color:0}));m.scale.setScalar(.36);const d=new T.Mesh(new T.RingGeometry(1.7,5.3,96,1),new T.ShaderMaterial({vertexShader:RING_VS,fragmentShader:DISC_FS,uniforms:{uT:time,uC:{value:sun}},side:T.DoubleSide,...ADD}));d.scale.setScalar(.33);d.rotation.x=-1.42;g.add(m,d)}
 else orb(s.star[1],k);
 s.worlds.filter(w=>w.use&&!w.thing).slice(0,3).forEach((w,i)=>{const R=1.65+i*.62,r=TYPES[w.type].big?.34:.25,m=new T.Mesh(ball[0],planetMat(w.type,w.seed,{r,l})),u=m.material.uniforms;u.oct.value=5;m.scale.setScalar(r);
  const f=skin(w),n=level(w);u.city.value=TYPES[w.type].band||!KIT[f]?0:[0,.05,.26,.6,1][n];if(KIT[f])vec(KIT[f].city,u.cityC.value);
  if((TYPES[w.type].atmA??1)>.2){const h=new T.Mesh(ball[0],new T.ShaderMaterial({vertexShader:VS,fragmentShader:ATM_L_FS,uniforms:{atm:u.atm,atmA:u.atmA,sA:{value:s.p}},side:T.BackSide,...ADD}));h.scale.setScalar(1.12);m.add(h)}
  if(KIT[f]&&n>2&&!TYPES[w.type].band){const d=MODELS.dev(MODEL_(f),n,w.seed);d.ground?.dispose();if(d.orbit){const q=new T.Mesh(d.orbit,kitMat(f,l));q.rotation.set(.3,0,.2);m.add(q);parts.push((t,dt)=>q.rotateY(dt*.12))}}
  const c=new T.Line(orbGeo,new T.LineBasicMaterial({color:FACTIONS[holder(w)].c,transparent:true,opacity:.5,depthWrite:false}));c.scale.setScalar(R);g.add(c,m);parts.push((t,dt)=>{const a=w.phase+t*(.22-.05*i);m.position.set(Math.cos(a)*R,0,-Math.sin(a)*R);m.rotation.y+=dt*.12})});
 g.position.copy(s.p);dyn.add(g);return{g,parts}}
function shut1(s){const o=orr.get(s);dyn.remove(o.g);o.g.traverse(c=>{if(c.geometry&&c.geometry!==orbGeo&&!ball.includes(c.geometry)&&!c.isSprite)c.geometry.dispose();c.material?.dispose()});orr.delete(s);mark(s,1)}
const mark=(s,on)=>{const a=sysPts.geometry.attributes.dim;a.setX(S.indexOf(s),on?(only&&s.now!==only?.13:1):.0);a.needsUpdate=true};
function closeUp(dt){const q=Math.min(1,Math.max(.22,(C.d-12)/110));beacon.children[0].material.opacity=.8*q;beacon.children[1].material.opacity=.28*q;const on=C.d<78,want=new Set();if(on)for(const s of S)if(s.camp&&!(only&&s.now!==only)&&Math.hypot(s.x-C.t.x,s.y+C.t.z)<C.d*.62+4)want.add(s);
 for(const s of[...orr.keys()])if(!want.has(s))shut1(s);let made=0;for(const s of[...want].sort((a,b)=>a.p.distanceToSquared(C.t)-b.p.distanceToSquared(C.t)).slice(0,small()?8:14))if(!orr.has(s)&&made++<(still?99:1)){orr.set(s,orrery(s));mark(s,0);pile(true)}
 const t=still?0:time.value;for(const o of orr.values()){for(const f of o.parts)f(t,still?0:dt)}}
/* settlements for the development view */
let tiles=[];
function plant(){for(const t of tiles){dyn.remove(t.m);t.m.material.dispose()}tiles=[];if(view!=='dev')return;for(const s of S){if(!s.camp||only&&s.now!==only||!KIT[s.now])continue;const n=Math.max(...s.worlds.filter(w=>w.use&&holder(w)===s.now).map(level));if(!(n>0))continue;const m=new T.Mesh(MODELS.get('tile:'+MODEL_(s.now),n),kitMat(s.now,mapLight));m.renderOrder=5;dyn.add(m);tiles.push({m,s,n})}}
function settle(){const k=Math.min(3.3,Math.max(.75,C.d*.0165));for(const t of tiles){const up=orr.has(t.s)?1.5:.2;t.m.position.set(t.s.p.x,t.s.p.y+up+k*.12,t.s.p.z);t.m.scale.setScalar(k*(.72+t.n*.09));t.m.rotation.y=still?0:time.value*.12}}
function models(){orr.clear();omenSync();fleets();for(const m of minis){dyn.remove(m.m);m.m.traverse(o=>o.material?.dispose())}const l=mapLight;
 minis=things.map(w=>{const m=new T.Mesh(MODELS.get(w.type,w.seed),structMat(w,l));m.renderOrder=6;m.rotation.set(w.tilt,w.phase,w.tilt*.5);if(w.type==='fortress')m.add(glow(0x7a6cff,3.4,.5));dyn.add(m);return{w,s:w.at,m,p:new V3()}})}
/* ---------- anomalies ---------- */
let omens=[],omenKey='',flares=[];const omenList=()=>PLAY.on?ANOMALY.live(PLAY.c):(st.anom||[]).filter(a=>ANOMALY.KINDS[a.k]&&byId[a.s]?.camp&&(!a.to||byId[a.to]?.camp)),omenAt=s=>omenList().find(a=>a.s===s.id||a.to===s.id),kitX={time,kitMat,light:mapLight};
const heat=a=>a.left==null?.35:Math.max(0,1-(a.left-1)/3);
/* a new free map starts with three to look at */
function seedOmens(){if(PLAY.on||st.anom)return;const r=rng('omens '+st.seed),L=S.filter(s=>s.camp&&s.rank>0&&!s.worlds.some(w=>w.thing)&&!st.fleets.some(f=>f.at===s.id));st.anom=['nebula','hive','hole'].flatMap(k=>L.length?[{k,s:L.splice(Math.floor(r()*L.length),1)[0].id}]:[])}
function omenSync(){seedOmens();const L=omenList(),G0=PLAY.on?PLAY.c.gates||[]:[],key=JSON.stringify([L.map(a=>[a.k,a.s,a.to,a.left]),G0]);if(key===omenKey)return;omenKey=key;
 for(const o of omens){dyn.remove(o.g);o.g.traverse(c=>{if(c.geometry&&!MODELS.keep(c.geometry)&&!c.isSprite)c.geometry.dispose();c.material?.dispose()})}omens=[];
 const put=(k,s,a,small)=>{const m=OMENS.make(k,kitX,{heat:heat(a)});dyn.add(m.g);omens.push({...m,k,s:byId[s],a,small})},rope=(a,b)=>{const l=new T.Line(new T.BufferGeometry().setFromPoints([byId[a].p,byId[b].p]),new T.LineBasicMaterial({color:0x6fe0ff,transparent:true,opacity:.75,depthWrite:false}));dyn.add(l);omens.push({g:l,line:true,update(){}})};
 for(const a of L){put(a.k,a.s,a);if(a.to){put(a.k,a.to,a);rope(a.s,a.to)}}for(const[a,b]of G0)if(byId[a]&&byId[b]){put('gate',a,{},1);put('gate',b,{},1);rope(a,b)}}
/* a cloud wraps its system. Solid things stand beside it, on the side the hulks and ships leave free */
const WRAP={nebula:1,storm:1,beacon:1,hive:1};
function drift(dt){for(const o of omens){if(o.line)continue;const near=orr.has(o.s),k=Math.min(o.k==='nebula'?13:o.k==='storm'?9:6.5,Math.max(2.1,C.d*(o.k==='nebula'?.068:WRAP[o.k]?.042:.036)))*(o.small?.55:1),w=WRAP[o.k];o.g.scale.setScalar(k);o.g.position.copy(o.s.p);if(!w){const d=near?3.2+k:k*.95;o.g.position.x-=d;o.g.position.y+=k*.35}else if(near)o.g.position.y+=.2;o.r=k;o.g.visible=!only;o.update(still?0:time.value,dt,cam)}
 for(const f of[...flares]){f.t+=dt/f.life;const q=f.t;f.a.scale.setScalar(4+q*34);f.a.material.opacity=Math.max(0,1-q)*1.1;f.b.scale.setScalar(1+q*17);f.b.material.opacity=Math.max(0,1-q)*.8;if(q>=1){dyn.remove(f.a,f.b);f.a.material.dispose();f.b.geometry.dispose();f.b.material.dispose();flares.splice(flares.indexOf(f),1)}}}
function burst(id,c){if(still||!byId[id]||mode!=='galaxy')return;const a=glow(col(c),4,1),b=new T.Mesh(new T.RingGeometry(.93,1,96),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,...ADD}));b.rotation.x=-Math.PI/2;a.position.copy(byId[id].p);b.position.copy(a.position);dyn.add(a,b);flares.push({a,b,t:0,life:2.6})}
function float(dt){const k=Math.min(3.4,Math.max(1.45,C.d*.0195));for(const o of minis){const far=orr.has(o.s)?2.6:0;o.p.copy(o.s.p);o.p.x+=Math.max(k*1.05,far);o.p.y+=Math.max(k*1.05,far*.55)+(still?0:Math.sin(time.value*.5+o.w.phase)*.12*k);o.m.position.copy(o.p);o.m.scale.setScalar(k);o.m.visible=!only||holder(o.w)===only;if(!still)o.m.rotation.y+=dt*.22}}
const WORTH={Manpower:'#f0c75e',Industry:'#ff7d45',Supply:'#8fd15a',Fuel:'#5fb4ff',Faith:'#fff0c8',Recruits:'#e0607a',Relics:'#b58cff',Biomass:'#e36bd0'},best=s=>s.worlds.filter(w=>w.use).sort((a,b)=>worth(b)-worth(a))[0]||s.worlds[0];
let pk=0;
/* the stacks shrink as you zoom in, so they never swallow the star */
function pile(force){const k=Math.min(1.25,Math.max(.3,C.d*.0072));if(!stacks||!force&&(view==='control'||Math.abs(k/pk-1)<.03))return;pk=k;const m=new T.Matrix4();S.forEach((s,i)=>{for(let q=0;q<4;q++){const h=q<s.n?k:0,y=s.p.y+k*(1.3+q*.8)+(orr.has(s)?1:0);m.makeScale(h,h,h).setPosition(s.p.x,y,s.p.z);stacks.setMatrixAt(i*4+q,m);m.setPosition(s.p.x,y-.36*k,s.p.z);stackEdge.setMatrixAt(i*4+q,m)}});stacks.instanceMatrix.needsUpdate=stackEdge.instanceMatrix.needsUpdate=true}
function paint(){const a=sysPts.geometry.attributes,m=new T.Matrix4(),c=new T.Color();
 S.forEach((s,i)=>{rule(s);c.set(FACTIONS[s.now].c);a.col.setXYZ(i,c.r,c.g,c.b);a.sz.setX(i,!s.camp?.42:s.rank===0?1.9:1.5);a.dim.setX(i,!s.camp?(st.opt.back===false?0:.6):only&&s.now!==only?.13:1);if(!s.camp)a.col.setXYZ(i,.62,.60,.58);a.war.setX(i,s.camp&&s.war?1:0);
  const n=!s.camp||only&&s.now!==only?0:view==='worth'?s.worlds.filter(w=>w.use).reduce((m,w)=>Math.max(m,worth(w)),0):0;s.n=n;for(let q=0;q<4;q++){const e=new T.Color(view==='worth'?WORTH[gives(best(s))]:FACTIONS[s.now].c);e.lerp(new T.Color(1,1,1),q*.1);stacks.setColorAt(i*4+q,e)}
  const k=!s.camp||(only&&s.now!==only)||s.now==='none'?0:34;m.makeScale(k,1,k).setPosition(s.x,-.3,-s.y);terr.setMatrixAt(i,m);terr.setColorAt(i,c)});
 for(const k in a)a[k].needsUpdate=true;terr.instanceMatrix.needsUpdate=true;terr.instanceColor.needsUpdate=true;pile(true);stacks.instanceColor.needsUpdate=true;stacks.visible=stackEdge.visible=view==='worth';for(const s of[...orr.keys()])shut1(s);plant();legend()}
function legend(){const n={};S.forEach(s=>{if(s.camp)n[s.now]=(n[s.now]||0)+1});$('legend').innerHTML=`<button data-won="1" aria-pressed="${won&&!sys&&!flt&&!PLAY.view}"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/></svg>Wonders</button>`+(PLAY.on?[...PLAY.c.players.map(p=>'p_'+p.id),'none']:SIDES_()).map(k=>[k,FACTIONS[k]]).map(([k,f])=>`<button data-f="${k}" aria-pressed="${only===k}"><i style="background:${f.c}"></i>${esc(f.n)} <b>${n[k]||0}</b></button>`).join('')}
$('legend').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.won){won=!(won&&!sys&&!flt&&!PLAY.view);PLAY.view='';const f=()=>{sys=null;flt=null;aim=null;panel();crumb();legend()};if(mode==='galaxy')f();else{leave(f)}return}const x=$('legend').scrollLeft;only=only===b.dataset.f?null:b.dataset.f;if(mode!=='galaxy')leave();paint();$('legend').scrollLeft=x};

/* ---------- camera ---------- */
const C={t:new V3(),d:300,th:0,ph:.9},A={t:new V3(-2,0,4),d:150,th:0,ph:.86};let ox=0,oy=0,fast=1;
const home=()=>{A.t.set(0,0,8);A.d=Math.max(172,(W/H<1?178:215)/Math.min(W/H,1.5));A.th=0;A.ph=.8};
const lim=()=>mode==='galaxy'?[7,620]:world?[world.w.r*1.45,world.w.r*16]:[6,150];
function camera(dt){const k=still?1:1-Math.exp(-dt*4.2*fast);if(world)world.pivot.getWorldPosition(A.t);
 const[a,b]=lim();A.d=Math.min(b,Math.max(a,A.d));A.ph=Math.min(mode==='galaxy'?1.5:2.7,Math.max(.02,A.ph));
 C.t.lerp(A.t,k);C.d*=Math.pow(A.d/C.d,k);C.th+=(A.th-C.th)*k;C.ph+=(A.ph-C.ph)*k;
 cam.position.set(C.t.x+C.d*Math.sin(C.ph)*Math.sin(C.th),C.t.y+C.d*Math.cos(C.ph),C.t.z+C.d*Math.sin(C.ph)*Math.cos(C.th));cam.up.set(0,1,0);cam.lookAt(C.t);
 const open=!$('panel').hidden,k2=still?1:1-Math.exp(-dt*7);ox+=((open&&!small()?178:0)-ox)*k2;oy+=((open&&small()?H*.23-22:0)-oy)*k2;cam.setViewOffset(W,H,ox,oy,W,H);
 cam.near=mode==='galaxy'?.5:.03;cam.updateProjectionMatrix();cam.updateMatrixWorld();dprU.value=dpr;pxU.value=H*dpr/(2*Math.tan(cam.fov*Math.PI/360))}

/* ---------- planets ---------- */
function planetMat(type,seed,o={}){const t=TYPES[type],r=rng(seed),hs=(r()-.5)*.07,ls=(r()-.5)*.08,f=h=>{const c=col(h);c.offsetHSL(hs,(r()-.5)*.1,ls);return new V3(c.r,c.g,c.b)},u=v=>({value:v});
 return new T.ShaderMaterial({vertexShader:VS,fragmentShader:PLANET_FS,uniforms:{uS:u(new V3(r()*60,r()*60,r()*60)),c0:u(f(t.c[0])),c1:u(f(t.c[1])),c2:u(f(t.c[2])),c3:u(f(t.c[3])),seaC:u(f(t.seaC)),cloudC:u(vec(t.cloudC)),atm:u(vec(t.atm)),cityC:u(vec(t.cityC)),crackC:u(vec(t.crackC||'#000')),gridC:u(vec(t.gridC||'#000')),
  sunC:u(o.l.a),sunB:u(o.l.b),sA:u(o.l.pa),sB:u(o.l.pb),uT:time,uR:u(o.r||1),uF:u(1.15+r()*.9),sea:u(t.sea<0?-1:Math.min(.8,Math.max(.12,t.sea+(r()-.5)*.16))),ice:u(t.ice?Math.max(.02,t.ice+(r()-.5)*.14):0),cloud:u(t.cloud?Math.max(.08,t.cloud+(r()-.5)*.2):0),city:u(t.city),crack:u(t.crack||0),crater:u(t.crater||0),band:u(t.band||0),grid:u(t.grid||0),shatter:u(t.shatter||0),atmA:u(t.atmA??1),hi:u(1),oct:u(5)}})}
const ball=[new T.SphereGeometry(1,48,32),new T.SphereGeometry(1,112,72)];
let sys=null,world=null,mode='galaxy',X=null,anim=0,busy=false;
function system(s){
 const sc=new T.Scene(),ws=[],[,sc0,sr]=s.star,sr2=3.1*sr,sun=vec(sc0),white=new V3(1,1,1),sl=sun.clone().lerp(white,.72);
 sc.add(sky);const back=new T.Mesh(new T.PlaneGeometry(2400,2400),layer(.2,0));back.rotation.set(-1.25,.3,.4);back.position.set(0,-620,0);sc.add(back);
 const kind=s.star[3],tw=s.twin,l={a:sl,b:new V3(),pa:new V3(),pb:new V3()},suns=[],ex=[];let r0=sr2;
 const orbM=(c,r)=>{const g=new T.Group(),m=new T.Mesh(ball[0],new T.ShaderMaterial({vertexShader:VS,fragmentShader:SUN_FS,uniforms:{uT:time,uC:{value:vec(c)}}}));m.scale.setScalar(r);g.add(m,glow(col(c),r*7.5,.75),glow(col(c),r*19,.22));sc.add(g);return g};
 const lamp=c=>{const p=new T.PointLight(c,tw?2.1:3,0,0);sc.add(p);return p};
 if(tw){const r1=2.5*sr,r2=2.5*tw[2],gap=(r1+r2)*1.45,m=r1*r1+r2*r2;sl.copy(sun).lerp(white,.5).multiplyScalar(.82);l.b.copy(vec(tw[1])).lerp(white,.4).multiplyScalar(.7);
  suns.push({g:orbM(sc0,r1),d:gap*r2*r2/m,p:l.pa,l:lamp(col(sc0).lerp(new T.Color(1,1,1),.5))},{g:orbM(tw[1],r2),d:-gap*r1*r1/m,p:l.pb,l:lamp(col(tw[1]).lerp(new T.Color(1,1,1),.4))});r0=Math.max(gap*r2*r2/m+r1,gap*r1*r1/m+r2)}
 else if(kind==='hole'){const r=1.5,rm=(fs,o={})=>new T.ShaderMaterial({fragmentShader:fs,uniforms:{uT:time,uC:{value:sun}},side:T.DoubleSide,...ADD,...o});lamp(0xffffff);
  sc.add(new T.Mesh(ball[0],new T.MeshBasicMaterial({color:0x000000})));sc.children.at(-1).scale.setScalar(r);
  const d=new T.Mesh(new T.RingGeometry(1.7,5.3,160,1),rm(DISC_FS,{vertexShader:RING_VS}));d.scale.setScalar(r);d.rotation.x=-Math.PI/2+.12;sc.add(d);
  const h=new T.Mesh(new T.PlaneGeometry(6,6),rm(LENS_FS,{vertexShader:LAYER_VS}));h.scale.setScalar(r);sc.add(h,glow(col(sc0),r*16,.3));ex.push(()=>h.quaternion.copy(cam.quaternion));r0=r*5.3-1}
 else{orbM(sc0,sr2);lamp(0xffffff);if(kind==='pulsar'){const g=new T.Group();for(const k of[1,-1]){const b=new T.Mesh(new T.CylinderGeometry(3.2,.15,46,28,1,true).translate(0,23,0),new T.ShaderMaterial({vertexShader:LAYER_VS,fragmentShader:BEAM_FS,uniforms:{uC:{value:sun}},side:T.DoubleSide,...ADD}));b.rotation.x=k<0?Math.PI:0;g.add(b)}g.rotation.order='YXZ';g.rotation.x=.5;sc.add(g);ex.push(dt=>{if(!still)g.rotation.y+=dt*.9})}}
 sc.add(new T.AmbientLight(0xffffff,.05));
 let a=r0+4.5;const crew=fleetsAt(s).map(f=>({name:f.name,type:'fleet',key:'fleet/'+f.id,seed:7,r:1.1,fleet:f,use:true,holder0:f.f,moons:0,ring:false,tilt:0,phase:rng(f.id+s.id)()*6.28,spin:0,thing:true}));
 [...s.worlds,...crew].forEach((w,i)=>{const T0=TYPES[w.type],rad=w.r;a+=rad+(w.ring?rad*1.3:0)+.8;const dist=a;a+=rad+(w.ring?rad*1.3:0)+1.5;
  const pivot=new T.Group(),tilt=new T.Group();pivot.add(tilt);tilt.rotation.z=w.tilt;tilt.rotation.x=w.tilt*.6;
  const mat=w.fleet?kitMat(w.fleet.f,l):T0.obj?structMat(w,l):planetMat(w.type,w.seed,{r:rad,l}),mesh=new T.Mesh(w.fleet?MODELS.get('ship:'+LOOK_(w.fleet),1):T0.obj?MODELS.get(w.type,w.seed):ball[1],mat);mesh.scale.setScalar(rad);tilt.add(mesh);
  if(w.type==='hulk'){const q=rng(w.seed+3),P=[],Cc=[],Z=[];for(let j=0;j<500;j++){const t=q()*6.283,d=rad*(.7+q()*1.3),b=.25+q()*.5;P.push(Math.cos(t)*d,(q()+q()-1)*rad*.8,Math.sin(t)*d);Cc.push(b,b*.88,b*.74);Z.push(.008+q()*q()*.05)}const b=points(P,Cc,Z,1.3,1);tilt.add(b,glow(0x2f9a6c,rad*3.4,.13))}
  if(w.type==='fortress')tilt.add(glow(0x6a5cff,rad*4.6,.34));
  if(w.fleet){escorts(mesh);const e=KIT[w.fleet.f].eng;const R=mesh.geometry.userData.R;for(const[x,y,z,k]of[[0,0,0,1],...WING]){const q=glow(e,.34*k/R,.8);q.position.set(x/R,y/R,(z-.50*k)/R);mesh.add(q)}}
  /* development: buildings on the ground, lights at night, stations and rings above */
  let dv=null;const T1=mat.uniforms,b0=w.fleet||T0.obj?null:{city:T1.city.value,cityC:T1.cityC.value.clone(),crack:T1.crack.value,crackC:T1.crackC.value.clone(),grid:T1.grid.value,gridC:T1.gridC.value.clone()};
  const grow=()=>{if(!b0||!w.use)return;if(dv){for(const o of[dv.g,dv.o])if(o){o.parent.remove(o);o.geometry.dispose();o.material.dispose()}dv=null}
   const f=skin(w),n=level(w),k=KIT[f];T1.city.value=0;T1.crack.value=b0.crack;T1.crackC.value.copy(b0.crackC);T1.gridC.value.copy(b0.gridC);if(w.type!=='tomb')T1.grid.value=w.type==='forge'?b0.grid:0;if(!n)return;
   const lit=[0,.05,.26,.6,1][n];if(BASE_(f)==='tyranids'){if(!b0.crack)T1.crackC.value.set(.7,.24,1);T1.crack.value=Math.max(b0.crack,[0,.12,.3,.55,.9][n])}else if(BASE_(f)==='chaos'){T1.city.value=lit*.8;if(!b0.crack)T1.crackC.value.set(1,.16,.06);T1.crack.value=Math.max(b0.crack,[0,0,.12,.3,.55][n])}else if(BASE_(f)==='necrons'){if(w.type!=='tomb'){T1.grid.value=[0,.12,.4,.8,1.2][n];T1.gridC.value.set(.22,1,.62)}}else T1.city.value=lit;
   if(T0.band)T1.city.value=T1.crack.value=0;vec(k.city,T1.cityC.value);
   const d=MODELS.dev(MODEL_(f),n,w.seed,!!T0.band);dv={};const mk=(g,p)=>{if(!g)return null;const m=new T.Mesh(g,kitMat(f,l,w.seed));p.add(m);return m};dv.g=mk(d.ground,mesh);dv.o=mk(d.orbit,tilt);if(dv.o){dv.o.scale.setScalar(rad);dv.o.rotation.set(.32,0,.18)}};
  const devSpin=dt=>{if(dv?.o)dv.o.rotateY(dt*.07)};
  let wake=null;if(w.type==='tomb'){const t=MODELS.tomb(w.seed,glow);mesh.add(t.ground);t.orb.scale.setScalar(rad);tilt.add(t.orb);wake=k=>{t.wake(k);mat.uniforms.grid.value=[.1,.55,1.25][k]};wake(tombState(w))}
  if(T0.shatter){const core=new T.Mesh(ball[0],new T.ShaderMaterial({vertexShader:VS,fragmentShader:CORE_FS,uniforms:{uT:time}}));core.scale.setScalar(rad*.82);tilt.add(core);
   const q=rng(w.seed+5),im=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({color:0x8d8176,flatShading:true}),150),m=new T.Matrix4(),e=new T.Euler(),qu=new T.Quaternion(),v=new V3();
   for(let j=0;j<150;j++){const th=q()*6.283,d=rad*(1.12+Math.pow(q(),1.7)*1.3),z=rad*(.7*q()+.1)*(q()<.8?1:-1),k=rad*(.012+Math.pow(q(),5)*.09);v.set(Math.cos(th)*d,z,Math.sin(th)*d);if(v.length()<rad*1.12)v.setLength(rad*(1.14+q()*.3));e.set(q()*6,q()*6,q()*6);m.compose(v,qu.setFromEuler(e),new V3(k,k*(.6+q()*.6),k));im.setMatrixAt(j,m)}tilt.add(im)}
  if((T0.atmA??1)>.2){const am=new T.Mesh(ball[0],new T.ShaderMaterial({vertexShader:VS,fragmentShader:ATM_FS,uniforms:{atm:mat.uniforms.atm,atmA:mat.uniforms.atmA},side:T.BackSide,...ADD}));am.scale.setScalar(rad*(T0.big?1.07:1.11));tilt.add(am)}
  let ring=null;if(w.ring){const c=T0.c;ring=new T.Mesh(new T.RingGeometry(1.35,2.4,128,1),new T.ShaderMaterial({vertexShader:RING_VS,fragmentShader:RING_FS,uniforms:{uC:{value:new V3()},uR:{value:rad},s:{value:w.seed%97},a:{value:vec(c[1])},b:{value:vec(c[2]).lerp(white,.35)}},transparent:true,depthWrite:false,side:T.DoubleSide}));ring.scale.setScalar(rad);ring.rotation.x=-Math.PI/2+.28;tilt.add(ring)}
  const moons=[];for(let j=0;j<w.moons;j++){const q=rng(w.seed+j+9),mr=Math.min(rad*.17,.08+q()*.14),mm=new T.Mesh(ball[0],planetMat('barren',w.seed+j+1,{r:mr,l}));mm.material.uniforms.oct.value=3;mm.scale.setScalar(mr);pivot.add(mm);moons.push({m:mm,d:rad*(w.ring?2.75:2.05)+j*.6,a:q()*6.283,s:.16+q()*.2,i:(q()-.5)*.7})}
  sc.add(pivot);const P=[];for(let j=0;j<=200;j++)P.push(Math.cos(j/100*Math.PI)*dist,0,Math.sin(j/100*Math.PI)*dist);
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(P,3));const orbit=new T.Line(lg,new T.LineBasicMaterial({color:w.use?FACTIONS[holder(w)].c:'#8d8a84',transparent:true,opacity:w.use?.5:.14,depthWrite:false}));sc.add(orbit);
  grow();ws.push({grow,devSpin,wake,w,pivot,tilt,mesh,mat,ring,moons,orbit,dist,a:w.phase,s:.5/Math.pow(dist,1.1)})});
 const q=rng('belt'+s.key);if(q()<.5){const P=[],Cc=[],Z=[],d=a+1.5;for(let i=0;i<1500;i++){const t=q()*6.283,e=d+(q()+q()-1)*2.2,b=.25+q()*.4;P.push(Math.cos(t)*e,(q()-.5)*.8,Math.sin(t)*e);Cc.push(b,b*.9,b*.78);Z.push(.05+q()*.14)}const b=points(P,Cc,Z,1.2,1);sc.add(b);a=d+3}
 return{s,sc,ws,suns,ex,r:a,ta:s.h*7}}
const tombState=w=>st.wake[w.key]??(w.canon?2:w.seed%3);
function tick(dt){if(!X)return;const run=st.opt.spin===false||still?0:1;X.go=(X.go??1)+((world?0:run)-(X.go??1))*Math.min(1,dt*3);
 X.ta+=dt*run*.22;for(const u of X.suns){u.g.position.set(Math.cos(X.ta)*u.d,0,-Math.sin(X.ta)*u.d);u.p.copy(u.g.position);u.l.position.copy(u.p)}for(const f of X.ex)f(dt*run);
 for(const p of X.ws){p.a+=p.s*dt*X.go;p.pivot.position.set(Math.cos(p.a)*p.dist,0,-Math.sin(p.a)*p.dist);if(p.w.fleet)p.mesh.rotation.y=Math.atan2(-Math.sin(p.a),-Math.cos(p.a));else p.mesh.rotation.y+=p.w.spin*dt*run;p.devSpin(dt*run);
  p.ring&&p.pivot.getWorldPosition(p.ring.material.uniforms.uC.value);
  for(const m of p.moons){m.a+=m.s*dt*run;m.m.position.set(Math.cos(m.a)*m.d,Math.sin(m.a)*m.d*m.i,-Math.sin(m.a)*m.d);m.m.visible=world===p||cam.position.distanceTo(p.pivot.position)<40}
  const px=p.w.r*pxU.value/Math.max(.1,cam.position.distanceTo(p.pivot.position));p.mat.uniforms.oct.value=px>260?7:px>110?6:px>40?5:3;p.mat.uniforms.hi.value=px>40?1:.4}}

/* ---------- moving between levels ---------- */
function warp(mid){if(busy)return;if(still){mid();return}busy=true;const w=$('warp'),t0=performance.now();let done=false;
 const f=n=>{const k=(n-t0)/620;if(k>=1&&!done){done=true;try{mid()}finally{fast=1}}w.style.opacity=k<1?Math.pow(Math.max(0,(k-.35)/.65),2):Math.max(0,1-(k-1)*1.3);if(k<1.8)requestAnimationFrame(f);else{w.style.opacity=0;busy=false}};requestAnimationFrame(f)}
function select(s){if(aim&&s){if(s.camp)PLAY.on?PLAY.target(s):send(aim,s);return}if(s&&PLAY.view)PLAY.view='';flt=null;sys=s;won=false;legend();if(mode==='galaxy'&&s){A.t.copy(s.p);A.d=Math.min(A.d,34);A.ph=Math.min(1.15,Math.max(A.ph,.85))}panel();crumb()}
function enter(s,w){if(busy)return;PLAY.view='';flt=null;aim=null;if(won){won=false;legend()}const go=()=>{drop();sys=s;X=system(s);omenIn(s);mode='system';world=null;tick(0);frameSys(true);if(w)focus(w.fleet&&!w.name?X.ws.find(p=>p.w.fleet===w.fleet).w:w);panel();crumb()};
 if(mode==='galaxy'){sys=s;A.t.copy(s.p);A.d=7;fast=1.6}warp(go)}
function omenIn(s){const a=omenAt(s),k=a?a.k:PLAY.on&&(PLAY.c.gates||[]).some(g=>g.includes(s.id))?'gate':null;if(!k)return;const m=OMENS.make(k,kitX,{heat:heat(a||{})}),r=X.r*(WRAP[k]?.95:.5);m.g.scale.setScalar(r);m.g.position.set(-.62*X.r-r*.5,-X.r*.16,-1.05*X.r-r*.6);X.sc.add(m.g);X.ex.push(dt=>m.update(still?0:time.value,dt,cam))}
function frameSys(jump){A.t.set(0,0,0);A.d=Math.min(150,X.r*(W/H<1?2.9:1.95));A.th=.5;A.ph=1.12;if(jump){C.t.copy(A.t);C.d=A.d*2.2;C.th=A.th-1;C.ph=.7}}
function drop(){if(X){X.sc.remove(sky);X.sc.traverse(o=>{if(o.geometry&&!ball.includes(o.geometry)&&!MODELS.keep(o.geometry))o.geometry.dispose();if(o.isInstancedMesh)o.dispose();const m=o.material;if(m)m.dispose()});X=null}}
function leave(then){if(busy)return;const s=sys;world=null;warp(()=>{drop();mode='galaxy';A.t.copy(s.p);A.d=60;A.th=0;A.ph=.9;C.t.copy(s.p);C.d=9;C.th=.4;C.ph=1;sys=s;panel();crumb();if(typeof then==='function'){home();then()}})}
/* a hulk drops back into the warp and comes out somewhere else; the view follows it */
function jump(w){if(busy)return;st.drift[w.key]=(st.drift[w.key]||0)+1;placeThings(S,things,st.drift);save();models();paint();enter(w.at,w)}
function focus(w){const p=X.ws.find(p=>p.w===w);world=p;const v=p.pivot.position,sunA=Math.atan2(-v.x,-v.z);let th=sunA+.95;while(th-C.th>Math.PI)th-=6.2832;while(th-C.th<-Math.PI)th+=6.2832;A.th=th;A.ph=w.thing?1.12:1.28;if(w.fleet){A.th-=.4;A.ph=1.14}else if(w.thing)p.mesh.rotation.y=A.th+1.15-p.tilt.rotation.y;A.d=w.r*(w.ring?6.4:w.fleet?(small()?4.4:3.7):w.thing?(small()?3.4:2.75):4.3)*(small()?1.5:1);panel();crumb()}
function back(){if($('dlg').open)return;if(mode==='system'){if(world){world=null;frameSys();panel();crumb()}else leave()}else{if(aim){aim=null;panel();if(PLAY.on)PLAY.refresh();return}if(PLAY.view&&!sys&&!flt&&!won){PLAY.closed();return}sys=null;won=false;flt=null;panel();home();crumb();legend()}}
function crumb(){$('views').hidden=mode!=='galaxy';$('key').hidden=mode!=='galaxy'||view==='control';$('crumb').innerHTML=mode==='galaxy'?'<h1>Galaxy map</h1>':`<button data-a="g">Galaxy</button><span aria-hidden="true">›</span>`+(world?`<button data-a="s">${esc(sys.name)}</button><span aria-hidden="true">›</span><h1>${esc(world.w.name)}</h1>`:`<h1>${esc(sys.name)}</h1>`)}
$('crumb').onclick=e=>{const a=e.target.dataset.a;if(a==='g')leave();if(a==='s'){world=null;frameSys();panel();crumb()}};

/* ---------- dossier ---------- */
const people=n=>n<0?'Quadrillions':n<1?'None':n>=1e9?(n/1e9).toFixed(n<1e10?1:0)+' billion':n>=1e6?(n/1e6).toFixed(n<1e7?1:0)+' million':n>=1e4?Math.round(n/1e3)+' thousand':String(Math.round(n/10)*10||10);
const dot=f=>`<i style="background:${FACTIONS[f].c}"></i>`;
const shut='<button id="shut" data-a="shut" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
let hid=false;
function wonders(){const row=(s,i,n,x)=>`<li><button data-v="${esc(s.id)}" data-i="${i}">${dot(i<0?s.now:holder(s.worlds[i]))}<span>${esc(n)}</span><small>${esc(x)}</small></button></li>`,of=k=>things.filter(w=>w.type===k).map(w=>row(w.at,w.at.worlds.indexOf(w),w.name,'at '+w.at.name)).join(''),sec=(t,h)=>h?`<h3>${t}</h3><ul class="rows">${h}</ul>`:'';
 const L=S.filter(s=>s.camp||s.star[3]).sort((a,b)=>a.rank-b.rank||(a.name<b.name?-1:1)),tombs=L.flatMap(s=>s.worlds.map((w,i)=>w.type==='tomb'&&w.use?row(s,i,w.name,['Dormant','Stirring','Awake'][tombState(w)]):'')).join('');
 return shut+`<h2>Wonders</h2><p class="sub">The strangest things in this galaxy. Tap one to go there.</p>`+sec('Anomalies',omenList().map(a=>row(byId[a.s],-1,ANOMALY.KINDS[a.k].n,'at '+byId[a.s].name)).join(''))+sec('Space hulks',of('hulk'))+sec('Blackstone Fortresses',of('fortress'))+sec('Necron tomb worlds',tombs)+sec('Black holes',L.filter(s=>s.star[3]==='hole').map(s=>row(s,-1,s.name,s.seg)).join(''))+sec('Pulsars',L.filter(s=>s.star[3]==='pulsar').map(s=>row(s,-1,s.name,s.seg)).join(''))+sec('Twin suns',L.filter(s=>s.twin).map(s=>row(s,-1,s.name,s.seg)).join(''))}
function fleetPanel(f){if(PLAY.on)return shut+PLAY.fleetHtml(f)+(world?'':'<div class="pn"><button data-a="look">See it up close</button></div>');const s=byId[f.at],k=FACTIONS[f.f],trip=ships.find(x=>x.o===f)?.trip;
 return shut+`<h2>${esc(f.name)}</h2><p class="sub">${esc(k.n)} fleet, ${trip?'under way to':'at'} ${esc(s.name)}</p>
 ${s.now!==f.f&&s.now!=='none'?`<p>${esc(s.name)} is held by ${esc(k===FACTIONS[s.now]?'them':FACTIONS[s.now].n)}. ${trip?'Expect a fight.':'There may be a battle to play.'}</p>`:''}
 <button class="go" data-a="aim">Choose a destination</button>
 <h3>One jump away</h3><ul class="rows">${s.links.map(o=>`<li><button data-to="${esc(o.id)}">${dot(o.now)}<span>${esc(o.name)}</span><small>${esc(FACTIONS[o.now].n)}</small></button></li>`).join('')}</ul>
 <label for="fname">Fleet name</label><input id="fname" maxlength="40" value="${esc(f.name)}"><label for="ffac">Belongs to</label><select id="ffac">${sideOptions(f.f)}</select><h3>Fleet colours</h3>${shipPic(f.f,f.h)}${paintBox('fleet',f.f,f.h)}
 <div class="pn"><button data-a="look">See it up close</button><button data-a="scrap">Remove fleet</button></div>`}
function panel(keepAt){const P=$('panel'),top=P.scrollTop;draw(P);if(keepAt===true)P.scrollTop=top}
function draw(P){$('aim').hidden=!aim;if(aim){$('aimt').textContent=PLAY.on?PLAY.aimText:'Tap a system to send '+aim.name+' there';P.hidden=true;document.body.classList.remove('open');return}
 const ff=world?.w.fleet||(!sys&&flt);if(ff){P.innerHTML=fleetPanel(ff);if(world)P.querySelector('[data-a=look]')?.remove();P.hidden=false;P.scrollTop=0;document.body.classList.add('open');return}
 if(PLAY.view&&!sys&&!won){P.innerHTML=shut+PLAY.html();P.hidden=false;P.scrollTop=0;document.body.classList.add('open');return}
 if(!sys&&won){P.innerHTML=wonders();P.hidden=false;P.scrollTop=0;document.body.classList.add('open');return}if(!sys||hid&&mode==='system'&&!world){P.hidden=true;document.body.classList.remove('open');return}
 const s=sys;let h=shut;
 if(world){const w=world.w,t=TYPES[w.type],f=holder(w),i=s.worlds.indexOf(w);
  h+=`<h2>${esc(w.name)}</h2><p class="sub">${t.n}, ${esc(s.name)} system</p>${w.use?`<p class="worth"><b>Worth ${worth(w)}</b> <span>${gives(w)}</span></p>`:''}${w.thing?(w.note?`<p>${esc(w.note)}</p>`:''):w.main&&s.note?`<p>${esc(s.note)}</p>`:''}
  ${PLAY.on?(w.use?`<p><b>${f==='none'?'Unclaimed':'Held by '+esc(FACTIONS[f].n)}.</b> ${w.thing||skin(w)==='none'?'':esc(LEVELS[skin(w)][level(w)])+'.'}</p>`:'<p>Background world. It has no effect on the campaign.</p>')+'<!--':w.use?'':`<p>Background world. It has no effect on the campaign.</p><button class="go" data-a="use">Bring it into the campaign</button><!--`}<label for="hold">Held by</label><select id="hold">${PLAY.on?'':sideOptions(f,true)}</select>
  ${!w.thing&&f!=='none'?`<label for="dev">Development</label><select id="dev">${LEVELS[f].map((n,k)=>`<option value="${k}"${k===level(w)?' selected':''}>${k}. ${esc(n)}</option>`).join('')}</select>`:''}${w.type==='tomb'?`<label for="wake">The tomb is</label><select id="wake">${['Dormant','Stirring','Awake'].map((n,k)=>`<option value="${k}"${k===tombState(w)?' selected':''}>${n}</option>`).join('')}</select>`:''}${w.type==='hulk'?'<button class="go" data-a="jump" style="margin-top:14px">Let it drift through the warp</button>':''}${PLAY.on&&w.use?'-->':''}
  <h3>Fighting here</h3><ul class="t">${w.table.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p style="margin-top:8px"><b>Conditions:</b> ${esc(w.cond)}.<br><b>Prize:</b> ${esc(w.why)}.</p>
  <label for="note">Battle notes</label><textarea id="note" maxlength="4000" placeholder="Who fought, who won, what burned">${esc(st.notes[w.key]||'')}</textarea>${w.use?'':'-->'}
  <h3>Survey</h3><dl>${w.thing?`<div><dt>Size</dt><dd>${w.km} km across</dd></div>`+(w.type==='hulk'?`<div><dt>Ships fused in</dt><dd>About ${w.ships}</dd></div><div><dt>Life signs</dt><dd>${w.life}</dd></div><div><dt>Warp jumps</dt><dd>${st.drift[w.key]||'None yet'}</dd></div>`:`<div><dt>Power</dt><dd>${w.power}</dd></div><div><dt>Built by</dt><dd>Nobody living</dd></div>`):`<div><dt>Population</dt><dd>${people(w.pop)}</dd></div><div><dt>Average temperature</dt><dd>${w.temp}°C</dd></div><div><dt>Diameter</dt><dd>${w.km.toLocaleString('en-GB')} km</dd></div><div><dt>Gravity</dt><dd>${w.g.toFixed(2)} g</dd></div><div><dt>Day length</dt><dd>${w.day.toFixed(1)} hours</dd></div><div><dt>Moons</dt><dd>${w.moons||'None'}</dd></div>`}</dl>
  <div class="pn"><button data-w="${(i+s.worlds.length-1)%s.worlds.length}">Previous world</button><button data-w="${(i+1)%s.worlds.length}">Next world</button></div>${!PLAY.on&&w.use&&!w.thing&&s.worlds.filter(x=>x.use&&!x.thing).length>1?'<div class="pn"><button data-a="unuse">Move to the background</button></div>':''}`}
 else{h+=`<h2>${esc(s.name)}</h2><p class="sub">${s.seg}, ${starName(s)}${s.war?', contested':''}</p>${s.note?`<p>${esc(s.note)}</p>`:''}
  ${PLAY.on?PLAY.sysHtml(s):''}${!PLAY.on&&s.camp?`<label for="omen">Anomaly here</label><select id="omen" style="margin-bottom:12px"><option value="">None</option>${Object.entries(ANOMALY.KINDS).map(([k,v])=>`<option value="${k}"${omenAt(s)?.k===k?' selected':''}>${v.n}</option>`).join('')}</select>${omenAt(s)?`<p>${ANOMALY.KINDS[omenAt(s).k].say}</p>`:''}`:''}${mode==='galaxy'?`<button class="${PLAY.on?'pl wide':'go'}" data-a="enter">Enter system</button>`:''}
  ${s.camp?`<h3>Worth fighting for</h3><ul class="rows">${s.worlds.map((w,i)=>w.use?`<li><button data-w="${i}">${dot(holder(w))}<span>${esc(w.name)}<em>${w.thing||skin(w)==='none'?TYPES[w.type].n:esc(LEVELS[skin(w)][level(w)])}</em></span><small>${worth(w)} ${gives(w)}</small></button></li>`:'').join('')}</ul>
  <h3>Fleets</h3><ul class="rows">${fleetsAt(s).map(f=>`<li><button data-f="${esc(f.id)}">${dot(f.f)}<span>${esc(f.name)}</span><small>${esc(FACTIONS[f.f].n)}</small></button></li>`).join('')||(PLAY.on?'<li><p>None here.</p></li>':'')}${PLAY.on?'':'<li><button data-a="raise"><i style="background:none;border:2px solid currentColor"></i><span>Add a fleet here</span></button></li>'}</ul>`:PLAY.on?'':'<p>Background system. It is scenery: no routes, no worlds to hold.</p><button class="go" data-a="usesys" style="margin-bottom:6px">Bring it into the campaign</button>'}
  ${s.worlds.some(w=>!w.use)?`<h3 class="q">Background worlds</h3><ul class="rows q">${s.worlds.map((w,i)=>w.use?'':`<li><button data-w="${i}"><span>${esc(w.name)}</span><small>${TYPES[w.type].n}</small></button></li>`).join('')}</ul>`:''}
  ${s.links.length?`<h3>Warp routes</h3><ul class="rows">${(PLAY.on?PLAY.links(s):s.links).map(o=>`<li><button data-s="${esc(o.id)}">${dot(o.now)}<span>${esc(o.name)}${PLAY.on?`<em>${PLAY.routeText(s.id,o.id)}</em>`:''}</span><small>${esc(FACTIONS[o.now].n)}</small></button></li>`).join('')}</ul>`:''}${!PLAY.on&&s.camp&&s.rank?'<div class="pn"><button data-a="unusesys">Move system to the background</button></div>':''}`}
 P.innerHTML=h;P.hidden=false;P.scrollTop=0;document.body.classList.add('open')}
$('panel').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.p){PLAY.act(d.p,d.x);return}
 if(d.a==='enter')enter(sys);
 else if(d.a==='jump')jump(world.w);
 else if(d.a==='aim'||d.to){const f=world?.w.fleet||flt,go=()=>{flt=f;sys=null;if(d.to)send(f,byId[d.to]);else{aim=f;A.t.copy(byId[f.at].p);A.d=110;panel();crumb()}};mode==='galaxy'?go():leave(go)}
 else if(d.a==='look'){const f=flt,s=byId[f.at];const t=ships.find(x=>x.o===f).trip;if(t){t.t=1;t.follow=false}enter(s,{fleet:f})}
 else if(d.a==='scrap'){const f=world?.w.fleet||flt,s=byId[f.at];st.fleets=st.fleets.filter(x=>x!==f);save();fleets();flt=null;mode==='galaxy'?select(s):enter(s)}
 else if(d.a==='raise'){const f=KIT[sys.now]?sys.now:'imperium',used=new Set(st.fleets.map(x=>x.name)),n={id:f+Date.now().toString(36),f,name:FLEETS[f].find(x=>!used.has(x))||FACTIONS[f].n+' fleet '+(st.fleets.length+1),at:sys.id};st.fleets.push(n);save();fleets();mode==='galaxy'?fly(n):enter(sys,{fleet:n})}
 else if(d.f){const f=st.fleets.find(x=>x.id===d.f);mode==='galaxy'?fly(f):focus(X.ws.find(p=>p.w.fleet===f).w)}
 else if(/^(un)?use(sys)?$/.test(d.a||'')){const on=d.a[1]!=='n',s=sys,w=world?.w;if(d.a.endsWith('sys'))st.use['sys/'+s.id]=on;else{st.use[w.key]=on;if(on&&!s.camp)st.use['sys/'+s.id]=true}save();const id=s.id;build();sys=byId[id];if(mode==='galaxy')select(sys);else enter(sys,w&&sys.worlds.find(x=>x.key===w.key))}
 else if(d.v){const s=byId[d.v];+d.i<0?select(s):enter(s,s.worlds[+d.i])}
 else if(d.a==='shut'){if(mode==='galaxy'){if(!sys&&!flt&&!won&&PLAY.view){PLAY.closed();return}if(!sys)won=false;flt=null;sys=null;panel();crumb();legend()}else if(world)back();else{hid=true;panel()}}
 else if(d.w){hid=false;const w=sys.worlds[+d.w];mode==='galaxy'?enter(sys,w):focus(w)}
 else if(d.s){const s=byId[d.s];mode==='galaxy'?select(s):enter(s)}};
$('panel').addEventListener('change',e=>{if(e.target.dataset.hue){const[k,slot]=e.target.dataset.hue.split('|'),v=e.target.value;if(k!=='fleet')return PLAY.paint(k,slot,v);const F=world?.w.fleet||flt,h=repaint(F.f,F.h,slot,v);if(h)F.h=h;else delete F.h;save();fleets();launch(F);const y=$('panel').scrollTop;if(world)enter(sys,{fleet:F});else panel(true);$('panel').scrollTop=y;return}
 if(PLAY.input(e,true))return;if(e.target.id==='note'&&PLAY.on&&world){PLAY.note(world.w.key,e.target.value);return}if(e.target.id==='omen'&&sys){const k=e.target.value,s=sys,far=S.filter(o=>o.camp&&o!==s&&!s.links.includes(o)&&!omenAt(o)).sort((a,b)=>Math.hypot(b.x-s.x,b.y-s.y)-Math.hypot(a.x-s.x,a.y-s.y));st.anom=(st.anom||[]).filter(a=>a.s!==s.id&&a.to!==s.id);if(k)st.anom.push({k,s:s.id,...(k==='gate'&&far[0]?{to:far[Math.min(far.length-1,4)].id}:{})});save();omenSync();if(mode==='galaxy'){panel(true);burst(s.id,k?ANOMALY.KINDS[k].c:'#ffffff')}else enter(s);return}
 if(e.target.id==='wake'&&world){st.wake[world.w.key]=+e.target.value;save();world.wake?.(+e.target.value);return}const F=world?.w.fleet||flt;if(e.target.id==='fname'){F.name=e.target.value.trim()||F.name;save();if(world)world.w.name=F.name;panel();crumb();return}
 if(e.target.id==='ffac'){F.f=e.target.value;delete F.h;save();fleets();launch(F);if(world)enter(sys,{fleet:F});else panel();return}
 if(e.target.id==='dev'&&world){st.dev[world.w.key]=+e.target.value;save();world.grow();paint();return}
 if(e.target.id!=='hold'||!world)return;const w=world.w,v=e.target.value;if(v===w.holder0)delete st.hold[w.key];else st.hold[w.key]=v;save();world.orbit.material.color.set(FACTIONS[v].c);world.grow();if(world.wake)world.wake(tombState(w));paint();const y=$('panel').scrollTop;panel();$('panel').scrollTop=y;$('hold').focus()});
$('views').onclick=e=>{const b=e.target.closest('button');if(!b)return;view=b.dataset.v;for(const x of $('views').children)x.setAttribute('aria-pressed',x===b);$('key').innerHTML=view==='dev'?'More tiers, more developed (1 to 4)':view==='worth'?Object.entries(WORTH).map(([n,c])=>`<span><i style="background:${c}"></i>${n}</span>`).join(''):'';$('key').hidden=view==='control';paint()};$('aimx').onclick=()=>{aim=null;panel();if(PLAY.on)PLAY.refresh()};
$('panel').addEventListener('input',e=>{if(PLAY.input(e)||PLAY.on)return;if(e.target.id!=='note'||!world)return;const k=world.w.key;if(e.target.value)st.notes[k]=e.target.value;else delete st.notes[k];save()});

/* ---------- search ---------- */
let hits=[],hi=0;
function find(){const q=$('q').value.trim().toLowerCase(),L=$('hits');if(!q){L.hidden=true;return}
 const all=[];for(const s of S){const n=s.name.toLowerCase();if(n.includes(q))all.push([n.startsWith(q)?s.rank:s.rank+10,s,null]);for(const w of s.worlds){const m=w.name.toLowerCase();if(m!==n&&m.includes(q)&&(w.canon||!n.includes(q)))all.push([(m.startsWith(q)?0:10)+(w.canon?1:5),s,w])}}
 hits=all.sort((a,b)=>a[0]-b[0]).slice(0,8);hi=0;L.hidden=false;L.innerHTML=hits.length?hits.map(([,s,w],i)=>`<li><button data-i="${i}"${i?'':' class="on"'}><b>${esc((w||s).name)}</b><small>${w?esc(s.name)+' system':(s.camp?esc(FACTIONS[s.now].n):'Background')}</small></button></li>`).join(''):'<li><p>No system or world by that name in this galaxy.</p></li>'}
function choose(i){const h=hits[i];if(!h)return;$('q').value='';$('hits').hidden=true;$('q').blur();hid=false;h[2]?enter(h[1],h[2]):mode==='galaxy'?select(h[1]):enter(h[1])}
$('q').oninput=find;$('q').onfocus=find;$('hits').onclick=e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.i)};
$('q').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')choose(hi);else if(e.key==='Escape'){$('q').value='';$('hits').hidden=true;$('q').blur()}else if(/^Arrow(Up|Down)$/.test(e.key)&&hits.length){e.preventDefault();hi=(hi+(e.key==='ArrowDown'?1:hits.length-1))%hits.length;[...$('hits').querySelectorAll('button')].forEach((b,i)=>b.classList.toggle('on',i===hi))}};

/* ---------- pointer, wheel and keys ---------- */
const pts=new Map();let moved=0,pin=0,mid=null,hov=null;
function pan(dx,dy){if(world)return;const k=C.d*2*Math.tan(cam.fov*Math.PI/360)/H,c=Math.cos(C.th),s=Math.sin(C.th),z=dy*k/Math.max(.35,Math.cos(C.ph));A.t.x-=dx*k*c+z*s;A.t.z-=-dx*k*s+z*c;const m=mode==='galaxy'?100:X.r,l=Math.hypot(A.t.x,A.t.z);if(l>m){A.t.x*=m/l;A.t.z*=m/l}}
function zoom(f,x,y){const d0=A.d,[a,b]=lim();A.d=Math.min(b,Math.max(a,A.d*f));if(x!=null&&!world&&f<1){const k=1-A.d/d0;pan(-(x-W/2+ox)*k*d0/C.d,-(y-H/2+oy)*k*d0/C.d)}}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)moved=0;else{moved=99;pin=0}$('hits').hidden=true;document.activeElement?.blur?.()};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p){if(e.pointerType==='mouse'){hov=hit(e.clientX,e.clientY,16);cv.classList.toggle('over',!!hov)}return}
 const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
 if(pts.size===1){if(e.buttons&2||e.buttons&4||e.shiftKey)pan(dx,dy);else if(moved>5){A.th-=dx*.0052;A.ph-=dy*.0045}}
 else if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(pin){zoom(pin/d);pan(m[0]-mid[0],m[1]-mid[1])}pin=d;mid=m}};
const up=e=>{if(!pts.delete(e.pointerId))return;pin=0;if(e.type==='pointerup'&&!pts.size&&moved<8&&e.button===0){const h=hit(e.clientX,e.clientY,e.pointerType==='mouse'?18:28);if(!h||busy)return;hid=false;if(h.o&&h.m)fly(h.o);else if(h.m&&mode==='galaxy')enter(h.s,h.w);else if(h.w)focus(h.w);else if(h===sys&&!$('panel').hidden)enter(h);else select(h)}};
cv.onpointerup=cv.onpointercancel=up;cv.oncontextmenu=e=>e.preventDefault();
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.max(-80,Math.min(80,e.deltaY*(e.deltaMode?20:1)))*.0022),e.clientX,e.clientY)},{passive:false});
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||$('dlg').open)return;const k=e.key;if(k==='Escape')back();else if(k==='+'||k==='=')zoom(.8);else if(k==='-')zoom(1.25);else if(e.target===cv||e.target===document.body){if(k==='ArrowLeft')A.th-=.2;else if(k==='ArrowRight')A.th+=.2;else if(k==='ArrowUp')A.ph-=.12;else if(k==='ArrowDown')A.ph+=.12;else return;e.preventDefault()}});
$('zi').onclick=()=>zoom(.7);$('zo').onclick=()=>{if(A.d>=lim()[1]*.98)back();else zoom(1.45)};$('tilt').onclick=()=>{if(A.ph<.2)A.ph=mode==='galaxy'?.86:1.12;else{A.ph=.03;if(mode==='galaxy'){A.th=0;if(C.d>140){A.t.set(0,0,4);A.d=Math.max(268,232/(W/H))}}}};
const _v=new V3(),_m=new V3();function proj(p){_v.copy(p).project(cam);return[(_v.x+1)*W/2,(1-_v.y)*H/2,_v.z<1&&_v.z>-1]}
function hit(x,y,tol){let best=null,bd=1e9;if(mode==='galaxy'){if(!aim)for(const o of ships){if(!o.m.visible)continue;const[a,b,ok]=proj(o.p),r=o.m.scale.x*pxU.value/dpr/cam.position.distanceTo(o.p),d=Math.hypot(a-x,b-y)-r*.8;if(ok&&d<Math.min(tol,8)&&d<bd){bd=d;best=o}}if(best)return best;if(!aim)for(const o of minis){if(!o.m.visible)continue;const[a,b,ok]=proj(o.p),r=o.m.scale.x*pxU.value/dpr/cam.position.distanceTo(o.p),d=Math.hypot(a-x,b-y)-r*.8;if(ok&&d<Math.min(tol,8)&&d<bd){bd=d;best=o}}if(best)return best;for(const s of S){if(only&&s.now!==only||!s.camp&&(aim||C.d>95||st.opt.back===false))continue;const[a,b,ok]=proj(s.p);if(!ok)continue;const d=Math.hypot(a-x,b-y)-(s.camp?6:-6);if(d<tol&&d<bd){bd=d;best=s}}}
 else if(X)for(const p of X.ws){const[a,b,ok]=proj(p.pivot.position);if(!ok)continue;const z=cam.position.distanceTo(p.pivot.position),r=p.w.r*pxU.value/dpr/z,d=Math.hypot(a-x,b-y)-r;if(d<tol&&d<bd&&p!==world){bd=d;best=p}}return best}

/* ---------- labels ---------- */
function labels(){g2.clearRect(0,0,W,H);const used=[],put=(t,x,y,px,c,force)=>{g2.font=px;const w=g2.measureText(t).width,h=17;if(x<-w||x>W+w||y<50||y>H)return false;const b=[x-w/2-3,y-h/2,w+6,h];if(!force&&used.some(u=>b[0]<u[0]+u[2]&&b[0]+b[2]>u[0]&&b[1]<u[1]+u[3]&&b[1]+b[3]>u[1]))return false;used.push(b);g2.lineWidth=4;g2.strokeStyle='rgba(7,6,9,.8)';g2.strokeText(t,x,y);g2.fillStyle=c;g2.fillText(t,x,y);return true};
 g2.textAlign='center';g2.textBaseline='middle';g2.lineJoin='round';const F='"Alegreya Sans",sans-serif';
 if(mode==='galaxy'){const ringC=PLAY.on?PLAY.rings():{},pulse=still?0:Math.sin(time.value*3)*1.5;for(const id in ringC){const[x,y,ok]=proj(byId[id].p);if(!ok)continue;g2.beginPath();g2.arc(x,y,13+pulse,0,7);g2.lineWidth=2.5;g2.strokeStyle=ringC[id];g2.stroke()}
  if(PLAY.on){for(const[id,c]of PLAY.homes()){const[x,y,ok]=proj(byId[id].p);if(!ok)continue;g2.save();g2.translate(x,y-15);g2.rotate(Math.PI/4);g2.fillStyle=c;g2.strokeStyle='#070609';g2.lineWidth=2;g2.fillRect(-4.5,-4.5,9,9);g2.strokeRect(-4.5,-4.5,9,9);g2.restore()}
   for(const m of PLAY.marks()){const a=byId[m.ids[0]].p,b=byId[m.ids.at(-1)].p,[x,y,ok]=proj(_m.copy(a).add(b).multiplyScalar(.5));if(!ok)continue;g2.beginPath();g2.arc(x,y,17+pulse,0,7);g2.lineWidth=3;g2.strokeStyle='#ff3b34';g2.stroke();put('Battle',x,y-27,'800 14px '+F,'#ff8a80',true)}}
  for(const o of omens){if(o.line||o.small||only)continue;const[x,y,ok]=proj(o.g.position);if(!ok)continue;const K=ANOMALY.KINDS[o.k],n=o.a.left,r=o.r*pxU.value/dpr/cam.position.distanceTo(o.g.position);put(K.n+(n&&PLAY.on?`, ${n} round${n===1?'':'s'}`:''),x,y-Math.max(20,r*(WRAP[o.k]?.62:.95))-8,'800 '+(small()?14:15)+'px '+F,K.c,!0)}
  const tier=s=>!s.camp?(st.opt.back===false?9:4):s.rank<1?0:1,max=C.d<46?4:C.d<(small()?200:260)?1:0,L=[];
  for(const s of S){const pri=s===sys?-2:s===hov?-1:tier(s);if(pri>=0&&(pri>max&&!(only===s.now)||only&&only!==s.now))continue;const[x,y,ok]=proj(s.p);if(ok)L.push([pri,s,x,y])}
  for(const o of ships){if(!o.m.visible||!(o.o===flt||hov===o||C.d<75||PLAY.on&&!small()))continue;const[x,y,ok]=proj(o.p);if(ok)put(o.o.name,x,y-o.m.scale.x*pxU.value/dpr/cam.position.distanceTo(o.p)-6,'700 14px '+F,o.o===flt?'#fff':FACTIONS[o.o.f].c,o.o===flt)}
  if(C.d<215)for(const o of minis){if(!o.m.visible)continue;const[x,y,ok]=proj(o.p);if(ok&&(hov===o||C.d<120||!small()))put(o.w.name,x,y-o.m.scale.x*pxU.value/dpr/cam.position.distanceTo(o.p)-7,'italic 700 14px '+F,o.w.type==='hulk'?'#ffb394':'#b9b2ff',hov===o)}
  L.sort((a,b)=>a[0]-b[0]);for(const[p,s,x,y]of L){if(s===sys&&!orr.has(s)){g2.beginPath();g2.arc(x,y,15,0,7);g2.lineWidth=2;g2.strokeStyle='#fff';g2.stroke()}
   put(s.name,x,y+Math.max(s.rank<2?19:15,orr.has(s)?1.15*pxU.value/dpr/cam.position.distanceTo(s.p)+12:0),(!s.camp?'500 13px ':s.rank===0?'800 16px ':'700 15px ')+F,p<0?'#fff':s.camp?'#e9dfc8':'#9d968a',p<0)}}
 else if(X)for(const p of X.ws){if(p===world)continue;const[x,y,ok]=proj(p.pivot.position);if(!ok)continue;const z=cam.position.distanceTo(p.pivot.position),r=p.w.r*pxU.value/dpr/z;if(world&&z>90)continue;put(p.w.name,x,y+r+15,(hov===p?'800 15px ':p.w.use?'700 15px ':'500 13px ')+F,hov===p?'#fff':p.w.fleet?FACTIONS[p.w.fleet.f].c:p.w.use?'#e9dfc8':'#8d877c',hov===p)}}

/* ---------- settings ---------- */
const OPT=['terr','route','seg','back','spin'];$('size').innerHTML=Object.entries(SIZES).map(([k,[n,c]])=>`<option value="${k}">${n}: ${c} systems</option>`).join('');$('size').onchange=e=>{st.size=e.target.value;save();const g=()=>{drop();world=null;mode='galaxy';sys=null;flt=null;won=false;hov=null;build();panel();crumb()};if(mode==='galaxy')g();else{$('dlg').close();warp(()=>{g();home()})}};
function opts(){for(const k of OPT)$('o-'+k).checked=st.opt[k]!==false;terr.visible=st.opt.terr!==false;routes.visible=st.opt.route!==false;seg.visible=st.opt.seg!==false}
for(const k of OPT)$('o-'+k).onchange=e=>{st.opt[k]=e.target.checked;save();opts();paint()};
function count(){const n=Object.keys(st.hold).length,m=Object.keys(st.notes).length;$('saved').textContent=`${n} ${n===1?'world has':'worlds have'} changed hands and ${m} ${m===1?'has':'have'} notes. Saved in this browser only.`;$('wipe').textContent='Reset all changes'}
$('opt').onclick=()=>{$('sandset').hidden=PLAY.on;$('sandset2').hidden=PLAY.on;$('seed').value=st.seed;$('size').value=st.size;count();$('dlg').showModal()};$('done').onclick=()=>$('dlg').close();
$('roll').onclick=()=>{$('seed').value=makeName(Math.random)+' '+Math.floor(Math.random()*900+100)};
$('gen').onclick=()=>{st.seed=$('seed').value.trim()||'Hobby With Oli';st.fleets=null;save();st.anom=null;$('dlg').close();const g=()=>{flt=null;aim=null;drop();world=null;won=false;mode='galaxy';sys=null;only=null;hov=null;build();home();panel();crumb()};warp(g)};
$('wipe').onclick=e=>{if(e.target.textContent!=='Tap again to reset'){e.target.textContent='Tap again to reset';return}Object.assign(st,{hold:{},notes:{},wake:{},drift:{},use:{},dev:{},anom:null,fleets:null});save();count();const g=()=>{drop();world=null;mode='galaxy';sys=null;flt=null;hov=null;build();home();crumb();panel()};g()};

/* ---------- what the campaign can ask of the map ---------- */
let order=null,going=[];
const MAP={S:()=>S,byId:()=>byId,seed:()=>sand.seed,hulks:()=>things.filter(w=>w.type==='hulk').map(w=>w.key),panel,aiming:()=>!!aim,pic:shipPic,burst,top:()=>{$('panel').scrollTop=0},
 home(){flt=null;if(mode==='galaxy'){sys=null;home();crumb();panel()}else leave(()=>{sys=null;panel();crumb()})},
 open(){const f=()=>{sys=null;flt=null;won=false;aim=null;panel();crumb();legend()};mode==='galaxy'?f():leave(f)},
 close(){sys=null;flt=null;won=false;aim=null;panel();crumb();legend()},
 select(id){if(byId[id])mode==='galaxy'?select(byId[id]):enter(byId[id])},fly(id){const f=st.fleets.find(f=>f.id===id);if(f){const go=()=>fly(f);mode==='galaxy'?go():leave(go)}},
 aim(id){const f=id&&st.fleets.find(f=>f.id===id);aim=f||null;if(f){const go=()=>{sys=null;flt=null;aim=f;A.t.copy(byId[f.at].p);A.d=Math.max(95,Math.min(130,A.d));A.ph=Math.min(A.ph,.75);panel();crumb()};mode==='galaxy'?go():leave(go)}},
 watch(ids){if(mode!=='galaxy')return;const c=new V3();for(const i of ids)c.add(byId[i].p);A.t.copy(c.multiplyScalar(1/ids.length));A.d=Math.max(70,Math.min(...[A.d,130]));A.ph=Math.min(A.ph,.85)},
 line(ids,c){if(order){dyn.remove(order);order.geometry.dispose();order.material.dispose();order=null}if(!ids)return;const L=ids.map(i=>byId[i].p.clone().add(new V3(0,.6,0))),g=new T.BufferGeometry().setFromPoints(L);order=new T.Line(g,new T.LineDashedMaterial({color:c,dashSize:2.2,gapSize:1.3,transparent:true,depthTest:false}));order.computeLineDistances();order.renderOrder=8;dyn.add(order)},
 /* every fleet flies at once. One caught on a route stops halfway along it */
 march(L,done){const go=()=>{sys=null;flt=null;home();panel();crumb();let n=0;going=[];const end=()=>{if(--n<=0){going=[];setTimeout(done,still?0:900)}};for(const m of L){const s=ships.find(s=>s.o.id===m.id);if(!s)continue;const path=m.ids.map(i=>byId[i]);if(m.mid)path.push({p:byId[m.mid[0]].p.clone().add(byId[m.mid[1]].p).multiplyScalar(.5)});
   const g=new T.BufferGeometry().setFromPoints(path.map(s=>s.p)),line=new T.Line(g,new T.LineBasicMaterial({color:FACTIONS[s.o.f].c,transparent:true,depthTest:false}));dyn.add(line);s.trip={path,t:still?1:0,time:1.8+path.length*.8,line,follow:false,done:end};going.push(s.trip);n++}if(!n)setTimeout(done,still?0:500)};mode==='galaxy'?go():leave(go)},
 skip(){for(const t of going)t.t=1},
 /* put a campaign on the map, or take it off again (null) */
 adopt(c){const was=PLAY.on,id=sys?.id,wk=world?.w.key,old=st;if(!was)sand=st;discharge();if(c)for(const p of c.players)enlist(p);PLAY.on=!!c;
  const F=c?c.players.filter(p=>c.at[p.id]).map(p=>({id:p.id,f:'p_'+p.id,name:p.fleet,at:c.at[p.id],look:p.f+p.c+(p.h||'')})):null,D=c?JSON.stringify(c.drift):'';
  st=c?{seed:c.seed,size:c.size,hold:{},notes:c.notes||{},opt:sand.opt,drift:c.drift||{},wake:{},use:{},dev:{},fleets:F,v2:1,D}:sand;
  if(!!c!==was||c&&(old.seed!==c.seed||old.size!==c.size)){order=null;only=null;const f=()=>{drop();world=null;mode='galaxy';sys=null;flt=null;aim=null;won=false;hov=null;build();crumb();panel()};f();home();return}
  if(!c)return;if(old.D!==D){placeThings(S,things,st.drift);for(const s of S)for(const w of s.worlds){w.sys=s;if(w.thing)w.use=true}orr.forEach((v,k)=>shut1(k));models()}
  else if(ships.length===F.length&&F.every(f=>ships.some(s=>s.o.id===f.id&&s.o.look===f.look))){for(const f of F)Object.assign(ships.find(s=>s.o.id===f.id).o,f);st.fleets=ships.map(s=>s.o)}else{flt=null;fleets()}
  omenSync();paint();if(X){for(const p of X.ws){if(p.w.fleet||!p.w.use)continue;p.orbit.material.color.set(FACTIONS[holder(p.w)].c);const k=skin(p.w)+level(p.w);if(p.k!==k){if(p.k)p.grow();p.k=k}}}}};

/* ---------- loop ---------- */
build();home();C.t.copy(A.t);C.d=A.d*1.9;C.th=-.9;C.ph=.35;crumb();
let last=performance.now(),slow=0;
function frame(dt){time.value+=dt;tick(dt);camera(dt);if(mode==='galaxy'){if(yard.length&&!(tock=!tock))launch();closeUp(dt);float(dt);drift(dt);sail(dt);settle();pile();if(sky.parent!==G)G.add(sky);R.render(G,cam)}else R.render(X.sc,cam);labels()}
function loop(n){const real=(n-last)/1000,dt=Math.min(.05,real);last=n;frame(dt);
 /* drop resolution on slow devices */
 if(real<.5){slow=slow*.95+(real>.03?.05:0);if(slow>.85&&cap>1){cap=Math.max(1,cap-.25);slow=0;size()}}
 if(!hold)requestAnimationFrame(loop)}
let hold=location.hash==='#still'||location.search==='?still';
frame(.016);$('load').classList.add('off');if(!hold)requestAnimationFrame(loop);
PLAY.attach(MAP);
window.galaxyMap={MAP,send,fly,route,st:()=>st,ships:()=>ships,view:v=>document.querySelector(`#views [data-v=${v}]`).click(),things:()=>things,S:()=>S,jump,frame,byId:()=>byId,enter,select,state:()=>({mode,sys:sys?.name,world:world?.w.name,cap,X,A,C}),focus:n=>focus(X.ws.find(p=>p.w.name===n).w)};
}
}
