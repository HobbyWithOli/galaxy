'use strict';
/* Factions, world types, canon systems and the seeded generator.
   Map coordinates: x = east, y = north, galaxy radius 100, galactic centre at 0,0. */
const FACTIONS={
 imperium:{n:'Imperium',c:'#f0c75e'},marines:{n:'Space Marines',c:'#4b74ff'},sisters:{n:'Sisters of Battle',c:'#ff6f9c'},guard:{n:'Imperial Guard',c:'#b3b889'},chaos:{n:'Chaos',c:'#ff3b34'},orks:{n:'Orks',c:'#58b52f'},
 aeldari:{n:'Aeldari',c:'#4fd3f2'},necrons:{n:'Necrons',c:'#3df5bd'},tau:{n:"T'au Empire",c:'#ff9350'},
 tyranids:{n:'Tyranids',c:'#b872ff'},votann:{n:'Leagues of Votann',c:'#cf8f52'},
 agents:{n:'Imperial Agents',c:'#c9a3a0'},grey:{n:'Grey Knights',c:'#a9c4e6'},custodes:{n:'Adeptus Custodes',c:'#ffd23f'},mechanicus:{n:'Adeptus Mechanicus',c:'#e0533a'},knights:{n:'Imperial Knights',c:'#5fa8a0'},
 csm:{n:'Chaos Space Marines',c:'#d8434e'},death:{n:'Death Guard',c:'#9dbb45'},thousand:{n:'Thousand Sons',c:'#2f8fff'},eaters:{n:'World Eaters',c:'#ff5a2a'},emperors:{n:'Emperor’s Children',c:'#ff62d0'},daemons:{n:'Chaos Daemons',c:'#e63cff'},cknights:{n:'Chaos Knights',c:'#b0563c'},
 drukhari:{n:'Drukhari',c:'#8f6bff'},cults:{n:'Genestealer Cults',c:'#d59be8'},none:{n:'Unclaimed',c:'#9b978d'}};

