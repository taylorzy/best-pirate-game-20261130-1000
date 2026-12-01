const assert = require('node:assert/strict');
const path = require('node:path');
const {mkdirSync} = require('node:fs');
const {pathToFileURL} = require('node:url');
const {performance} = require('node:perf_hooks');
const {chromium} = require(process.env.WICKWATER_PLAYWRIGHT || 'playwright-core');
require('../game/company.js');
require('../game/engagement.js');
require('../game/month.js');

const mainKey = 'wickwater.freeport.1';
const practiceKey = 'wickwater.first-watch.practice';
const address = pathToFileURL(process.env.WICKWATER_DISTRIBUTION || path.resolve(__dirname,'../game/index.html')).href;
const directory = process.argv[2];
const faults = [], network = [], failures = [];

async function open(browser, width=1280, seed=1731) {
  const context = await browser.newContext({offline:true, reducedMotion:'reduce', viewport:{width,height:870}});
  const page = await context.newPage();
  page.setDefaultTimeout(4500);
  page.on('pageerror', e=>faults.push(e.message));
  page.on('request', r=>{if(/^https?:/.test(r.url())) network.push(r.url());});
  page.on('requestfailed', r=>failures.push(r.url()));
  await page.addInitScript(()=>{
    window.clicks=[];
    document.addEventListener('click',e=>{
      if(e.isTrusted) window.clicks.push(e.target.closest('button')?.textContent.trim() || e.target.id || e.target.tagName);
    },true);
  });
  await page.goto(address+'?seed='+seed);
  const act=(name,extra='')=>page.locator('[data-act="'+name+'"]'+extra+':visible').first().click();
  const go=name=>page.locator('.tabs [data-page="'+name+'"]').click();
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),mainKey);
  const state=async(practice=false)=>JSON.parse(practice?
    await page.evaluate(key=>sessionStorage.getItem(key),practiceKey):await raw()).company;
  return {page,context,act,go,state,raw};
}
const found = page=>page.getByRole('button',{name:'Found company'}).click();
const leaf = (act,n)=>act('leaf','[data-index="'+n+'"]');
async function capture(page,name) {
  if(!directory) return;
  mkdirSync(directory,{recursive:true});
  await page.screenshot({path:path.join(directory,name+'.jpg'),type:'jpeg',quality:88});
}
function sameResolution(before,after) {
  const expected=structuredClone(before);
  WickMonth.endMonth(expected);
  const persisted=JSON.parse(JSON.stringify(expected));
  for(const key of ['month','ships','people','history','battles','seed','wins','coin','wood','cargo']) {
    assert.deepEqual(after[key],persisted[key],key);
  }
}
async function guided(browser) {
  const {page,context,act,go,state}=await open(browser);
  const read=new Set();
  const reading=async selector=>{
    for(const part of await page.locator(selector).allInnerTexts()) read.add(part.trim());
  };
  const t0=performance.now();
  await reading('#desk p');
  assert(await page.locator('#guided').isChecked());
  await page.locator('#captainName').click();
  await page.locator('#captainName').fill('Maren Vale');
  await page.locator('#shipName').click();
  await page.locator('#shipName').fill('Saffron Lark');
  await found(page);
  await reading('.pilotcard');
  assert.equal(await page.locator('.pilotmark').getAttribute('data-id'),'3');
  await capture(page,'dockyard-first-watch');
  await leaf(act,1);
  await reading('.pilotcard');
  await leaf(act,2);
  await reading('.pilotcard');
  await act('shore');
  await act('edit','[data-id="4"]');
  await reading('#desk .inline,#desk .watchstats');
  await page.keyboard.press('Tab');
  assert(await page.locator('#job').evaluate(el=>document.activeElement===el));
  await page.keyboard.press('Home');
  await page.keyboard.press('m');
  assert.equal(await page.locator('#job').inputValue(),'supply');
  await reading('#desk .note,#desk .endbar');
  await act('write');
  const first=await state();
  assert.equal(first.orders[4].job,'supply');
  await act('resolve');
  const second=await state();
  sameResolution(first,second);
  for(const line of second.history[0].lines.slice(0,second.history[0].shoreCount)) {
    assert(await page.getByText(line,{exact:true}).first().isVisible());
  }
  await reading('.pilotcard,.reportlist li:visible');
  assert.match(await page.locator('.pilotcard').innerText(),/No orders deferred/);
  const plotClicks=await page.evaluate(()=>clicks.length);
  await act('plot');
  await reading('.pilotcard');
  await leaf(act,4);
  await reading('.pilotcard');
  await act('draftVoyage');
  await reading('.pilotcard');
  assert.match(await page.locator('#commander option:checked').innerText(),/Maren Vale/);
  const preBattle=await state();
  assert(Object.values(preBattle.orders).some(o=>o.role==='Guns'));
  await page.locator('.pilotcard [data-act=resolve]').click();
  const battleClicks=await page.evaluate(()=>clicks.length);
  const third=await state();
  sameResolution(preBattle,third);
  const battle=third.battles[0], captions=new Map();
  assert.equal(battle.name,'Tallow Reach');
  assert.equal(battle.month,2);
  assert.equal(battle.initial[0].name,'Saffron Lark');
  assert.equal(battle.initial[0].hp,preBattle.ships[0].hp);
  const inspect=async(index)=>{
    const event=battle.events[index], line=await page.locator('.signalstrip h2').innerText();
    assert.equal(line,event.text);
    const caption=await page.locator('.signalcaption').innerText();
    assert(caption.length>10);
    assert((await page.locator('#signal-reader').textContent()).includes(line));
    if(event.kind==='hit') assert(caption.includes(event.units.find(u=>u.id===event.to).hp+' hull'));
    const record={index,kind:event.kind,line,caption};
    if(captions.has(index)) assert.deepEqual(captions.get(index),record);
    captions.set(index,record);
    await reading('.signalstrip h2,.signalcaption');
  };
  await inspect(0);
  await act('next');
  await inspect(1);
  assert.match(captions.get(1).caption,/First shot/);
  await capture(page,'first-expedition');
  await act('skip');
  await inspect(battle.events.length-1);
  await act('skip');
  await reading('.pilotcard,.reportlist li:visible');
  const prize=third.history[0].lines.find(l=>l.includes('prize:'));
  assert(battle.won && prize && (await page.locator('.pilotcard').innerText()).includes(prize));
  await leaf(act,7);
  await reading('.pilotcard,.inventory');
  assert.match(await page.locator('.officerhero h2').innerText(),/Bram Kettle/);
  await act('person','[data-id="3"]');
  assert.match(await page.locator('.pilotcard p').innerText(),/Keel book.*Ada Flint.*engineering/);
  await reading('.pilotcard p');
  await capture(page,'strongbox-first-prize');
  const book=third.cargo.indexOf(2);
  assert(book>=0);
  await act('gift','[data-index="'+book+'"]');
  const durationMs=Math.round(performance.now()-t0);
  const clicks=await page.evaluate(()=>window.clicks);
  const invested=await state();
  const ada=invested.people.find(p=>p.id===3), beforeAda=third.people.find(p=>p.id===3);
  assert.equal(ada.engineering,beforeAda.engineering+11);
  assert.equal(ada.loyalty,beforeAda.loyalty+10);
  assert.equal(invested.cargo.length,third.cargo.length-1);
  const words=Array.from(read).join(' ').split(/\s+/).filter(Boolean).length;
  await go('Journal');
  await act('replay');
  for(let i=0;i<battle.events.length;i++) {
    if(i) await act('next');
    await inspect(i);
  }
  await act('skip');
  const repeated=await state();
  assert.equal(captions.size,battle.events.length);
  for(const k of ['ships','history','cargo','people','seed','coin','wood','wins']) assert.deepEqual(repeated[k],invested[k]);
  await leaf(act,6);
  await page.locator('.pilotcard [data-act=shipJob]').click();
  await act('write');
  const repair=await state();
  await act('resolve');
  const fourth=await state();
  sameResolution(repair,fourth);
  assert(fourth.history[0].lines.some(l=>l.includes('Mustered') && l.includes('Saffron Lark')));
  assert.equal(await page.locator('.pilotcard').count(),0);
  await context.close();
  return {seed:1731,firstOrders:first.orders,firstReturn:second.history[0],battleReturn:third.history[0],signals:[...captions.values()].sort((a,b)=>a.index-b.index),
    reinvestment:{item:'Keel book',officer:ada.name,engineering:[beforeAda.engineering,ada.engineering],loyalty:[beforeAda.loyalty,ada.loyalty],followingReturn:fourth.history[0]},
    pace:{trustedClicks:clicks.length,clicks,additionalInputs:'Two text fills and Tab, Home, m for the order selector',dispatchToBattleClicks:battleClicks-plotClicks,
      automationMs:durationMs,readingWords:words,wordsPerMinute:160,readingSeconds:Math.ceil(words*60/160),decisionAllowanceSeconds:25}};
}

