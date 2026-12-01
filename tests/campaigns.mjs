import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {attributes,best,campaign,commandLimit,fittingLimits,gift,recommendRaid,setOrder} from '../game/company.mjs';
import {expedition,fight} from '../game/engagement.mjs';
import {endMonth} from '../game/month.mjs';

const policies=['balanced','aggressive','recruitment','training','upgrades','overextended','no repairs','no gifts'];
export function plan(s,policy) {
  const officers=s.people.filter(p=>!p.hurt),ships=s.ships.slice().sort((a,b)=>b.guns-a.guns);
  const booked=new Set();let gold=s.coin,wood=s.wood;
  function use(job,score,extra={},cost=[0,0]) {
    if(gold<cost[0] || wood<cost[1]) return;
    const p=best(officers.filter(p=>!booked.has(p.id)),score);
    if(!p) return;
    setOrder(s,p.id,{job,...extra});booked.add(p.id);gold-=cost[0];wood-=cost[1];return p;
  }
  const byEng=p=>p.engineering+(p.trait==='Shipwright'?20:0);
  if(policy!=='no gifts' && s.cargo.length) gift(s,0,best(officers.filter(p=>p.id!==s.captain),p=>100-p.loyalty)?.id);
  const target=s.rivals[1].seized?(s.rivals[2].seized?3:2):1;
  const threatened=s.month===s.alarm;
  const early=policy==='training' && s.month<=4;
  const size=policy==='overextended'?5:policy==='upgrades' && s.yard<3?2:3;
  const wantCrew=policy==='recruitment'?9:policy==='aggressive'?4:6;
  const healthy=ships.filter(b=>b.hp/b.max>.53 && b.ammo>=3);
  const strength=healthy.reduce((n,b)=>n+b.guns*Math.sqrt(b.hp/76),0);
  s.target=strength>=[0,28,50,104][target]?target:0;
  const ready=healthy.length && !early && !threatened && (s.target>0 || policy==='aggressive' || (s.month%4===0 && s.month<17));
  if(early) use('train',p=>p.leadership,{attr:'leadership'},[2,0]);
  if(ready || threatened) {
    const job=threatened?'defend':'raid';
    let limit=policy==='overextended'?99:commandLimit(best(officers,p=>p.leadership));
    for(const b of (threatened?ships:healthy).slice(0,limit)) {
      const p=use(job,p=>policy==='overextended'?-p.leadership:p.leadership-(p.id===s.captain?0:.1*Math.max(0,49-p.loyalty)),{ship:b.id,role:'Skipper'});
      if(p && booked.size===1) s.lead=p.id;
    }
    if(officers.length-booked.size>=2 && healthy.length) use(job,p=>p.combat+(p.trait==='Gunner'?40:0),{ship:healthy[0].id,role:'Guns'});
  }
  if(policy==='recruitment' && officers.length<wantCrew) use('recruit',p=>p.charisma,{},[8,0]);
  for(const b of ships) {
    if(b.hp/b.max<.91 && policy!=='no repairs') use('repair',byEng,{ship:b.id},[2,4]);
    if(b.ammo<6 || b.crew<b.capacity*.6) use('supply',p=>p.charisma,{ship:b.id},[5,0]);
  }
  if(s.yard===1 && (ships.length || gold>62)) use('yard',byEng,{},[32,19]);
  if(s.yard===2 && ships.length>=2 && gold>70) use('yard',byEng,{},[32,19]);
  if(ships.length<size) {
    const type=s.yard===3 && policy!=='overextended'?'Frigate':s.yard>1 && policy!=='overextended'?'Brig':'Cutter';
    use('build',byEng,{type},type==='Frigate'?[76,43]:type==='Brig'?[49,29]:[30,19]);
  }
  if(s.people.length<wantCrew && policy!=='recruitment' && (!early || s.month%2===0)) use('recruit',p=>p.charisma,{},[8,0]);
  if(policy==='overextended' && s.yard===2 && ships.length>=3) use('yard',byEng,{},[32,19]);
  if(ships.length && (ships.length>=2 || policy==='upgrades' || gold>60)) {
    const gunDeck=ships.find(b=>b.guns<fittingLimits(s,b).guns);
    const hull=ships.find(b=>b.max<fittingLimits(s,b).max);
    if(gunDeck) use('guns',byEng,{ship:gunDeck.id},[13,4]);
    if(hull && (policy==='upgrades' || s.month%3===0)) use('armor',byEng,{ship:hull.id},[8,9]);
  }
  if(policy!=='overextended' && ships.length>=2 && best(officers,p=>p.leadership)?.leadership<61 && s.month%2===0)
    use('train',p=>p.leadership,{attr:'leadership'},[2,0]);
  if(early) use('train',p=>p.charisma,{attr:'charisma'},[2,0]);
  for(const p of officers.filter(p=>!booked.has(p.id))) {
    if(s.rivals[target].intel<2 && s.month%3===0 && !booked.has('spy')) {
      setOrder(s,p.id,{job:'recon',target});booked.add('spy');
    } else setOrder(s,p.id,{job:wood<24 && p.engineering>40?'timber':'trade'});
  }
}
function run(seed,policy) {
  const s=campaign(seed);let sunk=0,refused=0,routs=0,peak=1;
  while(s.month<=48 && s.status==='playing') {
    plan(s,policy);const report=endMonth(s);
    sunk+=s.battles.reduce((n,b)=>n+b.wrecks.filter(id=>id>0).length,0);
    refused+=report.lines.filter(l=>l.includes('refused')||l.includes('deserted')).length;
    routs+=s.battles.reduce((n,b)=>n+b.events.filter(e=>e.kind==='retreat' && e.from>0).length,0);
    peak=Math.max(peak,s.ships.length);
    const ids=[...s.people,...s.ships].map(entity=>entity.id);
    assert(s.coin>=0 && s.wood>=0 && new Set(ids).size===ids.length && ids.every(id=>id>0 && id<=s.serial));
    assert(s.ships.every(b=>b.hp>0 && b.hp<=b.max && b.ammo>=0 && b.crew>=0));
    assert(s.people.every(p=>attributes.every(a=>a==='loyalty' && p.id===s.captain?p[a]===null:p[a]>=1 && p[a]<=99)));
  }
  assert(['victory','defeat'].includes(s.status) && s.month<=37);
  return {seed,status:s.status,months:s.month-1,sunk,refused,routs,peak};
}
function isolatedChecks() {
  const a=campaign(31),b=campaign(31);
  assert.deepEqual(endMonth(a),endMonth(b));
  assert.deepEqual(a,b);
  const s=campaign(42);recommendRaid(s);
  assert.equal(expedition(s).length,1);
  const officerId=s.lead;setOrder(s,officerId,{job:'train',attr:'engineering'});
  assert(!expedition(s).some(u=>u.stations.some(x=>x.p.id===officerId)));
  const injured=s.people[0];injured.hurt=1;const before=s.orders[injured.id];
  setOrder(s,injured.id,{job:'trade'});assert.equal(before,s.orders[injured.id]);
  let oneHit=0,dryHits=0;
  for(let seed=0;seed<80;seed++) {
    const state=campaign(seed*1173);recommendRaid(state);state.ships[0].hp=1;state.ships[0].ammo=0;
    const battle=fight(state,expedition(state),2);
    oneHit+=battle.wrecks.includes(state.ships[0].id);
    dryHits+=battle.events.filter(e=>e.from>0 && e.kind==='hit').length;
  }
  assert(oneHit>30 && dryHits===0);
  return {deterministic:true,exclusiveAppointments:true,injuryLock:true,oneHullSinkings:oneHit,dryCannonHits:dryHits};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const samples=Number(process.argv[2]||80);
  const report={checks:isolatedChecks(),seeds:samples,monthLimit:36,policies:{}};
  for(const policy of policies) {
    const rows=Array.from({length:samples},(_,i)=>run(647+i*7907,policy));
    const wins=rows.filter(row=>row.status==='victory');
    const mean=(key,set=rows)=>+(set.reduce((n,row)=>n+row[key],0)/(set.length||1)).toFixed(2);
    report.policies[policy]={wins:wins.length,losses:rows.filter(r=>r.status==='defeat').length,unfinished:rows.filter(r=>r.status==='playing').length,
      meanWinningMonths:mean('months',wins),meanShipsLost:mean('sunk'),meanRefusals:mean('refused'),meanRetreats:mean('routs'),meanPeakFleet:mean('peak'),
      runs:rows.map(({seed,status,months})=>({seed,status,months}))};
  }
  console.log(JSON.stringify(report,null,2));
}
