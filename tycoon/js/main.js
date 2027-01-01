// 螢幕端：選單、跑規則、電腦、把事件一個一個演出來、跟手機同步
import{Board}from'./board.js';
import{Game,rank,worth,owned,shares}from'./engine.js';
import{decide,bidNext,miniScore}from'./ai.js';
import{CELLS,GROUPS,CARDS,FATES,TOKENS,KINDS,LENGTHS,LEVELS,RULE,ROLES,OPTS,MODES,CASHES,EVENTS,MINIS,STOCKS,money}from'./data.js';
import{el,btn,tk,ic,roleFace,applyEv,evText,askView,deed,cellCol,inkOn,cellName,bigCard,fateCard,sheetView,sheetTitle,bidPad,landWorth,chart,awardList,tip}from'./ui.js';
import{MiniPanel,Race,limit,INTRO}from'./mini.js';
import{Host}from'../../common/link.js';
import{pairPanel,wake,coarse}from'../../common/pair.js';
import{Snd}from'./sound.js';
const $=document.getElementById('app'),qs=new URLSearchParams(location.search),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}},ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{return null}};
const snd=new Snd(),host=new Host({game:'ty',max:4});wake();
const cfg=Object.assign({len:1,fast:0,wait:30,snd:2,mode:1,opt:null,cash:10000},JSON.parse(ls('ty.cfg')||'{}')),keep=()=>ls('ty.cfg',JSON.stringify(cfg));
let B;try{B=new Board(document.getElementById('cv'))}catch(e){console.error(e);$.append(el('p','fatal','這台的瀏覽器畫不出 3D 畫面。請更新瀏覽器，或換一台試試'));throw e}
// ── 狀態。G：規則，D：畫面上看得到的狀態，ctl：誰在控制（ai／here／pad）
let G=null,D=null,M=null,sh=null,rl=[null,null,null,null],ctl=['here','ai','ai','ai'],away=[0,0,0,0],left=0,total=0,paused=false,log=[],idle=[0,0,0,0];
// busy：正在演動畫。跟著每一局走，離開再開新的一局才不會互相卡住
const S=()=>G.S,eff=p=>away[p]?'ai':ctl[p]==='pad'?host.on4(p)?'pad':'ai':ctl[p],clone=o=>JSON.parse(JSON.stringify(o));
const speed=p=>(cfg.fast?1.7:1)*(p!=null&&eff(p)==='ai'?1.45:1)*(globalThis.__fx||1);
// ── 版面
const hud=el('div','hud'),ps=el('div','ps'),top=el('div','top'),rd=el('p','round'),act=el('div','act'),say=el('p','say'),pop=el('div','pop'),fl=el('div','fls'),info=el('div','info'),arena=el('div','arw'),drawer=el('section','drawer'),evb=el('div','evb'),menu=el('main','menu'),over=el('section','over'),pau=el('section','pau');
say.setAttribute('role','status');for(const e of[hud,act,pop,info,over,pau,arena,drawer,evb])e.hidden=true;
const gear=btn('ico',()=>pause(true),'選單');top.append(rd,gear);hud.append(ps,top,evb,say);$.append(fl,hud,act,info,arena,drawer,pop,menu,over,pau);
const opts=()=>({...(cfg.opt||MODES[cfg.mode].o),cash:cfg.cash});
function seatName(i){return host.seats[i]?.on?host.seats[i].name||TOKENS[i].n:null}
// ── 選單
const pair=pairPanel(host,{title:'用手機加入',how:'掃描後，手機就是你的控制器。朋友在別的地方也可以加入',onPad:()=>{location.hash='pad';location.reload()},padText:'這台當手機控制器'});
const rows=el('div','seats'),lens=el('div','seg'),startB=btn('go',()=>start(),'開始'),resB=btn('alt',()=>resume(),'接著上一局');
function cyc(i){const ph=k=>!!host.seats[k]?.on;if(ph(i))return;const o=['here','ai','off'],later=[0,1,2,3].some(k=>k>i&&ph(k));let k=(o.indexOf(ctl[i])+1)%3;if(o[k]==='off'&&(i<2||later))k=0;ctl[i]=o[k];
  // 座位要連續：這個不玩，後面的也不玩；這個要玩，前面空的用電腦補
  for(let j=0;j<4;j++){if(o[k]==='off'&&j>i)ctl[j]='off';if(o[k]!=='off'&&j<i&&ctl[j]==='off')ctl[j]='ai'}snd.tap();drawMenu()}
