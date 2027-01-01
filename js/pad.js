// 手機端：整支手機就是球拍。先定位，之後姿態一直傳給平板，揮拍由 swing.js 判斷
export const WHY={tilt:'手機放平，上緣不要朝上或朝下',edge:'把手機立起來，螢幕朝旁邊',move:'拿穩，先不要動',hold:'很好，拿穩'};const WK=['','tilt','edge','move','hold'];export const whyOf=c=>WK[c]||'tilt';
import{PeerPad,RoomPad,cleanCode}from'./net.js';import{Swing}from'./swing.js';import{SHOT}from'./match.js';
const $=i=>document.getElementById(i),R=Math.PI/180;
const sv=(k,v)=>{try{if(v===undefined)return localStorage.getItem('tt.'+k);localStorage.setItem('tt.'+k,v)}catch{return null}};
export function startPad(room,code,back,snd){
  const tx=room?new RoomPad(room):new PeerPad(),S={live:false,motion:false,slot:0,cd:null,last:null,cn:0};let C='',retry=0;
  $('pad').hidden=false;$('home').hidden=true;document.body.classList.remove('boot');$('padC').value=code||'';
  if(room){$('padC').placeholder='可留空';$('padP').textContent='另一台用同一個帳號開著這一頁，就會自動配對。朋友的螢幕請輸入代碼'}
  const pkt=f=>{if(!S.live)return;const s=S.last||{seq:0,p:0,v:[0,0,0],fin:1,t:0},q=sw.q,t=performance.now();const a=new Float32Array(20);a.set([1,q[0],q[1],q[2],q[3],s.seq,s.seq?Math.min(5000,t-s.t):5000,s.p,s.v[0],s.v[1],s.v[2],s.fin,s.tap?1:0,0,0,S.motion?1:0,sw.ok?(sw.fh>0?1:sw.fh<0?2:3):-(Math.max(1,WK.indexOf(sw.why))+Math.min(.99,sw.cal)),S.cid||0,s.up??9,s.pk||0]);tx.send(a,f)};
  const sw=new Swing((s,mid)=>{S.last={...s,v:[...s.v]};if(!mid)pkt(true)});window.__pad={S,sw,tx};
  const got=()=>{if(!S.motion){S.motion=true;no(false);tip()}};
  // 收不到感應（例如在 Claude App 裡）時，教怎麼換到瀏覽器
  let nT=0;const no=v=>{$('pNo').hidden=!v},base=document.querySelector('meta[name=public-url]')?.content||location.href.split('#')[0];$('pTp').onclick=()=>{S.tp=1;no(false)};$('pCp').onclick=async()=>{const u=base+'#pad-'+(C||tx.sc||'');try{await navigator.clipboard.writeText(u);$('pCp').textContent='複製好了，去瀏覽器貼上'}catch{$('pCp').textContent=u}};
  const tip=()=>{$('pL').textContent=S.live?(S.motion?'握緊手機，看著螢幕，往螢幕的方向揮':(room?'點左邊打左邊，點右邊打右邊':'沒有偵測到動作感應，可以點螢幕擊球')):''};
  const now=()=>performance.now();
  // 定位畫面：拿好、拿穩一下就完成
  let cs='',cn=null;const cal=()=>{const v=S.live&&S.motion&&!sw.ok;if(cn!==v){cn=v;$('pCal').hidden=!v;if(!v&&S.motion&&S.live){navigator.vibrate?.([30,40,30]);flash('定位好了','win');pkt(true)}}if(v){const t=WHY[sw.why]||WHY.tilt;if(t!==cs)$('pCs').textContent=cs=t;$('pCb').style.width=sw.cal*100+'%'}else{const t=!S.motion?'':sw.fh>0?'正拍':sw.fh<0?'反拍':'';if($('pSd').textContent!==t){$('pSd').textContent=t;$('pSd').className=sw.fh<0?'b':''}}};
  const recal=()=>{sw.reset();cs='';cal();pkt(true)};$('pCf').onclick=()=>{sw.force();cal()};
  const ori=e=>{if(e.beta==null||e.gamma==null)return;got();S.to=now();sw.k=[.75,1,1.4][K];sw.ori(e.alpha||0,e.beta,e.gamma,now());if(sw.ok&&sw.lost){recal();tx.btn('lost',1)}cal();pkt()};
  const v3=a=>a&&a.x!=null?[a.x,a.y||0,a.z||0]:null,mot=e=>{const r=e.rotationRate;S.tm=now();sw.motion(v3(e.acceleration),v3(e.accelerationIncludingGravity),r&&r.alpha!=null?Math.hypot(r.alpha||0,r.beta||0,r.gamma||0)*R:null,now())};
  setInterval(()=>{if(!S.motion||now()-(S.to||0)>60)pkt()},50);
  let K=+(sv('sens')??1);if(!(K>=0&&K<3))K=1;const ks=()=>$('pK').textContent='力道：'+['重揮','適中','輕揮'][K];ks();$('pK').onclick=()=>{K=(K+1)%3;sv('sens',K);ks()};
  let H=sv('hand')==='-1'?-1:1;const hs=()=>$('pH').textContent=H>0?'右手':'左手';hs();sw.hand=H;$('pH').onclick=()=>{H=-H;sw.hand=H;sv('hand',H);hs();tx.btn('hand',H);recal()};
  $('pC').onclick=()=>{navigator.vibrate?.(15);if(S.motion)recal();else tip()};$('padX').onclick=()=>{tx.close();back()};
  // 沒有感應器時點螢幕也能擊球；左右位置決定方向
  $('pFace').addEventListener('pointerdown',e=>{if(S.motion||!S.live)return;const x=(e.clientX/innerWidth-.5)*2;S.last={seq:++sw.seq,t:now(),p:.35,v:[x*2,.5,2],fin:1,tap:1};pkt(true)});
  let fT;const flash=(t,c='')=>{$('pMsg').textContent=t;$('pFace').className=c;clearTimeout(fT);fT=setTimeout(()=>{$('pFace').className='';fT=setTimeout(()=>$('pMsg').textContent=S.idle||'',c==='hit'?650:0)},c?420:1100)};
  const E={1:[()=>{},'hit',p=>[Math.round(18+p*30)]],2:['沒打到','miss',()=>0],3:['得分','win',()=>[40,50,40]],4:['失分','lose',()=>[90]],5:['換你發球，揮拍就發','srv',()=>[25]]};
  tx.on('st',a=>{if(a[10]&&a[10]!==S.cid){S.cid=a[10];recal()}$('pS0').textContent=a[2]|0;$('pS1').textContent=a[3]|0;$('pTurn').className=a[6]?'me':'op';S.idle=a[6]&&a[7]?'換你發球，揮拍就發':'';if(!$('pFace').className&&S.idle!==$('pMsg').textContent&&now()-(S.ft||0)>1200)$('pMsg').textContent=S.idle;
    if(a[4]!==S.ev){const f=S.ev!==undefined;S.ev=a[4];const e=E[a[5]];if(f&&e){S.ft=now();if(a[5]===1){snd.paddle(a[8]||.4);const k=SHOT[a[9]|0]||SHOT[0];if([2,3,4,5,7,8,9].includes(a[9]|0))snd.brush();flash(k[0],'hit')}else flash(e[0],e[1]);const v=e[2](a[8]||0);if(v)navigator.vibrate?.(v)}}});
  const slot=i=>{S.slot=i;$('pad').dataset.s=i;$('pWho').textContent=i?'2P':'1P'};tx.on('slot',slot);
  const live=v=>{S.live=v;$('padW').hidden=!v;$('padF').hidden=v};
  tx.on('state',(s,m)=>{$('padGo').disabled=false;if(s==='on'){retry=0;slot(m||0);live(true);tip();clearTimeout(nT);nT=setTimeout(()=>{if(!S.motion&&!S.tp)no(true)},1800);setTimeout(()=>tx.btn('hand',H),120)}else if(s==='off'){$('pL').textContent='螢幕斷線了，重新連線中';if(!room&&retry++<20)setTimeout(()=>tx.connect(C),1200)}else{if(S.live&&!room&&retry++<20){setTimeout(()=>tx.connect(C),1500);return}live(false);$('padE').textContent=m}});
  document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(S.live)e.preventDefault()},{passive:false});
  const off=!room&&!!window.claude?.use;const permP=room?window.claude.use('permissions').catch(()=>null):null;
  $('padF').onsubmit=async e=>{e.preventDefault();C=cleanCode($('padC').value);if(!room&&C.length<5){$('padE').textContent='代碼是 5 個英文或數字';return}if(off){$('padE').textContent='這個帳號還不能配對。只有作者和受邀的帳號可以：請登入跟螢幕那台一樣的帳號，或請分享的人在分享選單邀請你';return}$('padE').textContent='連線中';$('padGo').disabled=true;
    // 這些都必須在點擊當下呼叫
    let ok=true;if(room){try{await(await permP)?.request?.(['motion'])}catch{}}
    const D=window.DeviceOrientationEvent,M=window.DeviceMotionEvent,rq=[D,M].filter(x=>x?.requestPermission).map(x=>x.requestPermission().catch(()=>'denied'));
    if(!room&&/Android/i.test(navigator.userAgent))document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('portrait')).catch(()=>{});
    if(rq.length)ok=(await Promise.all(rq)).includes('granted');
    if(ok&&!S.li){S.li=1;addEventListener('deviceorientation',ori);addEventListener('devicemotion',mot)}
    navigator.wakeLock?.request('screen').catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')navigator.wakeLock?.request('screen').catch(()=>{})});tx.connect(C)};
  return tx}
