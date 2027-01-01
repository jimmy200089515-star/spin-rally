// 共用小工具：頭像、名牌、牌組、音效、結算畫面
export{Snd}from'./sound.js';
import{kind,kName,WIND}from'./rules.js';
import{tileEl}from'./tiles.js';
export const $=s=>document.querySelector(s);
export const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
export const btn=(x,f,c='')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
export const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
// 四家：台灣的動物
export const WHO=['黑熊','石虎','藍鵲','山羌'];
const AV=[
  '<circle cx="14" cy="14" r="7" fill="#22252b"/><circle cx="42" cy="14" r="7" fill="#22252b"/><circle cx="28" cy="27" r="19" fill="#22252b"/><ellipse cx="28" cy="33" rx="9" ry="7" fill="#c9a27c"/><ellipse cx="28" cy="30" rx="3.6" ry="2.6" fill="#111"/><circle cx="20.500" cy="23" r="2.600" fill="#fff"/><circle cx="35.500" cy="23" r="2.600" fill="#fff"/><path d="M12 46q16 9 32 0l-5 10H17z" fill="#22252b"/><path d="M16 47l12 8 12-8" fill="none" stroke="#fff" stroke-width="4.500"/>',
  '<path d="M10 6l12 8H10zM46 6l-12 8h12z" fill="#b87a3c"/><path d="M9 7v18L23 13zM47 7v18L33 13z" fill="#b87a3c"/><circle cx="28" cy="29" r="19" fill="#d79a55"/><path d="M22 11v12M34 11v12M28 10v10" stroke="#fff" stroke-width="3.400"/><path d="M12 25l6 2M44 25l-6 2M11 33l6 0M45 33l-6 0" stroke="#5b3517" stroke-width="3"/><ellipse cx="28" cy="37" rx="9" ry="7" fill="#fff"/><path d="M25 33h6l-3 4z" fill="#8d3b31"/><circle cx="20" cy="28" r="3" fill="#1b1b1b"/><circle cx="36" cy="28" r="3" fill="#1b1b1b"/>',
  '<circle cx="28" cy="27" r="19" fill="#14171d"/><path d="M12 38q16 12 32 0l4 18H8z" fill="#2467b8"/><path d="M28 24l20 6-20 7z" fill="#d42a3a"/><circle cx="26" cy="21" r="5" fill="#f2c531"/><circle cx="26" cy="21" r="2.500" fill="#111"/>',
  '<path d="M15 16Q8 6 12 1M41 16Q48 6 44 1" stroke="#6b4a2f" stroke-width="3.600" fill="none"/><ellipse cx="9" cy="23" rx="8" ry="5" fill="#a5623a" transform="rotate(24 9 23)"/><ellipse cx="47" cy="23" rx="8" ry="5" fill="#a5623a" transform="rotate(-24 47 23)"/><path d="M14 20q14-14 28 0 3 20-8 30-6 4-12 0-11-10-8-30z" fill="#b9713f"/><path d="M21 14l5 16M35 14l-5 16" stroke="#3a2114" stroke-width="3"/><ellipse cx="28" cy="45" rx="6" ry="4.500" fill="#2a1a12"/><circle cx="19.500" cy="30" r="3" fill="#1b120d"/><circle cx="36.500" cy="30" r="3" fill="#1b120d"/>'];
