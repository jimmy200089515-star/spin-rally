// 規則。狀態 S 是純資料（可以存檔、傳給手機），所有動作都走 act(p,動作)，過程寫進事件清單給畫面播放
// S.ask：現在等誰決定。一般是 {p,k,…}；大家一起來的（小遊戲 mini、拍賣 bid）是 {p:-1,who:[…]}
import{N,CELLS,MEMBERS,LANDS,RULE as U,CARDS,FATES,ROLES,EVENTS,STOCKS,IMPACT,MINIS,kind,deck}from'./data.js';
const r10=v=>Math.round(v/10)*10;
export const BANK=-1,POT=-2;
export const role=(S,p)=>S.opt.role?ROLES[S.P[p].ro]:null;
export const has=(S,p,k)=>{const r=role(S,p);return r?.k===k?r:null};
export const maxCards=(S,p)=>has(S,p,'card')?4:U.maxCards;
export const buildCost=c=>r10(CELLS[c].p*U.build);
// p 實際要付的價錢：角色、打折券、特賣
export const landPrice=(S,p,c)=>r10(CELLS[c].p*(1-(has(S,p,'land')?.v||0))*(S.P[p].sale?.5:1));
export const buildPrice=(S,p,c)=>r10(CELLS[c].p*U.build*(1-(has(S,p,'build')?.v||0))*(S.P[p].sale?.5:1)*(S.evt?.e==='sale'?.5:1));
export const fullGroup=(S,c)=>{const g=CELLS[c].g,o=S.L[c]?.o;return g!=null&&o!=null&&MEMBERS[g].every(i=>S.L[i]?.o===o)};
// 過路費。raw：不算暫時的加倍
export function toll(S,c,raw,lv){const X=S.L[c];if(!X||X.m)return 0;const C=CELLS[c];let v;if(C.t==='rail'){const k=LANDS.filter(i=>CELLS[i].t==='rail'&&S.L[i]?.o===X.o&&!S.L[i].m).length;v=U.rail[k]}else v=C.p*U.toll[lv??X.l]*(fullGroup(S,c)?2:1);
  v*=(S.inf||1)*(1+(has(S,X.o,'rent')?.v||0));if(!raw){const E=S.evt;let k=1;if(E){k*=EVENTS[E.e].m||1;if(E.e==='fest'&&E.g===C.g)k*=2}if(S.P[X.o].boost)k*=2;if(S.fin)k*=2;v*=Math.min(U.cap,k)}return r10(v)}
export const landValue=(S,c)=>{const X=S.L[c];return CELLS[c].p*(X.m?1-U.mort:1)+X.l*(CELLS[c].g!=null?buildCost(c):0)};
export const owned=(S,p)=>LANDS.filter(i=>S.L[i]?.o===p);
export const shares=(S,p)=>S.stk?S.P[p].s.reduce((a,n,i)=>a+n*S.stk.p[i],0):0;
export const worth=(S,p)=>S.P[p].bust?0:S.P[p].c+shares(S,p)+owned(S,p).reduce((a,c)=>a+landValue(S,c),0);
// 全部賣掉能湊到多少
export const liquid=(S,p)=>S.P[p].c+shares(S,p)+owned(S,p).reduce((a,c)=>{const X=S.L[c];return a+(X.l?X.l*r10(buildCost(c)*U.sell):0)+(X.m?0:r10(CELLS[c].p*U.mort))},0);
export const rank=S=>S.P.map((_,i)=>i).sort((a,b)=>(S.P[a].bust?1:0)-(S.P[b].bust?1:0)||(S.P[b].bt||0)-(S.P[a].bt||0)||worth(S,b)-worth(S,a));
// 能賣什麼。need：還差多少，股票一次賣到剛好夠
export const canSell=(S,p,need=0)=>[...(S.stk?S.P[p].s.flatMap((n,i)=>{if(!n)return[];const q=Math.min(n,Math.max(1,Math.ceil(need/S.stk.p[i])));return[{a:'dump',c:i,n:q,v:q*S.stk.p[i]}]}):[]),...owned(S,p).filter(c=>!S.L[c].m).map(c=>{const X=S.L[c];return X.l?{a:'sell',c,v:r10(buildCost(c)*U.sell)}:{a:'mort',c,v:r10(CELLS[c].p*U.mort)}})];
// 湊錢的順序：先賣股票，再抵押零散的空地，再賣收益最低的房子，最後才動整組的
export function pickSell(S,p,need){const L=canSell(S,p,need);return L.map(o=>{if(o.a==='dump')return{...o,s:-o.v};const X=S.L[o.c],f=fullGroup(S,o.c)||CELLS[o.c].t==='rail';const loss=o.a==='sell'?toll(S,o.c,1)-toll(S,o.c,1,X.l-1):toll(S,o.c,1);return{...o,s:(loss+(f&&!X.l?400:0)+20)/o.v}}).sort((a,b)=>a.s-b.s)[0]}
export const buildOpts=(S,p)=>owned(S,p).filter(c=>{const X=S.L[c];return X.m?S.P[p].c>=r10(CELLS[c].p*U.redeem):CELLS[c].g!=null&&X.l<4&&S.P[p].c>=buildPrice(S,p,c)}).map(c=>S.L[c].m?{a:'redeem',c,v:r10(CELLS[c].p*U.redeem)}:{a:'build',c,v:buildPrice(S,p,c)});
export const buyPrice=(S,c)=>r10((CELLS[c].p+S.L[c].l*buildCost(c)*(CELLS[c].g!=null?1:0))*U.buyout);
export const foeLands=(S,p,k)=>LANDS.filter(c=>{const X=S.L[c];if(!X||X.o===p)return 0;return k==='dig'?X.l>0:X.l<4&&S.P[p].c>=buyPrice(S,c)});
const foes=(S,p)=>S.P.map((_,i)=>i).filter(i=>i!==p&&!S.P[i].bust);
// 這張卡現在能不能用，能選哪些
export function targets(S,p,k){switch(k){case'dice':return[1,2,3,4,5,6];case'block':return owned(S,p).filter(c=>!S.blk[c]&&!S.L[c].m);case'buyout':return foeLands(S,p,'buyout');case'dig':return foeLands(S,p,'dig');case'swap':return foes(S,p);
  case'up':return owned(S,p).filter(c=>CELLS[c].g!=null&&!S.L[c].m&&S.L[c].l<4);case'audit':return foes(S,p).filter(i=>S.P[i].c>=100);case'stuck':return foes(S,p).filter(i=>!S.P[i].jam);case'bus':return LANDS.filter(c=>!S.L[c]);case'steal':return foes(S,p).filter(i=>S.P[i].cards.length);
  case'sale':return S.P[p].sale?[]:[0];case'boost':return S.P[p].boost?[]:[0];case'sky':return Object.keys(EVENTS).filter(e=>e!=='star'&&S.evt?.e!==e);case'even':return foes(S,p);case'pass':case'shield':return null;default:return[0]}}