const pick=el('div','rpick');pick.hidden=true;
function setRole(i,r){const j=rl.indexOf(r);if(r!=null&&j>=0&&j!==i)rl[j]=rl[i];rl[i]=r;drawMenu()}
// 選角色。i：哪一個座位
function pickRole(i){snd.tap();const s=seatName(i)||TOKENS[i].n;pick.replaceChildren(el('div','rp-h',el('b','',`${s}的角色`),btn('ico',()=>{pick.hidden=true},'關閉')),el('div','rlist',btn(rl[i]==null?'on':'',()=>{pick.hidden=true;setRole(i,null)},roleFace(-1),el('span','row-t',el('b','','隨機'),el('small','','開始時抽一個'))),...ROLES.map((r,k)=>btn(rl[i]===k?'on':'',()=>{pick.hidden=true;snd.good();setRole(i,k)},roleFace(k),el('span','row-t',el('b','',r.n),el('small','',r.d))))));pick.hidden=false}
const segOf=(L,on,f)=>L.map((o,i)=>{const b=btn(on(i)?'on':'',()=>{snd.tap();f(i);keep();drawMenu()},el('b','',o.n),o.d&&el('small','',o.d));b.setAttribute('aria-pressed',on(i));return b});
const modes=el('div','seg'),cashes=el('div','seg cash'),togs=el('div','togs');
function drawMenu(){const L=[0,1,2,3],O=opts();rows.replaceChildren(...L.map(i=>{const s=seatName(i),c=s?'pad':ctl[i]==='pad'?'ai':ctl[i],t=s?'手機':c==='here'?'這台玩':c==='ai'?'電腦':'不玩',b=btn('seat '+c,()=>cyc(i),tk(i),el('span','row-t',el('b','',s||TOKENS[i].n),el('small','',t)));b.setAttribute('aria-label',`${s||TOKENS[i].n}：${t}，點一下換`);const w=el('div','seatw',b);if(O.role&&c!=='off'){const r=rl[i],k=btn('rolb',()=>pickRole(i),roleFace(r??-1),el('small','',r==null?'隨機':ROLES[r].n));k.setAttribute('aria-label',`角色：${r==null?'隨機':ROLES[r].n}，點一下換`);w.append(k)}return w}));
  lens.replaceChildren(...segOf(LENGTHS,i=>cfg.len===i,i=>cfg.len=i));modes.replaceChildren(...segOf(MODES,i=>!cfg.opt&&cfg.mode===i,i=>{cfg.mode=i;cfg.opt=null}));cashes.replaceChildren(...segOf(CASHES.map(v=>({n:money(v)})),i=>cfg.cash===CASHES[i],i=>cfg.cash=CASHES[i]));
  togs.replaceChildren(...OPTS.map(([k,n])=>{const b=btn('tog'+(O[k]?' on':''),()=>{snd.tap();const o={...opts(),[k]:O[k]?0:1};delete o.cash;const m=MODES.findIndex(m=>OPTS.every(([x])=>!!m.o[x]===!!o[x]));cfg.opt=m>=0?null:o;if(m>=0)cfg.mode=m;keep();drawMenu()},el('b','',n),el('i','sw'));b.setAttribute('role','switch');b.setAttribute('aria-checked',!!O[k]);return b}));
  const sv=load();resB.hidden=!sv;if(sv)resB.textContent=`接著上一局（第 ${sv.S.r} 回合）`;lobby()}
const plan=()=>[0,1,2,3].map(i=>seatName(i)?'pad':ctl[i]==='pad'?'ai':ctl[i]);
function lobby(){const c=plan();host.seats.forEach((s,i)=>s?.on&&host.send(i,{k:'lobby',me:i,rows:c.map((x,j)=>({n:seatName(j)||TOKENS[j].n,c:x,r:rl[j]})),len:cfg.len,mode:cfg.opt?-1:cfg.mode,role:opts().role}))}
function openMenu(){B.cancel();dropM();closeSheet();fl.replaceChildren();G=null;D=null;host.locked=host.late=false;host.free();pair.draw();for(const e of[hud,act,pop,info,over,pau])e.hidden=true;menu.hidden=false;snd.play=false;B.weather?.(null);B.time?.(1,1);B.view('menu');B.hideDice();shift();drawMenu()}
menu.append(el('div','sheet',el('h1','','旋風大亨'),el('p','lead','環島一圈，買地、蓋房子、收過路費'),el('h2','','誰要玩？點一下可以換'),rows,el('h2','','怎麼玩'),modes,el('details','opt',el('summary','','自己挑功能、改本錢'),togs,el('h2','','每人本錢'),cashes),el('h2','','玩多久'),lens,el('div','stick',startB,resB),el('details','',el('summary','','規則'),el('ul','',...['輪到你就擲骰子，走到沒人的地可以買，不買就給大家拍賣','別人走到你的地，要付你過路費','同一個顏色全部買下，過路費加倍','每次輪到你可以蓋一級房子，蓋到第四級變地標','「機會」送卡片，「卡片店」賣卡片，擲骰子前可以用一張','「比一比」是大家一起玩的小遊戲，贏的拿錢或卡片','每隔幾回合會有全場事件，例如颱風、連假、停電','錢不夠就賣房子或抵押，都不夠就出局','時間到，總資產最多的人贏'].map(t=>el('li','',t)))),el('a','more-g','其他遊戲')),pair,pick);menu.querySelector('.more-g').href='../';
// ── 鏡頭讓開介面
function shift(){const w=innerWidth,h=innerHeight;if(!menu.hidden){const s=menu.querySelector('.sheet').getBoundingClientRect();B.off=w>h?[-(s.right)/w/2*.96,0]:[0,0];B.zoom=w>h?1.18:1;return}if(!over.hidden){B.off=w>h?[-.03,0]:[0,0];B.zoom=w>h?1.06:.66;return}const a=act.hidden?0:act.offsetHeight,t=hud.hidden?0:hud.offsetHeight;B.zoom=1;B.off=[0,cl((a-t)/2/h,-.1,.2)]}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));addEventListener('resize',()=>{fitHud();shift()});
// ── 開始
function names(c){let a=0;const ai=c.map((x,i)=>x==='ai'?i:-1).filter(i=>i>=0),off=Math.random()*3|0;return c.map((x,i)=>x==='ai'?KINDS[(ai.indexOf(i)+off)%3].n+(ai.indexOf(i)>=3?'二':''):seatName(i)||TOKENS[i].n)}
function start(o={}){const c=o.ctl||plan(),used=c.map((x,i)=>x==='off'?-1:i).filter(i=>i>=0);if(used.length<2)return;
  // 座位一定是連續的：中間有「不玩」就用電腦補上，後面的直接拿掉
  const n=used.at(-1)+1,cc=c.slice(0,n).map(x=>x==='off'?'ai':x);ctl=[...cc,...Array(4-n).fill('off')];const nm=names(cc),kd=nm.map((x,i)=>cc[i]==='ai'?KINDS.findIndex(k=>x.startsWith(k.n)):2);G=new Game({names:nm,kinds:kd,rounds:LENGTHS[cfg.len].r,opt:opts(),roles:dealRoles(n)});begin();B.ip=B.intro();G.start();pump()}