export const avatar=i=>{const e=el('span','av');e.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">${AV[i%4]}</svg>`;return e};
export const roundName=v=>`${WIND[v.rw%4]}風圈`;
// 一組吃碰槓
export function meld(m,x){const g=el('span','m');if(!m.ids){for(let i=0;i<4;i++)g.append(tileEl(-1));return g}m.ids.forEach((id,i)=>{const t=tileEl(!m.open&&i>0&&i<3?-1:kind(id));if(m.x===id&&x)t.classList.add('from');g.append(t)});return g}
export const flowers=f=>{const g=el('span','m fl');f.forEach(id=>g.append(tileEl(kind(id))));return g};

// 依事件出聲並回傳要不要喊牌。voice：要不要用語音
export const CALL={chi:'吃',pon:'碰',kan:'槓',win:'胡',flat:'流局'};
export const callOf=e=>e.k==='win'?(e.zimo?'自摸':'胡'):e.k==='flower'?'補花':CALL[e.k];

// ── 結算。who(i) 是名字，me 是自己是哪一家（-1 沒有）。同一局只有第一次會播進場動畫
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let shown='';
export function result(v,{me=-1,wait=false,onNext,host=false,snd}={}){const E=v.end,b=el('div','res'),P=v.p,w=E.type==='win'?P[E.i]:null,rank=E.over&&P.map((p,i)=>i).sort((a,b)=>P[b].sc-P[a].sc),key=v.gid+':'+v.no,anim=!calm&&shown!==key;shown=key;let sum,T=700,n=0;const later=(f,t)=>anim?setTimeout(()=>b.isConnected&&f(),t):0,num=(e,a,z,t,ms,sign)=>{const put=x=>e.textContent=(sign&&x>0?'+':'')+x;if(!anim||a===z){put(z);return}put(a);later(()=>{const t0=performance.now(),f=()=>{if(!b.isConnected)return;const u=Math.min(1,(performance.now()-t0)/ms);put(Math.round(a+(z-a)*(1-(1-u)**3)));if(u<1)requestAnimationFrame(f)};f()},t)};b.classList.toggle('anim',anim);
  const h=el('header','');if(w){const s=el('b','stamp',E.zimo&&!E.eight?'自摸':'胡');h.append(s,avatar(E.i));const t=el('div','');t.append(el('h2','',w.nm),el('p','',E.eight?'八張花全到齊':E.zimo?'自己摸到 '+kName(kind(E.id)):`${P[E.from].nm} 打出 ${kName(kind(E.id))}`));h.append(t);const n=el('p','sum');sum=el('b','',anim?0:E.tai);n.append(sum,' 台');h.append(n)}else{h.append(el('b','stamp flat','流局'));const t=el('div','');t.append(el('h2','','沒有人胡牌'),el('p','','牌摸完了，莊家繼續坐莊'));h.append(t)}b.append(h);
  if(w){const r=el('div','wh');E.melds.forEach(m=>r.append(meld({...m,open:true})));const g=el('span','m');E.hand.forEach(id=>g.append(tileEl(kind(id))));r.append(g);if(E.id!==null){const g=el('span','m win');g.append(tileEl(kind(E.id)));r.append(g)}if(E.flowers.length)r.append(flowers(E.flowers));r.querySelectorAll('.t').forEach((t,i)=>t.style.setProperty('--i',i));b.append(r);
    const u=el('ul','tai');let acc=0;T=1150;const gap=Math.min(260,1900/Math.max(1,E.items.length));E.items.forEach(([n,t],i)=>{const li=el('li','');li.style.animationDelay=T+i*gap+'ms';li.append(el('span','',n),el('b','',t+' 台'));u.append(li);later(()=>{acc+=t;sum.textContent=Math.min(acc,E.tai);snd?.item(i)},T+i*gap)});if(!E.items.length)u.append(el('li','none','沒有加台，只算底分'));b.append(u);T+=E.items.length*gap+120;later(()=>{sum.textContent=E.tai;sum.classList.add('pop');if(E.items.length)snd?.sum()},T);if(E.extra)b.append(el('p','note',`跟莊家之間多算 ${E.extra} 台`))}
  if(rank)b.append(el('h3','','這一場的名次'));const s=el('ol','sc'+(rank?' rank':''));s.style.setProperty('--t',T+'ms');(rank||[0,1,2,3]).forEach((i,n)=>{const li=el('li',i===me?'me':'');li.style.setProperty('--i',n);if(rank)li.append(el('em','',`第 ${n+1} 名`));li.append(avatar(i),el('span','',P[i].nm));const d=E.delta[i],x=el('i',d>0?'up':d<0?'dn':''),y=el('b','');num(x,0,d,T+150,700,1);num(y,P[i].sc-d,P[i].sc,T+150,700);li.append(x,y);s.append(li)});b.append(s);
  const f=el('footer','');if(E.over&&!host)f.append(el('p','','打完了！等螢幕開始下一場'));else if(wait)f.append(el('p','','等其他人按下一局'));else if(onNext){const k=btn(E.over?'再玩一場':'下一局',onNext,'go');f.append(k)}const c=el('p','cd');f.append(c);b.append(f);b.cd=n=>{c.textContent=n>0?`${n} 秒後自動開始`:''};return b}