export const usable=(S,p)=>S.P[p].cards.map(k=>{const t=targets(S,p,k);return!!t&&t.length>0});
export const shopPrice=(S,p,k)=>r10(CARDS[k].v*(1-(has(S,p,'card')?.v||0)));
// 能拿去交換的地：沒蓋房子的
export const tradable=(S,p)=>owned(S,p).filter(c=>!S.L[c].l);
const side=(S,p,o)=>{if(!o||typeof o!=='object')return null;const l=Array.isArray(o.l)?[...new Set(o.l)]:[],k=Array.isArray(o.k)?o.k.slice(0,5):[],c=Math.round(+o.c||0);if(c<0||c>S.P[p].c||l.length>6)return null;const T=tradable(S,p);if(!l.every(x=>T.includes(x)))return null;const H=[...S.P[p].cards];for(const x of k){const i=H.indexOf(x);if(i<0)return null;H.splice(i,1)}return l.length||k.length||c?{l,k,c}:null};
export function checkOffer(S,p,A){const t=A.to;if(!S.opt.trade||!S.P[t]||t===p||S.P[t].bust||S.P[p].bust)return null;const g=side(S,p,A.g),w=side(S,t,A.w);if(!g||!w)return null;if(S.P[p].cards.length-g.k.length+w.k.length>maxCards(S,p)||S.P[t].cards.length-w.k.length+g.k.length>maxCards(S,t))return null;return{g,w}}
const ST=()=>({pay:0,get:0,build:0,win:0,use:0,deal:0,shake:0,ten:99,jam:0,stk:0,bid:0,buy:0});