function dealRoles(n){const r=rl.slice(0,n),free=ROLES.map((_,i)=>i).filter(i=>!r.includes(i));return r.map(x=>x??free.splice(Math.random()*free.length|0,1)[0])}
function begin(){B.cancel();dropM();closeSheet();pop.hidden=true;fl.replaceChildren();away=[0,0,0,0];idle=[0,0,0,0];log=[];host.locked=host.late=true;menu.hidden=over.hidden=pick.hidden=true;hud.hidden=false;paused=false;D=clone(G.S);delete D.ask;B.sync(D);B.time?.(D.r,1);B.weather?.(D.evt);snd.play=true;hudBuild();shift();B.view('all')}
const save=()=>{if(G&&!S().over)ss('ty.save',JSON.stringify({S:G.S,ctl}));else ss('ty.save',null)},load=()=>{try{const v=JSON.parse(ss('ty.save')||'null');return v?.S?.ask&&v.S.v===2&&!v.S.over?v:null}catch{return null}};
function resume(){const v=load();if(!v)return;G=new Game({S:v.S});ctl=v.ctl;for(let i=0;i<4;i++)if(ctl[i]==='pad'&&!host.seats[i])ctl[i]='pad';begin();pump()}
// ── 上方的玩家欄
let cards=[];
function hudBuild(){cards=D.P.map((p,i)=>{const m=el('b','pm'),s=el('small','ps-s'),n=el('span','pn',p.n),t=tk(i),b=btn('p',()=>showPlayer(i),t,el('span','row-t',n,m),s);if(D.opt.role)t.append(roleFace(p.ro));b.style.setProperty('--c',TOKENS[i].c);b.classList.toggle('dk',i===1);b.v=p.c;b.m=m;b.s=s;b.n=n;return b});ps.replaceChildren(...cards);hudDraw(true)}
function hudDraw(now){if(!D)return;const o=rank(D);D.P.forEach((p,i)=>{const b=cards[i];b.classList.toggle('on',D.t===i&&!D.over);b.classList.toggle('bust',p.bust);b.n.textContent=p.n;const e=eff(i);b.s.textContent=p.bust?'出局':`${owned(D,i).length} 地・${p.cards.length} 卡`;b.classList.toggle('off',ctl[i]==='pad'&&e==='ai');if(ctl[i]==='pad'&&e==='ai'&&!p.bust)b.s.textContent='電腦代打';if(now){b.v=p.c;b.m.textContent=money(p.c)}});const L=D.R;rd.textContent=L?`${D.r}／${L} 回合`:`第 ${D.r} 回合`;rd.classList.toggle('hot',!!D.fin);const E=D.evt&&EVENTS[D.evt.e];evb.hidden=!E;if(E){evb.style.background=E.c;evb.style.setProperty('--bk',E.c);evb.replaceChildren(ic(D.evt.e),el('span','',el('b','',E.n+(D.evt.g!=null?'・'+GROUPS[D.evt.g].n:'')),el('small','',`${E.s}，剩 ${D.evt.left} 回合`)))}fitHud()}
function fitHud(){document.documentElement.style.setProperty('--hud',hud.hidden?'0px':ps.offsetHeight+'px')}
setInterval(()=>{if(!D||hud.hidden)return;D.P.forEach((p,i)=>{const b=cards[i];if(!b||b.v===p.c)return;const d=p.c-b.v;b.v=Math.abs(d)<12?p.c:b.v+Math.round(d*.28);b.m.textContent=money(b.v)})},40);
function showPlayer(i){if(!D)return;const L=owned(D,i),b=el('div','deed wide',el('div','deed-h',el('b','',D.P[i].n),el('span','','總資產 '+money(worth(D,i)))));b.firstChild.style.background=TOKENS[i].c;b.firstChild.style.color=i===1?'#143a40':'#fff';if(D.opt.role){const r=ROLES[D.P[i].ro];b.append(el('p','rl',roleFace(D.P[i].ro),el('span','',el('b','',r.n),'　'+r.d)))}if(D.stk&&shares(D,i))b.append(el('p','','股票：'+D.P[i].s.map((n,k)=>n?`${STOCKS[k].n} ${n} 張`:'').filter(Boolean).join('、')));b.append(L.length?el('div','lands',...L.map(c=>{const s=el('span','',CELLS[c].n+(D.L[c].m?'（抵押）':D.L[c].l?' '+LEVELS[D.L[c].l]:''));s.style.borderColor=cellCol(c);return s})):el('p','','還沒有地'));openInfo(b)}
let infT;function openInfo(b){info.replaceChildren(b);info.hidden=false;clearTimeout(infT);infT=setTimeout(()=>closeInfo(),5000)}function closeInfo(){info.hidden=true;B.mark(null)}info.onclick=closeInfo;
document.getElementById('cv').addEventListener('click',e=>{if(!D||!menu.hidden||!over.hidden)return;if(!info.hidden){closeInfo();return}const c=B.pick(e.clientX,e.clientY);if(c>=0){B.mark(c);openInfo(deed(D,c))}});
// ── 事件播放
let sayT;function tell(t,p){if(!t)return;say.textContent=t;say.style.setProperty('--c',p!=null&&p>=0?TOKENS[p].c:'#143a40');say.classList.remove('in');void say.offsetWidth;say.classList.add('in');log.push(t);if(log.length>30)log.shift()}
function float(pos,t,good){const[x,y]=B.xy(pos);if(x<-40||x>innerWidth+40||y<-40||y>innerHeight+40)return;const e=el('b','fl '+(good?'g':'r'),t);e.style.left=cl(x,70,innerWidth-70)+'px';e.style.top=cl(y,90,innerHeight-40)+'px';fl.append(e);setTimeout(()=>e.remove(),1500)}
// 翻牌：先看到卡背，再翻到正面
async function flip(card,ms,cap){const f=el('div','fl3',el('span','fl3-b',ic('card')),card);f.firstChild.style.setProperty('--bk','#e2402e');pop.className='pop flip';pop.style.background='none';pop.replaceChildren(cap?el('p','fl3-c',cap):'',f);pop.hidden=false;await B.wait(ms);pop.hidden=true}
async function popup(a,b,col,ink,ms,cls=''){pop.className='pop '+cls;pop.replaceChildren(el('b','',a),b?el('span','',b):'');pop.style.background=col;pop.style.color=ink;pop.hidden=false;pop.getAnimations().forEach(x=>{x.cancel();x.play()});await B.wait(ms);pop.hidden=true}
const V3=(p,y)=>{const v=B.tp(p);v.y+=y;return v};
async function play(e){const p=e.p,n=p!=null?D.P[p].n:'';const t=evText(D,e);
  switch(e.k){
    case'turn':B.fast=speed(p);B.hideDice();hudDraw();B.time?.(D.r+p/D.P.length);B.view('follow',p);if(eff(p)!=='ai')snd.turn();tell(`輪到${n}`,p);await B.wait(eff(p)==='ai'?260:200);break;
    case'roll':say.classList.remove('in');await B.roll(p,e.d,v=>snd.die(v));tell(t,p);snd.good();await popup(e.d.reduce((a,b)=>a+b,0),e.d[0]===e.d[1]?'同點':'',TOKENS[p].c,p===1?'#143a40':'#fff',520,'num');break;
    case'move':B.hideDice();let k=0;await B.hop(p,e.path,()=>snd.step(k++));await B.wait(90);break;
    case'fly':B.hideDice();snd.whoosh?.(.6);await B.fly(p,e.c);break;
    case'swap':tell(t,p);snd.whoosh?.(.8);await B.swap(p,e.x,e.a,e.b);break;
    case'pay':{const h=e.why;hudDraw();if(h==='買地'||h==='蓋房子'||h==='贖回'){float(V3(e.a,.6),'−'+money(e.n),0);snd.pay(e.n);break}if(['得標','買卡片','買股票'].includes(h)){float(V3(e.a,.6),'−'+money(e.n),0);snd.pay(e.n);break}if(h==='賣股票'){float(V3(e.b,.6),'+'+money(e.n),1);snd.coin(e.n);break}if(h==='清算'){snd.pay(900);await B.wait(140);break}
      const A=e.a>=0?B.tp(e.a):e.a===-2?B.plot(27):V3(e.b,4),C=e.b>=0?(e.why==='過路費'&&e.c!=null?B.plot(e.c):B.tp(e.b)):e.b===-2?V3(e.a,4):V3(e.a,4);tell(t,e.b>=0?e.b:e.a);if(e.b>=0&&e.a<0)B.view('follow',e.b);else if(e.a>=0)B.view('follow',e.a);if(h==='賣房子'||h==='抵押'){float(V3(e.b,.6),'+'+money(e.n),1);snd.coin(e.n);await B.wait(160);break}
      if(e.a>=0){float(V3(e.a,.6),'−'+money(e.n),0);snd.pay(e.n)}const c=B.coins(A,C,e.n);if(e.b>=0&&!(e.a>=0))float(V3(e.b,.6),'+'+money(e.n),1);setTimeout(()=>snd.coin(e.n),420/B.fast);if(e.a>=0&&e.n>=500)B.emote?.(e.a,'sad',e.n);if(e.b>=0&&e.n>=500)B.emote?.(e.b,'happy',e.n);if(h==='過路費'&&e.n>=3000){snd.crash();B.drama?.(e.a,e.n);await popup('−'+money(e.n),`${D.P[e.a].n}付給${D.P[e.b].n}`,TOKENS[e.b].c,e.b===1?'#143a40':'#fff',e.n>=8000?1500:1150,'big');B.calm?.()}else await B.wait(650);B.setPot(D.pot);break}
    case'buy':B.paint(D);hudDraw();tell(t,p);snd.buy();await B.buy(e.c,p);if(e.full){snd.win();B.emote?.(p,'happy',9e3);await popup(`湊齊${GROUPS[CELLS[e.c].g].n}`,'過路費加倍',cellCol(e.c),inkOn(e.c),1100)}else await B.wait(180);break;
    case'full2':B.paint(D);snd.win();B.emote?.(p,'happy',9e3);await popup(`湊齊${GROUPS[CELLS[e.c].g].n}`,'過路費加倍',cellCol(e.c),inkOn(e.c),1100);break;
    case'build':tell(t,p);snd.hammer(e.l===4);await B.build(e.c,e.l,p);B.paint(D);await B.wait(e.l===4?700:180);break;
    case'raze':tell(t,p);snd.crash();await B.raze(e.c,e.l,D.L[e.c].o);B.paint(D);await B.wait(250);break;
    case'sell':B.setHouse(e.c,e.l,D.L[e.c].o);B.paint(D);break;case'mort':case'redeem':B.paint(D);tell(t,p);await B.wait(200);break;
    case'take':B.paint(D);tell(t,p);snd.buy();B.setHouse(e.c,D.L[e.c].l,p);await B.buy(e.c,p);hudDraw();await B.wait(250);break;
    case'card':{hudDraw();snd.card();tell(t,p);if(e.why==='star'||e.why==='shop'&&eff(p)!=='ai'){await B.wait(260);break}await flip(bigCard(e.c),eff(p)==='ai'?1050:1900);break}
    case'use':{hudDraw();snd.card();tell(t,p);await flip(bigCard(e.c),1250,`${n}用卡片`);break}
    case'fate':{const F=FATES[e.i],bad=(F.m||0)<0||(F.each||0)<0||F.fix>0||F.land||F.x==='storm'||F.to===18||F.go<0;bad?snd.bad():snd.good();tell(t,p);B.emote?.(p,bad?'sad':'happy',0);await flip(fateCard(e.i),eff(p)==='ai'?1350:2100);break}
    case'block':tell(t,p);B.view('cell',e.c);snd.step(4);B.block(e.c,true);await B.wait(650);break;
    case'hit':tell(t,p);snd.horn();B.block(e.c,false);B.puff(B.tp(p).x,.6,B.tp(p).z,10);await B.wait(500);break;
    case'spa':tell(t,p);snd.steam();B.puff(B.tp(p).x,.7,B.tp(p).z,16);await B.wait(700);break;
    case'jam':tell(t,p);snd.horn();await B.wait(800);break;case'wait':tell(t,p);snd.horn();await B.wait(650);break;
    case'fair':tell(e.n?`${n}拿走廟會獎金`:'廟會獎金是空的',p);if(e.n){snd.win();B.confetti(B.tp(p).x,1,B.tp(p).z,60)}await B.wait(400);break;
    case'bust':hudDraw();snd.bad();await popup(`${n}破產出局`,e.to>=0?`剩下的錢給${D.P[e.to].n}`:'','#143a40','#fff',1600);{const m=B.tok[p];await B.tween(500,t=>{m.scale.setScalar(Math.max(.001,1-t));m.rotation.y+=.3})}B.sync(D,false);B.tok[p].visible=false;hudDraw();break;
    case'final':snd.win();B.paint(D);hudDraw();await popup(`最後 ${RULE.last} 回合`,'過路費全部加倍','#dd3a28','#fff',1700);break;
    case'inflate':snd.bad();B.paint(D);await popup('物價上漲',`過路費變 ${e.x} 倍`,'#dd3a28','#fff',1300);break;
    case'round':hudDraw();break;case'half':tell(t,p);await B.wait(400);break;
    case'speed':case'again':case'poor':case'full':tell(t,p);await B.wait(600);break;
    case'skip':case'free':tell(t,p);await B.wait(260);break;
    case'mini':tell(t,p);snd.win();B.view('cell',e.p!=null?D.P[p].pos:11);await popup('比一比',MINIS[e.g].n,'#0f8f72','#fff',1000);break;
    case'score':{const R=M?.race||new Race(D,{g:e.g,who:e.ord});if(!M)arena.replaceChildren(R.el);arena.hidden=false;R.result(D,e);snd.win();for(const i of e.ord)B.emote?.(i,i===e.ord[0]?'happy':'sad',0);await B.wait(M?.quick?1700:3000);dropM();break}
    case'bidon':tell(t);snd.turn();B.view('cell',e.c);B.mark(e.c);await popup('拍賣',`${CELLS[e.c].n}，${money(e.v)} 起`,cellCol(e.c),inkOn(e.c),900);break;
    case'sold':tell(t,p);snd.hammer(false);B.mark(null);M?.sold?.(D,e);await B.wait(M?1000:300);dropM();break;case'nobid':tell(t);B.mark(null);dropM();await B.wait(500);break;
    case'shop':tell(t,p);snd.good();await B.wait(450);break;case'bag':case'broke':tell(t,p);await B.wait(650);break;
    case'guard':hudDraw();tell(t,p);snd.good();await flip(bigCard('shield'),1300,`${n}有保險`);break;case'steal':hudDraw();tell(t,p);snd.whoosh?.(.6);await B.wait(700);break;
    case'offer':tell(t,p);snd.card();await B.wait(300);break;
    case'deal':B.sync(D,false);hudDraw();tell(t,p);if(e.ok){snd.buy();const nm=(o,c)=>[...o.l.map(x=>CELLS[x].n),...o.k.map(k=>CARDS[k].n),o.c?money(o.c):''].filter(Boolean).join('、');await popup('成交',`${n}拿到${nm(e.w)}。${D.P[e.x].n}拿到${nm(e.g)}`,'#0f8f72','#fff',1900)}else{snd.bad();await B.wait(600)}break;
    case'evt':{const E=EVENTS[e.e];hudDraw();B.paint(D);tell(t);B.weather?.(e.left?{e:e.e,g:e.g}:null,e);snd.event?.(e.e);B.view('all');await popup(E.n,(e.g!=null?GROUPS[e.g].n+'的過路費加倍':E.d)+(e.left?`，${e.left} 回合`:''),E.c,'#fff',2200,'ev');break}
    case'evend':hudDraw();B.paint(D);B.weather?.(null);tell(t);break;case'stk':hudDraw();break;case'price':break}}
