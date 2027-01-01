// 螢幕和手機共用的介面零件：事件文字、選項面板、地契、小地圖
import{N,CELLS,GROUPS,MEMBERS,LEVELS,CARDS,FATES,TOKENS,RULE,money}from'./data.js';
import{toll,buildOpts,buildCost,canSell,usable,targets,buyPrice,owned,worth,rank,fullGroup}from'./engine.js';
export const el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;for(const x of k.flat())if(x!=null&&x!==false)e.append(x);return e};
export const btn=(c,f,...k)=>{const b=el('button',c,...k);b.type='button';b.onclick=f;return b};
export const svg=s=>{const t=document.createElement('template');t.innerHTML=s;return t.content.firstChild};
// 四個棋子的小圖
const IC=['<circle cx="9" cy="24" r="4"/><circle cx="24" cy="24" r="4"/><path d="M6 20c0-4 3-6 7-6h3l2 5h3l-2-11h-3V6h5l3 12 3 2v2H6z"/><path d="M7 11h8v2H7z"/>','<path d="M8 11h16l-2 17H10z"/><path d="M6.500 7.500h19v3h-19z"/><path d="M17 1h3l-1 7h-3z"/><g fill="var(--tk)"><circle cx="13" cy="24" r="1.600"/><circle cx="17.500" cy="25" r="1.600"/><circle cx="15" cy="20.500" r="1.600"/><circle cx="19.500" cy="21" r="1.600"/></g>','<path d="M10 4h12c4 4 4 11 1 19H9C6 15 6 8 10 4z"/><path d="M12 25h8v2h-8z"/><path fill="var(--tk)" d="M16 14c2 3 2.500 4 0 6-2.500-2-2-3 0-6z"/>','<path d="M2 15h14v7H2zM18 9h7l4 7v6H18z"/><circle cx="8" cy="24" r="3.500"/><circle cx="23" cy="24" r="3.500"/><path d="M4 10h4v4H4zM9 11h4v3H9z"/><path fill="var(--tk)" d="M20.500 11h3.500l2.500 4.500h-6z"/>'];
export const tk=(i,c='')=>{const s=el('span','tk '+c,svg(`<svg viewBox="0 0 32 32" aria-hidden="true">${IC[i]}</svg>`));s.style.setProperty('--tk',TOKENS[i].c);return s};
export const cellName=c=>CELLS[c].n;
export const cellCol=c=>{const C=CELLS[c];return C.g!=null?GROUPS[C.g].c:{go:'#e2402e',chance:'#ffc62e',fate:'#7a3bc4',tax:'#5d6b70',spa:'#1fb3ae',jam:'#f08a1d',fair:'#e2402e',rail:'#2b5b66'}[C.t]};
// 淺色底用深色字
export const inkOn=c=>{const C=CELLS[c];return[2,3,6].includes(C.g)||['chance','jam'].includes(C.t)?'#143a40':'#fff'};
const nm=(S,i)=>i===-1?'銀行':i===-2?'廟會獎金':S.P[i].n;
// ── 把事件套到「看得到的狀態」上，畫面才不會比動畫先跑
export function applyEv(D,e){const P=D.P[e.p],L=D.L;switch(e.k){case'turn':D.t=e.p;D.r=e.r;P.boost=false;break;case'round':D.r=e.r;break;
  case'pay':if(e.a>=0)D.P[e.a].c-=e.n;else if(e.a===-2)D.pot-=e.n;if(e.b>=0)D.P[e.b].c+=e.n;else if(e.b===-2)D.pot+=e.n;break;
  case'move':P.pos=e.path.at(-1);break;case'fly':P.pos=e.c;break;case'swap':P.pos=e.a;D.P[e.x].pos=e.b;break;case'roll':D.last=e.d;break;
  case'buy':L[e.c]={o:e.p,l:0,m:false};break;case'build':case'raze':case'sell':if(L[e.c])L[e.c].l=e.l;break;case'take':L[e.c].o=e.p;break;case'mort':L[e.c].m=true;break;case'redeem':L[e.c].m=false;break;
  case'card':P.cards.push(e.c);break;case'use':{const i=P.cards.indexOf(e.c);if(i>=0)P.cards.splice(i,1);if(e.c==='boost')P.boost=true;break}
  case'block':D.blk[e.c]=e.p+1;break;case'hit':delete D.blk[e.c];break;case'spa':P.half=true;break;case'half':P.half=false;break;case'jam':P.jam=1;break;case'wait':case'free':P.jam=0;break;case'fate':if(FATES[e.i].k==='boost')P.boost=true;break;
  case'bust':P.bust=true;P.cards=[];for(const c in L)if(L[c].o===e.p)delete L[c];for(const c in D.blk)if(D.blk[c]===e.p+1)delete D.blk[c];break;case'final':D.fin=true;break;case'inflate':D.inf=e.x;break;case'over':D.over=e.rank}return D}
