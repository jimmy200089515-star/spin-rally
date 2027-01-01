// 電腦。只看 view()（自己的牌＋桌上看得到的），不偷看別人
import{kind,isFl,counts,shanten}from'./rules.js';
// 還沒看到的張數
export function remain(v){const r=new Int8Array(34).fill(4),s=id=>{if(!isFl(id))r[kind(id)]--};v.me?.h.forEach(s);v.p.forEach(p=>{p.r.forEach(s);p.m.forEach(m=>m.ids?.forEach(s))});return r}
// 進張：摸到哪些牌會更接近胡
export function gain(c,need,s,rem){let n=0;for(let k=0;k<34;k++)if(rem[k]>0&&c[k]<4){if(!c[k]&&(k>26||!((k%9>0&&c[k-1])||(k%9<8&&c[k+1])||(k%9>1&&c[k-2])||(k%9<7&&c[k+2]))))if(s>0)continue;c[k]++;if(shanten(c,need)<s)n+=rem[k];c[k]--}return n}
const edge=k=>k>26?0:Math.min(k%9,8-k%9)+1; // 字牌 0、么九 1、中張到 5
// 別家看起來快聽了的程度，和打出 k 的危險
function threat(v){const late=v.left<18?.35:v.left<34?.15:0;return v.p.map((p,i)=>i===v.me.i?0:Math.min(1,[0,.05,.2,.5,.85,1][p.m.length]+late))}
function danger(k,v,rem,th){let d=0;v.p.forEach((p,i)=>{if(!th[i])return;let x=k>26?(rem[k]>=2?.9:rem[k]?.35:.05):.45+edge(k)*.11;if(p.r.some(r=>kind(r)===k))x*=.35;if(rem[k]===0)x*=.3;
    // 只吃碰同一門，多半在做一色
    const o=p.m.filter(m=>m.open&&m.k<27);if(p.m.length>=2&&o.length&&o.every(m=>(m.k/9|0)===(o[0].k/9|0)))x*=k<27&&(k/9|0)===(o[0].k/9|0)?1.6:k<27?.5:1.2;d+=x*th[i]});return d}
export function decide(v,level=1,rng=Math.random){const{h,o,i}=v.me,need=5-v.p[i].m.length,c=counts(h),rem=remain(v);if(!o)return null;
  if(o.turn){if(o.zimo)return{a:'zimo'};const s=shanten(c,need);
    for(const k of o.ankan||[]){c[k]-=4;const t=shanten(c,need-1);c[k]+=4;if(t<=s)return{a:'ankan',k}}
    for(const k of o.kakan||[]){c[k]--;const t=shanten(c,need);c[k]++;if(t<=s&&(level<2||rem[k]===0||k>26||s<2))return{a:'kakan',k}}
    const L=[];for(let k=0;k<34;k++)if(c[k]){c[k]--;L.push({k,s:shanten(c,need)});c[k]++}const m=Math.min(...L.map(x=>x.s)),th=threat(v),T=Math.max(...th);
    const fear=level===2?(m>=2?T*1.6:m===1?T*.55:T*.12):level===1?(m>=2&&T>.7?.9:0):0;
    for(const x of L){if(fear&&m>=2&&T>.55)x.v=-x.s*6;else if(x.s>m){x.v=-1e6;continue}else x.v=0;
      if(x.s===m||level===2&&fear>1){c[x.k]--;const g=gain(c,need,x.s,rem);c[x.k]++;x.v+=level===2?g:level?g*.75+rng()*7:g*.5+rng()*9}
      x.v-=edge(x.k)*.25;const mine=x.k>=31||x.k===27+v.rw||x.k===27+v.p[i].w;if(x.k>26)x.v+=mine?-.9*(rem[x.k]>0):.3;if(fear)x.v-=danger(x.k,v,rem,th)*fear*12}
    L.sort((a,b)=>b.v-a.v);const k=L[0].k,ids=h.filter(x=>kind(x)===k);return{a:'discard',id:ids.includes(v.me.d)?v.me.d:ids[0]}}
  if(o.ron)return{a:'ron'};const k=kind(v.last.id),s=shanten(c,need),yaku=k>=31||k===27+v.rw||k===27+v.p[i].w;
  if(o.kan){c[k]-=3;const t=shanten(c,need-1);c[k]+=3;if(t<=s&&level&&(s>0||level===2))return{a:'kan'}}
  if(o.pon){c[k]-=2;const t=shanten(c,need-1);c[k]+=2;if(t<s&&(level===2||rng()<(level?.9:.75))||t===s&&yaku&&s>=2&&level)return{a:'pon'}}
  if(o.chi){let best=null;for(const b of o.chi){const T=[b,b+1,b+2].filter(t=>t!==k);T.forEach(t=>c[t]--);const t=shanten(c,need-1),g=t<s?gain(c,need-1,t,rem):0;T.forEach(t=>c[t]++);if(t<s&&(!best||g>best.g))best={b,g}}if(best&&(level===2||rng()<(level?.8:.55)))return{a:'chi',k:best.b}}
  return{a:'pass'}}