async function practiceRun(browser) {
  const {page,context,act,go,raw,state}=await open(browser,360);
  const {plan}=await import('./campaigns.mjs');
  const legacy=WickCompany.campaign(1731,'Veteran Orra','Keel Swan');
  while(legacy.month<15) {plan(legacy,'balanced');WickMonth.endMonth(legacy);}
  assert.equal(legacy.status,'playing');
  const original=JSON.stringify({version:1,company:legacy});
  await page.evaluate(([key,body])=>localStorage.setItem(key,body),[mainKey,original]);
  await page.reload();
  assert.equal(await page.locator('.pilotcard,.passagebar').count(),0);
  assert.equal(await raw(),original);
  await act('guide');await act('practice');await page.keyboard.press('Escape');
  assert.equal(await raw(),original);
  assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),practiceKey),null);
  await act('guide');await act('practice');
  await page.getByRole('button',{name:'Launch practice voyage'}).focus();
  await page.keyboard.press('Enter');
  assert.equal((await state(true)).month,1);
  const next=page.locator('[data-act=leaf][data-index="1"]');
  await next.focus();await page.keyboard.press('Enter');
  assert.equal((await state(true)).firstWatch.bookmark,1);
  await page.reload();
  assert.match(await page.locator('.pilotcard h3').innerText(),/Bring more hands/);
  await leaf(act,0);
  await page.keyboard.press('3');
  assert(await page.getByRole('heading',{name:'The fleet register'}).isVisible());
  await act('resumeLeaf');
  assert(await page.getByRole('heading',{name:'Lantern Dockyard'}).isVisible());
  const month1=await state(true);
  await act('resolve');
  sameResolution(month1,await state(true));
  await act('plot');await act('draftVoyage');
  const draft=await state(true);
  await leaf(act,4);await leaf(act,3);await leaf(act,2);
  assert.match(await page.locator('.pilotcard .tag').innerText(),/Earlier note/i);
  assert.equal(await page.locator('.pilotcard [data-act=resolve]').count(),0);
  assert.deepEqual((await state(true)).orders,draft.orders);
  await page.getByRole('button',{name:'Return to month 2'}).click();
  await leaf(act,4);await leaf(act,5);
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await capture(page,'practice-narrow-chart');
  await page.locator('.pilotcard [data-act=resolve]').click();
  assert(await page.locator('.battlevisual').isVisible());
  assert(await page.locator('#practice-exit').isVisible());
  assert.equal(await raw(),original);
  await page.reload();
  assert.equal((await state(true)).month,3);
  assert(await page.getByRole('heading',{name:'Month 2 dispatch'}).isVisible());
  await leaf(act,7);
  const beforeGift=await state(true);
  const receiver=Number(await page.locator('[data-act=gift]:enabled').first().getAttribute('data-id'));
  await act('gift');
  const giftReturn=await state(true);
  assert.equal(giftReturn.cargo.length,beforeGift.cargo.length-1);
  assert(giftReturn.people.find(p=>p.id===receiver).loyalty>beforeGift.people.find(p=>p.id===receiver).loyalty);
  await go('Journal');
  await act('resolve');
  assert.equal((await state(true)).month,4);
  assert.equal(await page.locator('.pilotcard').count(),0);
  await act('leavePractice');
  await page.waitForFunction(key=>!sessionStorage.getItem(key),practiceKey);
  await page.getByRole('heading',{name:'Lantern Dockyard'}).waitFor();
  assert.equal(await raw(),original);
  assert.equal(await page.locator('.practicebar').count(),0);
  await context.close();
  return {legacyMonth:legacy.month,storedBytes:Buffer.byteLength(original),exactRestoration:true,practiceMonths:[1,2,3],reloads:2,width:360};
}

