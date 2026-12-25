'use strict';
/* Builds the space hulks, Blackstone Fortresses and Necron structures from simple solids and a seed. */
const MODELS=(()=>{
const T=window.THREE;if(!T)return{};
const cache=new Map(),box=()=>new T.BoxGeometry(1,1,1);
function collect(){const P=[],N=[],C=[];return{
 add(geo,m,c){const g=(geo.index?geo.toNonIndexed():geo.clone()).applyMatrix4(m),a=g.attributes;for(let i=0;i<a.position.array.length;i+=3){P.push(a.position.array[i],a.position.array[i+1],a.position.array[i+2]);N.push(a.normal.array[i],a.normal.array[i+1],a.normal.array[i+2]);C.push(...c)}g.dispose()},
 done(raw){let R=raw?1:0;if(!raw)for(let i=0;i<P.length;i+=3)R=Math.max(R,Math.hypot(P[i],P[i+1],P[i+2]));const g=new T.BufferGeometry(),Q=P.map(v=>v/R);g.userData.R=R;g.setAttribute('position',new T.Float32BufferAttribute(Q,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('col',new T.Float32BufferAttribute(C,3));g.setAttribute('ao',new T.Float32BufferAttribute(raw?new Float32Array(Q.length/3).fill(1):shade(Q,N),1));return g}}}
/* Baked contact shadow: fill a coarse grid with the model's surface, then ask how crowded the space just outside each corner is. */
function shade(P,N){const n=44,grid=new Float32Array(n*n*n),I=v=>Math.max(0,Math.min(n-1,Math.floor((v*.5+.5)*n))),id=(x,y,z)=>I(x)+n*(I(y)+n*I(z));
 for(let t=0;t<P.length;t+=9){const e=Math.max(Math.hypot(P[t+3]-P[t],P[t+4]-P[t+1],P[t+5]-P[t+2]),Math.hypot(P[t+6]-P[t],P[t+7]-P[t+1],P[t+8]-P[t+2])),k=Math.min(14,Math.ceil(e*n*.55));
  for(let i=0;i<=k;i++)for(let j=0;j<=k-i;j++){const u=k?i/k:0,v=k?j/k:0,w=1-u-v;grid[id(P[t]*w+P[t+3]*u+P[t+6]*v,P[t+1]*w+P[t+4]*u+P[t+7]*v,P[t+2]*w+P[t+5]*u+P[t+8]*v)]=1}}
 const out=new Float32Array(P.length/3),c=1/n*2;for(let i=0;i<out.length;i++){let d=0;const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=N[i*3],b=N[i*3+1],e=N[i*3+2];for(const s of[1.5,2.6,4])for(const[p,q,r]of DIRS)d+=grid[id(x+(a+p*.75)*c*s,y+(b+q*.75)*c*s,z+(e+r*.75)*c*s)];out[i]=1-.78*Math.min(1,d/15)}return out}
const DIRS=[[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const mat=(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
const HALF=Math.PI/2,ID=mat(0,0,0,1,1,1),SIDES=[-1,1];
const U={box:box(),cyl:new T.CylinderGeometry(1,1,1,14),taper:new T.CylinderGeometry(.18,1,1,4).rotateY(Math.PI/4),cone:new T.ConeGeometry(1,1,4),bell:new T.CylinderGeometry(.6,1,1,18,1,true),disc:new T.CylinderGeometry(1,1,.06,18),hex:new T.CylinderGeometry(1,1,1,6),egg:new T.SphereGeometry(1,20,13),bead:new T.SphereGeometry(1,10,7),oct:new T.OctahedronGeometry(1,0)};
/* a hull skin stretched over cross-sections. prof: points round the section; st: [z, width, height, lift] from tail to nose */
function loft(prof,st,smooth){const P=[],I=[],m=prof.length;for(const[z,w,h,y=0]of st)for(const[a,b]of prof)P.push(a*w,b*h+y,z);for(let i=0;i<st.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=a+m,d=b+m;I.push(a,b,d,a,d,c)}
 const cap=(i,f)=>{const[z,,,y=0]=st[i],k=P.length/3;P.push(0,y,z);for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;f?I.push(k,a,b):I.push(k,b,a)}};cap(0,0);cap(st.length-1,1);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);if(!smooth)g=g.toNonIndexed();g.computeVertexNormals();return g}
const ring=n=>Array.from({length:n},(_,i)=>[Math.cos(i/n*6.2832),Math.sin(i/n*6.2832)]);
const PROF={gothic:[[1,-.35],[1,.35],[.72,.8],[.34,1],[-.34,1],[-.72,.8],[-1,.35],[-1,-.35],[-.6,-.85],[-.2,-1.05],[.2,-1.05],[.6,-.85]],slab:[[1,-.7],[1,.7],[.8,1],[-.8,1],[-1,.7],[-1,-.7],[-.8,-1],[.8,-1]],round:ring(28),pill:ring(28).map(([x,y])=>[Math.sign(x)*Math.pow(Math.abs(x),.6),Math.sign(y)*Math.pow(Math.abs(y),.6)]),hex:ring(6),blade:[[1,0],[.3,.6],[0,1],[-.3,.6],[-1,0],[-.3,-.6],[0,-1],[.3,-.6]]};
/* a tapering tube through points: horns, tentacles, cables, ribs */
function horn(pts,r0,r1,seg=18,rad=8){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(c,seg,1,rad),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<=seg;i++){c.getPointAt(i/seg,v);const k=r0+(r1-r0)*i/seg;for(let j=0;j<=rad;j++){const q=i*(rad+1)+j;p.setXYZ(q,v.x+(p.getX(q)-v.x)*k,v.y+(p.getY(q)-v.y)*k,v.z+(p.getZ(q)-v.z)*k)}}return g}
/* colours of 2 and up mean "this part glows" */
const lit=(c,k=1)=>c.map(v=>2+v*k);
function rock(r,d=2){const g=new T.IcosahedronGeometry(1,d),p=g.attributes.position,s=r()*50;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.16*Math.sin(x*4+s)+.14*Math.sin(y*5+s*2)+.12*Math.sin(z*6.3+s*3+x*3);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g}
/* one wrecked ship, nose along +z, length 1 */
function ship(o,r,M,c,k0){const add=(g,m,k=1)=>o.add(g,M.clone().multiply(m),c.map(v=>v*k)),w=.09+r()*.05,h=w*(.75+r()*.4),kind=k0??r();
 if(kind<.16){add(U.egg,mat(0,0,0,w*.9,h*.8,.5));add(U.egg,mat(0,h*.6,-.12,w*.35,h*.7,.2),.8);for(const s of[-1,1])add(U.egg,mat(s*w*1.1,0,-.2,w*.18,h*.18,.26,0,s*.2),1.2);return}
 if(kind<.36){add(U.box,mat(0,0,0,w*.7,h*.5,.92));for(let i=0;i<5;i++)for(const s of[-1,1])add(U.cyl,mat(s*w*.75,0,-.32+i*.16,w*.42,.13,w*.42,Math.PI/2),.7+r()*.5);add(U.box,mat(0,h*.8,-.4,w*.8,h*1.1,.12),1.1);for(const s of[-1,1])add(U.bell,mat(s*w*.5,0,-.5,w*.3,.09,w*.3,Math.PI/2),.5);return}
 add(loft(PROF.gothic,[[-.38,w*.72,h*.5],[-.30,w*.84,h*.6],[.05,w*.8,h*.56],[.27,w*.6,h*.46]]),mat(0,0,0,1,1,1));add(U.box,mat(0,-h*.62,-.02,w*.8,h*.4,.5),.75);
 if(k0!=null||r()<.8){add(U.taper,mat(0,0,.37,w*1.05,.27,h*.75,Math.PI/2),1.08);add(U.box,mat(0,-h*.1,.42,w*.16,h*1.3,.2),.8)}
 const n=11;for(let i=0;i<n;i++)for(const s of[-1,1]){add(U.box,mat(s*w*.88,-h*.05,-.32+i*.052,w*.3,h*.5,.026),.62+r()*.5);if(i%2)add(U.cyl,mat(s*w*1.08,-h*.02,-.32+i*.052,.006,w*.5,.006,0,0,Math.PI/2),.6)}for(let i=0;i<14;i++)add(U.box,mat((r()-.5)*w*1.3,h*.5*(.9+r()*.3),-.34+r()*.58,w*(.08+r()*.22),h*(.1+r()*.25),.012+r()*.04),.6+r()*.6);
 for(let i=0;i<6;i++)add(U.box,mat(0,h*.62,.18-i*.07,w*(.35+r()*.3),h*(.25+r()*.45),.05),.8+r()*.4);
 let y=h*.55;for(let i=0;i<4;i++){const k=1-i*.2,e=h*(.5+r()*.25);add(U.box,mat(0,y+e/2,-.29,w*1.05*k,e,.13*k),1.1);y+=e}
 for(let i=0;i<3;i++)add(U.cone,mat((i-1)*w*.3,y+h*.5,-.29,w*.06,h*(.9+r()),w*.06),1.2);
 for(const s of[-1,0,1])add(U.bell,mat(s*w*.5,0,-.42,w*.26,.14,w*.26,Math.PI/2),.5)}
const HULLS=[[.36,.33,.30],[.42,.29,.20],[.27,.30,.33],[.44,.39,.28],[.25,.30,.20],[.36,.17,.14],[.50,.46,.40]];
function hulk(seed){const r=rng(seed),o=collect(),rk=[.29,.25,.22];
 o.add(rock(r),mat(0,0,0,.27,.23,.85,r()*.2,r()*.4,r()*6),rk);for(let i=0;i<6;i++){const k=.08+r()*.13;o.add(rock(r,2),mat((r()-.5)*.6,(r()-.5)*.5,(r()-.5)*1.3,k,k*.8,k*1.2,r()*6,r()*6,r()*6),rk.map(v=>v*(.8+r()*.5)))}
 for(let i=0;i<19;i++){const a=i*2.4+r()*.6,d=.12+r()*.27,L=(i<3?1.7:.6+r()*.75),wild=r()<.28,sp=wild?1.:.26;
  const M=mat(Math.cos(a)*d,Math.sin(a)*d*.85,(r()-.5)*(i<3?.7:1.7),L,L,L*(i<3?1.15:.9),(r()-.5)*2*sp,(r()-.5)*2*sp+(r()<.5?Math.PI:0),r()*6.283);ship(o,r,M,pick(r,HULLS))}
 for(let i=0;i<26;i++){const p=()=>[(r()-.5)*.62,(r()-.5)*.55,(r()-.5)*1.6],a=p(),b=a.map(v=>v+(r()-.5)*.55),m=a.map((v,j)=>(v+b[j])/2*1.25);o.add(horn([a,m,b],.006+r()*.008,.005,10,5),mat(0,0,0,1,1,1),[.2,.19,.18])}
 return o.done()}
/* our own take on a Blackstone Fortress: faceted core, broken hexagonal ring, long needles */
function fortress(seed){const r=rng(seed),o=collect(),c=[1,1,1];
 o.add(U.oct,mat(0,0,0,.36,.52,.36),c);o.add(U.oct,mat(0,.02,0,.42,.26,.42,0,.5236),c);o.add(U.oct,mat(0,0,0,.27,.40,.27,0,1.05),c);
 o.add(U.cone,mat(0,-.86,0,.10,1.15,.10,Math.PI),c);o.add(U.cone,mat(0,.72,0,.08,.80,.08),c);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a),z=Math.sin(a),L=i%2?.82:.56;
  o.add(U.cone,new T.Matrix4().makeRotationY(-a).multiply(mat(.32+L/2,0,0,.075,L,.055,0,0,-Math.PI/2)),c);
  for(const s of[-1,1])o.add(U.cone,new T.Matrix4().makeRotationY(-a-Math.PI/6).multiply(mat(.34,s*.26,0,.04,.44,.04,0,0,s>0?-.75:-Math.PI+.75)),c);
  if(i!==2){const b=a+Math.PI/6;o.add(U.box,new T.Matrix4().makeRotationY(-b).multiply(mat(.545,0,0,.05,.10,.50)),c);o.add(U.box,new T.Matrix4().makeRotationY(-b).multiply(mat(.545,.10,0,.03,.05,.34)),c);
   for(let j=0;j<4;j++)o.add(U.cone,new T.Matrix4().makeRotationY(-b).multiply(mat(.545,.13+.03*(j%2),-.15+j*.1,.016,.12+r()*.10,.016)),c)}}
 /* stepped shells, collars on the needles, crystal heart */
 for(let i=0;i<5;i++){const k=.40-i*.055;o.add(new T.CylinderGeometry(.82,1,1,8),mat(0,.055+i*.062,0,k,.050,k,0,i*.2),c);o.add(new T.CylinderGeometry(.82,1,1,8),mat(0,-.055-i*.062,0,k,.050,k,Math.PI,i*.2),c)}
 for(const y of[.42,.52,.62,-.45,-.58,-.71,-.84])o.add(U.hex,mat(0,y,0,.075-Math.abs(y)*.03,.014,.075-Math.abs(y)*.03,0,y*3),c);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,L=i%2?.82:.56,R=new T.Matrix4().makeRotationY(-a);for(let j=0;j<4;j++){const x=.42+j*L*.16,k=.060*(1-j*.2);o.add(U.hex,R.clone().multiply(mat(x,0,0,k,.012,k*.8,0,0,HALF)),c)}for(const s of SIDES)o.add(U.cone,R.clone().multiply(mat(.46,s*.055,0,.014,.20,.014,0,0,-HALF+s*.45)),c);o.add(U.oct,R.clone().multiply(mat(.36,0,0,.030,.030,.030)),lit([.5,.42,1],1.1));if(i!==2)for(let j=0;j<9;j++)o.add(U.box,new T.Matrix4().makeRotationY(-a-Math.PI/6).multiply(mat(.515,0,-.22+j*.055,.012,.15,.012)),c)}
 for(let i=0;i<70;i++){const q=r()*6.283,y=(r()-.5)*.62,d=(.40-Math.abs(y)*.55)*(1+r()*.06);o.add(U.box,mat(Math.cos(q)*d,y,Math.sin(q)*d,.02+r()*.04,.01+r()*.05,.02+r()*.04,0,-q),c)}
 for(let i=0;i<46;i++){const a=r()*6.283,y=(r()-.5)*1.1,d=.62+r()*.34,k=.012+Math.pow(r(),3)*.045;o.add(U.oct,mat(Math.cos(a)*d,y*.7,Math.sin(a)*d,k,k*(2+r()*2),k,(r()-.5),0,(r()-.5)),c)}
 return o.done()}

/* ---------- faction ships, nose along +z ---------- */
const at=(M,o)=>(g,m,c)=>o.add(g,M.clone().multiply(m),c);

/* shared fittings */
function engine(add,x,y,z,k,dark,glow){add(U.bell,mat(x,y,z,k,k*1.25,k,HALF),dark);add(U.bell,mat(x,y,z,k*.86,k*1.2,k*.86,HALF),dark.map(v=>v*.5));add(U.disc,mat(x,y,z+k*.30,k*.74,k,k*.74,HALF),glow);for(let i=0;i<3;i++)add(U.cyl,mat(x,y,z-k*.45+i*k*.36,k*(1.02-i*.13),k*.10,k*(1.02-i*.13),HALF),dark.map(v=>v*1.35))}
function turret(add,x,y,z,k,c,d,up=1,n=2){add(U.cyl,mat(x,y+up*k*.18,z,k*.62,k*.36,k*.62),d);add(loft(PROF.slab,[[-.5,.46,.26],[.1,.52,.30],[.5,.34,.2]]),mat(x,y+up*k*.55,z,k,k,k),c);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*k*.30;add(U.cyl,mat(x+u,y+up*k*.58,z+k*1.0,k*.075,k*1.3,k*.075,HALF),d);add(U.cyl,mat(x+u,y+up*k*.58,z+k*1.62,k*.11,k*.16,k*.11,HALF),d)}}
function spire(add,x,y,z,k,h,c,g){let e=y;for(let i=0;i<3;i++){const w=k*(1-i*.24),q=h*(.26-i*.03);add(U.box,mat(x,e+q/2,z,w,q,w),c);for(const a of SIDES)for(const b of SIDES)add(U.box,mat(x+a*w*.5,e+q*.55,z+b*w*.5,w*.16,q*1.15,w*.16),c.map(v=>v*.8));add(U.box,mat(x,e+q,z,w*1.12,h*.018,w*1.12),g);e+=q}add(U.cone,mat(x,e+h*.16,z,k*.30,h*.34,k*.30,0,HALF/2),g);add(U.cyl,mat(x,e+h*.40,z,k*.03,h*.26,k*.03),g)}
/* the long gothic warship both the Imperium and its traitors fly */
function warship(add,r,a,b,g,win,o={}){
 const H=[[-.42,.075,.066],[-.38,.092,.080],[-.20,.094,.082],[-.17,.084,.074],[.10,.080,.070],[.13,.086,.076],[.24,.080,.074],[.33,.060,.062]];add(loft(PROF.gothic,H),ID,a);
 for(const z of[-.37,-.185,-.02,.12,.25])add(loft(PROF.gothic,[[z,.099,.088],[z+.014,.099,.088]]),ID,g);
 for(const s of SIDES){add(U.box,mat(s*.088,-.004,-.03,.028,.070,.44),b);add(U.box,mat(s*.100,.036,-.03,.020,.008,.45),g);add(U.box,mat(s*.100,-.040,-.03,.020,.008,.45),g);
  for(let i=0;i<15;i++){const z=-.235+i*.029;add(U.box,mat(s*.107,-.002,z,.016,.066,.007),a.map(v=>v*.85));if(i<14){add(U.cyl,mat(s*.118,.014,z+.0145,.0052,.052,.0052,0,0,HALF),b.map(v=>v*.7));add(U.cyl,mat(s*.114,-.018,z+.0145,.0065,.040,.0065,0,0,HALF),b.map(v=>v*.7))}}
  for(let i=0;i<9;i++)add(horn([[s*.060,.070,-.215+i*.047],[s*.098,.066,-.215+i*.047],[s*.110,.030,-.215+i*.047]],.0045,.0045,7,5),ID,g)}
 for(let i=0;i<26;i++)add(U.box,mat((r()-.5)*.07,.070+r()*.010,-.16+i*.0175,.010+r()*.030,.012+r()*.018,.008+r()*.012),i%4?a:b);
 for(let i=0;i<20;i++)add(U.box,mat((r()-.5)*.07,-.078-r()*.012,-.36+r()*.66,.012+r()*.03,.012+r()*.02,.015+r()*.05),b);
 for(const z of[.215,.135,.055])turret(add,0,.074,z,.040,a,b,1,3);turret(add,0,-.080,.10,.034,a,b,-1,2);
 /* stern castle */
 add(loft(PROF.slab,[[-.41,.066,.034,.10],[-.17,.062,.030,.10],[-.13,.040,.022,.095]]),ID,a);add(loft(PROF.slab,[[-.395,.046,.030,.155],[-.23,.044,.028,.155],[-.20,.030,.02,.15]]),ID,a);
 for(let i=0;i<7;i++)add(U.box,mat(0,.187,-.38+i*.024,.074,.006,.008),g);const T0=o.tall||1;spire(add,0,.178,-.325,.056,.24*T0,a,g);
 for(const s of SIDES){spire(add,s*.052,.128,-.375,.026,.15*T0,a,g);spire(add,s*.052,.128,-.255,.024,.12*T0,a,g);spire(add,s*.030,.115,-.155,.018,.075*T0,a,g);add(horn([[s*.052,.21,-.375],[s*.034,.235,-.352],[s*.012,.23,-.33]],.004,.003,8,5),ID,g);add(U.box,mat(s*.0265,.235,-.326,.003,.050,.022),lit(win,1.1))}
 add(U.box,mat(0,.150,-.196,.050,.012,.004),lit(win,1.2));add(U.box,mat(0,.205,-.296,.030,.010,.004),lit(win,1.2));
 for(const[x,y,k]of[[0,.018,.040],[-.056,.012,.028],[.056,.012,.028],[-.03,-.040,.024],[.03,-.040,.024]])engine(add,x,y,-.455,k,b,lit(o.eng||win,1.3))}
