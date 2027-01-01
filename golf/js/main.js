// 螢幕端：選單、流程、揮桿、計分
import{Host}from'../../common/link.js';import{pairPanel,hashCode,wake}from'../../common/pair.js';import{Quality}from'../../js/quality.js';
import{HOLES,Hole}from'./course.js';import{CLUBS,LIE,DT}from'./phys.js';import{Game,bot,NAME}from'./game.js';import{Map2}from'./map.js';
const $=q=>document.querySelector(q),now=()=>performance.now()/1000,cl=(v,a,b)=>v<a?a:v>b?b:v;
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
if(hashCode()||location.hash==='#pad')import('./pad.js').then(m=>m.startPad(()=>{location.hash='';location.reload()}));else boot();
async function boot(){
  const[{World},{Golfer},{GolfSound}]=await Promise.all([import('./world.js'),import('./golfer.js'),import('./sound.js')]);
  const THREE=await import('three'),W=new World($('#c')),S=new GolfSound(),COL=['#ffd21f','#3aa0ff','#ff6a4d','#c58bff','#ffffff'];wake();
  import('../../js/man.js').then(m=>m.preload([0,1,2,3,5],1)).catch(()=>{});
  const O=JSON.parse(ls('golf.opt')||'{"n":1,"h":3,"e":1,"b":-1}');let G=null,ph='menu',T=0,sw=null,lu=0,lt=0,lv=null,M=null,acc=0,tint=0,u=0,rest=null,last=now(),bt=0,bird=4,pw=0,cut=0,left=[0,0,0,0];
  const host=window.host=new Host({game:'golf',max:4});
  $('#mPair').append(pairPanel(host,{title:'手機當球桿',how:'用另一支手機的相機掃描',onPad:()=>{location.hash='pad';location.reload()},padText:'這台當球桿'}));
  const seg=(id,k,L)=>{const b=$(id);b.replaceChildren(...L.map(([v,t])=>{const e=document.createElement('button');e.type='button';e.textContent=t;e.setAttribute('aria-pressed',O[k]===v);e.onclick=()=>{O[k]=v;ls('golf.opt',JSON.stringify(O));S.tap();segs()};return e}))};
  const segs=()=>{seg('#sN','n',[1,2,3,4].map(n=>[n,n+' 人']));seg('#sH','h',[[1,'1 洞'],[3,'3 洞'],[6,'6 洞']]);seg('#sE','e',[[1,'簡單'],[0,'標準']]);seg('#sB','b',[[-1,'沒有'],[0,'新手'],[1,'普通'],[2,'高手']])};segs();
  const men={},man=p=>{const k=p.look+'|'+p.kit+'|'+!!left[p.i];if(men[p.i]?.key!==k){if(men[p.i])W.sc.remove(men[p.i].root);const m=men[p.i]=new Golfer({look:p.look,kit:p.kit,left:!!left[p.i]});m.key=k;W.sc.add(m.root)}return men[p.i]};
  const marks=COL.map(c=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshStandardMaterial({color:c,roughness:.4}));m.visible=false;W.sc.add(m);return m});
  const say=(t,g)=>{const e=$('#hSay');e.textContent=t;e.classList.toggle('g',!!g)};
  // 誰能操作：輪到的人有自己的手機就用那支；沒有的話，連上的手機都可以輪流用
  const may=i=>G?.cur&&!G.cur.bot&&(G.cur.i===i||!host.on4(G.cur.i));
  function start(){if(ph!=='menu')return;S.wake();const n=Math.max(O.n,1+host.seats.reduce((a,s,i)=>s?.on?i:a,-1)),P=[];for(let i=0;i<n;i++)P.push({name:host.seats[i]?.name||`${i+1}P`,look:i,kit:i,col:COL[i]});if(O.b>=0)P.push({name:['電腦新手','電腦普通','電腦高手'][O.b],look:5,kit:4,col:COL[4],bot:1,lv:O.b});
    const L=O.h===6?[0,1,2,3,4,5]:O.h===3?[[0,1,2],[3,5,4],[1,0,5]][(Math.random()*3)|0]:[(Math.random()*6)|0];window.G=G=new Game({holes:L,players:P,easy:O.e});host.locked=true;host.late=true;$('#menu').hidden=true;$('#hud').hidden=false;hole()}
  function hole(){const H=G.H;if(W.H?.i!==H.i||W.H!==H)W.load(H);M=new Map2(H);$('#card').hidden=true;for(const k in men)men[k].root.visible=false;ph='tour';T=0;$('#hN').textContent=G.hi+1;$('#hT').textContent=`${H.name}　標準桿 ${H.par}　${H.len} 公尺`;say('');G.cur&&W.setBall(0,H.h(0,0)+.0214,0,0,.01);W.aim(false);W.slope(false);ui();push()}
  function turn(){const p=G.cur;ph='aim';T=0;cut=1;sw=null;lu=0;lv=null;pw=0;const m=man(p);for(const k in men)men[k].root.visible=men[k]===m;m.root.visible=true;W.trace();place();say(p.bot?`${p.name} 打`:G.P.length>1?`輪到 ${p.name}`:'');setTimeout(()=>{if(ph==='aim')say('')},1500);if(!p.bot)S.tone(740,{l:.14,v:.09});ui();push();bt=p.bot?1.5:0}
  function place(){const p=G.cur,m=men[p.i],c=CLUBS[G.c];m.club(c);W.stand(m,p.x,p.z,G.a,m.reach(c));W.setBall(p.x,G.H.h(p.x,p.z)+.0214,p.z,0,.01);W.aim(!p.bot,G.path,G.putt);W.slope(G.putt)}
  let pt=0;const change=()=>{if(ph!=='aim')return;place();ui();clearTimeout(pt);pt=setTimeout(push,60)};
  // 揮桿：auto 表示要自己播上桿動作（觸控、電腦）
  function swing(p,f,auto){if(ph!=='aim'||sw)return;sw={p,f,t:0,auto,from:u,top:Math.max(u,auto?.35+.6*Math.min(1,p):0),hit:0};pw=p;W.aim(false);ui()}
  function strike(){const p=G.cur,k=CLUBS[G.c].k,l=G.lie();sw.hit=1;G.hit(sw.p,sw.f);S.swing(sw.p);S.strike(k,sw.p);if(k!=='putt'){W.puff(p.x,W.y(p.x,p.z)+.02,p.z,l==='sand'?'sand':'turf',l==='tee'?.4:.5+.7*sw.p,G.a);W.shk=.5*sw.p}ph='fly';T=0;acc=0;W.trace(1);G.near=G.putt||G.toPin()<32;W.slope(false);ui();push()}
  const ev=(k,i,s)=>{const b=G.ball;if(k==='bounce'){S.land(i,s);if(i>5)W.puff(b.x,b.y,b.z,s==='sand'?'sand':'turf',s==='sand'?.8:.35)}else if(k==='water'){S.splash();W.puff(b.x,G.H.wl,b.z,'water',1.5)}else if(k==='tree'){S.tree();W.puff(b.x,b.y,b.z,'leaf',1)}else if(k==='pole')S.pole();else if(k==='lip')S.lip();else if(k==='in')S.cup()};
  function settle(){const p=G.cur,r=rest=G.settle();ph='rest';T=0;let t,g=0;if(r.name&&!r.out){const d=p.n-G.H.par;t=r.name;g=d<=0;S.cheer(d<0?1:d===0?.7:.35,d<0?3:1.8);if(d<=0)setTimeout(()=>S.good(-d+1),350)}else if(r.out){t='桿數到上限，這洞算 '+p.n;S.bad()}else if(r.st==='water'){t='落水，罰一桿';S.bad()}else if(r.st==='ob'){t='出界，罰一桿重打';S.bad()}else if(G.putt||r.d<20)t=`剩 ${r.left.toFixed(1)} 公尺`;else{t=`${Math.round(r.d)} 公尺　${LIE[r.lie]?.n||''}`;if(r.lie==='green'){S.cheer(.55);g=1}}
    say(t,g);rest.say=t;const m=men[p.i];m.md2=r.name&&!r.out?(p.n<=G.H.par+1?'joy':'sad'):r.pen?'sad':null;ui();push()}
  function after(){const q=rest.hole;if(q){scorecard();return}G.next();turn()}
  function scorecard(){const end=G.hi>=G.L.length-1;ph=end?'end':'card';for(const k in men)men[k].root.visible=false;const L=[...G.P].sort((a,b)=>G.total(a).d-G.total(b).d),t=$('#kTab'),sg=d=>d===0?'平':d>0?'+'+d:''+d;const el=(k,x,c)=>{const e=document.createElement(k);if(x!=null)e.textContent=x;if(c)e.className=c;return e},row=(h,c)=>{const r=el('tr');r.append(...c);return r};const th=el('thead'),tb=el('tbody');th.append(row(1,[el('th','洞'),...G.L.map((_,i)=>el('th',i+1)),el('th','總桿'),el('th','成績')]),row(1,[el('th','標準桿'),...G.L.map(i=>el('th',HOLES[i].par)),el('th',G.L.reduce((a,i)=>a+HOLES[i].par,0)),el('th','')]));
    for(const p of L){const n=el('td'),i=el('i');i.style.background=p.col;n.append(i,p.name);const q=G.total(p);tb.append(row(0,[n,...G.L.map((h,i)=>el('td',p.score[i]??'',p.score[i]<HOLES[h].par?'u':'')),el('td',q.s),el('td',sg(q.d),'t')]))}t.replaceChildren(th,tb);
    const w=L.filter(p=>G.total(p).d===G.total(L[0]).d);$('#kT').textContent=end?(G.P.length>1?(w.length>1?'平手':`${L[0].name} 贏了`):`${G.total(L[0]).s} 桿打完`):`第 ${G.hi+1} 洞結束`;$('#kGo').textContent=end?'再玩一次':'下一洞';$('#card').hidden=false;if(end){S.cheer(1,4);S.good(3)}say('');ui();push()}
  function go(){if(ph==='menu')start();else if(ph==='card'){G.next();hole()}else if(ph==='end'){ph='menu';start()}else if(ph==='tour')T=99}
  function menu(){ph='menu';G=null;T=0;$('#card').hidden=true;$('#hud').hidden=true;$('#menu').hidden=false;for(const k in men)men[k].root.visible=false;marks.forEach(m=>m.visible=false);W.aim(false);W.slope(false);W.trace();host.free();push()}
  // 手機訊息
  const view=()=>{if(!G||ph==='menu')return{t:'st',ph:'menu'};const p=G.cur||G.P[0],H=G.H,a=G.a,wv=Math.hypot(...G.W);const o={t:'st',ph:ph==='tour'?'tour':ph,h:H.i,hn:G.hi+1,cur:p.name,n:p.n,c:G.c,putt:G.putt,P:G.P.map(q=>({name:q.name,col:q.col,x:q.x,z:q.z,done:q.done,cur:q===p,tot:(d=>d===0?'平':d>0?'+'+d:''+d)(G.total(q).d)}))};if(ph==='card'||ph==='end')return o;return Object.assign(o,{d:ph==='fly'?0:Math.hypot(p.x-H.pin[0],p.z-H.pin[1]),lie:p.done?'green':G.lie(p),wv,wa:(Math.atan2(G.W[0],-G.W[1])-a)*57.3,reach:G.reach,full:G.full||0,s:Math.min(1.08,G.sug||0),tgt:G.tgt,up:G.putt?slope():'',tg:G.lie(p)==='fringe'||G.lie(p)==='fair'&&G.toPin(p)<20,say:ph==='rest'?rest?.say:''})};
  const slope=()=>{const d=G.H.pinY-G.H.h(G.cur.x,G.cur.z);return Math.abs(d)<.04?'平的':d>0?`上坡 ${Math.round(d*100)} 公分`:`下坡 ${Math.round(-d*100)} 公分`};
  const push=()=>{const v=view();host.seats.forEach((s,i)=>s?.on&&host.send(i,{...v,me:ph!=='menu'&&!!may(i)}))};
  host.on('join',(i,s)=>{if(G){const p=G.P[i];if(p&&!p.bot&&s.name)p.name=s.name}S.tone(660,{l:.1,v:.1});S.tone(990,{t:.09,l:.16,v:.1});push();ui()});host.on('leave',i=>{if(lu===i)lv=null;push();ui()});
  host.on('msg',(i,m)=>{if(m.t==='left'){left[i]=m.v?1:0;if(ph==='aim'&&G.cur.i===i)turn();return}if(m.t==='go')return go();if(ph!=='aim'||sw||!may(i))return;if(m.t==='turn'){G.turn(m.v*(G.putt?.006:.018));change()}else if(m.t==='club'){G.club(m.v);change()}else if(m.t==='toggle'){G.toggle();change()}else if(m.t==='arm'){lv=0;lt=now()}else if(m.t==='off')lv=null;else if(m.t==='hit'&&m.p>0)swing(cl(+m.p||0,.02,1.12),cl(+m.f||0,-1,1),!!m.touch)});
  host.on('fast',(i,a)=>{if(ph==='aim'&&!sw&&may(i)){lv=cl(a[0],0,1.05);lu=i;lt=now();if(!G.putt||1)pw=0}});
  // 介面
  const ui=()=>{if(!G||ph==='menu')return;const p=G.cur||G.P[0],h=$('#hud');h.dataset.ph=ph;const mine=p.bot?0:host.on4(p.i)?0:1;h.dataset.ctl=mine;$('#hCol').style.background=p.col;$('#hName').textContent=p.name;$('#hStroke').textContent=ph==='fly'||ph==='rest'?`第 ${p.n} 桿`:`第 ${p.n+1} 桿`;const d=Math.hypot(p.x-G.H.pin[0],p.z-G.H.pin[1]);$('#hD').textContent=d<20?d.toFixed(1):Math.round(d);$('#hLie').textContent=G.putt&&ph==='aim'?slope():p.done?'進洞':LIE[G.lie(p)]?.n||'';$('#hW').textContent=Math.hypot(...G.W).toFixed(1);$('#hArrow').style.transform=`rotate(${(Math.atan2(G.W[0],-G.W[1])-G.a)*57.3}deg)`;
    const c=CLUBS[G.c],b=$('#cName');b.textContent=c.n;const s=document.createElement('small');s.textContent=G.putt?`滿力 ${G.reach} 公尺`:`滿力 ${Math.round(G.full||0)} 公尺`;b.append(s);$('#cUp').style.visibility=$('#cDn').style.visibility=G.putt?'hidden':'';$('#bSug').style.left=Math.min(100,(G.sug||0)*100/1.1)+'%';$('#hMap').hidden=false;map()};
  const map=()=>{if(M&&G)M.draw($('#hMap'),{balls:G.P.filter(q=>!q.done||q===G.cur).map(q=>q===G.cur&&ph==='fly'?[G.ball.x,G.ball.z,q.col,1]:[q.x,q.z,q.col,q===G.cur]),aim:ph==='aim'?G.tgt:null})};
  // 觸控與鍵盤
  const mine=()=>ph==='aim'&&!sw&&G.cur&&!G.cur.bot;let dr=null;const sb=$('#cSwing');
  sb.addEventListener('pointerdown',e=>{e.preventDefault();S.wake();if(!mine())return;try{sb.setPointerCapture(e.pointerId)}catch{}dr={x:e.clientX,y:e.clientY,p:0,f:0};sb.classList.add('hold');lv=0;lt=now()+99});
  addEventListener('pointermove',e=>{if(!dr)return;const R=Math.min(190,Math.max(90,innerHeight-dr.y+40)),dy=Math.hypot(Math.max(0,e.clientY-dr.y),Math.max(0,Math.abs(e.clientX-dr.x)-60));dr.p=cl(dy/R,0,1.1);dr.f=cl((e.clientX-dr.x)/120,-1,1);if(Math.abs(dr.f)<.25)dr.f=0;lv=Math.min(1,dr.p);pw=dr.p;$('#cT').textContent=`${Math.round(dr.p*100)}%　放開就打`});
  const end=()=>{if(!dr)return;const d=dr;dr=null;sb.classList.remove('hold');$('#cT').textContent='按住往下拉';lv=null;if(d.p>.04)swing(d.p,d.f*.7,1);else pw=0};addEventListener('pointerup',end);addEventListener('pointercancel',end);
  const rep=(b,f)=>{let t;b.addEventListener('pointerdown',e=>{e.preventDefault();S.wake();if(mine())f();clearInterval(t);t=setInterval(()=>mine()&&f(),100)});for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,()=>clearInterval(t))};const tn=v=>{G.turn(v*(G.putt?.006:.018));change()};rep($('#cL'),()=>tn(-1));rep($('#cR'),()=>tn(1));
  $('#cUp').onclick=()=>mine()&&(G.club(-1),change());$('#cDn').onclick=()=>mine()&&(G.club(1),change());$('#cName').onclick=()=>mine()&&(G.toggle(),change());
  let cx=null;$('#c').addEventListener('pointerdown',e=>{S.wake();if(ph==='tour')T=99;cx=e.clientX});addEventListener('pointermove',e=>{if(cx==null||dr||!mine())return;const d=e.clientX-cx;if(Math.abs(d)>7){tn(d/innerWidth*(G.putt?26:22));cx=e.clientX}});addEventListener('pointerup',()=>cx=null);
  let ch=null;addEventListener('keydown',e=>{if(e.repeat&&e.key===' ')return e.preventDefault();if(e.key===' '||e.key==='Enter'){if(ph==='card'||ph==='end'||ph==='tour'||(ph==='menu'&&e.key==='Enter')){e.preventDefault();return go()}}if(!mine())return;if(e.key===' '){e.preventDefault();ch=now()}else if(e.key==='ArrowLeft')tn(-1);else if(e.key==='ArrowRight')tn(1);else if(e.key==='ArrowUp'){G.club(-1);change()}else if(e.key==='ArrowDown'){G.club(1);change()}});addEventListener('keyup',e=>{if(e.key===' '&&ch){ch=null;lv=null;if(mine()&&pw>.03)swing(pw,(Math.random()-.5)*.3,1)}});
  $('#mSet').onsubmit=e=>{e.preventDefault();start()};$('#kGo').onclick=()=>{S.wake();go()};$('#kEnd').onclick=menu;$('#tMenu').onclick=menu;const snd=()=>$('#tSnd').textContent=S.on?'聲音開':'聲音關';$('#tSnd').onclick=()=>{S.mute(S.on);ls('golf.mute',S.on?'0':'1');snd()};if(ls('golf.mute')==='1')S.on=false;snd();
  addEventListener('resize',()=>{W.size();map()});
  W.load(new Hole(HOLES[2],2));$('#menu').hidden=false;host.start();
  const Qy=new Quality(l=>W.quality(l));let mt=0,fx=0,fz=0,hero=0;window.__g={get ph(){return ph},get G(){return G},swing,W,men,S,go};
  function step(dt){T+=dt;const p=G?.cur;bird-=dt;if(bird<0){S.birds();bird=5+Math.random()*9}
    if(ph==='menu'){const k=(T%46)/46;W.camera({m:'tour',u:k<.5?k*2:2-k*2,x:0,y:0,z:0,a:0,cut:T<.1},dt);fx=W.cp.x;fz=W.cp.z;return}
    if(ph==='tour'){const L=4.6;W.camera({m:'tour',u:cl(T/L,0,1),x:0,y:0,z:0,a:0,cut:T<.05},dt);fx=W.cp.x;fz=W.cp.z;if(T>L+.2){turn()}return}
    const m=men[G.cur?.i??G.P[0].i];
    if(ph==='aim'){ // 手機沒有再傳資料就慢慢回到準備姿勢
      if(ch){const c=((now()-ch)*.8)%2;pw=c<1?c:2-c;lv=pw}if(lv!=null&&now()-lt>1.2&&!ch&&!dr)lv=null;
      if(sw){const s=sw;s.t+=dt;if(s.auto){const A=.55*Math.max(.25,1-s.from/Math.max(.01,s.top)),B=.20;if(s.t<A){const k=s.t/A;u=s.from+(s.top-s.from)*(1-(1-k)**2)}else{const k=(s.t-A)/B;u=s.top*(1-k*k);if(k>=1){u=0;strike()}}}else{u=s.from*(1-s.t/.045);if(s.t>=.045||s.from<.05){u=0;strike()}}}
      else u+=((lv??0)-u)*(1-Math.exp(-dt*(lv==null?7:40)));
      if(ph==='aim'){if(p.bot&&!sw){bt-=dt;if(bt<=0){const b=bot(G,p.lv);swing(b.p,b.f,1)}}const d=G.toPin();W.camera({m:G.putt?'putt':'aim',x:p.x,y:W.y(p.x,p.z),z:p.z,a:G.a,d,slope:cl((G.H.h(...G.tgt)-G.H.h(p.x,p.z))/Math.max(8,d),-.20,.04)*.7,cut},dt);cut=0;W.setBall(p.x,G.H.h(p.x,p.z)+.0214,p.z,0,.01);fx=p.x;fz=p.z}}
    if(ph==='fly'){const b=G.ball,sp=Math.hypot(b.vx,b.vy,b.vz),tk=b.st==='roll'&&b.t>5?1.7:1;acc=Math.min(.1,acc+dt*tk);while(acc>=DT&&(b.st==='air'||b.st==='roll')){b.step(DT,G.putt?[0,0]:G.W,ev);acc-=DT}W.setBall(b.x,b.y,b.z,sp,dt,b.vx,b.vz);W.tracePush(W.ball.position.x,W.ball.position.y,W.ball.position.z);u=Math.max(-1*(G.putt?Math.max(.5,sw.p):.45+.55*sw.p),-T*(G.putt?2.4:3.4));const a=Math.hypot(b.vx,b.vz)>1&&!G.near?Math.atan2(b.vx,-b.vz):G.a;W.camera({m:'fly',x:b.x,y:W.ball.position.y,z:b.z,a,sp,t:T,near:G.near},dt);fx=b.x;fz=b.z;if((mt-=dt)<0){mt=.12;map();const d=Math.hypot(b.x-G.H.pin[0],b.z-G.H.pin[1]);$('#hD').textContent=d<20?d.toFixed(1):Math.round(d)}if(b.st!=='air'&&b.st!=='roll')settle()}
    else if(ph==='rest'&&rest.name&&!rest.out&&T>1.15){const q=m.root.position;if(!hero)cut=1;hero=1;W.camera({m:'hero',x:q.x,y:q.y,z:q.z,a:m.root.rotation.y*-1+Math.PI,side:m.left?1:-1,t:T-1.15,cut},dt);cut=0;fx=q.x;fz=q.z}
    else if(ph==='rest'){const b=G.ball;hero=0;W.camera({m:'rest',x:b.x,y:Math.max(W.y(b.x,b.z),G.H.wl),z:b.z,a:G.a,near:G.near},dt);fx=b.x;fz=b.z;if(!rest.name&&T>(G.near?1.1:1.7))after()}
    if(ph==='rest'&&rest.name&&T>(rest.out?2.6:4.1)){hero=0;after()}
    if(m&&(ph==='aim'||ph==='fly'||ph==='rest')){m.pose(dt,{u:Math.max(-1,u),mode:ph==='rest'&&m.md2||'swing'});if(ph==='aim')m.md2=null}
    if(ph==='aim'||ph==='fly'||ph==='rest')$('#bFill').style.width=Math.min(100,pw*100/1.1)+'%';
    marks.forEach((k,i)=>{const q=G.P.find(q=>q.col===COL[i]),on=q&&q!==G.cur&&!q.done&&!q.tee;k.visible=!!on;if(on){const y=W.y(q.x,q.z),d=Math.hypot(W.cp.x-q.x,W.cp.z-q.z),s=Math.max(.027,d*.0022);k.position.set(q.x,y+s,q.z);k.scale.setScalar(s)}})}
  let lf=now();function loop(){requestAnimationFrame(loop);const n=now(),dt=Math.min(.05,n-lf);lf=n;step(ph==='fly'&&T<.075&&sw?.p>.8&&!G.putt?dt*.28:dt);W.frame(dt,{x:fx,z:fz,cine:!!hero,wind:G?G.W:[2,1],hideMark:ph==='menu'});Qy.tick((n-last)*1000);last=n}loop();
  // 背景分頁時照樣推進，不然手機會卡住
  setInterval(()=>{if(document.hidden&&ph!=='menu'){const n=now();while(n-lf>.016&&lf<n){step(Math.min(.05,n-lf));lf+=.05}lf=n}},250);
}