async function pump(){const me=G;if(me.busy)return;me.busy=true;act.hidden=true;act.replaceChildren();if(!sh)drawer.hidden=true;shift();
  try{if(B.ip){const q=B.ip;B.ip=null;await q;if(G!==me)return}for(;;){const E=G.take();if(!E.length)break;for(const e of E){applyEv(D,e);if(e.k!=='over')host.all({k:'e',e});await play(e);if(G!==me)return}}}catch(x){console.error(x)}
  me.busy=false;if(G!==me)return;D=clone(G.S);B.sync(D,false);hudDraw();save();if(S().over)finish();else present()}
// ── 等人決定
function sendAll(){for(let i=0;i<4;i++)sendView(i)}
function sendView(i){if(!host.on4(i)||!G)return;host.send(i,{k:'s',me:i,S:G?.busy?{...D,ask:null}:G.S,ctl:ctl.map((c,j)=>c==='off'?'off':eff(j)),away:!!away[i],left:Math.ceil(M?M.left??0:left),wait:M?M.total||0:total,mt:M?M.t*1000:0,log:log.slice(-6),rounds:S().R})}
function present(){if(G?.busy||!G||S().over)return;if(G.E.length){pump();return}const q=S().ask;if(q.who){act.hidden=true;closeSheet();total=0;if(M?.id!==q.id)q.k==='mini'?miniOn(q):bidOn(q);shift();sendAll();return}
  const p=q.p,w=eff(p);left=total=w==='ai'||!cfg.wait?0:sh?Math.max(cfg.wait,60):q.k==='roll'?Math.min(cfg.wait,20):cfg.wait;B.fast=speed(p);act.replaceChildren();
  if(!['roll','jam'].includes(q.k))B.view('follow',p);
  if(w==='ai'){act.hidden=true;shift();sendAll();const id=q.id,g=G;B.wait(q.k==='roll'?160:330).then(()=>{if(G===g&&!G?.busy&&S().ask?.id===id&&eff(p)==='ai')doAct(p,decide(S()))});return}
  const bar=el('i','bar');if(w==='here')act.append(askView(S(),q,A=>{snd.tap();doAct(p,A)},{sheet:k=>openSheet(p,k)}));
  else{const t={roll:'搖手機擲骰子',jam:'塞車中，要不要付錢',buy:'要不要買？',pass:'要不要用卡？',build:'要不要蓋房子？',debt:'正在湊錢',shop:'在逛卡片店',deal:'要不要交換？',fate:'正在挑命運',pick:'正在挑卡片',prize:'正在選獎品'}[q.k];act.append(el('div','ask wait',el('h2','',S().P[p].n),el('p','ask-s',t),btn('ghost',()=>doAct(p,q.k==='roll'?{a:'roll'}:decide(S())),'幫忙按')))}
  act.style.setProperty('--c',TOKENS[p].c);act.append(bar);act.hidden=false;act.classList.toggle('small',w!=='here');if(sh)drawSheet();shift();sendAll()}