const VESSEL={
 marines(o,r,M,c){const[a,b,g]=c,add=at(M,o),bl=lit([.5,.8,1],1.2),dk=[.10,.10,.12];
  /* a brick with a fist on the front */
  add(loft(PROF.slab,[[-.42,.105,.082],[-.37,.130,.100],[-.10,.130,.100],[-.06,.112,.088],[.20,.112,.088],[.25,.128,.102]]),ID,a);
  add(loft(PROF.slab,[[.22,.150,.105],[.28,.165,.122],[.42,.150,.108],[.52,.098,.078],[.57,.050,.056]]),ID,a);for(const z of[.262,.40])add(loft(PROF.slab,[[z,.169,.126],[z+.016,.166,.122]]),ID,g);
  add(loft(PROF.slab,[[.30,.060,.012],[.44,.052,.012],[.53,.030,.010]]),mat(0,.112,0,1,1,1,.10),b);add(loft([[1,-1],[1,.4],[0,1],[-1,.4],[-1,-1]],[[.50,.030,.110],[.60,.016,.086],[.65,.004,.050]]),ID,b);
  /* launch bays, deep and lit, with doors */
  for(const s of SIDES){for(let i=0;i<3;i++){const z=-.31+i*.095;add(U.box,mat(s*.131,-.012,z,.014,.076,.074),dk);add(U.box,mat(s*.1375,-.040,z,.004,.010,.064),bl);for(const y of[-.054,.030])add(U.box,mat(s*.140,y,z,.022,.012,.088),b);for(const e of SIDES)add(U.box,mat(s*.140,-.012,z+e*.043,.022,.090,.010),b)}
   /* drop pod racks */
   for(let i=0;i<7;i++)for(const y of[-.045,.006]){const z=-.035+i*.036;add(U.hex,mat(s*.116,y,z,.0155,.026,.0155,0,0,HALF),b);add(U.cone,mat(s*.134,y,z,.012,.020,.012,0,0,-s*HALF),g)}add(U.box,mat(s*.112,.046,.075,.018,.012,.27),g);
   /* armoured flanks and stub wings */
   add(loft(PROF.slab,[[.24,.018,.080],[.40,.016,.070]]),mat(s*.172,0,0,1,1,1),b);for(let i=0;i<4;i++)add(U.bead,mat(s*.190,.045,.265+i*.036,.006,.006,.006),g);
   add(loft(PROF.blade,[[-.40,.075,.016],[-.27,.085,.018],[-.20,.040,.012]]),mat(s*.175,-.030,0,1,1,1),a);add(loft(PROF.hex,[[-.43,.030,.030],[-.38,.038,.038],[-.24,.034,.034],[-.20,.018,.018]]),mat(s*.250,-.030,0,1,1,1),b);engine(add,s*.250,-.030,-.445,.028,dk,bl)}
  for(let i=0;i<22;i++)add(U.box,mat((r()-.5)*.15,(r()<.7?1:-1)*.094,-.06+r()*.28,.014+r()*.034,.010+r()*.014,.014+r()*.034),i%3?a:b);
  /* bombardment cannon and turrets */
  add(U.hex,mat(0,.108,.115,.066,.040,.066),b);turret(add,0,.118,.100,.068,a,b,1,2);for(const s of SIDES){turret(add,s*.066,.088,-.030,.028,a,b,1,2);turret(add,s*.095,.110,.31,.030,a,b,1,2)}turret(add,0,-.096,.12,.040,a,b,-1,2);
  /* the keep */
  const tier=(z,w,l,y,h,q)=>{add(U.box,mat(0,y+h/2,z,w,h,l),q);const n=Math.round(w/.022);for(let i=0;i<=n;i++)for(const e of SIDES)add(U.box,mat(-w/2+i*w/n,y+h+.006,z+e*l/2,.010,.014,.010),b);const m=Math.round(l/.022);for(let i=1;i<m;i++)for(const e of SIDES)add(U.box,mat(e*w/2,y+h+.006,z-l/2+i*l/m,.010,.014,.010),b)};
  tier(-.265,.185,.27,.092,.050,a);tier(-.285,.130,.18,.142,.055,a);tier(-.300,.082,.105,.197,.055,b);add(U.box,mat(0,.224,-.246,.060,.012,.004),bl);add(U.box,mat(0,.168,-.194,.096,.010,.004),bl);
  for(const x of SIDES)for(const z of[-.385,-.150]){add(U.box,mat(x*.090,.150,z,.040,.125,.040),b);add(U.box,mat(x*.090,.216,z,.050,.012,.050),g);add(U.egg,mat(x*.090,.226,z,.016,.016,.016),a)}
  add(U.egg,mat(0,.255,-.300,.032,.026,.032),g);add(U.cyl,mat(0,.315,-.300,.0035,.11,.0035),g);add(U.box,mat(0,.335,-.322,.002,.050,.040),a);
  for(const[x,y,k]of[[-.058,.030,.044],[.058,.030,.044],[-.058,-.046,.034],[.058,-.046,.034]])engine(add,x,y,-.455,k,dk,bl)},
 sisters(o,r,M,c){const[a,b,g]=c,add=at(M,o),fire=lit([1,.62,.25],1.2),rose=lit([1,.22,.16],1.1),gd=[.60,.45,.18],roof=[[1,-.6],[.12,.9],[-.12,.9],[-1,-.6]];
  /* a cathedral laid along a keel: nave, aisles, pitched roof */
  add(loft([[1,-.2],[1,1],[-1,1],[-1,-.2],[0,-1.25]],[[-.42,.052,.060],[-.36,.075,.078],[.22,.070,.074],[.34,.048,.060],[.44,.020,.044],[.50,.004,.020]]),ID,b);add(U.box,mat(0,.098,-.06,.094,.066,.58),a);add(loft(roof,[[-.36,.064,.050],[.24,.064,.050]]),mat(0,.160,0,1,1,1),g);add(U.box,mat(0,.207,-.06,.008,.010,.60),gd);
  for(const s of SIDES){add(U.box,mat(s*.070,.082,-.06,.046,.034,.55),a);add(U.box,mat(s*.070,.101,-.06,.054,.006,.56),g);
   for(let i=0;i<12;i++){const z=-.32+i*.047;add(horn([[s*.050,.140,z],[s*.096,.128,z],[s*.116,.060,z],[s*.112,-.004,z]],.0062,.0050,12,6),ID,a);add(U.cone,mat(s*.114,.150,z,.007,.052,.007),gd);add(U.box,mat(s*.0485,.112,z+.0235,.003,.034,.014),i%3?fire:rose);add(U.box,mat(s*.0945,.080,z+.0235,.003,.018,.010),fire)}
   /* organ pipes down the flank */
   for(let i=0;i<13;i++){const h=.042+.034*Math.sin(i/12*Math.PI);add(U.cyl,mat(s*.100,-.028-h/2+.030,-.26+i*.030,.0095,h,.0095),i%2?gd:b);add(U.bead,mat(s*.100,-.028-h+.028,-.26+i*.030,.007,.004,.007),fire)}
   /* wings of the figurehead */
   for(let i=0;i<8;i++)add(horn([[s*.018,.060-i*.006,.33],[s*(.070+i*.004),.125-i*.017,.30-i*.004],[s*(.150-i*.010),.150-i*.030,.22-i*.012]],.0085,.0018,14,6),ID,i%2?a:gd)}
  /* figurehead with a blade */
  add(U.egg,mat(0,.050,.36,.020,.046,.022),a);add(U.bead,mat(0,.112,.366,.014,.017,.014),gd);add(new T.TorusGeometry(.032,.0028,6,28),mat(0,.118,.352,1,1,1),fire);add(U.box,mat(0,.056,.455,.007,.012,.17),gd);add(U.box,mat(0,.056,.388,.052,.010,.010),gd);
  /* west front: rose window between two towers */
  add(U.box,mat(0,.150,-.352,.150,.190,.060),a);add(loft(roof,[[-.384,.076,.052],[-.320,.076,.052]]),mat(0,.275,0,1,1,1),g);for(const e of[-.3835,-.3205]){add(U.disc,mat(0,.180,e,.044,.05,.044,HALF),rose);add(new T.TorusGeometry(.046,.005,6,32),mat(0,.180,e,1,1,1),gd);for(let i=0;i<8;i++)add(U.box,mat(0,.180,e,.0028,.088,.006,0,0,i*.3927),gd)}
  for(const s of SIDES){spire(add,s*.092,.040,-.352,.062,.44,a,gd);for(let i=0;i<3;i++)add(U.box,mat(s*.092,.130+i*.075,-.319+i*.004,.016,.036,.003),fire)}spire(add,0,.190,-.225,.036,.26,a,gd);spire(add,0,.200,-.04,.022,.13,a,gd);spire(add,0,.195,.12,.020,.11,a,gd);
  add(new T.TorusGeometry(.115,.0040,6,60),mat(0,.300,-.400,1,1,1),fire);for(let i=0;i<20;i++){const q=i*.31416;add(U.cone,mat(Math.cos(q)*.134,.300+Math.sin(q)*.134,-.400,.0045,i%2?.036:.022,.0045,0,0,q-HALF),gd)}
  for(let i=0;i<30;i++)add(U.bead,mat((r()-.5)*.13,.104+r()*.004,-.32+r()*.52,.0026,.006,.0026),fire);for(const z of[.17,.27])turret(add,0,.088,z,.030,b,gd,1,2);
  for(const[x,y,k]of[[0,-.012,.044],[-.052,.030,.028],[.052,.030,.028]])engine(add,x,y,-.445,k,b,fire)},
 guard(o,r,M,c){const[a,b,g]=c,add=at(M,o),am=lit([1,.75,.35],1.1),mk=[.45,.12,.08];
  /* spine truss carrying regiments in boxes */
  for(const x of SIDES)for(const y of SIDES)add(U.box,mat(x*.030,y*.030,-.02,.012,.012,.62),b);for(let i=0;i<14;i++){const z=-.31+i*.044;for(const s of SIDES){add(U.box,mat(s*.030,0,z,.007,.076,.007,(i%2?1:-1)*.6),b);add(U.box,mat(0,s*.030,z,.076,.007,.007,0,(i%2?1:-1)*.6),b)}}
  const cs=[a,a,g,a.map(v=>v*.75),b];for(let i=0;i<5;i++)for(const s of SIDES)for(const y of SIDES){const z=-.235+i*.098,c=pick(r,cs);add(U.box,mat(s*.082,y*.046,z,.078,.074,.088),c);for(let j=0;j<5;j++)add(U.box,mat(s*.122,y*.046,z-.034+j*.017,.005,.070,.005),c.map(v=>v*.7));for(const e of SIDES)add(U.box,mat(s*.082,y*.046,z+e*.044,.084,.080,.006),b);if(r()<.35)add(U.box,mat(s*.1235,y*.046,z,.003,.026,.040),mk);if(r()<.5)add(U.box,mat(s*.1235,y*.046+.022,z+.026,.004,.006,.014),am)}
  /* blunt command block */
  add(loft(PROF.slab,[[.27,.095,.080],[.31,.125,.105],[.44,.120,.100],[.50,.085,.070],[.52,.060,.050]]),ID,a);add(loft(PROF.slab,[[.505,.070,.012],[.545,.062,.010]]),mat(0,-.040,0,1,1,1),b);for(let i=0;i<8;i++)add(U.box,mat(-.105+i*.030,-.076,.462,.014,.030,.012,0,0,.5),i%2?g:b);
  add(U.box,mat(0,.130,.37,.150,.052,.105),a);add(U.box,mat(0,.178,.355,.095,.046,.070),g);add(U.box,mat(0,.184,.392,.080,.014,.004),am);add(U.box,mat(0,.134,.4235,.120,.010,.004),am);for(let i=0;i<5;i++)add(U.cyl,mat(-.04+i*.02,.235,.340,.0020,.07+i%2*.06,.0020),b);add(U.egg,mat(.034,.222,.375,.026,.010,.026,.5),g);
  for(const s of SIDES){add(U.box,mat(s*.140,.010,.375,.030,.080,.10),b);for(let i=0;i<4;i++)add(U.cyl,mat(s*.172,.034-i*.018,.35+i%2*.05,.007,.06,.007,0,0,HALF),b);turret(add,s*.075,.098,.445,.030,a,b,1,2);turret(add,s*.072,.086,.215,.026,a,b,1,3)}
  /* flak along the top, landing craft slung underneath */
  for(let i=0;i<4;i++)turret(add,0,.046,-.20+i*.098,.034,b,g,1,4);for(let i=0;i<4;i++)for(const s of SIDES){const z=-.21+i*.12;add(loft(PROF.slab,[[z-.045,.022,.016],[z-.02,.030,.020],[z+.025,.028,.018],[z+.048,.014,.008]]),mat(s*.060,-.112,0,1,1,1),i%2?a:g);for(const e of SIDES)add(U.cyl,mat(s*.060+e*.030,-.112,z-.03,.010,.026,.010,HALF),b);add(U.box,mat(s*.060,-.092,z,.010,.020,.020),b)}
  /* engine house */
  add(loft(PROF.slab,[[-.43,.110,.100],[-.40,.130,.118],[-.32,.130,.118],[-.29,.090,.085]]),ID,b);for(let i=0;i<4;i++)add(loft(PROF.slab,[[-.41+i*.026,.135,.123],[-.402+i*.026,.135,.123]]),ID,i%2?a:g);for(const s of SIDES)for(let i=0;i<3;i++){add(U.cyl,mat(s*(.03+i*.030),.150,-.36,.012,.07+.02*i,.012),b);add(U.cyl,mat(s*(.03+i*.030),.186+.01*i,-.36,.015,.010,.015),g)}
  for(let i=0;i<18;i++)add(U.box,mat((r()-.5)*.20,(r()<.5?1:-1)*.120,-.41+r()*.10,.014+r()*.03,.012+r()*.014,.012+r()*.03),i%3?b:a);
  engine(add,0,0,-.47,.074,b,am);for(const x of SIDES)for(const y of SIDES)engine(add,x*.088,y*.070,-.45,.030,b,am)},
 imperium(o,r,M,c){const[a,b,g]=c,w=KIT.imperium.win,add=at(M,o);warship(add,r,a,b,g,w,{eng:[1,.72,.35]});
  /* armoured ram */
  add(loft([[1,-.5],[1,.1],[.55,.7],[0,1],[-.55,.7],[-1,.1],[-1,-.5],[0,-1.2]],[[.30,.070,.070],[.36,.092,.088],[.42,.082,.084],[.56,.030,.058,-.004],[.62,.005,.030,-.012]]),ID,g);for(let i=0;i<4;i++)for(const s of SIDES)add(U.box,mat(s*(.086-i*.015),.012,.375+i*.045,.010,.064-i*.008,.022,0,s*.42),a);
  add(U.box,mat(0,.078,.40,.012,.020,.15,.16),a);for(const s of SIDES)add(U.cyl,mat(s*.030,-.045,.50,.010,.14,.010,HALF),b);
  for(const s of SIDES){add(loft(PROF.blade,[[-.34,.055,.006],[-.24,.060,.007],[-.20,.018,.004]]),mat(s*.135,-.02,0,1,1,1),a);add(U.cone,mat(s*.188,-.02,-.23,.006,.13,.006,HALF),g)}},
 chaos(o,r,M,c){const[a,b,g]=c,w=KIT.chaos.win,add=at(M,o);warship(add,r,a,b,g,w,{tall:1.35,eng:[1,.22,.08]});
  /* open jaws round a glowing throat */
  add(U.egg,mat(0,0,.335,.040,.040,.03),lit([1,.28,.06],1.2));for(const[x,y]of[[0,1],[0,-1],[1,.25],[-1,.25]])for(let i=0;i<2;i++){const k=1-i*.32;add(horn([[x*.050,y*.050,.29],[x*.095*k,y*.088*k,.40],[x*.070*k,y*.064*k,.52*k+.05],[x*.010,y*.008,.60*k+.06]],.022*k,.002,16,7),ID,i?b:g)}
  for(let i=0;i<9;i++)for(const s of SIDES){const z=-.34+i*.068,h=.09+r()*.09;add(horn([[s*.085,.040,z],[s*(.120+h*.4),.080+h*.35,z+.010],[s*(.120+h*.3),.10+h,z+.055]],.0095,.001,10,6),ID,i%2?g:b)}
  for(const s of SIDES){add(horn([[s*.03,.25,-.33],[s*.13,.32,-.34],[s*.15,.45,-.30],[s*.09,.53,-.25]],.015,.001,18,8),ID,g);for(let i=0;i<5;i++)add(U.oct,mat(s*.119,-.055,-.20+i*.09,.010,.020,.010),lit([1,.16,.05],.9))}
  for(let i=0;i<14;i++)add(U.cone,mat((r()-.5)*.10,-.115,-.36+i*.048,.007,.06+r()*.06,.007,Math.PI-.4),i%2?g:b)},
 orks(o,r,M,c){const[a,b,g]=c,add=at(M,o),cs=[a,b,g,a.map(v=>v*.7)],bone=[.78,.72,.55];add(loft(PROF.slab,[[-.36,.10,.10],[-.30,.13,.125],[-.05,.125,.12],[.0,.145,.13],[.22,.15,.12],[.30,.125,.10]]),ID,a);
  /* the jaw */
  add(loft(PROF.slab,[[.20,.165,.045,-.105],[.36,.185,.050,-.115],[.50,.120,.038,-.10],[.54,.09,.025,-.09]]),ID,g);add(loft(PROF.slab,[[.22,.150,.060,.050],[.38,.150,.055,.045],[.47,.100,.040,.035]]),ID,b);
  for(let i=0;i<9;i++){const x=-.13+i*.0325,q=1-Math.abs(i-4)*.07;add(U.cone,mat(x,-.030,.505*q-.01,.016,.095,.016),bone);if(i<8)add(U.cone,mat(x+.016,.0,.47*q-.01,.014,.075,.014,Math.PI),bone)}for(const s of SIDES){add(U.bead,mat(s*.085,.075,.425,.020,.020,.014),lit([1,.75,.1],1.2));add(U.box,mat(s*.085,.104,.425,.055,.010,.035,0,0,-s*.35),g)}
  /* bolted plates, each with rivets */
  for(let i=0;i<46;i++){const sd=Math.floor(r()*4),z=-.32+r()*.58,w=.05+r()*.09,l=.05+r()*.10,u=(r()-.5)*.18,t=(r()-.5)*.25,c=pick(r,cs),m=sd<2?mat((sd?1:-1)*(.148+r()*.008),u*.8,z,.012,w,l,t,0,0):mat(u,(sd===2?1:-1)*(.130+r()*.008),z,w,.012,l,0,t,0);add(U.box,m,c);if(i%2)for(const p of SIDES)for(const q of SIDES)add(U.bead,m.clone().multiply(sd<2?mat((sd?1:-1)*.5,p*.40,q*.40,.45,.09,.09):mat(p*.40,(sd===2?1:-1)*.5,q*.40,.09,.45,.09)),g)}
  /* tower, guns, stacks */
  for(let i=0;i<5;i++)add(U.box,mat(-.03+(r()-.5)*.02,.15+i*.046,-.17+(r()-.5)*.02,.125-i*.013,.050,.13-i*.012,(r()-.5)*.1,(r()-.5)*.3,(r()-.5)*.12),cs[i%3]);add(U.box,mat(-.03,.345,-.10,.09,.014,.004),lit([1,.8,.2],1));for(let i=0;i<4;i++)add(U.cone,mat(-.075+i*.03,.41,-.17,.008,.09+r()*.05,.008,0,0,(r()-.5)*.4),bone);
  add(U.cyl,mat(.05,.16,.10,.055,.06,.055),g);add(U.cyl,mat(.05,.205,.24,.030,.34,.030,HALF-.06),b);add(U.cyl,mat(.05,.222,.42,.040,.05,.040,HALF-.06),g);for(let i=0;i<4;i++)add(U.cyl,mat(.05,.198+i*.004,.13+i*.07,.036,.014,.036,HALF-.06),a);
  for(const s of SIDES)for(let i=0;i<4;i++){add(U.box,mat(s*.165,-.04+i%2*.08,-.20+i*.10,.05,.05,.06),pick(r,cs));add(U.cyl,mat(s*.215,-.04+i%2*.08,-.20+i*.10,.013,.10,.013,0,0,HALF),g);add(U.cyl,mat(s*.262,-.04+i%2*.08,-.20+i*.10,.018,.02,.018,0,0,HALF),g)}
  for(let i=0;i<5;i++){const x=.09-i*.045,h=.15+r()*.12;add(U.cyl,mat(x,.13+h/2,-.31,.014,h,.014,-.3),g);add(U.cyl,mat(x,.13+h*.98,-.31-h*.28,.018,.018,.018,-.3),b)}
  add(loft(PROF.blade,[[-.30,.13,.014],[-.12,.16,.016],[-.04,.07,.01]]),mat(-.20,.02,0,1,1,1,0,0,.12),b);add(U.box,mat(.22,-.02,-.17,.14,.016,.16,0,.1,-.16),a);
  engine(add,-.055,.0,-.44,.092,g,lit([1,.55,.1],1.4));engine(add,.075,.045,-.42,.066,g,lit([1,.55,.1],1.4));engine(add,.070,-.075,-.41,.052,g,lit([1,.55,.1],1.4));for(let i=0;i<8;i++)add(horn([[(r()-.5)*.2,(r()-.5)*.2,-.28],[(r()-.5)*.28,(r()-.5)*.28,-.36],[(r()-.5)*.14,(r()-.5)*.14,-.44]],.008,.008,8,5),ID,g)},
 aeldari(o,r,M,c){const[a,b,g]=c,add=at(M,o),gem=lit([.35,.95,1],1.1);
  add(loft(PROF.round,[[-.40,.006,.006],[-.36,.028,.024],[-.24,.056,.042],[-.08,.050,.038],[.10,.036,.030],[.32,.024,.021],[.52,.011,.010],[.66,.002,.002]],1),ID,a);
  add(loft(PROF.round,[[-.37,.010,.008,.018],[-.28,.050,.034,.020],[-.14,.052,.032,.022],[.0,.026,.018,.024],[.10,.004,.003,.020]],1),ID,b);
  for(const s of SIDES){add(horn([[s*.030,-.004,-.02],[s*.085,-.012,.18],[s*.070,-.010,.42],[s*.024,-.004,.62]],.015,.0015,34,12),ID,a);add(horn([[s*.034,.008,-.04],[s*.094,.0,.18],[s*.078,.0,.40]],.006,.001,28,8),ID,g);
   add(loft(PROF.round,[[-.40,.003,.003],[-.32,.020,.017],[-.16,.024,.020],[.02,.009,.008],[.10,.001,.001]],1),mat(s*.105,-.018,0,1,1,1),b);add(horn([[s*.04,-.005,-.20],[s*.075,-.024,-.20],[s*.105,-.018,-.19]],.012,.010,12,8),ID,a);add(U.disc,mat(s*.105,-.018,-.375,.012,.05,.012,HALF),gem)}
  for(let i=0;i<7;i++){const z=-.20+i*.058;add(U.bead,mat(0,.056-i*.0045,z,.0085-i*.0006,.007,.011),gem)}for(let i=0;i<9;i++)add(horn([[-.052+i*.001,.0,-.24+i*.05],[0,.047-i*.003,-.24+i*.05],[.052-i*.001,.0,-.24+i*.05]],.0022,.0022,14,5),ID,g);
  /* solar sails: skin, spars and a bright leading edge */
  const sail=(x,y,z,h,w,rz,c,e=1)=>{const q=new T.Shape();q.moveTo(w*.75,0);q.quadraticCurveTo(w*.74,h*.62,-h*.52,h);q.quadraticCurveTo(-h*.02,h*.52,-w*.8,0);q.closePath();const m=mat(x,y,z,1,1,1,0,0,rz);add(new T.ExtrudeGeometry(q,{depth:.005,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:22}).rotateY(-HALF),m,c);
   const B=(t,p,q,s)=>(1-t)*(1-t)*p+2*(1-t)*t*q+t*t*s,L=t=>[0,B(t,0,h*.62,h),B(t,w*.75,w*.74,-h*.52)],K=t=>[0,B(t,0,h*.52,h),B(t,-w*.8,-h*.02,-h*.52)];add(horn([0,.2,.4,.6,.8,1].map(t=>L(t)),.0065,.0015,26,7),m,a);add(horn([0,.25,.5,.75,1].map(t=>K(t)),.004,.001,22,6),m,g);
   for(let i=1;i<7;i++){const t=i/7,p=L(t),u=K(Math.min(1,t*.86));add(horn([p,[.004,(p[1]+u[1])/2,(p[2]+u[2])/2],u],.0028,.0016,6,5),m,a)}add(U.bead,m.clone().multiply(mat(0,h*.16,w*.1,.010,.014,.014)),gem)};
  sail(0,.035,-.13,.60,.15,0,b);sail(.03,.012,-.17,.42,.12,-1.28,b);sail(-.03,.012,-.17,.42,.12,1.28,b);sail(.02,-.015,-.16,.26,.085,-2.55,g);sail(-.02,-.015,-.16,.26,.085,2.55,g);add(U.disc,mat(0,.0,-.385,.018,.05,.018,HALF),gem)},
 necrons(o,r,M,c){const[a,b,g]=c,add=at(M,o),gr=lit([.20,1,.55],1.2);
  /* crescent: layered blades with ribs across them */
  const arc=(R,n,f)=>{for(let i=0;i<=n;i++){const t=i/n*2-1,q=t*1.95;f(Math.sin(q)*R,Math.cos(q)*-R*.92+.12,q,1-Math.abs(t),i)}},C=(R,k,y=0)=>Array.from({length:15},(_,i)=>{const q=(i/14*2-1)*1.95;return[Math.sin(q)*R*k,y,Math.cos(q)*-R*.92*k+.12]});
  const half=(k,y,w,c)=>{for(const s of SIDES){const pts=C(.36,k,y).slice(7).map(p=>[p[0]*s,p[1],p[2]]);add(horn(pts,w,.002,40,4),ID,c)}};half(1,0,.050,a);half(1.0,.026,.032,b);half(1.07,.012,.016,g);half(.90,.016,.013,g);half(.965,.047,.0055,gr);
  arc(.36,34,(x,z,q,k,i)=>{if(k<.06)return;add(U.box,mat(x,.026,z,.105*(.3+k*.7),.020,.010,0,q-HALF),i%2?b:a);if(i%4===2)add(U.box,mat(x*1.03,.045,z*1.0,.030*(.4+k),.012,.018,0,q-HALF),g)});
  /* spine */
  add(loft([[1,-.3],[.55,.55],[0,1],[-.55,.55],[-1,-.3],[-.4,-.8],[.4,-.8]],[[-.46,.030,.026],[-.42,.052,.044],[-.10,.054,.046],[.20,.040,.036],[.42,.026,.026],[.56,.004,.008]]),ID,b);for(let i=0;i<17;i++){const z=-.40+i*.052,k=1-Math.max(0,i-9)*.075;add(loft([[1,-.3],[.55,.55],[0,1],[-.55,.55],[-1,-.3],[-.4,-.8],[.4,-.8]],[[z,.062*k,.053*k],[z+.016,.062*k,.053*k]]),ID,i%3?a:g)}
  add(U.box,mat(0,.046,-.05,.007,.012,.62),gr);for(const s of SIDES)for(let i=0;i<8;i++)add(U.box,mat(s*.050,.012,-.34+i*.075,.006,.006,.034),gr);
  /* stepped pyramid */
  for(let i=0;i<5;i++)add(new T.CylinderGeometry(.80,1,1,4),mat(0,.055+i*.026,-.23,.105-i*.018,.026,.105-i*.018,0,HALF/2),i%2?b:a);add(U.cone,mat(0,.205,-.23,.028,.055,.028,0,HALF/2),g);add(U.oct,mat(0,.262,-.23,.014,.030,.014),gr);for(const x of SIDES)for(const z of SIDES){add(U.taper,mat(x*.085,.075,-.23+z*.085,.012,.11,.012),b);add(U.oct,mat(x*.085,.142,-.23+z*.085,.006,.012,.006),gr)}
  for(let i=0;i<4;i++)add(new T.CylinderGeometry(.80,1,1,4),mat(0,-.050-i*.022,-.20,.080-i*.017,.022,.080-i*.017,Math.PI,HALF/2),i%2?b:a);
  for(const s of SIDES){for(let i=0;i<5;i++){add(U.box,mat(s*(.13),.0,-.12+i*.062,.17-i*.012,.012,.016,0,s*.12),a);add(U.box,mat(s*.13,.010,-.12+i*.062,.15-i*.012,.004,.004,0,s*.12),gr)}add(U.oct,mat(s*.335,.0,.265,.020,.020,.05),gr)}add(U.box,mat(0,.0,-.468,.05,.034,.006),gr)},
 tau(o,r,M,c){const[a,b,g]=c,add=at(M,o),bl=lit([.45,.85,1],1.2);
  add(loft(PROF.pill,[[-.40,.034,.030],[-.36,.046,.040],[.12,.044,.038],[.20,.034,.030]],1),ID,a);for(let i=0;i<9;i++)add(loft(PROF.pill,[[-.345+i*.054,.050,.044],[-.345+i*.054+.034,.050,.044]],1),ID,i%3===1?b:a);for(let i=0;i<8;i++)add(loft(PROF.pill,[[-.305+i*.054,.047,.041],[-.305+i*.054+.008,.047,.041]],1),ID,g);
  /* hammerhead bridge */
  add(loft(PROF.pill,[[.16,.040,.026],[.20,.13,.036],[.27,.20,.040],[.35,.19,.036],[.42,.12,.026],[.45,.05,.012]],1),ID,b);add(loft(PROF.pill,[[.22,.11,.016,.034],[.28,.15,.020,.036],[.35,.13,.016,.032],[.39,.05,.006,.026]],1),ID,a);add(loft(PROF.pill,[[.405,.128,.0065,.004],[.424,.114,.0065,.004]],1),ID,bl);
  for(const s of SIDES){add(loft(PROF.round,[[.17,.010,.012],[.22,.030,.034],[.34,.032,.036],[.44,.018,.020],[.48,.003,.004]],1),mat(s*.205,0,0,1,1,1),a);add(U.cyl,mat(s*.205,-.03,.42,.006,.16,.006,HALF),g);add(U.bead,mat(s*.205,.032,.30,.013,.008,.022),bl)}
  /* cargo and drone pods down each side */
  for(const s of SIDES)for(let i=0;i<6;i++){add(U.egg,mat(s*.062,-.004,-.15+i*.052,.024,.036,.021),i%2?a:b);add(U.box,mat(s*.082,-.004,-.15+i*.052,.004,.018,.010),i%3?g:bl)}
  /* wings and nacelles */
  for(const s of SIDES){add(loft(PROF.pill,[[-.31,.075,.007],[-.24,.085,.009],[-.15,.070,.007],[-.12,.05,.004]],1),mat(s*.115,.004,0,1,1,1),a);add(loft(PROF.round,[[-.40,.026,.026],[-.36,.040,.038],[-.18,.044,.042],[-.02,.034,.032],[.04,.012,.012]],1),mat(s*.200,.004,0,1,1,1),b);add(loft(PROF.round,[[-.30,.0455,.0435],[-.285,.0455,.0435]],1),mat(s*.200,.004,0,1,1,1),g);add(loft(PROF.round,[[-.12,.043,.041],[-.105,.043,.041]],1),mat(s*.200,.004,0,1,1,1),g);engine(add,s*.200,.004,-.42,.030,g,bl);
   add(loft(PROF.blade,[[-.36,.006,.050],[-.30,.007,.060],[-.22,.004,.02]]),mat(s*.200,.065,0,1,1,1),a);turret(add,s*.115,.012,-.20,.024,b,g,1,2)}
  add(U.cyl,mat(0,.066,-.10,.012,.055,.012),g);add(U.egg,mat(0,.100,-.10,.095,.011,.095),b);add(U.egg,mat(0,.107,-.10,.055,.011,.055),a);add(U.cyl,mat(0,.099,-.10,.097,.003,.097),bl);for(let i=0;i<4;i++)add(U.cyl,mat((i-1.5)*.018,.070,-.30,.0016,.10+i%2*.05,.0016),g);turret(add,0,-.040,.05,.032,b,g,-1,2);engine(add,0,0,-.435,.042,g,bl)},
 tyranids(o,r,M,c){const[a,b,g]=c,add=at(M,o),gl=lit([.75,.22,1],1),n=16;
  add(loft(PROF.round,Array.from({length:30},(_,i)=>{const t=i/29,w=.118*Math.pow(Math.sin(.25+t*2.72),.8)*(1+.05*Math.sin(i*2.6));return[-.46+t*.80,w,w*.82,-.028+.03*Math.sin(t*3)]}),1),ID,b);
  /* overlapping shell plates */
  for(let i=0;i<n;i++){const t=i/(n-1),w=.150*Math.pow(Math.sin(.32+t*2.55),.75),z=-.44+t*.70,A=Array.from({length:15},(_,j)=>{const q=-.32+j/14*3.78;return[Math.cos(q),Math.sin(q)]}),pr=[...A,...[...A].reverse().map(([x,y])=>[x*.90,y*.88])];add(loft(pr,[[z,w*.86,w*.76,.004],[z+.024,w*1.0,w*.90,.006],[z+.066,w*1.05,w*.96,.008]],1),ID,i%2?a:a.map(v=>v*.82));
   if(i>1&&i<n-1){const h=.05+w*.6;add(horn([[0,w*.88,z+.03],[0,w*.95+h*.6,z+.0],[0,w*.95+h,z-.055]],.013,.001,9,7),ID,a);for(const s of SIDES)add(horn([[s*w*.72,w*.60,z+.03],[s*(w*.85+h*.35),w*.65+h*.4,z+.005],[s*(w*.95+h*.4),w*.65+h*.62,z-.045]],.009,.001,9,6),ID,a)}}
  /* maw and feeding tendrils */
  add(U.egg,mat(0,-.012,.335,.052,.046,.03),lit([.8,.12,.35],.7));for(let k=0;k<14;k++){const q=k/14*6.283,x=Math.cos(q),y=Math.sin(q),L=.24+r()*.16,s=.05+r()*.07;add(horn([[x*.052,y*.048-.01,.30],[x*(.085+s*.4),y*(.08+s*.4)-.01,.30+L*.35],[x*(.06+s),y*(.05+s)-.02,.30+L*.7],[x*(.02+s*(r()-.2)),y*(.02+s*r())-.03,.30+L]],.0135,.0015,22,7),ID,k%2?g:b)}
  for(let k=0;k<10;k++){const q=k/10*6.283;add(U.cone,mat(Math.cos(q)*.046,Math.sin(q)*.042-.01,.365,.007,.05,.007,HALF),a)}
  /* grasping limbs, gills, spore sacs */
  for(const s of SIDES){for(let i=0;i<4;i++){const z=.12-i*.135;add(horn([[s*.095,-.045,z],[s*.20,-.02+.02*i,z-.02],[s*.245,-.085,z-.05],[s*.225,-.17,z-.02+.03*i]],.017,.002,20,8),ID,g);add(U.bead,mat(s*.205,-.022+.02*i,z-.022,.021,.021,.021),b)}for(let i=0;i<8;i++)add(U.egg,mat(s*.118,-.012,-.27+i*.045,.0045,.020,.007,0,0,s*.3),gl);for(let i=0;i<3;i++)add(U.bead,mat(s*(.03+i*.010),.052-i*.012,.318-i*.004,.008,.008,.008),lit([1,.75,.2],1))}
  for(let i=0;i<20;i++){const q=.012+r()*.022;add(U.bead,mat((r()-.5)*.17,-.10-r()*.03,-.30+r()*.45,q,q,q),i%3?g:b)}
  for(let k=0;k<5;k++){const x=(k-2)*.034;add(horn([[x,-.02,-.42],[x*1.8,-.03+(r()-.5)*.05,-.54],[x*(2.6+r()),(r()-.5)*.14,-.66],[x*(2+r()*2),(r()-.5)*.2,-.76]],.017,.002,22,7),ID,k%2?b:g)}for(let i=0;i<3;i++)add(U.egg,mat((i-1)*.05,-.01,-.452,.017,.017,.012),gl)},
 votann(o,r,M,c){const[a,b,g]=c,add=at(M,o),am=lit([1,.58,.18],1.2);
  add(loft(PROF.slab,[[-.38,.078,.078],[-.34,.096,.094],[.10,.096,.094],[.16,.080,.080],[.22,.080,.080]]),ID,b);
  for(let i=0;i<6;i++){const z=-.33+i*.076;for(const y of SIDES)add(loft(PROF.slab,[[z,.072,.010],[z+.060,.072,.010]]),mat(0,y*.100,0,1,1,1),i%2?a:b.map(v=>v*1.1));for(const s of SIDES){add(loft(PROF.slab,[[z,.013,.070],[z+.062,.013,.070]]),mat(s*.105,0,0,1,1,1),a);for(const y of SIDES)add(U.hex,mat(s*.120,y*.048,z+.031,.006,.008,.006,0,0,HALF),g)}}
  /* hexagonal shield prow with a cutting drum */
  add(loft(PROF.hex,[[.20,.120,.120],[.24,.165,.165],[.31,.165,.165],[.35,.140,.140]]),ID,a);add(loft(PROF.hex,[[.252,.172,.172],[.268,.172,.172]]),ID,g);add(loft(PROF.hex,[[.335,.108,.108],[.40,.108,.108],[.43,.080,.080]]),ID,g);add(U.hex,mat(0,0,.425,.060,.030,.060,HALF),am);for(let i=0;i<6;i++){const q=i*1.0472+.5236;add(U.box,mat(Math.cos(q)*.140,Math.sin(q)*.140,.325,.040,.040,.075,0,0,q),b);add(U.cyl,mat(Math.cos(q)*.125,Math.sin(q)*.125,.42,.012,.12,.012,HALF),g)}for(let i=0;i<18;i++){const q=i*.349;add(U.cone,mat(Math.cos(q)*.092,Math.sin(q)*.092,.432,.012,.034,.012,HALF),b.map(v=>v*1.5))}
  /* ore drums in cradles */
  for(const s of SIDES)for(let i=0;i<4;i++){const z=-.27+i*.108;add(U.hex,mat(s*.165,-.004,z,.046,.086,.046,HALF),i%2?b.map(v=>v*1.2):a.map(v=>v*1.1));for(const d of[-.030,.030])add(U.hex,mat(s*.165,-.004,z+d,.050,.010,.050,HALF),g);add(U.box,mat(s*.135,-.004,z,.05,.018,.022),g);add(U.box,mat(s*.2085,-.004,z,.004,.012,.030),am)}for(const s of SIDES)for(const y of SIDES)add(U.cyl,mat(s*.165,y*.056,-.11,.0055,.46,.0055,HALF),g);
  /* command keep and crane */
  add(loft(PROF.slab,[[-.34,.070,.032,.140],[-.18,.070,.032,.140],[-.14,.050,.022,.132]]),ID,a);add(loft(PROF.slab,[[-.32,.050,.026,.196],[-.215,.050,.026,.196],[-.19,.036,.018,.190]]),ID,b);add(U.hex,mat(0,.236,-.27,.028,.034,.028),g);add(U.hex,mat(0,.258,-.27,.034,.008,.034),a);add(U.box,mat(0,.196,-.186,.060,.010,.006),am);add(U.box,mat(0,.142,-.134,.072,.008,.006),am);for(const s of SIDES)add(U.cyl,mat(s*.038,.262,-.30,.002,.10,.002),g);
  turret(add,0,.108,.06,.050,a,g,1,2);turret(add,0,-.108,.02,.050,a,g,-1,2);turret(add,0,.108,-.05,.040,a,g,1,2);for(let i=0;i<24;i++)add(U.box,mat((r()-.5)*.15,(r()<.5?1:-1)*.108,-.33+r()*.44,.012+r()*.03,.012+r()*.014,.012+r()*.03),i%3?b:g);
  for(const x of SIDES)for(const y of SIDES)engine(add,x*.050,y*.050,-.425,.046,g,am);engine(add,0,0,-.42,.030,g,am)},
 agents(o,r,M,c){const[a,b,g]=c,add=at(M,o),wm=lit([1,.66,.36],1.2),wh=lit([1,.95,.85],1.3);
  /* a long dark blade of a hull, more mast and sensor than gun */
  add(loft([[1,-.1],[.45,.75],[0,1],[-.45,.75],[-1,-.1],[-.35,-.9],[0,-1.2],[.35,-.9]],[[-.42,.050,.060],[-.36,.078,.078],[-.10,.074,.074],[.20,.052,.056],[.46,.026,.034],[.64,.003,.008]]),ID,a);
  for(let i=0;i<11;i++){const z=-.33+i*.072,k=1-Math.max(0,i-3)*.075;for(const s of SIDES){add(U.box,mat(s*.066*k,.028*k,z,.006,.030*k,.040,0,0,s*.62),b);add(U.box,mat(s*.0785*k,-.004,z,.005,.007,.034),i%3?wm:lit([1,.18,.12],1.1))}}
  for(const s of SIDES){add(loft(PROF.blade,[[-.40,.008,.120],[-.30,.010,.150],[-.12,.006,.050]]),mat(s*.075,-.055,0,1,1,1,0,0,s*.5),a);add(loft(PROF.blade,[[-.41,.070,.008],[-.28,.095,.010],[-.16,.040,.006]]),mat(s*.125,.012,0,1,1,1,0,0,s*.10),b);add(U.cone,mat(s*.214,.022,-.27,.006,.17,.006,HALF),g);
   add(horn([[s*.050,.050,-.05],[s*.090,.075,.10],[s*.055,.050,.30]],.007,.003,18,7),ID,g)}
  /* tower with its masts, a dish, and seals hung down the sides */
  add(loft(PROF.slab,[[-.38,.040,.030,.095],[-.16,.040,.030,.095],[-.08,.016,.014,.085]]),ID,b);spire(add,0,.120,-.30,.050,.34,a,g);spire(add,0,.115,-.19,.030,.18,a,g);add(U.box,mat(0,.112,-.088,.026,.008,.004),wh);
  for(let i=0;i<7;i++)add(U.cyl,mat((i-3)*.012,.145+.02*(3-Math.abs(i-3)),-.135,.0018,.11+.03*(3-Math.abs(i-3)),.0018),b);add(new T.SphereGeometry(1,18,8,0,6.2832,0,1.1),mat(0,.150,-.10,.045,.030,.045,-1.0),b);add(U.bead,mat(0,.166,-.082,.007,.007,.007),wm);
  for(const s of SIDES)for(let i=0;i<4;i++){const z=-.28+i*.085;add(U.disc,mat(s*.0795,.030,z,.013,.13,.013,0,0,HALF),g);for(const e of SIDES)add(U.box,mat(s*.083,-.004,z+e*.006,.003,.050,.007,0,0,s*.12),[.72,.66,.52])}
  add(U.bead,mat(0,-.030,.40,.014,.014,.014),wh);turret(add,0,.066,.10,.026,b,g,1,2);turret(add,0,-.090,-.02,.028,b,g,-1,2);turret(add,0,.055,.20,.020,b,g,1,2);
  for(let i=0;i<18;i++)add(U.box,mat((r()-.5)*.06,.076+r()*.006,-.06+i*.014,.008+r()*.02,.008+r()*.01,.007),i%3?b:a);for(const[x,y,k]of[[0,.006,.050],[-.048,-.028,.024],[.048,-.028,.024]])engine(add,x,y,-.445,k,b,wm)},
 grey(o,r,M,c){const[a,b,g]=c,add=at(M,o),bl=lit([.45,.75,1],1.3);
  /* a sword laid flat: long edge, ridge, guard and grip */
  add(loft([[1,0],[.30,.55],[.10,1],[-.10,1],[-.30,.55],[-1,0],[-.30,-.55],[-.10,-1],[.10,-1],[.30,-.55]],[[-.04,.070,.050],[.02,.100,.056],[.36,.086,.046],[.52,.060,.032],[.68,.002,.004]]),ID,a);
  for(const y of SIDES){add(U.box,mat(0,y*.048,.24,.010,.012,.44,y*.045),bl);for(const s of SIDES)add(U.box,mat(s*.034,y*.034,.20,.005,.008,.40,y*.03,s*.02),g)}for(let i=0;i<9;i++)for(const s of SIDES)add(U.box,mat(s*(.076-i*.003),0,.05+i*.045,.022,.010,.004),bl);
  add(loft(PROF.slab,[[-.13,.130,.066],[-.09,.165,.080],[-.02,.165,.080],[.02,.110,.060]]),ID,b);for(const z of[-.105,-.015])add(loft(PROF.slab,[[z,.169,.084],[z+.014,.169,.084]]),ID,g);
  for(const s of SIDES){add(horn([[s*.150,0,-.05],[s*.225,.012,-.02],[s*.270,.020,.09],[s*.262,.022,.20]],.030,.002,20,6),ID,a);add(U.oct,mat(s*.168,.0,-.055,.018,.040,.028),bl);add(loft(PROF.slab,[[-.40,.014,.052],[-.18,.018,.070]]),mat(s*.105,.012,0,1,1,1,0,0,-s*.18),a);for(let i=0;i<5;i++)add(U.box,mat(s*.1235,.012,-.375+i*.043,.004,.090,.008),g);
   turret(add,s*.092,.074,-.055,.026,a,b,1,2)}
  add(loft(PROF.gothic,[[-.42,.060,.056],[-.38,.082,.074],[-.16,.082,.074],[-.12,.070,.060]]),ID,a);for(let i=0;i<8;i++)add(loft(PROF.gothic,[[-.375+i*.030,.086,.078],[-.365+i*.030,.086,.078]]),ID,i%2?g:b);
  /* armoury chapel, and three rings of warding light round the grip */
  add(U.box,mat(0,.098,-.27,.074,.060,.20),a);add(new T.CylinderGeometry(1,1,1,3),mat(0,.142,-.27,.052,.20,.036,HALF),b);spire(add,0,.120,-.345,.044,.30,a,g);for(const s of SIDES){spire(add,s*.040,.105,-.180,.020,.15,a,g);for(let i=0;i<4;i++)add(U.box,mat(s*.0385,.100,-.34+i*.045,.003,.030,.012),bl)}
  for(let i=0;i<3;i++)add(new T.TorusGeometry(.150-i*.018,.0032,6,48),mat(0,.010,-.395+i*.085,1,1,1),bl);for(let i=0;i<16;i++)add(U.box,mat((r()-.5)*.12,-.074-r()*.008,-.36+r()*.34,.012+r()*.03,.010,.012+r()*.03),i%3?b:a);turret(add,0,-.076,-.05,.034,a,b,-1,2);
  for(const[x,y,k]of[[0,.0,.046],[-.050,.026,.026],[.050,.026,.026],[0,-.052,.024]])engine(add,x,y,-.45,k,b,bl)},
 custodes(o,r,M,c){const[a,b,g]=c,add=at(M,o),su=lit([1,.88,.55],1.3);
  /* a gilded barge under rows of plumes */
  add(loft(PROF.round,[[-.40,.050,.050],[-.32,.090,.076],[-.05,.096,.078],[.22,.066,.060],[.40,.034,.036],[.50,.008,.012]],1),ID,a);for(let i=0;i<9;i++){const z=-.31+i*.066,k=Math.sin(.9+i*.21);add(new T.TorusGeometry(1,.045,6,40),mat(0,0,z,.100*k,.082*k,.10),i%2?g:b)}
  for(const s of SIDES)for(let t=0;t<3;t++)for(let i=0;i<9;i++){const q=i/8,L=(.30-.07*t)*(1-.45*q),z=.06-i*.040-t*.012,y=.020+t*.020;add(loft(PROF.blade,[[0,.021,.006],[L*.55,.026,.006],[L*.9,.015,.004],[L,.002,.002]]),mat(s*(.070-t*.004),y,z,1,1,1,0,s*(HALF+.35+q*.55),0).multiply(mat(0,0,0,1,1,1,-.16-t*.10)),[a,g,b][t])}
  /* crested prow and a sun disc behind the bridge */
  add(horn([[0,.040,.30],[0,.110,.42],[0,.185,.44],[0,.235,.385]],.024,.003,22,8),ID,a);add(horn([[0,-.030,.34],[0,-.050,.50],[0,.010,.62]],.018,.001,18,8),ID,g);for(let i=0;i<7;i++)add(horn([[0,.075+i*.022,.385+i*.008],[0,.105+i*.024,.345],[0,.120+i*.024,.290+i*.010]],.0070,.001,9,5),ID,i%2?b:g);add(U.bead,mat(0,.150,.452,.013,.013,.013),su);
  add(U.disc,mat(0,.215,-.235,.085,.10,.085,HALF),a);add(new T.TorusGeometry(.094,.007,8,48),mat(0,.215,-.235,1,1,1),g);add(U.disc,mat(0,.215,-.235,.040,.14,.040,HALF),su);for(let i=0;i<20;i++){const q=i*.31416;add(U.cone,mat(Math.cos(q)*.122,.215+Math.sin(q)*.122,-.235,.007,i%2?.060:.036,.005,0,0,q-HALF),i%2?a:g)}
  for(let i=0;i<4;i++){const k=.060-i*.012;add(U.cyl,mat(0,.085+i*.028,-.155,k,.024,k),i%2?b:a);add(U.cyl,mat(0,.098+i*.028,-.155,k*1.10,.004,k*1.10),su)}add(U.egg,mat(0,.205,-.155,.020,.030,.020),a);
  for(const s of SIDES){for(let i=0;i<6;i++)add(U.bead,mat(s*.098,-.012,-.27+i*.060,.006,.010,.014),su);turret(add,s*.045,.066,.12,.028,b,a,1,2);turret(add,s*.050,-.062,.02,.028,b,a,-1,2);add(U.cyl,mat(s*.058,-.010,.36,.008,.16,.008,HALF),b)}
  for(const[x,y,k]of[[0,.0,.048],[-.055,-.022,.030],[.055,-.022,.030],[0,.056,.024]])engine(add,x,y,-.43,k,b,su)},
 mechanicus(o,r,M,c){const[a,b,g]=c,add=at(M,o),gr=lit([.45,1,.72],1.2),hot=lit([1,.48,.12],1.3);
  /* foundry spine inside two great cogs */
  add(loft(PROF.hex,[[-.40,.070,.070],[-.36,.088,.088],[.24,.082,.082],[.28,.060,.060]]),ID,a);for(let i=0;i<10;i++)add(loft(PROF.hex,[[-.345+i*.060,.092,.092],[-.333+i*.060,.092,.092]]),ID,i%2?b:g);
  for(const[z,R,n]of[[-.17,.255,22],[.13,.195,18]]){for(const e of SIDES)add(new T.TorusGeometry(R,.016,6,60),mat(0,0,z+e*.014,1,1,1),b);add(new T.TorusGeometry(R*.90,.006,6,60),mat(0,0,z,1,1,1),hot);for(let i=0;i<n;i++){const q=i/n*6.2832;add(U.box,mat(Math.cos(q)*(R+.024),Math.sin(q)*(R+.024),z,.036,.030,.044,0,0,q),i%2?a:a.map(v=>v*.8))}
   for(let i=0;i<6;i++){const q=i*1.0472;add(U.box,mat(Math.cos(q)*R*.62,Math.sin(q)*R*.62,z,R*.62,.020,.024,0,0,q),g);add(U.cyl,mat(Math.cos(q)*R*.86,Math.sin(q)*R*.86,z,.016,.060,.016,HALF),b)}}
  /* prow: a ring of claws round a lens */
  add(U.hex,mat(0,0,.31,.075,.07,.075,HALF),b);add(U.bead,mat(0,0,.350,.045,.045,.022),gr);for(let i=0;i<6;i++){const q=i*1.0472+.52,x=Math.cos(q),y=Math.sin(q);add(horn([[x*.060,y*.060,.29],[x*.135,y*.135,.36],[x*.120,y*.120,.47],[x*.050,y*.050,.56]],.015,.003,18,6),ID,i%2?b:g);add(U.bead,mat(x*.132,y*.132,.385,.018,.018,.018),b)}
  /* stacks, vats, dish, cables */
  for(let i=0;i<6;i++){const s=i%2?1:-1,z=-.33+Math.floor(i/2)*.055,h=.16+r()*.10;add(U.cyl,mat(s*.034,.080+h/2,z,.016,h,.016),b);add(U.cyl,mat(s*.034,.080+h,z,.021,.012,.021),g);add(U.disc,mat(s*.034,.088+h,z,.014,.05,.014),hot)}
  for(let i=0;i<3;i++){add(U.egg,mat(0,.110,-.06+i*.085,.034,.042,.034),g);add(U.cyl,mat(0,.110,-.06+i*.085,.036,.008,.036),b);for(const s of SIDES)add(U.cyl,mat(s*.092,-.020,-.04+i*.080,.019,.075,.019),i%2?b:a)}
  add(U.cyl,mat(0,.150,.215,.006,.10,.006),b);add(new T.SphereGeometry(1,18,8,0,6.2832,0,1.15),mat(0,.215,.225,.060,.040,.060,.9),b);add(U.cyl,mat(0,.225,.245,.002,.07,.002,.9),g);add(U.bead,mat(0,.243,.270,.006,.006,.006),gr);
  for(let i=0;i<14;i++){const q=r()*6.28,e=q+(r()-.5)*2,z=-.30+r()*.42;add(horn([[Math.cos(q)*.085,Math.sin(q)*.085,z],[Math.cos((q+e)/2)*.155,Math.sin((q+e)/2)*.155,z+.05],[Math.cos(e)*.085,Math.sin(e)*.085,z+.10]],.0055,.0055,12,5),ID,i%3?b:g)}
  for(let i=0;i<30;i++){const q=r()*6.28;add(U.box,mat(Math.cos(q)*.092,Math.sin(q)*.092,-.34+r()*.56,.026,.020+r()*.03,.014+r()*.04,0,0,q),i%3?a:b)}for(let i=0;i<12;i++){const q=i*.5236;add(U.box,mat(Math.cos(q)*.094,Math.sin(q)*.094,-.17+(i%3)*.11,.006,.012,.026,0,0,q),gr)}
  for(let i=0;i<6;i++){const q=i*1.0472;engine(add,Math.cos(q)*.062,Math.sin(q)*.062,-.435,.026,b,hot)}engine(add,0,0,-.45,.036,b,hot)},
 knights(o,r,M,c){const[a,b,g]=c,add=at(M,o),wm=lit([1,.82,.48],1.2);
  /* a castle that carries its own drawbridge, with a lance for a bowsprit */
  add(loft([[1,-.3],[1,1],[-1,1],[-1,-.3],[-.55,-1],[.55,-1]],[[-.40,.100,.080],[-.34,.128,.094],[.18,.128,.094],[.26,.100,.080]]),ID,b);
  add(loft([[1,.75],[.55,1],[0,.86],[-.55,1],[-1,.75],[-.92,-.05],[-.55,-.72],[0,-1.2],[.55,-.72],[.92,-.05]],[[.24,.150,.140],[.29,.160,.150],[.315,.140,.130]]),ID,a);add(loft([[1,.75],[.55,1],[0,.86],[-.55,1],[-1,.75],[-.92,-.05],[-.55,-.72],[0,-1.2],[.55,-.72],[.92,-.05]],[[.262,.168,.158],[.280,.168,.158]]),ID,g);add(U.box,mat(0,-.012,.318,.030,.270,.012),g);add(U.box,mat(0,.040,.318,.250,.030,.012),g);
  add(U.cyl,mat(0,-.012,.42,.020,.20,.020,HALF),b);add(new T.CylinderGeometry(.18,1,1,12),mat(0,-.012,.43,.034,.05,.034,HALF),g);add(new T.ConeGeometry(1,1,12),mat(0,-.012,.63,.017,.26,.017,HALF),a);
  /* tall bays, each big enough for a walker */
  for(const s of SIDES)for(let i=0;i<4;i++){const z=-.285+i*.125;add(U.box,mat(s*.126,-.004,z,.012,.120,.066),[.07,.07,.08]);add(U.cyl,mat(s*.126,.056,z,.033,.012,.033,0,0,HALF),[.07,.07,.08]);add(U.box,mat(s*.1295,-.050,z,.004,.012,.056),wm);for(const e of SIDES)add(U.box,mat(s*.134,.004,z+e*.041,.026,.150,.014),b);add(new T.TorusGeometry(.040,.0065,6,18,Math.PI),mat(s*.134,.056,z,1,1,1.6,0,HALF),g);
   add(U.box,mat(s*.150,.030,z+.0625,.003,.105,.034),i%2?a:g);add(U.box,mat(s*.152,.028,z+.0625,.003,.050,.010),i%2?g:a)}
  /* walls, round towers with pointed roofs, and the hall */
  const wall=(x,z,w,l,y,h,q)=>{add(U.box,mat(x,y+h/2,z,w,h,l),q);const n=Math.max(2,Math.round(Math.max(w,l)/.026));for(let i=0;i<=n;i++)add(U.box,mat(w>l?x-w/2+i*w/n:x,y+h+.007,w>l?z:z-l/2+i*l/n,.013,.016,.013),q)};
  for(const s of SIDES)wall(s*.114,-.08,.018,.50,.092,.045,b);wall(0,.165,.23,.018,.092,.045,b);wall(0,-.335,.23,.018,.092,.045,b);
  for(const[x,z,h,k]of[[-.114,.165,.13,.034],[.114,.165,.13,.034],[-.114,-.335,.20,.038],[.114,-.335,.20,.038],[0,-.27,.27,.046]]){add(U.cyl,mat(x,.09+h/2,z,k,h,k),b);add(U.cyl,mat(x,.09+h,z,k*1.18,.018,k*1.18),g);add(new T.ConeGeometry(1,1,14),mat(x,.099+h+k*1.3,z,k*1.12,k*2.6,k*1.12),a);add(U.cyl,mat(x,.099+h+k*2.9,z,.0025,.06,.0025),g);add(U.box,mat(x,.099+h+k*3.2,z-.020,.002,.022,.040),a);for(let i=0;i<4;i++)add(U.box,mat(x+Math.cos(i*HALF+.78)*k,.09+h*.72,z+Math.sin(i*HALF+.78)*k,.008,.024,.008,0,-i*HALF-.78),wm)}
  add(U.box,mat(0,.135,-.09,.105,.085,.23),b);add(new T.CylinderGeometry(1,1,1,3),mat(0,.200,-.09,.074,.235,.050,HALF),a);for(const s of SIDES)for(let i=0;i<5;i++)add(U.box,mat(s*.0535,.140,-.17+i*.040,.003,.040,.012),wm);turret(add,0,.090,.085,.040,a,g,1,2);turret(add,0,-.094,-.02,.046,a,g,-1,2);
  for(let i=0;i<20;i++)add(U.box,mat((r()-.5)*.13,-.096,-.34+r()*.5,.014+r()*.04,.012+r()*.012,.014+r()*.04),i%3?b:a);for(const x of SIDES)for(const y of[.034,-.040])engine(add,x*.058,y,-.435,.040,b,wm)},
 csm(o,r,M,c){const[a,b,g]=c,add=at(M,o),fr=lit([1,.34,.10],1.3);
  /* a raider with two prows, chained together over a furnace */
  for(const s of SIDES){add(loft(PROF.slab,[[-.10,.052,.080],[.0,.060,.092],[.28,.052,.080],[.44,.034,.056],[.56,.006,.030]]),mat(s*.112,0,0,1,1,1,0,-s*.05),a);for(const z of[.02,.13,.24])add(loft(PROF.slab,[[z,.064,.096],[z+.014,.063,.095]]),mat(s*.112,0,0,1,1,1,0,-s*.05),g);
   for(let i=0;i<5;i++){add(U.cone,mat(s*.170,-.030+i%2*.060,.04+i*.066,.012,.080+r()*.03,.012,0,0,-s*HALF),i%2?g:b);add(U.cone,mat(s*.115,.105,.02+i*.070,.010,.070+.03*(i%2),.010,.35),b)}
   add(horn([[s*.095,.040,.40],[s*.125,.090,.52],[s*.085,.110,.64]],.016,.001,18,7),ID,g);add(horn([[s*.095,-.040,.40],[s*.120,-.085,.50],[s*.080,-.095,.60]],.014,.001,18,7),ID,g);turret(add,s*.108,.088,.17,.032,a,g,1,2);turret(add,s*.108,-.088,.10,.030,a,g,-1,2)}
  for(let j=0;j<4;j++)for(let i=0;i<6;i++){const t=i/5*2-1;add(new T.TorusGeometry(.0105,.0036,5,12),mat(t*.062,.040-(1-t*t)*.026,.06+j*.090,1,1.4,1,i%2?HALF:0,0,HALF),b)}
  /* furnace between them, then the citadel */
  add(U.bead,mat(0,0,-.02,.048,.056,.05),fr);for(let i=0;i<8;i++){const q=i*.7854;add(U.cone,mat(Math.cos(q)*.062,Math.sin(q)*.068,.02,.010,.085,.010,HALF),g)}add(loft(PROF.gothic,[[-.42,.090,.080],[-.36,.120,.105],[-.12,.120,.105],[-.05,.070,.070]]),ID,a);for(const z of[-.35,-.25,-.15])add(loft(PROF.gothic,[[z,.125,.110],[z+.014,.125,.110]]),ID,g);
  for(let i=0;i<9;i++)for(const s of SIDES)add(U.box,mat(s*.122,-.010+(i%2)*.030,-.35+i*.026,.012,.026,.012),i%3?b:fr);add(loft(PROF.slab,[[-.38,.072,.030,.125],[-.18,.068,.028,.125],[-.13,.040,.020,.115]]),ID,b);spire(add,0,.140,-.30,.062,.34,a,g);
  for(const s of SIDES){spire(add,s*.066,.110,-.34,.028,.20,a,g);spire(add,s*.060,.110,-.21,.022,.14,a,g);add(horn([[s*.030,.200,-.30],[s*.120,.250,-.31],[s*.155,.350,-.27],[s*.115,.420,-.22]],.017,.001,20,8),ID,g);add(loft(PROF.blade,[[-.40,.070,.010],[-.26,.090,.012],[-.18,.030,.006]]),mat(s*.180,-.030,0,1,1,1,0,0,-s*.22),a);for(let i=0;i<4;i++)add(U.cone,mat(s*(.140+i*.036),-.036-i*.010,-.42,.007,.07,.007,-HALF),g)}
  add(U.box,mat(0,.172,-.262,.044,.010,.004),fr);add(U.box,mat(0,.130,-.134,.058,.008,.004),fr);for(let i=0;i<14;i++)add(U.cone,mat((r()-.5)*.14,-.115,-.37+i*.022,.007,.05+r()*.05,.007,Math.PI-.3),i%2?g:b);for(const[x,y,k]of[[0,.0,.052],[-.066,.024,.032],[.066,.024,.032],[0,-.066,.026]])engine(add,x,y,-.45,k,b,fr)},
 death(o,r,M,c){const[a,b,g]=c,add=at(M,o),gl=lit([.65,1,.22],1.1),bone=[.62,.57,.42];
  /* swollen, split and still flying */
  add(loft(PROF.round,Array.from({length:22},(_,i)=>{const t=i/21,w=.150*Math.pow(Math.sin(.18+t*2.6),.62)*(1+.07*Math.sin(i*1.9));return[-.40+t*.74,w*1.05,w,-.018*Math.sin(t*3)]}),1),ID,a);
  for(let i=0;i<30;i++){const q=r()*6.28,t=r(),z=-.34+t*.60,w=.150*Math.pow(Math.sin(.18+(z+.40)/.74*2.6),.62),k=.018+r()*r()*.050;add(U.bead,mat(Math.cos(q)*w,Math.sin(q)*w*.95,z,k,k,k),i%4===0?gl:i%3?a.map(v=>v*1.12):b);if(i%4===0)add(new T.TorusGeometry(k*1.02,k*.22,5,14),mat(Math.cos(q)*w*1.01,Math.sin(q)*w*.96,z,1,1,1,0,HALF-q*0,0),b)}
  /* plates that no longer meet */
  for(let i=0;i<22;i++){const q=r()*6.28,z=-.32+r()*.54,w=.150*Math.pow(Math.sin(.18+(z+.40)/.74*2.6),.62)*1.05;add(U.box,mat(Math.cos(q)*w,Math.sin(q)*w,z,.014,.050+r()*.06,.050+r()*.07,r()*.4,0,q+(r()-.5)*.3),i%2?b:g)}
  /* gaping prow with a split belly */
  add(U.egg,mat(0,-.010,.330,.066,.058,.030),gl);for(let i=0;i<11;i++){const q=i/11*6.28;add(horn([[Math.cos(q)*.078,Math.sin(q)*.070-.01,.30],[Math.cos(q)*.112,Math.sin(q)*.100-.01,.37],[Math.cos(q)*.075,Math.sin(q)*.066-.01,.43+r()*.06]],.013,.002,12,6),ID,bone)}
  add(horn([[0,.110,.24],[0,.190,.36],[0,.175,.52],[0,.110,.58]],.026,.002,22,8),ID,bone);for(let i=0;i<8;i++)for(const s of SIDES)add(horn([[s*.004,-.140,-.20+i*.052],[s*.060,-.165,-.19+i*.052],[s*.090,-.110,-.18+i*.052]],.008,.003,10,6),ID,bone);add(U.egg,mat(0,-.128,-.02,.040,.030,.18),gl);
  /* chimneys, bells and drips */
  for(let i=0;i<7;i++){const x=(i-3)*.030,h=.12+.05*Math.cos(i*1.7)+.05*(3-Math.abs(i-3))/3,z=-.26+(i%2)*.045;add(U.cyl,mat(x,.120+h/2,z,.013,h,.013,(r()-.5)*.2,0,(r()-.5)*.2),i%2?b:g);add(U.cyl,mat(x,.120+h,z,.018,.014,.018),b);add(U.disc,mat(x,.130+h,z,.012,.06,.012),gl)}
  for(const[x,z,k]of[[-.13,.03,.042],[.13,.03,.042],[0,-.03,.054]]){add(U.cyl,mat(x,.180,z,.004,.10,.004),b);add(new T.CylinderGeometry(.42,1,1,14,1,true),mat(x,.160,z,k*.8,k*1.3,k*.8),g);add(U.bead,mat(x,.160+k*.62,z,k*.36,k*.30,k*.36),g);add(U.bead,mat(x,.160-k*.62,z,k*.2,k*.2,k*.2),b);add(horn([[x*1.2,.09,z-.06],[x*1.35,.20,z-.05],[x,.235,z]],.008,.006,12,6),ID,b)}
  for(let i=0;i<26;i++){const x=(r()-.5)*.26,z=-.30+r()*.50,h=.03+r()*.09;add(horn([[x,-.10,z],[x+(r()-.5)*.01,-.12-h*.5,z],[x,-.12-h,z]],.008,.0012,7,5),ID,i%4?a.map(v=>v*.8):gl)}
  for(const s of SIDES){add(horn([[s*.12,.02,-.18],[s*.23,.06,-.22],[s*.27,-.02,-.30],[s*.22,-.10,-.36]],.030,.004,20,8),ID,b);turret(add,s*.075,.115,.14,.032,g,b,1,1)}engine(add,-.045,.020,-.42,.056,b,gl);engine(add,.060,-.010,-.42,.046,b,gl);engine(add,.0,-.070,-.41,.032,b,gl)},
 thousand(o,r,M,c){const[a,b,g]=c,add=at(M,o),fx=lit([.35,.75,1],1.4),pk=lit([.95,.35,.85],1);
  /* two curved horns of a barque round a pyramid that floats clear of the deck */
  const hull=[[0,.150,-.56],[0,.060,-.47],[0,-.030,-.34],[0,-.058,-.10],[0,-.052,.16],[0,-.004,.36],[0,.110,.50],[0,.230,.53]];add(horn(hull,.058,.058,46,10),mat(0,0,0,1.55,1,1),a);add(horn(hull.map(([x,y,z])=>[x,y+.052,z]),.012,.012,46,6),mat(0,0,0,1.4,1,1),b);for(const s of SIDES)add(horn(hull.map(([x,y,z])=>[s*.088,y+.010,z*.985]),.0085,.0085,46,6),ID,b);
  for(let i=0;i<13;i++){const z=-.32+i*.052;add(new T.TorusGeometry(.062,.007,6,24),mat(0,-.050+Math.pow(Math.abs(z+.02)*2.1,3)*.05,z,1.55,1,1),i%2?b:g)}
  add(new T.TorusGeometry(.050,.011,8,30,4.6),mat(0,.265,.485,1,1,1,0,HALF,1.0),b);add(U.bead,mat(0,.265,.485,.024,.024,.024),fx);add(new T.TorusGeometry(.036,.008,8,26,4.6),mat(0,.190,-.560,1,1,1,0,HALF,1.0),b);
  /* the pyramid */
  for(let i=0;i<6;i++){const k=.170-i*.026;add(new T.CylinderGeometry(.86,1,1,4),mat(0,.070+i*.034,-.07,k,.030,k,0,HALF/2),i%2?g:a);add(U.box,mat(0,.056+i*.034,-.07,k*1.40,.005,k*1.40),b)}add(U.cone,mat(0,.300,-.07,.034,.070,.034,0,HALF/2),b);add(U.oct,mat(0,.385,-.07,.022,.036,.022),fx);add(U.box,mat(0,.020,-.07,.180,.010,.180),fx);
  for(const s of SIDES)for(const e of SIDES)add(U.box,mat(s*.061,.150,-.07+e*.088,.012,.012,.012),fx);add(U.box,mat(0,.095,.052,.030,.040,.010),fx);
  /* obelisks, discs and paper-thin sails */
  for(const s of SIDES){for(const z of[-.27,.15]){add(U.taper,mat(s*.105,.075,z,.018,.210,.018),a);add(U.cone,mat(s*.105,.190,z,.0055,.030,.0055,0,HALF/2),b);add(U.box,mat(s*.105,.080,z,.020,.006,.028),b);add(U.box,mat(s*.105,.110,z,.020,.004,.024),pk)}
   for(let i=0;i<3;i++){const x=s*(.235+i*.045),z=-.22+i*.150,k=.052-i*.008;add(U.disc,mat(x,.030+i*.022,z,k,.16,k),b);add(U.disc,mat(x,.036+i*.022,z,k*.74,.16,k*.74),a);add(new T.TorusGeometry(k*1.05,.004,6,28),mat(x,.031+i*.022,z,1,1,1,HALF),fx)}
   for(let i=0;i<6;i++)add(horn([[s*.080,-.035,-.26+i*.028],[s*(.20+i*.018),-.050,-.30+i*.010],[s*(.31-i*.014),-.010-i*.012,-.45+i*.022]],.0090,.0012,16,6),ID,i%2?b:g)}
  for(let i=0;i<12;i++){const q=i*.5236;add(U.oct,mat(Math.cos(q)*.155,.340+Math.sin(q*3)*.012,-.07+Math.sin(q)*.155,.007,.013,.007),i%2?fx:pk)}for(const[x,k]of[[0,.040],[-.056,.024],[.056,.024]])engine(add,x,-.020,-.430,k,b,fx)},
 eaters(o,r,M,c){const[a,b,g]=c,add=at(M,o),fr=lit([1,.38,.08],1.4);
  /* an axe with engines */
  const blade=(z0,H,W,s)=>{const q=new T.Shape();q.moveTo(-W*.6,-H*.30);q.quadraticCurveTo(0,-H*.40,W*.55,-H);q.quadraticCurveTo(W*1.35,0,W*.55,H);q.quadraticCurveTo(0,H*.40,-W*.6,H*.30);q.closePath();return new T.ExtrudeGeometry(q,{depth:.030*s,bevelEnabled:true,bevelSize:.014*s,bevelThickness:.018*s,bevelSegments:1,curveSegments:22}).translate(z0,0,-.015*s).rotateY(-HALF)};
  add(blade(.40,.300,.150,1),ID,b);add(blade(.385,.225,.110,1.75),ID,a);add(blade(.360,.120,.080,2.6),ID,g);for(let i=0;i<15;i++){const t=(i/14*2-1),y=t*.285,z=.40+.150*(.55+.42*(1-t*t));add(U.cone,mat(0,y,z+.026,.012,.055,.012,HALF),g)}
  add(U.bead,mat(0,0,.41,.056,.036,.036),fr);for(const s of SIDES)for(const y of[-.12,-.06,.06,.12])add(U.bead,mat(s*.040,y,.345,.010,.010,.010),b);
  add(loft(PROF.slab,[[-.42,.080,.082],[-.37,.110,.105],[-.12,.110,.105],[-.05,.072,.076],[.28,.056,.066],[.34,.050,.090]]),ID,a);for(let i=0;i<7;i++)add(loft(PROF.slab,[[-.03+i*.044,.078-i*.003,.082-i*.002],[-.018+i*.044,.078-i*.003,.082-i*.002]]),ID,i%2?g:b);
  /* exhausts out of the flanks, chains off everything */
  for(const s of SIDES){for(let i=0;i<5;i++){const z=-.34+i*.050;add(horn([[s*.090,.040,z],[s*.150,.060,z-.010],[s*.185,.100,z-.050],[s*.190,.150,z-.090]],.0125,.0125,16,7),ID,i%2?b:g);add(U.bead,mat(s*.190,.152,z-.092,.011,.011,.011),fr)}
   for(let j=0;j<3;j++)for(let i=0;i<13;i++){const t=i/12,z=-.16+j*.015+t*.42,y=-.02-j*.030-Math.sin(t*3.1416)*(.09+j*.03);add(new T.TorusGeometry(.0105,.0034,5,10),mat(s*(.105+j*.008-t*.035),y,z,1,1,1.4,i%2?0:HALF,HALF,0),b)}
   add(loft(PROF.blade,[[-.40,.060,.012],[-.28,.105,.014],[-.16,.120,.012],[-.12,.010,.006]]),mat(s*.165,-.050,0,1,1,1,0,0,s*.30),a);add(horn([[s*.050,.130,-.28],[s*.140,.190,-.28],[s*.170,.300,-.22],[s*.120,.370,-.14]],.022,.001,20,8),ID,b);turret(add,s*.076,.098,-.17,.038,a,g,1,2);turret(add,s*.036,.078,.06,.028,a,g,1,3)}
  for(let i=0;i<5;i++)add(U.box,mat(0,.125+i*.034,-.29+i*.006,.120-i*.017,.036,.150-i*.020),i%2?g:a);add(U.box,mat(0,.250,-.215,.050,.012,.006),fr);for(let i=0;i<8;i++){add(U.cone,mat((i-3.5)*.017,.315+.018*(i%2),-.27,.0065,.080,.0065),b);add(U.cone,mat((r()-.5)*.13,-.115,-.36+i*.036,.009,.075,.009,Math.PI-.35),i%2?b:g)}turret(add,0,-.100,-.22,.048,a,g,-1,2);
  for(let i=0;i<26;i++)add(U.bead,mat((i%2?1:-1)*.111,-.050+(i%3)*.050,-.365+Math.floor(i/2)*.019,.005,.007,.007),b);for(const x of SIDES)for(const y of SIDES)engine(add,x*.050,y*.046,-.45,.040,g,fr);engine(add,0,0,-.46,.030,g,fr)},
 emperors(o,r,M,c){const[a,b,g]=c,add=at(M,o),pk=lit([1,.45,.88],1.3),wh=lit([1,.86,.96],1.1);
  /* a great horn, played at whoever is in front */
  add(loft(PROF.round,[[-.42,.022,.024],[-.34,.058,.054],[-.16,.066,.060],[.06,.040,.040],[.24,.040,.040],[.36,.064,.062],[.45,.112,.106],[.50,.165,.155],[.515,.172,.162]],1),ID,a);add(new T.TorusGeometry(.168,.009,8,60),mat(0,0,.512,1,.95,1),g);add(loft(PROF.round,[[.40,.010,.010],[.47,.110,.104],[.518,.158,.148]],1),ID,b);add(U.bead,mat(0,0,.475,.060,.058,.030),pk);
  for(let i=0;i<4;i++)add(new T.TorusGeometry(.070+i*.030,.0028,6,48),mat(0,0,.545+i*.030,1,.95,1),i%2?wh:pk);for(let i=0;i<12;i++){const q=i*.5236;add(horn([[Math.cos(q)*.042,Math.sin(q)*.042,.26],[Math.cos(q)*.070,Math.sin(q)*.068,.37],[Math.cos(q)*.172,Math.sin(q)*.163,.51]],.004,.004,16,5),ID,g)}
  /* pipes curling back along the hull, and a lyre of strings */
  for(const s of SIDES){for(let i=0;i<5;i++){const L=.12+i*.055;add(horn([[s*(.040+i*.012),.030-i*.016,.12],[s*(.085+i*.018),.036-i*.020,-.02],[s*(.105+i*.020),.030-i*.022,-L]],.012,.012,24,8),ID,i%2?g:a);add(new T.CylinderGeometry(1,.55,1,14,1,true),mat(s*(.105+i*.020),.030-i*.022,-L-.026,.024,.052,.024,-HALF),g);add(U.disc,mat(s*(.105+i*.020),.030-i*.022,-L-.040,.017,.06,.017,HALF),pk)}
   add(horn([[s*.040,.040,-.26],[s*.150,.110,-.27],[s*.175,.260,-.24],[s*.095,.360,-.20],[s*.120,.420,-.17]],.020,.004,34,9),ID,a);add(horn([[s*.044,.050,-.262],[s*.140,.118,-.272],[s*.162,.260,-.242],[s*.086,.355,-.202]],.006,.003,30,6),ID,g);add(loft(PROF.round,[[-.40,.004,.003],[-.30,.060,.007],[-.16,.070,.007],[-.02,.004,.003]],1),mat(s*.120,-.055,0,1,1,1,0,0,-s*.5),b)}
  add(horn([[-.165,.270,-.238],[0,.245,-.236],[.165,.270,-.238]],.010,.010,20,8),ID,g);for(let i=0;i<9;i++)add(U.cyl,mat((i-4)*.026,.155,-.250,.0018,.19-.004*Math.abs(i-4),.0018,-.06),i%2?wh:pk);
  add(loft(PROF.round,[[-.34,.014,.010,.060],[-.24,.040,.030,.064],[-.12,.034,.026,.062],[-.02,.008,.006,.052]],1),ID,b);for(let i=0;i<9;i++)add(U.bead,mat(0,.090-Math.abs(i-4)*.0035,-.27+i*.026,.0075,.006,.0085),pk);for(let i=0;i<10;i++)add(new T.TorusGeometry(1,.075,6,28),mat(0,0,-.33+i*.040,.066-.0016*i,.061-.0016*i,.05),i%2?g:b);
  for(let i=0;i<22;i++){const q=r()*6.28;add(U.bead,mat(Math.cos(q)*.043,Math.sin(q)*.043,.05+r()*.22,.005,.005,.005),i%3?g:pk)}for(const[x,y,k]of[[0,0,.036],[-.046,.018,.022],[.046,.018,.022],[0,-.045,.022]])engine(add,x,y,-.435,k,b,pk)},
 daemons(o,r,M,c){const[a,b,g]=c,add=at(M,o),fx=lit([1,.28,.80],1.3),ey=lit([1,.80,.25],1.3);
  /* not built. a wound in space with things growing round it */
  add(U.bead,mat(0,0,0,.120,.120,.150),fx);for(let k=0;k<9;k++){const q=k*.698,L=.30+r()*.12,x=Math.cos(q),y=Math.sin(q);add(horn([[x*.050,y*.050,-.40+r()*.08],[x*.165,y*.160,-.18],[x*(.175+r()*.03),y*(.165+r()*.03),.08],[x*.120,y*.115,.28],[x*.030,y*.030,.30+L*.6]],.034,.002,34,8),ID,[a,b,a][k%3]);
   for(let j=0;j<5;j++){const t=-.24+j*.10,h=.05+r()*.06;add(horn([[x*.178,y*.170,t],[x*(.20+h*.5),y*(.19+h*.5),t+.012],[x*(.20+h),y*(.19+h),t-.030]],.011,.001,9,6),ID,g)}}
  /* the eye */
  add(U.bead,mat(0,.030,.215,.066,.058,.040),ey);add(U.egg,mat(0,.030,.252,.010,.046,.010),[.02,.01,.02]);for(const s of SIDES)add(horn([[-.085,.030,.215],[0,.030+s*.074,.245],[.085,.030,.215]],.014,.010,18,8),ID,a);
  /* crown of great horns */
  for(const s of SIDES){add(horn([[s*.080,.130,.10],[s*.200,.250,.08],[s*.260,.400,.16],[s*.180,.500,.30]],.036,.001,30,9),ID,g);add(horn([[s*.120,.090,-.05],[s*.270,.150,-.12],[s*.370,.270,-.08],[s*.360,.380,.04]],.028,.001,28,8),ID,g);
   /* wings of torn skin on long fingers */
   for(let i=0;i<5;i++){const q=.45-i*.34,L=.40-i*.030,X=t=>[s*(.12+Math.cos(q)*L*t),.02+Math.sin(q)*L*t+.05*Math.sin(t*3),-.16-t*.16];add(horn([X(0),X(.5),X(1)],.010,.0015,16,6),ID,b);if(i<4){const u=.45-(i+1)*.34,K=.40-(i+1)*.030,Y=t=>[s*(.12+Math.cos(u)*K*t),.02+Math.sin(u)*K*t+.05*Math.sin(t*3),-.16-t*.16],P=[],n=7;for(let j=0;j<n;j++){const t=j/n,e=(j+1)/n,sag=.10*Math.sin((j+1)/n*2);const A=X(t),B=X(e),C=Y(t),D=Y(e);for(const T0 of[[A,C,D],[A,D,B]]){for(const v of T0)P.push(...v);for(const v of[...T0].reverse())P.push(v[0],v[1],v[2]-.004)}}const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute(P,3));w.computeVertexNormals();add(w,ID,a.map(v=>v*.75))}}}
  for(let k=0;k<8;k++){const q=k*.785+.3;add(horn([[Math.cos(q)*.050,Math.sin(q)*.050,-.34],[Math.cos(q)*.110,Math.sin(q)*.110,-.46],[Math.cos(q+.7)*.080,Math.sin(q+.7)*.080,-.58],[Math.cos(q+1.5)*.130,Math.sin(q+1.5)*.130,-.68-r()*.08]],.018,.001,24,7),ID,k%2?a:b)}
  for(let i=0;i<34;i++){const q=r()*6.28,d=.24+r()*.16,k=.008+r()*r()*.022;add(U.oct,mat(Math.cos(q)*d,Math.sin(q)*d,-.30+r()*.60,k,k*1.8,k,r()*3,r()*3,0),i%4?b:fx)}for(let i=0;i<9;i++){const q=r()*6.28;add(U.bead,mat(Math.cos(q)*.180,Math.sin(q)*.172,-.18+r()*.34,.013,.013,.013),ey)}},
 cknights(o,r,M,c){const[a,b,g]=c,add=at(M,o),fr=lit([1,.42,.10],1.3);
  /* a fortress broken in half and wired back together, held out like a claw */
  add(loft([[1,-.2],[.85,1],[-.7,.9],[-1,-.3],[-.5,-1],[.6,-.9]],[[-.40,.090,.082],[-.33,.125,.105],[-.02,.128,.104],[.04,.090,.080]]),ID,a);add(loft([[.9,-.4],[1,.8],[-.8,1],[-1,-.2],[-.4,-1],[.5,-1]],[[.09,.090,.074],[.14,.118,.098],[.26,.108,.086],[.32,.070,.060]]),mat(.022,-.020,0,1,1,1,0,.10,.16),a);add(U.bead,mat(.010,-.008,.065,.056,.050,.040),fr);
  for(let i=0;i<12;i++){const q=i*.5236;add(horn([[Math.cos(q)*.085,Math.sin(q)*.075,-.01],[Math.cos(q)*(.125+r()*.03),Math.sin(q)*(.115+r()*.03),.065],[Math.cos(q)*.090+.02,Math.sin(q)*.080-.02,.14]],.0075,.0075,12,5),ID,i%3?b:g)}
  /* the claw */
  for(const[q,L]of[[.5,.34],[2.64,.32],[-1.57,.30]]){const x=Math.cos(q),y=Math.sin(q);add(U.bead,mat(x*.115+.02,y*.100-.02,.29,.040,.040,.040),b);add(horn([[x*.110+.02,y*.095-.02,.28],[x*.205+.02,y*.185-.02,.40],[x*.150+.01,y*.135-.01,.28+L*.95],[x*.030,y*.030,.30+L]],.034,.002,26,7),ID,b);for(let i=0;i<3;i++)add(horn([[x*(.170-i*.012)+.02,y*(.155-i*.012)-.02,.35+i*.070],[x*(.235-i*.012)+.02,y*(.215-i*.012)-.02,.36+i*.070],[x*(.250-i*.018)+.02,y*(.230-i*.018)-.02,.32+i*.070]],.010,.001,9,6),ID,g)}
  add(U.cyl,mat(.020,-.020,.40,.024,.20,.024,HALF),g);add(U.cyl,mat(.020,-.020,.50,.032,.030,.032,HALF),b);add(U.disc,mat(.020,-.020,.522,.018,.05,.018,HALF),fr);
  /* one tower stands, the others are stumps */
  const stump=(x,z,h,k,l)=>{add(U.cyl,mat(x,.09+h/2,z,k,h,k,l,0,l*.7),b);for(let i=0;i<7;i++){const q=i*.9;add(U.box,mat(x+Math.cos(q)*k*.86,.09+h+r()*.02,z+Math.sin(q)*k*.86,.014,.024+r()*.035,.014,r()*.3,q),b)}add(U.cyl,mat(x,.09+h*.55,z,k*1.08,.012,k*1.08,l,0,l*.7),g)};stump(-.080,-.30,.090,.038,.05);stump(.085,-.10,.055,.040,-.06);stump(-.075,-.06,.075,.032,.10);
  add(U.cyl,mat(.050,.225,-.270,.050,.28,.050,.03,0,-.05),b);add(U.cyl,mat(.057,.365,-.266,.062,.022,.062,0,0,-.05),g);for(let i=0;i<7;i++){const q=i*.8976;add(horn([[.057+Math.cos(q)*.052,.37,-.266+Math.sin(q)*.052],[.057+Math.cos(q)*.085,.42,-.266+Math.sin(q)*.085],[.057+Math.cos(q)*.060,.49+r()*.04,-.266+Math.sin(q)*.060]],.012,.001,12,6),ID,i%2?g:b)}for(let i=0;i<5;i++)add(U.box,mat(.050+Math.cos(i*1.26)*.050,.24+i*.022,-.270+Math.sin(i*1.26)*.050,.012,.026,.012,0,-i*1.26),fr);
  for(const s of SIDES)for(let i=0;i<4;i++){const z=-.290+i*.080;add(U.box,mat(s*.122,-.008,z,.012,.092,.048),[.05,.04,.04]);add(U.box,mat(s*.126,-.030,z,.004,.020,.036),fr);add(U.cone,mat(s*.150,.055,z+.040,.012,.090,.012,0,0,-s*1.1),g);add(U.box,mat(s*.134,-.004,z+.040,.022,.125,.013,(r()-.5)*.2),b)}
  for(let i=0;i<26;i++){const u=r()<.5;add(U.box,mat((r()-.5)*.20,(u?1:-1)*.098,-.35+r()*.34,.03+r()*.05,.014+r()*.012,.03+r()*.05,(r()-.5)*.2,r(),(r()-.5)*.2),i%3?a:b)}for(let i=0;i<7;i++)add(U.box,mat(-.13+(i%2)*.012,.150-i*.004,-.33+i*.040,.003,.060+r()*.04,.022,0,0,.2),i%2?a:g);
  turret(add,.0,.100,.0,.044,a,g,1,2);turret(add,-.020,-.100,-.16,.052,a,g,-1,2);engine(add,-.050,.022,-.435,.054,b,fr);engine(add,.058,.030,-.43,.040,b,fr);engine(add,.012,-.056,-.43,.034,b,fr)},
 drukhari(o,r,M,c){const[a,b,g]=c,add=at(M,o),gl=lit([.45,1,.55],1.2),vi=lit([.75,.35,1],1.1);
  /* three thin hulls and far too many edges */
  add(loft(PROF.blade,[[-.42,.016,.020],[-.32,.044,.050],[-.10,.040,.046],[.16,.024,.030],[.46,.010,.014],[.72,.001,.002]]),ID,a);add(loft(PROF.blade,[[-.36,.018,.012,.040],[-.22,.034,.024,.046],[-.04,.020,.014,.042],[.10,.003,.003,.030]]),ID,b);
  for(const s of SIDES){add(loft(PROF.blade,[[-.36,.008,.010],[-.24,.026,.028],[-.06,.022,.024],[.20,.010,.012],[.46,.001,.002]]),mat(s*.165,-.030,.02,1,1,1,0,-s*.06),a);for(const[z,k]of[[-.18,1],[-.05,.8]])add(horn([[s*.030,0,z],[s*.095,.030*k,z+.03],[s*.160,-.026,z]],.0095,.0095,16,6),ID,b);
   /* swept blades, each hooked at the tip */
   for(let i=0;i<4;i++){const z=-.06-i*.085,L=.30-i*.035;add(loft([[1,0],[0,.10],[-.6,0],[0,-.10]],[[0,.040,.05],[L*.6,.026,.04],[L*.92,.010,.03],[L,.001,.01]]),mat(s*.160,-.025,z,1,1,1,0,s*(HALF+.62+i*.08),0).multiply(mat(0,0,0,1,1,1,-.20+i*.13)),i%2?b:a);
    add(horn([[s*(.160+L*.78),.030-i*.020,z-L*.52],[s*(.180+L*.95),.040-i*.022,z-L*.40],[s*(.185+L*.98),.045-i*.022,z-L*.18]],.0060,.0008,14,6),ID,g)}
   add(horn([[s*.020,-.010,.30],[s*.075,-.020,.40],[s*.070,-.020,.56],[s*.030,-.010,.66]],.0085,.0008,20,6),ID,g);for(let i=0;i<6;i++)add(U.cone,mat(s*(.182-i*.002),-.030,-.16+i*.075,.004,.050,.004,.9,0,-s*1.0),g);add(U.disc,mat(s*.165,-.030,-.335,.012,.05,.012,HALF),gl)}
  /* raked masts and ragged sails */
  const sail=(x,z,H,W,tilt,q)=>{const sh=new T.Shape();sh.moveTo(W*.55,0);sh.quadraticCurveTo(W*.10,H*.55,-W*.95,H);let y=H;for(let i=0;i<6;i++){const t=(i+1)/6,u=H*(1-t);sh.lineTo(-W*(.62-.30*t)+W*.20,y-(y-u)*.62);sh.lineTo(-W*(.95-.25*t)*(1-t*.35),u+.004);y=u}sh.closePath();const m=mat(x,.030,z,1,1,1,0,0,tilt);add(new T.ExtrudeGeometry(sh,{depth:.004,bevelEnabled:false,curveSegments:14}).rotateY(-HALF),m,q);add(horn([[0,0,W*.55],[0,H*.50,W*.16],[0,H*1.02,-W*.98]],.0062,.001,24,6),m,g);for(let i=1;i<5;i++)add(horn([[0,H*i*.2,W*(.42-i*.13)],[0,H*i*.2+.004,-W*.12*i],[0,H*(i*.2-.03),-W*(.30+.10*i)]],.0026,.001,8,5),m,g)};
  sail(0,-.06,.46,.23,0,b);sail(.012,-.20,.34,.19,-.60,a.map(v=>v*1.5));sail(-.012,-.20,.34,.19,.60,a.map(v=>v*1.5));sail(0,.10,.22,.12,0,b);add(loft(PROF.blade,[[-.34,.005,.11],[-.18,.006,.09],[-.02,.001,.01]]),mat(0,-.070,0,1,1,1),b);add(horn([[0,-.17,-.30],[0,-.23,-.20],[0,-.20,-.06]],.008,.001,14,6),ID,g);
  for(let i=0;i<8;i++)for(const s of SIDES)add(U.box,mat(s*(.040-i*.0022),.012,-.27+i*.052,.004,.005,.022),i%3?gl:vi);add(U.bead,mat(0,.068,-.16,.012,.010,.022),vi);for(const[x,y,k]of[[0,.006,.026],[-.030,-.012,.014],[.030,-.012,.014]])engine(add,x,y,-.44,k,b,gl)},
 cults(o,r,M,c){const[a,b,g]=c,add=at(M,o),am=lit([1,.75,.35],1.2),vi=lit([.85,.35,1],1.2),hz=[.62,.46,.06],dk=[.12,.11,.11];
  /* a worn-out ore hauler. Everything on it still has a work number */
  add(U.box,mat(0,-.020,-.02,.090,.070,.62),b);for(let i=0;i<8;i++)for(const s of SIDES)add(U.box,mat(s*.055,-.020,-.30+i*.080,.020,.090,.012),dk);
  /* boring head */
  add(U.cyl,mat(0,0,.31,.105,.060,.105,HALF),b);add(new T.ConeGeometry(1,1,18),mat(0,0,.46,.092,.25,.092,HALF),[.30,.30,.31]);for(let j=0;j<3;j++)add(horn(Array.from({length:14},(_,i)=>{const t=i/13,q=t*7+j*2.094,k=.096*(1-t);return[Math.cos(q)*k,Math.sin(q)*k,.335+t*.25]}),.012,.004,44,6),ID,g);for(let i=0;i<14;i++){const q=i*.4488;add(U.box,mat(Math.cos(q)*.108,Math.sin(q)*.108,.31,.012,.024,.050,0,0,q),i%2?hz:dk)}
  /* mismatched tanks and containers */
  for(let i=0;i<3;i++){const z=-.23+i*.150;add(loft(PROF.round,[[z-.062,.036,.036],[z-.052,.056,.056],[z+.052,.056,.056],[z+.062,.036,.036]],1),mat(-.105,.000,0,1,1,1),i%2?a:a.map(v=>v*.8));for(const e of[-.034,.034])add(new T.TorusGeometry(.058,.005,6,24),mat(-.105,0,z+e,1,1,1),dk);add(U.cyl,mat(-.105,.066,z,.013,.022,.013),g)}
  for(let i=0;i<3;i++)for(const y of[-.040,.046]){const z=-.225+i*.140,q=[a,g,b][(i+(y>0?1:0))%3];add(U.box,mat(.100,y,z,.092,.080,.125),q);for(let j=0;j<7;j++)add(U.box,mat(.1475,y,z-.052+j*.0174,.004,.074,.006),q.map(v=>v*.7))}add(U.box,mat(.150,.046,-.085,.004,.034,.050),vi);
  /* cab, crane, lamps */
  add(loft(PROF.slab,[[.16,.080,.050,.075],[.26,.078,.046,.075],[.29,.060,.034,.066]]),ID,a);add(U.box,mat(0,.088,.287,.110,.022,.006),am);add(U.box,mat(0,.132,.205,.100,.012,.080),dk);for(let i=0;i<4;i++)add(U.bead,mat(-.036+i*.024,.146,.242,.008,.008,.008),am);for(let i=0;i<6;i++)add(U.box,mat(-.070+i*.028,.118,.262,.012,.008,.008,0,0,.6),i%2?hz:dk);
  add(U.cyl,mat(-.030,.085,.050,.032,.050,.032),hz);add(U.box,mat(-.030,.170,-.030,.014,.014,.26,-.55),hz);for(let i=0;i<8;i++)add(U.box,mat(-.030,.112+i*.0165,.060-i*.0268,.028,.004,.012,-.55+(i%2?.8:-.8)),hz.map(v=>v*.7));add(U.cyl,mat(-.030,.190,-.140,.0018,.095,.0018),dk);add(horn([[-.030,.143,-.140],[-.012,.128,-.140],[-.030,.115,-.140],[-.046,.126,-.140]],.005,.002,12,5),ID,dk);
  /* what is really on board */
  const S0=Array.from({length:16},(_,i)=>{const t=i/15,q=t*11;return[Math.cos(q)*(.122+.02*Math.sin(t*9)),Math.sin(q)*.108-.010,-.36+t*.58]});add(horn(S0,.020,.006,90,8),ID,[.36,.16,.44]);for(let i=1;i<15;i++){const p=S0[i];add(U.bead,mat(p[0]*1.10,p[1]*1.12,p[2],.0065,.0065,.0065),i%2?vi:[.7,.62,.62])}for(let k=0;k<4;k++){const q=.4+k*.75;add(horn([[Math.cos(q)*.07,Math.sin(q)*.07+.02,-.34],[Math.cos(q)*.17,Math.sin(q)*.15+.04,-.33],[Math.cos(q)*.19,Math.sin(q)*.18+.04,-.25],[Math.cos(q)*.145,Math.sin(q)*.14+.04,-.18]],.014,.001,18,6),ID,[.36,.16,.44])}
  add(loft(PROF.slab,[[-.42,.080,.076],[-.38,.100,.094],[-.31,.100,.094],[-.29,.070,.064]]),ID,b);for(let i=0;i<4;i++)add(loft(PROF.slab,[[-.405+i*.028,.104,.098],[-.396+i*.028,.104,.098]]),ID,i%2?g:dk);for(const x of[-.05,.01,.06]){add(U.cyl,mat(x,.140,-.355,.011,.10+x*.4,.011),dk);add(U.disc,mat(x,.192+x*.2,-.355,.009,.05,.009),am)}
  for(let i=0;i<22;i++)add(U.box,mat((r()-.5)*.13,-.060-r()*.010,-.34+r()*.62,.014+r()*.03,.014,.014+r()*.03),i%3?dk:g);turret(add,.045,.060,.10,.026,b,dk,1,2);turret(add,0,-.060,.18,.028,b,dk,-1,2);engine(add,-.046,.0,-.445,.050,dk,am);engine(add,.052,.0,-.445,.044,dk,am);engine(add,0,.060,-.435,.022,dk,vi)}};