/* World types. c = ground colours low to high. Everything else feeds the planet shader. */
const TYPES={
 hive:{n:'Hive world',c:['#3a332c','#5d5145','#7f7365','#a79c8c'],sea:.2,seaC:'#2b2f27',cloud:.42,cloudC:'#b49f7c',atm:'#d8a868',city:1,cityC:'#ffc56a',ice:0,
  pop:[8e9,4e11],temp:[4,38],table:['Ruined hab-blocks three storeys high','A collapsed transit bridge down the centre','Pipework and hab-stacks in both deployment zones'],
  cond:['Smog so thick the far table edge is a rumour','Acid rain off the upper spires','Power failure: only fires light the streets'],why:['a sealed lift shaft to the upper spire','the district water reclaimer','a regiment’s worth of hidden munitions']},
 forge:{n:'Forge world',c:['#3b1f16','#6d3420','#9a4e2c','#c98a5c'],sea:-1,seaC:'#000000',cloud:.2,cloudC:'#8d7468',atm:'#e07a4a',city:.7,cityC:'#ff9a3c',ice:.06,grid:.5,gridC:'#ff7a2a',
  pop:[1e9,6e10],temp:[-20,70],table:['Manufactorum halls with open sides','Smelter vats and gantries at mid-table','Container stacks for hard cover'],
  cond:['Furnace glare from the casting pits','Static storms crawling along the pylons','Ash drifting down like snow'],why:['a half-finished Titan engine core','a data-vault nobody has opened in centuries','the only working macro-crane on the continent']},
 agri:{n:'Agri world',c:['#6d7a2c','#a49a3e','#c7ab52','#8d7a4c'],sea:.42,seaC:'#1e5a78',cloud:.4,cloudC:'#ffffff',atm:'#8ec9ff',city:.08,cityC:'#ffdf9a',ice:.1,
  pop:[2e5,3e8],temp:[8,30],table:['Crop fields and low hedges as light cover','A grain silo cluster in the centre','Irrigation ditches crossing the table'],
  cond:['Harvest dust hanging in the air','A low sun and very long shadows','Spore bloom drifting off the fields'],why:['the last full grain convoy of the season','the orbital elevator’s loading yard','a seed vault under the farmstead']},
 death:{n:'Death world',c:['#12301a','#1f4d22','#3a6a26','#6b7a34'],sea:.36,seaC:'#123f3c',cloud:.5,cloudC:'#dfeccf',atm:'#8fe08a',city:0,cityC:'#ffffff',ice:0,
  pop:[0,4e6],temp:[24,48],table:['Dense jungle covering at least half the table','One clearing with a downed lander','Giant roots and carnivorous plants as obstacles'],
  cond:['Everything here is trying to eat both armies','Steam rising after the rain','Night under a closed canopy'],why:['a lost patrol’s beacon','the only landing ground for a thousand miles','a toxin the Magos will pay anything for']},
 ice:{n:'Ice world',c:['#7d9db3','#b4cddb','#dfeaf0','#ffffff'],sea:.3,seaC:'#1f4a68',cloud:.38,cloudC:'#ffffff',atm:'#a9d9ff',city:.05,cityC:'#ffe0a0',ice:.75,
  pop:[1e4,8e8],temp:[-90,-12],table:['Snow drifts and low ice ridges','A frozen river, open and slippery','A half-buried bunker line'],
  cond:['Whiteout: visibility comes and goes','Ground that cracks under anything heavy','A three-hour day, already fading'],why:['a promethium well under the ice','a ship locked in the glacier','the relay mast on the ridge']},
 desert:{n:'Desert world',c:['#8a4a26','#b9713a','#d99c5a','#f0cf95'],sea:-1,seaC:'#000000',cloud:.14,cloudC:'#ecc995',atm:'#ffc58a',city:.1,cityC:'#ffd08a',ice:.03,
  pop:[4e4,2e9],temp:[25,68],table:['Rocky outcrops and dunes','A walled settlement at one end','Wrecked vehicles half under the sand'],
  cond:['A sandstorm building behind one table edge','Heat haze over open ground','Two suns and no shade'],why:['the only well in the region','a buried hangar door','the pass between two mesas']},
 ocean:{n:'Ocean world',c:['#3f6b4c','#7c9a5a','#c9bd8a','#e8e2c8'],sea:.68,seaC:'#0d4a86',cloud:.5,cloudC:'#ffffff',atm:'#6fb8ff',city:.12,cityC:'#ffe2a4',ice:.12,
  pop:[1e6,9e9],temp:[6,29],table:['Two platforms joined by walkways','Shallow water as difficult ground','A beached transport as the centrepiece'],
  cond:['A swell that shakes the whole rig','Sea fog rolling in from the short edge','Rain driving sideways'],why:['the pumping station controls','a submarine pen','the last dry landing pad']},
 volcanic:{n:'Volcanic world',c:['#17120f','#2a1f1a','#46342a','#6d5646'],sea:-1,seaC:'#000000',cloud:.25,cloudC:'#5c4c46',atm:'#ff7a3a',city:.04,cityC:'#ffb060',ice:0,crack:1,crackC:'#ff5a14',
  pop:[0,3e7],temp:[60,240],table:['Lava channels that split the table','Basalt pillars as tall cover','A mining rig on the only high ground'],
  cond:['Ash fall and a red sky','Tremors that shift the ground each round','Heat that cooks off ammunition'],why:['a vein of adamantium','the geothermal tap','a drop-pod that landed in the wrong place']},
 civil:{n:'Civilised world',c:['#3f7038','#6f8a44','#a08c5c','#d8d0c0'],sea:.52,seaC:'#174f8c',cloud:.44,cloudC:'#ffffff',atm:'#7dbbff',city:.4,cityC:'#ffd58a',ice:.2,
  pop:[4e8,2e10],temp:[2,27],table:['A town square with a statue at its centre','Hedged fields on one flank, streets on the other','A river with two bridges'],
  cond:['A clear morning, for now','Evacuation sirens and stalled traffic','Smoke from the burning suburbs'],why:['the governor’s palace','the void port road','a shield generator in the old cathedral']},
 feral:{n:'Feral world',c:['#4a5a2c','#7a7238','#a07a48','#cfb894'],sea:.4,seaC:'#235f74',cloud:.36,cloudC:'#ffffff',atm:'#9fd0ff',city:0,cityC:'#ffffff',ice:.15,
  pop:[1e5,6e7],temp:[0,34],table:['Standing stones around a central altar','Woods and rough hills','A palisade village at one edge'],
  cond:['Drums in the dark','Herds stampeding across no man’s land','A storm the locals say is an omen'],why:['a relic the tribes worship','the sky-people’s old landing beacon','a vault under the stones']},
 shrine:{n:'Shrine world',c:['#6d5b45','#97836a','#c2b190','#ece2c8'],sea:.3,seaC:'#2c5670',cloud:.3,cloudC:'#fff3dc',atm:'#ffe0a8',city:.8,cityC:'#ffe9b0',ice:.08,
  pop:[2e8,1e10],temp:[8,26],table:['A cathedral ruin in the centre','Cemetery rows as low cover','A processional road, long and open'],
  cond:['Incense smoke and candlelight','Pilgrims who will not leave','Bells ringing that nobody is pulling'],why:['a saint’s reliquary','the crypt beneath the high altar','the pilgrim road']},
 barren:{n:'Dead world',c:['#3b3835','#5a5550','#7c766e','#a59e94'],sea:-1,seaC:'#000000',cloud:0,cloudC:'#ffffff',atm:'#8a8f98',atmA:.12,city:0,cityC:'#ffffff',ice:.05,crater:1,
  pop:[0,2000],temp:[-160,90],table:['Craters, large and small','An abandoned mining outpost','Long sight lines between bare rock spires'],
  cond:['No air: every breach is a casualty','Low gravity','Hard sunlight and black shadows'],why:['a crashed voidship’s black box','an outpost that stopped answering','a signal from below the crust']},
 tomb:{n:'Tomb world',c:['#1c2220','#2f3a36','#4a5650','#76827a'],sea:-1,seaC:'#000000',cloud:.1,cloudC:'#6d8a7c',atm:'#4dffb0',atmA:.5,city:0,cityC:'#ffffff',ice:0,grid:1,gridC:'#36ffa4',crater:.35,
  pop:[0,0],temp:[-60,12],table:['Black pylons at regular intervals','A pyramid or monolith at mid-table','Trenches cut dead straight'],
  cond:['A green glow from below ground','Compasses, vox and auspex all failing','Silence, and then humming'],why:['the control node of a waking tomb','a stasis chamber','the pylon holding back the warp']},
 daemon:{n:'Daemon world',c:['#2a0d24','#5a1638','#8f2a4a','#d0705a'],sea:.4,seaC:'#5a0a18',cloud:.45,cloudC:'#c46aa8',atm:'#ff4fa8',city:0,cityC:'#ffffff',ice:0,crack:.8,crackC:'#ff3fc4',
  pop:[0,0],temp:[-300,900],table:['Terrain that makes no sense: stairs to nowhere, bone spires','A blood or ichor river','An eightfold ritual circle in the centre'],
  cond:['The sky is watching','Time runs differently in each quarter','Gravity is a matter of opinion'],why:['a daemon’s true name','a gate that must be shut','the favour of something terrible']},
 hiveship:{n:'Consumed world',c:['#4a3a44','#6e5a5c','#8a7a70','#a89a8c'],sea:-1,seaC:'#000000',cloud:.3,cloudC:'#a88ab0',atm:'#b884e0',city:0,cityC:'#ffffff',ice:0,crack:.45,crackC:'#b23cff',crater:.3,
  pop:[0,0],temp:[10,50],table:['Digestion pools as impassable ground','Capillary towers as tall cover','What is left of a city, half dissolved'],
  cond:['Spore clouds thick as soup','The ground is digesting','Shadow in the warp: no messages out'],why:['a survivor with the hive fleet’s heading','a gene-sample','the last evacuation shuttle']},
 shattered:{n:'Shattered world',c:['#2c2926','#4c4540','#6c625a','#948a80'],sea:-1,seaC:'#000000',cloud:0,cloudC:'#ffffff',atm:'#ff6a3a',atmA:.35,city:0,cityC:'#ffffff',ice:0,crack:.7,crackC:'#ff6a1e',shatter:1,
  pop:[0,0],temp:[-120,1100],table:['Separate islands of rock with gaps between','Broken fortress walls','A leaning command tower'],
  cond:['Debris falling from the sky','Gravity drops without warning','The core glowing through every crack'],why:['a standard left behind in the retreat','a vault exposed by the breakup','proof of who really lost this world']},
 hulk:{n:'Space hulk',obj:1,pop:[0,0],temp:[0,0],atmA:0,table:['Tight corridors and sealed bulkheads: a boarding board is ideal','Two ships fused at the wrong angle, so one floor is a wall','A flooded or open-to-the-void hold in the centre'],
  cond:['Lumens failing deck by deck','Something moving in the ducts','The hulk could slip back into the warp at any moment','No gravity in half the compartments'],why:['a lost ship’s gene-seed vault','a working cogitator from the Dark Age of Technology','the engine that could send it somewhere else','the bridge log of a ship that never left port']},
 fleet:{n:'Fleet',obj:1,pop:[0,0],temp:[0,0],atmA:0},
 fortress:{n:'Blackstone Fortress',obj:1,pop:[0,0],temp:[0,0],atmA:0,table:['Smooth black walls that move between rounds','Floating platforms over a bottomless shaft','A crystal chamber at the exact centre'],
  cond:['The rooms rearrange themselves','Guardian machines wake when shots are fired','Psykers hear it thinking','Light bends away from the walls'],why:['the control chamber','a shard of whatever powers it','a way out, before the doors close','the map to the next one']},
 gas:{n:'Gas giant',c:['#8a5a3a','#c79a6a','#ead2a8','#b8765a'],sea:-1,seaC:'#000000',cloud:0,cloudC:'#ffffff',atm:'#ffd8a0',city:0,cityC:'#ffffff',ice:0,band:1,big:1,
  pop:[0,4e5],temp:[-170,-90],table:['A refinery platform: walkways and tanks','Nothing at all outside the railings','A docked tanker as a firing platform'],
  cond:['Winds that take jump troops with them','Lightning in the cloud deck below','Gas leaks: careful with the flamers'],why:['a refuelling station the whole sector relies on','a hidden dock','the platform’s gravity anchors']},
 icegas:{n:'Ice giant',c:['#2a5f8c','#4a93b8','#9ad4de','#5a78c0'],sea:-1,seaC:'#000000',cloud:0,cloudC:'#ffffff',atm:'#9ae0ff',city:0,cityC:'#ffffff',ice:0,band:.45,big:.8,
  pop:[0,2e4],temp:[-220,-150],table:['An orbital listening post, tight corridors','Frozen exterior hull as a second level','Docking clamps at each end'],
  cond:['Diamond hail','No light but your own','Hull frost on every surface'],why:['the listening post’s logs','a cold-storage prison','a fleet’s fuel reserve']}};

