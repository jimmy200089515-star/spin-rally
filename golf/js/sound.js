// 高爾夫的聲音：揮桿風聲、各種擊球、落地、進洞、鳥叫
import{Sfx}from'../../common/sfx.js';
export class GolfSound extends Sfx{
  swing(p){this.hiss({f0:260,f1:900+900*p,l:.16,v:.10+.22*p,q:1.1})}
  strike(k,p=1){const v=.35+.65*p;if(k==='putt')this.knock([[1900,.18,.018],[820,.16,.03]],.10,2600,.5);else if(k==='wood'){this.knock([[2450,.34*v,.055],[3900,.20*v,.04],[1150,.34*v,.03]],.42*v,3600,.6);this.knock([[170,.5*v,.05]],.2*v,500,.6)}else{this.knock([[1750,.30*v,.03],[3100,.16*v,.03],[420,.34*v,.035]],.5*v,2300,.6);this.hiss({f0:700,f1:260,l:.12,v:.16*v,t:.01})}}
  land(iv,s){const k=Math.min(1,iv/18);if(k<.05)return;if(s==='sand')this.hiss({f0:1600,f1:500,l:.16,v:.28*k,q:.7});else if(s==='green'||s==='fringe')this.knock([[150,.5*k,.05]],.25*k,420,.7);else this.knock([[120,.45*k,.05]],.35*k,700,.6)}
  splash(){this.hiss({f0:900,f1:260,l:.6,v:.42,q:.5});this.hiss({f0:2600,f1:900,l:.35,v:.18,t:.06});this.tone(420,{to:140,l:.22,v:.16,type:'sine',t:.03})}
  tree(){this.hiss({f0:2400,f1:3200,l:.22,v:.20,q:.6});this.knock([[520,.2,.03]],.12,900,.8)}
  pole(){this.knock([[1320,.3,.16],[2640,.16,.12],[3970,.1,.08]],.1,4000,.6)}
  cup(){for(const[t,f,v]of[[0,620,.30],[.07,560,.22],[.13,600,.15],[.18,540,.09]])setTimeout(()=>this.knock([[f,v,.045],[f*2.3,v*.5,.03]],v*.3,1500,.6),t*1000)}
  lip(){this.knock([[900,.16,.03]],.06,1800,.6)}
  birds(){if(!this.c||!this.ok)return;let f=2600+Math.random()*1500;const n=2+(Math.random()*4|0);for(let i=0;i<n;i++)this.tone(f*(1+Math.random()*.12),{t:i*.13,l:.09,v:.018,type:'sine',to:f*(Math.random()<.5?1.3:.8)})}
  good(n){this.seq([[523,0],[659,.09],[784,.18],...(n>1?[[1047,.27],[1319,.38]]:[])],{l:.34,v:.12})}
  bad(){this.seq([[330,0],[277,.16]],{l:.32,v:.10})}
}
