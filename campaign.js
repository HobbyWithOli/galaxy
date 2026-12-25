'use strict';
/* What matters in a campaign: which systems are in play, what each world is worth, how built up it is, and the fleets. */
const SIZES={small:['Small',24],medium:['Medium',36],large:['Large',56]};
/* what each kind of world gives its holder, and how much */
const GIVES={hive:['Manpower',3],forge:['Industry',3],civil:['Manpower',2],shrine:['Faith',2],agri:['Supply',2],ocean:['Supply',1],desert:['Fuel',1],ice:['Fuel',1],volcanic:['Industry',1],death:['Recruits',2],feral:['Recruits',1],barren:['Industry',1],
 tomb:['Relics',3],daemon:['Relics',2],hiveship:['Biomass',2],shattered:['Relics',2],gas:['Fuel',2],icegas:['Fuel',1],hulk:['Relics',2],fortress:['Relics',3]};
const worth=w=>Math.min(4,GIVES[w.type][1]+(w.prime?1:0)),gives=w=>GIVES[w.type][0];
/* five levels, named for each race */
const LEVELS={marines:['Untouched','Listening post','Recruiting world','Strike base','Fortress-monastery'],sisters:['Untouched','Mission','Abbey','Convent','Cathedral world'],guard:['Untouched','Landing zone','Garrison','Trench cities','Fortress world'],imperium:['Untouched','Outpost','Colony','Hive cities','Sector capital'],chaos:['Untouched','Hidden cult','Corrupted','Dark citadels','Seat of a warlord'],orks:['Untouched','Camp','Scrap town','Mek city','Waaagh! capital'],
 aeldari:['Untouched','Webway gate','Exodite groves','Wraithbone spires','Craftworld harbour'],necrons:['Untouched','Scarab works','Obelisks','Monolith fields','Crownworld'],tau:['Untouched','Embassy','Dome colony','Fire caste city','Sept world'],
 tyranids:['Untouched','Spores landed','Infested','Capillary towers','Stripped to the rock'],votann:['Untouched','Prospectors','Mine head','Hold','Great Hold'],agents:['Untouched','Safe house','Listening station','Inquisitorial fortress','Conclave world'],grey:['Untouched','Hidden shrine','Warded keep','Purified world','Silver citadel'],custodes:['Untouched','Watch post','Vigil tower','Golden bastion','Palace world'],
 mechanicus:['Untouched','Survey beacon','Manufactorum','Forge temples','Forge world'],knights:['Untouched','Landing field','Freehold','Stronghold','High King’s seat'],csm:['Untouched','Raiders’ den','Slave pits','Iron fortress','Warband capital'],death:['Untouched','First cough','Quarantine zone','Rot gardens','Plague world'],
 thousand:['Untouched','Hidden coven','Scrying towers','Silver pyramids','Sorcerers’ world'],eaters:['Untouched','Skull cairn','Fighting pits','Brass citadel','Slaughter world'],emperors:['Untouched','Velvet club','Palace of excess','Perfect city','World of delights'],daemons:['Untouched','Thin places','Open rifts','Daemon keeps','Daemon world'],
 cknights:['Untouched','Hunting ground','Broken keep','Iron stronghold','Court of ruin'],drukhari:['Untouched','Webway spur','Raiding port','Dark spires','Shadow city'],cults:['Untouched','First brood','Hidden cult','Open uprising','Star children’s world'],none:['Untouched','Untouched','Untouched','Untouched','Untouched']};