export class Game{
  constructor(o){if(o.S){this.S=o.S}else{const n=o.names.length,opt={mini:1,auc:1,event:1,trade:1,role:1,stock:0,cash:U.cash,...o.opt},ro=o.roles||o.names.map((_,i)=>i%ROLES.length);
      this.S={v:2,opt,r:1,R:o.rounds,t:0,P:o.names.map((n,i)=>({n,k:o.kinds?.[i]??i%3,ro:ro[i],c:opt.cash,pos:0,bust:false,jam:0,cards:[],half:false,boost:false,sale:false,lap:0,s:STOCKS.map(()=>0),of:-9,st:ST()})),L:{},pot:0,bank:0,blk:{},due:[],ask:null,dd:0,last:[1,1],used:false,bought:false,off:0,nx:'',over:null,fin:false,inf:1,id:0,
        evt:null,nev:3,stk:opt.stock?{p:STOCKS.map(s=>s.p),h:STOCKS.map(s=>[s.p])}:null,hist:[Array(n).fill(opt.cash)],ms:[]}}
    this.rnd=o.rnd||Math.random;this.E=[];if(!o.S)this.S.P.forEach((P,i)=>{if(has(this.S,i,'card'))P.cards.push(this.one(deck(this.S)))})}
  one(L){return L[this.rnd()*L.length|0]}
  take(){const e=this.E;this.E=[];return e}
  ev(k,o){this.E.push({...o,k})}
  start(){this.begin();return this}
  get alive(){return this.S.P.map((_,i)=>i).filter(i=>!this.S.P[i].bust)}
  mv(a,b,n,why,c){if(n<=0)return;const S=this.S,f=(i,v)=>{if(i===BANK)S.bank+=v;else if(i===POT)S.pot+=v;else S.P[i].c+=v};f(a,-n);f(b,n);if(why==='過路費'){S.P[a].st.pay+=n;S.P[b].st.get+=n}this.ev('pay',{a,b,n,why,c})}
  ask(o){this.S.ask={...o,id:++this.S.id}}
  begin(){const S=this.S,P=S.P[S.t];P.boost=false;S.dd=0;S.used=false;S.bought=false;S.off=0;this.ev('turn',{p:S.t,r:S.r});if(P.jam){this.ask({p:S.t,k:'jam',pay:U.jam,can:P.c>=U.jam})}else this.roll()}
  roll(again){const S=this.S;this.ask({p:S.t,k:'roll',again:!!again})}
  // ── 玩家動作。不合法就回 false，狀態不變
  act(p,A){const S=this.S,q=S.ask;if(!q||S.over||!A)return false;if(q.who?!q.who.includes(p):q.p!==p)return false;const f=this['a_'+q.k](p,A,q);return f!==false}
  a_jam(p,A,q){const S=this.S;if(A.a==='pay'&&q.can){S.ask=null;S.P[p].jam=0;this.mv(p,POT,U.jam,'上高速公路');this.ev('free',{p});this.roll();return}if(A.a!=='wait')return false;S.ask=null;S.P[p].jam=0;this.ev('wait',{p});this.next()}
  a_roll(p,A,q){const S=this.S;if(A.a==='card')return this.card(p,A);if(A.a==='stk')return this.stock(p,A,q);if(A.a==='offer')return this.offer(p,A,q);if(A.a!=='roll')return false;S.ask=null;const one=S.evt?.e==='rain',a=1+this.rnd()*6|0,b=one?0:1+this.rnd()*6|0;S.last=[a,b];this.ev('roll',{p,d:one?[a]:[a,b]});if(a===b){if(++S.dd>=3){S.dd=0;this.ev('speed',{p});this.toJam(p);this.settle('end');return}}else S.dd=0;this.go(p,a+b)}
  card(p,A){const S=this.S,P=S.P[p],i=P.cards.indexOf(A.c);if(i<0||S.used)return false;const T=targets(S,p,A.c);if(!T||!T.length)return false;const x=CARDS[A.c].need?A.x:0;if(!T.includes(x))return false;const ag=S.ask?.again;P.cards.splice(i,1);S.used=true;P.st.use++;this.ev('use',{p,c:A.c,x});
    switch(A.c){case'dice':S.ask=null;S.dd=0;S.last=[x,0];this.go(p,x);return;
      case'bus':S.ask=null;S.dd=0;this.jump(p,x,1);this.land(p);return;
      case'block':S.blk[x]=p+1;this.ev('block',{c:x,p});break;
      case'buyout':{const o=S.L[x].o;if(this.guard(o,x))break;this.mv(p,o,buyPrice(S,x),'強制收購',x);S.L[x].o=p;this.ev('take',{p,c:x,from:o});break}
      case'dig':if(this.guard(S.L[x].o,x))break;S.L[x].l--;this.ev('raze',{c:x,l:S.L[x].l,p});break;
      case'up':S.L[x].l++;P.st.build++;this.ev('build',{p,c:x,l:S.L[x].l});break;
      case'boost':P.boost=true;break;case'sale':P.sale=true;break;
      case'swap':{const o=S.P[x];[P.pos,o.pos]=[o.pos,P.pos];this.ev('swap',{p,x,a:P.pos,b:o.pos});break}
      case'treat':for(const i of this.alive)if(i!==p)S.due.push({p:i,to:p,n:U.treat,why:'請客'});this.settle('roll');return;
      case'audit':this.mv(x,POT,r10(S.P[x].c*.15),'查稅');break;
      case'stuck':S.P[x].jam=1;S.P[x].st.jam++;this.ev('jam',{p:x,by:p});break;
      case'steal':{const o=S.P[x],c=o.cards.splice(this.rnd()*o.cards.length|0,1)[0];P.cards.push(c);this.ev('steal',{p,x,c});break}
      case'sky':this.event(x,p);break;
      case'even':{const o=S.P[x],d=Math.floor((o.c-P.c)/2);d>0?this.mv(x,p,d,'平分'):this.mv(p,x,-d,'平分');break}}
    this.roll(ag)}
  // 保險：房子要出事時自動用掉
  guard(o,c){const P=this.S.P[o],i=P.cards.indexOf('shield');if(i<0)return false;P.cards.splice(i,1);P.st.use++;this.ev('guard',{p:o,c});return true}
  go(p,n){this.move(p,n);this.land(p)}
  move(p,n){const S=this.S,P=S.P[p],d=Math.sign(n),path=[];for(let i=0;i<Math.abs(n);i++){P.pos=(P.pos+d+N)%N;path.push(P.pos);if(P.pos===0&&d>0){P.lap++;this.ev('move',{p,path:path.splice(0)});this.pass(p)}const b=S.blk[P.pos];if(b&&b!==p+1){delete S.blk[P.pos];this.ev('move',{p,path:path.splice(0)});this.ev('hit',{p,c:P.pos});return}}if(path.length)this.ev('move',{p,path})}
  pass(p){const S=this.S,last=this.alive.length>2&&rank(S).filter(i=>!S.P[i].bust).at(-1)===p;this.mv(BANK,p,(last?U.salary*U.bonus:U.salary)+(has(S,p,'go')?.v||0),last?'加油金':'回到起點')}
  jump(p,c,fwd){const S=this.S,P=S.P[p];if(fwd&&c<=P.pos&&c!==18){P.pos=c;P.lap++;this.ev('fly',{p,c});this.pass(p)}else{P.pos=c;this.ev('fly',{p,c})}}
  toJam(p){if(this.S.P[p].pos!==18)this.jump(p,18);this.S.P[p].jam=1;this.S.P[p].st.jam++;this.S.dd=0;this.ev('jam',{p})}
  land(p){const S=this.S,P=S.P[p],c=P.pos,C=CELLS[c],X=S.L[c],t=kind(S,c);this.ev('land',{p,c});
    if(C.p){if(!X){const v=landPrice(S,p,c);if(P.c>=v){this.ask({p,k:'buy',c,v});return}this.ev('poor',{p,c});if(this.auction(c))return}
      else if(X.o!==p&&!X.m){let v=toll(S,c);if(P.half){P.half=false;v=r10(v/2);this.ev('half',{p})}if(P.cards.includes('pass')){this.ask({p,k:'pass',c,v,to:X.o});return}S.due.push({p,to:X.o,n:v,why:'過路費',c})}}
    else if(t==='chance'){if(has(S,p,'seer')&&P.cards.length<maxCards(S,p)){const D=deck(S),a=this.one(D);let b=a;while(b===a)b=this.one(D);this.ask({p,k:'pick',o:[a,b]});return}this.draw(p)}
    else if(t==='fate'){if(has(S,p,'seer')){const L=this.fates(),a=this.one(L);let b=a;while(b===a)b=this.one(L);this.ask({p,k:'fate',o:[a,b]});return}this.fate(p,this.one(this.fates()));return}
    else if(t==='game'){if(this.mini(p))return}
    else if(t==='shop'){if(this.shop(p))return}
    else if(t==='tax'){const v=r10(P.c*U.tax);if(v)S.due.push({p,to:POT,n:v,why:'稅'})}
    else if(t==='spa'){P.half=true;this.ev('spa',{p})}
    else if(t==='jam')this.toJam(p);
    else if(t==='fair'){const v=S.pot;this.ev('fair',{p,n:v});this.mv(POT,p,v,'廟會大獎')}
    this.settle('build')}
  draw(p,why){const S=this.S,P=S.P[p];if(P.cards.length>=maxCards(S,p)){this.ev('full',{p});this.mv(BANK,p,U.full,'卡片滿了，換錢');return}const c=this.one(deck(S));P.cards.push(c);this.ev('card',{p,c,why})}
  a_pick(p,A,q){if(A.a!=='pick'||!q.o.includes(A.x))return false;this.S.ask=null;this.S.P[p].cards.push(A.x);this.ev('card',{p,c:A.x});this.settle('build')}
  fates(){return FATES.map((f,i)=>!f.opt||this.S.opt[f.opt]?i:-1).filter(i=>i>=0)}
  a_fate(p,A,q){if(A.a!=='pick'||!q.o.includes(A.x))return false;this.S.ask=null;this.fate(p,A.x)}
  fate(p,i){const S=this.S,P=S.P[p],F=FATES[i],lv=owned(S,p).reduce((a,c)=>a+S.L[c].l,0);this.ev('fate',{p,i});
    if(F.m>0)this.mv(BANK,p,F.m,F.n);else if(F.m)S.due.push({p,to:POT,n:-F.m,why:F.n});
    if(F.each)for(const o of this.alive)if(o!==p)S.due.push(F.each>0?{p:o,to:p,n:F.each,why:F.n}:{p,to:o,n:-F.each,why:F.n});
    if(F.fix&&lv){if(F.fix>0)S.due.push({p,to:POT,n:lv*F.fix,why:F.n});else this.mv(BANK,p,-lv*F.fix,F.n)}
    if(F.land){const n=owned(S,p).length*F.land;if(n)S.due.push({p,to:POT,n,why:F.n})}
    if(F.go){this.go(p,F.go);return}
    if(F.to!=null){if(F.to===18){this.toJam(p)}else{this.jump(p,F.to,1);if(F.to){this.land(p);return}}}
    if(F.x==='storm'){const c=owned(S,p).filter(c=>S.L[c].l).sort((a,b)=>S.L[b].l-S.L[a].l||toll(S,b,1)-toll(S,a,1))[0];if(c!=null&&!this.guard(p,c)){S.L[c].l--;this.ev('raze',{c,l:S.L[c].l,storm:1})}}
    if(F.x==='lost'){let c;do c=this.rnd()*N|0;while(CELLS[c].t==='fate'||c===P.pos||c===18);this.jump(p,c,1);if(c){this.land(p);return}}
    if(F.x==='up'){const c=targets(S,p,'up').sort((a,b)=>CELLS[b].p-CELLS[a].p)[0];if(c!=null){S.L[c].l++;P.st.build++;this.ev('build',{p,c,l:S.L[c].l})}}
    if(F.x==='bull'&&S.stk)this.price(S.stk.p.map((v,i)=>P.s[i]?v*1.2:v));
    if(F.x==='boost')P.boost=true;if(F.x==='sale')P.sale=true;if(F.x==='card')this.draw(p);this.settle('build')}
  a_buy(p,A,q){const S=this.S;if(A.a==='buy'){S.ask=null;this.mv(p,BANK,q.v,'買地',q.c);S.P[p].sale=false;this.own(p,q.c);S.bought=true}else if(A.a==='skip'){S.ask=null;this.ev('skip',{p,c:q.c});if(this.auction(q.c))return}else return false;this.settle('build')}
  own(p,c){const S=this.S;S.L[c]={o:p,l:0,m:false};S.P[p].st.buy++;this.ev('buy',{p,c,full:fullGroup(S,c)})}
  a_pass(p,A,q){const S=this.S;if(A.a==='use'){S.ask=null;S.P[p].cards.splice(S.P[p].cards.indexOf('pass'),1);S.P[p].st.use++;this.ev('use',{p,c:'pass',x:q.c})}else if(A.a==='pay'){S.ask=null;S.due.push({p,to:q.to,n:q.v,why:'過路費',c:q.c})}else return false;this.settle('build')}
  a_build(p,A){const S=this.S;if(A.a==='skip'){S.ask=null;this.end();return}const o=buildOpts(S,p).find(o=>o.a===A.a&&o.c===A.c);if(!o)return false;S.ask=null;this.mv(p,BANK,o.v,o.a==='build'?'蓋房子':'贖回',o.c);const X=S.L[o.c];if(o.a==='build'){X.l++;S.P[p].sale=false;S.P[p].st.build++;this.ev('build',{p,c:o.c,l:X.l})}else{X.m=false;this.ev('redeem',{p,c:o.c})}this.end()}
  // ── 拍賣：沒人買的地大家出價。時間由外面管，時間到呼叫 hammer()
  auction(c){const S=this.S,v=r10(CELLS[c].p*U.bid0);if(!S.opt.auc)return false;const who=this.alive.filter(i=>S.P[i].c>=v);if(who.length<2)return false;this.ev('bidon',{c,v});this.ask({p:-1,k:'bid',c,who,cur:0,top:-1,min:v,out:[]});return true}
  a_bid(p,A,q){const S=this.S;if(A.a==='bid'){const v=Math.round(A.v);if(!(v>=(q.top<0?q.min:q.cur+U.step))||v>S.P[p].c||q.top===p||q.out.includes(p))return false;q.cur=v;q.top=p;this.ev('bid',{p,v,c:q.c})}else if(A.a==='out'){if(q.top===p||q.out.includes(p))return false;q.out.push(p);this.ev('bidout',{p})}else return false;
    const left=q.who.filter(i=>!q.out.includes(i)&&i!==q.top&&S.P[i].c>=(q.top<0?q.min:q.cur+U.step));if(!left.length)this.hammer()}
  hammer(){const S=this.S,q=S.ask;if(q?.k!=='bid')return false;S.ask=null;if(q.top>=0){this.mv(q.top,BANK,q.cur,'得標',q.c);S.P[q.top].st.bid++;this.ev('sold',{p:q.top,c:q.c,v:q.cur});this.own(q.top,q.c)}else this.ev('nobid',{c:q.c});this.settle('build');return true}
  // ── 小遊戲：大家各自玩完交成績，都交了就發獎金
  mini(p){const S=this.S,who=this.alive;if(who.length<2)return false;let L=Object.keys(MINIS).filter(g=>!S.ms.includes(g));if(!L.length){L=Object.keys(MINIS).filter(g=>g!==S.ms.at(-1));S.ms=[]}const g=this.one(L);S.ms.push(g);this.ev('mini',{p,g});this.ask({p:-1,k:'mini',g,by:p,who,sc:{},seed:this.rnd()*1e9|0});return true}
  a_mini(p,A,q){if(A.a!=='mini'||q.sc[p]!=null)return false;let v=+A.v;if(!Number.isFinite(v))v=q.g==='ten'?30:0;v=q.g==='ten'?Math.min(30,Math.max(0,Math.round(v*100)/100)):q.g==='box'?Math.min(4,Math.max(0,v|0)):Math.min(200,Math.max(0,Math.round(v)));q.sc[p]=v;this.ev('minis',{p,v:q.g==='box'?0:v});if(q.who.every(i=>q.sc[i]!=null))this.score(q)}
  score(q){const S=this.S,lo=MINIS[q.g].low;S.ask=null;
    if(q.g==='box'){const B=[...U.box];for(let i=4;i>0;i--){const j=this.rnd()*(i+1)|0;[B[i],B[j]]=[B[j],B[i]]}const n=[0,0,0,0,0];for(const i of q.who)n[q.sc[i]]++;const got={};for(const i of q.who)got[i]=r10(B[q.sc[i]]/n[q.sc[i]]);const ord=[...q.who].sort((a,b)=>got[b]-got[a]);this.ev('score',{g:q.g,sc:q.sc,ord,box:B,got});for(const i of q.who)this.mv(BANK,i,got[i],'開箱子');if(got[ord[0]]>(got[ord[1]]||0))S.P[ord[0]].st.win++;this.settle('build');return}
    const key=i=>lo?Math.abs(q.sc[i]-10):-q.sc[i],ord=[...q.who].sort((a,b)=>key(a)-key(b)),top=ord.filter(i=>Math.abs(key(i)-key(ord[0]))<1e-9);for(const i of q.who){const s=S.P[i].st;if(q.g==='shake')s.shake=Math.max(s.shake,q.sc[i]);if(q.g==='ten')s.ten=Math.min(s.ten,Math.round(Math.abs(q.sc[i]-10)*100)/100)}
    this.ev('score',{g:q.g,sc:q.sc,ord,tie:top.length>1?top:0});for(const i of top)S.P[i].st.win++;
    if(top.length>1){for(const i of top)this.mv(BANK,i,U.tie,'並列第一');this.settle('build');return}
    this.mv(BANK,ord[1],U.second,'第二名');const w=ord[0];if(S.P[w].cards.length<maxCards(S,w))this.ask({p:w,k:'prize',v:U.prize,g:q.g});else{this.mv(BANK,w,U.prize,'第一名');this.settle('build')}}
  a_prize(p,A,q){if(A.a==='cash'){this.S.ask=null;this.mv(BANK,p,q.v,'第一名')}else if(A.a==='card'){this.S.ask=null;this.mv(BANK,p,500,'第一名');this.draw(p)}else return false;this.settle('build')}
  // ── 卡片店
  shop(p){const S=this.S,P=S.P[p];if(P.cards.length>=maxCards(S,p)){this.ev('bag',{p});return false}const D=deck(S),it=[];while(it.length<3){const k=this.one(D);if(!it.includes(k))it.push(k)}if(!it.some(k=>P.c>=shopPrice(S,p,k))){this.ev('broke',{p});return false}this.ev('shop',{p});this.ask({p,k:'shop',it});return true}
  a_shop(p,A,q){const S=this.S,P=S.P[p];if(A.a==='skip'){S.ask=null;this.settle('build');return}if(A.a!=='buy'||!q.it.includes(A.c))return false;const v=shopPrice(S,p,A.c);if(P.c<v)return false;S.ask=null;this.mv(p,BANK,v,'買卡片');P.cards.push(A.c);this.ev('card',{p,c:A.c,why:'shop'});const it=q.it.filter(k=>k!==A.c);if(P.cards.length<maxCards(S,p)&&it.some(k=>P.c>=shopPrice(S,p,k)))this.ask({p,k:'shop',it,more:1});else this.settle('build')}
  // ── 交易
  offer(p,A,q){const S=this.S;if(S.off>=U.offers)return false;const o=checkOffer(S,p,A);if(!o)return false;S.off++;S.P[p].of=S.r;this.ev('offer',{p,x:A.to});this.ask({p:A.to,k:'deal',from:p,g:o.g,w:o.w,again:q.again})}
  a_deal(p,A,q){const S=this.S,f=q.from;if(A.a==='no'){S.ask=null;this.ev('deal',{p:f,x:p,ok:0});this.roll(q.again);return}if(A.a!=='yes')return false;S.ask=null;const F=S.P[f],T=S.P[p],rm=(H,L)=>{for(const k of L)H.splice(H.indexOf(k),1)};
    rm(F.cards,q.g.k);rm(T.cards,q.w.k);F.cards.push(...q.w.k);T.cards.push(...q.g.k);for(const c of q.g.l){S.L[c].o=p;delete S.blk[c]}for(const c of q.w.l){S.L[c].o=f;delete S.blk[c]}F.st.deal++;T.st.deal++;this.ev('deal',{p:f,x:p,ok:1,g:q.g,w:q.w});this.mv(f,p,q.g.c,'交易');this.mv(p,f,q.w.c,'交易');
    for(const c of[...q.g.l,...q.w.l])if(fullGroup(S,c)){this.ev('full2',{p:S.L[c].o,c});break}this.roll(q.again)}
  // ── 股票：輪到自己、擲骰子之前可以買賣
  stock(p,A,q){const S=this.S,P=S.P[p],i=A.i,n=Math.round(A.n);if(!S.stk||!STOCKS[i]||!n)return false;const v=S.stk.p[i];if(n>0){if(P.c<v*n||P.s[i]+n>U.stkMax)return false;P.s[i]+=n;P.st.stk-=v*n;this.mv(p,BANK,v*n,'買股票')}else{if(P.s[i]<-n)return false;P.s[i]+=n;P.st.stk-=v*n;this.mv(BANK,p,-v*n,'賣股票')}P.sr=S.r;this.ev('stk',{p,i,n});this.roll(q.again)}
  price(L){const S=this.S;S.stk.p=L.map(v=>Math.max(40,Math.min(3000,r10(v))));S.stk.h.forEach((h,i)=>{h.push(S.stk.p[i]);if(h.length>24)h.shift()});this.ev('price',{v:[...S.stk.p]})}
  // ── 全場事件
  event(e,by){const S=this.S,E=EVENTS[e];let g=null;if(e==='fest'){const L=MEMBERS.map((m,g)=>({g,n:m.filter(c=>S.L[c]&&(by==null||S.L[c].o===by)).reduce((a,c)=>a+toll(S,c,1),0)})).filter(o=>o.n);g=L.length?by==null?this.one(L).g:L.sort((a,b)=>b.n-a.n)[0].g:this.rnd()*8|0}
    S.evt=E.r?{e,g,left:E.r,r:S.r}:null;S.nev=S.r+E.r+3+(this.rnd()*2|0);this.ev('evt',{e,g,left:E.r,by});if(S.stk)this.price(S.stk.p.map((v,i)=>v*(1+IMPACT[e][i])));if(e==='star')for(const i of this.alive)this.draw(i,'star')}
  // 每回合開始：事件、股價、資產紀錄
  round(){const S=this.S;S.hist.push(S.P.map((_,i)=>worth(S,i)));if(S.stk)this.price(S.stk.p.map((v,i)=>{const s=STOCKS[i],z=this.rnd()+this.rnd()+this.rnd()-1.5;return v*(1+z*s.v*1.15+(s.p/v-1)*.09)}));
    if(S.opt.event){if(S.evt&&--S.evt.left<=0){this.ev('evend',{e:S.evt.e});S.evt=null}if(!S.evt&&S.r>=S.nev&&!(S.R&&S.r>=S.R)){const L=Object.keys(EVENTS).filter(e=>e!==S.le);S.le=this.one(L);this.event(S.le)}}}
  // ── 欠款一筆一筆處理：夠就付，不夠先賣，賣光也不夠就破產
  settle(nx){if(nx)this.S.nx=nx;const S=this.S;while(S.due.length){const d=S.due[0];if(S.P[d.p].bust||d.to>=0&&S.P[d.to].bust){S.due.shift();continue}if(S.P[d.p].c>=d.n){S.due.shift();this.mv(d.p,d.to,d.n,d.why,d.c);continue}
      if(liquid(S,d.p)>=d.n){this.ask({p:d.p,k:'debt',n:d.n,to:d.to,why:d.why,c:d.c});return}S.due.shift();this.bust(d)}
    if(S.over)return;if(S.P[S.t].bust){this.next();return}const k=S.nx;if(k==='roll')this.roll();else if(k==='build'){if(!S.bought&&buildOpts(S,S.t).length)this.ask({p:S.t,k:'build'});else this.end()}else this.end()}
  sell1(p,o){const S=this.S;if(o.a==='dump'){S.P[p].s[o.c]-=o.n;S.P[p].st.stk+=o.v;this.mv(BANK,p,o.v,'賣股票');this.ev('stk',{p,i:o.c,n:-o.n});return}const X=S.L[o.c];if(o.a==='sell')X.l--;else X.m=true;this.mv(BANK,p,o.v,o.a==='sell'?'賣房子':'抵押',o.c);this.ev(o.a,{p,c:o.c,l:X.l})}
  a_debt(p,A,q){const S=this.S,nd=()=>q.n-S.P[p].c;if(A.a==='auto'){let k=0;while(nd()>0&&k++<200){const o=pickSell(S,p,nd());if(!o)break;this.sell1(p,o)}}else{const o=canSell(S,p,nd()).find(o=>o.a===A.a&&o.c===A.c);if(!o)return false;this.sell1(p,o)}if(S.P[p].c>=q.n){S.ask=null;this.settle()}else this.ask(q)}
  bust(d){const S=this.S,P=S.P[d.p];const sv=shares(S,d.p);if(sv){this.mv(BANK,d.p,sv,'清算');P.s=P.s.map(()=>0)}for(const c of owned(S,d.p)){const X=S.L[c],v=(X.l?X.l*r10(buildCost(c)*U.sell):0)+(X.m?0:r10(CELLS[c].p*U.mort));if(v)this.mv(BANK,d.p,v,'清算',c);delete S.L[c];delete S.blk[c]}this.mv(d.p,d.to,P.c,d.why+'（破產）');P.bust=true;P.bt=S.P.filter(x=>x.bust).length;P.cards=[];for(const k in S.blk)if(S.blk[k]===d.p+1)delete S.blk[k];this.ev('bust',{p:d.p,to:d.to});if(this.alive.length<2)this.finish()}
  end(){const S=this.S;if(S.over)return;if(S.dd>0&&!S.P[S.t].jam&&!S.P[S.t].bust){S.used=false;S.bought=false;this.ev('again',{p:S.t});this.roll(true);return}this.next()}
  next(){const S=this.S;if(S.over)return;S.ask=null;const n=S.P.length;do{S.t=(S.t+1)%n;if(!S.t){S.r++;if(S.R&&S.r>S.R){S.r=S.R;this.finish();return}this.ev('round',{r:S.r});if(S.R&&S.r>S.R-U.last&&!S.fin){S.fin=true;this.ev('final',{})}else if(!S.R&&S.r>15){S.inf=+(1+(S.r-15)*.12).toFixed(2);if((S.r-15)%5===1)this.ev('inflate',{x:S.inf})}this.round()}}while(S.P[S.t].bust);this.begin()}
  finish(){const S=this.S;S.ask=null;S.due=[];S.hist.push(S.P.map((_,i)=>worth(S,i)));S.over=rank(S);this.ev('over',{rank:S.over})}
}
// 結算的獎項：挑最有意思的幾個，盡量每個人都有份
export function awards(S,n=4){const m=v=>'$'+Math.round(v).toLocaleString('en-US'),A=[];const best=(nm,f,t,min,lo)=>{const L=S.P.map((P,i)=>[i,f(P.st,P,i)]).sort((a,b)=>lo?a[1]-b[1]:b[1]-a[1]);if(lo?L[0][1]<=min:L[0][1]>=min&&L[0][1]>(L[1]?.[1]??0))A.push({n:nm,p:L[0][0],t:t(L[0][1])})};
  best('最會搖',s=>s.shake,v=>`8 秒搖 ${v} 下`,12);best('體內有時鐘',s=>s.ten,v=>`只差 ${v.toFixed(2)} 秒`,.6,1);best('收租王',s=>s.get,v=>`收了 ${m(v)}`,1500);best('付最多過路費',s=>s.pay,v=>`付了 ${m(v)}`,1500);best('小遊戲高手',s=>s.win,v=>`贏 ${v} 次`,2);best('最會談生意',s=>s.deal*2+s.bid,v=>'交易和拍賣最多',2);best('看盤高手',(s,P,i)=>s.stk+shares(S,i),v=>`賺 ${m(v)}`,500);best('卡片達人',s=>s.use,v=>`用了 ${v} 張卡`,3);best('蓋最多房子',s=>s.build,v=>`蓋了 ${v} 級`,4);best('塞車之友',s=>s.jam,v=>`塞了 ${v} 次`,2);
  const c=S.P.map(()=>0),o=[];for(let lim=1;o.length<n&&lim<4;lim++)for(const a of A){if(o.length>=n)break;if(!o.includes(a)&&c[a.p]<lim){o.push(a);c[a.p]++}}return o}
