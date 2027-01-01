// 電腦。k：0 衝衝（什麼都買）、1 穩穩（留現金）、2 精精（湊整組、會用卡）
import{N,CELLS,MEMBERS,LANDS,GROUPS,RULE as U,CARDS,FATES,EVENTS,STOCKS,kind}from'./data.js';
import{toll,buildCost,buildOpts,owned,fullGroup,targets,worth,buyPrice,rank,shopPrice,tradable,maxCards,shares}from'./engine.js';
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
  if(C.has('even')){const L=T('even').map(i=>({i,s:(S.P[i].c-P.c)/2})).sort((a,b)=>b.s-a.s);if(L[0]?.s>1800)return{a:'card',c:'even',x:L[0].i}}
  if(C.has('up')){const L=T('up').map(c=>({c,s:toll(S,c,1,S.L[c].l+1)-toll(S,c,1)})).sort((a,b)=>b.s-a.s);if(L[0])return{a:'card',c:'up',x:L[0].c}}
  if(C.has('sale')&&!P.sale&&P.c>2000)return{a:'card',c:'sale',x:0};
  if(C.has('audit')){const L=T('audit').map(i=>({i,s:S.P[i].c*.15})).sort((a,b)=>b.s-a.s);if(L[0]?.s>(P.cards.length>=3?400:900))return{a:'card',c:'audit',x:L[0].i}}
  if(C.has('steal')){const L=T('steal').sort((a,b)=>S.P[b].cards.length-S.P[a].cards.length);if(L.length)return{a:'card',c:'steal',x:L[0]}}
  if(C.has('stuck')){const L=T('stuck');if(L.length)return{a:'card',c:'stuck',x:rank(S).find(i=>L.includes(i))}}
  if(C.has('sky')){const E=T('sky'),pot=S.P.map((_,i)=>owned(S,i).reduce((a,c)=>a+toll(S,c,1),0)),mine=pot[p],rest=pot.reduce((a,b)=>a+b,0)-mine;if(mine>rest*.5&&mine>800&&E.includes('fest'))return{a:'card',c:'sky',x:'fest'};if(mine>rest*.45&&E.includes('trip'))return{a:'card',c:'sky',x:'trip'};if(mine<rest*.2&&rest>2500&&E.includes('dark'))return{a:'card',c:'sky',x:'dark'};if(P.cards.length>=3&&E.includes('sale'))return{a:'card',c:'sky',x:'sale'}}
  if(C.has('bus')&&!S.evt){const L=T('bus').map(c=>({c,s:synergy(S,p,c)+CELLS[c].p/5000})).filter(o=>P.c-CELLS[o.c].p>=reserve(S,p,k)*.5).sort((a,b)=>b.s-a.s);if(L[0]&&(L[0].s>1.1||P.cards.length>=3))return{a:'card',c:'bus',x:L[0].c}}
  if(C.has('buyout')){const L=T('buyout').filter(c=>P.c-buyPrice(S,c)>=reserve(S,p,k)*.6).map(c=>{const C_=CELLS[c];return{c,s:C_.g!=null&&have(S,p,C_.g)===MEMBERS[C_.g].length-1?3+C_.p/4000:fullGroup(S,c)?1.5+C_.p/4000:0}}).filter(o=>o.s>(k===0?1:k===1?2.5:1.2)).sort((a,b)=>b.s-a.s);if(L[0])return{a:'card',c:'buyout',x:L[0].c}}
  if(C.has('dig')){const lead=rank(S)[0],L=T('dig').map(c=>({c,s:(toll(S,c,1)-toll(S,c,1,S.L[c].l-1))*(S.L[c].o===lead?1.4:1)})).sort((a,b)=>b.s-a.s);if(L[0]&&L[0].s>(k===2?900:600))return{a:'card',c:'dig',x:L[0].c}}
  if(C.has('boost')&&!P.boost){let e=0;for(const c of owned(S,p))e+=toll(S,c,1)*near(S,p,c)/36;if(e>(k===2?500:350)||P.cards.length>=3&&e>100)return{a:'card',c:'boost'}}
  if(C.has('block')){const L=T('block').map(c=>({c,s:toll(S,c,1)*Math.min(1,near(S,p,c,1,9)/8)})).sort((a,b)=>b.s-a.s);if(L[0]&&L[0].s>(P.cards.length>=3?250:600))return{a:'card',c:'block',x:L[0].c}}
  if(C.has('dice')){const L=[1,2,3,4,5,6].map(n=>{const c=(P.pos+n)%N,C_=CELLS[c],X=S.L[c];let s=0;if(C_.p){if(!X)s=P.c-C_.p>300?600+synergy(S,p,c)*1400:0;else if(X.o!==p)s=-toll(S,c)}else if(C_.t==='chance')s=500;else if(C_.t==='game')s=600;else if(C_.t==='shop')s=150;else if(C_.t==='fair')s=S.pot;else if(C_.t==='jam')s=-900;else if(C_.t==='go')s=1200;else if(C_.t==='tax')s=-P.c*.1;return{n,s}}).sort((a,b)=>b.s-a.s);if(L[0].s>1500||my.e>900&&L[0].s>=0||P.cards.length>=3&&L[0].s>300)return{a:'card',c:'dice',x:L[0].n}}
  if(C.has('swap')){const L=T('swap').map(i=>({i,s:my.e-risk(S,p,S.P[i].pos).e+(S.P[i].pos>P.pos?(S.P[i].pos-P.pos)*55:-(P.pos-S.P[i].pos)*55)})).sort((a,b)=>b.s-a.s);if(L[0]&&L[0].s>(P.cards.length>=3?300:700))return{a:'card',c:'swap',x:L[0].i}}
  return null}
