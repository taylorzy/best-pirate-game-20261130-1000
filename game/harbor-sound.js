// A short struck-bell motif and deck noises, synthesized on the listener's device.
globalThis.WickSound=(()=>{
  let audio,bus,noise,play,on=false,music=false,mood='port',effectsRevision=0;
  function start() {
    if(audio) return;
    audio=new AudioContext();
    play=globalThis.WickMusic.player(audio);
    noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const samples=noise.getChannelData(0);let rand=7907;
    for(let i=0;i<samples.length;i++) {
      rand=(Math.imul(rand,1664525)+1013904223)>>>0;
      samples[i]=rand/2147483648-1;
    }
  }
  function tone(freq,delay,length,volume,shape='sine',end=freq) {
    const when=audio.currentTime+delay,osc=audio.createOscillator(),envelope=audio.createGain();
    osc.type=shape;osc.frequency.setValueAtTime(freq,when);osc.frequency.exponentialRampToValueAtTime(end,when+length);
    envelope.gain.setValueAtTime(.0001,when);envelope.gain.exponentialRampToValueAtTime(volume,when+.009);
    envelope.gain.exponentialRampToValueAtTime(.0001,when+length);
    osc.connect(envelope);envelope.connect(bus);osc.start(when);osc.stop(when+length+.02);
    osc.onended=()=>{osc.disconnect();envelope.disconnect();};
  }
  function wash(length,cutoff,volume,delay=0) {
    const when=audio.currentTime+delay,source=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();
    source.buffer=noise;source.loop=true;filter.type='lowpass';filter.frequency.setValueAtTime(cutoff,when);
    filter.frequency.exponentialRampToValueAtTime(100,when+length);
    g.gain.setValueAtTime(volume,when);g.gain.exponentialRampToValueAtTime(.0001,when+length);
    source.connect(filter);filter.connect(g);g.connect(bus);source.start(when);source.stop(when+length);
    source.onended=()=>{source.disconnect();filter.disconnect();g.disconnect();};
  }
  function bell(freq,delay=0) {
    tone(freq,delay,1.05,.18);tone(freq*2.41,delay,.45,.05);tone(freq*3.02,delay,.29,.025);
  }
  function cue(kind) {
    if(!on || audio.state!=='running') return;
    if(kind==='month') {bell(293.66);bell(440,.23);}
    if(kind==='write') {tone(180,0,.06,.08,'triangle',98);wash(.07,1800,.09);}
    if(kind==='hit' || kind==='miss') {tone(89,0,.42,.64,'sine',30);wash(.35,2000,.54);wash(.24,kind==='hit'?1200:3600,.24,.44);}
    if(kind==='sink') {wash(.85,4600,.34);tone(108,0,.72,.19,'triangle',55);}
    if(kind==='duel' || kind==='board') {tone(602,0,.18,.1,'triangle');tone(901,.07,.19,.08);}
    if(kind==='sight') {tone(392,0,.25,.14,'triangle');tone(523,.19,.31,.12,'triangle');}
    if(kind==='victory') [293.66,349.23,392,440,587.33].forEach((n,i)=>bell(n,i*.19));
  }
  async function toggle(channel) {
    start();
    if(channel==='music') music=!music;
    else {
      on=!on;
      effectsRevision++;
      if(on) {
        bus=audio.createGain();
        bus.gain.value=.42;
        bus.connect(audio.destination);
      } else {
        // Old envelopes finish silently even if effects are enabled again immediately.
        bus.disconnect();
        bus=null;
      }
    }
    const revision=effectsRevision;
    // With both channels disconnected the running output drains to digital silence.
    // Suspending here freezes the last render quantum, including downstream meters.
    const ready=music || on?audio.resume():undefined;
    play(music?mood:null);
    await ready;
    if(channel!=='music' && on && revision===effectsRevision) bell(440);
  }
  function setMood(next) {
    mood=next;
    if(music) play(mood);
  }
  return Object.freeze({cue,toggle,setMood,get enabled(){return on;},get music(){return music;}});
})();
