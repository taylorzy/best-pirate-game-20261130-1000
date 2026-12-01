const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {mkdirSync}=require('node:fs');
const {chromium}=require(process.env.WICKWATER_PLAYWRIGHT||'playwright-core');

async function play() {
  const {plan}=await import('./campaigns.mjs');
  const {endMonth}=await import('../game/month.mjs');
  const dir=path.resolve(process.argv[2]),seed=Number(process.argv[3]||1731);
  const passive=process.argv.includes('--stay-ashore');
  mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.WICKWATER_CHROME,headless:true,args:['--disable-background-networking']});
  try {
    const ctx=await browser.newContext({offline:true,viewport:{width:1280,height:870},deviceScaleFactor:1,reducedMotion:'reduce'});
    const page=await ctx.newPage(),errors=[],remote=[],captures=[],months=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',r=>{if(/^https?:/.test(r.url())) remote.push(r.url());});
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wickwater.freeport.1')).company);
    const go=name=>page.locator('.tabs [data-page="'+name+'"]').click();
    const click=(act,id)=>page.locator('[data-act="'+act+'"]'+(id===undefined?'':'[data-id="'+id+'"]')).first().click();
    async function select(id,value) {
      const field=page.locator('#'+id);
      if(await field.count() && await field.inputValue()!==String(value)) await field.selectOption(String(value));
    }
    async function capture(name) {
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.locator('#toast').filter({hasText:/\S/}).waitFor({state:'hidden'});
      const target=path.join(dir,name+'.jpg');
      await page.screenshot({path:target,type:'jpeg',quality:89});
      captures.push(target);
    }
    await page.goto(pathToFileURL(process.env.WICKWATER_DISTRIBUTION || path.resolve(__dirname,'../game/index.html')).href+'?seed='+seed);
    await page.getByLabel('Captain’s name').fill('Maren Vale');
    await page.getByLabel('Name of the stolen cutter').fill('Saffron Lark');
    await page.locator('#guided').uncheck();
    await page.getByRole('button',{name:'Found company'}).click();
    let company=await state(),developed=false,chart=false,cinder=false,officers=false;
    while(company.status==='playing' && company.month<=36) {
      const desired=structuredClone(company);
      if(passive) {for(const p of desired.people) desired.orders[p.id]={job:'trade'};}
      else plan(desired,'balanced');
      if(!officers && company.rivals.some(r=>r.seized) && company.cargo.length) {
        await go('Officers');const pilot=company.people.find(p=>p.name==='Linn Tern'||p.name==='Sable Rusk');
        if(pilot) await click('person',pilot.id);
        await capture('officers-month-'+company.month);officers=true;
      }
      if(!passive && company.cargo.length) {
        const loyal=company.people.filter(p=>!p.hurt && p.id!==company.captain).sort((a,b)=>a.loyalty-b.loyalty)[0];
        if(loyal) {await go('Officers');await click('person',loyal.id);await click('gift');}
      }
      await go('Dockyard');
      for(const p of desired.people.filter(p=>!p.hurt)) {
        const o=desired.orders[p.id];
        await click('edit',p.id);await select('job',o.job);
        if(o.ship) await select('ordership',o.ship);
        if(o.role) await select('role',o.role);
        if(o.attr) await select('attr',o.attr);
        if(o.type) await select('type',o.type);
        if(o.job==='build' && company.ships.length===1) await page.getByLabel('Launch name').fill('Evening Heron');
        if(o.target!==undefined) await select('intel',o.target);
        await click('write');
      }
      if(!developed && company.ships.length>=2 && company.yard>=2 && company.people.length>=4) {
        await capture('yard-month-'+company.month);developed=true;
      }
      await go('Chart');await select('water',desired.target);await select('commander',desired.lead);
      if(!chart && desired.target>=1 && Object.values(desired.orders).some(o=>o.job==='raid')) {
        await capture('chart-month-'+company.month);chart=true;
      }
      if(!cinder && desired.target===2 && Object.values(desired.orders).some(o=>o.job==='raid')) {
        await capture('cinder-chart-month-'+company.month);cinder=true;
      }
      const pre=await state(),expected=structuredClone(pre);endMonth(expected);
      await click('resolve');
      if(await page.locator('#desk').isVisible()) await click('confirmMonth');
      const after=await state();
      assert.equal(after.month,company.month+1);
      assert.deepEqual(after.ships,expected.ships);
      assert.equal(after.coin,expected.coin);
      assert.equal(after.status,expected.status);
      for(const [index,battle] of after.battles.entries()) {
        const mixed=new Set(battle.initial.map(b=>b.type)).size>1;
        const candidates=battle.events.map((e,i)=>({e,i})).filter(({e})=>e.kind==='hit' && e.from>0 && e.units.find(u=>u.id===e.to)?.hp>0);
        if(mixed && !battle.defense && candidates.length && captures.filter(f=>f.includes('engagement-')).length<4) {
          const shot=candidates.find(({e})=>e.critical)||candidates[Math.floor(candidates.length/2)];
          for(let n=0;n<shot.i;n++) await click('next');
          await capture('engagement-'+company.month+'-'+index);
        }
        await click('skip');await click('skip');
      }
      months.push({month:company.month,ships:after.ships.length,officers:after.people.length,coin:after.coin,wood:after.wood,yard:after.yard,
        battles:after.battles.map(b=>({name:b.name,won:b.won,signals:b.events.length}))});
      company=after;
    }
    await page.locator('.ending').waitFor();
    assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);assert.notEqual(company.status,'playing');
    if(passive) {
      assert.equal(company.status,'defeat');assert.equal(company.month-1,20);
      assert.equal(company.wins,0);
    } else if(seed===1731) {
      assert.equal(company.status,'victory');assert.equal(company.month-1,21);
      assert.equal(company.battles.at(-1).name,'The Iron Gate');
    }
    console.log(JSON.stringify({seed,policy:passive?'stay ashore':'balanced',status:company.status,ended:company.month-1,at:new Date().toISOString(),months,captures,remote,errors},null,2));
  } finally {await browser.close();}
}
play().catch(e=>{console.error(e);process.exitCode=1;});