async function alternative(browser,sail) {
  const {page,context,act,go,state}=await open(browser,390);
  if(!sail) await page.locator('#guided').uncheck();
  await found(page);
  if(sail) await act('fold');
  await page.reload();
  assert.equal(await page.locator('.pilotcard,.pilotmark').count(),0);
  assert.equal((await state()).firstWatch.enabled,false);
  await act('edit','[data-id="3"]');
  await page.locator('#job').selectOption('build');
  await act('write');
  await act('resolve');await act('confirmMonth');
  const report=(await state()).history[0];
  assert(report.lines.some(l=>l.includes('Order deferred')));
  assert.equal(await page.locator('.pilotcard,.pilotmark').count(),0);
  assert.match((await page.locator('.reportlist').allInnerTexts()).join(' '),/Order deferred/);
  assert.match(await page.locator('.passagebar').innerText(),/Plan a naval battle/);
  await act('plot');assert.equal(await page.locator('#water').inputValue(),'0');
  await page.locator('#water').selectOption('2');
  await go('Dockyard');await act('edit','[data-id="2"]');
  await page.locator('#job').selectOption(sail?'trade':'defend');
  await act('write');
  const ashore=(await state()).orders[2];
  if(sail) {
    await act('plot');
    await act('draftVoyage');
    const draft=await state();
    assert.equal(draft.target,2);assert.deepEqual(draft.orders[2],ashore);
    await act('raidOrder','[data-id="3"]');
    await page.locator('#role').selectOption('Lookout');
    await act('write');
    const deliberatelyChosen=(await state()).orders;
    await go('Dockyard');await act('plot');
    assert.deepEqual((await state()).orders,deliberatelyChosen);
    assert.equal(await page.locator('[data-act=draftVoyage]').count(),0);
  }
  const before=await state();
  await act('resolve');
  const after=await state();
  sameResolution(before,after);
  if(sail) {
    const b=after.battles[0];
    assert.equal(b.name,'Cinder Sound');assert.equal(b.won,false);
    await act('skip');assert.match(await page.locator('.signalcaption').innerText(),/recovery/);
    await act('skip');
    assert.match(await page.locator('.reportlist').first().innerText(),/Repulsed/);
    assert.equal(after.wins,0);
  } else assert.deepEqual(after.battles,[]);
  assert.equal(await page.locator('.pilotcard').count(),0);
  await context.close();
  return {mode:sail?'dismissed, alternate raid':'skipped at signing, stayed in port',deferred:report.lines.filter(l=>l.includes('deferred')),target:before.target,
    orders:before.orders,outcome:after.battles.map(b=>({water:b.name,won:b.won})),month:after.month};
}