/* one ship. Fleets are drawn by repeating it, so there is only one to build per race */
function vessel(f){const o=collect(),b=BASE_(f);VESSEL[b](o,rng('fleet '+b),ID,KIT[f].c);return o.done()}

/* ---------- development ---------- */
/* one building, foot at y=0, about 1 high */
const BUILD={
 marines(add,r,c){const h=.55+r()*.4;add(loft(PROF.slab,[[-.5,.40,.40],[.35,.34,.34],[.5,.38,.38]]),mat(0,h*.5,0,1,1,h,-HALF),c[0]);for(const a of SIDES)for(const b of SIDES){add(U.box,mat(a*.32,h*.42,b*.32,.18,h*.84,.18),c[1]);add(U.box,mat(a*.32,h*.88,b*.32,.23,.07,.23),c[2])}add(U.egg,mat(0,h*1.02,0,.24,.20,.24),c[1]);add(U.cyl,mat(0,h*1.28,0,.025,.34,.025),c[2])},
 sisters(add,r,c){const h=.7+r()*.4;add(U.box,mat(0,h*.28,-.05,.34,h*.56,.86),c[0]);add(new T.CylinderGeometry(1,1,1,3),mat(0,h*.60,-.05,.24,.86,.18,HALF),c[2]);for(const s of SIDES){add(U.box,mat(s*.22,h*.45,.40,.17,h*.9,.17),c[0]);add(U.cone,mat(s*.22,h*1.12,.40,.12,h*.5,.12,0,HALF/2),c[1])}add(U.disc,mat(0,h*.52,.40,.10,.8,.10,HALF),lit([1,.45,.2],.8))},
 guard(add,r,c){add(loft(PROF.slab,[[-.5,.46,.46],[.5,.34,.34]]),mat(0,.12,0,1,1,.26,-HALF),c[1]);add(U.box,mat(0,.32,-.05,.40,.20,.44),c[0]);add(U.cyl,mat(.10,.46,.18,.035,.56,.035,HALF-.35),c[1]);if(r()<.5){add(U.cyl,mat(-.34,.42,.2,.09,.84,.09),c[2]);add(U.cyl,mat(-.34,.86,.2,.11,.05,.11),c[1])}add(U.box,mat(.36,.10,.30,.26,.20,.20,0,r()),c[2])},
 imperium(add,r,c){const h=.6+r()*.5;add(U.box,mat(0,h*.25,0,.62,h*.5,.62),c[0]);add(U.box,mat(0,h*.6,0,.40,h*.4,.40),c[1]);add(U.cone,mat(0,h*1.05,0,.20,h*.6,.20,0,HALF/2),c[2]);for(const s of[-1,1])add(U.cone,mat(s*.27,h*.62,.27,.05,h*.45,.05),c[2])},
 chaos(add,r,c){for(let i=0;i<4;i++){const t=(r()-.5)*.9,u=(r()-.5)*.9;add(U.cone,mat(-u*.35,.45,t*.35,.17-.02*i,1.2-.18*i,.17-.02*i,t,r()*3,u),c[i%2])}add(U.box,mat(0,.08,0,.7,.18,.7,0,.78),c[1])},
 orks(add,r,c){let y=0;for(let i=0;i<4;i++){const h=.18+r()*.16;add(U.box,mat((r()-.5)*.14,y+h/2,(r()-.5)*.14,.75-.12*i,h,.7-.12*i,(r()-.5)*.2,r(),(r()-.5)*.24),c[Math.floor(r()*3)]);y+=h*.9}add(U.cyl,mat(.3,.55,.1,.06,1.1,.06,.1),c[2])},
 aeldari(add,r,c){const h=.8+r()*.7;add(U.egg,mat(0,.12,0,.36,.18,.36),c[0]);add(U.egg,mat(0,h*.45,0,.085,h*.55,.085),c[0]);add(U.egg,mat(.16,h*.25,.05,.06,h*.32,.06),c[1])},
 necrons(add,r,c){add(U.cone,mat(0,.36,0,.58,.75,.58,0,HALF/2),c[0]);add(U.cone,mat(0,.78,0,.09,.2,.09,0,HALF/2),c[2]);for(const s of[-1,1])add(U.box,mat(s*.62,.35,0,.07,.7,.07),c[1])},
 tau(add,r,c){add(U.egg,mat(0,.08,0,.52,.22,.52),c[1]);add(U.cyl,mat(.38,.35,0,.06,.7,.06),c[0]);add(U.egg,mat(.38,.72,0,.20,.05,.20),c[1]);add(U.egg,mat(-.4,.06,.22,.20,.12,.20),c[0])},
 tyranids(add,r,c){for(let i=0;i<4;i++){const h=.5+r()*.9,t=(r()-.5)*.7,x=(r()-.5)*.6,z=(r()-.5)*.6;add(U.bell,mat(x,h*.4,z,.13,h*.85,.13,t,0,t*.6),c[i%2]);add(U.egg,mat(x,.08,z,.22,.15,.22),c[1])}},
 votann(add,r,c){add(new T.CylinderGeometry(1,1.1,1,6),mat(0,.16,0,.46,.32,.46),c[1]);add(new T.CylinderGeometry(1,1,1,6),mat(0,.42,0,.28,.24,.28),c[0]);add(U.box,mat(0,.62,0,.12,.3,.12),c[2])},
 agents(add,r,c){const h=.8+r()*.5;add(U.taper,mat(0,h*.5,0,.42,h,.42),c[0]);add(U.box,mat(0,h*.30,0,.62,.10,.62),c[1]);add(U.cyl,mat(0,h*1.15,0,.02,h*.5,.02),c[1]);add(U.box,mat(0,h*.55,.20,.10,h*.5,.03),c[2])},
 grey(add,r,c){const h=.7+r()*.4;add(U.hex,mat(0,h*.22,0,.42,h*.44,.42),c[0]);add(U.taper,mat(0,h*.8,0,.22,h*.8,.22),c[1]);add(U.oct,mat(0,h*1.32,0,.07,.16,.07),lit([.45,.75,1],1));for(let i=0;i<3;i++){const q=i*2.094;add(U.taper,mat(Math.cos(q)*.42,h*.45,Math.sin(q)*.42,.07,h*.9,.07),c[2])}},
 custodes(add,r,c){const h=.7+r()*.5;for(let i=0;i<3;i++)add(U.cyl,mat(0,h*(.14+i*.26),0,.42-i*.11,h*.26,.42-i*.11),i%2?c[1]:c[0]);add(U.egg,mat(0,h*.86,0,.18,.20,.18),c[0]);add(U.cone,mat(0,h*1.25,0,.05,h*.5,.05),c[2])},
 mechanicus(add,r,c){const h=.45+r()*.25;add(U.box,mat(0,h*.5,0,.78,h,.58),c[0]);add(U.disc,mat(0,h*.6,.32,.26,1,.26,HALF),c[2]);for(const x of[-.26,0,.26]){const k=.55+r()*.5;add(U.cyl,mat(x,h+k/2,-.14,.07,k,.07),c[1]);add(U.bead,mat(x,h+k,-.14,.06,.03,.06),lit([1,.5,.15],.9))}},
 knights(add,r,c){const h=.6+r()*.4;add(U.box,mat(0,h*.3,0,.58,h*.6,.58),c[1]);for(const x of SIDES)for(const z of SIDES){add(U.cyl,mat(x*.32,h*.45,z*.32,.11,h*.9,.11),c[1]);add(new T.ConeGeometry(1,1,10),mat(x*.32,h*1.05,z*.32,.14,h*.32,.14),c[0])}add(new T.ConeGeometry(1,1,4),mat(0,h*.85,0,.34,h*.55,.34,0,HALF/2),c[0]);add(U.cyl,mat(0,h*1.3,0,.018,h*.5,.018),c[2])},
 csm(add,r,c){const h=.6+r()*.5;add(U.box,mat(0,h*.35,0,.52,h*.7,.52),c[0]);add(U.box,mat(0,h*.74,0,.62,.07,.62),c[2]);for(const x of SIDES)for(const z of SIDES)add(U.cone,mat(x*.28,h*1.0,z*.28,.07,h*.7,.07,z*.25,0,-x*.25),c[1]);add(U.bead,mat(0,h*.85,0,.13,.12,.13),lit([1,.34,.10],.9))},
 death(add,r,c){add(U.egg,mat(0,.20,0,.46,.30,.46),c[0]);for(let i=0;i<5;i++){const q=r()*6.28,k=.10+r()*.13;add(U.bead,mat(Math.cos(q)*.36,.14+r()*.22,Math.sin(q)*.36,k,k,k),i%2?c[1]:c[0])}for(let i=0;i<3;i++){const h=.5+r()*.5;add(U.cyl,mat((i-1)*.18,.3+h/2,(r()-.5)*.2,.065,h,.065,(r()-.5)*.3,0,(r()-.5)*.3),c[2])}add(U.bead,mat(.18,.38,.24,.09,.09,.09),lit([.65,1,.22],.8))},
 thousand(add,r,c){for(let i=0;i<4;i++)add(new T.CylinderGeometry(.82,1,1,4),mat(0,.09+i*.17,0,.60-i*.13,.17,.60-i*.13,0,HALF/2),i%2?c[1]:c[0]);add(U.oct,mat(0,.95,0,.08,.15,.08),lit([.35,.75,1],1));for(const s of SIDES)add(U.taper,mat(s*.55,.4,.35,.07,.8,.07),c[1])},
 eaters(add,r,c){const h=.5+r()*.4;add(loft(PROF.slab,[[-.5,.46,.46],[.5,.32,.32]]),mat(0,h*.4,0,1,1,h*.8,-HALF),c[0]);add(U.box,mat(0,h*.82,0,.74,.08,.74),c[1]);for(let i=0;i<8;i++){const q=i*.785;add(U.cone,mat(Math.cos(q)*.34,h*1.05,Math.sin(q)*.34,.055,h*.6,.055),c[1])}add(U.cyl,mat(0,h*1.0,0,.12,h*.5,.12),c[2])},
 emperors(add,r,c){const h=.6+r()*.5;add(U.egg,mat(0,h*.32,0,.30,h*.42,.30),c[0]);add(new T.CylinderGeometry(1,.25,1,16,1,true),mat(0,h*.95,0,.32,h*.5,.32),c[2]);add(U.disc,mat(0,h*1.1,0,.20,.3,.20),lit([1,.45,.88],.9));for(let i=0;i<3;i++){const q=i*2.09+1;add(U.cyl,mat(Math.cos(q)*.38,h*.35,Math.sin(q)*.38,.05,h*.7,.05),c[1]);add(U.bead,mat(Math.cos(q)*.38,h*.74,Math.sin(q)*.38,.10,.10,.10),c[0])}},
 daemons(add,r,c){for(let i=0;i<5;i++){const q=i*1.257+r()*.4,h=.7+r()*.7;add(horn([[Math.cos(q)*.40,0,Math.sin(q)*.40],[Math.cos(q)*.46,h*.5,Math.sin(q)*.46],[Math.cos(q+.6)*.12,h,Math.sin(q+.6)*.12]],.10,.008,8,6),mat(0,0,0,1,1,1),c[i%3])}add(U.bead,mat(0,.42,0,.17,.17,.17),lit([1,.28,.80],1))},
 cknights(add,r,c){const h=.5+r()*.4;add(U.box,mat(0,h*.3,0,.6,h*.6,.6,.04,.2,-.05),c[1]);add(U.cyl,mat(.22,h*.7,-.2,.15,h*1.4,.15,.05,0,.06),c[0]);for(let i=0;i<5;i++)add(U.cone,mat(.22+Math.cos(i*1.257)*.14,h*1.55,-.2+Math.sin(i*1.257)*.14,.045,h*.5,.045),c[2]);add(U.cyl,mat(-.26,h*.4,.24,.14,h*.8,.14,-.1),c[1]);add(U.box,mat(0,h*.3,.31,.16,h*.3,.03),lit([1,.42,.10],.8))},
 drukhari(add,r,c){for(let i=0;i<5;i++){const q=r()*6.28,h=.7+r()*1.0,x=Math.cos(q)*.24,z=Math.sin(q)*.24;add(horn([[x,0,z],[x*1.5,h*.5,z*1.5],[x*.6,h,z*.6]],.075,.004,8,5),mat(0,0,0,1,1,1),i%2?c[1]:c[0])}add(U.cone,mat(0,.7,0,.09,1.5,.09),c[0]);add(U.oct,mat(0,.5,.16,.04,.09,.04),lit([.45,1,.55],1))},
 cults(add,r,c){add(U.box,mat(-.12,.18,0,.5,.36,.6),c[0]);add(U.cyl,mat(.30,.26,.05,.17,.52,.17),c[1]);add(U.box,mat(-.1,.62,-.1,.05,.8,.05,0,0,-.35),c[2]);add(U.box,mat(.12,.95,-.1,.5,.05,.05,0,0,-.35),c[2]);add(horn([[-.4,0,.3],[-.5,.35,.2],[-.15,.5,.34],[.1,.2,.42]],.07,.02,12,6),mat(0,0,0,1,1,1),[.36,.16,.44])}};
