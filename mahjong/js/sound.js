// 麻將的聲音：牌碰牌、骰子、喊牌、胡牌的短句，加上客廳的殘響和很小聲的環境音。全部即時合成
import{Sfx}from'../../common/sfx.js';
const R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v;
export class Snd extends Sfx{
  start(){const had=this.c;super.start();if(had||!this.c)return;const c=this.c,n=c.sampleRate*.75|0,b=c.createBuffer(2,n,c.sampleRate);
    for(let h=0;h<2;h++){const d=b.getChannelData(h);for(let i=0;i<n;i++)d[i]=(R()*2-1)*(1-i/n)**3.4*.5;for(const[t,a]of[[.011,.8],[.019,.6],[.027,.5],[.041,.34]])d[(t+h*.0023)*c.sampleRate|0]+=a}
    const v=c.createConvolver(),lp=c.createBiquadFilter(),w=c.createGain();v.buffer=b;lp.type='lowpass';lp.frequency.value=4200;w.gain.value=.17;this.m.connect(lp).connect(v).connect(w).connect(c.destination);if(this.rm)this.room(true)}
  // 牌碰牌。pan 左右、v 力道、z 遠近：遠的悶一點
  clack(pan=0,v=.84,z=0){const k=.9+R()*.2,f=cl(.5-z*.4,0,1),q=1-f*.35;this.knock([[2250*k,.46*q,.03],[3420*k*(.97+R()*.06),.24*q,.017],[1130*k,.34,.05],[430*k,.3,.075],[165,.4*v*v,.1]],.38+v*.12,4300-f*1700,.44*v*(1-f*.25),cl(pan,-1,1)*.7)}
  slide(pan=0){this.hiss({f0:2600,f1:1300,l:.22,v:.05,q:.8})}
  die(pan=0,v=1){const k=.9+R()*.25;this.knock([[3050*k,.34,.022],[1850*k,.32,.032],[690*k,.2,.05]],.24,5200,.36*v,cl(pan,-1,1)*.6)}
  slam(){this.knock([[74,1,.5],[118,.55,.32]],.5,520,.85);for(const[f,v,l]of[[196,.05,1.9],[277,.036,1.6],[415,.022,1.2],[587,.013,.9]])this.tone(f,{l,v,type:'sine'})}
  click(){this.knock([[2600,.16,.018],[1500,.1,.02]],.12,4300,.45)}
  shuffle(){for(let i=0;i<46;i++)setTimeout(()=>this.clack(R()*1.6-.8,.16+R()*.34,R()*2-1),i*21+R()*60);for(let i=0;i<13;i++)setTimeout(()=>this.clack(R()*1.4-.7,.5,R()*2-1),1090+i*52)}
  call(t,voice=true){this.knock([[190,.7,.14],[95,.5,.2]],.3,900,.6);if(voice)this.say(t,{rate:1.05})}
  // 撥弦
  pluck(f,t=0,v=.14){this.tone(f,{t,l:.75,v});this.tone(f*2.003,{t,l:.42,v:v*.34,type:'sine'});this.tone(f*3.01,{t,l:.2,v:v*.16,type:'sine'})}
  hu(me){const v=me?.17:.12,t0=.16;[[587,0],[659,.1],[880,.2],[988,.3],[1175,.42],[880,.62],[988,.74],[1175,.86],[1319,1],[1760,1.16]].forEach(([f,t])=>this.pluck(f,t0+t,v));[[294,0],[440,.42],[294,.86],[587,1.16]].forEach(([f,t])=>this.pluck(f,t0+t,v*.7));for(const t of[0,.42,.86,1.01,1.16])this.hiss({f0:210,f1:90,l:.14,v:.16,q:1.4,t:t0+t,type:'lowpass'});this.hiss({f0:6200,f1:3800,l:1.5,v:.05,q:.5,t:t0+1.16,type:'highpass'})}
  // 結算：一條一條跳出來，音越來越高
  item(n){this.pluck(587*2**([0,2,4,7,9,12,14,16,19,21][Math.min(9,n)]/12),0,.09)}
  sum(){this.pluck(1175,0,.13);this.pluck(1760,.09,.12);this.knock([[150,.7,.16]],.3,800,.5)}
  turn(){this.seq([[880,0],[1175,.09]],{l:.2,v:.1})}
  flower(){this.seq([[1319,0],[1760,.07]],{l:.3,v:.07,type:'sine'})}
  // 客廳：電扇、窗外的街聲、蟲鳴，偶爾一台機車經過。只有當牌桌的那台會出聲
  room(on){this.rm=on;if(!this.c)return;const c=this.c,t=c.currentTime;if(!this.ag){if(!on)return;const g=this.ag=c.createGain();g.gain.value=0;g.connect(this.m);const loop=(type,f,q,v,pan)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=this.nb;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;a.gain.value=v;let o=a;s.connect(b).connect(a);if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;a.connect(p);o=p}o.connect(g);s.start(0,R());return a},lfo=(f,k,p,type='sine')=>{const o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.value=f;a.gain.value=k;o.connect(a).connect(p);o.start()};
      const fan=loop('lowpass',360,.6,.05,.45);lfo(.067,.022,fan.gain);loop('bandpass',170,.5,.05,-.3);const bug=c.createOscillator(),ba=c.createGain(),bb=c.createGain();bug.type='sine';bug.frequency.value=4350;ba.gain.value=.5;bb.gain.value=.0042;lfo(31,.5,ba.gain,'square');lfo(.41,.0038,bb.gain);bug.connect(ba).connect(bb).connect(g);bug.start()}
    this.ag.gain.setTargetAtTime(on?1:0,t,.8);clearTimeout(this.rt);if(on){const go=()=>{this.rt=setTimeout(()=>{if(this.ok&&this.rm){this.hiss({f0:150,f1:330,l:2.4,v:.03,q:1.1});this.hiss({f0:320,f1:120,l:3,v:.026,q:1,t:2.1})}go()},38e3+R()*5e4)};go()}}}
