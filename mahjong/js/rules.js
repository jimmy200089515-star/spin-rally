// 牌型、聽牌、向聽數、台數。純計算，不碰畫面
// 牌種 k：0–8 萬、9–17 筒、18–26 條、27–30 東南西北、31–33 中發白、34–41 春夏秋冬梅蘭竹菊
// 牌 id：0–143，同一種有四張；花各一張
export const kind=id=>id<136?id>>2:id-102;
export const isFl=id=>id>=136;
const NUM='一二三四五六七八九',HON='東南西北中發白',FL='春夏秋冬梅蘭竹菊';
export const kName=k=>k<27?NUM[k%9]+'萬筒條'[k/9|0]:k<34?HON[k-27]:FL[k-34];
export const WIND='東南西北';
export const sortHand=h=>[...h].sort((a,b)=>a-b);
export const counts=ids=>{const c=new Uint8Array(34);for(const i of ids)if(!isFl(i))c[kind(i)]++;return c};

// ── 向聽數：每一門先算出「湊了 m 組、有沒有眼」時最多還有幾個搭子，再合起來
const memo=[new Map(),new Map()];
function suit(c,o,hon){const n=hon?7:9;let key=0;for(let i=0;i<n;i++)key=key*5+c[o+i];const M=memo[hon?1:0];let f=M.get(key);if(f)return f;f=new Int8Array(12).fill(-1);const a=Array.from({length:n+2},(_,i)=>i<n?c[o+i]:0);
  const rec=(i,m,t,p)=>{while(i<n&&!a[i])i++;if(i>=n){const k=p*6+m;if(t>f[k])f[k]=t;return}
    if(a[i]>=3&&m<5){a[i]-=3;rec(i,m+1,t,p);a[i]+=3}
    if(!hon&&i<n-2&&a[i+1]&&a[i+2]&&m<5){a[i]--;a[i+1]--;a[i+2]--;rec(i,m+1,t,p);a[i]++;a[i+1]++;a[i+2]++}
    if(a[i]>=2){a[i]-=2;if(!p)rec(i,m,t,1);if(t<5)rec(i,m,t+1,p);a[i]+=2}
    if(!hon&&t<5){if(i<n-1&&a[i+1]){a[i]--;a[i+1]--;rec(i,m,t+1,p);a[i]++;a[i+1]++}if(i<n-2&&a[i+2]){a[i]--;a[i+2]--;rec(i,m,t+1,p);a[i]++;a[i+2]++}}
    const q=a[i];a[i]=0;rec(i+1,m,t,p);a[i]=q};
  rec(0,0,0,0);M.set(key,f);return f}
// need：還要湊幾組（5 減掉已經吃碰槓的）。0 是聽牌，-1 是胡牌
export function shanten(c,need){let g=new Int8Array(12).fill(-1);g[0]=0;for(const[o,h]of[[0,0],[9,0],[18,0],[27,1]]){const f=suit(c,o,h),r=new Int8Array(12).fill(-1);
    for(let p=0;p<2;p++)for(let m=0;m<6;m++){const x=g[p*6+m];if(x<0)continue;for(let q=0;q+p<2;q++)for(let n=0;n+m<6;n++){const y=f[q*6+n];if(y>=0&&x+y>r[(p+q)*6+m+n])r[(p+q)*6+m+n]=x+y}}g=r}
  let b=99;for(let p=0;p<2;p++)for(let m=0;m<=need;m++){const t=g[p*6+m];if(t>=0)b=Math.min(b,2*need-2*m-Math.min(t,need-m)-p)}return b}
export const isWin=(c,need)=>{let n=0;for(let i=0;i<34;i++)n+=c[i];return n===need*3+2&&shanten(c,need)===-1};
// 聽哪些牌。自己已經拿滿四張的不算
export function waits(c,need){const r=[];if(shanten(c,need)!==0)return r;for(let k=0;k<34;k++)if(c[k]<4){c[k]++;if(shanten(c,need)===-1)r.push(k);c[k]--}return r}
// 所有拆法：{pair, sets:[{t:'c'順 |'p'刻, k}]}
export function splits(c,need){const out=[],a=Array.from(c),S=[];
  const rec=(i,n)=>{while(i<34&&!a[i])i++;if(i>=34){if(!n)out.push({pair:P,sets:S.map(x=>({...x}))});return}if(!n)return;
    if(a[i]>=3){a[i]-=3;S.push({t:'p',k:i});rec(i,n-1);S.pop();a[i]+=3}
    if(i<27&&i%9<7&&a[i+1]&&a[i+2]){a[i]--;a[i+1]--;a[i+2]--;S.push({t:'c',k:i});rec(i,n-1);S.pop();a[i]++;a[i+1]++;a[i+2]++}};
  let P=0;for(P=0;P<34;P++)if(a[P]>=2){a[P]-=2;rec(0,need);a[P]+=2}return out}