// ── 交易：算「換了以後」對一個人值多少
const CARDV=450;
function val(S,L,p){let v=0,r=0;for(const c of LANDS){const X=L[c];if(X?.o!==p)continue;const C=CELLS[c];v+=C.p*(X.m?.55:1);if(C.t==='rail')r++}v+=[0,0,500,1300,2400][r];MEMBERS.forEach(m=>{const h=m.filter(c=>L[c]?.o===p),P=m.reduce((a,c)=>a+CELLS[c].p,0);if(h.length===m.length)v+=P*.75;else if(h.length===m.length-1&&m.length>2)v+=P*.12});return v}
// 交換以後兩邊各賺多少（現金也算）
export function gain(S,from,to,g,w){const L={};for(const c of LANDS)if(S.L[c])L[c]={...S.L[c]};const a0=val(S,L,from),b0=val(S,L,to);for(const c of g.l)L[c].o=to;for(const c of w.l)L[c].o=from;const k=(w.k.length-g.k.length)*CARDV,d=w.c-g.c;return[val(S,L,from)-a0+k+d,val(S,L,to)-b0-k-d]}
export function accept(S,p,from,g,w,k=S.P[p].k){const[a,b]=gain(S,from,p,g,w),late=S.R&&S.r>S.R-3?.6:1;if(w.c&&S.P[p].c-w.c+g.c<reserve(S,p,k)*.5)return false;return b>=150+Math.max(0,a*late)*[.3,.52,.45][k]}
// 提出交易：差一塊就湊齊的地，用錢或零散的地去換
function offer(S,p,k){const P=S.P[p];if(!S.opt.trade||S.off||S.r<6||S.r-P.of<8||S.R&&S.r>=S.R)return null;const mine=tradable(S,p),R=reserve(S,p,k);let B=null;
  for(let g=0;g<GROUPS.length;g++){const m=MEMBERS[g],miss=m.filter(c=>S.L[c]?.o!==p);if(miss.length!==1)continue;const c=miss[0],X=S.L[c];if(!X||X.l||S.P[X.o].bust)continue;const o=X.o,cand=[[],...mine.filter(x=>CELLS[x].g!==g&&!fullGroup(S,x)).map(x=>[x])];
    for(const l of cand){const[,b]=gain(S,p,o,{l,k:[],c:0},{l:[c],k:[],c:0}),[a]=gain(S,p,o,{l,k:[],c:0},{l:[c],k:[],c:0});let pay=Math.ceil((150+Math.max(0,a)*.55-b)/1.3/100)*100;pay=Math.max(0,pay);const G={l,k:[],c:pay};if(!l.length&&!pay||P.c-pay<R*.6)continue;const s=a-pay;if(s>400&&(!B||s>B.s)&&accept(S,o,p,G,{l:[c],k:[],c:0},1))B={s,to:o,g:G,w:{l:[c],k:[],c:0}}}}
  return B&&{a:'offer',to:B.to,g:B.g,w:B.w}}
// ── 股票：便宜買、貴了賣。個性決定下手多重
function stock(S,p,k){if(!S.stk||S.R&&S.r>=S.R||S.r-(S.P[p].sr||-9)<2)return null;const P=S.P[p],R=reserve(S,p,k)*1.3+600,L=STOCKS.map((s,i)=>({i,d:S.stk.p[i]/s.p,v:S.stk.p[i],n:P.s[i]}));const sell=L.filter(o=>o.n&&(o.d>[1.35,1.18,1.25][k]||P.c<R*.5)).sort((a,b)=>b.d-a.d)[0];if(sell)return{a:'stk',i:sell.i,n:-sell.n};
  const buy=L.filter(o=>o.d<[.95,.8,.88][k]&&o.n<8).sort((a,b)=>a.d-b.d)[0];if(buy&&S.r>2){const n=Math.min(8-buy.n,Math.floor((P.c-R)*[.5,.25,.4][k]/buy.v));if(n>0)return{a:'stk',i:buy.i,n}}return null}