setInterval(()=>{if(!total||G?.busy||paused||!G||act.hidden||document.hidden)return;left-=.2;const b=act.querySelector('.bar');if(sh&&sh.p!==S().ask?.p)closeSheet();if(b)b.style.transform=`scaleX(${Math.max(0,left/total)})`;if(left<=0){total=0;const q=S().ask,p=q.p;if(++idle[p]>=2){away[p]=1;tell(`${S().P[p].n}沒有動作，電腦先代打`,p)}doAct(p,q.k==='roll'?{a:'roll'}:decide(S()))}},200);
function doAct(p,A){if(G?.busy||paused||!G||S().over)return false;if(A?.a!=='stk')closeSheet();if(!G.act(p,A)){if(!S().ask.who)present();return false}total=0;pump();return true}
// ── 卡片、交換、股票的大面板（在螢幕上玩的人用）
function openSheet(p,k){sh={p,k};left=total=cfg.wait?Math.max(cfg.wait,60):0;snd.tap();drawSheet()}
function drawSheet(){const q=S().ask;if(G.busy||q?.p!==sh.p||q.k!=='roll'||eff(sh.p)!=='here')return closeSheet();const v=sheetView(sh.k,S(),sh.p,A=>{snd.tap();doAct(sh?.p??q.p,A)},true,ctl.map((c,j)=>c==='off'?'off':eff(j)));drawer.replaceChildren(el('div','sheet dr d-'+sh.k,el('div','rp-h',el('b','',sheetTitle[sh.k]),btn('ico',()=>{snd.tap();closeSheet()},'關閉')),v));drawer.style.setProperty('--c',TOKENS[sh.p].c);drawer.hidden=false}
function closeSheet(){sh=null;drawer.hidden=true;drawer.replaceChildren()}
drawer.addEventListener('click',e=>{if(e.target===drawer)closeSheet()});
// ── 大家一起來的：小遊戲和拍賣。M：現在進行中的那一個
function dropM(){if(!M)return;for(const p of Object.values(M.pan||{}))p.kill?.();M=null;arena.hidden=true;arena.replaceChildren()}
function miniOn(q){dropM();const W=q.who,here=W.filter(i=>eff(i)==='here'),quick=W.every(i=>eff(i)==='ai'),g=q.g,T=MINIS[g].t,I=INTRO/1000,race=new Race(S(),q);M={id:q.id,k:'mini',q,race,quick,t:0,ai:{},pan:{},lp:{},max:quick?3:limit(g)};const m=M;
  m.bot=i=>{const v=miniScore(g);m.ai[i]={v,at:Math.max(m.t+.4,quick?1.3+Math.random()*.8:g==='ten'?I+v:g==='box'?I+1.5+Math.random()*4:I+T-.15)}};for(const i of W){if(q.sc[i]!=null){race.done(i,q.sc[i]);continue}const w=eff(i);if(w==='ai')m.bot(i);else if(w==='here'){const p=m.pan[i]=new MiniPanel(g,{seed:q.seed,small:here.length>1,snd,motion:false,onProg:v=>race.prog(i,v),onDone:v=>miniEnd(m,i,v)});race.pn.append(el('div','ar-one',here.length>1||S().P.length>1?el('p','ar-w',tk(i),S().P[i].n):null,p.el));if(g==='shake')race.ds.textContent=MINIS[g].b;p.start()}}
  race.pn.classList.add('n'+here.length);if(quick)race.el.classList.add('quick');arena.replaceChildren(race.el);arena.hidden=false;if(m.q.who.every(i=>q.sc[i]!=null))pump()}
