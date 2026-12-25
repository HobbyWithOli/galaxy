'use strict';
/* How each anomaly looks. OMENS.make(kind,tools) gives a group about 1 unit in radius and a function that moves it. */
const OMEN_FS=`precision highp float;varying vec2 u;uniform float uT,k,heat;uniform int style;uniform vec3 A,B;${NOISE}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){vec2 p=u*2.-1.;float r=length(p),a=atan(p.y,p.x);if(r>1.)discard;float edge=smoothstep(1.,.55,r),al=0.;vec3 c=vec3(0.);
 if(style==0){ /* burning nebula */
  vec2 w=p*2.1+vec2(fbm(vec3(p*1.7,uT*.05),4),fbm(vec3(p*1.7+9.,uT*.05),4))*1.5;float f=fbm(vec3(w,uT*.07),6),g=fbm(vec3(w*2.1+4.,uT*.1),5),fil=pow(1.-abs(g*2.-1.),7.);
  float d=smoothstep(.30,.66,f+.30*(1.-r));c=mix(vec3(.28,.05,.38),A,smoothstep(.42,.70,f));c=mix(c,vec3(.10,.55,.62),smoothstep(.55,.72,g)*.55*(1.-heat*.6));c+=vec3(1.,.72,.42)*fil*(.5+.5*heat)*d;
  float beat=.75+.25*sin(uT*(2.+5.*heat));c+=vec3(1.,.86,.62)*exp(-r*r*(26.-16.*heat))*beat*(.8+heat*1.2);al=d*edge*.55;c*=d*edge*1.25;c+=vec3(1.,.6,.3)*exp(-r*9.)*beat*(.3+heat);}
 else if(style==1){ /* warp storm */
  float tw=2.6*log(r+.12)+uT*.45;vec2 q=rot(tw)*p;float f=fbm(vec3(q*3.,uT*.12),6),arm=.5+.5*sin(a*3.+tw*3.+f*5.);float d=smoothstep(.34,.72,f*.75+arm*.36)*edge;
  c=mix(vec3(.22,.02,.42),A,smoothstep(.4,.75,f));c=mix(c,vec3(1.,.75,.95),pow(arm,6.)*.55);float z=floor(uT*7.),l=abs(fbm(vec3(p*3.2,z*3.1),5)-.5);float bolt=smoothstep(.022,.0,l)*step(.62,h3(vec3(z,1.,2.)))*smoothstep(.1,.35,r);
  float eye=smoothstep(.20,.10,r);c=c*d*1.35+vec3(.85,.8,1.)*bolt*edge*1.6;c*=1.-eye;c+=vec3(1.,.55,.85)*exp(-pow((r-.17)*16.,2.))*.9;al=max(d*.6,eye*.9);}
 else if(style==2){ /* black hole: shadow, light ring, the disc bent over the top */
  float s=smoothstep(.30,.275,r),ringq=exp(-pow((r-.31)*42.,2.))*1.7;vec2 q=rot(-.32)*p;float y=q.y*3.9;float e=length(vec2(q.x,y));float f=fbm(vec3(e*5.-uT*.5,atan(y,q.x)*2.2+3./(e+.2),uT*.1),5);
  float disc=smoothstep(.36,.46,e)*smoothstep(1.02,.55,e)*(.35+f*1.3);float front=step(q.y,0.);float lens=exp(-pow((r-.39)*13.,2.))*(.45+.55*smoothstep(-.4,.5,q.y))*(.5+f);
  float dop=1.+.65*(-q.x);vec3 h=mix(A,vec3(1.,.93,.78),smoothstep(.75,.35,e));c=h*lens*1.1*(1.-s)+vec3(1.,.88,.7)*ringq;vec3 D=h*disc*dop*1.5;c+=D*(front+(1.-front)*(1.-s));al=max(s,min(1.,disc*.8+lens*.6));c+=A*.10*exp(-r*3.)*edge*(1.-s);}
 else if(style==3){ /* inside of the gate */
  float tw=1.8/(r+.25)-uT*.7;vec2 q=rot(tw)*p;float f=fbm(vec3(q*2.6,uT*.2),5),d=smoothstep(.92,.80,r);c=mix(vec3(.02,.12,.30),A,smoothstep(.40,.72,f));c+=vec3(.8,1.,1.)*exp(-r*7.)*1.1;c+=A*pow(smoothstep(.55,.9,r),3.)*.8;c*=d;al=d*.86;}
 else if(style==4){ /* beacon */
  float ry=pow(.5+.5*sin(a*8.+uT*.3),14.)+.6*pow(.5+.5*sin(a*13.-uT*.45),20.);c=A*(exp(-r*5.5)*1.6+ry*exp(-r*2.7)*1.25+exp(-abs(p.x)*70.)*exp(-abs(p.y)*1.3)*.9+exp(-abs(p.y)*80.)*exp(-abs(p.x)*2.)*.6)*edge;c+=vec3(1.)*exp(-r*20.)*1.6;for(int i=0;i<3;i++){float t=fract(uT*.16+float(i)/3.);c+=A*exp(-pow((r-t)*34.,2.))*(1.-t)*.5;}al=0.;}
 else if(style==5){ /* hive shadow */
  float f=fbm(vec3(p*2.4,uT*.05),6),v=abs(fbm(vec3(p*3.4+f,uT*.07+4.),5)-.5),vein=smoothstep(.055,.0,v);float d=smoothstep(.30,.66,f*.8+.36*(1.-r))*edge;c=(mix(vec3(.05,.01,.09),A*.55,f)+A*vein*.9)*d;al=d*.72;}
 else{ /* a coloured haze with something moving in it */
  float f=fbm(vec3(p*2.2-vec2(uT*.05,0.),uT*.08),5),d=smoothstep(.36,.72,f+.26*(1.-r))*edge;c=mix(B,A,smoothstep(.4,.7,f))*d*.85;al=d*.35;}
 gl_FragColor=vec4(c*k,al*k);}`;
