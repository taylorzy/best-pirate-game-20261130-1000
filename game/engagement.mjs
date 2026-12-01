import {best,clamp,commandLimit,hulls,integer,roll,sum,waters} from './company.mjs';

export const winds = ['Following wind','Crosswind','Heavy swell','Still water'];
export function enemyFleet(s,index,defense=false) {
  const r=s.rivals[index],w=waters[index];
  const count=index===3?3:index===2 || (index===1 && r.power>24)?2:1;
  return Array.from({length:count},(_,i)=>{
    const type=i===0?w.type:index===3 && i===1?'Brig':'Cutter';
    const b=hulls[type],weathered=index===0?.46:index===1?.77:index===2?.78:.92;
    const max=Math.round(b.max*weathered)+Math.min(25,Math.floor(r.power/2));
    const strength=defense?.73:1;
    const ship={id:-i-1,type,name:i===0?w.ship:['','Red Wick','Stern Bell'][i],max,hp:Math.ceil(max*strength),
      guns:Math.round((b.guns*weathered+Math.min(9,r.power*.13))*strength),armor:Math.max(0,b.armor-1),
      handling:b.handling,ammo:7+i,crew:Math.ceil(b.capacity*weathered*strength),capacity:b.capacity};
    const base=20+index*10+Math.min(15,Math.floor(r.power/4));
    const p={id:-10-i,name:i===0?w.chief:i===1?'Red Noll':'Stern Ree',trait:i===0?w.trait:'Lookout',leadership:base+4,
      combat:base+8,engineering:base,intelligence:base,charisma:base,loyalty:54+index*5,face:w.face};
    return crewShip(ship,[{p,role:'Skipper'}]);
  });
}
export function crewShip(ship,stations) {
  const skipper=stations.find(x=>x.role==='Skipper')?.p || best(stations.map(x=>x.p),p=>p.leadership);
  return {ship,stations,skipper,away:false,nerve:100};
}
const at = (unit,trait,station)=>unit.stations.find(({p,role})=>p.trait===trait && (!station || role===station || role==='Skipper'))?.p;
const station = (unit,role)=>unit.stations.find(x=>x.role===role)?.p || unit.skipper;
const live = side=>side.filter(u=>!u.away && u.ship.hp>0 && u.ship.crew>0);
const impression = u=>({...u.ship,away:u.away,officer:u.skipper.name});
export function expedition(s,job='raid') {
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
export function prospects(s,index) {
  const fleet=expedition(s),enemy=enemyFleet(s,index);
  const estimate = units=>sum(units,u=>Math.sqrt(u.ship.hp)*u.ship.guns*(u.ship.ammo?1:.2)*(.55+.45*u.ship.crew/u.ship.capacity));
  const ratio=estimate(fleet)/estimate(enemy);
  return !fleet.length?'No ship ordered out':ratio<.65?'Outgunned':ratio<1.05?'Long odds':ratio<1.5?'Contested':'Favorable';
}
export function fight(s,allies,index,defense=false) {
  const enemy=enemyFleet(s,index,defense),all=[...allies,...enemy];
  const history={name:waters[index].name,defense,month:s.month,wind:s.wind,initial:all.map(impression),events:[],wrecks:[],injured:[],dead:[]};
  const log=(kind,text,from=null,to=null,extra={})=>history.events.push({kind,text,from:from?.ship.id,to:to?.ship.id,
    units:all.map(u=>({id:u.ship.id,hp:u.ship.hp,crew:u.ship.crew,ammo:u.ship.ammo,away:u.away})),...extra});
  const lead=allies.flatMap(u=>u.stations.map(x=>x.p)).find(p=>p.id===s.lead) || best(allies.map(u=>u.skipper),p=>p.leadership);
  const sight=side=>Math.max(0,...side.map(u=>station(u,'Lookout').intelligence+(at(u,'Lookout','Lookout')?18:0)))+integer(s,0,28);
  const initiative=sight(allies)+s.rivals[index].intel*13>=sight(enemy);
  const scout=best(allies,u=>station(u,'Lookout').intelligence+(at(u,'Lookout','Lookout')?18:0));
  log('sight',initiative?(scout?station(scout,'Lookout').name:'Shore watch')+' reads the sails first. Free opening volley.':enemy[0].skipper.name+' catches the weather gauge. Enemy fires first.');
  const overload=Math.max(0,allies.length-commandLimit(lead));
  for(const [i,u] of allies.entries()) {
    u.nerve=44+u.skipper.loyalty*.42+(lead?.leadership||0)*.27+(at(u,'Fearless')?20:0)-overload*13;
    if(i>0 && roll(s)<clamp(overload*.21+(42-u.skipper.loyalty)*.009,0,.8)) {
      u.away=true;log('retreat',u.skipper.name+' breaks formation and refuses the signal.',u);
    }
  }
  const broadside=(u,v)=>{
    if(u.ship.ammo<=0) {log('dry',u.ship.name+' has no powder for this exchange.',u);return;}
    u.ship.ammo--;
    const gunner=at(u,'Gunner','Guns'), loader=at(u,'Loader','Guns'),helm=at(v,'Helmsman','Helm');
    const evasion=v.ship.handling+(helm?17:0)+(s.wind===0?v.ship.handling*.3:0);
    const chance=clamp(.78+(station(u,'Guns').engineering*.16+(gunner?16:0)-evasion)*.008+(s.wind===2?-.08:0),.23,.95);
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
      if(attacker && victim && (roll(s)<.22 || (!attacker.ship.ammo && s.wind!==2))) board(attacker,victim);
      for(const u of live(against)) {
        if(u.nerve<48 && roll(s)<clamp((53-u.nerve)*.014,0,.79)) {
          u.away=true;log('retreat',u.skipper.name+' cuts loose to save what remains.',u);
        }
      }
    }
  }
  history.won=live(allies).length>0 && live(enemy).length===0;
  history.capture=history.won?enemy.find(u=>u.struck && u.ship.hp>0)?.ship || null:null;
  for(const u of allies) for(const {p} of u.stations) {
    if(!u.ship.hp) {
      if(p.id!==s.captain && roll(s)<.26) history.dead.push(p.id);
      else history.injured.push(p.id);
    }
    p.loyalty=clamp(p.loyalty+(history.won?2:-4),1,99);
    p.combat=clamp(p.combat+(roll(s)<.45?1:0),1,99);
  }
  log('end',history.won?'The water is yours. Haul the prizes aboard.':'The expedition falls back. The enemy holds the water.');
  return history;
}