function miniEnd(m,i,v){if(M!==m||m.q.sc[i]!=null||S().ask?.id!==m.id)return;const show=m.q.g==='ten'?0:v;if(!G.act(i,{a:'mini',v}))return;m.race.done(i,show);if(S().ask?.id!==m.id)setTimeout(()=>{if(M===m)pump()},m.quick?250:650)}
function bidOn(q){dropM();const quick=q.who.every(i=>eff(i)==='ai'),C=CELLS[q.c],pr=el('b','bd-v','—'),wh=el('p','bd-w','還沒有人出價'),bar=el('i','bar'),L=el('ol','bd-l'),pads=el('div','ar-p'),here=q.who.filter(i=>eff(i)==='here'),hd=el('div','bd-h',el('b','',C.n),el('span','',C.g!=null?GROUPS[C.g].n:'車站'));hd.style.background=cellCol(q.c);hd.style.color=inkOn(q.c);const m=M={id:q.id,k:'bid',q,quick,t:0,nx:quick?.3:1.1,left:quick?1.6:9,total:quick?1.6:9,pan:{},v:0};
  const t=here.length?tip('bid',q.id):null;for(const i of here){const b=bidPad(i,A=>doBid(m,i,A));m.pan[i]=b;pads.append(el('div','ar-one bd',here.length>1?el('p','ar-w',tk(i),S().P[i].n):null,b))}
  m.up=()=>{const q=m.q;pr.textContent=q.top<0?money(q.min)+' 起':money(q.cur);pr.classList.remove('hit');void pr.offsetWidth;if(q.top>=0)pr.classList.add('hit');wh.replaceChildren(...(q.top<0?['還沒有人出價']:[tk(q.top),`${S().P[q.top].n}出價最高`]));L.replaceChildren(...q.who.map(i=>{const e=el('li',q.top===i?'top':q.out.includes(i)?'out':'',tk(i),el('span','',q.top===i?'最高':q.out.includes(i)?'不買':'考慮中'));return e}));for(const i in m.pan)m.pan[i].up(S(),q)};
  m.sold=(D,e)=>{m.box.classList.add('sold');wh.replaceChildren(tk(e.p),`${D.P[e.p].n}得標`);pads.replaceChildren();m.left=m.total=0;bar.hidden=true};m.bar=bar;m.box=el('div','ar-b bdb',hd,el('p','ar-d',landWorth(S(),q.c)),pr,wh,L,t,pads,bar);arena.replaceChildren(el('section','arena bid'+(quick?' quick':''),m.box));arena.hidden=false;m.up()}
