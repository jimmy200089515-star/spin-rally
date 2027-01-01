// 規則。狀態 S 是純資料（可以存檔、傳給手機），所有動作都走 act(p,動作)，過程寫進事件清單給畫面播放
import{N,CELLS,MEMBERS,LANDS,RULE as U,CARDS,DECK,FATES}from'./data.js';
const r10=v=>Math.round(v/10)*10;
export const BANK=-1,POT=-2;
export const buildCost=c=>r10(CELLS[c].p*U.build);
export const fullGroup=(S,c)=>{const g=CELLS[c].g,o=S.L[c]?.o;return g!=null&&o!=null&&MEMBERS[g].every(i=>S.L[i]?.o===o)};
// 過路費。raw：不算暫時的加倍
export function toll(S,c,raw,lv){const X=S.L[c];if(!X||X.m)return 0;const C=CELLS[c];let v;if(C.t==='rail'){const k=LANDS.filter(i=>CELLS[i].t==='rail'&&S.L[i]?.o===X.o&&!S.L[i].m).length;v=U.rail[k]}else v=C.p*U.toll[lv??X.l]*(fullGroup(S,c)?2:1);
  v*=S.inf||1;if(!raw){if(S.P[X.o].boost)v*=2;if(S.fin)v*=2}return r10(v)}
export const landValue=(S,c)=>{const X=S.L[c];return CELLS[c].p*(X.m?1-U.mort:1)+X.l*(CELLS[c].g!=null?buildCost(c):0)};
export const owned=(S,p)=>LANDS.filter(i=>S.L[i]?.o===p);
export const worth=(S,p)=>S.P[p].bust?0:S.P[p].c+owned(S,p).reduce((a,c)=>a+landValue(S,c),0);
// 全部賣掉能湊到多少
export const liquid=(S,p)=>S.P[p].c+owned(S,p).reduce((a,c)=>{const X=S.L[c];return a+(X.l?r10(X.l*buildCost(c)*U.sell):0)+(X.m?0:r10(CELLS[c].p*U.mort))},0);
export const rank=S=>S.P.map((_,i)=>i).sort((a,b)=>(S.P[a].bust?1:0)-(S.P[b].bust?1:0)||(S.P[b].bt||0)-(S.P[a].bt||0)||worth(S,b)-worth(S,a));
export const canSell=(S,p)=>owned(S,p).filter(c=>!S.L[c].m).map(c=>{const X=S.L[c];return X.l?{a:'sell',c,v:r10(buildCost(c)*U.sell)}:{a:'mort',c,v:r10(CELLS[c].p*U.mort)}});
// 湊錢的順序：先抵押零散的空地，再賣收益最低的房子，最後才動整組的
export function pickSell(S,p){const L=canSell(S,p);return L.map(o=>{const X=S.L[o.c],f=fullGroup(S,o.c)||CELLS[o.c].t==='rail';const loss=o.a==='sell'?toll(S,o.c,1)-toll(S,o.c,1,X.l-1):toll(S,o.c,1);return{...o,s:(loss+(f&&!X.l?400:0)+20)/o.v}}).sort((a,b)=>a.s-b.s)[0]}
export const buildOpts=(S,p)=>owned(S,p).filter(c=>{const X=S.L[c];return X.m?S.P[p].c>=r10(CELLS[c].p*U.redeem):CELLS[c].g!=null&&X.l<4&&S.P[p].c>=buildCost(c)}).map(c=>S.L[c].m?{a:'redeem',c,v:r10(CELLS[c].p*U.redeem)}:{a:'build',c,v:buildCost(c)});
export const foeLands=(S,p,k)=>LANDS.filter(c=>{const X=S.L[c];if(!X||X.o===p)return 0;return k==='dig'?X.l>0:X.l<4&&S.P[p].c>=buyPrice(S,c)});
export const buyPrice=(S,c)=>r10((CELLS[c].p+S.L[c].l*buildCost(c)*(CELLS[c].g!=null?1:0))*U.buyout);
// 這張卡現在能不能用，能選哪些
export function targets(S,p,k){switch(k){case'dice':return[1,2,3,4,5,6];case'block':return owned(S,p).filter(c=>!S.blk[c]&&!S.L[c].m);case'buyout':return foeLands(S,p,'buyout');case'dig':return foeLands(S,p,'dig');case'swap':return S.P.map((_,i)=>i).filter(i=>i!==p&&!S.P[i].bust);case'pass':return null;default:return[0]}}
export const usable=(S,p)=>S.P[p].cards.map(k=>{const t=targets(S,p,k);return!!t&&t.length>0});

