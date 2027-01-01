// 音效與背景音樂
import{Sfx}from'../../common/sfx.js';
const P=[0,2,4,7,9],f=(d,o=0)=>392*2**((P[((d%5)+5)%5]+12*Math.floor(d/5)+12*o)/12);
const MEL=[[0,,2,,4,,2,,3,,1,,0,,,,],[2,,4,,5,,4,,3,,2,,1,,,,],[0,,2,,4,,6,,5,,4,,2,,,,],[3,,2,,1,,2,,0,,,,0,,,,]],BAS=[0,3,-2,1];
export class Snd extends Sfx{
  constructor(){super();this.bgm=true;setInterval(()=>this.beat(),240)}
  beat(){const c=this.c;if(!c||!this.ok||!this.on||!this.bgm||!this.play||document.hidden){this.nt=0;return}const d=.17;if(!this.nt||this.nt<c.currentTime){this.nt=c.currentTime+.1;this.k||=0}while(this.nt<c.currentTime+.6){const b=(this.k>>4)%4,i=this.k&15,t=this.nt-c.currentTime,n=MEL[b][i],v=(this.k>>6)%2;if(n!=null)this.tone(f(n,v?1:0),{t,l:.5,v:.02,type:'triangle'});if(i%8===0)this.tone(f(BAS[b],-2),{t,l:1,v:.045,type:'sine'});if(i%4===2)this.hiss({f0:5200,l:.05,v:.008,t});this.nt+=d;this.k++}}
  die(v){this.knock([[900+Math.random()*500,.16*v,.02],[420,.13*v,.035]],.12*v,2600,.35+v*.5)}
  step(n){this.knock([[520+n*34,.11,.04],[260+n*17,.08,.05]],.03,1800,.5)}
  coin(n=5){const k=Math.min(9,2+n/400|0);for(let i=0;i<k;i++)this.tone(1568+(i%3)*390,{t:i*.055,l:.16,v:.045,type:'triangle'})}
  pay(n){for(let i=0;i<Math.min(6,2+n/700|0);i++)this.tone(1320-i*110,{t:i*.06,l:.14,v:.045,type:'triangle'})}
  buy(){this.seq([[523,0],[659,.08],[784,.16],[1047,.26]],{l:.28,v:.09})}
  hammer(big){for(let i=0;i<(big?5:3);i++)setTimeout(()=>this.knock([[1900,.1,.02],[760,.14,.05]],.08,3000,.6),i*110);if(big)setTimeout(()=>this.seq([[523,0],[659,.1],[784,.2],[1047,.3],[1319,.44]],{l:.5,v:.1}),520)}
  crash(){this.hiss({f0:1400,f1:180,l:.55,v:.3,q:.6});this.knock([[130,.3,.2],[90,.3,.3]],.2,500,.8)}
  card(){this.hiss({f0:900,f1:4200,l:.16,v:.12});this.seq([[880,.08],[1175,.17]],{l:.2,v:.07})}
  bad(){this.seq([[392,0],[330,.16],[262,.34]],{l:.34,v:.1,type:'sawtooth'})}
  good(){this.seq([[659,0],[784,.09],[988,.18]],{l:.26,v:.09})}
  turn(){this.seq([[784,0],[1175,.11]],{l:.3,v:.11})}
  win(){this.seq([[523,0],[523,.14],[523,.28],[784,.42],[659,.66],[784,.82],[1047,1]],{l:.5,v:.12});this.cheer?.(.8,2)}
  steam(){this.hiss({f0:2600,f1:5200,l:.8,v:.09,q:.5})}
  whoosh(v=1){this.hiss({f0:500,f1:3800,l:.35,v:.14*v,q:.7})}
  thunder(){this.hiss({f0:700,f1:60,l:1.7,v:.34,q:.4});this.knock([[62,.4,.5],[41,.4,.8]],.1,200,.9)}
  event(k){if(k==='rain'){this.thunder();setTimeout(()=>this.hiss({f0:2400,f1:1800,l:2.2,v:.09,q:.4}),300)}else if(k==='fest'){for(const[t,f]of[[0,1],[.18,1.5],[.3,1],[.45,2],[.62,1.5],[.78,1]])setTimeout(()=>{this.knock([[150*f,.22,.1],[620*f,.08,.16]],.07,1600,.7)},t*1000)}else if(k==='dark'){this.tone(330,{l:.9,v:.1,type:'sawtooth'});setTimeout(()=>this.knock([[90,.3,.3]],.2,400,.8),240)}else if(k==='star')this.seq([[1568,0],[2093,.1],[1760,.2],[2637,.32],[3136,.46]],{l:.7,v:.055});else this.seq([[659,0],[784,.1],[1047,.2],[1319,.32]],{l:.4,v:.1})}
  horn(){this.tone(440,{l:.16,v:.08,type:'square'});this.tone(440,{t:.22,l:.3,v:.08,type:'square'})}
}
