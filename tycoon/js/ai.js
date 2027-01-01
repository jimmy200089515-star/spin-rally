// 電腦。k：0 衝衝（什麼都買）、1 穩穩（留現金）、2 精精（湊整組、會用卡）
import{N,CELLS,MEMBERS,RULE as U}from'./data.js';
import{toll,buildCost,buildOpts,owned,fullGroup,targets,worth,buyPrice,rank}from'./engine.js';
const W=[0,0,1,2,3,4,5,6,5,4,3,2,1];
// 從 pos 開始，下一次擲骰預期要付的錢與最糟的情況
export function risk(S,p,pos=S.P[p].pos){let e=0,m=0;for(let d=2;d<=12;d++){const c=(pos+d)%N,X=S.L[c];if(X&&X.o!==p&&!X.m){const v=toll(S,c);e+=v*W[d]/36;if(W[d]>=3)m=Math.max(m,v)}}return{e,m}}
const near=(S,p,c,lo=1,hi=12)=>S.P.reduce((a,q,i)=>{if(i===p||q.bust)return a;const d=(c-q.pos+N)%N;return a+(d>=lo&&d<=hi?W[d]||1:0)},0);
const have=(S,p,g)=>MEMBERS[g].filter(c=>S.L[c]?.o===p).length;
const reserve=(S,p,k)=>{const r=risk(S,p),late=S.R&&S.r>=S.R-1;return late?r.m*[.3,.9,.6][k]:[200+r.e*1.2,1200+r.m*.9,500+r.e*2][k]};
// 一塊地對 p 的額外價值：湊成一組、或擋別人
const synergy=(S,p,c)=>{const C=CELLS[c];if(C.t==='rail')return .25*owned(S,p).filter(i=>CELLS[i].t==='rail').length;const n=MEMBERS[C.g].length,h=have(S,p,C.g);let s=h===n-1?1.2:h*.35;for(let o=0;o<S.P.length;o++)if(o!==p&&have(S,o,C.g)===n-1)s+=.8;return s};
function bestBuild(S,p,k){const O=buildOpts(S,p).map(o=>{if(o.a==='redeem'){const X=S.L[o.c];return{...o,s:(CELLS[o.c].p*(fullGroup(S,o.c)?.3:.14))/o.v*(X.l?1:.9)}}const a=toll(S,o.c,1),b=toll(S,o.c,1,S.L[o.c].l+1);return{...o,s:(b-a)/o.v*(1+near(S,p,o.c)*.04)*(k===2&&fullGroup(S,o.c)?1.25:1)}});return O.sort((a,b)=>b.s-a.s)[0]}
function card(S,p,k){const P=S.P[p];if(S.used)return null;const C=new Set(P.cards),my=risk(S,p),T=x=>targets(S,p,x);
  if(C.has('treat'))return{a:'card',c:'treat'};
  if(C.has('buyout')){const L=T('buyout').filter(c=>P.c-buyPrice(S,c)>=reserve(S,p,k)*.6).map(c=>{const C_=CELLS[c];return{c,s:C_.g!=null&&have(S,p,C_.g)===MEMBERS[C_.g].length-1?3+C_.p/4000:fullGroup(S,c)?1.5+C_.p/4000:0}}).filter(o=>o.s>(k===0?1:k===1?2.5:1.2)).sort((a,b)=>b.s-a.s);if(L[0])return{a:'card',c:'buyout',x:L[0].c}}
  if(C.has('dig')){const lead=rank(S)[0],L=T('dig').map(c=>({c,s:(toll(S,c,1)-toll(S,c,1,S.L[c].l-1))*(S.L[c].o===lead?1.4:1)})).sort((a,b)=>b.s-a.s);if(L[0]&&L[0].s>(k===2?900:600))return{a:'card',c:'dig',x:L[0].c}}
  if(C.has('boost')){let e=0;for(const c of owned(S,p))e+=toll(S,c,1)*near(S,p,c)/36;if(e>(k===2?500:350)||P.cards.length>=3&&e>100)return{a:'card',c:'boost'}}
  if(C.has('block')){const L=T('block').map(c=>({c,s:toll(S,c,1)*Math.min(1,near(S,p,c,1,9)/8)})).sort((a,b)=>b.s-a.s);if(L[0]&&L[0].s>(P.cards.length>=3?250:600))return{a:'card',c:'block',x:L[0].c}}
  if(C.has('dice')){const L=[1,2,3,4,5,6].map(n=>{const c=(P.pos+n)%N,C_=CELLS[c],X=S.L[c];let s=0;if(C_.p){if(!X)s=P.c-C_.p>300?600+synergy(S,p,c)*1400:0;else if(X.o!==p)s=-toll(S,c)}else if(C_.t==='chance')s=500;else if(C_.t==='fair')s=S.pot;else if(C_.t==='jam')s=-900;else if(C_.t==='go')s=1200;else if(C_.t==='tax')s=-P.c*.1;return{n,s}}).sort((a,b)=>b.s-a.s);if(L[0].s>1500||my.e>900&&L[0].s>=0||P.cards.length>=3&&L[0].s>300)return{a:'card',c:'dice',x:L[0].n}}
  if(C.has('swap')){const L=T('swap').map(i=>({i,s:my.e-risk(S,p,S.P[i].pos).e+(S.P[i].pos>P.pos?(S.P[i].pos-P.pos)*55:-(P.pos-S.P[i].pos)*55)})).sort((a,b)=>b.s-a.s);if(L[0]&&L[0].s>(P.cards.length>=3?300:700))return{a:'card',c:'swap',x:L[0].i}}
  return null}
export function decide(S,k=S.P[S.ask.p].k){const q=S.ask,p=q.p,P=S.P[p];
  switch(q.k){
    case'jam':{const r=risk(S,p);return q.can&&P.c>1500&&r.e<(k===1?500:800)?{a:'pay'}:{a:'wait'}}
    case'roll':return card(S,p,k)||{a:'roll'};
    case'buy':{const sy=synergy(S,p,q.c),left=P.c-q.v,R=reserve(S,p,k);return left>=R||sy>=.8&&left>=R*.35||k===0&&left>=150||S.R&&S.r>=S.R-1&&left>=R*.5?{a:'buy'}:{a:'skip'}}
    case'pass':return q.v>=(k===2?700:450)||P.c<q.v||P.cards.length>=3?{a:'use'}:{a:'pay'};
    case'build':{const o=bestBuild(S,p,k);return o&&P.c-o.v>=reserve(S,p,k)&&o.s>.15?{a:o.a,c:o.c}:{a:'skip'}}
    case'debt':return{a:'auto'}}
}
