// 螢幕和手機的連線（WebRTC 直連，用 PeerJS 牽線）。一台螢幕最多接 max 支手機
//  Host：螢幕端。事件 ready(code)、status(s)、join(i,seat)、leave(i)、msg(i,obj)、fast(i,Float32Array)
//  Pad ：手機端。事件 on(seat)、off、fail(訊息)、msg(obj)、fast(Float32Array)
//  msg 一定會送到而且照順序；fast 是最低延遲，掉了就算了，適合一直更新的數值
import{Emitter,newCode,cleanCode,peerOpts}from'../js/net.js';
export{cleanCode};
const now=()=>performance.now(),here=f=>new URL(f,import.meta.url).href;
export const script=(f,g)=>window[g]?Promise.resolve():new Promise((r,j)=>{const s=document.createElement('script');s.src=here(f);s.onload=r;s.onerror=()=>j(new Error(f));document.head.append(s)});
const peer=()=>script('../vendor/peerjs.min.js','Peer');
const keep=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch{return null}};
const fastCh=(c,cb)=>{const d=c.peerConnection.createDataChannel('f',{negotiated:true,id:100,ordered:false,maxRetransmits:0});d.binaryType='arraybuffer';d.onmessage=e=>e.data instanceof ArrayBuffer&&e.data.byteLength%4===0&&cb(new Float32Array(e.data));return a=>{if(d.readyState==='open'&&d.bufferedAmount<4096)try{d.send(a)}catch{}}};
const name=s=>String(s||'').replace(/[<>&"'`]/g,'').trim().slice(0,8);

export class Host extends Emitter{
  // locked：遊戲進行中。這時離線的人位子會保留，新手機只能接手離線的位子；late=true 時也可以中途坐進空位（接手電腦）
  constructor({game,max=4}){super();this.game=game;this.max=max;this.seats=Array(max).fill(null);this.locked=this.late=false;this.ready=false;this.pre=`spin-${game}-`;this.tr=0}
  async start(){addEventListener('pagehide',()=>this.peer?.destroy());addEventListener('pageshow',e=>e.persisted&&this.open());this.code=keep('code.'+this.game)||newCode();await peer();this.open();setInterval(()=>this.beat(),1000)}
  open(){const p=this.peer=new window.Peer(this.pre+this.code,peerOpts()),again=(t,nw)=>{clearTimeout(this.rt);this.rt=setTimeout(()=>{if(this.peer===p){p.destroy();if(nw)this.code=newCode();this.open()}},t)};
    p.on('open',()=>{this.ready=true;this.tr=0;keep('code.'+this.game,this.code);this.emit('ready',this.code)});
    p.on('disconnected',()=>{if(p.destroyed)return;this.ready=false;this.emit('status','reconnect');setTimeout(()=>!p.destroyed&&p.disconnected&&p.reconnect(),1500)});
    // 剛重新整理時舊代碼可能還沒釋放，等一下再試，真的不行才換新代碼
    p.on('error',e=>{if(e.type==='unavailable-id')again(1200,++this.tr>4);else if(['network','server-error','socket-error','socket-closed'].includes(e.type)){if(!this.ready){this.emit('status','error');again(4000)}}});
    p.on('connection',c=>c.on('open',()=>this.add(c)))}
  add(c){const m=c.metadata||{},L=this.seats,id=String(m.id||'').slice(0,20);let i=L.findIndex(s=>s?.id===id);if(i<0&&!this.locked)i=L.findIndex(s=>!s);if(i<0)i=L.findIndex(s=>s&&!s.on);if(i<0&&this.late)i=L.findIndex(s=>!s);
    if(i<0||!id){c.send({_:'no',m:this.locked?'遊戲進行中，這一局打完再加入':`已經有 ${this.max} 支手機了`});setTimeout(()=>c.close(),400);return}
    const old=L[i],s=L[i]={id,name:name(m.name)||old?.name||'',on:true,rtt:0,conn:c,t:now()};if(old?.conn&&old.conn!==c){old.conn._x=1;old.conn.close()}
    const me=()=>{const k=L.indexOf(s);return k},bye=()=>{if(c._x)return;const k=me();if(k<0||!s.on)return;c._x=1;s.on=false;c.close();if(!this.locked)L[k]=null;this.emit('leave',k)};s.bye=bye;
    s.fast=fastCh(c,a=>{s.t=now();const k=me();if(k>=0&&s.on)this.emit('fast',k,a)});
    c.on('data',d=>{s.t=now();const k=me();if(k<0||!d||c._x)return;if(d._==='p'){if(d.r)s.rtt=s.rtt?s.rtt*.7+(now()-d.r)*.3:now()-d.r;return}if(d._==='name'){s.name=name(d.v)||s.name;this.emit('name',k,s);return}if(d._===undefined)this.emit('msg',k,d.d)});
    c.on('close',bye);c.on('iceStateChanged',x=>{if(x==='failed'||x==='closed')bye()});c.send({_:'hi',s:i,g:this.game});this.emit('join',i,s)}
  beat(){const n=now(),gap=n-(this.lb||n);this.lb=n;for(const s of this.seats)if(s?.on){if(gap>3000)s.t=n;if(n-s.t>7000)s.bye();else if(s.conn.open)s.conn.send({_:'p',t:n})}}
  send(i,d){const s=this.seats[i];if(s?.on&&s.conn.open)s.conn.send({d})}
  all(d){this.seats.forEach((s,i)=>this.send(i,d))}
  fast(i,a){const s=this.seats[i];if(s?.on)s.fast(a)}
  on4(i){return!!this.seats[i]?.on}
  // 結束一局後把離線的位子清掉
  free(){this.locked=false;this.seats.forEach((s,i)=>{if(s&&!s.on)this.seats[i]=null})}
}
export class Pad extends Emitter{
  constructor({game}){super();this.game=game;this.id=keep('pad.id')||newCode(10);keep('pad.id',this.id);this.n=0;this.seat=-1;addEventListener('pagehide',()=>this.peer?.destroy());
    const back=()=>{if(document.visibilityState==='visible'&&this.code&&!this.dead)setTimeout(()=>{if(!this.live||now()-this.t>4000)this.go()},600)};document.addEventListener('visibilitychange',back);addEventListener('pageshow',back);
    setInterval(()=>{const n=now(),g=n-(this.lb||n);this.lb=n;if(this.live&&g<3000&&n-this.t>7000)this.lost()},1000)}
  async connect(code,nm){this.code=code;this.name=nm;this.n=0;this.dead=false;this.ever=false;await peer().then(()=>this.go(),()=>this.emit('fail','網路不通，載入不了連線程式'))}
  go(){clearTimeout(this.to);clearTimeout(this.rt);this.live=false;this.peer?.destroy();const p=this.peer=new window.Peer(undefined,peerOpts()),mine=()=>this.peer===p;
    this.to=setTimeout(()=>mine()&&this.retry('連不上螢幕。請讓兩台連同一個 Wi‑Fi 再試'),12000);
    p.on('error',e=>{if(!mine()||e.type==='disconnected')return;if(e.type==='peer-unavailable')this.retry('找不到這個代碼，請看螢幕上的代碼');else if(!this.live)this.retry('連線服務沒有回應，請再試一次')});
    p.on('open',()=>{if(!mine())return;const c=this.conn=p.connect(`spin-${this.game}-${this.code}`,{reliable:true,serialization:'json',metadata:{role:'pad',id:this.id,name:this.name}});
      c.on('open',()=>{this.tx=fastCh(c,a=>{this.t=now();this.emit('fast',a)})});
      c.on('data',d=>{if(!mine()||!d)return;this.t=now();if(d._==='p')c.send({_:'p',r:d.t});else if(d._==='hi'){clearTimeout(this.to);this.live=this.ever=true;this.n=0;this.seat=d.s;this.emit('on',d.s)}else if(d._==='no'){clearTimeout(this.to);this.dead=true;this.emit('fail',d.m)}else if(d._===undefined)this.emit('msg',d.d)});
      c.on('close',()=>{if(mine()&&this.live)this.lost()});c.on('iceStateChanged',x=>{if(mine()&&this.live&&x==='failed')this.lost()})})}
  lost(){this.live=false;this.tx=null;this.emit('off');this.rt=setTimeout(()=>this.go(),700)}
  // 已經連過的就一直重試；第一次就連不上才回報
  retry(m){clearTimeout(this.to);if(this.ever&&this.n++<60){clearTimeout(this.rt);this.rt=setTimeout(()=>this.go(),1500)}else{this.dead=true;this.peer?.destroy();this.emit('fail',m)}}
  send(d){if(this.live&&this.conn?.open)this.conn.send({d})}
  fast(a){if(this.live)this.tx?.(a)}
  rename(v){this.name=v;if(this.live)this.conn.send({_:'name',v})}
  close(){this.dead=true;this.live=false;this.peer?.destroy()}
}