const upTo=(d,p,k,tw)=>new T.Matrix4().compose(d.clone().multiplyScalar(p),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),tw)),new T.Vector3(k,k,k));
/* level 1 and up: settlements on the ground. level 3: stations in orbit. level 4: a ring. In units of planet radius. */
function dev(f,level,seed,gas){const r=rng(seed+'dev'+f),c=KIT[f].c,out={ground:null,orbit:null};
 if(!gas&&level){const o=collect(),n=[0,3,8,15,24][level],a0=r()*6.28;for(let i=0;i<n;i++){const lat=Math.asin((r()-.5)*1.5),lon=a0+i*2.399,d=new T.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)),m=2+Math.floor(r()*(level+2));
   for(let j=0;j<m;j++){const e=d.clone().add(new T.Vector3(r()-.5,r()-.5,r()-.5).multiplyScalar(j?.15:0)).normalize(),k=(j?.022+r()*.026:.05+level*.007)*(level===1?.9:1.12),M=upTo(e,.992,k*1.35,r()*6);BUILD[BASE_(f)]((g,m,q)=>o.add(g,M.clone().multiply(m),q),r,c)}}out.ground=o.done(true)}
 const st=[0,gas?1:0,gas?1:0,3,4][level];
 if(st){const o=collect(),R=1.5,ring=level===4,solid=ring&&!['orks','tyranids','death','daemons','cults'].includes(BASE_(f));
  if(solid){const seg=['aeldari','necrons','thousand','drukhari'].includes(BASE_(f))?3:1;for(let i=0;i<seg;i++){const arc=seg>1?1.65:6.2832,a=i*2.094;for(const[rr,w,q]of[[R,.022,c[0]],[R+.045,.010,c[2]],[R-.04,.010,c[1]]])o.add(new T.TorusGeometry(rr,w,4,seg>1?40:110,arc),mat(0,0,0,1,1,1.3,HALF,0,a),q)}
   if(seg===1)for(let i=0;i<36;i++){const a=i*Math.PI/18;o.add(U.box,mat(Math.cos(a)*R,0,Math.sin(a)*R,.075,.05,.03,0,-a),c[i%3])}}
  else if(ring)for(let i=0;i<70;i++){const a=r()*6.283,q=.012+r()*r()*.05,d=R+(r()-.5)*.2;o.add(['orks','cults'].includes(BASE_(f))?U.box:U.egg,mat(Math.cos(a)*d,(r()-.5)*.09,Math.sin(a)*d,q,q*(.7+r()),q*1.3,r()*3,r()*3,0),c[i%3])}
  for(let i=0;i<st;i++){const a=i*6.2832/st+.5,k=.13+r()*.03,P=mat(Math.cos(a)*R,0,Math.sin(a)*R,k,k,k,0,-a);const add=(g,m,q)=>o.add(g,P.clone().multiply(m),q);
   add(['tyranids','tau','aeldari','death','daemons','emperors'].includes(BASE_(f))?U.egg:U.cyl,mat(0,0,0,.42,.30,.42),c[0]);for(const s of[1,-1]){const M=mat(0,s*.12,0,1,1.05,1,s>0?0:Math.PI);BUILD[BASE_(f)]((g,m,q)=>add(g,M.clone().multiply(m),q),r,c)}
   for(let j=0;j<4;j++){const M=new T.Matrix4().makeRotationY(j*HALF).multiply(mat(.34,0,0,.6,.7,.6,0,0,-HALF));BUILD[BASE_(f)]((g,m,q)=>add(g,M.clone().multiply(m),q),r,c)}}
  out.orbit=o.done(true)}
 return out}
