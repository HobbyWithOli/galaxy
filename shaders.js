'use strict';
/* All GPU code. The planet shader draws every world from a seed and the numbers in TYPES. */
const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 RM=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int o){float s=0.,a=.5,t=0.;for(int i=0;i<8;i++){if(i>=o)break;s+=a*vn(p);t+=a;a*=.5;p=RM*p*2.03+3.1;}return s/t;}
`;
const VS=`varying vec3 vP,vN,vW;void main(){vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const PLANET_FS=`precision highp float;varying vec3 vP,vN,vW;
uniform vec3 uS,c0,c1,c2,c3,seaC,cloudC,atm,cityC,crackC,gridC,sunC,sunB,sA,sB;
uniform float uT,uR,uF,sea,ice,cloud,city,crack,crater,band,grid,shatter,atmA,hi;uniform int oct;
${NOISE}
float con(float h){return clamp((h-.5)*2.1+.5,0.,1.);}
float craters(vec3 p){float d=0.;for(int s=0;s<3;s++){vec3 q=p*(s==0?2.6:s==1?6.:13.)+uS,i=floor(q),f=fract(q);float m=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(h3(i+g),h3(i+g+31.),h3(i+g+57.));m=min(m,length(g+o-f)/(.35+.5*h3(i+g+91.)));}
 float w=s==0?1.:s==1?.5:.28;d+=w*(-.55*(1.-smoothstep(.0,.62,m))+.4*smoothstep(.45,.68,m)*(1.-smoothstep(.68,1.,m)));}return d;}
void main(){
 vec3 p=vP,N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(sA-vW),L2=normalize(sB-vW);float tw=step(.001,sunB.r+sunB.g+sunB.b);vec3 q=p*uF+uS;
 float edge=0.;
 if(shatter>.5){float s=fbm(p*1.7+uS,4)+.09*(vn(p*9.+uS)-.5);if(s>.56&&p.y>-.55)discard;edge=smoothstep(.49,.56,s)*smoothstep(-.7,-.5,p.y);}
 float h,wat=0.;vec3 col,em=vec3(0.);
 if(band>0.){
  float w=fbm(p*vec3(2.5,5.,2.5)+uS+vec3(uT*.012,0.,0.),oct),y=p.y*(4.+5.*band)+(w-.5)*1.5*band;
  float a=con(vn(vec3(y,uS.xy))),b=con(vn(vec3(y*2.7,uS.yz)));
  vec3 sp=normalize(vec3(uS.x-4.,-1.6,uS.z-4.));float sd=length((p-sp)*vec3(1.,1.9,1.));float st=1.-smoothstep(.1,.34,sd+(w-.5)*.18);
  h=.5;col=mix(mix(c0,c1,smoothstep(.1,.5,a)),mix(c2,c3,b),smoothstep(.35,.8,b));
  col*=.86+.3*fbm(vec3(p.x*5.,p.y*26.,p.z*5.)+uS+w*3.,oct);col=mix(col,mix(c3,c0,smoothstep(.12,.2,sd)),st*.75*band);
 }else{
  float w=fbm(q*.8+11.,3);h=con(fbm(q+w*1.3,oct));
  float rg=1.-abs(2.*fbm(q*1.6+5.,oct)-1.);h=clamp(mix(h,h*.72+pow(rg,3.)*.36,.75),0.,1.);
  if(crater>0.)h=clamp(h*.6+.2+craters(p)*.5*crater,0.,1.);
  float t=sea>0.?clamp((h-sea)/(1.-sea),0.,1.):h;
  col=mix(c0,c1,smoothstep(.0,.3,t));col=mix(col,c2,smoothstep(.28,.55,t));col=mix(col,c3,smoothstep(.55,.85,t));
  col*=.82+.36*fbm(q*5.,oct);
  float lat=abs(p.y)+(w-.5)*.35;
  if(sea>0.){wat=1.-smoothstep(sea-.012,sea+.006,h);vec3 sc=mix(seaC*.45,seaC*1.25,smoothstep(sea-.3,sea,h));col=mix(col,sc,wat);}
  float ic=ice>0.?smoothstep(1.-ice*.62,1.04-ice*.62,lat+h*.12):0.;col=mix(col,vec3(.9,.95,1.)*(.86+.14*w),ic);wat*=1.-ic;
  h=max(h,sea);
 }
 float land=1.-wat,cl=0.;
 float ndl=dot(N,L);float bump=band>0.?0.:(.055+.05*crater)*hi*(1.-.9*wat);
 vec3 sx=dFdx(vW),sy=dFdy(vW),R1=cross(sy,N),R2=cross(N,sx);float det=dot(sx,R1);
 vec3 gr=sign(det)*(dFdx(h)*R1+dFdy(h)*R2);vec3 n=normalize(abs(det)*N-bump*uR*gr+1e-9*N);
 float nl=dot(n,L),ndB=mix(-1.,dot(N,L2),tw),nm=max(ndl,ndB),day=smoothstep(-.12,.3,nm);
 float cm=0.;
 if(city>0.){cm=smoothstep(.62-city*.3,.72-city*.3,fbm(p*3.2+uS*1.7,4))*land;
  float a=h3(floor(p*46.)+.5),b=h3(floor(p*120.)+.5);col=mix(col,col*(.62+.6*a)+.03*b,cm*.8);
  em+=cityC*cm*(1.-day)*(step(.52,b)*b*1.3*step(.25,a)+.1);}
 if(crack>0.){float r=abs(fbm(q*1.5+30.,oct)-.5),k=1.-smoothstep(0.,.03*crack+.006,r);float g=1.-smoothstep(0.,.14*crack,r);
  em+=crackC*(k*1.15+g*.22)*(.75+.25*sin(uT*.8+r*60.+p.x*9.));}
 if(grid>0.){vec3 g=abs(fract(p*9.)-.5);float k=0.;vec3 c=floor(p*9.);
  k=max(k,smoothstep(.465,.49,g.x)*step(.62,h3(c.yzx+1.5)));k=max(k,smoothstep(.465,.49,g.y)*step(.5,h3(c.zxy+2.5)));k=max(k,smoothstep(.465,.49,g.z)*step(.62,h3(c+3.5)));
  em+=gridC*k*grid*(.55+.45*sin(uT*1.2+c.x+c.y*2.));}
 if(cloud>0.){vec3 u=p*2.2+uS*2.+vec3(uT*.011,0.,uT*.006);float w=fbm(u,3);cl=smoothstep(.66-cloud*.4,.86-cloud*.36,fbm(u*vec3(1.,1.7,1.)+w*1.7,oct));cl*=.92;}
 vec3 lit=sunC*max(nl,0.)*smoothstep(-.05,.12,ndl)+sunB*max(dot(n,L2),0.)*smoothstep(-.05,.12,ndB);
 vec3 o=col*(lit*1.22+.018*sunC);
 if(wat>.01)o+=(sunC*pow(max(dot(N,normalize(L+V)),0.),70.)+sunB*pow(max(dot(N,normalize(L2+V)),0.),70.))*wat*.75*day;
 o+=em*(1.-cl*.75);
 o=mix(o,cloudC*((sunC*max(ndl,0.)+sunB*max(ndB,0.))*1.12+.012),cl);
 o+=crackC*edge*1.3;
 float fr=pow(1.-max(dot(N,V),0.),3.);o+=atm*fr*atmA*smoothstep(-.25,.5,nm)*.85;
 o=1.-exp(-o*1.35);gl_FragColor=vec4(pow(o,vec3(.92)),1.);}`;
const ATM_FS=`precision highp float;varying vec3 vP,vN,vW;uniform vec3 atm;uniform float atmA;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(-vW);float d=-dot(N,V);
 float a=pow(smoothstep(0.,.62,d),2.2)*smoothstep(-.35,.55,dot(N,L));gl_FragColor=vec4(atm*a*atmA*1.25,1.);}`;
const ATM_L_FS=ATM_FS.replace('uniform vec3 atm;','uniform vec3 atm,sA;').replace('normalize(-vW)','normalize(sA-vW)');
const WAKE_FS=`precision highp float;varying vec2 u;uniform vec3 uC;void main(){float t=1.-u.y;gl_FragColor=vec4(mix(uC,vec3(1.),.45*pow(u.y,3.))*pow(u.y,2.2)*.75,1.);}`;
const CORE_FS=`precision highp float;varying vec3 vP,vN,vW;uniform float uT;${NOISE}
void main(){float a=fbm(vP*4.+uT*.03,5);vec3 c=mix(vec3(.25,.02,0.),vec3(1.,.42,.06),smoothstep(.35,.6,a));c=mix(c,vec3(1.,.9,.5),smoothstep(.6,.75,a));gl_FragColor=vec4(c,1.);}`;
const SUN_FS=`precision highp float;varying vec3 vP,vN,vW;uniform float uT;uniform vec3 uC;${NOISE}
void main(){vec3 p=vP*5.;float w=fbm(p+uT*.05,4),a=fbm(p*1.6+w*2.+uT*.03,5);float m=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);
 vec3 c=mix(uC*.75,mix(uC,vec3(1.),.65),smoothstep(.3,.65,a));c*=.65+.6*pow(m,.5);c-=vec3(.2,.35,.4)*smoothstep(.36,.27,a);gl_FragColor=vec4(c,1.);}`;
const RING_VS=`varying vec3 vL,vW;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const RING_FS=`precision highp float;varying vec3 vL,vW;uniform vec3 uC,a,b;uniform float uR,s;${NOISE}
void main(){float r=length(vL.xy);float t=(r-1.35)/1.05;float n=vn(vec3(r*16.,s,0.))*.55+vn(vec3(r*52.,s,4.))*.45;
 float al=smoothstep(0.,.05,t)*smoothstep(1.,.9,t)*smoothstep(.22,.62,n)*.85;al*=1.-.9*smoothstep(.02,.0,abs(t-.62)-.012);
 vec3 L=normalize(-vW),d=uC-vW;float k=dot(d,L),q=length(d-L*k);float sh=k>0.?smoothstep(uR*.94,uR*1.03,q):1.;
 gl_FragColor=vec4(mix(a,b,n)*(.12+.98*sh),al);}`;

/* space hulks (style 0) and Blackstone Fortresses (style 1) */
const STRUCT_VS=`attribute vec3 col;attribute float ao;varying vec3 vP,vN,vW,vC,vNw;varying float vA;void main(){vA=ao;vNw=mat3(modelMatrix)*normal;vP=position;vN=normal;vC=col;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const STRUCT_FS=`precision highp float;varying vec3 vP,vN,vW,vC,vNw;varying float vA;uniform vec3 uS,sunC,sunB,sA,sB,wcol;uniform float uT,style,hi,rust,sm;uniform int oct;${NOISE}
vec3 light(vec3 N,vec3 V,vec3 L,vec3 S,vec3 c,float ro,float me){float nl=max(dot(N,L),0.);vec3 H=normalize(L+V);float a=ro*ro,nh=max(dot(N,H),0.),nv=max(dot(N,V),.05),d=nh*nh*(a*a-1.)+1.;float D=min(a*a/(3.1416*d*d),9.);vec3 F0=mix(vec3(.05),c*1.6,me),F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);return S*nl*(c*(1.-me*.45)*1.25+F*D*.5/(nv+.35));}
void main(){vec3 Ng=normalize(cross(dFdx(vW),dFdy(vW))),N=Ng;vec3 V=normalize(cameraPosition-vW);if(sm>.5){N=normalize(vNw);if(dot(N,V)<0.)N=reflect(N,V);}
 vec3 L=normalize(sA-vW),L2=normalize(sB-vW),o;float ao=vA*vA;float fr=pow(1.-max(dot(N,V),0.),4.);
 vec3 amb=mix(vec3(.10,.07,.09),vec3(.22,.25,.34),N.y*.5+.5);
 if(vC.r>1.9){o=(vC-2.)*(1.25+.25*sin(uT*1.7+vP.z*9.))*1.5;}
 else if(style<.5){vec3 an=abs(vN);vec2 u=an.x>an.y&&an.x>an.z?vP.zy:an.y>an.z?vP.zx:vP.yx;float px=max(length(dFdx(u)),length(dFdy(u)));
  /* detail fades out before it gets smaller than a pixel, so nothing shimmers at map size */
  float d1=1.-smoothstep(.18,.55,px*30.),d2=1.-smoothstep(.18,.6,px*96.),d3=(1.-smoothstep(.25,.75,px*110.))*hi;
  vec2 pu=u*vec2(18.,30.);pu.x+=.5*step(1.,mod(floor(pu.y),2.));vec2 f=fract(pu),i=floor(pu);float a=mix(.5,h3(vec3(i,1.5)),d1),b=mix(.5,h3(vec3(floor(u*vec2(74.,104.)),3.5)),d2);
  float seam=mix(1.,smoothstep(0.,.05,f.x)*smoothstep(0.,.07,f.y),d1),lip=d1*(smoothstep(.06,.09,f.y)-smoothstep(.09,.17,f.y));
  vec3 tn=normalize(vec3(h3(vec3(i,5.5))-.5,h3(vec3(i,6.5))-.5,h3(vec3(i,7.7))-.5));N=normalize(N+tn*.07*d1*(1.-sm*.7));
  float grime=fbm(vP*11.+uS,4),str=fbm(vP*vec3(30.,5.,30.)+uS,3);
  vec3 c=vC*mix((.74+.36*a)*(.90+.20*b),.95+.08*a,sm)*(.45+.55*mix(seam,1.,sm*.45));c*=mix(1.,.62+.62*smoothstep(.28,.62,grime),.55);
  float ru=fbm(vP*6.+uS,oct),rm=smoothstep(.5,.66,ru)*.85*rust;c=mix(c,vec3(.27,.115,.055)*(.55+.9*b),rm);c=mix(c,c*vec3(.45,.38,.34),smoothstep(.54,.7,str)*rust*.6);c+=vC*lip*.35*(1.-sm);
  float me=mix(.65,.25,sm)*(1.-rm),ro=mix(.34+.3*a+.25*(1.-smoothstep(.3,.6,grime)),.30,sm)+rm*.3;
  o=light(N,V,L,sunC,c,ro,me)+light(N,V,L2,sunB,c,ro,me)+c*amb*(wcol.r+wcol.g>0.?1.35:1.25);o*=mix(.32,1.,ao);o+=mix(vec3(.30,.36,.50),wcol,.35)*fr*.35*ao;
  vec2 g=u*vec2(150.,95.),w=fract(g);float on=step(.6,h3(vec3(floor(g),7.5)))*step(.70,h3(vec3(floor(g.y),floor(u.x*7.),2.5)))*step(.22,w.x)*step(w.x,.78)*step(.3,w.y)*step(w.y,.7);float k=h3(vec3(floor(u*5.),9.5));
  vec3 wc=k>.86?vec3(.45,1.,.4):k>.76?vec3(1.,.25,.15):vec3(1.,.74,.38);if(wcol.r+wcol.g>0.)wc=wcol;o+=wc*on*d3*mix(1.5,.5,sm)*(.8+.2*sin(uT*2.+k*40.));
  if(wcol.r+wcol.g<=0.){float cr=1.-smoothstep(0.,.02,abs(fbm(vP*2.6+uS*2.,oct)-.5));o+=vec3(.12,.9,.55)*cr*.25*(.6+.4*sin(uT*.7+vP.z*4.));}
 }else{float px=length(fwidth(vP)),d1=1.-smoothstep(.1,.5,px*16.);vec3 q=vP*13.,i=floor(q),f=abs(fract(q)-.5);float a=h3(floor(vP*9.)+.5),e=max(max(smoothstep(.46,.49,f.x)*step(.55,h3(i.yzx+1.)),smoothstep(.46,.49,f.y)*step(.45,h3(i.zxy+2.))),smoothstep(.46,.49,f.z)*step(.55,h3(i+3.)))*d1;
  float v=abs(fbm(vP*3.4+uS,oct)-.5),ve=1.-smoothstep(0.,.011,v),gl=1.-smoothstep(0.,.07,v),pu=.35+.65*pow(.5+.5*sin(uT*.9-length(vP)*7.),2.);vec3 c=vec3(.040,.045,.064)*(.6+.8*a);
  o=light(N,V,L,sunC,c,.26,.8)*1.5+light(N,V,L2,sunB,c,.30,.8)*1.5+c*amb*3.;o*=mix(.35,1.,ao);o+=vec3(.42,.38,1.)*((ve*1.6+gl*.26)*pu+e*.55*(.4+pu*.6))+vec3(.30,.32,.72)*fr*.9;}
 o=1.-exp(-o*1.4);gl_FragColor=vec4(pow(o,vec3(.88)),1.);}`;
/* black hole: hot disc, and the bent light round the edge that always faces the camera */
const DISC_FS=`precision highp float;varying vec3 vL,vW;uniform float uT;uniform vec3 uC;${NOISE}
void main(){float r=length(vL.xy),t=(r-1.7)/3.6,th=atan(vL.y,vL.x);float sw=th+uT*1.6/pow(r,1.5)*2.+4.*log(r);
 float n=fbm(vec3(cos(sw)*3.,sin(sw)*3.,r*3.4),5);float a=smoothstep(0.,.05,t)*pow(max(1.-t,0.),1.6)*(.25+1.5*smoothstep(.3,.7,n));
 vec3 d=normalize(vec3(-vL.y,vL.x,0.));float dop=1.+.55*dot(d,normalize(vec3(1.,.3,0.)));
 vec3 c=mix(vec3(1.,.93,.8),mix(uC,vec3(.85,.2,.06),smoothstep(.2,.9,t)),smoothstep(0.,.35,t));gl_FragColor=vec4(c*a*dop*1.5,1.);}`;
const LENS_FS=`precision highp float;varying vec2 u;uniform vec3 uC;uniform float uT;${NOISE}
void main(){vec2 p=(u*2.-1.)*3.;float r=length(p),th=atan(p.y,p.x);float ph=exp(-pow((r-1.09)/.035,2.))*1.3,ar=exp(-pow((r-1.45)/.2,2.))*(.45+.5*fbm(vec3(cos(th+uT*.3)*2.5,sin(th+uT*.3)*2.5,r*3.),4));
 float k=smoothstep(1.,1.05,r)*smoothstep(3.,1.8,r);gl_FragColor=vec4((vec3(1.,.95,.86)*ph+mix(uC,vec3(1.,.9,.75),.4)*ar)*k,1.);}`;
const BEAM_FS=`precision highp float;varying vec2 u;uniform vec3 uC;void main(){float a=pow(1.-u.y,2.2);gl_FragColor=vec4(uC*a*.5,1.);}`;

/* galaxy */
const QVS=`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}`;
const GAS_FS=`precision highp float;varying vec2 u;${NOISE}
void main(){float r=length(u),th=atan(u.y,u.x);
 float w=fbm(vec3(u*4.,1.),6)-.5,w2=fbm(vec3(u*13.,5.),5)-.5;float ph=th-3.1*log(r+.09)+w*.55+w2*.4;
 float arm=pow(.5+.5*cos(ph*2.),1.6),arm2=pow(.5+.5*cos(ph*4.+.9),3.),lane=pow(.5+.5*cos(ph*2.+.95),7.);
 float f=fbm(vec3(u*15.+w*3.,3.),7),d=fbm(vec3(u*20.+w*5.,8.),7);
 float disc=smoothstep(1.,.45,r)*(1.-smoothstep(.93,1.,r));
 float g=disc*(.10+arm*.78+arm2*.2)*mix(.6,1.35,smoothstep(.3,.7,f));
 float mid=smoothstep(.1,.24,r);g*=1.-.7*lane*mid;g*=1.-.6*smoothstep(.5,.66,d)*mid;
 float bulge=exp(-r*r*150.)*.75+exp(-r*9.)*.42;
 vec3 c=mix(vec3(1.,.68,.42),vec3(.42,.54,.92),smoothstep(.10,.58,r));c=mix(c,vec3(1.,.34,.46),smoothstep(.55,.72,f)*arm*.6*smoothstep(.15,.3,r));
 vec3 o=c*g*.62+vec3(1.,.78,.52)*bulge;gl_FragColor=vec4(o,1.);}`;
const LAYER_VS=`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const LAYER_FS=`precision highp float;varying vec2 u;uniform sampler2D t;uniform float k,cut;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(max(c-cut,0.)*k,1.);}`;
const RIFT_FS=`precision highp float;varying vec2 u;uniform float uT,k;uniform vec2 pt[${RIFT.length}];${NOISE}
float sd(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
void main(){vec2 p=(u*2.-1.)*100.;if(p.y<0.||p.y>82.)discard;
 vec3 q=vec3(p*.07,uT*.02);float w=fbm(q,4)-.5,w2=fbm(q*2.3+7.,4)-.5;vec2 z=p+vec2(w,w2)*17.;
 float d=1e3;for(int i=1;i<${RIFT.length};i++)d=min(d,sd(z,pt[i-1],pt[i]));
 float wd=3.2+1.6*sin(p.x*.09)+7.5*exp(-dot(p-vec2(-61.,53.),p-vec2(-61.,53.))/170.)+3.5*exp(-dot(p-vec2(83.,22.),p-vec2(83.,22.))/60.);
 float a=1.-smoothstep(0.,wd*1.9,d),core=1.-smoothstep(0.,wd*.42,d);float f=fbm(vec3(z*.2,uT*.04),5);
 vec3 c=mix(vec3(.30,.03,.42),vec3(.92,.10,.50),smoothstep(.35,.68,f)*a);c=mix(c,vec3(1.,.62,.72),core*smoothstep(.42,.7,f));
 gl_FragColor=vec4(c*a*(.35+f*1.1)*k,1.);}`;
const STAR_VS=`attribute vec3 col;attribute float sz;varying vec3 c;uniform float px,mn;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float s=sz*px/-m.z;c*=min(1.,s/mn+.15);gl_PointSize=clamp(s,mn,mn*7.);}`;
const STAR_FS=`precision mediump float;varying vec3 c;uniform float k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(c*a*a*k,1.);}`;
const SYS_VS=`attribute vec3 col;attribute float sz,dim,war;varying vec3 c;varying float w,dm,ps;uniform float px,dpr;void main(){c=col;w=war;dm=dim;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;ps=clamp(sz*px/-m.z,sz*4.2*dpr,sz*15.*dpr);gl_PointSize=ps;}`;
const SYS_FS=`precision mediump float;varying vec3 c;varying float w,dm,ps;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
 float core=smoothstep(.34,.2,d),halo=pow(1.-d,2.4)*.75;float e=2.2/ps;float ring=w*(smoothstep(.62-e,.62,d)-smoothstep(.70,.70+e,d));
 vec3 o=mix(c,vec3(1.),smoothstep(.26,.05,d)*.85);float a=max(core,max(halo,ring));gl_FragColor=vec4(mix(o,vec3(1.),ring*.8),a*dm);}`;
