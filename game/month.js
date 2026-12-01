{
const {attributes,clamp,engineering,fittingLimits,hulls,hireChance,integer,newShip,orderCost,pilots,readyForGate,recruit,roll,treasureTypes,waters}=globalThis.WickCompany;
const {expedition,fight}=globalThis.WickEngagement;

function fund(s,cost) {
  if(s.coin<cost[0] || s.wood<cost[1]) return false;
  s.coin-=cost[0];s.wood-=cost[1];return true;
}
function recover(s,battle,lines) {
  for(const id of battle.lostPrizes) lines.push(s.ships.find(b=>b.id===id).name+' was taken as a prize. Its officers escaped ashore and need a month to recover.');
  for(const id of battle.recouped) lines.push('The fleet retook '+s.ships.find(b=>b.id===id).name+' after its crew struck colors.');
  s.ships=s.ships.filter(b=>b.hp>0 && !battle.lostPrizes.includes(b.id));
  for(const id of new Set(battle.injured)) {
    const p=s.people.find(x=>x.id===id);
    if(p && !battle.dead.includes(id)) {p.hurt=2;lines.push(p.name+' is in the infirmary next month.');}
  }
  s.people=s.people.filter(p=>{
    if(!battle.dead.includes(p.id)) return true;
    lines.push(p.name+' was lost at sea.');return false;
  });
}
function raid(s,lines) {
  const fleet=expedition(s);
  if(!fleet.length) return;
  if(s.target===3 && !readyForGate(s)) {lines.push('The Crown channel is uncharted. Take both rival seals first.');return;}
  const toll=2*fleet.length;
  if(!fund(s,[toll,0])) {lines.push('The fleet could not buy provisions for departure.');return;}
  const i=s.target,r=s.rivals[i],w=waters[i],battle=fight(s,fleet,i);
  s.battles.push(battle);recover(s,battle,lines);
  if(!battle.won) {
    r.damage=(r.damage||0)+battle.enemyDamage;
    lines.push('Repulsed at '+w.name+'. Surviving ships return with their damage.');
    if(battle.enemyDamage>4) lines.push(w.ship+' is limping home. Strike again before the dock crews finish repairs.');
    return;
  }
  s.wins++;
  const factor=Math.max(.32,1-r.losses*.14)*(s.load==='prize'?1.3:s.load==='chase'?.8:1);
  const coin=Math.round(w.coin*factor)+integer(s,0,6),wood=Math.round(w.wood*factor);
  s.coin+=coin;s.wood+=wood;r.losses++;r.power=Math.max(1,r.power-5);
  lines.push(w.name+' prize: +'+coin+' coin, +'+wood+' timber.');
  if(i>0 || roll(s)<.55) {
    const loot=i===0?integer(s,0,2):integer(s,0,5);s.cargo.push(loot);
    lines.push('Brought home '+treasureTypes[loot][0]+'. Give it to an officer at the Mess.');
  }
  if(battle.capture) {
    const prize={...battle.capture,id:++s.serial,name:'Prize '+battle.capture.name,crew:Math.max(3,battle.capture.crew)};
    s.ships.push(prize);lines.push(prize.name+' joins the fleet in its surviving condition.');
  }
  if((i===1 || i===2) && !r.seized) {
    r.seized=true;lines.push('Took the '+w.faction+' seal. Their pilot offers a berth.');
    const pilot=recruit(s,60+i*10);pilot.name=pilots[i];pilot.loyalty=36;pilot.trait=i===1?'Duelist':'Fearless';
    s.people.push(pilot);lines.push(pilot.name+' signs on from the captured convoy.');
  }
  if(i===3) {s.status='victory';lines.push('The Crown blockade breaks. Every lamp along Wickwater burns free.');}
}
function domestic(s,p,o,lines) {
  const b=s.ships.find(x=>x.id===o.ship) || (!o.ship?s.ships[0]:null);
  const eng=engineering(p);
  const limit=b?fittingLimits(s,b):null;
  const tell=t=>lines.push(p.name+' · '+t);
  if(o.job==='train' && o.attr==='loyalty' && p.id===s.captain) return tell('The captain needs no loyalty training. Coin kept.');
  if(['repair','guns','armor','supply'].includes(o.job) && !b) return tell('No ship available for the work.');
  if(o.job==='build' && (s.yard<hulls[o.type||'Cutter'].level || s.ships.length>=s.yard+2)) return tell('The slip is too small or the berths are full.');
  if(o.job==='yard' && s.yard===3) return tell('The yard has all three slips.');
  if(o.job==='repair' && b.hp===b.max) return tell(b.name+' is already sound. Materials kept.');
  if((o.job==='guns' && b.guns>=limit.guns) || (o.job==='armor' && b.max>=limit.max && b.armor>=limit.armor)) return tell('No space for another fitting. Materials kept.');
  if(o.job==='supply' && b.ammo>=14 && b.crew===b.capacity) return tell('Magazines and bunks are full. Coin kept.');
  if(!fund(s,orderCost(s,o))) return tell('Stores ran short. Order deferred.');
  switch(o.job) {
    case 'repair': {
      const amount=Math.min(b.max-b.hp,12+Math.round(eng*.45));b.hp+=amount;p.patched=(p.patched||0)+amount;
      tell('Patched '+b.name+' for +'+amount+' hull.');break;
    }
    case 'guns': {const n=Math.min(limit.guns-b.guns,3+Math.floor(eng/17));b.guns+=n;tell(b.name+' gains '+n+' gun power.');break;}
    case 'armor': {const n=Math.max(0,Math.min(limit.max-b.max,9+Math.floor(eng/5)));const armor=Math.max(0,Math.min(2,limit.armor-b.armor));b.max+=n;b.hp+=Math.ceil(n/2);b.armor+=armor;tell(b.name+' gains '+n+' max hull and '+armor+' armor.');break;}
    case 'supply': b.ammo=Math.min(14,b.ammo+7);b.crew=Math.min(b.capacity,b.crew+8+Math.floor(p.charisma/10));tell('Mustered '+b.crew+'/'+b.capacity+' hands and '+b.ammo+' powder on '+b.name+'.');break;
    case 'build': {
      const ship=newShip(s,o.type||'Cutter',o.name);ship.hp=Math.round(ship.max*(.7+Math.min(eng,100)*.003));s.ships.push(ship);
      tell('Launched '+ship.name+', a '+ship.type.toLowerCase()+' with '+ship.hp+' hull.');break;
    }
    case 'yard': s.yard++;s.fort=Math.min(5,s.fort+1);tell('Raised the yard to tier '+s.yard+'. Larger hulls and richer ferry traffic.');break;
    case 'trade': {const n=6+s.yard+Math.floor(p.charisma/9);s.coin+=n;tell('Ferry brought '+n+' coin.');break;}
    case 'timber': {const n=5+Math.floor(eng/9);s.wood+=n;tell('Salvaged '+n+' timber.');break;}
    case 'recruit':
      if(roll(s)<hireChance(p)) {
        const hand=recruit(s,p.charisma+(p.trait==='Scout'?24:0));s.people.push(hand);tell('Signed '+hand.name+', '+hand.trait.toLowerCase()+', at '+hand.loyalty+' loyalty.');
      } else tell('No one took the oath this fair.');
      p.charisma=Math.min(99,p.charisma+1);break;
    case 'train': {
      const attr=attributes.includes(o.attr)?o.attr:'leadership';
      const gain=Math.max(1,Math.round((105-p[attr])*(.065+p.leadership*.00065))+integer(s,0,2));
      const old=p[attr];p[attr]=Math.min(99,p[attr]+gain);tell(attr+' '+old+' → '+p[attr]+'.');break;
    }
    case 'recon': {
      const i=o.target??s.target;const gain=p.intelligence>=45 || p.trait==='Lookout'?3:2;
      s.rivals[i].intel=Math.min(5,s.rivals[i].intel+gain);
      tell('Sounded '+waters[i].name+'. Intel '+s.rivals[i].intel+'/5 boosts first sight.');break;
    }
    case 'defend': tell('Manned the harbor chain.');break;
  }
  if(['repair','armor','guns','build','yard'].includes(o.job) && roll(s)<.45) p.engineering=Math.min(99,p.engineering+1);
}
function defendPort(s,lines) {
  const final=s.month===(s.blockade||36),guards=expedition(s,'defend'),index=final?3:s.attacker;
  let held=false;
  if(guards.length) {
    const battle=fight(s,guards,index,true);s.battles.push(battle);recover(s,battle,lines);held=battle.won;
  }
  if(final) {
    s.status=held?'victory':'defeat';
    if(!held) s.fort=0;
    lines.push(held?'The harbor watch broke the Crown’s final blockade. Wickwater remains a free port.':'The Crown laid its blockships across the channel. The free port fell.');
    return;
  }
  if(held) {s.coin+=14;lines.push('The guard drove off the attack. Salvage +14 coin.');}
  else {
    const damage=1+(s.month>=16?1:0);s.fort-=damage;s.coin=Math.floor(s.coin*.73);s.wood=Math.floor(s.wood*.8);
    lines.push('The raiders burned the stores. Harbor integrity −'+damage+'; 27% coin and 20% timber lost.');
    if(s.fort<=0) {s.status='defeat';lines.push('The harbor chain parts. Wickwater has fallen.');}
  }
  s.alarm=Math.min(s.blockade||36,s.month+Math.max(4,7-Math.floor(s.month/9)));
  s.attacker=s.alarm===(s.blockade||36)?3:s.attacker===1?2:1;
}
function endMonth(s) {
  if(s.status!=='playing') return;
  const start={coin:s.coin,wood:s.wood},lines=[];
  const oldShips=new Map(s.ships.map(b=>[b.id,{...b}]));
  s.battles=[];
  for(const p of [...s.people]) {
    if(p.hurt) {lines.push(p.name+' spent the month recovering.');continue;}
    const o=s.orders[p.id]||{job:'defend'};
    if(p.id!==s.captain && p.loyalty<49 && roll(s)<(49-p.loyalty)*.0055) {
      lines.push(p.name+' refused the order at '+p.loyalty+' loyalty.');
      s.orders[p.id]={job:'rest'};
      if(p.loyalty<25 && roll(s)<.45) {s.people=s.people.filter(x=>x!==p);lines.push(p.name+' deserted.');}
      continue;
    }
    if(!s.orders[p.id]) s.orders[p.id]=o;
    if(o.job!=='raid') domestic(s,p,o,lines);
  }
  const shoreCount=lines.length;
  raid(s,lines);
  if(s.status==='playing' && s.month===s.alarm) defendPort(s,lines);
  const income=8+3*s.yard,upkeep=s.people.length+Math.max(0,s.ships.length-1)*2;
  s.coin+=income-upkeep;s.wood+=3+s.yard;
  if(s.coin<0) {
    for(const p of s.people) if(p.id!==s.captain) p.loyalty=Math.max(1,p.loyalty-6);
    s.coin=0;lines.push('Unpaid wages. Sworn officers lose 6 loyalty.');
  }
  for(const p of s.people) {
    if(p.hurt) p.hurt--;
    if(p.id!==s.captain && s.month%3===0) p.loyalty=Math.max(5,p.loyalty-2);
  }
  for(const [i,r] of s.rivals.entries()) {
    const old=r.power,repairs=3+i;
    r.power+=integer(s,0,i+1);r.intel=Math.max(0,r.intel-1);
    r.damage=Math.max(0,(r.damage||0)-repairs);
    if(i===1 && old<=24 && r.power>24) lines.push('Mara Vetch bought an armed escort. Two sail now patrol Gull Narrows.');
    else if(r.intel && Math.floor(old/8)!==Math.floor(r.power/8)) lines.push('Your pilot reports fresh guns aboard '+waters[i].ship+'.');
  }
  const progress=s.rivals[2].power;
  lines.push('Cinder patrol strength '+progress+'. '+waters[s.attacker].faction+' sails on Wickwater in month '+s.alarm+'.');
  const fleetStart=lines.length;
  for(const [id,b] of oldShips) {
    const next=s.ships.find(x=>x.id===id);
    if(!next || next.hp!==b.hp || next.ammo!==b.ammo || next.crew!==b.crew)
      lines.push(b.name+' · '+(next?'hull '+b.hp+' → '+next.hp+', powder '+b.ammo+' → '+next.ammo+', hands '+b.crew+' → '+next.crew:'lost with all fittings.'));
  }
  const report={month:s.month,lines,shoreCount,fleetStart,coin:s.coin-start.coin,wood:s.wood-start.wood,income,upkeep};
  s.history.unshift(report);s.history=s.history.slice(0,36);
  s.month++;s.wind=integer(s,0,3);
  const boat=s.ships[0];
  for(const p of s.people) {
    s.orders[p.id]={job:'defend',ship:boat?.id};
  }
  if(!s.ships.length && s.coin<30) lines.push('The slip is empty. Ferry work and salvage can finance a new cutter.');
  return report;
}
globalThis.WickMonth=Object.freeze({endMonth});
}