/* name, x, y, holder, worlds ("Name:type", first is the main world, ! = no generated extras), note, label rank */
const CANON=[
['Sol',-36,0,'imperium','Terra:hive,Mercury:barren,Venus:volcanic,Mars:forge,Jupiter:gas,Saturn:gas~,Uranus:icegas,Neptune:icegas!','Throneworld of the Imperium. The Emperor sits here, and the Astronomican shines from here.',0],
['Cadia',-53,45,'chaos','Cadia:shattered','The fortress world that guarded the Eye of Terror until the Thirteenth Black Crusade broke it apart.',0],
['Armageddon',-21,9,'orks','Armageddon:hive','Industrial hive world, fought over by one Ork Waaagh! after another.',0],
['Baal',64,46,'marines','Baal:desert,Baal Prime:desert,Baal Secundus:desert','Home of the Blood Angels. Hive Fleet Leviathan was stopped here, barely.',0],
['Macragge',74,-32,'marines','Macragge:civil','Capital of Ultramar and home of the Ultramarines.',0],
['Fenris',-50,33,'marines','Fenris:ice','Ice, sea monsters and the Space Wolves.',0],
['Vigilus',-27,53,'imperium','Vigilus:hive','Gatekeeper of the Nachmund Gauntlet, one of the few safe ways through the Great Rift.',0],
["T'au",86,-4,'tau',"T'au:desert","Homeworld of the T'au Empire.",0],
['Octarius',57,9,'orks','Octaria:death','Heart of an Ork empire locked in an endless war with the Tyranids.',0],
['Necromunda',-14,58,'imperium','Necromunda:hive','Hive Primus, House gangs and an ocean of ash.',0],
['Krieg',-26,-37,'guard','Krieg:barren','Bombed by its own defenders for centuries. Its regiments still wear the gas masks.',0],
['Catachan',41,-13,'guard','Catachan:death','The most famous death world in the Imperium. Everyone who survives childhood is a soldier.',0],
['Nocturne',47,-38,'marines','Nocturne:volcanic','Volcanic home of the Salamanders.',0],
['Caliban',-20,38,'none','Caliban:shattered','Lost homeworld of the Dark Angels, destroyed at the end of the Heresy.',2],
['Badab',21,8,'chaos','Badab:hive','Seat of the Tyrant whose rebellion ended with the Red Corsairs.',1],
['Medusa',-38,30,'marines','Medusa:volcanic','Restless home of the Iron Hands, whose clans live in crawling land-fortresses.',1],
['Chogoris',50,-53,'marines','Chogoris:feral','Endless steppe. Home of the White Scars.',1],
['Kiavahr',34,-60,'marines','Kiavahr:forge,Deliverance:barren','A forge world and its moon, Deliverance, home of the Raven Guard.',1],
['Inwit',4,48,'imperium','Inwit:ice','The frozen world that raised Rogal Dorn.',2],
['Prospero',-7,70,'none','Prospero:barren','Burned by the Space Wolves for the sins of Magnus.',2],
['Sortiarius',-64,47,'chaos','Planet of the Sorcerers:daemon','Refuge of the Thousand Sons.',1],
['Medrengard',-68,58,'chaos','Medrengard:daemon','Fortress daemon world of the Iron Warriors, in the Eye of Terror.',1],
['Istvaan',12,65,'none','Istvaan V:barren,Istvaan III:barren','Where the Heresy became open war, and where three Legions were massacred.',1],
['Molech',-33,-55,'imperium','Molech:civil','Knight world said to hide a gate to the realm of the gods.',2],
['Tallarn',-6,-25,'guard','Tallarn:desert','Virus-bombed into desert, then host to the largest tank battle ever fought.',1],
['Valhalla',22,-32,'guard','Valhalla:ice','Frozen world with an endless supply of Ice Warriors.',1],
['Mordian',-29,17,'guard','Mordian:hive','One side always dark. Its Iron Guard parade regardless.',2],
['Vostroya',-34,60,'guard','Vostroya:hive','Owes every firstborn child to the Guard.',2],
['Elysia',46,-25,'guard','Elysia:civil','Its cities hang in the sky. Home of the drop troops.',2],
['Tanith',-10,35,'none','Tanith:barren','Lost to Chaos on the day its first regiments were founded.',2],
['Ryza',61,-13,'imperium','Ryza:forge','Forge world known for its plasma weapons, long besieged by Orks.',1],
['Agripinaa',-45,51,'imperium','Agripinaa:forge','Forge world on the doorstep of the Eye.',2],
['Stygies',-46,24,'imperium','Stygies VIII:forge','Forge world with an unhealthy interest in xenos technology.',2],
['Lucius',-65,3,'imperium','Lucius:forge','A hollow forge world with a sun at its centre.',2],
['Metalica',5,-41,'imperium','Metalica:forge','A forge world plated over until nothing grows.',2],
['Graia',37,-69,'imperium','Graia:forge','A forge world inside a crown of orbital stations.',2],
['Triplex Phall',70,2,'imperium','Triplex Phall:forge','Arsenal of the eastern reaches.',2],
['Voss',-34,43,'imperium','Voss:forge','Forge world that turns out ships and tanks by the thousand.',2],
['Gathalamor',-24,-14,'imperium','Gathalamor:shrine','A shrine world honeycombed with tombs.',1],
['Ophelia',-12,-62,'sisters','Ophelia VII:shrine','Second seat of the Ecclesiarchy and home of three Orders of Sisters.',1],
['Hydraphur',-75,-6,'guard','Hydraphur:civil','Fleet base of Segmentum Pacificus.',1],
['Bakka',-28,-73,'guard','Bakka:civil','Fleet base of Segmentum Tempestus.',1],
['Cypra Mundi',-44,65,'imperium','Cypra Mundi:civil','Fleet base of Segmentum Obscurus.',1],
['Kar Duniash',48,34,'imperium','Kar Duniash:civil','Fleet base of Segmentum Ultima.',1],
['Calth',79,-26,'marines','Calth:barren','The Word Bearers poisoned its sun. People live underground.',1],
['Iax',81,-37,'marines','Iax:agri','The garden of Ultramar, scarred by the Plague Wars.',2],
['Espandor',68,-38,'marines','Espandor:civil','Frontier world of Ultramar.',2],
['Talassar',72,-44,'marines','Talassar:ocean','One continent and a very large ocean.',2],
['Konor',67,-27,'marines','Konor:forge,Astaramis:agri,Loebos:hive,Nethamus:civil,Drenthal:barren','A Mechanicus system in Ultramar, attacked by Nurgle’s armies.',2],
['Damnos',84,-18,'necrons','Damnos:ice','Where Necrons woke beneath the ice and threw back the Ultramarines.',2],
["Rynn's World",54,-6,'marines',"Rynn's World:agri",'Homeworld of the Crimson Fists, nearly lost to Ork invasion.',1],
['Piscina',12,-13,'imperium','Piscina IV:civil','Dark Angels recruiting world that held against Ghazghkull’s Orks.',2],
['Ichar',66,-60,'imperium','Ichar IV:hive','Hive world that broke a tendril of Hive Fleet Kraken.',2],
['Tyran',92,-42,'tyranids','Tyran:hiveship','The first world known to have been eaten.',1],
['Gryphonne',72,-15,'tyranids','Gryphonne IV:hiveship','A mighty forge world, devoured by Hive Fleet Leviathan.',2],
['Barbarus',6,-72,'none','Barbarus:death','Toxic world of fog that raised Mortarion.',2],
['Nostramo',86,34,'none','Nostramo:shattered','Night Lords homeworld, destroyed by its own Primarch.',2],
['Olympia',29,47,'none','Olympia:barren','Homeworld of the Iron Warriors, ruined by them.',2],
['Colchis',36,41,'none','Colchis:barren','Birthplace of the Word Bearers and of their heresy.',2],
['Nuceria',85,-52,'none','Nuceria:desert','Where Angron was a slave, and where he took his revenge.',2],
['Cthonia',-43,-6,'none','Cthonia:shattered','Mined hollow, then gone. Horus grew up here.',2],
['Ullanor',27,-3,'none','Ullanor:barren','Site of the Emperor’s last great triumph over the Orks.',2],
['Charadon',63,20,'orks','Charadon:death','Ork empire with a habit of invading its neighbours.',2],
["Dal'yth",89,1,'tau',"Dal'yth:civil","Trading sept, rebuilt after the Damocles Crusade.",1],
["Vior'la",82,2,'tau',"Vior'la:volcanic",'Hot-blooded sept, famous for its Fire caste academies.',2],
["Vior'los",91,10,'tau',"Vior'los:volcanic",'Capital of the Farsight Enclaves.',1],
['Taros',81,-9,'tau','Taros:desert',"Mining world that went over to the T'au.",2],
['Solemnace',36,-46,'necrons','Solemnace:tomb','Museum of Trazyn the Infinite. Some exhibits are still alive.',1],
['Mandragora',55,-68,'necrons','Mandragora:tomb','Crownworld of the Sautekh Dynasty.',1],
['Gheden',-12,-84,'necrons','Gheden:tomb','Crownworld of the Nihilakh Dynasty.',2],
['Hadex',84,22,'chaos','Hadex Anomaly:daemon','A wound in space at the far eastern end of the Great Rift.',1],
['Lorn',-6,17,'imperium','Lorn V:ice','A frozen world three armies wanted at once.',2],
['Kronus',62,-46,'necrons','Kronus:feral','A populated world built over a very large tomb.',2],
['Tartarus',44,16,'imperium','Tartarus:civil','Where the Blood Ravens found more than Orks.',2],
];

