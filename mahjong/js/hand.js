// 手牌那一排：點一下選起來，再點一下（或往上拖）打出；吃碰槓胡是大按鈕。螢幕和手機共用
import{kind,kName,counts,shanten,waits}from'./rules.js';
import{remain}from'./ai.js';
import{tileEl}from'./tiles.js';
import{el,btn,meld,flowers}from'./ui.js';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
export class Hand{
  constructor(root,{act,snd}){this.act=act;this.snd=snd;root.classList.add('tray');this.root=root;this.top=el('div','tr-top');this.mel=el('div','tr-mel');this.hint=el('p','tr-hint');this.hint.setAttribute('role','status');this.acts=el('div','tr-act');this.tl=el('b','tr-tl');this.tl.hidden=true;setInterval(()=>this.clock(),400);this.row=el('div','tr-row');this.row.setAttribute('role','group');this.row.setAttribute('aria-label','你的手牌');this.top.append(this.mel,this.tl,this.hint,this.acts);root.append(this.top,this.row);this.E=new Map();this.sel=null;addEventListener('resize',()=>this.fit())}
  get mine(){const o=this.v?.me?.o;return!!o?.turn&&!this.sent&&!this.dealing}
  clock(){const s=this.dl?Math.ceil((this.dl-performance.now())/1e3):0;this.tl.hidden=!(s>0&&s<=10&&this.v?.me.o&&!this.sent);this.tl.textContent=s}
  // wait：新的一局先等發牌動畫，再一疊一疊出現
  update(v,wait=0){const nv=this.v?.gid+':'+this.v?.no!==v.gid+':'+v.no,deal=nv&&wait>0;if(deal){this.dealing=true;this.root.classList.add('dealing');clearTimeout(this.dt);this.dt=setTimeout(()=>{this.dealing=false;this.root.classList.remove('dealing');if(this.v){this.buttons();this.draw()}},wait+1500)}if(nv){this.sel=null;this.E.forEach(e=>e.remove());this.E.clear()}
    const act=v.me.o&&JSON.stringify([v.me.o,v.last?.id,v.me.h.length,v.p[v.me.i].r.length]);if(act!==this.ak){this.ak=act;this.sent=false}this.dl=v.lim?performance.now()+v.lim*1e3:0;this.v=v;const{h,d,i}=v.me,P=v.p[i];
    const list=d!==null?h.filter(x=>x!==d).concat(d):h,was=new Map();if(!calm&&!nv)for(const[id,e]of this.E)was.set(id,[e.offsetLeft,e.offsetTop]);for(const[id,e]of this.E)if(!h.includes(id)){e.remove();this.E.delete(id)}
    list.forEach((id,j)=>{let e=this.E.get(id);if(!e){e=this.make(id);this.E.set(id,e);if(!nv||deal)e.classList.add('in');if(deal)e.style.animationDelay=wait+(j>>2)*330+'ms'}e.classList.toggle('new',id===d);if(this.row.children[j]!==e)this.row.insertBefore(e,this.row.children[j]||null)});
    if(this.sel!==null&&!h.includes(this.sel))this.sel=null;this.n=list.length;
    const mk=JSON.stringify([P.m,P.f]);if(mk!==this.mk){this.mk=mk;this.mel.replaceChildren(...P.m.map(m=>meld(m,true)),...(P.f.length?[flowers(P.f)]:[]))}
    this.calc();this.buttons();this.draw();this.fit();for(const[id,[x,y]]of was){const e=this.E.get(id);if(!e)continue;const dx=x-e.offsetLeft,dy=y-e.offsetTop;if(dx||dy)e.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'})}}
  // 打哪張會聽牌、聽什麼、剩幾張
  calc(){const v=this.v,c=counts(v.me.h),need=5-v.p[v.me.i].m.length,rem=remain(v),W=()=>waits(c,need).map(k=>[k,Math.max(0,rem[k])]);this.ten=new Map();this.now=null;if(v.ph==='end')return;
    if(v.me.h.length%3===2){for(let k=0;k<34;k++)if(c[k]){c[k]--;if(shanten(c,need)===0)this.ten.set(k,W());c[k]++}}else if(shanten(c,need)===0)this.now=W()}
  make(id){const k=kind(id),e=tileEl(k,'button');e.classList.add('h');e.dataset.id=id;let y0=0,x0=0,on=false,dr=false;
    e.addEventListener('pointerdown',p=>{if(p.button)return;on=true;dr=false;x0=p.clientX;y0=p.clientY;try{e.setPointerCapture(p.pointerId)}catch{}});
    e.addEventListener('pointermove',p=>{if(!on)return;const dy=p.clientY-y0,dx=p.clientX-x0;if(!dr&&dy<-14&&-dy>Math.abs(dx)){dr=true;this.sel=id;this.draw()}if(dr)e.style.transform=`translate(${dx*.6}px,${Math.min(0,dy)}px)`});
    const up=p=>{if(!on)return;on=false;e.style.transform='';if(dr){e.dataset.dr='1';setTimeout(()=>delete e.dataset.dr,60);if(p.type==='pointerup'&&p.clientY-y0<-46&&this.mine)this.play(id)}};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);
    e.onclick=()=>{if(e.dataset.dr)return;if(this.sel===id){if(this.mine)this.play(id);else{this.sel=null;this.draw()}}else{this.sel=id;this.snd?.click();this.draw()}};return e}
  play(id){if(!this.mine)return;this.fly(this.E.get(id));this.sel=null;this.do({a:'discard',id})}
  // 打出去：那張牌往桌面飛過去
  fly(e){if(!e||calm)return;const r=e.getBoundingClientRect(),c=e.cloneNode(false);c.className='t fly';c.style.cssText+=`;--w:${r.width}px;left:${r.left}px;top:${r.top}px`;c.style.transform='';document.body.append(c);const dx=(innerWidth/2-r.left-r.width/2)*.55,dy=-Math.min(innerHeight*.34,260);c.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.5}px,${dy*.72}px) scale(1.06) rotate(-5deg)`,opacity:1,offset:.5,easing:'ease-in'},{transform:`translate(${dx}px,${dy}px) scale(.5) rotate(3deg)`,opacity:0}],{duration:280,easing:'ease-out'}).onfinish=()=>c.remove();setTimeout(()=>c.remove(),600)}
  do(a){if(this.sent)return;this.sent=true;this.acts.replaceChildren();this.draw();this.act(a);clearTimeout(this.back);this.back=setTimeout(()=>{this.sent=false;if(this.v)this.buttons()},2500)}
  buttons(){const o=this.v.me.o,A=[],last=this.v.last;if(o&&!this.sent&&!this.dealing){const b=(t,a,c='',ks)=>{const e=btn('',()=>this.do(a),'act '+c);e.append(el('b','',t));if(ks){const g=el('span','m');ks.forEach(k=>{const q=tileEl(k);if(last&&!o.turn&&k===kind(last.id))q.classList.add('from');g.append(q)});e.append(g)}A.push(e)};
      if(o.zimo)b('自摸',{a:'zimo'},'hu');if(o.ron)b('胡',{a:'ron'},'hu');for(const k of o.ankan||[])b('槓',{a:'ankan',k},'',[k]);for(const k of o.kakan||[])b('槓',{a:'kakan',k},'',[k]);if(o.kan)b('槓',{a:'kan'});if(o.pon)b('碰',{a:'pon'});for(const k of o.chi||[])b('吃',{a:'chi',k},'chi',[k,k+1,k+2]);if(o.pass)b('過',{a:'pass'},'no')}
    const key=JSON.stringify([o,this.sent,this.dealing]);if(key!==this.bk||!this.acts.children.length){this.bk=key;this.acts.replaceChildren(...A)}this.root.classList.toggle('claim',!!o?.pass&&!this.sent)}
  draw(){const v=this.v,sk=this.sel===null?-1:kind(this.sel),t=this.mine;this.root.classList.toggle('on',t);this.E.forEach((e,id)=>{e.classList.toggle('sel',id===this.sel);e.classList.toggle('ten',t&&this.ten.has(kind(id)))});
    const H=this.hint,show=(w,pre)=>{const n=w.reduce((a,x)=>a+x[1],0),g=el('span','m');w.slice(0,7).forEach(([k])=>g.append(tileEl(k)));H.replaceChildren(el('b','',pre),g,el('span','',n?`剩 ${n} 張`:'已經沒有了'))};
    if(v.ph==='end')H.textContent='';else if(t&&sk>=0&&this.ten.has(sk))show(this.ten.get(sk),'打這張就聽');else if(t)H.textContent=sk>=0?`再點一次，打出${kName(sk)}`:this.ten.size?'可以聽牌了，打有圓點的牌':'輪到你，選一張打出';else if(v.me.o?.pass&&!this.sent)H.textContent=`${v.p[v.last.i].nm} 打出${kName(kind(v.last.id))}`;else if(this.now)show(this.now,'聽');else H.textContent=v.ph==='gap'?'':`等 ${v.p[v.turn].nm}`}
  // 一排放得下就一排，放不下就兩排
  fit(){if(!this.n)return;const cs=getComputedStyle(this.row),W=this.row.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),gap=2,one=(W-10)/17-gap,two=one<36,per=two?9:17,max=parseFloat(cs.getPropertyValue('--max'))||64,w=Math.floor(Math.min(max,(W-(two?6:10))/per-gap)*10)/10;this.root.classList.toggle('two',two);this.row.style.setProperty('--tw',w+'px')}
}