/* a settlement on a hexagonal plinth, for the map's development view. One tier and more buildings per level */
function tile(f,l){const r=rng('tile'+f),o=collect(),c=KIT[f].c;for(let i=0;i<l;i++){const k=1-(i*.17);o.add(U.hex,mat(0,i*.17,0,k,.13,k,0,.5236),i%2?c[1]:c[0].map(v=>v*.75));o.add(U.hex,mat(0,i*.17+.045,0,k*1.025,.020,k*1.025,0,.5236),lit(KIT[f].win,.8));o.add(U.hex,mat(0,i*.17+.068,0,k*.985,.024,k*.985,0,.5236),c[1].map(v=>v*.8))}
 const top=(l-1)*.17+.08,put=(x,y,z,k,h)=>{const M=mat(x,y,z,k,k*h,k,0,r()*6);BUILD[BASE_(f)]((g,m,q)=>o.add(g,M.clone().multiply(m),q),r,c)};put(0,top,0,.42+l*.05,1.1+l*.34);const R=1-(l-1)*.17;for(let i=0;i<l+2;i++){const a=i/(l+2)*6.283+.4;put(Math.cos(a)*R*.62,top,Math.sin(a)*R*.62,.22+r()*.07,1.1+r()*.8)}
 for(let t=0;t<l-1;t++){const q=1-t*.17,n=9+t*2;for(let i=0;i<n;i++){const a=i/n*6.283+t;put(Math.cos(a)*(q-.075),t*.17+.08,Math.sin(a)*(q-.075),.085+r()*.03,1.1+r())}}return o.done()}