/* Changes made after the first galaxy. They go in after the seeded systems, so old seeds still give the same map. */
const MOVED={Gheden:[24,72]};
const LATE=[
['Thanatos',40,72,'necrons','Thanatos:tomb','Tomb world of the Oruscar Dynasty and home of the Celestial Orrery, a living model of the whole galaxy.',1],
['Gidrim',50,-60,'necrons','Gidrim:tomb','Ruled by Nemesor Zahndrekh, who still believes he is flesh and blood.',2],
['Sarlok',62,-72,'necrons','Sarlok:tomb','Crownworld of the Sekemtar Dynasty, sworn to the Sautekh.',2]];
/* kind, name, where it starts, holder, note */
const THINGS=[
['hulk','Sin of Damnation',64,46,'tyranids','Genestealers slaughtered the Blood Angels who first boarded it. Six centuries later the Chapter came back for the rematch.'],
['hulk','Forsaken Doom',-20,42,'tyranids','One of the most elusive hulks on record. The Dark Angels found a signal from the Horus Heresy aboard.'],
['hulk','Judgement of Carrion',30,-20,'none','Keeps returning to the same few worlds, as if it were looking for something.'],
['hulk','Gallowdark',6,56,'none','So large that rival kill teams can fight aboard for months and never meet.'],
['hulk','Captor of Sin',-46,24,'chaos','Came out of the warp at Stygies carrying a warband sworn to Tzeentch.'],
['fortress','The Seventh Fortress',-93,10,'none','Found in the far west beside the ship graveyard of Precipice. It has a mind, and it does not like visitors.'],
['fortress','Abaddon’s Fortress',-66,52,'chaos','One of those the Warmaster took in the Gothic War.'],
['fortress','The Tyrant’s Fortress',21,8,'chaos','Abaddon’s gift to Huron Blackheart. Nobody thinks it came without strings.']];