/* Marks s.camp and w.use. Named systems come first, then whoever fills the gaps, so the map stays spread out. */
function pickCampaign(S,size,use){
 const N=(SIZES[size]||SIZES.medium)[1],on=[],gap=s=>on.reduce((m,o)=>Math.min(m,Math.hypot(o.x-s.x,o.y-s.y)),60),add=s=>{s.camp=true;on.push(s)};
 for(const s of S)s.camp=false;for(const s of S)if(s.rank===0)add(s);
 for(const f of['tyranids','aeldari','votann','necrons','chaos','orks','tau'])while(on.filter(s=>s.holder===f).length<2){const c=S.filter(s=>!s.camp&&s.holder===f).sort((a,b)=>a.rank-b.rank||gap(b)-gap(a))[0];if(!c)break;add(c)}
 while(on.length<N){let best=null,q=-1;for(const s of S){if(s.camp)continue;const v=gap(s)*[1,1.5,1.05,.7][s.rank]*(s.holder==='none'?.6:1);if(v>q){q=v;best=s}}add(best)}
 for(const s of S){const u=use['sys/'+s.id];if(u===true)s.camp=true;else if(u===false)s.camp=false;
  const main=s.worlds.find(w=>w.main)||s.worlds[0],rest=s.worlds.filter(w=>w!==main&&!w.thing).sort((a,b)=>(b.canon?5:0)+GIVES[b.type][1]-(a.canon?5:0)-GIVES[a.type][1]),second=rest[0]&&(rest[0].canon||GIVES[rest[0].type][1]>1&&rng('second '+s.key)()<.55)?rest[0]:null;
  for(const w of s.worlds){w.prime=w===main&&s.rank===0;const v=use[w.key];w.use=s.camp&&(v??(w===main||w===second||!!w.thing))}
  /* a system in play always has something to fight for */
  if(s.camp&&!s.worlds.some(w=>w.use))main.use=true}}

/* Warp routes between systems in play: everything is reachable, and the Great Rift is crossed only at Vigilus. */
function makeRoutes(S){
 const L=S.filter(s=>s.camp),north=s=>s.y>riftY(s.x)&&s.x>-80||s.id==='Vigilus',D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),E=new Map();for(const s of S)s.links=[];
 const link=(a,b)=>{if(a===b||a.links.includes(b))return;a.links.push(b);b.links.push(a);E.set([a.id,b.id].sort().join('|'),[a,b])};
 const sides=[L.filter(north),L.filter(s=>!north(s))];
 for(const g of sides){if(!g.length)continue;const inn=[g[0]],out=g.slice(1);while(out.length){let b=null,q=1e9;for(const a of inn)for(const o of out){const d=D(a,o);if(d<q){q=d;b=[a,o]}}link(...b);inn.push(b[1]);out.splice(out.indexOf(b[1]),1)}
  for(const s of g)for(const o of g.filter(o=>o!==s).sort((a,b)=>D(s,a)-D(s,b)).slice(0,2))if(D(s,o)<34)link(s,o)}
 const gate=L.find(s=>s.id==='Vigilus')||sides[0][0];if(gate&&sides[1].length)for(const o of[...sides[1]].sort((a,b)=>D(gate,a)-D(gate,b)).slice(0,2))link(gate,o);
 return[...E.values()]}
function route(a,b){const from=new Map([[a,null]]),q=[a];while(q.length){const s=q.shift();if(s===b)break;for(const o of s.links)if(!from.has(o)){from.set(o,s);q.push(o)}}if(!from.has(b))return null;const p=[];for(let s=b;s;s=from.get(s))p.unshift(s);return p}

function baseLevel(w,f){if(f==='none')return 0;const b={hive:3,forge:3,shrine:2,civil:2,agri:2,tomb:2,daemon:3,hiveship:3,barren:1,gas:1,icegas:1}[w.type]??1;return Math.min(4,b+(w.prime?1:0)+(rng('dev '+w.key)()<.22?1:0))}

const FLEETS={marines:['Strike Force Vigilant','The Unbroken Spear','Third Company Reserve'],sisters:['Procession of Embers','The Vow Unspoken'],guard:['Regimental Convoy XII','The Long Column','Task Force Hammerfall'],imperium:['Crusade Fleet Aurelian','Battlegroup Sanctus','Indomitable Wrath','Fleet of the Ninth Tithe'],chaos:['The Howling Host','Black Tithe','Oathbreakers'],orks:['Da Big Red Wun’s Ladz','Krumpfleet','Da Loot Boyz'],aeldari:['The Ninefold Sail','Moonlit Wake'],
 necrons:['The Undying Procession','Silent Verdict'],tau:['Kor’vattra Third Wing','Farstar Mission'],tyranids:['Tendril Ouranos','The Patient Hunger'],votann:['Prospect Unbroken','Grudge of Kâhl Orrin'],
 agents:['The Quiet Writ','Seizure Without Notice'],grey:['The Argent Vow','Nine Wards Unbroken'],custodes:['Sentinels of the Gilded Road','The Tenth Gate'],mechanicus:['Explorator Fleet Kappa-Nul','The Iron Theorem'],knights:['Lance of House Verrault','The Oathsworn Keep'],csm:['The Broken Oath','Warband of the Black Meridian'],death:['The Slow Tide','Seven Rusted Bells'],thousand:['Ninefold Conjunction','The Dust Procession'],
 eaters:['The Red Tally','Eightfold Slaughter'],emperors:['The Exquisite Wound','Chorus Sublime'],daemons:['The Unmade Court','A Thousand Laughing Mouths'],cknights:['Lance of the Fallen Star','House Morrowgaunt'],drukhari:['Kabal of the Severed Hour','The Smiling Knife'],cults:['Children of the Long Shift','The Four-Armed Dawn']};
