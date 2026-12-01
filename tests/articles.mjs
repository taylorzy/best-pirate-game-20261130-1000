import assert from 'node:assert/strict';
import {campaign, gift, newShip, recommendRaid, setOrder} from '../game/company.mjs';
import {expedition, fight, prospects} from '../game/engagement.mjs';
import {endMonth} from '../game/month.mjs';
const {renameShip}=globalThis.WickCompany;
const person='Mía  海 & «Vale»', hull='Le <Héron> “潮”';
const s=campaign(1,person,hull), captain=s.people[0], cutter=s.ships[0];
assert.equal(captain.name,person);
assert.equal(cutter.name,hull);
assert.equal(campaign(1,' ',' ').people[0].name,'Kit Rook');
assert.equal(campaign(1,' ',' ').ships[0].name,'Wick Finch');
assert.equal(campaign(1,'  Mía  海  ').people[0].name,'  Mía  海  ');
s.cargo=[0,1,0];
assert.equal(gift(s,0,captain.id),undefined);
assert.deepEqual(s.cargo,[0,1,0]);
const intellect=captain.intelligence;
assert(gift(s,1,captain.id));
assert.equal(captain.intelligence,intellect+9);
assert.equal(captain.loyalty,null);
const mate=s.people[1], startingLoyalty=mate.loyalty;
assert(gift(s,0,mate.id));
assert.equal(mate.loyalty,startingLoyalty+20);
s.coin=s.wood=150;
setOrder(s,captain.id,{job:'build',type:'Cutter',name:hull});
endMonth(s);
const launch=s.ships[1],ids=s.ships.map(b=>b.id);
assert.equal(launch.name,hull);
assert.notEqual(launch.id,cutter.id);
const launchRecord=JSON.stringify(s.history[0]);
assert(launchRecord.includes('Launched '+hull));
renameShip(s,launch.id,'Heron II');
renameShip(s,cutter.id,'La Vigie');
assert.deepEqual(s.ships.map(b=>b.id),ids);
setOrder(s,captain.id,{job:'guns',ship:launch.id});
endMonth(s);
assert(s.history[0].lines.some(l=>l.includes('Heron II gains')));
assert.equal(JSON.stringify(s.history[1]),launchRecord);

const wages=campaign(12);
wages.month=3;wages.coin=-100;wages.people[0].loyalty=1;
for(const p of wages.people) {p.hurt=1;wages.orders[p.id]={job:'trade'};}
endMonth(wages);
assert.equal(wages.coin,0);
assert.equal(wages.people[0].loyalty,1);
assert.equal(wages.people[0].hurt,0);
assert.equal(wages.people[1].loyalty,54-6-2);
const train=campaign(12);
train.people=[train.people[0]];
const oldOrder=train.orders[train.captain];
setOrder(train,train.captain,{job:'train',attr:'loyalty'});
assert.equal(train.orders[train.captain],oldOrder);
train.orders[train.captain]={job:'train',attr:'loyalty'};
const balance=train.coin,report=endMonth(train);
assert.equal(train.coin,balance+report.income-report.upkeep);
assert.equal(train.people[0].loyalty,null);

const counts={subordinateRefusals:0,subordinateDesertions:0,captainWounds:0,losses:0,tacticalRetreats:0};
const roles=['fleet commander','detached skipper','support'];
function assignment(seed,role,legacyLoyalty) {
  const state=campaign(seed,person,hull),[c,m,g]=state.people;
  c.loyalty=legacyLoyalty;m.loyalty=1;g.loyalty=1;
  for(const p of [c,m,g]) p.leadership=17;
  const other=newShip(state,'Cutter','Second watch');
  state.ships.push(other);
  const aboard=(p,b,role)=>setOrder(state,p.id,{job:'raid',ship:b.id,role});
  aboard(c,state.ships[0],role==='support'?'Guns':'Skipper');
  aboard(m,other,'Skipper');
  aboard(g,state.ships[0],role==='support'?'Skipper':'Helm');
  state.lead=role==='fleet commander'?c.id:m.id;
  return state;
}
for(let i=0;i<256;i++) {
  const seed=78019*i+17;
  for(const role of roles) {
    const low=assignment(seed,role,1),high=assignment(seed,role,99);
    assert.equal(prospects(low,2),prospects(high,2));
    const battle=fight(low,expedition(low),2);
    assert.deepEqual(battle,fight(high,expedition(high),2));
    assert.equal(low.people[0].loyalty,1);
    assert.equal(high.people[0].loyalty,99);
    counts.losses+=!battle.won;
    counts.captainWounds+=battle.injured.includes(low.captain);
    for(const e of battle.events.filter(e=>e.kind==='retreat')) {
      if(e.text.includes('refuses the signal')) {
        assert(!e.text.startsWith(person));
        counts.subordinateRefusals++;
      } else if(e.text.startsWith(person)) counts.tacticalRetreats++;
    }
    recommendRaid(low);recommendRaid(high);
    assert.equal(low.lead,high.lead);
    assert.deepEqual(low.orders,high.orders);
  }
  const shore=campaign(seed,person);shore.people.forEach(p=>p.loyalty=1);
  endMonth(shore);
  assert(shore.people.some(p=>p.id===shore.captain));
  counts.subordinateDesertions+=shore.history[0].lines.filter(l=>l.endsWith('deserted.')).length;
}
for(const v of Object.values(counts)) assert(v>0);

let prizeEvidence;
for(let seed=1;seed<=1024 && !prizeEvidence;seed++) {
  const state=campaign(seed*7907,person,hull);
  state.ships[0].armor=9;state.people[0].combat=97;state.wind=3;
  recommendRaid(state);endMonth(state);
  const b=state.battles[0],prize=state.ships.find(b=>b.name.startsWith('Prize '));
  if(!prize) continue;
  const past=JSON.stringify([state.battles,state.history]);
  renameShip(state,prize.id,'Lune & Sel');
  assert.equal(JSON.stringify([state.battles,state.history]),past);
  assert(past.includes('joins the fleet'));
  assert.equal(b.capture.name,'Tithe Cricket');
  assert.equal(prize.name,'Lune & Sel');
  const entityIds=[...state.ships,...state.people].map(x=>x.id);
  assert.equal(new Set(entityIds).size,entityIds.length);
  prizeEvidence={seed:seed*7907,prizeId:prize.id,enemyId:b.capture.id,entityIds};
}
assert(prizeEvidence);
console.log(JSON.stringify({roles,pairedBattles:256*roles.length,counts,prizeEvidence,launchIds:ids,legacyCaptainRatings:[1,99]},null,2));