const INFLUENCE=[['chaos',-60,52,17],['chaos',22,14,9],['chaos',82,22,10],['chaos',30,24,9],['orks',58,12,15],['orks',-14,8,8],['orks',10,-52,8],['orks',-60,-32,8],
 ['tau',87,0,13],['tyranids',92,-46,22],['tyranids',62,-76,19],['tyranids',72,-10,6],['necrons',38,-50,10],['necrons',56,-68,10],['necrons',-12,-84,11],['necrons',28,70,12],['necrons',-86,18,9],
 ['aeldari',44,60,11],['aeldari',-72,-40,11],['aeldari',-4,88,10],['aeldari',14,-30,6],['votann',4,-12,15],['votann',-8,14,8]];
const RIFT=[[-78,46],[-60,54],[-42,54],[-27,46],[-10,31],[8,22],[26,20],[44,26],[62,30],[78,24],[92,18]];
function riftY(x){if(x<=RIFT[0][0])return RIFT[0][1];for(let i=1;i<RIFT.length;i++)if(x<=RIFT[i][0]){const[a,b]=RIFT[i-1],[c,d]=RIFT[i];let t=(x-a)/(c-a);return b+(d-b)*t*t*(3-2*t)}return RIFT.at(-1)[1]}

/* ---- seeded random ---- */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1540483477);return(h^h>>>15)>>>0}
function rng(s){let a=typeof s==='string'?hash(s):s;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];