/* where a race with no worlds of its own starts out on the free map */
const BERTH={agents:'Sol',grey:'Cypra Mundi',custodes:'Sol',mechanicus:'Moraxis',knights:'Gathalamor',csm:'Medrengard',death:'Badab',thousand:'Cadia',eaters:'Armageddon',emperors:'Istvaan',daemons:'Hadex',cknights:'Vigilus',drukhari:'Ulrevia',cults:'Necromunda'};
function firstFleets(S){const L=[],camp=S.filter(s=>s.camp);for(const f in FLEETS){const own=camp.filter(s=>s.now===f).sort((a,b)=>a.rank-b.rank);const n=Math.min(own.length,f==='marines'||f==='chaos'||f==='orks'?2:1);
  for(let i=0;i<n;i++)L.push({id:f+(i+1),f,name:FLEETS[f][i],at:own[Math.floor(i*own.length/n)].id});
  if(!n&&BERTH[f]){const at=camp.find(s=>s.id===BERTH[f])||camp[Math.floor(rng('berth '+f)()*camp.length)];if(at)L.push({id:f+1,f,name:FLEETS[f][0],at:at.id})}}return L}

/* look of each race's ships and buildings: hull colours, window light, engine colour, wear, smoothness */
const KIT={
 marines:{c:[[.09,.19,.50],[.60,.62,.66],[.62,.47,.17]],win:[.6,.85,1],eng:0x7fc0ff,rust:.08,sm:0,city:'#cfe4ff'},sisters:{c:[[.68,.64,.56],[.13,.09,.11],[.52,.05,.08]],win:[1,.70,.32],eng:0xff9a5a,rust:.05,sm:0,city:'#ffd9a8'},
 guard:{c:[[.33,.35,.21],[.22,.23,.21],[.50,.45,.31]],win:[1,.84,.5],eng:0xffc070,rust:.65,sm:0,city:'#ffe0a0'},
 imperium:{c:[[.50,.47,.42],[.36,.35,.34],[.58,.45,.20]],win:[1,.76,.40],eng:0xffb45a,rust:.25,sm:0,city:'#ffc56a'},chaos:{c:[[.34,.08,.08],[.16,.14,.15],[.50,.34,.14]],win:[1,.18,.10],eng:0xff3a20,rust:.5,sm:0,city:'#ff4a22'},
 orks:{c:[[.52,.14,.07],[.55,.42,.10],[.27,.27,.26]],win:[1,.85,.25],eng:0xff9a20,rust:1,sm:0,city:'#c8ff4a'},aeldari:{c:[[.78,.75,.66],[.07,.27,.46],[.08,.44,.44]],win:[.4,.95,1],eng:0x6fd8ff,rust:0,sm:1,city:'#8fe6ff'},
 necrons:{c:[[.20,.23,.22],[.13,.15,.15],[.46,.42,.28]],win:[.25,1,.6],eng:0x36ff9a,rust:0,sm:0,city:'#46ffa8'},tau:{c:[[.78,.66,.46],[.88,.86,.80],[.34,.32,.30]],win:[.55,.85,1],eng:0x66c8ff,rust:0,sm:1,city:'#b8e4ff'},
 tyranids:{c:[[.42,.35,.30],[.20,.06,.19],[.40,.13,.20]],win:[.8,.3,1],eng:0xb050ff,rust:0,sm:1,city:'#c05cff'},votann:{c:[[.50,.30,.14],[.40,.42,.44],[.22,.24,.27]],win:[1,.62,.25],eng:0xffa050,rust:.12,sm:0,city:'#ffa860'},
 agents:{c:[[.12,.12,.14],[.34,.31,.30],[.50,.07,.08]],win:[1,.72,.45],eng:0xffa070,rust:.05,sm:0,city:'#ffcf9a'},grey:{c:[[.55,.60,.66],[.30,.34,.40],[.62,.50,.22]],win:[.55,.80,1],eng:0x9fd0ff,rust:0,sm:0,city:'#d4e8ff'},
 custodes:{c:[[.74,.54,.17],[.42,.08,.07],[.86,.80,.66]],win:[1,.88,.6],eng:0xffe08a,rust:0,sm:0,city:'#ffe9a8'},mechanicus:{c:[[.46,.10,.07],[.26,.26,.27],[.58,.44,.22]],win:[.55,1,.75],eng:0x6fffd0,rust:.45,sm:0,city:'#ff9a5a'},
 knights:{c:[[.10,.30,.33],[.58,.55,.48],[.62,.48,.20]],win:[1,.82,.48],eng:0xffc27a,rust:.18,sm:0,city:'#ffe0a8'},csm:{c:[[.10,.10,.115],[.24,.23,.24],[.60,.46,.17]],win:[1,.30,.12],eng:0xff5a28,rust:.3,sm:0,city:'#ff7a3a'},
 death:{c:[[.40,.43,.25],[.30,.21,.14],[.52,.45,.24]],win:[.72,1,.28],eng:0xb4ff4a,rust:.95,sm:0,city:'#c8ff5a'},thousand:{c:[[.05,.26,.48],[.68,.52,.18],[.10,.46,.52]],win:[.45,.75,1],eng:0x5aa8ff,rust:.05,sm:0,city:'#7fd0ff'},
 eaters:{c:[[.50,.07,.05],[.58,.42,.16],[.18,.16,.17]],win:[1,.36,.10],eng:0xff4a18,rust:.4,sm:0,city:'#ff5a2a'},emperors:{c:[[.52,.17,.46],[.12,.10,.14],[.72,.56,.24]],win:[1,.45,.9],eng:0xff7ae0,rust:0,sm:1,city:'#ff9ae8'},
 daemons:{c:[[.46,.08,.16],[.20,.07,.28],[.62,.50,.36]],win:[1,.30,.85],eng:0xff4ad8,rust:0,sm:1,city:'#ff5ae0'},cknights:{c:[[.30,.13,.08],[.13,.12,.13],[.50,.36,.16]],win:[1,.40,.14],eng:0xff6a2a,rust:.7,sm:0,city:'#ff7a3a'},
 drukhari:{c:[[.09,.07,.17],[.05,.24,.26],[.56,.50,.42]],win:[.5,1,.55],eng:0x7dff8a,rust:0,sm:1,city:'#a07aff'},cults:{c:[[.40,.36,.30],[.30,.14,.36],[.60,.38,.12]],win:[1,.70,.95],eng:0xd890ff,rust:.8,sm:0,city:'#ffb0f0'}};