// 卡片值多少（給卡片店用）
const wish=(S,p,c)=>{const P=S.P[p],mine=owned(S,p).length,T=targets(S,p,c);return{dice:650,block:mine>3?700:300,pass:950,buyout:900,dig:600,boost:mine>3?800:300,swap:400,treat:(S.P.filter(x=>!x.bust).length-1)*500,up:T?.length?1500:0,shield:mine>3?520:100,audit:600,stuck:650,bus:T?.length?800:0,steal:T?.length?650:0,sale:900,sky:700,even:Math.max(0,...S.P.map((o,i)=>i===p||o.bust?0:(o.c-P.c)/2))}[c]||0};
// 拍賣最多願意出多少
export function bidMax(S,p,c,k=S.P[p].k){const P=S.P[p],C=CELLS[c],sy=synergy(S,p,c),late=S.R&&S.r>=S.R-1;return Math.min(P.c-reserve(S,p,k)*(sy>.9?.35:.8),C.p*(late?.9:[.95,.72,.8][k]+sy*.42))}
// 輪到出價時要不要加
export function bidNext(S,p){const q=S.ask,m=bidMax(S,p,q.c),v=q.top<0?q.min:q.cur+U.step;if(q.top===p||q.out.includes(p))return null;if(m<v)return{a:'out'};const jump=m-v>900?300:m-v>400?200:0;return{a:'bid',v:v+(q.top<0?0:jump)}}
// 小遊戲成績：跟一般人玩差不多
export function miniScore(g,rnd=Math.random){const n=rnd()+rnd()+rnd()-1.5;switch(g){case'shake':return Math.round(38+n*11);case'ten':return+(10+n*.75+(rnd()<.5?-.12:.12)).toFixed(2);case'rain':return Math.max(4,Math.round(23+n*7));case'claw':return Math.max(0,Math.round((9+n*6)));default:return rnd()*5|0}}
const fateV=(S,p,i)=>{const F=FATES[i],lv=owned(S,p).reduce((a,c)=>a+S.L[c].l,0),n=S.P.filter(x=>!x.bust).length-1;return(F.m||0)+(F.each||0)*n-(F.fix||0)*lv-(F.land||0)*owned(S,p).length+(F.to===0?1800:F.to===18?-800:F.to===27?S.pot:0)+({storm:lv?-900:0,boost:500,card:450,sale:600,up:lv||owned(S,p).length?1000:0,lost:100,bull:shares(S,p)*.2}[F.x]||0)};
export function decide(S,k,p0){const q=S.ask,p=q.who?p0:q.p,P=S.P[p];k??=P.k;
  switch(q.k){
    case'jam':{const r=risk(S,p);return q.can&&P.c>1500&&r.e<(k===1?500:800)?{a:'pay'}:{a:'wait'}}
    case'roll':return card(S,p,k)||stock(S,p,k)||offer(S,p,k)||{a:'roll'};
    case'buy':{const sy=synergy(S,p,q.c),left=P.c-q.v,R=reserve(S,p,k);return left>=R||sy>=.8&&left>=R*.35||k===0&&left>=150||S.R&&S.r>=S.R-1&&left>=R*.5?{a:'buy'}:{a:'skip'}}
    case'pass':return q.v>=(k===2?700:450)||P.c<q.v||P.cards.length>=3?{a:'use'}:{a:'pay'};
    case'build':{const o=bestBuild(S,p,k);return o&&P.c-o.v>=reserve(S,p,k)&&o.s>.15?{a:o.a,c:o.c}:{a:'skip'}}
    case'debt':return{a:'auto'};
    case'fate':return{a:'pick',x:fateV(S,p,q.o[0])>=fateV(S,p,q.o[1])?q.o[0]:q.o[1]};
    case'pick':return{a:'pick',x:wish(S,p,q.o[0])>=wish(S,p,q.o[1])?q.o[0]:q.o[1]};
    case'prize':return{a:P.cards.length<2&&P.c>3000&&k!==1?'card':'cash'};
    case'shop':{const L=q.it.map(c=>({c,v:shopPrice(S,p,c),s:wish(S,p,c)*[1.15,1,1.1][k]})).filter(o=>o.s>o.v&&P.c-o.v>=reserve(S,p,k)*.7).sort((a,b)=>b.s/b.v-a.s/a.v);return L[0]?{a:'buy',c:L[0].c}:{a:'skip'}}
    case'deal':return{a:accept(S,p,q.from,q.g,q.w,k)?'yes':'no'};
    case'bid':return bidNext(S,p)||{a:'out'};
    case'mini':return{a:'mini',v:miniScore(q.g)}}
}