function doBid(m,i,A){if(M!==m||G.busy||S().ask?.id!==m.id||!G.act(i,A))return false;if(S().ask?.id!==m.id){if(A.a==='bid'){m.up()}pump();return true}if(A.a==='bid'){snd.coin(600);m.left=Math.max(m.left,m.quick?.9:5.5);m.total=Math.max(m.total,m.left)}m.up();host.all({k:'q',q:m.q,left:m.left,wait:m.total});return true}
setInterval(()=>{const m=M;if(!m||paused||!G||G.busy||document.hidden||S().ask?.id!==m.id)return;const dt=.1*(m.quick&&globalThis.__fx||1);m.t+=dt;
  if(m.k==='mini'){for(const i in m.ai){const a=m.ai[i];if(a.d)continue;const I=m.quick?.4:INTRO/1000,T=m.quick?1.4:MINIS[m.q.g].t,z=cl((m.t-I)/T,0,1);if(z>0)m.race.prog(+i,['ten','box'].includes(m.q.g)?0:Math.floor(a.v*z**1.05));if(m.t>=a.at){a.d=1;miniEnd(m,+i,a.v)}}
    if(M===m&&m.t>m.max)for(const i of m.q.who)if(m.q.sc[i]==null)miniEnd(m,i,m.lp[i]??(m.q.g==='ten'?20:m.q.g==='box'?Math.random()*5|0:0));return}
  m.left-=dt;m.nx-=dt;m.bar.style.transform=`scaleX(${cl(m.left/m.total,0,1)})`;if(m.nx<=0){m.nx=m.quick?.22:.75+Math.random()*1.1;const L=m.q.who.filter(i=>eff(i)==='ai'&&i!==m.q.top&&!m.q.out.includes(i)),i=L[Math.random()*L.length|0];if(i!=null){const b=bidNext(S(),i);if(b)doBid(m,i,b)}}
  if(M===m&&m.left<=0&&S().ask?.id===m.id){G.hammer();pump()}},100);
// 有人點畫面就當作回來了
addEventListener('pointerdown',()=>{let c=0;ctl.forEach((x,i)=>{if(x==='here'){idle[i]=0;if(away[i]){away[i]=0;c=1}}});if(c&&G&&!G?.busy)present()});
// ── 結算
function finish(){save();const o=S().over,w=o[0];act.hidden=hud.hidden=true;closeInfo();dropM();closeSheet();sendAll();B.fast=1;B.weather(null);B.time(8);B.view('hero',w);snd.win();B.emote(w,'happy',9e9);const t=B.tp(w);B.confetti(t.x,1.4,t.z,120);B.sky.works(9,t.x*.8,t.z*.8-1.5);clearInterval(finish.t);finish.t=setInterval(()=>{if(!G||over.hidden||document.hidden)return;B.emote(w,'happy',9e9);B.sky.works(5,(Math.random()-.5)*9,(Math.random()-.5)*5)},3000);popup('恭喜',S().P[w].n+'贏了',TOKENS[w].c,w===1?'#143a40':'#fff',2300);const g=G;clearTimeout(finish.s);finish.s=setTimeout(()=>{if(G!==g||!S().over)return;pop.hidden=true;B.view('menu');over.hidden=false;shift();B.sky.works(6,0,-1)},2700);
  const row=(i,k)=>{const P=S().P[i],L=owned(S(),i),v=worth(S(),i);const e=el('li',k?'':'first',el('b','rk',k+1),tk(i),el('span','row-t',el('b','',P.n),el('small','',P.bust?'破產':`現金 ${money(P.c)}`,P.bust?null:el('span','ld',`，地產 ${money(v-P.c)}`))),el('b','pm',P.bust?'出局':money(v)));e.style.setProperty('--c',TOKENS[i].c);return e};
  const wd=innerWidth>760,port=innerHeight>innerWidth;over.replaceChildren(el('div','sheet res',el('div','re-a',el('h1','',S().P[w].n+'贏了'),el('ol','',...o.map(row)),el('div','btns',btn('go',()=>again(),'再玩一局'),btn('alt',()=>openMenu(),'回選單'))),el('div','re-b',chart(S(),port?440:wd?560:460,port?250:wd?280:230),awardList(S()))));over.hidden=true;shift()}