/* The army list each side uses, by Wahapedia's codes. */
const ARMY={marines:'SM',sisters:'AS',guard:'AM',imperium:'AoI',chaos:'CSM',orks:'ORK',aeldari:'AE',necrons:'NEC',tau:'TAU',tyranids:'TYR',votann:'LoV',agents:'AoI',grey:'GK',custodes:'AC',mechanicus:'AdM',knights:'QI',csm:'CSM',death:'DG',thousand:'TS',eaters:'WE',emperors:'EC',daemons:'CD',cknights:'QT',drukhari:'DRU',cults:'GC'};
/* Ready-made paint: hull, second colour, trim */
const SCHEMES={marines:{'Ultramarines':'#1f49b8 #d9dadd #d9a93a','Blood Angels':'#b3151c #22201f #d9a93a','Dark Angels':'#0f4a2c #d8cfb4 #b3151c','Space Wolves':'#7f97ab #2a2c30 #e0b43a','Black Templars':'#1c1c1f #ece8dc #b3151c','Imperial Fists':'#f0b81f #26242a #b3151c','Salamanders':'#1f7a35 #211f1f #e8862a','Iron Hands':'#202226 #a9adb3 #d8d9dc','White Scars':'#ece9e0 #a9181d #d9a93a','Raven Guard':'#191a1f #e6e6e8 #6b7078','Crimson Fists':'#142a63 #a5161d #d9dadd','Deathwatch':'#17181b #b9bdc4 #c79a34'},
 sisters:{'Our Martyred Lady':'#1f1c1f #ece4d4 #a3151b','Bloody Rose':'#a3151b #1f1c1f #ece4d4','Valorous Heart':'#26232a #a3151b #c9c4b8','Argent Shroud':'#c4c9cf #2a272b #a3151b'},guard:{'Cadian':'#6d7046 #c9b88a #3c3f36','Krieg':'#4c5560 #2c2c2e #8b7a55','Catachan':'#3f5a2a #7d6a42 #2f2c26','Tallarn':'#c9a868 #7a5a34 #4a463c','Valhallan':'#e2e4e2 #6f7650 #3a3b38','Steel Legion':'#8d7a56 #4a4a42 #a03a24'},
 orks:{'Evil Sunz':'#b8201a #e0b02a #4a4a48','Bad Moons':'#e8b51e #1f1e1e #8c8a84','Goffs':'#1f1e1e #e4e0d6 #8a1c18','Deathskulls':'#2a62b0 #d8d2c0 #b8201a','Snakebites':'#8a5a34 #4a6a2c #d0bc8c','Blood Axes':'#5a6a3a #9a8a5a #b8201a'},aeldari:{'Ulthwé':'#1b1a1e #e6d9b8 #a01c20','Biel-Tan':'#e9e6da #1f7a3c #d9a93a','Saim-Hann':'#b8161c #ece8dc #1b1a1e','Iyanden':'#f0c02a #2453a8 #ece8dc','Alaitoc':'#1c4a9a #e8d24a #2ab0a8'},
 necrons:{'Sautekh':'#8d9691 #2a302e #4fae6a','Szarekhan':'#c9a23a #2b3a5a #e4dcc4','Novokh':'#8f8f8a #a01c1c #d0b060','Nihilakh':'#d8b04a #1f8a94 #2a2a2c'},tau:{"T'au Sept":'#d9b67a #f2efe6 #7a3a24','Vior’la':'#eceae4 #b8201a #3c3a38','Dal’yth':'#8a7a5a #4f6a78 #e4dfd0','Farsight Enclaves':'#b8201a #2a2826 #e0b84a'},
 tyranids:{'Leviathan':'#d9cbb6 #4a1f58 #8a2a4a','Kraken':'#e8dcc4 #a02a24 #3a2422','Behemoth':'#b82a24 #24305e #1a1a20','Jormungandr':'#e0c23a #1f1c1c #7a6a4a'},votann:{'Greater Thurian':'#c06a2a #6a6e74 #34383e','Trans-Hyperian':'#2a6a7a #b8bcc0 #d0923a','Ymyr':'#a52a22 #5a5e64 #d8b050'},
 mechanicus:{'Mars':'#a02018 #d8cdb4 #8f7a3c','Ryza':'#c8602a #2c2e30 #a88a4a','Metalica':'#e6e6e2 #a02018 #3a3c40','Stygies':'#8a1c2a #1c1c20 #b8b4a8'},custodes:{'Gold':'#e0ac34 #8a1a16 #f0e8d0','Dread Host':'#1f1d20 #e0ac34 #a01c18','Shadowkeepers':'#2a2632 #d8a83a #7a7886'},knights:{'Terryn':'#1f4a9a #a01c1c #d9b050','Taranis':'#a4241c #2a2a2c #d9b050','Raven':'#7a1f24 #d8d4c8 #2c2c30','Griffith':'#d8c23a #2a2a2c #a01c1c'},
 csm:{'Black Legion':'#1a1a1d #3c3a3a #d9a93a','Word Bearers':'#7a1420 #2a2628 #b9a882','Iron Warriors':'#8a8d90 #2a2a2c #e0b52a','Night Lords':'#1a2a52 #3a3a42 #c9a24a','Alpha Legion':'#1a7a86 #2a3a4a #c4ccd0'},eaters:{'Red':'#a8181a #d0a03a #2a2628','Pre-Heresy':'#e6e4dc #1f4a9a #d0a03a'},emperors:{'Pink':'#d85ab8 #221f26 #e0b04a','Pre-Heresy':'#6a2a86 #ece4d0 #e0b04a'},
 daemons:{'Khorne':'#a8181a #1f1a1c #c9983a','Nurgle':'#7a9a3a #6a4a34 #c9b87a','Tzeentch':'#2a6ad8 #d85ab8 #e8c04a','Slaanesh':'#c98ad8 #2a1f34 #e8dcc4'},drukhari:{'Black Heart':'#1c1a24 #1a5a5e #d0c4a8','Flayed Skull':'#e0d4bc #7a1f2a #24202c','Poisoned Tongue':'#4a2a7a #2a8a4a #c4c0b4'},cults:{'Four-armed Emperor':'#8a7f6e #5a2a70 #d08a2a','Rusted Claw':'#a0582a #3c3a38 #c4b48a','Bladed Cog':'#a02018 #5a5e60 #c9a040'}};
