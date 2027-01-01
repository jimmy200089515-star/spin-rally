// 一場麻將的規則與流程。純邏輯：act() 進、view() 出，畫面和電腦都只看 view()
import{kind,isFl,counts,isWin,tai,sortHand}from'./rules.js';
export const KEEP=16; // 流局時牌牆留 16 張
export class Game{
  // len：'hand' 打一局、'round' 一圈、'full' 四圈。底 30 分，每台 10 分
  constructor({names,len='round',base=30,per=10,rng=Math.random,start=1000}){Object.assign(this,{len,base,per,rng});this.P=names.map(n=>({name:n,score:start,hand:[],melds:[],flowers:[],river:[]}));this.n=0;this.gid=rng()*1e9|0;this.no=0;this.rw=0;this.streak=0;this.first=this.dealer=rng()*4|0;this.over=false;this.ev=[]}
  get left(){return this.b-this.f}
  e(k,o){this.ev.push({k,...o,s:++this.n});if(this.ev.length>60)this.ev.splice(0,30)}
  deal(){const W=Array.from({length:144},(_,i)=>i);for(let i=143;i>0;i--){const j=this.rng()*(i+1)|0;[W[i],W[j]]=[W[j],W[i]]}return this.dealFrom(W)}
  dealFrom(W){this.wall=W;this.f=0;this.b=144;this.no++;this.ev=[];this.end=null;this.last=null;this.claims=null;this.rob=null;this.calls=0;this.dice=[0,0,0].map(()=>1+(this.rng()*6|0));
    for(const p of this.P)Object.assign(p,{hand:[],melds:[],flowers:[],river:[],drawn:null});
    for(let r=0;r<4;r++)for(let s=0;s<4;s++)for(let q=0;q<4;q++)this.P[(this.dealer+s)%4].hand.push(W[this.f++]);
    this.e('deal',{dealer:this.dealer});
    for(let s=0;s<4;s++){const i=(this.dealer+s)%4,p=this.P[i];let x;while((x=p.hand.findIndex(isFl))>=0){const id=p.hand.splice(x,1)[0];p.flowers.push(id);p.hand.push(W[--this.b]);this.e('flower',{i,id})}if(p.flowers.length===8)return this.win(i,{eight:1})}
    for(const p of this.P)p.hand=sortHand(p.hand);this.draw(this.dealer)}
  wind(i){return(i-this.dealer+4)%4}
  need(i){return 5-this.P[i].melds.length}
  draw(i,back=false,kan=false){const p=this.P[i];if(this.left<=KEEP)return this.flat();let id=back?this.wall[--this.b]:this.wall[this.f++];
    while(isFl(id)){p.flowers.push(id);this.e('flower',{i,id});if(p.flowers.length===8)return this.win(i,{eight:1});if(this.left<=KEEP)return this.flat();id=this.wall[--this.b]}
    p.hand.push(id);p.drawn=id;this.turn=i;this.ph='turn';this.kan=kan;this.fresh=true;this.claims=null;this.e('draw',{i})}
  // ── 這個人現在可以做什麼
  options(i){const p=this.P[i];if(this.ph==='turn'&&i===this.turn){const o={turn:1};if(this.fresh){const c=counts(p.hand);if(isWin(c,this.need(i)))o.zimo=1;if(this.left>KEEP){const a=[];for(let k=0;k<34;k++)if(c[k]===4)a.push(k);const m=p.melds.filter(m=>m.t==='p'&&c[m.k]).map(m=>m.k);if(a.length)o.ankan=a;if(m.length)o.kakan=m}}return o}
    if(this.ph==='claim'&&this.claims[i]&&!this.resp[i])return{...this.claims[i],pass:1};return null}
  waiting(){if(this.ph==='turn')return[this.turn];if(this.ph==='claim')return Object.keys(this.claims).map(Number).filter(i=>!this.resp[i]);return[]}
  act(i,a){const o=this.options(i);if(!o||!a)return false;const p=this.P[i];
    if(o.turn){if(a.a==='zimo'&&o.zimo){this.win(i,{zimo:1,id:p.drawn});return true}
      if(a.a==='ankan'&&o.ankan?.includes(a.k)){const ids=p.hand.filter(x=>kind(x)===a.k);p.hand=sortHand(p.hand.filter(x=>kind(x)!==a.k));p.melds.push({t:'k',k:a.k,ids,open:false});this.calls++;this.e('kan',{i,dark:1});this.draw(i,true,true);return true}
      if(a.a==='kakan'&&o.kakan?.includes(a.k)){const id=p.hand.find(x=>kind(x)===a.k),m=p.melds.find(m=>m.t==='p'&&m.k===a.k);p.hand=sortHand(p.hand.filter(x=>x!==id));this.calls++;this.e('kan',{i,add:1});
        // 搶槓：別人剛好胡這張
        const C={};for(let d=1;d<4;d++){const j=(i+d)%4,c=counts(this.P[j].hand);c[a.k]++;if(isWin(c,this.need(j)))C[j]={ron:1}}
        this.rob={i,id,m};m.ids=[...m.ids,id];m.t='k';p.drawn=null;if(Object.keys(C).length){this.ph='claim';this.claims=C;this.resp={};this.last={i,id};this.n++}else{this.rob=null;this.draw(i,true,true)}return true}
      if(a.a==='discard'&&p.hand.includes(a.id)){p.hand=sortHand(p.hand.filter(x=>x!==a.id));p.drawn=null;p.river.push(a.id);this.last={i,id:a.id};this.fresh=false;this.out=(this.out||0)+1;this.e('discard',{i,id:a.id});this.ask(i,a.id);return true}
      return false}
    if(a.a==='pass'||a.a==='ron'&&o.ron||a.a==='pon'&&o.pon||a.a==='kan'&&o.kan||a.a==='chi'&&o.chi?.includes(a.k)){this.resp[i]=a;this.n++;this.settle();return true}return false}
  ask(i,id){const k=kind(id),C={};for(let d=1;d<4;d++){const j=(i+d)%4,c=counts(this.P[j].hand),o={};if(c[k]>=2)o.pon=1;if(c[k]===3&&this.left>KEEP)o.kan=1;
      // 吃：k 是順子的第一張
      if(d===1&&k<27){const s=[];for(const b of[k-2,k-1,k])if(b>=0&&(b/9|0)===(k/9|0)&&b%9<7&&[b,b+1,b+2].every(t=>t===k||c[t]))s.push(b);if(s.length)o.chi=s}
      c[k]++;if(isWin(c,this.need(j)))o.ron=1;if(Object.keys(o).length)C[j]=o}
    if(Object.keys(C).length){this.ph='claim';this.claims=C;this.resp={}}else this.draw((i+1)%4)}
  // 胡 > 碰、槓 > 吃。已經確定沒有更大的就不用等其他人
  settle(){const{i,id}=this.last,rank=(j,a)=>a.a==='ron'?100-(j-i+4)%4:a.a==='pon'||a.a==='kan'?50:a.a==='chi'?10:0,top=(j,o)=>o.ron?100-(j-i+4)%4:o.pon||o.kan?50:o.chi?10:0;
    let w=null,r=0;for(const j in this.resp){const q=rank(+j,this.resp[j]);if(q>r){r=q;w=+j}}for(const j in this.claims)if(!this.resp[j]&&top(+j,this.claims[j])>r)return;
    const a=w===null?null:this.resp[w],k=kind(id);this.claims=null;
    if(this.rob){const R=this.rob;this.rob=null;if(a){R.m.t='p';R.m.ids=R.m.ids.filter(x=>x!==id);return this.win(w,{id,from:i,rob:1})}return this.draw(R.i,true,true)}
    if(!a)return this.draw((i+1)%4);if(a.a==='ron')return this.win(w,{id,from:i});
    const p=this.P[w],take=n=>{const t=p.hand.filter(x=>kind(x)===n)[0];p.hand=p.hand.filter(x=>x!==t);return t};this.P[i].river.pop();this.calls++;
    if(a.a==='chi'){const ids=[0,1,2].map(d=>a.k+d).filter(t=>t!==k).map(take);p.melds.push({t:'c',k:a.k,ids:[ids[0],id,ids[1]],open:true,from:i,x:id});this.e('chi',{i:w,from:i,id})}
    else{const m=a.a==='kan'?3:2,ids=Array.from({length:m},()=>take(k));p.melds.push({t:m===3?'k':'p',k,ids:[ids[0],id,...ids.slice(1)],open:true,from:i,x:id});this.e(a.a,{i:w,from:i,id});if(m===3){this.turn=w;return this.draw(w,true,true)}}
    this.turn=w;this.ph='turn';this.fresh=false;p.drawn=null;this.n++}
  win(i,{zimo,id,from,rob,eight}){const p=this.P[i];let r;const first=!this.calls&&this.P.every(q=>q.river.length===0);
    if(eight){r={t:8,items:[['八仙過海',8]]};zimo=1}else{if(!zimo){p.hand=[...p.hand,id];if(!rob)this.P[from].river.pop();else this.P[from].hand=this.P[from].hand.filter(x=>x!==id)}
      r=tai({c:counts(p.hand),melds:p.melds,win:kind(id),zimo:!!zimo,seat:this.wind(i),round:this.rw,fl:p.flowers.map(f=>f-136),last:this.left<=KEEP,kan:zimo&&this.kan,rob,sky:zimo&&first&&i===this.dealer,earth:zimo&&!this.calls&&i!==this.dealer&&p.river.length===0})}
    const ex=1+2*this.streak,D=[0,0,0,0],pay=j=>{const v=this.base+this.per*(r.t+(i===this.dealer||j===this.dealer?ex:0));D[j]-=v;D[i]+=v};if(zimo)for(let j=0;j<4;j++)j!==i&&pay(j);else pay(from);
    const items=[...r.items],dl=i===this.dealer;if(dl){items.push(['莊家',1]);if(this.streak)items.push([`連${this.streak}拉${this.streak}`,2*this.streak])}
    this.done({type:'win',i,zimo:!!zimo,eight:!!eight,from:zimo?null:from,id:id??null,items,tai:r.t+(dl?ex:0),extra:!dl&&(zimo||from===this.dealer)?ex:0,delta:D,hand:sortHand(p.hand.filter(x=>x!==id)),melds:p.melds,flowers:p.flowers})}
  flat(){this.done({type:'flat',delta:[0,0,0,0],items:[],tai:0})}
  done(E){this.ph='end';this.claims=null;E.delta.forEach((d,j)=>this.P[j].score+=d);
    // 莊家胡或流局就連莊，否則換下一家坐莊；繞回第一個莊家就換下一圈
    const keep=E.type==='flat'||E.i===this.dealer;let dealer=this.dealer,rw=this.rw,st=0;if(keep)st=this.streak+1;else{dealer=(dealer+1)%4;if(dealer===this.first)rw++}
    this.next={dealer,rw,streak:st};E.over=this.len==='hand'||rw>=(this.len==='full'?4:1);E.keep=keep;E.dealer=this.dealer;E.streak=this.streak;this.end=E;this.over=E.over;this.e(E.type,{i:E.i,zimo:E.zimo,id:E.id,from:E.from})}
  nextHand(){if(this.ph!=='end'||this.over)return false;Object.assign(this,this.next);this.deal();return true}
  // ── 送給第 i 家看的東西：公開資訊＋自己的手牌。i=-1 只有公開資訊
  view(i=-1){const fin=this.ph==='end',o=i<0?null:this.options(i);
    // 有人在考慮要不要吃碰胡時，不讓其他人從畫面看出來
    return{gid:this.gid,n:this.n,no:this.no,ph:this.ph==='claim'&&!o?'gap':this.ph,turn:this.ph==='claim'?this.last.i:this.turn,dice:this.dice,wf:this.f,wb:144-this.b,ev:this.ev.slice(-6),rw:this.rw,dealer:this.dealer,st:this.streak,left:Math.max(0,this.left-KEEP),last:this.last,len:this.len,
      p:this.P.map((p,j)=>({nm:p.name,sc:p.score,w:this.wind(j),c:p.hand.length,m:p.melds.map(m=>j===i||fin||m.open?{t:m.t,k:m.k,ids:m.ids,open:m.open,x:m.x}:{t:'k',open:false}),f:p.flowers,r:p.river})),
      me:i<0?null:{i,h:this.P[i].hand,d:this.P[i].drawn,o},end:this.end}}
}
