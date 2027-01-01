// 螢幕端：選單、牌局流程、電腦、把各家看得到的東西送到手機
import{Host}from'../../common/link.js';
import{pairPanel,hashCode,base,wake}from'../../common/pair.js';
import{Game}from'./game.js';
import{decide}from'./ai.js';
import{WIND,kind}from'./rules.js';
import{tileEl}from'./tiles.js';
import{$,el,btn,ls,WHO,avatar,roundName,Snd,callOf,result}from'./ui.js';
import{Hand}from'./hand.js';
import{rulesSheet}from'./help.js';
const home=()=>{history.replaceState(null,'',base());location.reload()};
const asPad=async()=>{$('#view').remove();$('#load').remove();$('#home').remove();$('#hud').remove();(await import('./pad.js')).startPad({onBack:home})};
const padHash=()=>hashCode()||location.hash==='#pad';
if(padHash())asPad();else screen0().catch(e=>{console.error(e);const s=$('#load span');s.textContent='這個瀏覽器開不了 3D 牌桌，請改用新版的 Safari 或 Chrome';$('#load').hidden=false});
addEventListener('hashchange',()=>padHash()&&location.reload());

async function screen0(){
  const snd=new Snd(),{Table}=await import('./table.js'),T=new Table($('#view'),snd),host=new Host({game:'mj',max:4});wake();if(ls('mj.mute')==='1')snd.on=false;
  const S={mode:ls('mj.mode')||'solo',len:ls('mj.len')||'round',lvl:+(ls('mj.lvl')??1)};let G=null,tms=[],seen=0,busy=0,dl={},idle=[],rdy=new Set(),cd=0,cdT=0,endT=0,skip=null;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;addEventListener('click',()=>skip?.());
  const solo=()=>S.mode==='solo',off=()=>solo()?1:0,hum=i=>solo()&&i===0?!window.__auto:host.on4(i-off())&&i>=off(),people=()=>[0,1,2,3].filter(hum),me=()=>solo()?0:-1;
  const toast=t=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)};
  // ── 選單
  const seg=(id,opts,key,cb)=>{const b=$(id);const dr=()=>[...b.children].forEach((e,i)=>e.setAttribute('aria-pressed',String(opts[i][0]===S[key])));opts.forEach(([v,t])=>b.append(btn(t,()=>{if(cb&&cb(v)===false)return;S[key]=v;ls('mj.'+key,v);snd.click();dr();modeUI()})));dr();return dr};
  const modeUI=()=>{const s=solo();$('#modeP').textContent=s?'朋友可以用手機加入，沒人坐的位子由電腦打。':'每個人用自己的手機看牌、打牌，最多四支。';$('#nmL').hidden=!s;const n=host.seats.filter(x=>x?.on).length;$('#start').textContent=!s&&!n?'看電腦打一場':'開始打牌';pair?.draw()};
  const four=()=>{while(host.seats.length<4)host.seats.push(null);host.max=4},three=()=>{if(host.seats[3]?.on){toast('已經有四支手機，只能把這台當牌桌');return false}host.seats.length=3;host.max=3};
  let pair=null;if(solo())three();
  pair=pairPanel(host,{title:'用手機加入',how:'相機掃描，或在手機開這個網頁按「這台當手機」，輸入代碼',seat:(i,s)=>s?s.name||`玩家 ${i+1+off()}`:'電腦',onPad:()=>{location.hash='#pad'},padText:'這台當手機，輸入別台的代碼'});
  seg('#mode',[['solo','這台直接玩'],['table','這台當牌桌']],'mode',v=>v==='solo'?three():four());seg('#len',[['hand','一局'],['round','一圈'],['full','四圈']],'len');seg('#lvl',[[0,'簡單'],[1,'普通'],[2,'厲害']],'lvl');
  const nm=$('#name');nm.value=ls('sw.name')||'';nm.oninput=()=>ls('sw.name',nm.value.trim());$('#pairH').append(pair);modeUI();
  const sndT=()=>{const t=snd.on?'聲音：開':'聲音：關';$('#snd').textContent=$('#sSnd').textContent=t};sndT();$('#snd').onclick=$('#sSnd').onclick=()=>{const on=!snd.on;snd.mute(!on);ls('mj.mute',on?'0':'1');sndT()};$('#how').onclick=$('#sHow').onclick=rulesSheet;
  $('#start').onclick=()=>begin();const sheet=$('#sheet');$('#menu').onclick=()=>{$('#pairS').append(pair);sheet.showModal()};$('#sX').onclick=()=>sheet.close();sheet.onclick=e=>e.target===sheet&&sheet.close();$('#sQuit').onclick=()=>{sheet.close();quit()};
  // ── 手牌與畫面
  const hand=new Hand($('#tray'),{snd,act:a=>act(0,a)}),P=[0,1,2,3].map(s=>$('.pl.s'+s));
  const inset=jump=>{if(document.body.classList.contains('cine'))return T.frame4({l:0,t:0,r:0,b:0});if(!G){const w=innerWidth,h=innerHeight,m=$('.menu').getBoundingClientRect();T.frame4(w>=900?{l:m.right+10,t:0,r:0,b:$('#pairH').offsetHeight+10}:{l:0,t:0,r:0,b:0},true);return}const tall=innerWidth/innerHeight<1.05,small=innerHeight<520;
    if(!solo())return T.frame4(tall?{l:0,r:0,t:P[2].offsetHeight+54,b:P[0].offsetHeight+16}:{l:P[3].offsetWidth+18,r:P[1].offsetWidth+18,t:6,b:6},jump);
    const row=$('#tray .tr-row').offsetHeight,all=$('#tray').offsetHeight;T.frame4(tall?{l:0,r:0,t:P[2].offsetTop+P[2].offsetHeight+2,b:all+4}:{l:small?P[3].offsetWidth+10:0,r:small?P[1].offsetWidth+10:0,t:small?2:44,b:small?row+34:all+2},jump)};
  addEventListener('resize',()=>{T.size();inset(true)});
  const plates=v=>{P.forEach((e,s)=>{const i=s,p=v.p[i],on=v.turn===i&&v.ph!=='end';e.hidden=solo()&&s===0;e.classList.toggle('on',on);const n=el('div','pn');n.append(el('b','',p.nm),el('span','',`${WIND[p.w]}　${p.sc}`));const kids=[avatar(i),n];if(i===v.dealer)kids.push(el('em','','莊'));if(!hum(i)&&(people().length>1||!solo())||solo()&&i&&!hum(i)&&p.nm!==WHO[i])kids.push(el('small','','電腦'));
      if(v.last?.i===i&&v.ph!=='end'&&p.r.includes(v.last.id)){const t=tileEl(kind(v.last.id));t.classList.add('pl-last');kids.push(t)}e.replaceChildren(...kids)})};
  const names=()=>{for(let i=0;i<4;i++){const s=host.seats[i-off()];G.P[i].name=i===0&&solo()?nm.value.trim()||'你':i>=off()&&s?s.name||`玩家 ${i+1}`:WHO[i]}};
  const vw=i=>{const v=G.view(i);if(i>0&&solo()&&!nm.value.trim())v.p[0].nm='房主';return v};
  const limit=i=>{if(people().length<2||G.ph==='end')return 0;const k=`${G.no}:${G.out}:${G.ph}:${i}`;dl[k]??=performance.now()+Math.max(0,busy-performance.now())+(idle[i]?6e3:G.ph==='turn'?45e3:20e3);return dl[k]};
  function push(){if(!G)return;const H=[0,1,2,3].map(hum),now=performance.now();for(const i of people())if(!(solo()&&i===0)){const v=vw(i);if(v.me.o&&people().length>1)v.lim=Math.ceil((limit(i)-now)/1e3);host.send(i-off(),{v,hum:H})}
    const v=vw(solo()?0:-1),d=T.show(v,0,!solo());if(d)busy=now+d;plates(v);$('#info').textContent=`${roundName(v)}　剩 ${v.left} 張`;if(solo()){if(v.me.o&&people().length>1)v.lim=Math.ceil((limit(0)-now)/1e3);hand.update(v,d?d-1700:0)}
    for(const e of v.ev){if(e.s<=seen)continue;seen=e.s;if(e.k==='deal'||e.k==='draw'||e.k==='discard')continue;if(e.k==='flower'){snd.flower();continue}const t=callOf(e);shout(t,e.i);if(e.k==='win'){if(!calm)document.body.classList.add('cine');snd.hu(e.i===me());snd.say(t)}else snd.call(t)}
    if(solo()&&v.me.o&&!push.w)snd.turn();push.w=solo()&&!!v.me.o;inset()}
  const shout=(t,i)=>{const c=$('#call'),hu=/胡|自摸/.test(t),[x,y]=i===undefined?[innerWidth/2,innerHeight/2]:hu?[innerWidth/2,innerHeight*.3]:T.spot(i);c.className=hu?'hu':'';c.textContent=t;c.style.left=Math.max(70,Math.min(innerWidth-70,x))+'px';c.style.top=Math.max(60,Math.min(innerHeight-90,y))+'px';c.hidden=true;void c.offsetWidth;c.hidden=false;clearTimeout(shout.t);shout.t=setTimeout(()=>c.hidden=true,1150)};
  // ── 流程
  function begin(){four();if(solo())host.seats.length=3;host.free();G=new Game({names:['','','',''],len:S.len});window.__mj.G=G;names();seen=0;dl={};idle=[];rdy.clear();T.enter();host.locked=true;host.late=true;document.body.className='play'+(solo()?' solo':' board');$('#home').hidden=true;$('#hud').hidden=false;$('#tray').hidden=!solo();$('#over').hidden=true;snd.room(true);G.deal();push();inset(true);step()}
  function quit(){tms.forEach(clearTimeout);clearInterval(cdT);clearTimeout(endT);skip=null;snd.room(false);G=null;window.__mj.G=null;host.free();document.body.className='menu0';$('#home').hidden=false;$('#hud').hidden=$('#over').hidden=true;$('#pairH').append(pair);modeUI();lobby();T.show0();inset()}
  const lobby=()=>{const n=host.seats.filter(s=>s?.on).length+off();host.all({lob:{n,off:off()}})};
  function act(i,a){if(!G)return;if(a.a==='next'){if(G.ph==='end'&&a.no===G.no&&!G.over){rdy.add(i);ready()}return}idle[i]=false;const o=G.options(i);if(!o||o.pass&&a.l!==undefined&&a.l!==G.last?.id||!G.act(i,a)){if(i||!solo())push();return}push();step()}
  function step(){tms.forEach(clearTimeout);tms=[];if(!G)return;if(G.ph==='end')return ended();const now=performance.now(),w0=Math.max(0,busy-now),fast=window.__fast;
    for(const i of G.waiting()){const go=()=>{if(G&&G.act(i,decide(G.view(i),S.lvl))){push();step()}};if(!hum(i))tms.push(setTimeout(go,fast?fast:w0+(G.ph==='turn'?620+Math.random()*420:420)));else{const t=limit(i);if(t)tms.push(setTimeout(()=>{idle[i]=true;go()},Math.max(300,t-now)))}}}
  function ended(){rdy.clear();clearInterval(cdT);clearTimeout(endT);skip=null;const multi=people().filter(i=>!(solo()&&i===0)).length>0;cd=multi&&!G.over?25:0;if(window.__skip&&!G.over){endT=setTimeout(next,60);return}
    // 胡牌先看完運鏡再出結算，點一下可以跳過
    const win=G.end.type==='win',t0=performance.now(),open=()=>{skip=null;clearTimeout(endT);if(G?.ph!=='end')return;showEnd();if(cd)cdT=setInterval(()=>{cd--;host.all({cd});$('#over').firstChild?.cd(cd);if(cd<=0)next()},1000)};endT=setTimeout(open,win?calm?1300:3900:900);if(win)skip=()=>performance.now()-t0>900&&open()}
  const showEnd=()=>{const v=vw(solo()?0:-1),wait=solo()&&rdy.has(0),b=result(v,{me:me(),host:true,wait,snd,onNext:()=>{if(G.over)begin();else if(solo()){rdy.add(0);ready()}else next()}});if(G.over)b.querySelector('footer').prepend(btn('回選單',quit));b.cd(cd);$('#over').replaceChildren(b);$('#over').hidden=false};
  function ready(){if(people().every(i=>rdy.has(i))||!people().length)next();else if(!$('#over').hidden)showEnd()}
  function next(){clearInterval(cdT);clearTimeout(endT);if(!G||!G.nextHand())return;dl={};rdy.clear();skip=null;$('#over').hidden=true;document.body.classList.remove('cine');names();push();step()}
  // ── 手機
  host.on('join',(i,s)=>{snd.tone(880,{l:.2,v:.08});if(G){names();toast(`${s.name||'有人'} 坐下來了`);push();step()}else{modeUI();lobby()}});
  host.on('leave',i=>{if(G){const n=G.P[i+off()]?.name;toast(`${n} 離線了，電腦先幫忙打`);push();if(G.ph==='end')ready();else step()}else{modeUI();lobby()}});
  host.on('name',()=>{if(G){names();push()}});host.on('msg',(i,m)=>act(i+off(),m||{}));
  document.addEventListener('visibilitychange',()=>{T.dirty=4});
  window.__mj={T,host,hand,S,act,begin,quit,next,push,showEnd,G:null};
  await T.init();T.show0();$('#home').hidden=false;document.body.className='menu0';$('#load').hidden=true;inset();document.fonts.ready.then(()=>{T.ck='';if(T.v)T.console(T.v)});
  requestAnimationFrame(function f(t){requestAnimationFrame(f);T.tick(performance.now())});host.start().catch(()=>host.emit('status','error'))}