/* player colours are stored as hex; hulls need them a little deeper than that to sit under the lights */
const DEEP_=v=>Math.pow(v,1.3)*.80+.012,rgbOf=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>v/255)},hexOf=a=>'#'+a.map(v=>Math.round(255*Math.min(1,Math.pow(Math.max(0,v-.012)/.80,1/1.3))).toString(16).padStart(2,'0')).join('');
const usual=f=>KIT[f].c.map(hexOf);
/* the look of a race in someone's own three colours, made once per combination */
function painted(f,h){if(!Array.isArray(h)||h.length!==3||!h.every(x=>/^#[0-9a-f]{6}$/i.test(x)))return f;const id=f+'|'+h.join('').toLowerCase();KIT[id]??={...KIT[f],base:f,c:h.map(x=>rgbOf(x).map(DEEP_))};return id}
/* a colour that can be read on black, for lines and labels */
const onDark=h=>{const c=rgbOf(h),l=.3*c[0]+.55*c[1]+.15*c[2];if(l>.34)return h;const k=(.40-l)/(1-l);return'#'+c.map(v=>Math.round(255*(v+(1-v)*k)).toString(16).padStart(2,'0')).join('')};

/* A player in a campaign is their own side on the map: the look of their faction, in their own colour. */
function enlist(p){const k='p_'+p.id;let mid=p.h?painted(p.f,p.h):p.f;
 /* campaigns begun before hull colours could be picked: Space Marines fly their player's colour */
 if(!p.h&&p.f==='marines'&&p.c.toLowerCase()!==FACTIONS.marines.c)mid=painted('marines',[p.c,...usual('marines').slice(1)]);
 FACTIONS[k]={n:p.name,c:onDark(p.c),player:true};KIT[k]={...KIT[mid],base:p.f,mid,eng:parseInt(onDark(p.c).slice(1),16)};LEVELS[k]=LEVELS[p.f];return k}
function discharge(){for(const o of[FACTIONS,KIT,LEVELS])for(const k in o)if(k.startsWith('p_'))delete o[k]}
const SIDES_=()=>Object.keys(FACTIONS).filter(k=>!k.startsWith('p_')),MODEL_=f=>KIT[f].mid||f,BASE_=f=>KIT[f]?.base||f,LOOK_=o=>o.h?painted(o.f,o.h):MODEL_(o.f);

/* pick lists: every side, in three groups. The two mixed forces are for the free map and for soup armies */
const GROUPS={'Imperium':['imperium','marines','sisters','guard','custodes','grey','mechanicus','knights','agents'],'Chaos':['chaos','csm','death','thousand','eaters','emperors','daemons','cknights'],'Xenos':['aeldari','drukhari','necrons','orks','tau','tyranids','cults','votann']};
const sideOptions=(sel,none)=>(none?`<option value="none"${sel==='none'?' selected':''}>Unclaimed</option>`:'')+Object.entries(GROUPS).map(([g,L])=>`<optgroup label="${g}">${L.map(k=>`<option value="${k}"${k===sel?' selected':''}>${FACTIONS[k].n}${k==='imperium'||k==='chaos'?' (mixed)':''}</option>`).join('')}</optgroup>`).join('');
/* the paint box: ready-made schemes and three colours. key says whose it is */
function paintBox(key,f,h){const c=h||usual(f),S=SCHEMES[f]||{},now=h?Object.keys(S).find(k=>S[k].split(' ').every((x,i)=>x===c[i].toLowerCase())):null;
 return`<div class="paint">${['Hull','Second','Trim'].map((n,i)=>`<label>${n}<input type="color" data-hue="${key}|${i}" value="${c[i]}"></label>`).join('')}</div><select data-hue="${key}|s" aria-label="Colour scheme"><option value="">Usual colours</option>${Object.keys(S).map(k=>`<option${k===now?' selected':''}>${k}</option>`).join('')}${h&&!now?'<option value="own" selected>Your own colours</option>':''}</select>`}
/* what one change in the paint box makes of the colours. null means the usual ones */
function repaint(f,h,slot,v){if(slot==='s')return v==='own'?h:v?SCHEMES[f][v].split(' '):null;const c=[...(h||usual(f))];c[+slot]=v.toLowerCase();return c.join()===usual(f).join()?null:c}
