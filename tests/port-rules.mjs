import assert from 'node:assert/strict';
import {campaign,fittingLimits,hireChance,recommendRaid,recruit,setOrder} from '../game/company.mjs';
import {endMonth} from '../game/month.mjs';

function worker(seed,job,extra={}) {
  const s=campaign(seed);
  s.people=s.people.slice(0,1);
  s.coin=200;s.wood=150;
  setOrder(s,s.captain,{job,ship:s.ships[0].id,...extra});
  return s;
}
const repair=worker(41,'repair'),guns=worker(41,'guns'),armor=worker(41,'armor');
for(const s of [repair,guns,armor]) endMonth(s);
assert.equal(repair.ships[0].max,76);assert(repair.ships[0].hp>46);assert.equal(repair.ships[0].guns,17);
assert.equal(guns.ships[0].hp,46);assert.equal(guns.ships[0].max,76);assert(guns.ships[0].guns>17);
assert(armor.ships[0].max>76 && armor.ships[0].armor>2);assert.equal(armor.ships[0].guns,17);
const limits=fittingLimits(guns,guns.ships[0]);
for(let i=0;i<7;i++) {setOrder(guns,guns.captain,{job:'guns',ship:guns.ships[0].id});endMonth(guns);}
assert.equal(guns.ships[0].guns,limits.guns);
const locked=worker(5,'build',{type:'Brig'});endMonth(locked);assert.equal(locked.ships.length,1);
const launch=worker(5,'build',{type:'Brig'});launch.yard=2;endMonth(launch);assert.equal(launch.ships[1].type,'Brig');
const low=worker(19,'train',{attr:'combat'}),high=structuredClone(low);
low.people[0].combat=20;high.people[0].combat=80;endMonth(low);endMonth(high);
const training=[low.people[0].combat-20,high.people[0].combat-80];assert(training[0]>training[1]);
const counts={lowTalent:0,highTalent:0,lowSigned:0,highSigned:0,idleLost:0,firstMonthDefeats:0};
const samples=256;
for(let i=0;i<samples;i++) {
  const seed=(i+1)*7907,low=worker(seed,'recruit'),high=structuredClone(low);
  low.people[0].charisma=15;high.people[0].charisma=85;
  assert(hireChance(high.people[0])>hireChance(low.people[0]));
  const a=recruit(structuredClone(low),15),b=recruit(structuredClone(high),85);
  const trained=p=>Math.max(p.engineering,p.combat,p.charisma,p.leadership,p.intelligence);
  counts.lowTalent+=trained(a);counts.highTalent+=trained(b);
  endMonth(low);endMonth(high);counts.lowSigned+=low.people.length===2;counts.highSigned+=high.people.length===2;
  const passive=campaign(seed);endMonth(passive);
  counts.firstMonthDefeats+=passive.status==='defeat';
  while(passive.status==='playing' && passive.month<=36) endMonth(passive);
  counts.idleLost+=passive.status==='defeat';
}
assert(counts.idleLost===samples && counts.firstMonthDefeats===0 && counts.highSigned>counts.lowSigned && counts.highTalent>counts.lowTalent);
const recover=worker(111,'trade');recover.ships=[];recover.coin=0;recover.wood=0;
while(recover.coin<30 || recover.wood<19) {
  const job=recover.wood<19?'timber':'trade';setOrder(recover,recover.captain,{job});endMonth(recover);
}
setOrder(recover,recover.captain,{job:'build',type:'Cutter'});endMonth(recover);
assert.equal(recover.ships[0].type,'Cutter');assert.equal(recover.status,'playing');
const firstPassage={seeds:512,battles:0,wins:0,losses:0,treasures:0};
for(let i=0;i<firstPassage.seeds;i++) {
  const s=campaign(647+i*7907);
  endMonth(s);
  recommendRaid(s);
  endMonth(s);
  assert.equal(s.battles.length,1);
  const b=s.battles[0];
  assert.equal(b.name,'Tallow Reach');
  firstPassage.battles++;
  if(b.won) firstPassage.wins++;else firstPassage.losses++;
  firstPassage.treasures+=s.cargo.length-1;
}
assert(firstPassage.wins>firstPassage.seeds*.9 && firstPassage.losses>0);
assert(firstPassage.treasures>0 && firstPassage.treasures<firstPassage.wins);
console.log(JSON.stringify({seeds:samples,distinctDomesticActions:true,tierOneCutterGunLimit:limits.guns,brigRequiresTierTwo:true,
  trainingAt20And80:training,weakAndStrongRecruiters:{hires:[counts.lowSigned,counts.highSigned],meanPeakAttribute:[counts.lowTalent/samples,counts.highTalent/samples]},
  firstMonthDefeats:counts.firstMonthDefeats,idleCompanyDefeats:counts.idleLost,recoveredFromZeroShipsAndStoresInMonths:recover.month-1,firstPassage},null,2));
