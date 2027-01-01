// 規則：輪流、桿數、罰桿、成績。純計算，畫面聽事件
import{HOLES,Hole,rng}from'./course.js';import*as P from'./phys.js';
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const NAME=(n,par)=>{if(n===1)return'一桿進洞';const d=n-par;return d<=-3?'信天翁':d===-2?'老鷹':d===-1?'小鳥':d===0?'平標準桿':d===1?'柏忌':d===2?'雙柏忌':`多 ${d} 桿`};
export class Game{
  constructor({holes=[0,1,2],players,easy=1}){this.L=holes;this.hi=0;this.easy=easy;this.P=players.map((p,i)=>({...p,i,score:[]}));this.setup()}
  setup(){const k=this.L[this.hi];this.H=new Hole(HOLES[k],k);const r=rng(k*17+((Math.random()*1e6)|0)),a=r()*6.283,s=this.H.wind*(.35+.65*r())*(this.easy?.7:1);this.W=[Math.sin(a)*s,-Math.cos(a)*s];this.max=this.H.par+5;const last=this.hi;for(const p of this.P){p.n=0;p.x=0;p.z=0;p.done=false;p.tee=true}this.order=[...this.P].sort((a,b)=>last?(a.score[last-1]-b.score[last-1])||a.i-b.i:a.i-b.i);this.pick()}
  // 下一個打的人：還沒開球的先，然後離洞最遠的
  pick(){const L=this.order.filter(p=>!p.done);if(!L.length){this.cur=null;return null}const t=L.find(p=>p.tee);this.cur=t||L.reduce((a,b)=>dist([b.x,b.z],this.H.pin)>dist([a.x,a.z],this.H.pin)+.01?b:a);this.ready();return this.cur}
  lie(p=this.cur){return p.tee?'tee':this.H.at(p.x,p.z)}
  toPin(p=this.cur){return dist([p.x,p.z],this.H.pin)}
  // 預設的桿、方向、建議力道
  ready(){const p=this.cur,l=this.lie(),d=this.toPin();this.putt=l==='green'||l==='fringe'&&d<14;this.reach=P.puttMax(d);if(this.putt){this.c=7;this.a=Math.atan2(this.H.pin[0]-p.x,-(this.H.pin[1]-p.z));this.plan();return}
    const mx=P.CARRY[0]*P.lieK(P.CLUBS[0],l).v**1.7;const use=l==='tee'&&this.H.par>3?0:1;const t=this.H.aim(p.x,p.z,Math.min(P.CARRY[use]*(l==='tee'?1:P.lieK(P.CLUBS[use],l).v**1.7),mx));this.a=Math.atan2(t[0]-p.x,-(t[1]-p.z));const D=dist([p.x,p.z],t),dh=this.H.h(...t)-this.H.h(p.x,p.z),pin=t[0]===this.H.pin[0];const need=D+dh*.9-(pin?4:8);let b=6;for(let i=6;i>=0;i--){if(l!=='tee'&&i===0)break;if(l==='sand'&&i<3)break;const r=P.CARRY[i]*P.lieK(P.CLUBS[i],l).v**1.7;b=i;if(r>=need)break}this.c=b;this.plan()}
  club(k){if(this.putt)return;this.c=Math.max(0,Math.min(6,this.c+k));this.plan()}
  toggle(){const l=this.lie();if(this.putt){if(l!=='green'){this.putt=false;this.c=6;this.plan()}}else if(l==='fringe'||l==='green'||l==='fair'&&this.toPin()<20){this.putt=true;this.c=7;this.plan()}}
  turn(a){this.a+=a;this.plan(1)}
  shot(pw,f){const p=this.cur,l=this.lie();f*=this.easy?.38:.85;if(this.putt)return P.putt(this.a,this.reach*pw,f*(this.easy?.5:1));const c=P.CLUBS[this.c];return P.launch(this.a,c,P.speedFor(this.c,pw),f,P.lieK(c,l))}
  // 建議力道：用同一套物理試打，找最接近洞（或目標）的力道
  plan(quick){const p=this.cur,H=this.H,pin=H.pin;const near=b=>{let m=1e9,e=null;for(const q of b){const d=Math.hypot(q[0]-pin[0],q[2]-pin[1]);if(d<m){m=d;e=q}}return m};
    const tryP=(w,cut)=>{const t=[];const b=P.sim(H,p.x,p.z,this.shot(w,0),this.putt?[0,0]:this.W,{cut,trace:t,easy:0,dt:1/70});return{b,t,d:dist([b.x,b.z],pin),L:dist([b.x,b.z],[p.x,p.z])}};
    if(this.putt){const D=this.toPin();if(this.easy&&!quick){ // 簡單模式：方向也先抓好坡度
        const a0=this.a;let best=[1e9,a0,.5];for(const da of[-.16,-.10,-.06,-.03,-.012,0,.012,.03,.06,.10,.16]){this.a=a0+da;let lo=.05,hi=1;for(let i=0;i<7;i++){const m=(lo+hi)/2,r=tryP(m);const over=r.b.st==='in'?0:this.along(r.b)-D-.35;if(r.b.st==='in'){lo=hi=m;break}if(over>0)hi=m;else lo=m}const r=tryP((lo+hi)/2),q=r.b.st==='in'?-1+Math.abs(da):Math.abs(near(r.t))+Math.abs(da)*.2;if(q<best[0])best=[q,this.a,(lo+hi)/2]}this.a=best[1];this.sug=best[2]}
      else{let lo=.03,hi=1;for(let i=0;i<8;i++){const m=(lo+hi)/2,r=tryP(m);if(r.b.st==='in'){lo=hi=m;break}if(this.along(r.b)>D+.35)hi=m;else lo=m}this.sug=(lo+hi)/2}
      const r=tryP(this.sug);this.path=r.t.filter((_,i)=>i%4===0).map(q=>[q[0],q[2]]);if(this.path.length<2)this.path=[[p.x,p.z],pin];this.tgt=[r.b.x,r.b.z];return}
    const D=this.toPin(),full=tryP(1,false);const along=b=>this.along(b);let s=1;if(full.b.st==='in')s=1;else if(along(full.b)>D+2){let lo=.1,hi=1;for(let i=0;i<7;i++){const m=(lo+hi)/2;if(along(tryP(m).b)>D)hi=m;else lo=m}s=(lo+hi)/2}this.sug=s;const r=s<1?tryP(s):full;const e=r.b.land||[r.b.x,r.b.z];this.tgt=e;this.path=r.t.filter((_,i)=>i%5===0).map(q=>[q[0],q[2]]);const k=this.path.findIndex(q=>dist(q,[p.x,p.z])>=dist(e,[p.x,p.z])-1);if(k>1)this.path.length=k+1;this.full=dist(full.b.land||[full.b.x,full.b.z],[p.x,p.z])}
  along(b){const p=this.cur,u=Math.atan2(this.H.pin[0]-p.x,-(this.H.pin[1]-p.z));return(b.x-p.x)*Math.sin(u)-(b.z-p.z)*Math.cos(u)}
  hit(pw,f){const p=this.cur,b=new P.Ball(this.H,p.x,p.z);b.easy=this.easy;b.hit(this.shot(pw,f));p.n++;this.ball=b;this.pw=pw;this.f=f;return b}
  // 球停了：回傳這一桿的結果
  settle(){const p=this.cur,b=this.ball,H=this.H,d=dist(b.from,[b.x,b.z]),was=p.tee;let r={st:b.st,d,lie:null,pen:0};p.tee=false;if(b.st==='in'){p.done=true;p.score[this.hi]=p.n;r.name=NAME(p.n,H.par);p.x=H.pin[0];p.z=H.pin[1]}
    else if(b.st==='water'){p.n++;r.pen=1;const[x,z]=this.drop(b.safe);p.x=x;p.z=z}else if(b.st==='ob'){p.n++;r.pen=1;p.x=b.from[0];p.z=b.from[1];p.tee=was}else{p.x=b.x;p.z=b.z}
    if(!p.done){r.lie=this.lie(p);r.left=this.toPin(p);if(p.n>=this.max){p.done=true;p.n=this.max;p.score[this.hi]=p.n;r.out=1;r.name=NAME(p.n,H.par)}}r.hole=this.P.every(q=>q.done);this.last=r;return r}
  // 水池罰桿：放在入水前最後經過的岸上，挑平一點的位置
  drop([x,z]){const H=this.H,[px,pz]=H.pin,ok=(a,b)=>H.dW(a,b)>2&&H.at(a,b)!=='ob'&&H.at(a,b)!=='sand';if(!ok(x,z))for(let r=1;r<40;r+=1.5)for(let k=0;k<12;k++){const a=x+Math.cos(k*.524)*r,b=z+Math.sin(k*.524)*r;if(ok(a,b)&&Math.hypot(a-px,b-pz)>Math.hypot(x-px,z-pz)-6)return[a,b]}return[x,z]}
  next(){if(this.P.every(p=>p.done)){if(this.hi>=this.L.length-1)return'end';this.hi++;this.setup();return'hole'}this.pick();return'turn'}
  total(p){let s=0,par=0;p.score.forEach((n,i)=>{s+=n;par+=HOLES[this.L[i]].par});return{s,d:s-par}}
}
// 電腦：照建議打，加上跟程度有關的誤差
export function bot(G,lv=1,r=Math.random){const g=()=>(r()+r()+r()-1.5)/1.5,e=[.16,.09,.045][lv],f=[.75,.42,.20][lv];return{p:Math.max(.05,Math.min(1.08,G.sug*(1+g()*e*(G.putt?1.1:1)))),f:g()*f*(G.putt?.5:1)}}
