// The pilot's margin notes point into the live company roll. Navigation only
// moves the bookmark. Orders, battles and prizes belong to the campaign.
{
const {best, engineering, waters, treasureTypes} = globalThis.WickCompany;
const {expedition} = globalThis.WickEngagement;

function notes(s) {
  const boat = s.ships[0];
  const hands = s.people.filter(p => !p.hurt);
  const carpenter = best(hands, engineering);
  const recruiter = best(hands, p => p.charisma);
  const sworn = best(s.people.filter(p => p.id !== s.captain), p => -p.loyalty);
  const fleet = expedition(s);
  const officerButton = p => p ? '[data-act="edit"][data-id="'+p.id+'"]' : '[data-act="shore"]';
  return [
    {month:1, page:'Dockyard', title:'Put one hand to each job', anchor:officerButton(carpenter),
      text:carpenter && boat ? 'Each officer gets one job this month. '+boat.name+' has '+boat.hp+'/'+boat.max+' hull (ship health). '+carpenter.name+'’s engineering of '+engineering(carpenter)+' makes each repair restore more hull.' : 'Each officer gets one job this month. Choose a strong engineer to restore more ship health with each repair.'},
    {month:1, page:'Dockyard', title:'Bring more hands aboard', anchor:officerButton(recruiter),
      text:(recruiter ? recruiter.name+' has '+recruiter.charisma+' charisma. ' : '')+'Higher charisma helps you hire an officer, giving you another job each month. Short of sailors or ammunition? Choose Muster & rearm to refill both.'},
    {month:1, page:'Dockyard', title:'Read the watch before the tide turns', anchor:'[data-act="shore"]',
      text:'Suggest shore work assigns jobs for you. Click any officer to change a job. End month spends the listed coin and timber, then opens a report showing who succeeded and what changed.'},
    {month:2, page:'Chart', title:'Pick your water', anchor:'#water',
      text:'Tallow Reach has one weathered cutter. A repaired hull can take more hits. Crew strength helps boarding and gun damage. Each broadside costs powder. Choose any passage on the chart.'},
    {month:2, page:'Chart', title:'Choose who takes the deck', anchor:'[data-act="muster"]',
      text:'Muster a watch drafts sailing orders. Change any officer’s ship or station below the chart. Put a Gunner at Guns for accuracy, a Helmsman at Helm to dodge, or a fighter with high combat at Marines.'},
    {month:2, page:'Chart', title:'Give the sailing signal', anchor:'[data-act="resolve"]',
      text:(fleet.length ? fleet.map(u=>u.ship.name+' — '+u.stations.map(({p,role})=>p.name+' at '+role).join(', ')).join(' / ')+'. ' : 'Assign at least one officer to a ship to sail. ')+'Leadership sets command capacity. Guns suits a Gunner. Combat helps at Marines. Adjust stations below or sail for '+waters[s.target].name+'.'},
    {month:3, page:'Fleet', title:'Read the shipwright’s return', anchor:boat?'[data-job="repair"]':'[data-job="build"]',
      text:boat ? boat.name+' returns to the roll with '+boat.hp+'/'+boat.max+' hull, '+boat.crew+'/'+boat.capacity+' hands and '+boat.ammo+' powder. Repair damage, rearm, or invest coin and timber in stronger guns.' : 'The slip is empty. Lay a keel to rebuild, or assign ferry and salvage work to earn the price of a cutter.'},
    {month:3, page:'Officers', title:'Decide who earns a keepsake', anchor:'[data-act="gift"]:enabled',
      text:(s.cargo.length ? 'In the strongbox: '+treasureTypes[s.cargo[0]][0]+'. ' : 'The strongbox is empty. ') + (sworn ? sworn.name+' has '+sworn.loyalty+' loyalty. ' : '')+'Low loyalty can mean a refused order. Gifts steady sworn officers. The captain takes no loyalty test.'},
    {month:3, page:'Dockyard', title:'Write your own next watch', anchor:'[data-act="edit"]',
      text:'Hire for another monthly action, train an officer’s best attribute, or build up your fleet before taking the two rival seals. Your journal keeps every return. The watch is yours.'}
  ];
}

function begin(s, enabled) {
  s.firstWatch = {enabled, bookmark:0};
}
function active(s) {
  return s.firstWatch?.enabled === true && s.month <= 3 && s.status === 'playing';
}
function turnPage(s, index) {
  if (!active(s)) return;
  s.firstWatch.bookmark = Math.min(s.month * 3 - 1, Math.max(0, index));
  return notes(s)[s.firstWatch.bookmark];
}
function newMonth(s) {
  if (!s.firstWatch?.enabled) return;
  if (s.month > 3 || s.status !== 'playing') s.firstWatch.enabled = false;
  else s.firstWatch.bookmark = (s.month - 1) * 3;
}
function caption(battle, index) {
  const signal = battle.events[index];
  const ship = id => battle.initial.find(b=>b.id===id)?.name;
  const target = signal.units.find(b=>b.id===signal.to);
  const shooter = signal.units.find(b=>b.id===signal.from);
  const firstShot = ['hit','miss'].includes(signal.kind) &&
    !battle.events.slice(0,index).some(e=>e.kind==='hit' || e.kind==='miss');
  switch (signal.kind) {
    case 'sight': return 'First sight decides who gets the opening volley.';
    case 'hit': return (firstShot?'First shot. ':'')+ship(signal.to)+' has '+target.hp+' hull left.';
    case 'miss': return (firstShot?'First shot. ':'')+ship(signal.from)+' spent powder. '+ship(signal.to)+' took no hull damage.';
    case 'dry': return ship(signal.from)+' has '+shooter.ammo+' powder. The guns fall silent.';
    case 'board': return 'Hand-to-hand fighting leaves '+ship(signal.to)+' with '+target.crew+' hands.';
    case 'duel': return 'Single combat helps decide who holds the rail.';
    case 'surrender': return ship(signal.to)+' has surrendered and is out of the fight.';
    case 'retreat': return ship(signal.from)+' has left the formation.';
    case 'sink': return ship(signal.to)+' has lost its hull and guns.';
    case 'end': return battle.won?'Read the dispatch for the actual prize and repair bill.':'Read the dispatch for surviving ships and the cost of recovery.';
    default: return '';
  }
}
globalThis.WickFirstWatch = Object.freeze({notes, begin, active, turnPage, newMonth, caption});
}