export class Game{
  constructor(o){if(o.S){this.S=o.S}else this.S={r:1,R:o.rounds,t:0,P:o.names.map((n,i)=>({n,k:o.kinds?.[i]??i%3,c:U.cash,pos:0,bust:false,jam:0,cards:[],half:false,boost:false,lap:0})),L:{},pot:0,bank:0,blk:{},due:[],ask:null,dd:0,last:[1,1],used:false,bought:false,nx:'',over:null,fin:false,inf:1,id:0};
    this.rnd=o.rnd||Math.random;this.E=[]}
  take(){const e=this.E;this.E=[];return e}
  ev(k,o){this.E.push({k,...o})}
  start(){this.begin();return this}
  get alive(){return this.S.P.map((_,i)=>i).filter(i=>!this.S.P[i].bust)}
  mv(a,b,n,why,c){if(n<=0)return;const S=this.S,f=(i,v)=>{if(i===BANK)S.bank+=v;else if(i===POT)S.pot+=v;else S.P[i].c+=v};f(a,-n);f(b,n);this.ev('pay',{a,b,n,why,c})}
  ask(o){this.S.ask={...o,id:++this.S.id}}
  begin(){const S=this.S,P=S.P[S.t];P.boost=false;S.dd=0;S.used=false;S.bought=false;this.ev('turn',{p:S.t,r:S.r});if(P.jam){this.ask({p:S.t,k:'jam',pay:U.jam,can:P.c>=U.jam})}else this.roll()}
  roll(again){const S=this.S;this.ask({p:S.t,k:'roll',again:!!again})}
  // ── 玩家動作。不合法就回 false，狀態不變
  act(p,A){const S=this.S,q=S.ask;if(!q||q.p!==p||S.over||!A)return false;const f=this['a_'+q.k](p,A,q);return f!==false}
  a_jam(p,A,q){const S=this.S;if(A.a==='pay'&&q.can){S.ask=null;S.P[p].jam=0;this.mv(p,POT,U.jam,'上高速公路');this.ev('free',{p});this.roll();return}if(A.a!=='wait')return false;S.ask=null;S.P[p].jam=0;this.ev('wait',{p});this.next()}
  a_roll(p,A){const S=this.S;if(A.a==='card')return this.card(p,A);if(A.a!=='roll')return false;S.ask=null;const a=1+this.rnd()*6|0,b=1+this.rnd()*6|0;S.last=[a,b];this.ev('roll',{p,d:[a,b]});if(a===b){if(++S.dd>=3){S.dd=0;this.ev('speed',{p});this.toJam(p);this.settle('end');return}}else S.dd=0;this.go(p,a+b)}
  card(p,A){const S=this.S,P=S.P[p],i=P.cards.indexOf(A.c);if(i<0||S.used)return false;const T=targets(S,p,A.c);if(!T||!T.length)return false;const x=CARDS[A.c].need?A.x:0;if(!T.includes(x))return false;P.cards.splice(i,1);S.used=true;this.ev('use',{p,c:A.c,x});
    switch(A.c){case'dice':S.ask=null;S.dd=0;S.last=[x,0];this.go(p,x);return;
      case'block':S.blk[x]=p+1;this.ev('block',{c:x,p});break;
      case'buyout':{const o=S.L[x].o;this.mv(p,o,buyPrice(S,x),'強制收購',x);S.L[x].o=p;this.ev('take',{p,c:x,from:o});break}
      case'dig':S.L[x].l--;this.ev('raze',{c:x,l:S.L[x].l,p});break;
      case'boost':P.boost=true;break;
      case'swap':{const o=S.P[x];[P.pos,o.pos]=[o.pos,P.pos];this.ev('swap',{p,x,a:P.pos,b:o.pos});break}
      case'treat':for(const i of this.alive)if(i!==p)S.due.push({p:i,to:p,n:U.treat,why:'請客'});this.settle('roll');return}
    this.roll(S.ask?.again)}
  go(p,n){this.move(p,n);this.land(p)}
  move(p,n){const S=this.S,P=S.P[p],d=Math.sign(n),path=[];for(let i=0;i<Math.abs(n);i++){P.pos=(P.pos+d+N)%N;path.push(P.pos);if(P.pos===0&&d>0){P.lap++;this.ev('move',{p,path:path.splice(0)});this.pass(p)}const b=S.blk[P.pos];if(b&&b!==p+1){delete S.blk[P.pos];this.ev('move',{p,path:path.splice(0)});this.ev('hit',{p,c:P.pos});return}}if(path.length)this.ev('move',{p,path})}
  pass(p){const S=this.S,last=this.alive.length>2&&rank(S).filter(i=>!S.P[i].bust).at(-1)===p;this.mv(BANK,p,last?U.salary*U.bonus:U.salary,last?'加油金':'回到起點')}
  jump(p,c,fwd){const S=this.S,P=S.P[p];if(fwd&&c<=P.pos&&c!==18){P.pos=c;P.lap++;this.ev('fly',{p,c});this.pass(p)}else{P.pos=c;this.ev('fly',{p,c})}}
  toJam(p){if(this.S.P[p].pos!==18)this.jump(p,18);this.S.P[p].jam=1;this.S.dd=0;this.ev('jam',{p})}
  land(p){const S=this.S,P=S.P[p],c=P.pos,C=CELLS[c],X=S.L[c];this.ev('land',{p,c});
    if(C.p){if(!X){if(P.c>=C.p){this.ask({p,k:'buy',c,v:C.p});return}this.ev('poor',{p,c})}
      else if(X.o!==p&&!X.m){let v=toll(S,c);if(P.half){P.half=false;v=r10(v/2);this.ev('half',{p})}if(P.cards.includes('pass')){this.ask({p,k:'pass',c,v,to:X.o});return}S.due.push({p,to:X.o,n:v,why:'過路費',c})}}
    else if(C.t==='chance')this.draw(p);
    else if(C.t==='fate'){this.fate(p);return}
    else if(C.t==='tax'){const v=r10(P.c*U.tax);if(v)S.due.push({p,to:POT,n:v,why:'稅'})}
    else if(C.t==='spa'){P.half=true;this.ev('spa',{p})}
    else if(C.t==='jam')this.toJam(p);
    else if(C.t==='fair'){const v=S.pot;this.ev('fair',{p,n:v});this.mv(POT,p,v,'廟會大獎')}
    this.settle('build')}
  draw(p){const P=this.S.P[p];if(P.cards.length>=U.maxCards){this.ev('full',{p});this.mv(BANK,p,U.full,'卡片滿了，換錢');return}const k=DECK[this.rnd()*DECK.length|0];P.cards.push(k);this.ev('card',{p,c:k})}
  fate(p){const S=this.S,P=S.P[p],i=this.rnd()*FATES.length|0,F=FATES[i];this.ev('fate',{p,i});
    if(F.m>0)this.mv(BANK,p,F.m,F.n);else if(F.m)S.due.push({p,to:POT,n:-F.m,why:F.n});
    if(F.each)for(const o of this.alive)if(o!==p)S.due.push(F.each>0?{p:o,to:p,n:F.each,why:F.n}:{p,to:o,n:-F.each,why:F.n});
    if(F.fix){const n=owned(S,p).reduce((a,c)=>a+S.L[c].l,0)*F.fix;if(n)S.due.push({p,to:POT,n,why:F.n})}
    if(F.go){this.go(p,F.go);return}
    if(F.to!=null){if(F.to===18){this.toJam(p)}else{this.jump(p,F.to,1);if(F.to){this.land(p);return}}}
    if(F.k==='storm'){const c=owned(S,p).filter(c=>S.L[c].l).sort((a,b)=>S.L[b].l-S.L[a].l||toll(S,b,1)-toll(S,a,1))[0];if(c!=null){S.L[c].l--;this.ev('raze',{c,l:S.L[c].l,storm:1})}}
    if(F.k==='boost')P.boost=true;if(F.k==='card')this.draw(p);this.settle('build')}
  a_buy(p,A,q){const S=this.S;if(A.a==='buy'){S.ask=null;this.mv(p,BANK,q.v,'買地',q.c);S.L[q.c]={o:p,l:0,m:false};S.bought=true;this.ev('buy',{p,c:q.c,full:fullGroup(S,q.c)})}else if(A.a==='skip'){S.ask=null;this.ev('skip',{p,c:q.c})}else return false;this.settle('build')}
  a_pass(p,A,q){const S=this.S;if(A.a==='use'){S.ask=null;S.P[p].cards.splice(S.P[p].cards.indexOf('pass'),1);this.ev('use',{p,c:'pass',x:q.c})}else if(A.a==='pay'){S.ask=null;S.due.push({p,to:q.to,n:q.v,why:'過路費',c:q.c})}else return false;this.settle('build')}
  a_build(p,A){const S=this.S;if(A.a==='skip'){S.ask=null;this.end();return}const o=buildOpts(S,p).find(o=>o.a===A.a&&o.c===A.c);if(!o)return false;S.ask=null;this.mv(p,BANK,o.v,o.a==='build'?'蓋房子':'贖回',o.c);const X=S.L[o.c];if(o.a==='build'){X.l++;this.ev('build',{p,c:o.c,l:X.l})}else{X.m=false;this.ev('redeem',{p,c:o.c})}this.end()}
  // ── 欠款一筆一筆處理：夠就付，不夠先賣，賣光也不夠就破產
  settle(nx){if(nx)this.S.nx=nx;const S=this.S;while(S.due.length){const d=S.due[0];if(S.P[d.p].bust||d.to>=0&&S.P[d.to].bust){S.due.shift();continue}if(S.P[d.p].c>=d.n){S.due.shift();this.mv(d.p,d.to,d.n,d.why,d.c);continue}
      if(liquid(S,d.p)>=d.n){this.ask({p:d.p,k:'debt',n:d.n,to:d.to,why:d.why,c:d.c});return}S.due.shift();this.bust(d)}
    if(S.over)return;if(S.P[S.t].bust){this.next();return}const k=S.nx;if(k==='roll')this.roll();else if(k==='build'){if(!S.bought&&buildOpts(S,S.t).length)this.ask({p:S.t,k:'build'});else this.end()}else this.end()}
  sell1(p,o){const S=this.S,X=S.L[o.c];if(o.a==='sell')X.l--;else X.m=true;this.mv(BANK,p,o.v,o.a==='sell'?'賣房子':'抵押',o.c);this.ev(o.a,{p,c:o.c,l:X.l})}
  a_debt(p,A,q){const S=this.S;if(A.a==='auto'){let k=0;while(S.P[p].c<q.n&&k++<200){const o=pickSell(S,p);if(!o)break;this.sell1(p,o)}}else{const o=canSell(S,p).find(o=>o.a===A.a&&o.c===A.c);if(!o)return false;this.sell1(p,o)}if(S.P[p].c>=q.n){S.ask=null;this.settle()}else this.ask(q)}
  bust(d){const S=this.S,P=S.P[d.p];for(const c of owned(S,d.p)){const X=S.L[c],v=(X.l?r10(X.l*buildCost(c)*U.sell):0)+(X.m?0:r10(CELLS[c].p*U.mort));if(v)this.mv(BANK,d.p,v,'清算',c);delete S.L[c];delete S.blk[c]}this.mv(d.p,d.to,P.c,d.why+'（破產）');P.bust=true;P.bt=S.P.filter(x=>x.bust).length;P.cards=[];for(const k in S.blk)if(S.blk[k]===d.p+1)delete S.blk[k];this.ev('bust',{p:d.p,to:d.to});if(this.alive.length<2)this.finish()}
  end(){const S=this.S;if(S.over)return;if(S.dd>0&&!S.P[S.t].jam&&!S.P[S.t].bust){S.used=false;S.bought=false;this.ev('again',{p:S.t});this.roll(true);return}this.next()}
  next(){const S=this.S;if(S.over)return;S.ask=null;const n=S.P.length;do{S.t=(S.t+1)%n;if(!S.t){S.r++;if(S.R&&S.r>S.R){S.r=S.R;this.finish();return}if(S.R&&S.r>S.R-U.last&&!S.fin){S.fin=true;this.ev('final',{})}else if(!S.R&&S.r>15){S.inf=+(1+(S.r-15)*.12).toFixed(2);if((S.r-15)%5===1)this.ev('inflate',{x:S.inf})}this.ev('round',{r:S.r})}}while(S.P[S.t].bust);this.begin()}
  finish(){const S=this.S;S.ask=null;S.due=[];S.over=rank(S);this.ev('over',{rank:S.over})}
}
