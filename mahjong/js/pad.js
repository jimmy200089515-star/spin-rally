// 手機頁：自己的手牌＋桌上看得到的（各家棄牌、吃碰槓、剩幾張、輪到誰）。沒有 3D
import{Pad}from'../../common/link.js';
import{padForm,wake}from'../../common/pair.js';
import{kind,WIND}from'./rules.js';
import{tileAtlas,tileEl}from'./tiles.js';
import{$,el,btn,WHO,avatar,roundName,meld,flowers,Snd,callOf,result,ls}from'./ui.js';
import{Hand}from'./hand.js';
import{rulesSheet}from'./help.js';
export function startPad({onBack}={}){document.body.className='pad';wake();tileAtlas();const snd=new Snd();if(ls('mj.mute')==='1'){snd.on=false}
  const pad=window.__pad=new Pad({game:'mj'}),root=$('#pad');root.hidden=false;
  const form=padForm(pad,{title:'用手機打麻將',lines:['你的牌只會出現在這支手機','點一下選牌，再點一下打出'],go:'坐下來打',onLive:(p,s)=>{if(!v){lobby.hidden=false;game.hidden=true}seat=s;draw()},onLost:()=>{},onBack});
  const fw=el('div','fw');fw.append(form);const lobby=el('div','lobby'),game=el('div','game');lobby.hidden=game.hidden=true;root.append(fw,lobby,game);let v=null,lob=null,seat=0,seen=0,gid=0,hum=[],wait=false,wasMine=false,cd=0,endAt=0,dealt=0;
  const info=el('p','pi'),mute=btn('',()=>{const on=!snd.on;snd.mute(!on);ls('mj.mute',on?'0':'1');ms()},'ic'),ms=()=>{mute.textContent=snd.on?'聲音 開':'聲音 關'};ms();const bar=el('div','pbar');bar.append(info,btn('玩法',()=>rulesSheet(),'ic'),mute);
  const seats=[3,2,1,0].map(r=>{const b=el('section','ps r'+r);b.h=el('div','ph');b.r=el('div','pr');b.append(b.h,b.r);b.rel=r;return b}),felt=el('div','felt');felt.append(...seats);const tray=el('div'),shout=el('div','shout');shout.hidden=true;game.append(bar,felt,tray,shout);const hand=new Hand(tray,{snd,act:a=>pad.send({...a,l:v.last?.id??null})}),res=el('div','over');res.hidden=true;root.append(res);
  const say=(t,w)=>{shout.className='shout'+(/胡|自摸/.test(t)?' hu':'');shout.replaceChildren(el('small','',w),el('b','',t));shout.hidden=true;void shout.offsetWidth;shout.hidden=false;clearTimeout(shout.t);shout.t=setTimeout(()=>shout.hidden=true,1100)};
  const draw=()=>{if(!v){lobby.replaceChildren(avatar(seat+(lob?.off||0)),el('h2','','坐好了'),el('p','','等螢幕按開始'),...(lob?[el('p','dim',lob.n>1?`現在有 ${lob.n} 位玩家`:'其他位子由電腦陪你打')]:[]));return}
    lobby.hidden=true;game.hidden=false;const me=v.me.i;info.replaceChildren(el('span','',roundName(v)),el('span','',`剩 ${v.left} 張`));
    seats.forEach(b=>{const i=(me+b.rel)%4,p=v.p[i],on=v.turn===i&&v.ph!=='end';b.classList.toggle('on',on);const n=el('div','pn');n.append(el('b','',b.rel?p.nm:p.nm+'（你）'),el('span','',`${WIND[p.w]}　${p.sc} 分`));const t=el('div','pt');t.append(el('small','',['','下家','對家','上家'][b.rel]+(b.rel&&!hum[i]&&p.nm!==WHO[i]?'・電腦代打':'')));if(i===v.dealer)t.append(el('em','','莊'));
      b.h.replaceChildren(avatar(i),n,t);if(b.rel){const x=el('div','px');x.append(...p.m.map(m=>meld(m,true)),...(p.f.length?[flowers(p.f)]:[]));b.h.append(x)}
      b.r.replaceChildren(...(p.r.length?p.r.map(id=>{const e=tileEl(kind(id));if(v.last?.id===id&&v.ph!=='end')e.classList.add('last');return e}):[el('small','','還沒打牌')]))});
    hand.update(v,dealt);dealt=0;if(v.ph==='end'&&performance.now()<endAt)setTimeout(draw,endAt-performance.now()+20);else if(v.ph==='end'){const k=v.gid+':'+v.no;if(res.k!==k+wait+!!cd){res.k=k+wait+!!cd;res.hidden=false;const b=result(v,{me,wait,snd,onNext:v.end.over?null:()=>{wait=true;pad.send({a:'next',no:v.no});draw()}});res.replaceChildren(b);b.cd(cd)}else res.firstChild?.cd(cd)}else{res.hidden=true;res.k='';wait=false;cd=0}};
  pad.on('msg',m=>{if(m.lob){lob=m.lob;v=null;lobby.hidden=false;game.hidden=res.hidden=true;draw();return}if(m.cd!==undefined){cd=m.cd;if(v)draw();return}if(!m.v)return;v=m.v;hum=m.hum||[];if(v.gid!==gid){gid=v.gid;seen=0;if(v.ev.length)seen=v.ev[v.ev.length-1].s-1}
    for(const e of v.ev){if(e.s<=seen)continue;seen=e.s;if(e.k==='discard')snd.clack(0,.6);else if(e.k==='deal'){snd.shuffle();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)dealt=2100}else if(e.k!=='draw'){const t=callOf(e);if(e.k==='flower')snd.flower();else{say(t,e.i===undefined?'':v.p[e.i].nm);if(e.k==='win'){snd.hu(e.i===v.me.i);endAt=performance.now()+(matchMedia('(prefers-reduced-motion:reduce)').matches?1200:3000)}else snd.call(t,false)}}}
    const mine=!!v.me.o;if(mine&&!wasMine){snd.turn();try{navigator.vibrate?.(40)}catch{}}wasMine=mine;draw()});
  window.__mj={get v(){return v},hand,pad};draw()}
