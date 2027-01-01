// 音效全部即時合成
export class Sound{
  constructor(){this.on=true;this.off=false;
    // 瀏覽器只准在點擊當下開聲音；被系統中斷後也要靠下一次點擊恢復
    for(const e of['pointerup','touchend','click','keydown'])addEventListener(e,()=>this.wake(),{capture:true,passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')this.wake(true);else{this.c?.suspend().catch(()=>{});this.sil?.pause()}})}
  get ok(){return this.c?.state==='running'}
  wake(quiet){if(!this.on||this.off||(quiet&&!this.c))return;this.session(true);if(!this.c){this.start();this.chime()}else if(!this.ok)this.c.resume().catch(()=>{})}
  // iPhone／iPad 的靜音模式會把網頁音效一起關掉，改成「播放媒體」類型就不受影響
  session(v){try{if(navigator.audioSession)navigator.audioSession.type=v?'playback':'auto'}catch{}
    if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1))return;
    if(!v){this.sil?.pause();return}
    if(!this.sil){const n=8000,b=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');b.setUint32(4,36+n,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);w(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);
      let s='';for(let i=0;i<44+n;i++)s+=String.fromCharCode(b.getUint8(i));const a=this.sil=document.createElement('audio');a.loop=true;a.preload='auto';a.disableRemotePlayback=true;a.setAttribute('x-webkit-airplay','deny');a.src='data:audio/wav;base64,'+btoa(s)}
    if(this.sil.paused)this.sil.play().catch(()=>{})}
  chime(){this.beep(660,.09);setTimeout(()=>this.beep(990,.16),90)}
  start(){if(this.c){if(!this.ok)this.c.resume().catch(()=>{});return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C({latencyHint:'interactive'});this.m=c.createGain();this.m.gain.value=this.on?.9:0;const cp=c.createDynamicsCompressor();cp.threshold.value=-14;const lim=c.createWaveShaper(),cv=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*2;cv[i]=Math.tanh(x*1.1)*.95}lim.curve=cv;this.m.connect(cp).connect(lim).connect(c.destination);
    const N=c.sampleRate*2,b=this.nb=c.createBuffer(1,N,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<N;i++)d[i]=Math.random()*2-1;
    // 掌聲：很多隨機短擊合成一段循環
    const cb=this.cb=c.createBuffer(1,N,c.sampleRate),e=cb.getChannelData(0);for(let k=0;k<420;k++){const o=Math.random()*(N-900)|0,a=.12+Math.random()*.4,q=70+Math.random()*120;for(let i=0;i<800;i++)e[o+i]+=(Math.random()*2-1)*a*Math.exp(-i/q)}
    const loop=(bf,type,f,q)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=bf;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(this.m);s.start(0,Math.random()*1.5);return{b,g}};
    this.mur=loop(this.nb,'bandpass',420,.7);this.mu2=loop(this.nb,'bandpass',900,1.2);this.clap=loop(this.cb,'bandpass',1500,.6);this.roar=loop(this.nb,'bandpass',760,1.1);this.wave=loop(this.nb,'lowpass',520,.3);this.amb(this.vid||'')}
  amb(id){this.vid=id;if(!this.c||!this.mur)return;const t=this.c.currentTime,s=(o,v)=>o.g.gain.setTargetAtTime(v,t,.6);s(this.mur,id==='arena'?.050:id==='market'?.060:id==='beach'?.012:0);s(this.mu2,id==='arena'?.016:id==='market'?.026:0);this.wv=id==='beach'}
  tick(t){if(this.wv&&this.c&&this.wave)this.wave.g.gain.setTargetAtTime(.05+.10*Math.max(0,Math.sin(t*.62))**2+.05*Math.max(0,Math.sin(t*.41+2))**2,this.c.currentTime,.3);else this.wave?.g.gain.setTargetAtTime(0,this.c.currentTime,.3)}
  // 敲擊聲：幾個快速衰減的共振加一點雜訊
  knock(P,noise,nf,vol,pan=0){if(!this.c||!this.ok)return;const c=this.c,t=c.currentTime,o=c.createGain();o.gain.value=vol;let out=o;if(c.createStereoPanner&&pan){const p=c.createStereoPanner();p.pan.value=pan;o.connect(p);out=p}out.connect(this.m);
    for(const[f,a,d]of P){const s=c.createOscillator(),g=c.createGain();s.type='sine';s.frequency.setValueAtTime(f*1.05,t);s.frequency.exponentialRampToValueAtTime(f,t+.01);g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(g).connect(o);s.start(t);s.stop(t+d+.01)}
    if(noise){const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;b.type='bandpass';b.frequency.value=nf;b.Q.value=.9;g.gain.setValueAtTime(noise,t);g.gain.exponentialRampToValueAtTime(.001,t+.035);s.connect(b).connect(g).connect(o);s.start(t,Math.random());s.stop(t+.05)}}
  paddle(p=.4,pan=0){const k=.94+Math.random()*.12;this.knock([[1010*k,.55,.055],[1720*k,.30,.035],[430*k,.34+.3*p,.075],[2650*k,.12,.02]],.5+p*.7,2300,.55+.6*p,pan);if(p>.62)this.knock([[190,.8,.16],[96,.6,.22]],.5,700,.7,pan)}
  table(v=3,pan=0){const k=.96+Math.random()*.08;this.knock([[1340*k,.5,.045],[2080*k,.22,.028],[640*k,.26,.05]],.22,3100,.22+Math.min(.5,v*.09),pan)}
  // 摩擦球的沙沙聲
  brush(){this.knock([],.9,4200,.55)}
  net(){this.knock([[240,.4,.09],[150,.3,.12]],.8,900,.5)}
  floor(v=2){this.knock([[980,.3,.05],[1580,.12,.03]],.15,2200,.10+Math.min(.3,v*.05))}
  whoosh(p=.5){if(!this.c||!this.ok)return;const c=this.c,t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(1300+1500*p,t+.07);f.frequency.exponentialRampToValueAtTime(420,t+.2);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.10+.22*p,t+.06);g.gain.exponentialRampToValueAtTime(.001,t+.22);s.connect(f).connect(g).connect(this.m);s.start(t,Math.random());s.stop(t+.25)}
  cheer(k=.5,L=1.6){if(!this.c||!this.ok)return;const t=this.c.currentTime,e=(o,v,a,d)=>{const g=o.g.gain;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,a);g.setTargetAtTime(0,t+d,.5)};const q=this.vid==='beach'?.45:1;e(this.clap,.55*k*q,.10,L);e(this.roar,.26*k*q,.12,L*.7);this.roar.b.frequency.setTargetAtTime(700+500*k,t,.1)}
  ooh(){if(!this.c||!this.ok)return;const t=this.c.currentTime,g=this.roar.g.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.12,t,.08);g.setTargetAtTime(0,t+.45,.25);this.roar.b.frequency.setTargetAtTime(480,t,.05)}
  beep(f,l=.16,v=.09){if(!this.c)return;const c=this.c,o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(v*2,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+l);o.connect(g).connect(this.m);o.start();o.stop(c.currentTime+l)}
  point(w){w?[660,880].forEach((f,i)=>setTimeout(()=>this.beep(f,.18),i*90)):this.beep(330,.25,.07)}
  mute(v){this.on=!v;if(this.m)this.m.gain.setTargetAtTime(v?0:.9,this.c.currentTime,.03);if(v)this.session(false);else this.wake()}
}