const OMENS=(()=>{const T=window.THREE;if(!T)return{};
const quad=new T.PlaneGeometry(2,2),V=(h)=>{const c=new T.Color(h);return new T.Vector3(c.r,c.g,c.b)};
function make(kind,X,o={}){const g=new T.Group(),upd=[],K=ANOMALY.KINDS[kind],c=K.c;
 const cloud=(style,s,k=1,A=c,B='#201018')=>{const m=new T.Mesh(quad,new T.ShaderMaterial({vertexShader:LAYER_VS,fragmentShader:OMEN_FS,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uT:X.time,k:{value:k},heat:{value:o.heat??.3},style:{value:style},A:{value:V(A)},B:{value:V(B)}}}));m.scale.setScalar(s);m.renderOrder=4;g.add(m);upd.push((t,dt,cam)=>{m.quaternion.copy(cam.quaternion);if(g.parent)m.quaternion.premultiply(g.getWorldQuaternion(q0).invert())});return m};
 const q0=new T.Quaternion(),line=(R,w,col=c)=>new T.Mesh(new T.TorusGeometry(R,w,8,64),new T.MeshBasicMaterial({color:col})),
 ship=(f,h,k)=>{const id=h?painted(f,h):f,m=new T.Mesh(MODELS.get('ship:'+id,1),X.kitMat(id,X.light));m.scale.setScalar(k);m.renderOrder=6;if(!o.dead){}g.add(m);return m},
 pack=(L,f,h,k,sp)=>L.forEach(([R,y,ph,s])=>{const m=ship(f,h,k*s);upd.push(t=>{const a=ph-t*sp/R;m.position.set(Math.cos(a)*R,y+Math.sin(t*.7+ph)*.04,Math.sin(a)*R);m.rotation.y=-a+Math.PI;m.rotation.z=.15*Math.sin(t+ph)})});
 if(kind==='nebula')cloud(0,1.35);
 if(kind==='storm')cloud(1,1.25);
 if(kind==='hole'){cloud(2,1.15).renderOrder=7}
 if(kind==='beacon'){cloud(4,1.5).renderOrder=6}
 if(kind==='hive'){cloud(5,1.2);pack([[.62,.10,0,1],[.85,-.12,1.4,.62],[.74,.22,2.9,.7],[.95,.02,4.1,.55],[.55,-.22,5.2,.6]],'tyranids',['#7d6a78','#4a1248','#8c2a6a'],.56,.13)}
 if(kind==='waaagh'){cloud(6,1.1,.8,'#7fd84a','#3a2408');pack([[.50,.05,0,1],[.78,.20,1.3,.62],[.82,-.14,2.5,.7],[.70,.26,3.7,.55],[.92,.0,4.9,.6]],'orks',['#4f7a2a','#b8a22a','#6b6660'],.50,.24)}
 if(kind==='wreck'){cloud(6,1.1,.55,'#a08468','#1c2430');const gr=['#a39c94','#7f7872','#b09a72'];[['imperium',-.35,.14,.1,.66,.3],['guard',.42,-.12,-.35,.52,1.7],['marines',.10,.42,-.42,.44,2.8],['mechanicus',-.12,-.42,.35,.36,4.4]].forEach(([f,x,y,z,k,ph])=>{const m=ship(f,gr,k);m.material.uniforms.wcol.value.setScalar(0);m.material.uniforms.rust.value=1;m.position.set(x,y,z);upd.push(t=>m.rotation.set(ph+t*.05,ph*2+t*.07,ph*.7+t*.03))});
  const r=rng('wreck'),P=[];for(let i=0;i<160;i++)P.push((r()+r()-1)*1.0,(r()+r()-1)*.5,(r()+r()-1)*1.0);const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(P,3));g.add(new T.Points(b,new T.PointsMaterial({color:0xc9b298,size:.022,transparent:true,opacity:.8,depthWrite:false})))}
 if(kind==='tomb'){cloud(6,1.0,.6,'#1f9c62','#02110a');const m=new T.Mesh(MODELS.get('tile:necrons',4),X.kitMat('necrons',X.light));m.scale.setScalar(.40);m.position.y=-.12;g.add(m);const be=new T.Mesh(new T.CylinderGeometry(.012,.05,2.6,12,1,true),new T.MeshBasicMaterial({color:0x46ffa8,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));be.position.y=1.5;g.add(be);const rs=[.60,.74,.90].map((R,i)=>{const l=line(R,.010,'#2fd98c');l.rotation.x=Math.PI/2;g.add(l);return l});upd.push(t=>{m.rotation.y=t*.15;be.material.opacity=.45+.3*Math.sin(t*3);rs.forEach((l,i)=>{l.position.y=-.10+.12*Math.sin(t*.8+i*1.3);l.rotation.z=t*(.2-i*.1)})})}
 if(kind==='gate'){const h=new T.Group();g.add(h);const p=cloud(3,.62);p.position.set(0,0,0);const n=9,geo=new T.OctahedronGeometry(1,0),mt=X.kitMat('aeldari',X.light);for(let i=0;i<n;i++){const a=i/n*6.2832,m=new T.Mesh(geo,mt);m.position.set(Math.cos(a)*.66,Math.sin(a)*.66,0);m.scale.set(.05,.19+.05*(i%3),.05);m.rotation.z=a-Math.PI/2+.5;const e=m.geometry;h.add(m)}
  /* the hull shader wants a colour and a shade for every corner */
  const N0=geo.attributes.position.count,C=new Float32Array(N0*3).fill(.72);geo.setAttribute('col',new T.BufferAttribute(C,3));geo.setAttribute('ao',new T.BufferAttribute(new Float32Array(N0).fill(1),1));const l1=line(.60,.018),l2=line(.72,.007,'#e8fbff');h.add(l1,l2);upd.push((t,dt,cam)=>{h.quaternion.copy(p.quaternion);h.rotateZ(t*.18)})}
 if(kind==='vault'){cloud(6,1.0,.55,'#5a74d8','#0a0c1c');const mt=X.kitMat('custodes',X.light),box=new T.IcosahedronGeometry(.27,0),n=box.attributes.position.count,C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set(Math.floor(i/3)%4?[.16,.19,.30]:[.70,.55,.24],i*3);box.setAttribute('col',new T.BufferAttribute(C,3));box.setAttribute('ao',new T.BufferAttribute(new Float32Array(n).fill(1),1));const m=new T.Mesh(box,mt);g.add(m);const rs=[[.42,.030,'#c9a85a'],[.54,.022,'#7f93d8'],[.67,.016,'#c9a85a'],[.80,.010,'#dfe6ff']].map(([R,w,col],i)=>{const G=new T.Group(),l=line(R,w,col);G.add(l);for(let j=0;j<4+i*2;j++){const b=new T.Mesh(new T.BoxGeometry(w*3.4,w*5,w*3.4),new T.MeshBasicMaterial({color:j%2?'#ffffff':col})),a=j/(4+i*2)*6.2832;b.position.set(Math.cos(a)*R,Math.sin(a)*R,0);b.rotation.z=a;G.add(b)}g.add(G);return G});upd.push(t=>{m.rotation.set(t*.2,t*.3,0);rs.forEach((G,i)=>G.rotation.set(t*(.22-.09*i)+i,t*(.12+.07*i)*(i%2?-1:1),0))})}
 return{g,update:(t,dt,cam)=>{for(const f of upd)f(t,dt,cam)}}}
return{make}})();