function segmentum(x,y){const dx=x+36,dy=y;if(Math.hypot(dx,dy)<27)return'Segmentum Solar';const a=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
 return a>=52&&a<152?'Segmentum Obscurus':a>=152&&a<218?'Segmentum Pacificus':a>=218&&a<305?'Segmentum Tempestus':'Ultima Segmentum'}

function makeName(r){
 const a=['Aur','Bel','Cor','Drav','Er','Fer','Gal','Hes','Ix','Kal','Lac','Mor','Nav','Oph','Prax','Quil','Rhod','Sal','Tar','Ulr','Vas','Xan','Yth','Zar','Mal','Ser','Thran','Vin','Cas','Ost'],
 b=['a','e','i','o','u','ae','ia','au'],c=['cus','dis','gorn','lium','mar','nath','phon','rax','ria','rus','sar','tane','thos','tine','vax','via','xis','dor','ndra','stus'];
 let n=pick(r,a)+pick(r,b)+pick(r,c);const k=r();
 return k<.12?pick(r,['Saint ','Port ','Nova ','Hope of '])+n:k<.24?n+pick(r,[' Prime',' Secundus',' Majoris',' Minoris',' Ultra']):n}

const POOL=['civil','civil','agri','agri','hive','desert','desert','ice','ocean','death','volcanic','feral','barren','barren','barren','shrine','forge'];
const STARS=[['Red dwarf','#ff7a4a',.75],['Orange star','#ffb060',.95],['Yellow star','#ffe08a',1.05],['White star','#fff4e0',1.2],['Blue giant','#a8ccff',1.55],['Red giant','#ff5a38',1.8]];

