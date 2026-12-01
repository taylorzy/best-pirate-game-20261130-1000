const assert = require('node:assert/strict');
const {mkdirSync,statSync}=require('node:fs');
const path = require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.WICKWATER_PLAYWRIGHT||'playwright-core');

async function inspect(browser,address,captureDir,offline) {
  const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,offline});
  const page=await context.newPage(),requests=[],failures=[],errors=[],saved=[];
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>requests.push(req.url()));
  page.on('requestfailed',req=>failures.push(req.url()+' '+req.failure()?.errorText));
  const act=(a)=>page.locator('[data-act="'+a+'"]').first().click();
  const nav=(t)=>page.locator('.tabs [data-page="'+t+'"]').click();
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wickwater.freeport.1')).company);
  const snap=async name=>{
    if(!captureDir) return;
    await page.evaluate(()=>window.scrollTo(0,0));
    const output=path.join(captureDir,name+'.jpg');
    await page.screenshot({path:output,type:'jpeg',quality:88});
    assert(statSync(output).size<=262144);
    saved.push(output);
  };
  try {
    await page.goto(address+'?seed=1731');
    await page.getByRole('button',{name:'Found company'}).click();
    await page.getByRole('heading',{name:'Lantern Dockyard'}).waitFor();
    assert.equal((await state()).ships[0].hp,46);
    await snap('1-lantern-dockyard');
    await act('guide');await page.keyboard.press('Escape');
    await act('edit');await page.locator('#job').selectOption('train');await page.locator('#attr').selectOption('combat');
    await act('write');
    assert.equal((await state()).orders[2].attr,'combat');
    await act('edit');await page.locator('#job').selectOption('recruit');await act('write');
    await page.keyboard.press('2');
    await page.getByRole('heading',{name:'The officers’ mess'}).waitFor();
    await page.locator('[data-act=person][data-id="4"]').click();
    await snap('2-company-mess');
    const bram=(await state()).people[2].loyalty;
    await act('gift');assert.equal((await state()).people[2].loyalty,bram+20);
    await nav('Fleet');await act('shipJob');assert.equal(await page.locator('#job').inputValue(),'repair');await act('close');
    await act('resolve');await page.getByRole('heading',{name:'Month 1 dispatch'}).waitFor();
    const report=await state();assert(report.ships[0].hp>46 && report.month===2);
    await nav('Chart');await page.locator('#water').selectOption('1');
    await page.locator('#water').selectOption('0');await act('muster');
    const crew=await state();assert(Object.values(crew.orders).filter(o=>o.job==='raid').length>=2);
    await page.locator('#load').selectOption('chase');await snap('3-lantern-chart');
    await act('resolve');await page.locator('.battlevisual').waitFor();
    await page.waitForFunction(()=>{const trail=document.querySelector('.shot-trail');return trail && Number(trail.getAttribute('stroke-dashoffset'))>.72;});
    const pose=()=>page.evaluate(()=>({signal:document.querySelector('.battlevisual .figtag').textContent,
      projectile:document.querySelector('.cannonball')?.getAttribute('transform'),hull:document.querySelector('.moving-hull')?.getAttribute('transform')}));
    const early=await pose();
    const imageA=await page.locator('.battlevisual').screenshot({type:'jpeg',quality:74});
    await page.waitForFunction(()=>{const trail=document.querySelector('.shot-trail');return trail && Number(trail.getAttribute('stroke-dashoffset'))<.4;});
    const late=await pose();
    const imageB=await page.locator('.battlevisual').screenshot({type:'jpeg',quality:74});
    assert.equal(early.signal,late.signal);assert.notEqual(early.projectile,late.projectile);assert.notEqual(early.hull,late.hull);assert(!imageA.equals(imageB));
    if(captureDir) {
      const frames=path.join(captureDir,'motion-evidence');mkdirSync(frames,{recursive:true});
      require('node:fs').writeFileSync(path.join(frames,'early.jpg'),imageA);
      require('node:fs').writeFileSync(path.join(frames,'late.jpg'),imageB);
    }
    await act('pause');
    for(let index=0;index<50;index++) {
      const label=await page.locator('.battlevisual .figtag').innerText();
      if(label.toLowerCase().includes('broadside')) break;
      await act('next');
    }
    assert((await page.locator('.battlevisual .figtag').innerText()).toLowerCase().includes('broadside'));
    await snap('4-broadside');
    await act('speed');await act('skip');await act('skip');
    await page.getByRole('heading',{name:'Month 2 dispatch'}).waitFor();
    await page.reload();assert.equal((await state()).month,3);
    await page.setViewportSize({width:390,height:844});await nav('Dockyard');await act('edit');
    assert(await page.locator('#desk').isVisible());
    await page.keyboard.press('Escape');
    assert(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth));
    assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
    const external=requests.filter(u=>!u.startsWith('file:') && !u.startsWith('http://127.0.0.1:') && !u.startsWith('data:'));
    assert.deepEqual(external,[]);
    if(offline) assert(!requests.some(u=>u.startsWith('http')));
    return {address,offline,month:3,controls:'orders revised, gift allocated, shipyard inspected, expedition mustered, battle replayed, save reloaded, mobile order dialog opened',sameSignalMotion:{early,late,distinctRenders:true},requests:requests.length,external,errors,failures,saved};
  } finally {await context.close();}
}
async function main() {
  const browser=await chromium.launch({executablePath:process.env.WICKWATER_CHROME,headless:true,args:['--disable-background-networking']});
  try {
    const directory=process.argv[2];
    if(directory) mkdirSync(directory,{recursive:true});
    const local=pathToFileURL(process.env.WICKWATER_DISTRIBUTION || path.resolve(__dirname,'../game/index.html')).href;
    const results=[await inspect(browser,local,directory,true)];
    if(process.argv[3]) results.push(await inspect(browser,process.argv[3],null,false));
    console.log(JSON.stringify({at:new Date().toISOString(),browser:browser.version(),results},null,2));
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