function get(kind,seed){const k=kind+seed,[a,b]=kind.split(':');if(!cache.has(k))cache.set(k,a==='ship'?vessel(b):a==='tile'?tile(b,seed):(kind==='hulk'?hulk:fortress)(seed));
 if(a==='ship'&&b.includes('|')){const v=cache.get(k);cache.delete(k);cache.set(k,v);const L=[...cache.keys()].filter(x=>x.startsWith('ship:')&&x.includes('|'));if(L.length>60){cache.get(L[0]).dispose();cache.delete(L[0])}}return cache.get(k)}
/* pyramids, pylons, a beam and a broken orbital ring for tomb worlds, in units of the planet's radius */
function tomb(seed,glowSprite){const r=rng(seed+77),g=new T.Group(),L=[],up=new T.Vector3(0,1,0),stone=new T.MeshLambertMaterial({color:0x56645d,flatShading:true}),
  line=new T.LineBasicMaterial({color:0x5dffb4,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),cone=new T.ConeGeometry(1,1,4),pyl=new T.CylinderGeometry(.25,1,1,4),n=46,im=new T.InstancedMesh(cone,stone,n),ip=new T.InstancedMesh(pyl,stone,30);let main;
 const put=(m,i,d,w,h,tw)=>{const q=new T.Quaternion().setFromUnitVectors(up,d).multiply(new T.Quaternion().setFromAxisAngle(up,tw)),M=new T.Matrix4().compose(d.clone().multiplyScalar(.985+h/2),q,new T.Vector3(w,h,w));m.setMatrixAt(i,M);return M};
 const dir=(lat,lon)=>new T.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
 for(let i=0;i<n;i++){const big=i<7,lat=big?(i?(r()-.5)*1.3:.35):(r()-.5)*2.2,lon=big?i*.8976+r()*.3:r()*6.283,d=dir(lat,lon),w=i?(big?.10+r()*.05:.02+r()*.035):.21,h=w*(1.05+r()*.35),M=put(im,i,d,w,h,.785);if(!i)main=d;
  const v=[[0,.5,0],...[0,1,2,3].map(k=>[Math.sin(k*Math.PI/2)*1.015,-.5,Math.cos(k*Math.PI/2)*1.015])].map(a=>new T.Vector3(...a).applyMatrix4(M));for(let k=1;k<5;k++)L.push(...v[0].toArray(),...v[k].toArray(),...v[k].toArray(),...v[k%4+1].toArray())}
 for(let i=0;i<30;i++){const row=Math.floor(i/10),lon=row*2.1+(i%10)*.085+.4,d=dir([.05,-.45,.62][row],lon);put(ip,i,d,.012,.15,.785)}
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(L,3));g.add(im,ip,new T.LineSegments(lg,line));
 const beam=new T.Mesh(new T.CylinderGeometry(.006,.03,3.4,10,1,true),new T.MeshBasicMaterial({color:0x4dffaa,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));beam.quaternion.setFromUnitVectors(up,main);beam.position.copy(main).multiplyScalar(2.9);const tip=glowSprite(0x4dffaa,.55,.9);tip.position.copy(main).multiplyScalar(1.24);g.add(beam,tip);
 const orb=new T.Group();for(let i=0;i<3;i++){const t=new T.Mesh(new T.TorusGeometry(1.62,.032,4,36,1.45),stone),e=new T.Mesh(new T.TorusGeometry(1.655,.006,4,36,1.4),new T.MeshBasicMaterial({color:0x5dffb4}));t.rotation.z=e.rotation.z=i*2.094;orb.add(t,e)}orb.rotation.x=1.25;
 return{ground:g,orb,wake(k){line.opacity=[.06,.5,1][k];beam.visible=tip.visible=k===2;orb.visible=k>0}}}
return{get,has:k=>cache.has(k),tomb,dev,keep:g=>[...cache.values()].includes(g)}})();
