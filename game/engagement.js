{
const {best,clamp,commandLimit,hulls,integer,roll,sum,waters}=globalThis.WickCompany;

const winds = ['Following wind','Crosswind','Heavy swell','Still water'];
const windAdvice=['Nimble hulls turn faster downwind.','Crosswind rewards a trained helm and disrupts gun aim.','Heavy swell reduces accuracy and keeps boarders apart.','Still water steadies guns and lets boarding parties close.'];
function enemyFleet(s,index,defense=false) {
  const r=s.rivals[index],w=waters[index];
  const count=index===3?3:index===2 || (index===1 && r.power>24)?2:1;
  return Array.from({length:count},(_,i)=>{
    const type=i===0?w.type:index===3 && i===1?'Brig':'Cutter';
    const b=hulls[type],weathered=index===0?.46:index===1?.77:index===2?.78:.92;
    const max=Math.round(b.max*weathered)+Math.min(25,Math.floor(r.power/2));
    const strength=defense && index!==3?.73:1;
    const scars=i===0?Math.min(Math.round(max*.38),r.damage||0):0;
    const ship={id:-i-1,type,name:i===0?w.ship:['','Red Wick','Stern Bell'][i],max,hp:Math.max(1,Math.ceil(max*strength)-scars),
      guns:Math.round((b.guns*weathered+Math.min(9,r.power*.13))*strength),armor:Math.max(0,b.armor-1),
      handling:b.handling,ammo:7+i,crew:Math.ceil(b.capacity*weathered*strength),capacity:b.capacity};
    const base=20+index*10+Math.min(15,Math.floor(r.power/4));
    const p={id:-10-i,name:i===0?w.chief:i===1?'Red Noll':'Stern Ree',trait:i===0?w.trait:'Lookout',leadership:base+4,
      combat:base+8,engineering:base,intelligence:base,charisma:base,loyalty:54+index*5,face:w.face};
    return crewShip(ship,[{p,role:'Skipper'}]);
  });
}
function crewShip(ship,stations) {
  const skipper=stations.find(x=>x.role==='Skipper')?.p || best(stations.map(x=>x.p),p=>p.leadership);
  return {ship,stations,skipper,away:false,nerve:100};
}
const at = (unit,trait,station)=>unit.stations.find(({p,role})=>p.trait===trait && (!station || role===station || role==='Skipper'))?.p;
const station = (unit,role)=>unit.stations.find(x=>x.role===role)?.p || unit.skipper;
const live = side=>side.filter(u=>!u.away && u.ship.hp>0 && u.ship.crew>0);
const impression = u=>({...u.ship,away:u.away,officer:u.skipper.name,face:u.skipper.face,
  stations:u.stations.map(({role,p})=>({role,name:p.name}))});
function expedition(s,job='raid') {
  const officers=s.people.filter(p=>!p.hurt && s.orders[p.id]?.job===job);
  const boats=s.ships.filter(b=>job==='raid' || !s.people.some(p=>s.orders[p.id]?.job==='raid' && s.orders[p.id].ship===b.id));
  const grouped=new Map();
  for(const p of officers) {
    const o=s.orders[p.id];
    const b=boats.find(x=>x.id===o.ship) || (job==='defend'?boats[0]:null);
    if(!b) continue;
    if(!grouped.has(b)) grouped.set(b,[]);
    grouped.get(b).push({p,role:o.role || (grouped.get(b).length?'Guns':'Skipper')});
  }
  return [...grouped].map(([ship,stations])=>crewShip(ship,stations));
}
function prospects(s,index) {
  const fleet=expedition(s),enemy=enemyFleet(s,index);
  const command=commandWatch(s,fleet);
  const estimate = (units,friendly)=>sum(units,u=>{
    const readiness=(.4+.6*u.ship.crew/u.ship.capacity)*Math.min(1,u.ship.ammo/5);
    const gunnery=1+(at(u,'Gunner','Guns')?.16:0)+(at(u,'Helmsman','Helm')?.11:0)+(at(u,'Loader','Guns')?.18:0);
    const cohesion=friendly?(1-refusal(command,u))*(u.skipper.id===s.captain?1:.72+u.skipper.loyalty*.003):1;
    return Math.sqrt(u.ship.hp)*(u.ship.guns+u.ship.armor)*readiness*gunnery*cohesion;
  });
  const ratio=estimate(fleet,true)/estimate(enemy,false)*(1+s.rivals[index].intel*.035);
  return !fleet.length?'No ship ordered out':ratio<.65?'Outgunned':ratio<1.05?'Long odds':ratio<1.5?'Contested':'Favorable';
}
function commandWatch(s,allies) {
  const lead=allies.flatMap(u=>u.stations.map(x=>x.p)).find(p=>p.id===s.lead) || best(allies.map(u=>u.skipper),p=>p.leadership);
  return {lead,captain:s.captain,flagship:allies.find(u=>u.stations.some(x=>x.p===lead)),overload:Math.max(0,allies.length-commandLimit(lead))};
}
function refusal(command,u) {
  return u===command.flagship || u.skipper.id===command.captain?0:clamp(command.overload*.21+(42-u.skipper.loyalty)*.009,0,.8);
}
function fight(s,allies,index,defense=false) {
  const enemy=enemyFleet(s,index,defense),all=[...allies,...enemy];
  const history={name:waters[index].name,defense,month:s.month,wind:s.wind,initial:all.map(impression),events:[],wrecks:[],lostPrizes:[],injured:[],dead:[]};
  const log=(kind,text,from=null,to=null,extra={})=>history.events.push({kind,text,from:from?.ship.id,to:to?.ship.id,
    units:all.map(u=>({id:u.ship.id,hp:u.ship.hp,crew:u.ship.crew,ammo:u.ship.ammo,away:u.away})),...extra});
  const command=commandWatch(s,allies),{lead,overload}=command;
  const rig=defense?'passage':s.load;
  const sight=side=>Math.max(0,...side.map(u=>station(u,'Lookout').intelligence+(at(u,'Lookout','Lookout')?18:0)))+integer(s,0,28);
  const initiative=sight(allies)+s.rivals[index].intel*(index===2?20:13)+(rig==='chase'?12:rig==='prize'?-7:0)>=sight(enemy)+(index===2?10:0);
  const scout=best(allies,u=>station(u,'Lookout').intelligence+(at(u,'Lookout','Lookout')?18:0));
  log('sight',initiative?(scout?station(scout,'Lookout').name:'Shore watch')+' reads the sails first. Free opening volley.':enemy[0].skipper.name+' catches the weather gauge. Enemy fires first.');
  for(const u of allies) {
    const resolve=u.skipper.id===s.captain?78:44+u.skipper.loyalty*.42-overload*13;
    u.nerve=resolve+(lead?.leadership||0)*.27+(at(u,'Fearless')?20:0);
    if(u!==command.flagship && roll(s)<refusal(command,u)) {
      u.away=true;log('retreat',u.skipper.name+' breaks formation and refuses the signal.',u);
    }
  }
  const broadside=(u,v)=>{
    if(u.ship.ammo<=0) {log('dry',u.ship.name+' has no powder for this exchange.',u);return;}
    u.ship.ammo--;
    const gunner=at(u,'Gunner','Guns'), loader=at(u,'Loader','Guns'),helm=at(v,'Helmsman','Helm');
    const loadDrag=v.ship.id>0?(rig==='prize'?-6:rig==='chase'?8:0):0;
    const channel=index===0 && v.ship.type==='Cutter'?4:index===1 && v.stations.some(x=>x.role==='Helm')?8:0;
    const evasion=v.ship.handling+(helm?17:0)+loadDrag+channel+(s.wind===0?v.ship.handling*.3:s.wind===1?station(v,'Helm').intelligence*.17:0);
    const trim=u.ship.id>0 && rig==='prize'?-.05:0;
    const chance=clamp(.78+(station(u,'Guns').engineering*.16+(gunner?16:0)-evasion)*.008+trim+(s.wind===2?-.08:s.wind===3?.045:0),.23,.95);
    if(roll(s)>chance) { log('miss',helm?helm.name+' swings clear of the shot.':u.ship.name+' fires wide across the wake.',u,v);return; }
    const critical=roll(s)<.12;
    const damage=Math.max(1,Math.round(u.ship.guns*(.72+roll(s)*.5)*(.55+.45*u.ship.crew/u.ship.capacity)*(loader?1.24:1)*(critical?1.6:1)-v.ship.armor));
    v.ship.hp=Math.max(0,v.ship.hp-damage);
    const lost=Math.min(v.ship.crew,integer(s,0,Math.ceil(damage/8)));
    v.ship.crew-=lost;v.nerve-=damage/v.ship.max*42+lost*1.1;
    const by=gunner?.name || loader?.name || station(u,'Guns').name;
    log('hit',by+(critical?' lands a raking shot on ':' hits ')+v.ship.name+' for '+damage+' hull.',u,v,{damage,critical});
    if(v.ship.hp===0) {
      history.wrecks.push(v.ship.id);log('sink',v.ship.name+' goes under with its guns.',u,v);
      for(const other of (v.ship.id<0?enemy:allies)) other.nerve-=14;
    } else if(!v.ship.crew || (v.ship.hp/v.ship.max<.24 && v.nerve<46 && roll(s)<.32)) {
      v.away=true;v.struck=true;log('surrender',v.ship.name+' lowers its colors under fire.',u,v);
    }
  };
  const volley=(side,against)=>{
    for(const u of live(side)) {
      const targets=live(against);
      if(targets.length) broadside(u,targets[integer(s,0,targets.length-1)]);
    }
  };
  const board=(u,v)=>{
    const hand=at(u,'Boarder','Marines') || station(u,'Marines'),guard=station(v,'Marines');
    const edge=hand.combat+(at(u,'Boarder','Marines')?18:0)+u.ship.crew+integer(s,0,32)-guard.combat-v.ship.crew;
    let duel=0;
    if(roll(s)<.37) {
      const a=at(u,'Duelist')||hand,b=at(v,'Duelist')||guard;
      duel=a.combat+(a.trait==='Duelist'?24:0)+integer(s,0,35)>b.combat+(b.trait==='Duelist'?24:0)+integer(s,0,35)?1:-1;
      const victor=duel>0?a:b;if(victor.id>0) victor.duels=(victor.duels||0)+1;
      log('duel',(duel>0?a.name:b.name)+' wins a duel at the rail.',u,v);
      const hurt=duel>0?b:a;
      if(hurt.id>0) history.injured.push(hurt.id);
    }
    const winner=edge+duel*18>=15?u:v,loser=winner===u?v:u;
    loser.ship.crew=Math.max(0,loser.ship.crew-integer(s,2,6));loser.nerve-=19;
    log('board',(winner===u?hand:guard).name+' carries the rail. '+loser.ship.name+' loses hands.',winner,loser);
    if(loser.ship.crew===0 || (loser.ship.id<0 && loser.nerve<48 && roll(s)<.46)) {
      loser.away=true;loser.struck=true;log('surrender',loser.ship.name+' strikes its colors.',winner,loser);
    }
  };
  if(live(allies).length) volley(initiative?allies:enemy,initiative?enemy:allies);
  for(let round=1;round<=7 && live(allies).length && live(enemy).length;round++) {
    const order=(round%2===0)===initiative?[allies,enemy]:[enemy,allies];
    for(const side of order) {
      const against=side===allies?enemy:allies;
      volley(side,against);
      const attacker=live(side)[0],victim=live(against)[0];
      if(attacker && victim && (roll(s)<[.20,.18,.10,.34][s.wind] || (!attacker.ship.ammo && s.wind!==2))) board(attacker,victim);
      for(const u of live(against)) {
        if(u.nerve<48 && roll(s)<clamp((53-u.nerve)*.014,0,.79)) {
          u.away=true;log('retreat',u.skipper.name+' cuts loose to save what remains.',u);
        }
      }
    }
  }
  history.won=live(allies).length>0 && live(enemy).length===0;
  history.capture=history.won?enemy.find(u=>u.struck && u.ship.hp>0)?.ship || null:null;
  history.lostPrizes=allies.filter(u=>u.struck && !history.won).map(u=>u.ship.id);
  history.recouped=allies.filter(u=>u.struck && history.won).map(u=>u.ship.id);
  history.enemyDamage=Math.max(0,history.initial.find(b=>b.id===-1).hp-enemy[0].ship.hp);
  for(const u of allies) for(const {p} of u.stations) {
    p.sorties=(p.sorties||0)+1;
    if(history.lostPrizes.includes(u.ship.id)) history.injured.push(p.id);
    else if(!u.ship.hp) {
      if(p.id!==s.captain && roll(s)<.26) history.dead.push(p.id);
      else history.injured.push(p.id);
    }
    if(p.id!==s.captain) p.loyalty=clamp(p.loyalty+(history.won?2:-4),1,99);
    p.combat=clamp(p.combat+(roll(s)<.45?1:0),1,99);
  }
  log('end',history.won?'The water is yours. Haul the prizes aboard.':'The expedition falls back. The enemy holds the water.');
  return history;
}
globalThis.WickEngagement=Object.freeze({winds,windAdvice,enemyFleet,crewShip,expedition,prospects,fight});
}
