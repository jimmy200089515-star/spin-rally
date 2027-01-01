// 連線層。兩種傳輸，同一介面：
//  PeerNet：WebRTC 點對點（手機→平板、平板→平板直連，延遲最低）
//  RoomNet：在 claude.ai 頁面內使用的即時房間（免架站，延遲較高）
const AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789',PRE='rally-tt-',now=()=>performance.now();
export const newCode=(n=5)=>[...crypto.getRandomValues(new Uint8Array(n))].map(v=>AB[v%AB.length]).join('');
export const cleanCode=s=>(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
const nm=s=>String(s||'').slice(0,10);
export class Emitter{constructor(){this.h={}}on(k,f){(this.h[k]??=[]).push(f);return this}emit(k,...a){for(const f of this.h[k]||[])f(...a)}}
const loadPeer=()=>window.Peer?Promise.resolve():new Promise((r,j)=>{const s=document.createElement('script');s.src='./vendor/peerjs.min.js';s.onload=r;s.onerror=()=>j(new Error('peerjs'));document.head.append(s)});
export function peerOpts(){const q=new URLSearchParams(location.search).get('ps'),o={debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}],iceCandidatePoolSize:2}};
  if(q){const[h,p]=q.split(':');Object.assign(o,{host:h,port:+p,path:'/',secure:location.protocol==='https:'&&p==='443'})}return o}
// 不排序、不重傳的通道：舊資料丟了就丟了，永遠只用最新的
const fast=(conn,cb)=>{const dc=conn.peerConnection.createDataChannel('f',{negotiated:true,id:100,ordered:false,maxRetransmits:0});dc.binaryType='arraybuffer';dc.onmessage=e=>e.data instanceof ArrayBuffer&&e.data.byteLength%4===0&&cb(new Float32Array(e.data));
  return a=>{if(dc.readyState==='open'&&dc.bufferedAmount<4096)try{dc.send(a)}catch{}}};
// 心跳：自己卡住的時間不算對方斷線
const alive=(M,end)=>{let k=now();return()=>{const n=now();if(n-k>2500)M.t=Math.max(M.t,n-4000);k=n;M.send(new Float32Array([9,n]));if(n-M.t>16000)end()}};
const FN=32; // 平板→平板的擊球封包長度