async function repulsed(browser) {
  const {page,context,act,state}=await open(browser,390,411811);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await found(page);await act('resolve');
  const beforeClicks=await page.evaluate(()=>clicks.length);
  await act('plot');await act('draftVoyage');
  await page.locator('.pilotcard [data-act=resolve]').click();
  const directClicks=await page.evaluate(()=>clicks.length)-beforeClicks;
  assert.equal(directClicks,3);
  const after=await state(), b=after.battles[0];
  assert.equal(b.won,false);
  await page.locator('.signalcaption').filter({hasText:'First shot.'}).waitFor();
  await act('pause');
  assert.match(await page.locator('.signalcaption').innerText(),/no hull damage/);
  const kinds=new Set();
  for(let i=1;i<b.events.length;i++) {
    if(i>1) await act('next');
    const event=b.events[i];
    kinds.add(event.kind);
    assert.equal(await page.locator('.signalstrip h2').innerText(),event.text);
    if(event.kind==='dry') assert.match(await page.locator('.signalcaption').innerText(),/0 powder/);
  }
  await act('skip');
  const dispatch=await page.locator('.pilotcard').innerText();
  assert.match(dispatch,/Repulsed at Tallow Reach/);
  assert.match(dispatch,/hull \d+ → \d+/);
  assert(!after.history[0].lines.some(l=>l.includes('prize:')));
  await leaf(act,6);
  assert.equal(await page.locator('.pilotcard [data-act=shipJob]').getAttribute('data-job'),'repair');
  await context.close();
  return {seed:411811,directClicks,autoFirstShot:b.events[1].text,loggedKinds:[...kinds],dispatch};
}

async function main() {
  const browser=await chromium.launch({executablePath:process.env.WICKWATER_CHROME,args:['--disable-background-networking']});
  try {
    const results={browser:browser.version(),guided:await guided(browser),practice:await practiceRun(browser),
      alternatives:[await alternative(browser,false),await alternative(browser,true)],repulsed:await repulsed(browser),faults,network,failures};
    assert.deepEqual([faults,network,failures],[[],[],[]]);
    console.log(JSON.stringify(results,null,2));
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
