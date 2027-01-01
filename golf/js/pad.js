// 手機端：當球桿用。上面看資訊，按住下面的大按鈕揮桿
import{Pad,cleanCode}from'../../common/link.js';import{padForm,wake,askMotion}from'../../common/pair.js';
import{HOLES,Hole}from'./course.js';import{CLUBS,LIE}from'./phys.js';import{Map2}from'./map.js';import{Club}from'./club.js';import{GolfSound}from'./sound.js';import{toQ}from'../../js/swing.js';
const $=q=>document.querySelector(q),now=()=>performance.now()/1000;
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
export function startPad(onBack){
  document.body.classList.add('pad');const S=new GolfSound();wake();const pad=window.pad=new Pad({game:'golf'}),root=$('#pad');root.hidden=false;
  const form=padForm(pad,{title:'旋風高爾夫',needMotion:true,lines:['手機就是球桿，握緊，旁邊留空間','按住大按鈕，往後拉，再揮出去'],onBack,onLive:()=>{$('#pUI').hidden=false},onLost:()=>{}});$('#pForm').append(form);form.addEventListener('submit',()=>S.wake());pad.on('fail',()=>$('#pUI').hidden=true);
  let st=null,H=null,M=null,key='',club=new Club(),q=null,g=null,got=false,armed=false,hitAt=0,prac=false;club.force=ls('golf.force')||'mid';
  const ang=()=>(screen.orientation?.angle??window.orientation??0);
  const feed=()=>{const r=club.feed(now(),q,g);if(club.on){pad.fast(new Float32Array([club.ang/Math.max(1.6,club.top),club.down?1:0,club.ang]))}if(r)fire(r)};
  addEventListener('deviceorientation',e=>{if(e.beta==null)return;got=true;q=toQ(e.alpha||0,e.beta,e.gamma);feed()});
  addEventListener('devicemotion',e=>{const r=e.rotationRate;if(r&&r.alpha!=null)g=Math.hypot(r.alpha,r.beta||0,r.gamma||0)});
  const btn=$('#pSwing'),tx=$('#pSwingT');
  function fire(r){armed=false;hitAt=now();btn.classList.remove('hold');const k=st?CLUBS[st.c].k:'iron';S.swing(r.p);S.strike(k,r.p);navigator.vibrate?.(k==='putt'?18:[28,20,40]);pad.send({t:'hit',p:+r.p.toFixed(3),f:+r.f.toFixed(3)});meter(r.p);tx.textContent=`力道 ${Math.round(r.p*100)}%`}
  const meter=p=>{$('#pFill').style.width=Math.min(100,p*100/1.1)+'%'};
  // 沒有動作感應：往下拉決定力道，左右決定曲球，放開就打
  let ty=0,tx0=0,tp=0,tf=0;
  btn.addEventListener('pointerdown',e=>{e.preventDefault();S.wake();try{btn.setPointerCapture(e.pointerId)}catch{}if(!st?.me||st.ph!=='aim')return;armed=true;btn.classList.add('hold');ty=e.clientY;tx0=e.clientX;tp=0;if(got){club.arm(now(),!!st.putt);tx.textContent=st.putt?'輕輕往後，再推出去':'往後拉，再揮出去'}else tx.textContent='往下拉';pad.send({t:'arm'})});
  btn.addEventListener('pointermove',e=>{if(!armed||got)return;tp=Math.max(0,Math.min(1.1,(e.clientY-ty)/Math.min(260,innerHeight*.34)));tf=Math.max(-1,Math.min(1,(e.clientX-tx0)/130));meter(tp);tx.textContent=tp>.03?`放開就打 ${Math.round(tp*100)}%`:'往下拉';pad.fast(new Float32Array([Math.min(1,tp),0,tp]))});
  const up=()=>{btn.classList.remove('hold');if(!armed)return;armed=false;if(got){const r=club.release();if(r)return fire(r);pad.send({t:'off'});label()}else if(tp>.04){const r={p:tp,f:Math.abs(tf)<.18?0:tf*.8};pad.send({t:'hit',touch:1,...r});tx.textContent=`力道 ${Math.round(tp*100)}%`}else{pad.send({t:'off'});label()}};
  btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('contextmenu',e=>e.preventDefault());
  const label=()=>{if(armed||!st)return;tx.textContent=st.ph==='aim'&&st.me?(got?'按住揮桿':'按住往下拉'):st.ph==='fly'?'':st.cur?`輪到 ${st.cur}`:''};
  // 長按可以連續轉方向
  const hold=(b,f)=>{let t;const s=e=>{e.preventDefault();S.wake();f();clearInterval(t);t=setInterval(f,110)},x=()=>clearInterval(t);b.addEventListener('pointerdown',s);for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,x)};
  hold($('#pL'),()=>pad.send({t:'turn',v:-1}));hold($('#pR'),()=>pad.send({t:'turn',v:1}));
  for(const[id,m]of[['#pUp',{t:'club',v:-1}],['#pDn',{t:'club',v:1}],['#pClubN',{t:'toggle'}]])$(id).addEventListener('click',()=>{S.wake();pad.send(m)});
  $('#pForce').value=club.force;$('#pForce').addEventListener('change',e=>{club.force=e.target.value;ls('golf.force',e.target.value)});$('#pLeft').checked=ls('golf.left')==='1';$('#pLeft').addEventListener('change',e=>{ls('golf.left',e.target.checked?'1':'0');pad.send({t:'left',v:e.target.checked})});
  $('#pSet').addEventListener('click',()=>$('#pOpt').toggleAttribute('hidden'));$('#pGo').addEventListener('click',()=>{S.wake();pad.send({t:'go'})});
  pad.on('on',()=>pad.send({t:'left',v:ls('golf.left')==='1'}));
  pad.on('msg',m=>{if(m.t!=='st')return;const was=st;st=m;const aim=m.ph==='aim';if(m.h!=null&&key!==m.h){key=m.h;H=new Hole(HOLES[m.h],m.h);M=new Map2(H)}
    $('#pad').dataset.me=m.me?1:0;$('#pad').dataset.ph=m.ph;$('#pad').dataset.putt=m.putt?1:0;
    if(m.ph==='menu'||m.ph==='card'||m.ph==='end'){$('#pHead').textContent=m.ph==='menu'?'連上了':m.ph==='card'?'這一洞結束':'全部打完';$('#pInfo').textContent=m.ph==='menu'?'按下面開始，或在螢幕上選':'';$('#pGo').textContent=m.ph==='menu'?'開始':m.ph==='card'?'下一洞':'再玩一次';card(m)}
    else{const d=HOLES[m.h];$('#pHead').textContent=m.me?m.putt?'輪到你推桿':'輪到你':`${m.cur} 打`;$('#pInfo').textContent=`第 ${m.hn} 洞　標準桿 ${d.par}　第 ${m.n+1} 桿`}
    if(aim||m.ph==='fly'||m.ph==='rest'){$('#pDist').textContent=m.d<20?m.d.toFixed(1):Math.round(m.d);$('#pLie').textContent=LIE[m.lie]?.n||'';$('#pWind').textContent=m.putt?m.up:`風 ${m.wv.toFixed(1)}`;$('#pArrow').style.transform=`rotate(${m.wa}deg)`;$('#pArrow').toggleAttribute('hidden',!!m.putt);$('#pClubN').textContent=CLUBS[m.c].n;$('#pClubD').textContent=m.putt?`滿力 ${m.reach} 公尺`:`滿力 ${Math.round(m.full)} 公尺`;$('#pSug').style.left=Math.min(100,m.s*100/1.1)+'%';$('#pSugT').textContent=`建議 ${Math.round(m.s*100)}%`}
    if(aim&&m.me&&!(was?.ph==='aim'&&was.me)){navigator.vibrate?.(40);S.tone(880,{l:.12,v:.10});meter(0)}
    if(m.ph==='rest'||m.ph==='fly')$('#pHead').textContent=m.say||(m.me?'':`${m.cur} 打`);
    $('#pClubN').classList.toggle('sw',!!m.tg);if(now()-hitAt>1.2||aim)label();draw()});
  const card=m=>{const t=$('#pCard');t.replaceChildren(...(m.P||[]).map(p=>{const r=document.createElement('li');r.append(Object.assign(document.createElement('i'),{style:`background:${p.col}`}),Object.assign(document.createElement('b'),{textContent:p.name}),Object.assign(document.createElement('span'),{textContent:p.tot}));return r}))};
  const draw=()=>{if(M&&st?.P&&!$('#pMap').hidden)M.draw($('#pMap'),{balls:st.P.filter(p=>!p.done).map(p=>[p.x,p.z,p.col,p.cur]),aim:st.ph==='aim'?st.tgt:null,line:st.line})};
  addEventListener('resize',draw);if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe($('#pMap'));window.__club=club;window.__pst=()=>st}
