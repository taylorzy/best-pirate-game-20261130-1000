// Company state shared by the offline browser and seeded campaign tests.
{
const attributes = ['leadership', 'combat', 'intelligence', 'engineering', 'charisma', 'loyalty'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const sum = (items, f) => items.reduce((n, item) => n + f(item), 0);
const best = (items, f) => items.reduce((a,b) => !a || f(b) > f(a) ? b : a, null);
function roll(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
const integer = (s,a,b) => a + Math.floor(roll(s) * (b-a+1));
const specialties = {
  Lookout: 'Reads distant canvas. +18 sight on watch.',
  Helmsman: 'Finds the trough between waves. +17 evasion at the helm.',
  Gunner: 'Times the roll of the deck. +16 accuracy at the guns.',
  Loader: 'Keeps the powder line moving. More damage per broadside at the guns.',
  Fearless: 'Steadies every hand aboard. +20 nerve in a fight.',
  Duelist: 'Knows the short measure. +24 in single combat.',
  Boarder: 'First across the rail. +18 boarding strength.',
  Shipwright: 'Reads the grain. +20 effective engineering ashore.',
  Scout: 'Knows who to ask. Better odds and recruits at the hiring fair.',
};
const hulls = {
  Cutter: { max:76, guns:17, armor:2, handling:19, capacity:24, cost:[30,19], level:1 },
  Brig: { max:104, guns:25, armor:4, handling:13, capacity:38, cost:[49,29], level:2 },
  Frigate: { max:143, guns:35, armor:6, handling:8, capacity:52, cost:[76,43], level:3 },
};
function fittingLimits(s,b) {
  const h=hulls[b.type],rank=s.yard-1;
  return {guns:h.guns+({Cutter:11,Brig:18,Frigate:25}[b.type])+rank*4,
    max:h.max+({Cutter:23,Brig:42,Frigate:56}[b.type])+rank*7,armor:h.armor+2+s.yard*2};
}
const loads={
  passage:'Passage rig · clear decks and balanced cargo',
  chase:'Chase rig · quicker sight and helm, 20% less prize cargo',
  prize:'Prize rig · extra cargo room, slower helm and powder handling',
};
const shipNames = ['Wick Finch','Low Sunday','Copper Eel','Nightjar','Ragged Star','Second Bell','Undertow','Rookery'];
const cleanName = (name,fallback) => typeof name==='string' && name.trim() ? name : fallback;
const escapeText = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
function renameShip(s,id,name) {
  const b=s.ships.find(b=>b.id===id);
  if(b) b.name=cleanName(name,b.name);
}
function newShip(s, type, name) {
  const {max,guns,armor,handling,capacity} = hulls[type];
  const id = ++s.serial;
  let registered=cleanName(name,shipNames[(id-1)%shipNames.length]);
  if(!cleanName(name,'') && s.ships?.some(b=>b.name===registered)) registered+=' '+id;
  return {id,type,name:registered,max,hp:max,guns,armor,handling,capacity,crew:capacity,ammo:10};
}
function officer(s,name,trait,values,face) {
  return {id:++s.serial,name,trait,face,hurt:0,joined:s.month,sorties:0,duels:0,patched:0,...Object.fromEntries(attributes.map((a,i)=>[a,clamp(values[i],1,99)]))};
}
const given = ['Fen','Osric','Vela','Pip','Rime','Edda','Nim','Thom','Sil','Yara','Kel','Bran','Nell','Luz','Orra','Tallis'];
const family = ['Sallow','Quill','Latch','Vane','Moss','Gale','Dove','Bramble','Coil','Penny','Knell','Tarn','Drift','Morrow'];
function recruit(s, quality) {
  const values = attributes.map(()=>integer(s,14,38)+Math.round(quality*.22));
  values[integer(s,0,4)] += integer(s,12,22)+Math.round(quality*.19);
  values[5] = integer(s,26,68);
  let name;
  for(let attempt=0;attempt<12;attempt++) {
    name=given[integer(s,0,given.length-1)]+' '+family[integer(s,0,family.length-1)];
    if(!s.people.some(p=>p.name===name)) break;
    if(attempt===11) name+=' of Berth '+(s.serial+1);
  }
  return officer(s,name,Object.keys(specialties)[integer(s,0,8)],values,integer(s,0,11));
}
const treasureTypes = [
  ['Amber ear-drop','loyalty',15],['Star-glass','intelligence',9],['Keel book','engineering',11],
  ['Gilt hanger','combat',12],['Watch pennant','leadership',12],['Pearl brooch','charisma',10],
];
const waters = [
  {name:'Tallow Reach',faction:'Tithe runners',chief:'Perrin Ash',ship:'Tithe Cricket',type:'Cutter',trait:'Loader',bearing:'WNW',coin:21,wood:10,face:5},
  {name:'Gull Narrows',faction:'Gull syndicate',chief:'Mara Vetch',ship:'Pale Hook',type:'Brig',trait:'Gunner',bearing:'NNE',coin:39,wood:18,face:8},
  {name:'Cinder Sound',faction:'Cinder brotherhood',chief:'Ivo Husk',ship:'Ember Wake',type:'Brig',trait:'Boarder',bearing:'ESE',coin:48,wood:22,face:9},
  {name:'The Iron Gate',faction:'Crown blockade',chief:'Admiral Wren',ship:'Crown of Nails',type:'Frigate',trait:'Fearless',bearing:'NE',coin:90,wood:40,face:11},
];
const pilots=['Oona Reed','Linn Tern','Sable Rusk','Hester Loam'];
const channels=['Shoals shelter shallow-draft cutters.','Rock teeth reward a hand on the helm.','Ash fog makes scouting especially valuable.','Open water favors a line of heavy guns.'];
const jobs = {
  repair:['Caulk & repair',2,4], guns:['Refit guns',13,4], armor:['Reinforce hull',8,9], supply:['Muster & rearm',5,0],
  build:['Lay a keel',0,0], yard:['Expand dockyard',32,19], recruit:['Hire an officer',8,0],
  train:['Train attribute',2,0], recon:['Scout waters',1,0], raid:['Join expedition',0,0], defend:['Stand guard',0,0],
  trade:['Run the ferry',0,0], timber:['Salvage timber',0,0],
};
const roles = ['Skipper','Lookout','Helm','Guns','Marines'];
function campaign(seed=1731, captainName, shipName) {
  const s={seed:seed>>>0,serial:0,month:1,coin:35,wood:17,yard:1,fort:3,people:[],ships:[],cargo:[0],orders:{},
    lead:0,target:0,load:'passage',wind:0,rivals:waters.map((_,i)=>({power:i*3,losses:0,intel:0,damage:0,seized:false})),alarm:7,attacker:1,blockade:36,
    status:'playing',battles:[],history:[],wins:0};
  const boat=newShip(s,'Cutter',cleanName(shipName,'Wick Finch')); boat.hp=46;boat.crew=19;boat.ammo=7;s.ships.push(boat);
  s.people.push(officer(s,cleanName(captainName,'Kit Rook'),'Lookout',[39,36,49,24,48,76],0),
    officer(s,'Ada Flint','Helmsman',[29,30,34,58,25,54],1),
    officer(s,'Bram Kettle','Gunner',[27,54,22,27,23,39],2));
  s.captain=s.people[0].id;s.lead=s.captain;
  s.people[0].loyalty=null;
  s.orders[s.captain]={job:'recruit'};
  s.orders[s.people[1].id]={job:'repair',ship:boat.id};
  s.orders[s.people[2].id]={job:'recon',target:0};
  return s;
}
const commandLimit = p=>1+Math.floor((p?.leadership||0)/30);
const engineering = p=>p.engineering+(p.trait==='Shipwright'?20:0);
const hireChance = p=>clamp(.46+p.charisma*.006+(p.trait==='Scout'?.12:0),.3,.97);
const readyForGate = s=>s.rivals[1].seized && s.rivals[2].seized;
function gift(s,i,pid) {
  const p=s.people.find(x=>x.id===pid);
  if(!p || !Number.isInteger(i) || i<0 || i>=s.cargo.length || s.status!=='playing') return;
  const [name,attr,amount]=treasureTypes[s.cargo[i]];
  if(attr==='loyalty' && p.id===s.captain) return;
  s.cargo.splice(i,1);
  p[attr]=clamp(p[attr]+amount,0,99);
  if(p.id!==s.captain) p.loyalty=clamp(p.loyalty+(attr==='loyalty'?5:10),0,99);
  return name+' entrusted to '+p.name+'.';
}
function orderCost(s,o,p) {
  if(p?.id===s.captain && o.job==='train' && o.attr==='loyalty') return [0,0];
  if(o.job==='build') return hulls[o.type||'Cutter'].cost;
  return (jobs[o.job]||jobs.defend).slice(1);
}
function setOrder(s,id,order) {
  const person=s.people.find(p=>p.id===Number(id));
  if(!person || person.hurt || s.status!=='playing' || !jobs[order.job]) return;
  if(person.id===s.captain && order.job==='train' && order.attr==='loyalty') return;
  s.orders[id]={...order};
  if(order.job==='raid' && order.role==='Skipper') {
    for(const [key,other] of Object.entries(s.orders)) {
      if(key!==String(id) && other.job==='raid' && other.ship===order.ship && other.role==='Skipper') other.role='Marines';
    }
  }
}
function recommendRaid(s) {
  const available=s.people.filter(p=>!p.hurt);
  const ships=s.ships.filter(b=>b.hp>0 && b.ammo>0 && b.crew>0).sort((a,b)=>b.hp*b.guns-a.hp*a.guns);
  for(const p of available) if(s.orders[p.id]?.job==='raid') s.orders[p.id]={job:'defend'};
  const lead=best(available,p=>p.leadership-(p.id===s.captain?0:.15*Math.max(0,49-p.loyalty)));
  if(!lead || !ships.length) return;
  s.lead=lead.id;
  const remaining=available.filter(p=>p!==lead);
  let assigned=0;
  for(const b of ships.slice(0,commandLimit(lead))) {
    const p=assigned===0?lead:best(remaining,p=>p.leadership);
    if(!p) break;
    setOrder(s,p.id,{job:'raid',ship:b.id,role:'Skipper'});assigned++;
    if(p!==lead) remaining.splice(remaining.indexOf(p),1);
  }
  const support=best(remaining,p=>['Gunner','Loader','Helmsman','Boarder'].includes(p.trait)?100+p.combat:p.combat);
  if(support) setOrder(s,support.id,{job:'raid',ship:ships[0].id,role:support.trait==='Helmsman'?'Helm':['Gunner','Loader'].includes(support.trait)?'Guns':'Marines'});
}
globalThis.WickCompany=Object.freeze({attributes,clamp,sum,best,roll,integer,specialties,hulls,fittingLimits,loads,newShip,renameShip,escapeText,officer,recruit,treasureTypes,waters,pilots,channels,jobs,roles,campaign,commandLimit,engineering,hireChance,readyForGate,gift,orderCost,setOrder,recommendRaid});
}