/* Builds every system. Canon systems are the same in every galaxy; the rest follow the seed. */
function buildGalaxy(seed){
 const S=[];
 for(const[n,x,y,h,w,note,rank]of CANON)S.push({id:n,name:n,x,y,holder:h,canon:w,note,rank,key:n});
 const r=rng('galaxy '+seed),names=new Set(S.map(s=>s.name));let tries=0;
 while(S.length<CANON.length+190&&tries++<9000){
  const a=r()*Math.PI*2,d=9+Math.sqrt(r())*86,x=Math.cos(a)*d,y=Math.sin(a)*d;
  if(Math.abs(y-riftY(x))<4.5&&x>-80&&x<94||S.some(s=>Math.hypot(s.x-x,s.y-y)<4.6))continue;
  let name;do name=makeName(r);while(names.has(name));names.add(name);
  let h='imperium',best=1;for(const[f,fx,fy,fr]of INFLUENCE){const q=Math.hypot(x-fx,y-fy)/fr*(.75+r()*.5);if(q<best){best=q;h=f}}
  if(h==='imperium'){const q=r();if(q<.09)h='none';else if(q<.13)h='orks';else if(q<.16)h='chaos'}
  S.push({id:name,name,x,y,holder:h,rank:3,key:seed+'/'+name})}
 const free=(x,y)=>{for(let k=0;k<200;k++){const a=k*2.4,d=Math.sqrt(k)*.9,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;if(!S.some(s=>Math.hypot(s.x-u,s.y-v)<4))return[u,v]}return[x,y]};
 for(const n in MOVED){const s=S.find(s=>s.id===n);s.x=1e3;[s.x,s.y]=free(...MOVED[n])}
 for(const[n,x,y,h,w,note,rank]of LATE){const[u,v]=free(x,y);S.push({id:n,name:n,x:u,y:v,holder:h,canon:w,note,rank,key:n})}
 for(const s of S){const q=rng('sys '+s.key);s.h=(q()-.5)*9*(1-Math.hypot(s.x,s.y)/130);s.seg=segmentum(s.x,s.y);
  s.star=s.id==='Sol'?STARS[2]:pick(q,STARS);s.worlds=makeWorlds(s,q);
  /* twin suns, black holes and pulsars have their own dice, so planets do not change */
  const t=rng('twin '+s.key),k=t();if(s.id==='Sol')continue;
  if(k<.2){s.twin=pick(t,STARS);if(s.twin===s.star)s.twin=STARS[(STARS.indexOf(s.star)+2)%STARS.length]}
  else if(!s.canon&&k<.232)s.star=['Black hole','#ffb670',1.15,'hole'];
  else if(!s.canon&&k<.262)s.star=['Pulsar','#b9d2ff',.55,'pulsar']}
 return S}
const starName=s=>s.twin?`twin suns: ${s.star[0].toLowerCase()} and ${s.twin[0].toLowerCase()}`:s.star[0].toLowerCase();

/* Space hulks and Blackstone Fortresses. They sit in a system's list of worlds; hulks can move. */
function makeThings(seed){
 const r=rng('things '+seed),L=THINGS.map(([kind,name,x,y,h,note])=>({kind,name,x,y,h,note,key:kind+'/'+name}));
 const A=['Wrath','Lament','Hunger','Mercy','Echo','Shroud','Folly','Vigil'],B=['of Ages','of the Lost','Eternal','of Broken Saints','of Ash','Unending','of the Ninth Bell','Without End'];
 for(let i=0;i<3;i++){const t={kind:'hulk',name:pick(r,A)+' '+pick(r,B),x:(r()-.5)*150,y:(r()-.5)*150,h:pick(r,['orks','tyranids','chaos','none'])};if(!i)L.push(t)}
 L.push({kind:'fortress',name:'Uncharted Fortress',x:(r()-.5)*150,y:-20-r()*50,h:'none',note:'Not on any Imperial chart. It was not here last century.'});
 const seen=new Set();return L.filter(t=>!seen.has(t.name)&&seen.add(t.name)).map(t=>{const key=t.key||seed+'/'+t.name,q=rng('thing '+key),T=TYPES[t.kind];
  return{name:t.name,type:t.kind,key,seed:hash(key),canon:true,thing:true,note:t.note||'',home:[t.x,t.y],holder0:t.h,r:t.kind==='hulk'?1.35:1.5,moons:0,ring:false,tilt:(q()-.5)*.7,phase:q()*6.283,spin:t.kind==='hulk'?.035:.05,
   km:t.kind==='hulk'?Math.round(18+q()*70):Math.round(60+q()*60),ships:Math.round(20+q()*180),table:T.table,cond:pick(q,T.cond),why:pick(q,T.why),power:pick(q,['Dormant','Drawing from the star','Rising','Unreadable']),life:pick(q,['Thousands, none human','Faint, and moving','None, yet the vox answers','Many. Do not board alone'])}})}