// 事件 → 一句話
export function evText(D,e){const n=e.p!=null?nm(D,e.p):'',c=e.c!=null&&CELLS[e.c]?cellName(e.c):'';switch(e.k){case'roll':return`${n}擲出 ${e.d[0]+e.d[1]}`;
  case'pay':return e.why==='過路費'?`${nm(D,e.a)}付 ${money(e.n)} 給${nm(D,e.b)}`:e.why==='買地'||e.why==='蓋房子'||e.why==='清算'||e.why==='贖回'?null:e.b>=0?`${nm(D,e.b)}拿到 ${money(e.n)}（${e.why}）`:`${nm(D,e.a)}付 ${money(e.n)}（${e.why}）`;
  case'buy':return e.full?`${n}湊齊${GROUPS[CELLS[e.c].g].n}，過路費加倍`:`${n}買下${c}`;case'skip':return`${n}沒買${c}`;case'poor':return`${n}錢不夠，買不了${c}`;case'build':return e.l===4?`${c}蓋成地標了`:`${n}在${c}蓋${LEVELS[e.l]}`;case'redeem':return`${n}贖回${c}`;
  case'card':return`${n}拿到一張卡`;case'use':return`${n}用了${CARDS[e.c].n}`;case'block':return`${c}放了路障`;case'hit':return`${n}被路障擋在${c}`;case'take':return`${n}收購${c}`;case'raze':return`${c}的房子${e.storm?'被颱風吹掉':'被拆掉'}一級`;
  case'fate':return`${n}：${FATES[e.i].n}`;case'spa':return`${n}泡溫泉，下次過路費半價`;case'half':return'溫泉優惠，過路費半價';case'jam':return`${n}塞車，要停一次`;case'wait':return`${n}塞車，這次不能走`;case'free':return`${n}付錢上高速公路`;case'speed':return`${n}連三次同點，超速了`;case'again':return`${n}擲出同點，再來一次`;
  case'swap':return`${n}和${nm(D,e.x)}交換位置`;case'bust':return`${n}破產出局`;case'final':return`最後 ${RULE.last} 回合，過路費全部加倍`;case'inflate':return`物價上漲，過路費變 ${e.x} 倍`;case'full':return`${n}的卡片滿了，換成錢`}return null}
// ── 地契
export function deed(S,c){const C=CELLS[c],X=S.L[c],b=el('div','deed'),hd=el('div','deed-h',el('b','',C.n),el('span','',C.g!=null?GROUPS[C.g].n:C.t==='rail'?'車站':''));hd.style.background=cellCol(c);hd.style.color=inkOn(c);b.append(hd);
  if(!C.p){b.append(el('p','',{go:'每次經過領 $2,000。三家以上時，最後一名領 $3,000',chance:'拿一張道具卡，最多 3 張',fate:'翻一張，好壞都有',tax:'付現金的 10%，錢放進廟會',spa:'下一次過路費半價',jam:'下一輪停一次，或付 $500 直接走',fair:`把累積的獎金全部拿走${S.pot?`，現在有 ${money(S.pot)}`:''}`}[C.t]));return b}
  const t=el('table');if(C.t==='rail'){const k=X?LANDSof(S,X.o):0;[1,2,3,4].forEach(i=>t.append(el('tr',X&&!X.m&&k===i?'on':'',el('td','',`${i} 個車站`),el('td','',money(RULE.rail[i]*(S.inf||1))))))}
  else{const f=X&&fullGroup(S,c)?2:1;RULE.toll.forEach((r,l)=>t.append(el('tr',X&&X.l===l&&!X.m?'on':'',el('td','',LEVELS[l]),el('td','',money(Math.round(C.p*r*f*(S.inf||1)/10)*10)))))}
  b.append(el('p','',X?`${S.P[X.o].n}的${X.m?'，抵押中，不收過路費':''}`:`沒有人的，${money(C.p)}`),t);if(C.g!=null)b.append(el('p','dim',`蓋一級 ${money(buildCost(c))}。湊齊 ${MEMBERS[C.g].length} 塊，過路費加倍`));return b}