function again(){const n=S().P.length;over.hidden=true;ss('ty.save',null);start({ctl:[...Array(4)].map((_,i)=>i>=n?'off':host.on4(i)?'pad':ctl[i]==='pad'?'ai':ctl[i])})}
// ── 暫停與設定
function pause(v){paused=B.paused=v;pau.hidden=!v;for(const p of Object.values(M?.pan||{}))p.hold?.(v);if(!v)return;const seg=(t,L,g,s)=>{const d=el('div','seg');const r=()=>d.replaceChildren(...L.map(([n,x])=>{const b=btn(g()===x?'on':'',()=>{s(x);keep();r()},el('b','',n));b.setAttribute('aria-pressed',g()===x);return b}));r();return el('div','set',el('h2','',t),d)};
  pau.replaceChildren(el('div','sheet',el('h1','','暫停'),btn('go',()=>pause(false),'繼續'),seg('速度',[['正常',0],['快',1]],()=>cfg.fast,x=>{cfg.fast=x;if(D)B.fast=speed(D.t)}),seg('沒動作多久，電腦代打',[['15 秒',15],['30 秒',30],['60 秒',60],['不代打',0]],()=>cfg.wait,x=>cfg.wait=x),seg('聲音',[['全開',2],['只有音效',1],['關',0]],()=>cfg.snd,x=>{cfg.snd=x;sound()}),pairBox(),btn('ghost',()=>{pause(false);save();openMenu()},'離開這一局')))}
const pairBox=()=>el('p','ask-s',host.code?`手機加入代碼 ${host.code}。斷線的人重新打開手機網頁就會接上`:'');
function sound(){snd.bgm=cfg.snd===2;const on=cfg.snd>0;if(snd.on!==on)snd.mute(!on)}
addEventListener('keydown',e=>{if(e.key==='Escape'&&G&&over.hidden)pause(!paused);else if((e.key===' '||e.key==='Enter')&&document.activeElement===document.body){act.querySelector('.go')?.click();e.preventDefault()}});
// ── 手機
host.on('join',(i,s)=>{if(!G){drawMenu();snd.good();return}if(i<G.S.P.length){away[i]=idle[i]=0;if(ctl[i]!=='pad')ctl[i]='pad';const nm=s.name||TOKENS[i].n;G.S.P[i].n=D.P[i].n=nm;tell(`${nm}的手機連上了`,i);hudDraw()}sendView(i);if(!G?.busy&&!S().over&&S().ask?.p===i)present()});
host.on('leave',i=>{if(M?.k==='mini'&&M.q.who.includes(i)&&M.q.sc[i]==null&&!M.ai[i])M.bot(i);if(!G){drawMenu();return}if(i<G.S.P.length){tell(`${D.P[i].n}斷線，電腦先代打`,i);hudDraw();if(!G?.busy&&!S().over&&S().ask?.p===i)present()}});
host.on('name',(i,s)=>{if(!G){drawMenu();return}if(i<G.S.P.length){G.S.P[i].n=D.P[i].n=s.name;hudDraw();sendAll()}});
host.on('msg',(i,m)=>{if(!m)return;if(m.k==='go'&&!G){start();return}if(m.k==='again'&&G&&S().over){again();return}if(m.k==='len'&&!G&&LENGTHS[m.v]){cfg.len=m.v;drawMenu();return}if(m.k==='mode'&&!G&&MODES[m.v]){cfg.mode=m.v;cfg.opt=null;keep();drawMenu();return}if(m.k==='role'&&!G&&(m.v===null||ROLES[m.v])){setRole(i,m.v);return}if(!G)return;idle[i]=0;
  if(m.k==='away'){away[i]=m.v?1:0;hudDraw();sendView(i);if(!G?.busy&&!S().over&&S().ask.p===i)present();return}
  if(m.k==='think'){if(S().ask?.p===i&&S().ask.k==='roll'&&total){left=total=Math.max(total,60);sendView(i)}return}
  if(m.k==='act'&&M&&S().ask?.id===m.id&&m.A&&typeof m.A==='object'){if(M.k==='mini'&&m.A.a==='mini'){const v=+m.A.v;delete M.ai[i];miniEnd(M,i,Number.isFinite(v)?v:0)}else if(M.k==='bid')doBid(M,i,m.A);return}
  if(m.k==='act'&&!S().over){if(S().ask?.id===m.id&&ctl[i]==='pad'&&m.A&&typeof m.A==='object'){away[i]=0;if(!doAct(i,m.A))sendView(i)}else sendView(i)}});
host.on('fast',(i,a)=>{if(a[0]===2&&M?.k==='mini'&&M.q.sc[i]==null){const v=cl(a[1]|0,0,200);M.lp[i]=v;M.race.prog(i,v);return}if(a[0]===1&&G&&!G?.busy&&!paused&&S().ask?.p===i&&S().ask.k==='roll'){B.shake(i,cl(a[1],.3,1.2));if(Math.random()<.5)snd.die(.25)}});
host.on('ready',()=>lobby());
sound();B.fonts();openMenu();host.start().catch(()=>{});requestAnimationFrame(()=>shift());document.fonts.ready.then(()=>shift());
Object.assign(globalThis,{__ty:{B,host,cfg,get M(){return M},opts,get G(){return G},get D(){return D},get busy(){return!!G?.busy},get ctl(){return ctl},start,setCtl:c=>{ctl=c;drawMenu()},present,pump,pause,finish,sync(){D=clone(G.S);B.sync(D);hudBuild()}}});