/* Puts each one in a system. drift counts how often a hulk has jumped. */
function placeThings(S,L,drift){
 for(const s of S)s.worlds=s.worlds.filter(w=>!w.thing);const used=new Set();
 for(const w of L){const n=drift[w.key]||0,q=rng(w.key+' jump '+n);let[x,y]=w.home;if(n){const a=q()*6.283,d=Math.sqrt(q())*92;x=Math.cos(a)*d;y=Math.sin(a)*d}
  const s=S.filter(s=>s.id!=='Sol'&&s.camp&&!used.has(s)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];used.add(s);w.at=s;s.worlds.push(w)}}

function makeWorlds(s,q){
 const L=[];let fixed=false;
 if(s.canon){let c=s.canon;if(c.endsWith('!')){fixed=true;c=c.slice(0,-1)}
  c.split(',').forEach((e,i)=>{let[n,t]=e.split(':');const ring=t.endsWith('~');if(ring)t=t.slice(0,-1);L.push({name:n,type:t,canon:true,main:!i,ring})})}
 if(s.id==='Sol'){const o=['Mercury','Venus','Terra','Mars','Jupiter','Saturn','Uranus','Neptune'];L.sort((a,b)=>o.indexOf(a.name)-o.indexOf(b.name))}
 if(!fixed){
  const total=Math.max(L.length+1,3+Math.floor(q()*5)),extra=[];
  for(let i=L.length;i<total;i++){const f=q();let t=f<.2?'gas':f<.32?'icegas':pick(q,POOL);
   if(!s.canon&&!extra.some(e=>e.main)){
    t=s.holder==='necrons'&&q()<.75?'tomb':s.holder==='tyranids'&&q()<.8?'hiveship':s.holder==='chaos'&&q()<.6?'daemon':pick(q,POOL);extra.push({type:t,main:true});continue}
   extra.push({type:t})}
  const all=[...L];for(const e of extra)all.splice(Math.floor(q()*(all.length+1)),0,e);
  const band=t=>t==='volcanic'||t==='desert'?0:t==='gas'?3:t==='icegas'?4:t==='ice'?2:1;
  all.forEach(e=>e.o=band(e.type)+q()*1.3);all.sort((a,b)=>a.o-b.o);
  L.length=0;let k=0;const used=new Set(all.map(e=>e.name));
  for(const e of all){k++;if(!e.name){e.name=s.name+' '+ROMAN[k-1];if(used.has(e.name))e.name=s.name+' Outer '+ROMAN[k-1]}L.push(e)}}
 L.forEach((w,i)=>detail(w,s,i));return L}

const FAC=['imperium','chaos','orks','aeldari','necrons','tau','tyranids'];
function detail(w,s,i){
 const T=TYPES[w.type],r=rng('world '+s.key+'/'+w.name);w.key=s.key+'/'+w.name;w.seed=hash(w.key);
 w.holder0=w.main||w.canon?s.holder:T.pop[1]===0||r()<.12?(r()<.5?'none':pick(r,FAC)):T.big||w.type==='barren'?(r()<.45?'none':s.holder):s.holder;
 w.r=T.big?(1.9+r()*.9)*(T.big):.62+r()*.62;
 w.km=Math.round((T.big?52e3+r()*9e4:4200+w.r*9000)/100)*100;
 w.g=(T.big?.9+r()*1.6:w.km/12700*(.8+r()*.4));w.day=8+r()*46;
 w.temp=Math.round(T.temp[0]+r()*(T.temp[1]-T.temp[0]));
 const[a,b]=T.pop;w.pop=b===0?0:a===0?(r()<.4?0:Math.exp(Math.log(200)+r()*(Math.log(b)-Math.log(200)))):Math.exp(Math.log(a)+r()*(Math.log(b)-Math.log(a)));
 if(w.name==='Terra'){w.km=12700;w.g=1;w.day=24;w.temp=19;w.pop=-1}
 if(w.name==='Mars'){w.km=6800;w.g=.38;w.day=24.6;w.temp=-20}
 w.moons=w.name==='Terra'?1:w.name==='Mars'?2:T.shatter||w.type==='hiveship'?0:Math.floor(r()*(T.big?4:2.4));
 if(w.name==='Mercury'||w.name==='Venus')w.moons=0;
 if(w.ring==null)w.ring=r()<(T.big?.38:.06);if(['Jupiter','Mercury','Venus','Terra','Mars'].includes(w.name))w.ring=false;
 w.tilt=(r()-.5)*.9;w.phase=r()*6.283;w.spin=(.05+r()*.06)*(T.big?1.5:1);
 const t=[...T.table];w.cond=pick(r,T.cond);w.why=pick(r,T.why);w.table=t}