const LANDSof=(S,o)=>CELLS.filter((c,i)=>c.t==='rail'&&S.L[i]?.o===o&&!S.L[i].m).length;
const chip=c=>{const s=el('i','chip');s.style.background=cellCol(c);return s};
const row=(f,c,a,b,r)=>btn('row',f,chip(c),el('span','row-t',el('b','',a),b&&el('small','',b)),el('span','row-r',r));
// 卡片清單。可以用的才有按鈕，需要選目標的會換成選單
export function cardList(S,me,act,live){const P=S.P[me],box=el('div','cards'),u=usable(S,me),draw=()=>{box.replaceChildren();if(!P.cards.length){box.append(el('p','dim','沒有卡片。走到「機會」就能拿'));return}
    P.cards.forEach((k,i)=>{const C=CARDS[k],can=live&&!S.used&&u[i];box.append(el('div','card',el('div','',el('b','',C.n),el('small','',C.d)),k==='pass'?null:live?Object.assign(btn('mini',()=>C.need?pick(k):act({a:'card',c:k,x:0}),can?'用':S.used?'用過了':'不能用'),{disabled:!can}):null))})},
  pick=k=>{const C=CARDS[k],T=targets(S,me,k),g=el('div',k==='dice'?'nums':'rows');box.replaceChildren(el('p','ask-s',{dice:'要走幾步？',block:'放在哪裡？',buyout:'買哪一塊？',dig:'拆哪一棟？',swap:'跟誰換？'}[k]),g,btn('ghost',draw,'不用了'));
    for(const x of T){const go=()=>act({a:'card',c:k,x});if(k==='dice'){const c=(P.pos+x)%N;g.append(btn('num',go,el('b','',x),el('small','',cellName(c))))}else if(k==='swap')g.append(btn('row',go,tk(x),el('span','row-t',el('b','',S.P[x].n),el('small','','在'+cellName(S.P[x].pos)))));else g.append(row(go,x,cellName(x)+(S.L[x].l?' '+LEVELS[S.L[x].l]:''),k==='block'?'過路費 '+money(toll(S,x)):`${S.P[S.L[x].o].n}的，收 ${money(toll(S,x))}`,k==='buyout'?money(buyPrice(S,x)):''))}};draw();return box}
// ── 現在要做的決定。q：S.ask，act：送出動作
export function askView(S,q,act,o={}){const p=q.p,P=S.P[p],b=el('div','ask ask-'+q.k),T=(t,s)=>b.append(el('h2','',t),s?el('p','ask-s',s):''),B=(...k)=>b.append(el('div','btns',...k));
  switch(q.k){
    case'roll':{const n=P.cards.filter(k=>k!=='pass').length;T(q.again?'同點，再擲一次':'輪到你了',o.shake?'搖手機，或點按鈕':null);const main=btn('go',()=>act({a:'roll'}),'擲骰子');const more=el('div','more');more.hidden=true;B(main,n&&!S.used?btn('alt',()=>{more.hidden=!more.hidden;b.classList.toggle('open',!more.hidden);o.resize?.()},`用卡片（${n}）`):null);more.append(cardList(S,p,act,true));b.append(more);break}
    case'jam':T('塞車中','付錢可以直接走，不然這次要停');B(btn('go',()=>act({a:'pay'}),`付 ${money(q.pay)}`),btn('alt',()=>act({a:'wait'}),'停一次'));if(!q.can)b.querySelector('.go').disabled=true;break;
    case'buy':{const C=CELLS[q.c],g=C.g!=null?MEMBERS[C.g]:null,h=g?g.filter(c=>S.L[c]?.o===p).length:owned(S,p).filter(c=>CELLS[c].t==='rail').length,t=C.g!=null?RULE.toll[0]*C.p:RULE.rail[h+1];const k=el('h2','',chip(q.c),C.n);b.append(k,el('p','ask-s',`過路費 ${money(Math.round(t*(g&&h===g.length-1?2:1)*(S.inf||1)/10)*10)}。`+(g?h===g.length-1?`買下就湊齊${GROUPS[C.g].n}，過路費加倍`:`湊齊 ${g.length} 塊${GROUPS[C.g].n}加倍，你有 ${h} 塊`:`車站越多越貴，你有 ${h} 個`)));B(btn('go',()=>act({a:'buy'}),`買 ${money(q.v)}`),btn('alt',()=>act({a:'skip'}),'不買'));break}
    case'pass':T(`${S.P[q.to].n}的${cellName(q.c)}`,`過路費 ${money(q.v)}`);B(btn('go',()=>act({a:'use'}),'用免費通行'),btn('alt',()=>act({a:'pay'}),'付錢'));break;
    case'build':{T('要蓋房子嗎？','一次蓋一級');const L=buildOpts(S,p).sort((a,b)=>(b.c===P.pos)-(a.c===P.pos)||(toll(S,b.c,1,S.L[b.c].l+1)-toll(S,b.c,1))-(toll(S,a.c,1,S.L[a.c].l+1)-toll(S,a.c,1))),g=el('div','rows');for(const o of L){const l=S.L[o.c].l;g.append(row(()=>act({a:o.a,c:o.c}),o.c,cellName(o.c)+(o.a==='redeem'?'':' '+LEVELS[l+1]),o.a==='redeem'?'贖回，再收過路費':`過路費變 ${money(toll(S,o.c,0,l+1))}`,money(o.v)))}b.append(g);B(btn('alt',()=>act({a:'skip'}),'不蓋'));break}
    case'debt':{T(`還差 ${money(q.n-P.c)}`,`要付 ${money(q.n)}${q.to>=0?' 給'+S.P[q.to].n:''}（${q.why}）。賣房子或抵押來湊`);const g=el('div','rows');for(const o of canSell(S,p))g.append(row(()=>act({a:o.a,c:o.c}),o.c,cellName(o.c),o.a==='sell'?LEVELS[S.L[o.c].l]+'賣掉一級':'抵押，先不收過路費','+'+money(o.v)));B(btn('go',()=>act({a:'auto'}),'自動湊錢'));b.append(g);break}}
  return b}