// ── 台數
// x：{c 手裡的牌（含胡的那張）, melds:[{t:'c'|'p'|'k', k, open}], win 胡的牌, zimo, seat 門風, round 圈風, fl:[花 0–7], last, kan, rob, sky, earth}
export function tai(x){const need=5-x.melds.length,open=x.melds.filter(m=>m.open).length,clean=!open;let best=null;
  const b=Uint8Array.from(x.c);b[x.win]--;const W=waits(b,need);
  for(const d of splits(x.c,need)){const I=[],add=(n,t)=>I.push([n,t]),S=[...d.sets.map(s=>({...s,own:1})),...x.melds],tr=S.filter(s=>s.t!=='c'),all=[d.pair,...S.map(s=>s.k)];
    // 最後一張在哪裡：放槍胡的刻子不算暗刻，但如果那張可以算在順子或眼裡就不影響
    const inC=d.sets.filter(s=>s.t==='c'&&x.win>=s.k&&x.win<=s.k+2),inP=d.pair===x.win,inT=d.sets.some(s=>s.t==='p'&&s.k===x.win);
    let dark=d.sets.filter(s=>s.t==='p').length+x.melds.filter(m=>m.t==='k'&&!m.open).length;if(!x.zimo&&inT&&!inP&&!inC.length)dark--;
    const one=W.length===1;
    if(x.sky)add('天胡',16);else if(x.earth)add('地胡',16);
    else{if(clean&&x.zimo)add('門清自摸',3);else if(clean)add('門清',1);else if(x.zimo)add('自摸',1);
      if(open===5)add(x.zimo?'半求人':'全求人',x.zimo?1:2);else if(one)add(inP?'單吊':inC.some(s=>x.win===s.k+1)?'中洞':'邊張',1)}
    const hon=all.some(k=>k>=27),su=new Set(all.filter(k=>k<27).map(k=>k/9|0));
    if(!x.zimo&&!hon&&!x.fl.length&&!tr.length&&W.length>1&&inC.some(s=>(x.win===s.k&&s.k%9!==6)||(x.win===s.k+2&&s.k%9!==0)))add('平胡',2);
    const T=k=>tr.some(s=>s.k===k),dr=[31,32,33].filter(T),wd=[27,28,29,30].filter(T);
    if(dr.length===3)add('大三元',8);else if(dr.length===2&&d.pair>=31)add('小三元',4);else for(const k of dr)add(['紅中','青發','白板'][k-31],1);
    if(wd.length===4)add('大四喜',16);else if(wd.length===3&&d.pair>=27&&d.pair<31)add('小四喜',8);else{if(T(27+x.round))add('圈風'+WIND[x.round],1);if(T(27+x.seat))add('門風'+WIND[x.seat],1)}
    if(dark>=3)add(['三暗刻','四暗刻','五暗刻'][dark-3],[2,5,8][dark-3]);
    if(!su.size)add('字一色',16);else{if(tr.length===5)add('碰碰胡',4);if(su.size===1)add(hon?'混一色':'清一色',hon?4:8)}
    flowers(x,add);
    if(x.last)add(x.zimo?'海底撈月':'河底撈魚',1);if(x.kan)add('槓上開花',1);if(x.rob)add('搶槓',1);
    const t=I.reduce((s,i)=>s+i[1],0);if(!best||t>best.t)best={t,items:I,split:d}}
  return best}
function flowers(x,add){for(const o of[0,4]){const q=x.fl.filter(f=>f>=o&&f<o+4);if(q.length===4)add(o?'花槓 梅蘭竹菊':'花槓 春夏秋冬',2);else if(q.includes(o+x.seat))add('正花 '+FL[o+x.seat],1)}}