export class PeerNet extends Emitter{ // 平板端
  constructor(){super();this.kind='p2p';this.pads=[null,null];this.ps=[];this.hosting=false;this.peerM=null;this.seen=new Set();this.eid=0}
  async start(code){addEventListener('pagehide',()=>this.peer?.destroy());await loadPeer();this.code=code||newCode();this.open()}
  open(){const p=this.peer=new window.Peer(PRE+this.code,peerOpts());
    p.on('open',()=>{this.ready=true;this.emit('status','ready')});p.on('disconnected',()=>{this.ready=false;this.emit('status','reconnect');setTimeout(()=>!p.destroyed&&p.disconnected&&p.reconnect(),1500)});
    p.on('error',e=>{if(e.type==='unavailable-id'){p.destroy();this.code=newCode();this.open()}else if(e.type==='peer-unavailable'){this._j?.(new Error('找不到這個房間，請確認代碼'));this._j=null}else{this.emit('status','error',e.type);if(['network','server-error','socket-error','socket-closed'].includes(e.type)){clearTimeout(this._rt);this._rt=setTimeout(()=>{if(!this.ready){p.destroy();this.open()}},4000)}}});
    p.on('connection',c=>{c.on('open',()=>c.metadata?.role==='pad'?this.addPad(c):this.addMember(c))})}
  // ── 手機球拍：最多兩支，同一支手機重連會回到原本的位置
  addPad(c){const id=c.metadata.id,L=this.pads,live=P=>P&&P.conn.open&&now()-P.t<3500;let k=L.findIndex(P=>P?.id===id);if(k<0)k=L.findIndex(P=>!live(P));if(k<0){c.send({t:'busy'});setTimeout(()=>c.close(),300);return}
    const old=L[k];const P=L[k]={conn:c,id,t:now(),rtt:0,k};old?.conn.close();P.send=fast(c,a=>{if(L[P.k]!==P)return;P.t=now();if(a[0]===1&&a.length>=16){if(a[13]){const r=now()-a[13]-a[14];if(r>=0&&r<2000)P.rtt=P.rtt?P.rtt*.85+r*.15:r}this.emit('pad',P.k,a,P.rtt/2)}});
    c.on('data',d=>{if(L[P.k]===P&&d?.t==='btn')this.emit('btn',P.k,d.k,d.v)});const bye=()=>{if(L[P.k]===P){L[P.k]=null;this.emit('padstate',P.k,false)}};c.on('close',bye);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')bye()});c.send({t:'hi',slot:k});this.emit('padstate',k,true)}
  swapPads(){const L=this.pads;[L[0],L[1]]=[L[1],L[0]];L.forEach((P,i)=>{if(P){P.k=i;P.conn.send({t:'slot',slot:i})}});[0,1].forEach(i=>this.emit('padstate',i,!!L[i]))}
  padSend(i,a){const P=this.pads[i];if(P){a[1]=now();P.send(a)}}
  padOn(i){const P=this.pads[i];return!!P&&now()-P.t<2500}
  padRtt(i){return this.pads[i]?.rtt||0}
  // ── 兩台平板：房主與一位對手
  host(me){this.leave();this.hosting=true;this.me=me;this.push()}
  peerUp(c,o){const M=this.peerM={conn:c,t:now(),rtt:0,...o};this.seen.clear();M.send=fast(c,a=>{M.t=now();if(a[0]===3)this.emit('pose',a,M.rtt/2);else if(a[0]===5){const b=Array.from(a.subarray(8,17));this.ev({id:a[1],k:'hit',n:a[2],g:a[3],sv:a[4],pw:a[5],smash:!!a[6],q:a[7],up:a[17],v:a[18],age:a[19],kd:a[20],b})}else if(a[0]===9)M.send(new Float32Array([10,a[1]]));else if(a[0]===10)M.rtt=M.rtt?M.rtt*.8+(now()-a[1])*.2:now()-a[1]});M.iv=setInterval(alive(M,()=>{c.close();M.bye()}),700);M.bye=()=>{if(this.peerM!==M)return;clearInterval(M.iv);this.peerM=null;this.emit(this.hosting?'left':'gone');this.push()};c.on('close',M.bye);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')M.bye()});return M}
  addMember(c){if(!this.hosting||this.peerM){c.send({t:'no',m:this.hosting?'房間已經有兩個人了':'對方還沒有開房間'});setTimeout(()=>c.close(),400);return}
    const M=this.peerUp(c,{p:c.metadata.me||{}});c.send({t:'hi'});this.push();c.on('data',d=>{if(d?.t==='me'){M.p=d.me||{};this.push()}else if(d?.t==='ev')this.ev(d.o)})}
  push(){if(!this.hosting)return;this.ps=[this.me,...(this.peerM?[this.peerM.p]:[])].map(p=>({...p,name:nm(p.name)}));this.peerM?.conn.open&&this.peerM.conn.send({t:'room',ps:this.ps,opt:this.opt||{}});this.emit('room',this.ps,this.opt||{})}
  setOpt(o){this.opt=o;this.push()}
  startGame(o){this.peerM?.conn.send({t:'start',...o});this.emit('start',o,0)}
  join(code,me){return new Promise((res,rej)=>{this.leave();const c=this.peer.connect(PRE+code,{reliable:true,serialization:'json',metadata:{role:'player',me}}),to=setTimeout(()=>{c.close();fail(new Error('連不上房間，請確認代碼與網路'))},12000),fail=e=>{clearTimeout(to);this._j=null;rej(e)};this._j=fail;
      c.on('open',()=>this.peerUp(c,{}));c.on('data',d=>{if(d?.t==='hi'){clearTimeout(to);this._j=null;res()}else if(d?.t==='no')fail(new Error(d.m));else if(d?.t==='room'){this.ps=d.ps;this.emit('room',d.ps,d.opt)}else if(d?.t==='start')this.emit('start',d,this.rtt/2);else if(d?.t==='ev')this.ev(d.o)})})}
  update(me){if(this.hosting){this.me=me;this.push()}else this.peerM?.conn.send({t:'me',me})}
  // 擊球事件：先走快速通道，再走可靠通道補一次，收到重複的就忽略
  sendEv(o){const M=this.peerM;if(!M)return;o.id=++this.eid;if(o.k==='hit'){const a=new Float32Array(FN);a.set([5,o.id,o.n,o.g||0,o.sv?1:0,o.pw,o.smash?1:0,o.q,...o.b,o.up||0,o.v||0,o.age||0,o.kd||0]);M.send(a)}if(M.conn.open)M.conn.send({t:'ev',o})}
  ev(o){if(!o||this.seen.has(o.id))return;this.seen.add(o.id);this.emit('ev',o,this.rtt/2)}
  sendPose(a){a[0]=3;this.peerM?.send(a)}
  get rtt(){return this.peerM?.rtt||0}
  leave(){const M=this.peerM;this.peerM=null;this.hosting=false;this.ps=[];if(M){clearInterval(M.iv);M.conn.close()}}
}
export class PeerPad extends Emitter{ // 手機端
  constructor(){super();this.id=newCode(8);this.k=0;this.kt=0}
  async connect(code){await loadPeer();if(!this.ph){this.ph=1;addEventListener('pagehide',()=>this.peer?.destroy())}this.code=code;this.peer?.destroy();clearTimeout(this.to);const p=this.peer=new window.Peer(undefined,peerOpts());this.to=setTimeout(()=>this.emit('state','fail','連不上螢幕。請確認代碼，並讓兩台裝置連同一個 Wi‑Fi'),13000);
    p.on('error',e=>{if(e.type==='peer-unavailable'){clearTimeout(this.to);this.emit('state','fail','找不到這個代碼，請看螢幕上的代碼')}else if(e.type!=='disconnected')this.emit('state','fail','連線服務沒有回應（'+e.type+'）')});
    p.on('open',()=>{const c=this.conn=p.connect(PRE+code,{reliable:true,serialization:'json',metadata:{role:'pad',id:this.id}});c.on('open',()=>{this.tx=fast(c,a=>{if(a[0]===2){this.k=a[1];this.kt=now();this.emit('st',a)}})});
      c.on('data',d=>{if(d?.t==='hi'){clearTimeout(this.to);this.emit('state','on',d.slot)}else if(d?.t==='slot')this.emit('slot',d.slot);else if(d?.t==='busy')this.emit('state','fail','已經有兩支手機在當球拍了')});c.on('close',()=>{this.tx=null;this.emit('state','off')})})}
  send(a){if(this.tx){a[13]=this.k;a[14]=this.k?now()-this.kt:0;this.tx(a)}}
  btn(k,v){this.conn?.open&&this.conn.send({t:'btn',k,v})}
  close(){this.peer?.destroy()}
}

// ───── claude.ai 即時房間版本：狀態都放 presence（絕對值），掉包也不怕
const R4=v=>Math.round(v*1e3)/1e3;
export class RoomNet extends Emitter{
  constructor(room){super();this.kind='room';this.room=room;this.ps=[];this.hosting=false;this.code=newCode();this.slot=[null,null];this.info=new Map();this.evs=[];this.eid=0;this.last=0;this.sT=-1e9;this.rt=0}
  async start(){const r=this.room;r.presence({k:'screen',app:'tt',code:this.code,host:0,join:'',me:null});r.onPeers(c=>this.tick(c),()=>this.emit('status','error','room'));r.onConnection(o=>{this.ready=o;this.emit('status',o?'ready':'reconnect')});
    setInterval(()=>{if(this.op)this.room.presence({ck:[Math.round(now()),this.ek||0,this.ek?Math.round(now()-this.ekT):0]})},1500)}
  tick(c){const P=c.peers.filter(p=>!p.sameTab),n=now();
    // 手機
    const L=P.filter(p=>p.presence.k==='pad'&&(p.presence.for===this.code||(!p.presence.for&&p.isMe)));
    for(let i=0;i<2;i++)if(this.slot[i]&&!L.some(p=>p.peer===this.slot[i])){this.slot[i]=null;this.emit('padstate',i,false)}
    for(const p of L){let i=this.slot.indexOf(p.peer);if(i<0){i=this.slot.indexOf(null);if(i<0)continue;this.slot[i]=p.peer;this.info.set(p.peer,{t:n,rtt:0});this.pubSlots();this.emit('padstate',i,true)}
      const I=this.info.get(p.peer),a=p.presence.i;if(Array.isArray(a)&&a!==I.a){I.a=a;if(a.length>=16&&a.every(Number.isFinite)){I.t=n;if(a[13]){const r=n-a[13]-a[14];if(r>=0&&r<4000)I.rtt=I.rtt?I.rtt*.9+r*.1:r}this.emit('pad',i,Float32Array.from(a),I.rtt/2)}}
      const b=p.presence.b;if(Array.isArray(b)&&b[0]!==I.b){if(I.b!==undefined||b[2])this.emit('btn',i,b[1],b[2]);I.b=b[0]}}
    // 對手的平板
    if(this.hosting){const m=P.find(p=>p.peer===this.op&&p.presence.join===this.code)||P.find(p=>p.presence.k==='screen'&&p.presence.join===this.code);if(this.op&&(!m||m.peer!==this.op)){this.op=null;this.emit('left')}if(m){if(this.op!==m.peer){this.op=m.peer;this.last=0;this.peerSeen=n}const L=[this.me,m.presence.me||{}].map(p=>({...p,name:nm(p.name)}));this.pub(L);this.rx(m)}else this.pub([this.me])}
    else if(this.to){const h=P.find(p=>p.presence.k==='screen'&&p.presence.code===this.to&&p.presence.host);if(h){const q=h.presence;const me=c.peers.find(p=>p.sameTab)?.peer;if(q.gu===me){this.op=h.peer;if(this._w){this._w();this._w=null}const s=JSON.stringify([q.pl,q.opt]);if(s!==this._s){this._s=s;this.ps=q.pl||[];this.emit('room',this.ps,q.opt||{})}
          if(q.st&&q.st.n!==this._st){this._st=q.st.n;if(this._seen)this.emit('start',q.st,Math.max(0,this.rt/2))}this._seen=1;this.rx(h)}else if(q.gu&&this._j){this._j(new Error('房間已經有兩個人了'))}}else if(this.op){this.op=null;this.to='';this.emit('gone')}}}
  pub(L){const s=JSON.stringify([L,this.op,this.opt]);if(s===this._s)return;this._s=s;this.ps=L;this.room.presence({pl:L,gu:this.op||'',opt:this.opt||{}});this.emit('room',L,this.opt||{})}
  rx(p){const q=p.presence,n=now();if(Array.isArray(q.ck)&&q.ck[0]!==this.ek){this.ek=q.ck[0];this.ekT=n;if(q.ck[1]){const r=n-q.ck[1]-q.ck[2];if(r>=0&&r<4000)this.rt=this.rt?this.rt*.8+r*.2:r}}
    if(Array.isArray(q.c)&&q.c!==this.lc){this.lc=q.c;this.emit('pose',Float32Array.from(q.c),this.rt/2)}
    if(Array.isArray(q.ev))for(const e of q.ev)if(e.id>this.last){this.last=e.id;if(e.x===this.gx||!e.x)this.emit('ev',e,this.rt/2)}}
  padSend(i,a){const t=now();if(!this.slot[i])return;a[1]=t;this.f??={};this.f[i]=Array.from(a,R4);if(t-(this.fT||0)<60)return;this.fT=t;this.room.presence({f:this.slot.map((s,j)=>s?this.f[j]||null:null)})}
  pubSlots(){this.room.presence({sl:this.slot})}
  swapPads(){this.slot.reverse();this.pubSlots();[0,1].forEach(i=>this.emit('padstate',i,!!this.slot[i]))}
  padOn(i){const s=this.slot[i];return!!s&&now()-this.info.get(s).t<4000}
  padRtt(i){return this.info.get(this.slot[i])?.rtt||0}
  host(me){this.leave();this.hosting=true;this.me=me;this._s='';this.room.presence({host:1,join:'',st:null,ev:[],pl:[me],gu:''});this.ps=[me];this.emit('room',this.ps,this.opt||{})}
  setOpt(o){this.opt=o;if(this.hosting){this._s='';this.pub(this.ps)}}
  startGame(o){this.evs=[];this.room.presence({st:{...o,n:Date.now()+'-'+this.eid},ev:[]});this.emit('start',o,0)}
  join(code,me){return new Promise((res,rej)=>{this.leave();this.to=code;this._s='';this._seen=0;this.last=0;this.room.presence({join:code,host:0,me,ev:[]});const end=()=>{clearTimeout(t);this._j=this._w=null},t=setTimeout(()=>this._j?.(new Error('找不到這個房間，請確認代碼')),9000);this._j=e=>{end();this.to='';this.room.presence({join:''});rej(e)};this._w=()=>{end();res()}})}
  update(me){if(this.hosting)this.me=me;else this.room.presence({me})}
  sendEv(o){if(!this.op)return;o={...o,id:++this.eid};if(o.b)o.b=o.b.map(R4);for(const k of['pw','q','up','v'])if(k in o)o[k]=R4(o[k]);this.evs.push(o);if(this.evs.length>5)this.evs.shift();this.room.presence({ev:[...this.evs]})}
  sendPose(a){const t=now();if(!this.op||t-this.sT<60)return;this.sT=t;this.room.presence({c:Array.from(a,R4)})}
  get peerM(){return this.op||null}
  get rtt(){return this.rt}
  leave(){this.hosting=false;this.op=null;this.to='';this.ps=[];this.evs=[];this._s='';this.room.presence({host:0,join:'',c:null,st:null,pl:null,gu:'',ev:null})}
}
export class RoomPad extends Emitter{
  constructor(room){super();this.room=room;this.b=0;this.k=0;this.kt=0;this.sl=-1;this.sT=0}
  async connect(code){this.code=code||'';this.room.presence({k:'pad',app:'tt',for:this.code,i:null});clearTimeout(this.to);this.to=setTimeout(()=>!this.on1&&this.emit('state','fail',this.code?'找不到這個代碼':'找不到你的螢幕。請在當螢幕的那台用同一個帳號打開這一頁，或輸入它的代碼'),9000);if(this._r)return;this._r=1;
    this.room.onPeers(c=>{const s=c.peers.find(p=>!p.sameTab&&p.presence.k==='screen'&&(this.code?p.presence.code===this.code:p.isMe));if(s)this.sc=String(s.presence.code||'').slice(0,5);const me=c.peers.find(p=>p.sameTab)?.peer,sl=s?.presence.sl?.indexOf(me)??-1,on=!!s&&sl>=0;if(on!==!!this.on1){this.on1=on;if(on)clearTimeout(this.to);this.sl=sl;this.emit('state',on?'on':'off',sl)}else if(on&&sl!==this.sl){this.sl=sl;this.emit('slot',sl)}
      if(on){const f=s.presence.f?.[sl];if(Array.isArray(f)&&f[1]!==this.k){this.k=f[1];this.kt=now();this.emit('st',f)}}},()=>this.emit('state','fail','這個瀏覽器無法連線'))}
  // 房間每秒最多約 30 次；揮拍的那一筆優先送出
  send(a,urgent){const t=now();if(!urgent&&t-this.sT<36)return;this.sT=t;a[13]=this.k;a[14]=this.k?Math.round(t-this.kt):0;this.room.presence({i:Array.from(a,R4)})}
  btn(k,v){this.room.presence({b:[++this.b+'-'+Date.now(),k,v??null]})}
  close(){}
}
// 平台只讓作者和受邀的帳號使用房間，其他人（包含從公開連結進來、已登入的人）會拿到 null
export const askRoom=()=>Promise.resolve(window.claude?.use?.('room')).then(r=>r||null,()=>null);
// 還沒拿到房間之前先用的空殼，畫面不用等它
export const NOROOM={presence(){},onPeers(){},onConnection(){}};