// ── 小地圖（手機用）：36 格，底色是組別，填滿是主人
export function miniMap(onPick){const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg'),mk=(t,a,p=s)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e},W=340,H=300,a=148,b=128;s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.setAttribute('class','map');s.setAttribute('role','img');s.setAttribute('aria-label','棋盤位置');
  const P=[];{const n=3600;let L=0,p=[0,-b];const A=[0];for(let i=1;i<=n;i++){const t=i/n*Math.PI*2,q=[a*Math.sin(t),-b*Math.cos(t)];L+=Math.hypot(q[0]-p[0],q[1]-p[1]);A.push(L);p=q}let k=0;for(let i=0;i<N;i++){while(A[k]<L*i/N)k++;const t=k/n*Math.PI*2;P.push([W/2+a*Math.sin(t),H/2-b*Math.cos(t)])}}
  mk('path',{d:'M189 60l14-2 12 6-4 14-3 20-6 24-8 26-9 30-9 26-3 24-7-2-2-18-12-16-8-14-10-22-2-18 4-24 12-28 16-18 20-16z',fill:'#8fd08a',stroke:'#f8e2a0','stroke-width':5,'stroke-linejoin':'round'});mk('ellipse',{cx:W/2,cy:H/2,rx:a,ry:b,fill:'none',stroke:'#fff','stroke-width':5,opacity:.7});
  const C=CELLS.map((c,i)=>{const g=mk('g',{transform:`translate(${P[i][0]} ${P[i][1]})`});mk('circle',{r:11.4,fill:cellCol(i)},g);const f=mk('circle',{r:7.6,fill:'#fff'},g),t=c.p?null:mk('text',{'text-anchor':'middle',y:4,'font-size':11,'font-weight':900,fill:['chance','jam'].includes(c.t)?'#143a40':'#fff'},g);if(t){f.remove();t.textContent={go:'起',chance:'機',fate:'命',tax:'稅',spa:'泉',jam:'塞',fair:'廟'}[c.t]}const l=mk('text',{'text-anchor':'middle',y:4,'font-size':10.5,'font-weight':900},g);return{f,l}});
  const ring=mk('circle',{r:15,fill:'none',stroke:'#143a40','stroke-width':2.5,opacity:0}),T=TOKENS.map((t,i)=>{const g=mk('g',{});mk('circle',{r:9,fill:t.c,stroke:'#fff','stroke-width':2.5},g);return g});
  s.addEventListener('click',e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;let m=26,k=-1;P.forEach((q,i)=>{const d=Math.hypot(q[0]-x,q[1]-y);if(d<m){m=d;k=i}});if(k>=0)onPick?.(k)});
  s.show=(S,sel)=>{C.forEach((o,i)=>{const X=S.L[i];if(!CELLS[i].p)return;o.f.setAttribute('fill',X?TOKENS[X.o].c:'#fff');o.f.setAttribute('opacity',X?.m?.45:1);o.l.textContent=X?.l?X.l===4?'★':X.l:'';o.l.setAttribute('fill',X?.o===1?'#143a40':'#fff')});T.forEach((g,i)=>{const p=S.P[i];g.style.display=p&&!p.bust?'':'none';if(!p)return;const q=P[p.pos],L=S.P.map((o,k)=>!o.bust&&o.pos===p.pos?k:-1).filter(k=>k>=0),j=L.indexOf(i),dx=W/2-q[0],dy=H/2-q[1],l=Math.hypot(dx,dy),d=23+j*13;g.setAttribute('transform',`translate(${q[0]+dx/l*d} ${q[1]+dy/l*d})`);g.style.transition='transform .25s'});ring.setAttribute('opacity',sel!=null?1:0);if(sel!=null){ring.setAttribute('cx',P[sel][0]);ring.setAttribute('cy',P[sel][1])}};return s}
export{money,rank,worth,owned};
