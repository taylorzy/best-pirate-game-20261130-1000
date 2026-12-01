const assert=require('node:assert/strict');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const {chromium}=require(process.env.WICKWATER_PLAYWRIGHT||'playwright-core');
const slot='wickwater.freeport.1';
const prior='62bf37adf2fa749ac3622be392ce688ef772fc57';
const captain='Mía  海 <b> & “Vale”', ship="L’Oiseau <i> & '潮'";

// Generate a version-one save, including its historical snapshots, with the reviewed engine.
function legacySave() {
  const engine=vm.createContext({});
  for(const file of ['company','engagement','month']) {
    const source=execFileSync('git',['show',prior+':game/'+file+'.js'],{cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
    vm.runInContext(source,engine);
  }
  for(let i=1;i<=256;i++) {
    const s=engine.WickCompany.campaign(7907*i);
    s.wind=3;s.ships[0].armor=9;s.people[0].combat=97;
    engine.WickCompany.recommendRaid(s);engine.WickMonth.endMonth(s);
    if(s.ships.some(b=>b.name.startsWith('Prize '))) {
      s.people.find(p=>p.id===s.captain).loyalty=1;
      return JSON.parse(JSON.stringify(s));
    }
  }
  throw Error('No captured ship in the legacy sample');
}

// Tap the real, unmuted Web Audio output immediately before the device destination.
// The original sources, playback clock, score samples and browser gesture policy stay in use.
function observeAudio() {
  const probe=window.probe={resumes:[],loops:[],voices:0,peakLoops:0};
  const connect=AudioNode.prototype.connect,resume=AudioContext.prototype.resume;
  AudioNode.prototype.connect=function(destination,...args) {
    if(destination===this.context.destination) {
      if(!probe.meter) {
        probe.meter=this.context.createAnalyser();probe.meter.fftSize=2048;
        connect.call(probe.meter,destination);
      }
      connect.call(this,probe.meter,...args);
      return destination;
    }
    return connect.call(this,destination,...args);
  };
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(...args) {
    if(this.loop && this.buffer.duration>5) {
      probe.loops.push({node:this,active:true});
      probe.peakLoops=Math.max(probe.peakLoops,probe.loops.filter(l=>l.active).length);
    }
    return start.apply(this,args);
  };
  AudioBufferSourceNode.prototype.stop=function(...args) {
    const loop=probe.loops.find(l=>l.node===this);
    if(loop) loop.active=false;
    return stop.apply(this,args);
  };
  const strike=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args) {probe.voices++;return strike.apply(this,args);};
  AudioContext.prototype.resume=function(...args) {
    probe.resumes.push({active:navigator.userActivation.isActive,trusted:probe.lastTrusted});
    return resume.apply(this,args);
  };
  document.addEventListener('click',e=>{probe.lastTrusted=e.isTrusted;},true);
  probe.rms=()=>{
    if(!probe.meter) return 0;
    const values=new Float32Array(probe.meter.fftSize);probe.meter.getFloatTimeDomainData(values);
    return Math.sqrt(values.reduce((sum,v)=>sum+v*v,0)/values.length);
  };
}

async function verify(browser,address,offline,legacy) {
  const context=await browser.newContext({offline,reducedMotion:'reduce',viewport:{width:1280,height:800}});
  await context.addInitScript(observeAudio);
  const page=await context.newPage(),faults=[],remote=[];
  page.on('pageerror',err=>faults.push(err.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()) && (offline || new URL(r.url()).origin!==new URL(address).origin)) remote.push(r.url());});
  page.setDefaultTimeout(5000);
  const state=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.company,slot);
  const click=act=>page.locator('[data-act="'+act+'"]:visible').first().click();
  const nav=name=>page.locator('.tabs [data-page="'+name+'"]').click();
  const flags=()=>page.evaluate(()=>[WickSound.music,WickSound.enabled]);
  const audible=async()=>{
    const reading=await page.waitForFunction(()=>probe.rms()>.003 && probe.rms());
    return reading.jsonValue();
  };
  const rename=async name=>{
    await click('rename');await page.getByLabel('Registered name').fill(name);
    await page.getByRole('button',{name:'Enter name'}).click();
  };
  try {
    await page.goto(address+'?seed=1731');
    assert(!await state());
    assert.equal(await page.evaluate(()=>probe.resumes.length),0);
    await page.getByLabel('Captain’s name').fill(captain);
    await page.getByLabel('Name of the stolen cutter').fill(ship);
    await page.getByRole('button',{name:'Found company'}).click();
    assert.equal((await state()).people[0].name,captain);
    assert.equal((await state()).ships[0].name,ship);
    assert((await page.locator('.visual svg').getAttribute('aria-label')).includes(ship));
    await click('guide');
    assert((await page.locator('#desk').textContent()).includes(captain));
    assert((await page.locator('#desk').textContent()).includes(ship));
    const original=await state();
    await click('new');await page.getByLabel('Captain’s name').fill('Cancelled');await page.keyboard.press('Escape');
    assert.deepEqual(await state(),original);
    await nav('Officers');
    assert.equal(await page.locator('.officerhero h2').textContent(),captain);
    assert.equal(await page.locator('.stat').filter({hasText:'Loyalty'}).locator('strong').textContent(),'—');
    assert(await page.locator('[data-act=gift]').isDisabled());
    await click('edit');await page.locator('#job').selectOption('train');
    assert.equal(await page.locator('#attr option[value=loyalty]').count(),0);
    await page.keyboard.press('Escape');
    await nav('Dockyard');await click('resolve');
    const historical=(await state()).history[0];
    assert(historical.lines.some(l=>l.includes(ship)));
    const renamed="鳶 & <em> Brine's Bell";
    await nav('Fleet');await rename(renamed);
    assert((await page.locator('.shipgallery svg').getAttribute('aria-label')).includes(renamed));
    assert.equal((await state()).ships[0].id,original.ships[0].id);
    await nav('Journal');assert((await page.locator('.reportlist').allTextContents()).join(' ').includes(ship));
    assert.deepEqual((await state()).history[0],historical);

    assert.deepEqual(await flags(),[false,false]);
    await click('music');assert.deepEqual(await flags(),[true,false]);
    const portRms=await audible();
    assert.equal(await page.evaluate(()=>probe.voices),0);
    await nav('Chart');await click('muster');
    assert((await page.locator('#commander option:checked').textContent()).includes(captain));
    assert((await page.locator('#station').textContent()).includes(renamed));
    await click('resolve');await page.locator('.decktools').waitFor();
    assert((await page.locator('.pennant.friendly h3').textContent()).includes(renamed));
    assert((await page.locator('.battlevisual svg').first().getAttribute('aria-label')).includes(renamed));
    const seaRms=await audible();
    await click('sound');assert.deepEqual(await flags(),[true,true]);
    await click('music');assert.deepEqual(await flags(),[false,true]);
    const sfxRms=await audible();
    await click('sound');assert.deepEqual(await flags(),[false,false]);
    await page.waitForFunction(()=>probe.rms()===0);
    await click('music');await click('viewmode');
    assert((await page.locator('#station').textContent()).includes(renamed));
    assert((await page.locator('#station').textContent()).includes(captain));
    assert.equal(await page.locator('.signalstrip h2 em,.pennant h3 em,.detail h3 em,.reportlist em').count(),0);
    await click('skip');await click('skip');await click('replay');await click('viewmode');
    await click('skip');await click('skip');
    await audible();
    const audio=await page.evaluate(()=>{
      const recordings=[...new Set(probe.loops.map(l=>l.node.buffer))].map(buf=>{
        const data=buf.getChannelData(0);
        return {seconds:buf.duration,samples:data.length,seamStep:Math.abs(data[0]-data.at(-1)),peak:data.reduce((n,v)=>Math.max(n,Math.abs(v)),0)};
      });
      return {recordings,starts:probe.loops.length,active:probe.loops.filter(l=>l.active).length,
        peakLoops:probe.peakLoops,voices:probe.voices,resumes:probe.resumes,state:probe.meter.context.state};
    });
    assert.equal(audio.peakLoops,1);assert.equal(audio.active,1);assert.equal(audio.starts,6);
    assert.equal(audio.recordings.length,2);assert.notEqual(audio.recordings[0].samples,audio.recordings[1].samples);
    assert(audio.recordings.every(t=>t.peak>.01 && t.peak<1 && t.seamStep<.01));
    assert(audio.voices>=3 && audio.resumes.every(r=>r.active && r.trusted));
    await click('music');await page.reload();
    assert.equal((await state()).ships[0]?.name,renamed);
    await nav('Dockyard');await click('shore');
    await click('repeat');
    assert(Object.values((await state()).orders).some(o=>o.job==='raid'));

    await page.evaluate(([key,company])=>localStorage.setItem(key,JSON.stringify({version:1,company})),[slot,legacy]);
    await page.reload();
    const migrated=await state(),expected=structuredClone(legacy);
    expected.people.find(p=>p.id===expected.captain).loyalty=null;
    assert.deepEqual(migrated,expected);
    assert.equal(await page.locator('.pilotcard,.pilotmark,.passagebar,.practicebar').count(),0);
    const prize=migrated.ships.find(b=>b.name.startsWith('Prize '));
    await nav('Fleet');await page.locator('[data-act=boat][data-id="'+prize.id+'"]').click();
    await rename('Prise du Matin');await page.reload();
    const after=await state();
    assert.equal(after.ships.find(b=>b.id===prize.id).name,'Prise du Matin');
    assert.deepEqual(after.history,legacy.history);assert.deepEqual(after.battles,legacy.battles);
    await click('guide');await click('new');await page.getByLabel('Captain’s name').fill('Nell Gale');
    await page.getByLabel('Name of the stolen cutter').fill('Redwing');
    await page.getByRole('button',{name:'Found company'}).click();
    assert.equal((await state()).people[0].name,'Nell Gale');assert.equal((await state()).ships[0].name,'Redwing');
    assert.equal((await state()).month,1);assert.deepEqual((await state()).history,[]);
    assert.deepEqual(faults,[]);assert.deepEqual(remote,[]);
    return {address,offline,portRms,seaRms,sfxRms,audio,registeredPrizeId:prize.id,legacyCommit:prior,faults,remote};
  } finally {await context.close();}
}
async function main() {
  const browser=await chromium.launch({executablePath:process.env.WICKWATER_CHROME,ignoreDefaultArgs:['--mute-audio'],
    args:['--disable-background-networking','--autoplay-policy=user-gesture-required']});
  try {
    const file=pathToFileURL(process.env.WICKWATER_DISTRIBUTION || path.resolve(__dirname,'../game/index.html')).href;
    const legacy=legacySave(),results=[await verify(browser,file,true,legacy)];
    if(process.argv[2]) results.push(await verify(browser,process.argv[2],false,legacy));
    console.log(JSON.stringify({browser:browser.version(),results},null,2));
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
