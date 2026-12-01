{
const {attributes,best,campaign,channels,commandLimit,engineering,fittingLimits,gift,hireChance,hulls,jobs,loads,orderCost,pilots,readyForGate,recommendRaid,roles,setOrder,specialties,treasureTypes,waters}=globalThis.WickCompany;
const {enemyFleet,expedition,prospects,winds,windAdvice}=globalThis.WickEngagement;
const {endMonth}=globalThis.WickMonth;
const watch=globalThis.WickFirstWatch;
const sound=globalThis.WickSound;
const {escapeText:esc,renameShip}=globalThis.WickCompany;
const {battlePlate,animateEngagement,chartPlate,deckSection,dockyardPlate,keepsake,portrait,vessel}=globalThis.WickWoodcuts;

const $=q=>document.querySelector(q);
const slot='wickwater.freeport.1';
const practiceSlot='wickwater.first-watch.practice';
function readCompany(storage,key) {
  const saved=JSON.parse(storage.getItem(key));
  if(saved?.version===1 && saved.company?.people?.length) return saved.company;
}
let practice=false,s;
try {s=readCompany(sessionStorage,practiceSlot);practice=!!s;} catch {}
if(!s) {try {s=readCompany(localStorage,slot);} catch {}}
let firstRun=!s;
let savedLocally=!firstRun;
function openingSeed() {
  const requested=new URLSearchParams(location.search).get('seed');
  return requested && /^\d{1,10}$/.test(requested)?Number(requested):crypto.getRandomValues(new Uint32Array(1))[0];
}
if(firstRun) s=campaign(openingSeed());
const savedCaptain=s.people.find(p=>p.id===s.captain);
const needsMigration=!s.blockade || (savedCaptain && savedCaptain.loyalty!==null);
if(savedCaptain) savedCaptain.loyalty=null;
if(!s.blockade) {
  s.blockade=Math.max(36,s.month+3);
  s.alarm=Math.min(s.alarm,s.blockade);
}
let page='Dockyard',who=s.captain,shipId=s.ships[0]?.id,issue=0,reportIndex=0;
let edit=null,editId=0,replay=null,frame=0,segment=0,speed=1,paused=false,raf=0,toastTimer=0,previousTime=0,deckView=true;
const tabs=['Dockyard','Officers','Fleet','Chart','Journal'];
if(watch.active(s) && tabs.includes(s.firstWatch.station)) page=s.firstWatch.station;
if(watch.active(s)) {who=s.firstWatch.officer??who;shipId=s.firstWatch.ship??shipId;}
const icons={
  Dockyard:'M3 19h18M5 17V8l5-4 5 4v9M8 17v-5h4v5M15 10l4-3v10',
  Officers:'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-3q0-5 7-5t7 5v3M15 5q5 0 5 4t-4 4m2 2q4 1 4 6',
  Fleet:'M3 15q8 4 18-1l-4 6H7zM11 15V2l-7 10h6m3-10 7 9h-7',
  Chart:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  Journal:'M5 3h14v18H5zM3 7h4m-4 5h4m-4 5h4m4-10h5m-5 4h5',
  coin:'M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0Zm4 0 4-5 4 5-4 5z',
  wood:'M2 14l12-9 6 3-12 9zM2 14v4l6 3 12-9V8M8 17v4',
  flag:'M5 22V3q4-3 8 0t7-1v10q-4 3-8 0t-7 0',
  wind:'M2 9h13q6 0 6-4t-6-1M3 13h9q5 0 5 4t-5 1M3 17h4',
  chain:'M4 15l4-4q3-2 5 0m-3 4-3 3q-4 3-6-1m10-3 4-4q3-3 5 0m-8-2 3-3q4-3 7 1',
  lamp:'M5 20h14M8 18l1-11h6l1 11zM8 6l4-4 4 4zM12 10v4',
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(icons[name]||icons.flag)+'"/></svg>';
const seal='<svg class="seal" viewBox="0 0 48 54" aria-hidden="true"><path d="M3 3h42v27q-2 14-21 22Q5 44 3 30z" fill="none" stroke="#d9b77f" stroke-width="1.8"/><path d="M9 8h30v22q-1 10-15 16Q10 39 9 30z" fill="#2c514f"/><path d="M16 37h17l-4-20H20z" fill="#f4dfb1"/><path d="m19 28 11-4 1 5-13 4z" fill="#b25c3e"/><path d="M17 17h15l-8-8z" fill="#e4b870"/><path d="M21 18h6v6h-6z" fill="#dca953"/><path d="M7 38q8-3 16 2t17-2" fill="none" stroke="#e5bc7c" stroke-width="2"/></svg>';
const cap=t=>t[0].toUpperCase()+t.slice(1);
const signed=n=>n>=0?'+'+n:String(n);
const btn=(act,label,cls='button',extra='')=>'<button class="'+cls+'" data-act="'+act+'" '+extra+'>'+label+'</button>';
const opts=(entries,current)=>entries.map(([value,label])=>'<option value="'+esc(value)+'" '+(String(value)===String(current)?'selected':'')+'>'+esc(label)+'</option>').join('');
const field=(id,label,choices,value)=>'<label class="field"><strong>'+esc(label)+'</strong><select id="'+id+'">'+opts(choices,value)+'</select></label>';
const nameField=(id,label,value,placeholder='')=>'<label class="field"><strong>'+label+'</strong><input id="'+id+'" type="text" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'"></label>';
const meter=(n,max)=>'<span class="meter"><i class="'+(n/max<.45?'lowbar':'')+'" style="width:'+Math.max(0,Math.min(100,n/max*100))+'%"></i></span>';
const stat=(label,value,n,max)=>'<div class="stat"><em>'+label+'</em><strong>'+value+'</strong>'+(max?meter(n,max):'')+'</div>';
const note=(t,warn=false)=>'<div class="note '+(warn?'warn':'')+'">'+t+'</div>';
const boatName=id=>s.ships.find(b=>b.id===id)?.name || 'first berth';
function save() {
  try {
    (practice?sessionStorage:localStorage).setItem(practice?practiceSlot:slot,JSON.stringify({version:1,company:s}));
    savedLocally=true;
    return true;
  } catch {savedLocally=false;toast('Browser storage unavailable. Keep this tab open.');return false;}
}
function toast(txt) {clearTimeout(toastTimer);$('#toast').textContent=txt;toastTimer=setTimeout(()=>$('#toast').textContent='',2600);}
function audioControls(cls) {
  const toggle=(act,label,enabled)=>btn(act,label+(enabled?' on':' off'),cls,'aria-pressed="'+enabled+'"');
  return toggle('music','Music',sound.music)+toggle('sound','SFX',sound.enabled);
}
function header() {
  const monthAction=firstPassage() && !expedition(s).length?'End month ashore':'End month &nbsp; →';
  $('#masthead').innerHTML='<div class="wrap mast"><button class="brand" data-page="Dockyard">'+seal+'<span><b>WICKWATER</b><small>THE LAST FREE PORT</small></span></button><div class="purse">'+
    '<span class="resource">'+icon('coin')+'<b>'+s.coin+'</b><span>coin</span></span><span class="resource">'+icon('wood')+'<b>'+s.wood+'</b><span>timber</span></span>'+
    '<div class="monthTools"><strong>Month '+String(page==='Battle'?replay.month:s.month).padStart(2,'0')+'</strong>'+btn('resolve',monthAction,'primary',s.status!=='playing' || page==='Battle'?'disabled':'')+'</div></div></div>';
  $('#navigation').innerHTML='<div class="wrap navin"><div class="tabs">'+tabs.map((t,i)=>'<button title="'+(i+1)+' · '+t+'" data-page="'+t+'" class="tab '+(page===t?'active':'')+'" '+(page===t?'aria-current="page"':'')+'>'+icon(t)+t+'</button>').join('')+'</div><div class="navextras">'+audioControls('quiet')+btn('guide','Field guide','quiet')+'</div></div>';
}
function head(k,title,intro,detail='') {
  return '<div class="pagehead"><div><div class="kicker">'+k+'</div><h1>'+title+'</h1><p>'+intro+'</p></div><div class="headnote">'+detail+'</div></div>';
}
function pilotCard(label,title,copy,controls) {
  return '<aside class="pilotcard" aria-label="Pilot’s notes"><span class="tag">'+icon('lamp')+esc(label)+'</span><h3>'+esc(title)+'</h3><p>'+esc(copy)+'</p><div class="flow">'+controls+'</div></aside>';
}
function leaf(index,label,style='tiny') {
  return btn('leaf',label,style,'data-index="'+index+'"');
}
function firstPassage() {
  return s.firstWatch && s.month===2 && s.status==='playing';
}
function availableForDraft() {
  return s.people.filter(p=>!p.hurt && !s.firstWatch.ashore?.includes(p.id) && s.orders[p.id]?.job==='defend');
}
function sailingLink() {
  return btn('plot','Plan a naval battle · '+esc(waters[s.target].name)+' →','primary green');
}
function marginNotes() {
  if(page==='Battle') return;
  const title=$('.pagehead');
  if(practice) title.insertAdjacentHTML('beforebegin','<div class="practicebar"><b>Practice voyage</b>'+btn('leavePractice','Return to my campaign','tiny')+'</div>');
  const guided=watch.active(s);
  if(!guided) {
    if(firstPassage() && ['Dockyard','Journal','Chart'].includes(page)) {
      const message=page==='Chart'?'Sailing orders · '+waters[s.target].name:'Sailing notice · One enemy cutter off Tallow Reach';
      title.insertAdjacentHTML('afterend','<div class="passagebar"><span>'+esc(message)+'</span>'+(page==='Chart'?sailControls():sailingLink())+'</div>');
    }
    return;
  }
  const openBook=btn('resumeLeaf','Open pilot’s note','tiny');
  const quiet=btn('fold','Dismiss notes','quiet');
  const entry=s.history[reportIndex];
  if(page==='Journal' && entry && reportIndex===0 && (s.month===2 || s.month===3)) {
    const sea=s.month===2;
    const jobLines=entry.lines.slice(0,entry.shoreCount);
    const deferred=jobLines.filter(l=>l.includes('deferred')).length;
    const summary=sea ? 'Officers’ returns below list each job. '+(deferred?deferred+' deferred for lack of stores.':'No orders deferred for lack of stores.')+' Tallow Reach is patrolled by a lone tithe cutter.'
      : (s.battles.length ? entry.lines.slice(entry.shoreCount,entry.fleetStart).filter(l=>/prize:|[Rr]epulsed|Brought home/.test(l)).concat(entry.lines.slice(entry.fleetStart,entry.fleetStart+1)).join(' ') : 'Your ships stayed in port. Review the watch below and choose work for the coming month.');
    const controls=sea?sailingLink():leaf(6,'Inspect fleet →','primary green')+leaf(7,'Open strongbox','tiny');
    title.insertAdjacentHTML('afterend',pilotCard(sea?'Sailing notice · Month 2':'After the action · Month 3',sea?'A cutter off Tallow Reach':'Settle the account',summary||'Read the recorded outcome below.',controls+quiet));
    return;
  }
  const index=s.firstWatch.bookmark,lesson=watch.notes(s,who,shipId)[index];
  if(page==='Chart' && firstPassage() && lesson.page!==page) {
    title.insertAdjacentHTML('afterend',pilotCard('Sailing notice','Make ready for '+waters[s.target].name,'Choose waters and stations below. Muster drafts shipboard orders for available hands. End month sails the watch you have written.',sailControls()+openBook+quiet));
    return;
  }
  if(page!==lesson.page) {
    title.insertAdjacentHTML('afterend','<div class="passagebar"><span>First watch · '+esc(lesson.title)+'</span>'+openBook+(firstPassage()?sailingLink():'')+quiet+'</div>');
    return;
  }
  const target=$(lesson.anchor);
  target?.classList.add('pilotmark');
  target?.setAttribute('aria-describedby','pilot-copy');
  let controls='';
  const reference=lesson.month<s.month;
  if(reference) controls+=leaf((s.month-1)*3,'Return to month '+s.month,'button');
  if(page==='Chart' && firstPassage()) controls+=sailControls();
  if(page==='Dockyard' && firstPassage()) controls+=sailingLink();
  if(index===2 && !reference) controls+=btn('resolve','Resolve the watch →','primary green');
  if(index===6) controls+=btn('shipJob',esc(jobs[lesson.job][0])+'…','button','data-job="'+lesson.job+'" data-id="'+(lesson.ship||0)+'"');
  if(index>0) controls+=leaf(index-1,'← Back');
  if(index<s.month*3-1) controls+=leaf(index+1,'Next note →');
  if(index===8) controls+=btn('fold','Take command','primary green');else controls+=quiet;
  const label=reference?'Earlier note · current fleet / Month ':'First watch / Month ';
  const markup=pilotCard(label+lesson.month+'  ·  '+(index%3+1)+'/3',lesson.title,lesson.text,controls);
  $('.columns .panelhead').insertAdjacentHTML('afterend',markup);
  $('.pilotcard p').id='pilot-copy';
}
function sailControls() {
  if(expedition(s).length) return btn('resolve','Sail the assigned watch →','primary green');
  if(availableForDraft().length && s.ships.some(b=>b.hp && b.crew && b.ammo)) return btn('draftVoyage','Draft sailing orders →','primary green');
  return btn('reviewStations','Review individual assignments ↓','button');
}
const cardHead=(tag,title,desc='')=>'<div class="panelhead"><span class="tag">'+tag+'</span><h2>'+title+'</h2>'+(desc?'<p>'+desc+'</p>':'')+'</div>';
const figure=(art,tag,k,title,side)=>'<figure class="card"><div class="visual">'+art+'<span class="figtag">'+tag+'</span></div><figcaption class="figurefoot"><div><div class="subtle">'+k+'</div><h3>'+title+'</h3></div><div>'+side+'</div></figcaption></figure>';
const face=p=>'<div class="face">'+portrait(p.face)+'</div>';
function orderText(p) {
  const o=s.orders[p.id]||{job:'defend'};
  if(p.hurt) return 'Infirmary · returns next month';
  if(o.job==='raid') return (o.role||'Skipper')+' · '+boatName(o.ship);
  if(o.job==='train') return p.id===s.captain && o.attr==='loyalty'?'No training needed':('Train '+(o.attr||'leadership'));
  if(o.job==='build') return 'Build '+(o.type||'Cutter')+(o.name?' · '+o.name:'');
  if(o.job==='recon') return 'Scout '+waters[o.target??s.target].name;
  return jobs[o.job]?.[0] || 'Stand guard';
}
function roster(action,selected=0) {
  return '<div class="roster">'+s.people.map(p=>'<button class="person '+(p.id===selected?'selected':'')+'" data-act="'+action+'" data-id="'+p.id+'">'+face(p)+'<span><strong>'+esc(p.name)+'</strong><small>'+p.trait+(p.id===s.captain?' · Captain':'')+'</small><span class="orderlabel">'+esc(orderText(p))+'</span></span><span class="arrow">›</span></button>').join('')+'</div>';
}
function costs() {
  const total=[0,0];
  for(const p of s.people.filter(p=>!p.hurt)) {
    const c=orderCost(s,s.orders[p.id]||{job:'defend'},p);total[0]+=c[0];total[1]+=c[1];
  }
  total[0]+=expedition(s).length*2;return total;
}
const brief=(page,ico,title,body)=>'<button class="brief" data-page="'+page+'"><span class="rowicon">'+icon(ico)+'</span><span><b>'+title+'</b><small>'+body+'</small></span></button>';
function dockyard() {
  const c=costs(),diff=s.alarm-s.month;
  const slips='<ol class="slipway">'+Object.entries(hulls).map(([name,h])=>'<li class="'+(s.yard>=h.level?'built':'')+'"><small>Tier '+h.level+' · '+(s.yard>=h.level?'open':'locked')+'</small><b>'+name+' slip</b></li>').join('')+'</ol>';
  const dispatch='<div class="sectionline"><h2>Harbor dispatches</h2><span class="smallcap">Crown blockade · Month 36</span></div><div class="briefs">'+
    brief('Chart','flag','Break the blockade',[s.rivals[1],s.rivals[2]].filter(r=>r.seized).length+' / 2 rival seals · then face the Crown')+
    brief('Chart','wind',winds[s.wind],windAdvice[s.wind])+
    brief('Fleet','chain',diff===0?'Raiders at the chain':'Raiders in '+Math.max(0,diff)+' month'+(diff===1?'':'s'),waters[s.attacker].faction+' · guard a ship in month '+s.alarm)+'</div>';
  return head('The Lantern Sea  /  Home waters','Lantern Dockyard',s.month===1?'A stolen cutter. Three names on the roll. Give each officer one order before the tide turns.':'One order per officer. Review your watch, then turn the month.', 'Wickwater Sound<br>27° 14′ N · 66° 08′ W')+
    '<div class="columns"><div>'+figure(dockyardPlate(s),'Home port  /  Western anchorage','Dockyard tier '+['','I','II','III'][s.yard]+'  ·  '+s.ships.length+' / '+(s.yard+2)+' berths occupied',['','The abandoned slip','The working harbor','The free port'][s.yard],'<p>Harbor integrity<br><b>'+Math.max(0,s.fort)+' / 5</b></p>')+slips+dispatch+'</div>'+
    '<section class="card">'+cardHead('Officer assignments','The monthly watch','Select an officer to change their order.')+roster('edit')+
    '<div class="panelbase"><div class="pairline"><b>Orders budget</b><span>'+c[0]+' coin · '+c[1]+' timber</span></div>'+
    (c[0]>s.coin || c[1]>s.wood?'<b class="low">Some orders exceed the stores.</b>':'')+
    '<div class="flow">'+btn('shore','Suggest shore work','tiny')+(s.lastOrders?btn('repeat','Repeat last month','tiny'):'')+'</div></div></section></div>';
}
function officers() {
  const p=s.people.find(x=>x.id===who)||s.people[0];
  const captain=p.id===s.captain;
  const history=captain?'Keeper of the stolen articles':p.name===pilots[1]?'Former Gull pilot':p.name===pilots[2]?'Former Cinder pilot':p.name==='Ada Flint'?'Former ferrywright of the west bank':p.name==='Bram Kettle'?'Former gun captain of the tithe boats':'Signed at the Wickwater fair';
  const record=history+' · Month '+(p.joined||1)+'<br>'+(p.sorties||0)+' actions at sea · '+(p.duels||0)+' duels won · '+(p.patched||0)+' hull repaired';
  const stats=attributes.map(a=>captain && a==='loyalty'?stat('Loyalty','—'):stat(cap(a),p[a],p[a],99)).join('');
  const gifts=s.cargo.map((item,i)=>{
    const [name,a,v]=treasureTypes[item],unused=captain && a==='loyalty';
    const benefit=unused?'For sworn officers':a==='loyalty'?'+20 loyalty':'+'+v+' '+a+(captain?'':' · +10 loyalty');
    return '<div class="inventory"><div class="inline"><span class="trinket">'+keepsake(item)+'</span><span><b>'+name+'</b><small>'+benefit+'</small></span></div>'+
      btn('gift','Give to '+esc(p.name),'tiny','data-id="'+p.id+'" data-index="'+i+'" '+(unused?'disabled':''))+'</div>';
  }).join('');
  return head('Company roll  /  Personnel','The officers’ mess','Read the people behind the orders. A gift can keep a valuable hand aboard.')+'<div class="columns"><section class="card"><div class="officerhero"><div class="bigface">'+portrait(p.face)+'</div><div><span class="tag">'+(captain?'Company captain':'Sworn officer')+'</span><h2>'+esc(p.name)+'</h2><p>'+p.trait+' · '+specialties[p.trait]+'</p><div class="service">'+record+'</div></div></div><div class="detail"><div class="grid3">'+stats+'</div><div class="endbar"><span class="orderlabel">'+esc(orderText(p))+'</span>'+btn('edit','Change order','button','data-id="'+p.id+'"')+'</div></div><div class="detail"><span class="tag">Company strongbox</span><h3>Treasure &amp; keepsakes</h3>'+
    (gifts||'<p>Successful raids bring home gifts and instruments.</p>')+'</div></section><section class="card">'+cardHead('Signed articles','Company roll',s.people.length+' named officers · each supplies one monthly action.')+roster('person',p.id)+'</section></div>';
}
function fleet() {
  const b=s.ships.find(x=>x.id===shipId)||s.ships[0];
  const shipArt=b=>'<svg viewBox="-114 -139 251 187" role="img" aria-label="'+esc(b.name)+' · '+b.type+'">'+vessel(b.type,false,true)+'</svg>';
  const sailing=expedition(s).find(u=>u.ship===b),guard=expedition(s,'defend').find(u=>u.ship===b);
  const stations=(sailing||guard)?.stations||[];
  const roll=stations.map(({p,role})=>btn('edit','<small>'+role+'</small><b>'+esc(p.name)+'</b>','stationorder','data-id="'+p.id+'"')).join('');
  const cargo=treasureTypes.map(([name],index)=>{
    const count=s.cargo.filter(item=>item===index).length;
    return count?'<span class="cargoitem"><span class="trinket">'+keepsake(index)+'</span>'+esc(name)+(count>1?' × '+count:'')+'</span>':'';
  }).join('');
  const strongbox='<div class="detail"><span class="tag">Company stores · ashore</span><h3>'+s.coin+' coin · '+s.wood+' timber</h3><div class="cargolist">'+(cargo||'<small>Strongbox empty</small>')+'</div></div>';
  const detail=b?'<div class="figurefoot"><div><div class="subtle">'+b.type+' · longitudinal section</div><h3>'+esc(b.name)+'</h3></div>'+btn('rename','Rename ship','tiny','data-id="'+b.id+'"')+'</div><div class="cutaway">'+deckSection(b,stations)+'</div>'+
    '<div class="detail"><span class="tag">'+(sailing?'Expedition stations':guard?'Harbor defense stations':'Shipboard stations')+'</span><div class="stationroll">'+(roll||'<p>No officers assigned to this ship.</p>')+'</div></div><div class="detail"><span class="tag">Ship’s fittings &amp; stores</span><div class="grid3">'+
    stat('Current hull',b.hp+' / '+b.max,b.hp,b.max)+stat('Gun fittings',b.guns+' / '+fittingLimits(s,b).guns)+stat('Armor fittings',b.armor+' / '+fittingLimits(s,b).armor)+stat('Powder',b.ammo+' / 14',b.ammo,14)+stat('Crew',b.crew+' / '+b.capacity,b.crew,b.capacity)+stat('Handling',b.handling)+'</div><div class="flow">'+['repair','guns','armor','supply'].map(j=>btn('shipJob',jobs[j][0],'tiny','data-job="'+j+'" data-id="'+b.id+'"')).join('')+'</div></div>':'<div class="detail"><h2>The slip is empty</h2><p>Commission a cutter for 30 coin and 19 timber. Ferry work and salvage refill the stores.</p></div>';
  return head('Ship register  /  Marine works','The fleet register','Select a berth to inspect the deck and issue shipwright’s orders.')+'<div class="columns"><section class="card">'+detail+'</section><section class="card">'+cardHead('Harbor master','Occupied berths',s.ships.length+' of '+(s.yard+2)+' berths · tier '+s.yard+' yard')+
    s.ships.map(b=>'<button class="itemrow '+(shipId===b.id?'selected':'')+'" data-act="boat" data-id="'+b.id+'"><span class="inline"><span class="rowthumb">'+shipArt(b)+'</span><span><strong>'+esc(b.name)+'</strong><small>'+b.type+' · '+b.hp+'/'+b.max+' hull</small></span></span><span class="arrow">›</span></button>').join('')+
    strongbox+'<div class="detail"><h3>Shipwright’s orders</h3><p>A launch takes one officer’s month. Better engineering delivers a sounder hull.</p><div class="flow">'+btn('shipJob','Commission ship','button','data-job="build"')+btn('shipJob','Expand yard','tiny','data-job="yard"')+'</div></div></section></div>';
}
function chart() {
  const i=s.target,w=waters[i],r=s.rivals[i],foes=enemyFleet(s,i),assigned=expedition(s),crew=assigned.flatMap(u=>u.stations.map(x=>x.p));
  const chief=crew.find(x=>x.id===s.lead)||best(assigned.map(u=>u.skipper),x=>x.leadership);
  const preview=assigned.length?assigned.map(u=>u.ship.name+' · '+u.skipper.name).join(' / '):'Select a watch to put ships under sail.';
  const passages='<nav class="passages" aria-label="Destinations">'+waters.map((port,j)=>
    '<button data-water="'+j+'" aria-pressed="'+(j===i)+'"><small>'+port.bearing+' · '+(s.rivals[j].seized?'Seal taken':port.faction)+'</small><b>'+port.name+'</b></button>').join('')+'</nav>';
  return head('Pilot book  /  Expedition planning','The lantern chart','Choose a water, muster ships and officers, then end the month to sail.',winds[s.wind]+'<br>'+s.rivals.filter(r=>r.seized).length+' of 2 rival seals')+
    passages+'<div class="columns"><div>'+figure(chartPlate(s,assigned),'Pilot chart  /  Wickwater approaches','Selected passage  ·  '+w.bearing,w.name,'<p>'+foes.length+' enemy sail<br>'+prospects(s,i)+'</p>')+
    '<div class="detail card"><div class="pairline"><div><span class="tag">Expedition orders</span><h3>'+assigned.length+' ship'+(assigned.length===1?'':'s')+' on the sailing list</h3></div>'+btn('muster','Muster a watch','button')+'</div><p>'+esc(preview)+'</p>'+
    (crew.length?field('commander','Fleet commander · capacity '+commandLimit(chief)+' · flagship '+assigned.find(u=>u.stations.some(x=>x.p===chief)).ship.name,crew.map(p=>[p.id,p.name]),chief.id):'')+
    (chief && assigned.length>commandLimit(chief)?note('Over command capacity. Ships may refuse the signal or abandon formation.',true):'')+
    '<div class="flow">'+s.people.filter(p=>!p.hurt).map(p=>btn('raidOrder',esc(p.name)+' · '+(s.orders[p.id]?.job==='raid'?s.orders[p.id].role:'ashore'),'tiny','data-id="'+p.id+'"')).join('')+'</div>'+field('load','Expedition trim',Object.entries(loads),s.load||'passage')+'</div></div>'+
    '<section class="card">'+cardHead('Voyage orders · Month '+s.month,w.name)+'<div class="sailingticket"><div><strong>'+assigned.length+' sail ordered out</strong><small>'+esc((s.load||'passage')+' rig')+' · '+(assigned.length*2)+' coin in provisions</small></div>'+
    (assigned.length?btn('resolve','End month &amp; sail →','primary green'):btn('muster','Muster a watch →','primary green'))+'</div><div class="detail">'+field('water','Target waters',waters.map((w,j)=>[j,w.name+(s.rivals[j].seized?' · seal taken':'')]),i)+
    '<div class="rivalhead">'+face({face:w.face})+'<div><small>'+w.faction+'</small><h3>'+w.chief+'</h3><p>'+w.trait+' · '+w.ship+'</p></div></div></div><div class="detail"><span class="tag">Enemy disposition · intel '+r.intel+'/5</span>'+
    foes.map(u=>'<div class="inventory"><span><b>'+u.ship.name+'</b><small>'+u.ship.type+' · '+(r.intel?u.ship.hp+' hull / '+u.ship.guns+' gun power':'roughly '+Math.round(u.ship.hp/10)*10+' hull')+'</small></span></div>').join('')+
    '<p>Prize estimate <b>'+Math.round(w.coin*Math.max(.32,1-r.losses*.14)*(s.load==='prize'?1.3:s.load==='chase'?.8:1))+' coin</b> and timber. '+(i===0?'Repeated raids thin the cargo.':i===3?'Victory breaks the blockade.':'The convoy carries pilot '+pilots[i]+'.')+'</p><p class="channelnote">'+channels[i]+'</p>'+
    note(i===3 && !readyForGate(s)?'The Iron Gate opens after you take the Gull and Cinder seals.':prospects(s,i)+' · '+windAdvice[s.wind],i===3 && !readyForGate(s))+'</div></section></div>';
}
function journal() {
  const r=s.history[reportIndex]||s.history[0];
  const list=lines=>'<ul class="reportlist">'+lines.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul>';
  const breakdown=!r?'':r.shoreCount===undefined?list(r.lines):
    '<h3 class="reportheading">News from the water</h3>'+list(r.lines.slice(r.shoreCount,r.fleetStart))+
    '<details open><summary>Officers’ returns</summary>'+list(r.lines.slice(0,r.shoreCount))+'</details>'+
    (r.fleetStart<r.lines.length?'<details><summary>Ship condition changes</summary>'+list(r.lines.slice(r.fleetStart))+'</details>':'');
  return head('Company papers  /  Monthly record','The ship’s journal','Orders, gains, losses and sightings, in the order they reached the harbor.')+'<div class="columns"><section class="card">'+cardHead('Harbor chronicle',r?'Month '+r.month+' dispatch':'The first page')+
    (r?'<div class="detail"><div class="grid3">'+stat('Net coin',signed(r.coin))+stat('Net timber',signed(r.wood))+stat('Upkeep',r.upkeep+' coin')+'</div>'+breakdown+'</div>':'<div class="detail"><p>The ink is still wet on the stolen cutter’s articles. End the first month to record your watch.</p></div>')+'</section><section class="card">'+cardHead('Archive','Month by month')+'<div class="panelbase"><button class="button" data-page="Dockyard">Return to the dockyard →</button></div><div class="ledger">'+s.history.map((r,i)=>'<button data-act="report" data-index="'+i+'" class="itemrow '+(i===reportIndex?'selected':'')+'"><strong>Month '+r.month+'</strong><small>'+signed(r.coin)+' coin · '+signed(r.wood)+' timber</small></button>').join('')+'</div><div class="detail">'+
    (s.battles.length?s.battles.map((b,i)=>btn('replay','Replay '+(b.defense?'harbor defense':b.name),'button','data-index="'+i+'"')).join(''):'<p>Battle replays appear here after a month at sea.</p>')+'</div></section></div>';
}
const battleNames={sight:'First sight',retreat:'Breakaway',hit:'Broadside',miss:'Wide shot',dry:'Empty magazine',board:'Boarding action',sink:'Ship lost',surrender:'Colors struck',duel:'Duel at the rail',end:'Action concluded'};
function battleView() {
  const b=replay,e=b.events[frame];
  const caption=watch.caption(b,frame);
  const commentary='<p class="signalcaption">'+esc(caption)+'</p>';
  const involved=id=>id===e.from || id===e.to;
  const underway=u=>u.hp>0 && u.crew>0 && !u.away;
  function subject(friendly) {
    const side=b.initial.filter(u=>(u.id>0)===friendly);
    return side.find(u=>involved(u.id))||side.find(u=>e.units.some(v=>v.id===u.id && underway(v)))||side[0];
  }
  const player=subject(true),enemy=subject(false);
  function register(u) {
    const v=e.units.find(x=>x.id===u.id);
    let status='In formation';
    if(!v.hp) status='Sunk';
    else if(v.away) status=b.events.slice(0,frame+1).some(signal=>signal.kind==='surrender' && signal.to===u.id)?'Colors struck':'Withdrawn';
    else if(e.kind==='end') status='Afloat';
    else if(e.kind==='dry' && e.from===u.id) status='Powder spent';
    else if(e.kind==='hit' && e.to===u.id) status='Under fire';
    else if(['hit','miss'].includes(e.kind) && e.from===u.id) status='Firing';
    else if(['duel','board'].includes(e.kind) && involved(u.id)) status='Boarding';
    const numbers=v.crew+' hands · '+u.guns+' gun power · '+v.ammo+' powder';
    return {v,status,numbers};
  }
  if(deckView) {
    const pennant=(u,hostile)=>{
      if(!u) return '';
      const {v,status,numbers}=register(u);
      return '<div class="pennant '+(hostile?'hostile':'friendly')+'">'+face({face:u.face??0})+'<div><span class="subtle">'+(hostile?'Enemy':'Company')+' '+u.type+' · '+status+'</span><h3>'+esc(u.name)+'</h3><small>Command · '+esc(u.officer)+'</small>'+meter(v.hp,u.max)+'<small>'+v.hp+'/'+u.max+' hull · '+numbers+'</small></div></div>';
    };
    return '<div class="deckheading"><div class="deckbrand">'+seal+'<div><span class="kicker">Wickwater &nbsp; / &nbsp; Signal room</span><h1>'+(b.defense?'Battle for Wickwater':b.name)+'</h1></div></div><div class="decktools"><span>Month '+b.month+' &nbsp; · &nbsp; '+winds[b.wind]+'</span>'+audioControls('deckbutton')+btn('viewmode','Open log view','deckbutton')+'</div></div>'+
      '<section class="theater"><div class="combatants">'+pennant(player,false)+pennant(enemy,true)+'</div><div class="visual battlevisual">'+battlePlate(b,e)+'<span class="figtag">Signal '+(frame+1)+' / '+b.events.length+' · '+battleNames[e.kind]+'</span></div>'+
      '<div class="signalstrip"><div><span class="kicker">'+(e.critical?'Raking broadside':battleNames[e.kind])+'</span><h2>'+esc(e.text)+'</h2>'+commentary+'</div><div class="watchcount">In formation<br>'+e.units.filter(x=>x.id>0 && underway(x)).length+' company · '+e.units.filter(x=>x.id<0 && underway(x)).length+' enemy</div></div>'+
      '<div class="playback"><div class="flow">'+btn('pause',paused?'Play':'Pause','deckbutton')+btn('speed',speed+'× speed','deckbutton')+btn('next','Next signal','deckbutton')+'</div><div class="deckprogress">'+meter(frame+1,b.events.length)+'</div>'+btn('skip',frame===b.events.length-1?'Read dispatch →':'Skip to result','primary')+'</div></section>';
  }
  const side=u=>{
    const {v,status,numbers}=register(u);
    const personnel=u.stations?.map(seat=>esc(seat.role)+' · '+esc(seat.name)).join('<br>')||'Command · '+esc(u.officer);
    return '<div class="detail"><div class="pairline"><div class="inline">'+face({face:u.face??(u.id>0?0:8)})+'<div><span class="tag">'+(u.id>0?'Free company':'Enemy sail')+' · '+status+'</span><h3>'+esc(u.name)+'</h3></div></div><span class="smallcap">'+u.type+'</span></div>'+meter(v.hp,u.max)+'<p>'+v.hp+' / '+u.max+' hull · '+numbers+'</p><p class="recordedwatch">'+personnel+'</p></div>';
  };
  return head('Action at sea  /  Month '+b.month,b.defense?'Battle for Wickwater':b.name,'From the signal log of the '+esc(player?.name||'harbor watch')+'.',winds[b.wind]+'<br>Automatic engagement')+
    '<div class="columns"><section class="card"><div class="visual battlevisual">'+battlePlate(b,e)+'<span class="figtag">Signal '+(frame+1)+' / '+b.events.length+' · '+battleNames[e.kind]+'</span></div>'+
    '<div class="figurefoot"><div><div class="subtle">'+battleNames[e.kind]+'</div><h3 style="font-size:20px">'+esc(e.text)+'</h3>'+commentary+'</div></div><div class="detail"><div class="pairline"><div class="flow">'+btn('pause',paused?'Play':'Pause','tiny')+btn('speed',speed+'× speed','tiny')+btn('next','Next signal','tiny')+'</div>'+btn('skip',frame===b.events.length-1?'Read dispatch →':'Skip to result','button')+'</div><div class="battlebar"><span class="smallcap">Action</span>'+meter(frame+1,b.events.length)+'</div></div></section>'+
    '<section class="card">'+cardHead('Signal flags','Order of battle',b.initial.filter(u=>u.id>0).length+' company sail · '+b.initial.filter(u=>u.id<0).length+' enemy sail')+'<div class="panelbase">'+btn('viewmode','Open deck view','tiny')+'</div>'+
    (player?side(player):'')+(enemy?side(enemy):'')+'<div class="detail"><span class="tag">Recent signals</span><ul class="reportlist battlelog">'+b.events.slice(Math.max(0,frame-2),frame+1).reverse().map(e=>'<li>'+esc(e.text)+'</li>').join('')+'</ul></div></section></div>';
}
function ending() {
  if(s.status==='playing') return '';
  const won=s.status==='victory',veteran=best(s.people,p=>(p.sorties||0)*4+(p.duels||0));
  const tale=won?'From Tallow Reach to the Iron Gate, pilots light their lamps one by one. The first unlicensed ferry sails on the morning tide.':'The harbor chain gives way. The last fishing boat carries the company papers through the fog.';
  const service=veteran && veteran.sorties?veteran.name+' served in '+veteran.sorties+' engagements and lived to sign the final roll.':'The survivors sign their names beneath the last entry.';
  const art=page==='Journal'?'<div class="endprint">'+dockyardPlate(s)+'</div>':'';
  return '<section class="ending">'+art+'<div class="endtext"><span class="tag">Final articles · '+(s.month-1)+' months at Wickwater</span><h2>'+(won?'Every lantern burns free.':'The last lantern goes dark.')+'</h2><p>'+tale+' '+esc(service)+'</p><div class="endbar"><b>'+s.wins+' raids won · '+s.people.length+' on the roll</b>'+btn('new','Found a new company','tiny')+'</div></div></section>';
}
function render() {
  sound.setMood(page==='Battle'?'sea':'port');
  document.body.classList.toggle('deckview',page==='Battle' && deckView);
  header();
  const screens={Dockyard:dockyard,Officers:officers,Fleet:fleet,Chart:chart,Journal:journal,Battle:battleView};
  $('#station').innerHTML=(page==='Battle'?'':ending())+screens[page]();
  marginNotes();
  $('#practice-exit').hidden=!(practice && page==='Battle');
  $('#signal-reader').textContent=page==='Battle'?replay.events[frame].text+' '+watch.caption(replay,frame):'';
  if(page==='Battle') animateEngagement($('.battlevisual svg'),segment/1800);
  if(page==='Officers') {
    const list=$('.roster'),selected=list.querySelector('.selected');
    if(selected) list.scrollTop=Math.max(0,selected.offsetTop-list.firstElementChild.offsetTop-list.clientHeight+selected.offsetHeight);
  }
}
function visit(next) {
  if(!tabs.includes(next)) return;
  cancelAnimationFrame(raf);clearTimeout(toastTimer);$('#toast').textContent='';page=next;
  if(watch.active(s)) {Object.assign(s.firstWatch,{station:page,officer:who,ship:shipId});save();}
  render();window.scrollTo(0,0);
}
function dialog(k,title,body,closable=true) {
  const d=$('#desk');
  d.setAttribute('aria-label',title);
  d.innerHTML='<div class="dialoghead"><div><div class="kicker">'+k+'</div><h2>'+esc(title)+'</h2></div>'+(closable?btn('close','×','close','aria-label="Close dialog"'):'')+'</div><div class="dialogbody">'+body+'</div>';
  if(!d.open) d.showModal();
}
function foundingSheet(training=false) {
  const current=s.people.find(p=>p.id===s.captain);
  dialog('Wickwater  /  Articles of command',training?'Sign practice articles':'Sign the company roll',
    '<p>A stolen, damaged cutter. Two sworn hands. An abandoned dockyard to call home. Take the Gull and Cinder seals, then break the Crown blockade.</p>'+
    (training?note('A separate three-month voyage in this tab. Return to your saved company at any time.'):firstRun?'':note('Signing these articles replaces your current company.',true))+
    '<form id="articles" data-practice="'+training+'">'+nameField('captainName','Captain’s name',training?current.name:'Kit Rook')+nameField('shipName','Name of the stolen cutter',training?s.ships[0]?.name||'Wick Finch':'Wick Finch')+
    (training?'':'<label class="guidechoice"><input type="checkbox" id="guided" '+(firstRun || watch.active(s)?'checked':'')+'> Guide my first three months</label>')+
    '<div class="endbar">'+(firstRun?'':'<button type="button" data-act="close" class="tiny">Keep current company</button>')+
    '<button class="primary" type="submit">'+(training?'Launch practice voyage →':'Found company →')+'</button></div></form>',!firstRun);
}
function guide() {
  dialog('The pilot’s companion','Field guide',
    (practice?btn('leavePractice','Return to my campaign','button'):btn('practice','Replay first watch · separate practice voyage…','button'))+
    '<h3>Your first tide</h3><p>'+esc(s.people.find(p=>p.id===s.captain).name)+' starts with recruiting orders, Ada patches '+esc(s.ships.find(b=>b.id===1)?.name||'the stolen cutter')+', and Bram scouts Tallow Reach. Keep these starting orders or revise them in the Dockyard. End month resolves the watch.</p>'+
    '<h3>Put a crew to sea</h3><p>Open the Chart, choose a target and muster a watch. Click an officer below the chart to choose a ship and station. A skipper can work their specialty anywhere aboard. Other specialists need the matching station.</p>'+
    '<h3>Win the free port</h3><p>Take the seals at Gull Narrows and Cinder Sound, then defeat the Crown at the Iron Gate. The Crown comes for your harbor in month 36 if you wait. Breaking that final siege also wins. Recruit officers, patch hulls and restore crew and powder. A tier II yard can launch a brig.</p>'+
    '<h3>Mind the home watch</h3><p>In a warned attack month, guard a ship with an officer. Ships at sea cannot defend. Defeats and unpaid wages erode your officers’ loyalty. Give keepsakes at the Mess. As captain, your own loyalty is never in question.</p>'+
    '<p class="muted">Progress saves in this browser after each decision. Use 1–5 to change stations, Tab and Enter for controls, and Escape to close a sheet.</p>'+
    '<div class="endbar">'+(practice?'':btn('new','New company…','tiny'))+btn('close','Back to the watch','button')+'</div>');
}
function defaultOrder(job,old={}) {
  return {job,ship:s.ships.some(b=>b.id===old.ship)?old.ship:s.ships[0]?.id,role:old.role||'Skipper',attr:old.attr||'leadership',type:old.type||'Cutter',target:old.target??s.target,...(job==='build' && old.name?{name:old.name}:{})};
}
function startEdit(id,override={},choose=false) {
  if(s.status!=='playing') return toast('The campaign has ended.');
  const p=s.people.find(x=>x.id===id);
  if(!p || p.hurt) return toast('This officer is recovering until next month.');
  editId=p.id;edit={...defaultOrder(s.orders[id]?.job||'defend',s.orders[id]),...override,choose};editSheet();
}
function editSheet() {
  const p=s.people.find(x=>x.id===editId),j=edit.job,b=s.ships.find(x=>x.id===edit.ship);
  if(p.id===s.captain && edit.attr==='loyalty') edit.attr='leadership';
  const c=orderCost(s,edit);
  const hints={
    repair:'Restore up to '+(12+Math.round(engineering(p)*.45))+' current hull. Maximum hull stays fixed.',
    guns:b?'Add up to '+(3+Math.floor(engineering(p)/17))+' gun power. '+b.name+' has room for '+Math.max(0,fittingLimits(s,b).guns-b.guns)+' more at this yard.':'Choose a hull.',
    armor:b?'Add up to '+(9+Math.floor(engineering(p)/5))+' max hull and 2 armor. Current yard limits: '+fittingLimits(s,b).max+' max hull and '+fittingLimits(s,b).armor+' armor.':'Choose a hull.',
    supply:'Load up to 7 powder and muster '+(8+Math.floor(p.charisma/10))+' hands, within ship limits.',
    build:'Launch a ship this month. Engineering sets its starting condition. Your tier '+s.yard+' yard has '+(s.yard+2-s.ships.length)+' free berths.',
    yard:'Add a berth, unlock a larger ship class and restore one harbor integrity. Maximum tier III.',
    recruit:Math.round(hireChance(p)*100)+'% chance to sign a new officer. Charisma also raises the quality of recruits.',
    train:'Spend the month improving one attribute. High leadership helps. Gains taper as mastery rises.',
    recon:'Improve information and initiative for this water. Intelligence and Lookouts gather more intel.',
    raid:'Sail to '+waters[s.target].name+'. Each participating ship costs 2 coin in provisions. A ship with no appointed skipper follows its ranking officer.',
    defend:'Keep this ship home against the warned raid in month '+s.alarm+'. A ship ordered to sea cannot guard the harbor.',
    trade:'Earn '+(6+s.yard+Math.floor(p.charisma/9))+' coin by running the packet ferry.',
    timber:'Bring in '+(5+Math.floor(engineering(p)/9))+' timber from the wreck strand.',
  };
  let body=edit.choose?field('editperson','Assign officer',s.people.filter(p=>!p.hurt).map(p=>[p.id,p.name+' · '+orderText(p)]),p.id):'<div class="inline">'+face(p)+'<span><strong>'+p.trait+'</strong><br><small>'+specialties[p.trait]+'</small></span></div>';
  body+=field('job','Monthly order',Object.entries(jobs).map(([key,v])=>[key,v[0]]),j);
  if(watch.active(s)) body+='<div class="watchstats">'+attributes.filter(a=>a!=='loyalty').map(a=>'<span>'+cap(a)+' <b>'+p[a]+'</b></span>').join('')+'</div>';
  if(['repair','guns','armor','supply','raid','defend'].includes(j)) body+=field('ordership','Ship',s.ships.map(b=>[b.id,b.name+' · '+b.hp+'/'+b.max+' hull']),edit.ship);
  if(['raid','defend'].includes(j)) body+=field('role','Shipboard station',roles.map(r=>[r,r]),edit.role);
  if(j==='train') body+=field('attr','Attribute',attributes.filter(a=>a!=='loyalty' || p.id!==s.captain).map(a=>[a,cap(a)+' · '+p[a]]),edit.attr);
  if(j==='build') body+=field('type','Hull to lay down',Object.entries(hulls).filter(([,h])=>h.level<=s.yard).map(([k,h])=>[k,k+' · '+h.max+' hull / '+h.guns+' guns']),edit.type);
  if(j==='build') body+=nameField('launchName','Launch name (optional)',edit.name||'','Shipwright’s choice');
  if(j==='recon') body+=field('intel','Charted water',waters.map((w,i)=>[i,w.name]),edit.target);
  body+=note(esc(hints[j]))+'<p class="muted" style="margin-top:9px">Loyalty '+(p.id===s.captain?'— · Captain’s oath':p.loyalty+' · '+Math.round(Math.max(0,49-p.loyalty)*.55)+'% refusal risk')+'</p>';
  const noShip=!b && ['repair','guns','armor','supply','raid'].includes(j);
  body+='<div class="endbar"><div><span class="smallcap">Order cost</span><br><b>'+c[0]+' coin · '+c[1]+' timber</b></div>'+btn('write','Set order','primary green',noShip?'disabled':'')+'</div>';
  dialog('The monthly watch',p.name,body);
}
function shoreOrders() {
  const available=s.people.filter(p=>!p.hurt);
  const chips=[...available],b=best(s.ships,b=>b.max-b.hp);
  function take(job,score,other) {
    const p=best(chips,score);if(!p)return;
    setOrder(s,p.id,defaultOrder(job,other));chips.splice(chips.indexOf(p),1);
  }
  if(s.month===s.alarm && s.ships.length) take('defend',p=>p.leadership,{ship:best(s.ships,b=>b.hp*b.guns).id});
  if(b && b.hp<b.max) take('repair',engineering,{ship:b.id});
  const dry=best(s.ships,b=>14-b.ammo+(b.capacity-b.crew)/3);
  if(dry && (dry.ammo<7 || dry.crew<dry.capacity*.7)) take('supply',p=>p.charisma,{ship:dry.id});
  if(!s.ships.length && s.coin>=30 && s.wood>=19) take('build',engineering,{type:'Cutter'});
  if(s.people.length<6) take('recruit',p=>p.charisma,{});
  if(chips.length>1 && s.rivals[s.target].intel<2) take('recon',p=>p.intelligence,{target:s.target});
  for(const p of chips) setOrder(s,p.id,{job:s.wood<20 && p.engineering>=40?'timber':'trade'});
}
function processMonth() {
  clearTimeout(toastTimer);$('#toast').textContent='';
  $('#desk').close();s.lastOrders=structuredClone(s.orders);endMonth(s);watch.newMonth(s);reportIndex=0;
  if(s.firstWatch?.enabled) s.firstWatch.station='Journal';
  save();
  sound.cue(s.status==='victory'?'victory':'month');
  if(s.battles.length) startReplay(0);else visit('Journal');
}
function startReplay(i) {
  if(!s.battles[i]) return;
  issue=i;replay=s.battles[i];page='Battle';frame=0;segment=0;previousTime=0;
  paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  cancelAnimationFrame(raf);render();sound.cue('sight');window.scrollTo(0,0);if(!paused) raf=requestAnimationFrame(tick);
}
function tick(now) {
  if(page!=='Battle' || paused) return;
  if(!paused && frame<replay.events.length-1) {
    segment+=Math.min(180,previousTime?now-previousTime:0)*speed;
    if(segment>=1800) {segment=0;frame++;drawSignal();sound.cue(replay.events[frame].kind);}
  }
  animateEngagement($('.battlevisual svg'),Math.min(1,segment/1800));
  previousTime=now;if(frame<replay.events.length-1) raf=requestAnimationFrame(tick);
}
function drawSignal() {
  const action=document.activeElement.closest('#station [data-act]')?.dataset.act;
  $('#station').innerHTML=battleView();
  if(action) $('#station [data-act="'+action+'"]')?.focus({preventScroll:true});
  $('#signal-reader').textContent=replay.events[frame].text+' '+watch.caption(replay,frame);
  animateEngagement($('.battlevisual svg'),segment/1800);
}
function advance() {
  if(frame<replay.events.length-1) {frame++;segment=paused?1500:0;drawSignal();sound.cue(replay.events[frame].kind);}
  else if(issue+1<s.battles.length) startReplay(issue+1);else visit('Journal');
}
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-page],[data-act],[data-water]');
  if(!el) return;
  if(el.dataset.page) return visit(el.dataset.page);
  if(el.dataset.water!==undefined) {s.target=Number(el.dataset.water);save();render();return;}
  const act=el.dataset.act,id=Number(el.dataset.id),i=Number(el.dataset.index);
  if(act==='close') return $('#desk').close();
  if(act==='guide') return guide();
  if(act==='practice') return foundingSheet(true);
  if(act==='leavePractice' && practice) {
    sessionStorage.removeItem(practiceSlot);
    location.reload();return;
  }
  if(act==='fold') {
    s.firstWatch.enabled=false;save();render();return;
  }
  if(act==='leaf' || act==='resumeLeaf' || act==='plot') {
    const index=act==='plot'?3:act==='resumeLeaf'?s.firstWatch.bookmark:i;
    const lesson=watch.turnPage(s,index);
    if(index===7) who=best(s.people.filter(p=>p.id!==s.captain),p=>-p.loyalty)?.id||s.captain;
    visit(lesson?.page||'Chart');
    const card=$('.pilotcard');
    if(card) {card.tabIndex=-1;card.focus();}
    return;
  }
  if(act==='draftVoyage' && firstPassage()) {
    const draft={...s,people:availableForDraft(),orders:structuredClone(s.orders)};
    recommendRaid(draft);
    for(const p of draft.people) if(draft.orders[p.id]?.job==='raid') setOrder(s,p.id,draft.orders[p.id]);
    s.lead=draft.lead;
    watch.turnPage(s,5);save();render();
    const control=$('.pilotcard button,.passagebar button');
    control?.focus();
    return;
  }
  if(act==='reviewStations') {$('#station [data-act="raidOrder"]')?.focus();return;}
  if(act==='sound' || act==='music') {
    sound.toggle(act).then(()=>{
      const enabled=act==='music'?sound.music:sound.enabled;
      for(const button of document.querySelectorAll('[data-act="'+act+'"]')) {
        button.textContent=(act==='music'?'Music':'SFX')+(enabled?' on':' off');
        button.setAttribute('aria-pressed',String(enabled));
      }
    }).catch(()=>toast('Sound output is unavailable in this browser.'));
    return;
  }
  if(act==='new') return foundingSheet();
  if(act==='rename') {
    const b=s.ships.find(b=>b.id===id);
    if(b) dialog('Fleet register','Rename ship','<form id="register" data-id="'+id+'">'+nameField('registeredName','Registered name',b.name)+'<div class="endbar"><button type="button" class="tiny" data-act="close">Cancel</button><button class="primary">Enter name</button></div></form>');
    return;
  }
  if(act==='person') {who=id;if(watch.active(s)) {s.firstWatch.officer=id;save();}return render();}
  if(act==='boat') {shipId=id;if(watch.active(s)) {s.firstWatch.ship=id;save();}return render();}
  if(act==='edit') return startEdit(id);
  if(act==='raidOrder') return startEdit(id,{job:'raid'});
  if(act==='shipJob') {const p=best(s.people.filter(p=>!p.hurt),engineering);if(p)return startEdit(p.id,{job:el.dataset.job,ship:id||s.ships[0]?.id},true);return toast('All officers are in the infirmary.');}
  if(act==='write') {
    setOrder(s,editId,defaultOrder(edit.job,edit));
    if(firstPassage()) s.firstWatch.ashore=[...new Set([...(s.firstWatch.ashore||[]),editId])];
    $('#desk').close();save();render();sound.cue('write');return toast('Order entered in the monthly watch.');
  }
  if(act==='gift') {const t=gift(s,i,id);save();render();return toast(t||'Gift unavailable.');}
  if(act==='report') {reportIndex=i;return render();}
  if(act==='replay') return startReplay(i);
  if(act==='viewmode') {deckView=!deckView;return render();}
  if(act==='pause') {paused=!paused;cancelAnimationFrame(raf);previousTime=0;render();if(!paused) raf=requestAnimationFrame(tick);return;}
  if(act==='speed') {speed=speed===1?2:speed===2?4:1;return render();}
  if(act==='next') return advance();
  if(act==='skip') {if(frame<replay.events.length-1) {frame=replay.events.length-1;segment=0;return render();}return advance();}
  if(s.status!=='playing') return toast('The campaign has ended.');
  if(act==='shore') {shoreOrders();save();render();return toast('Shore work drafted. Every order can be revised.');}
  if(act==='repeat') {for(const p of s.people) {const old=s.lastOrders?.[p.id];if(old && (!old.ship || s.ships.some(b=>b.id===old.ship))) setOrder(s,p.id,old);}save();render();return toast('Available officers resumed their previous orders.');}
  if(act==='muster') {recommendRaid(s);save();render();return toast('Watch mustered. Review the shipboard stations below the chart.');}
  if(act==='resolve') {
    const cost=costs(),warnings=[];
    if(cost[0]>s.coin || cost[1]>s.wood) warnings.push('The orders exceed your stores. Orders resolve in company-roll order and unfunded work is deferred.');
    if(s.month===s.alarm && !expedition(s,'defend').length) warnings.push('Raiders arrive this month and no crewed ship is guarding the port.');
    if(expedition(s).length && s.target===3 && !readyForGate(s)) warnings.push('The Crown passage is locked. This expedition cannot depart.');
    if(warnings.length) return dialog('Before the tide turns','Review the watch',warnings.map(w=>note(w,true)).join('')+'<div class="endbar">'+btn('close','Revise orders','button')+btn('confirmMonth','Resolve anyway','primary')+'</div>');
    return processMonth();
  }
  if(act==='confirmMonth') return processMonth();
});
$('#desk').addEventListener('cancel',e=>{if(firstRun) e.preventDefault();});
$('#desk').addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='articles') {
    const training=e.target.dataset.practice==='true';
    const company=campaign(firstRun?s.seed:training?openingSeed():crypto.getRandomValues(new Uint32Array(1))[0],$('#captainName').value,$('#shipName').value);
    watch.begin(company,training || $('#guided').checked);
    if(training) {
      try {
        if((!savedLocally || !localStorage.getItem(slot)) && !save()) return;
        sessionStorage.setItem(practiceSlot,JSON.stringify({version:1,company}));
      }
      catch {return toast('This tab cannot save a separate practice voyage.');}
      practice=true;
    }
    s=company;
    firstRun=false;who=s.captain;shipId=s.ships[0].id;reportIndex=0;replay=null;
    $('#desk').close();save();visit('Dockyard');
  } else if(e.target.id==='register') {
    renameShip(s,Number(e.target.dataset.id),$('#registeredName').value);
    $('#desk').close();save();render();
  }
});
$('#desk').addEventListener('close',()=>{if(!$('#desk').open) edit=null;});
$('#desk').addEventListener('input',e=>{if(e.target.id==='launchName') edit.name=e.target.value;});
document.addEventListener('change',e=>{
  const id=e.target.id,v=e.target.value;
  if(e.target.matches('input')) return;
  if(id==='water') {s.target=Number(v);save();render();return;}
  if(id==='load') {s.load=v;save();render();return;}
  if(id==='commander') {s.lead=Number(v);save();render();return;}
  if(!$('#desk').open || !edit) return;
  if(id==='editperson') editId=Number(v);
  if(id==='job') edit.job=v;
  if(id==='ordership') edit.ship=Number(v);
  if(id==='role') edit.role=v;
  if(id==='attr') edit.attr=v;
  if(id==='type') edit.type=v;
  if(id==='intel') edit.target=Number(v);
  editSheet();document.getElementById(id)?.focus();
});
document.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey || $('#desk').open || /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if(/^[1-5]$/.test(e.key)) {e.preventDefault();visit(tabs[Number(e.key)-1]);}
});
render();
if(firstRun) foundingSheet();else if(needsMigration) save();
}
