// 配對面板（螢幕端）與連線表單（手機端）。外觀用 CSS 變數換色，見 pair.css
import{script,cleanCode}from'./link.js';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
export const base=()=>location.href.split('#')[0];
export const hashCode=()=>{const m=location.hash.match(/^#pad-([A-Za-z0-9]{5})$/);return m?m[1].toUpperCase():''};
export const coarse=()=>matchMedia('(pointer:coarse)').matches;
// LINE、FB、IG 的內建瀏覽器常讀不到動作感應
export const inApp=()=>/\b(Line|FBAN|FBAV|FB_IAB|Instagram|MicroMessenger|Threads)\b/i.test(navigator.userAgent);
export function wake(){let l;const f=()=>{if(document.visibilityState==='visible'&&(!l||l.released))navigator.wakeLock?.request('screen').then(x=>l=x).catch(()=>{})};addEventListener('pointerdown',f);document.addEventListener('visibilitychange',f)}
// 一定要在點擊當下呼叫。回傳有沒有拿到權限（沒有感應器的裝置也會回 true）
export async function askMotion(){const r=[window.DeviceOrientationEvent,window.DeviceMotionEvent].filter(x=>x?.requestPermission).map(x=>x.requestPermission().catch(()=>'denied'));return r.length?(await Promise.all(r)).includes('granted'):true}
// 螢幕端面板。seat(i,s) 回傳這個位子要顯示的文字；onPad：按「這台當控制器」
export function pairPanel(host,{title='用手機加入',how='用手機相機掃描',seat=(i,s)=>s?s.name||`${i+1}P`:'空位',onPad,padText='這台當手把'}={}){
  const box=el('aside','pair'),qr=el('div','pair-qr'),t=el('div','pair-t'),code=el('p','pair-code','·····'),st=el('p','pair-st'),L=el('ol','pair-seats');st.setAttribute('role','status');qr.setAttribute('aria-label','配對 QR code');
  t.append(el('h2','',title),el('p','pair-how',how),code);box.append(qr,t,L,st);if(onPad){const b=el('button','pair-pad',padText);b.type='button';b.onclick=onPad;box.append(b)}
  const draw=()=>{L.replaceChildren(...host.seats.map((s,i)=>{const e=el('li',s?.on?'on':s?'lost':'',seat(i,s));return e}))};
  host.on('ready',async c=>{st.textContent='';code.textContent=c;try{await script('../vendor/qrcode.js','qrcode');const q=window.qrcode(0,'M');q.addData(base()+'#pad-'+c);q.make();qr.innerHTML=q.createSvgTag({scalable:true,margin:0})}catch{}});
  host.on('status',s=>{st.textContent=s==='reconnect'?'重新連線中':'連線服務沒有回應，正在重試。可以先在這台玩'});
  for(const k of['join','leave','name'])host.on(k,draw);draw();box.draw=draw;return box}
// 手機端表單。needMotion：這個遊戲要用到搖動或揮動。onLive(pad,seat) 每次連上都會呼叫
export function padForm(pad,{title,needMotion=false,lines=[],go='連線',askName=true,onLive,onLost,onBack}){
  const f=el('form','padf'),err=el('p','padf-err'),c=el('input','padf-code'),n=el('input','padf-name'),b=el('button','padf-go',go);err.setAttribute('role','alert');
  Object.assign(c,{maxLength:5,autocomplete:'off',spellcheck:false,placeholder:'ABCDE',value:hashCode()});c.setAttribute('autocapitalize','characters');c.setAttribute('aria-label','螢幕上的代碼');
  Object.assign(n,{maxLength:8,autocomplete:'off',placeholder:'你的名字',value:ls('sw.name')||''});n.setAttribute('aria-label','你的名字');
  const u=el('ul');lines.forEach(x=>u.append(el('li','',x)));f.append(el('h1','',title));if(needMotion&&inApp())f.append(el('p','padf-warn','這個內建瀏覽器可能讀不到手機的動作。請用右上角選單改成在 Safari 或 Chrome 打開'));
  f.append(c);if(askName)f.append(n);f.append(b,err,u);if(onBack){const k=el('button','padf-back','改用這台當螢幕');k.type='button';k.onclick=onBack;f.append(k)}
  const veil=el('div','padf-veil','螢幕斷線了，重新連線中');veil.hidden=true;document.body.append(veil);
  f.onsubmit=async e=>{e.preventDefault();const k=cleanCode(c.value);if(k.length<5){err.textContent='代碼是 5 個英文或數字';return}err.textContent='連線中';b.disabled=true;n.blur();c.blur();ls('sw.name',n.value.trim());
    let ok=true;if(needMotion)ok=await askMotion();pad.motionOK=ok;if(/Android/i.test(navigator.userAgent))document.documentElement.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});pad.connect(k,n.value.trim())};
  pad.on('on',s=>{b.disabled=false;err.textContent='';f.hidden=true;veil.hidden=true;onLive?.(pad,s)});pad.on('off',()=>{veil.hidden=false;onLost?.()});
  pad.on('fail',m=>{b.disabled=false;veil.hidden=true;f.hidden=false;err.textContent=m;onLost?.()});return f}
