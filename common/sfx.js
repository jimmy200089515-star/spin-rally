// 共用音效：喚醒、iPhone 靜音模式處理、敲擊與掌聲都沿用桌球的 Sound，這裡加上幾個常用的
import{Sound}from'../js/audio.js';
export class Sfx extends Sound{
  // 一個音：f 頻率、t 幾秒後、l 長度、v 音量、type 波形、to 滑到的頻率
  tone(f,{t=0,l=.3,v=.15,type='triangle',to}={}){if(!this.c||!this.ok)return;const c=this.c,s=c.currentTime+t,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+l);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.0006,s+l);o.connect(g).connect(this.m);o.start(s);o.stop(s+l+.02)}
  // 一段雜訊：f0→f1 掃頻
  hiss({f0=800,f1=f0,l=.2,v=.2,q=1,t=0,type='bandpass'}={}){if(!this.c||!this.ok)return;const c=this.c,s=c.currentTime+t,n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();n.buffer=this.nb;n.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,s);b.frequency.exponentialRampToValueAtTime(f1,s+l);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+Math.min(.02,l*.3));g.gain.exponentialRampToValueAtTime(.0006,s+l);n.connect(b).connect(g).connect(this.m);n.start(s,Math.random());n.stop(s+l+.02)}
  // 連續幾個音：[[頻率,秒],…]
  seq(L,o={}){for(const[f,t]of L)this.tone(f,{...o,t})}
  tap(){this.knock([[1500,.16,.02],[900,.1,.025]],.08,3200,.5)}
  // 中文喊牌、報點數（裝置有中文語音才會出聲）
  say(t,{rate=1.15,pitch=1}={}){if(!this.on||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='zh-TW';u.rate=rate;u.pitch=pitch;const v=speechSynthesis.getVoices().find(v=>/zh[-_]TW|Hant/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^zh/i.test(v.lang));if(!v)return;u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}}
}
