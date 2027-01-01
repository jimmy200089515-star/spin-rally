// 比賽規則與球員：不碰畫面，兩台平板跑同一份。side 0 在 +z，side 1 在 -z
import{R,TY,HX,HZ,DT,mk,step,plan,serve,meet}from'./ball.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,K=['x','y','z','vx','vy','vz','wx','wy','wz'];
export const ASSIST=[{w:.25,tol:.78,err:.55},{w:.19,tol:.60,err:.9},{w:.14,tol:.42,err:1.15}]; // 揮拍時間窗（秒）、容許、失誤量
export const off=P=>P.hand*(P.fh?.34:-.20); // 球在身體哪一側
const gauss=()=>{let s=0;for(let i=0;i<6;i++)s+=Math.random();return(s-3)/.707};
// sg 揮拍時間誤差、pw 力道、mv 腳步、ag 進攻性、ms 失誤率、sp 旋轉、w 給對手的時間窗倍率（越強的對手球越難抓）
export const LEVEL=[{n:'新手',sg:.085,pw:[.05,.26],mv:2.1,ag:.15,ms:.17,sp:.25,w:1,rb:.24,cut:.10,sh:0},{n:'普通',sg:.062,pw:[.15,.46],mv:2.8,ag:.4,ms:.10,sp:.5,w:.84,rb:.17,cut:.18,sh:.04},{n:'高手',sg:.044,pw:[.30,.70],mv:3.5,ag:.65,ms:.042,sp:.8,w:.68,rb:.11,cut:.24,sh:.07},{n:'冠軍',sg:.028,pw:[.45,.95],mv:4.3,ag:.85,ms:.024,sp:1,w:.56,rb:.07,cut:.26,sh:.10}];
// 球路：由揮拍方向與力道決定。[名稱, 殘影顏色]
export const SHOT=[['推擋','#ffffff'],['抽球','#ffd98a'],['拉球','#ffb02e'],['切球','#5cb6ff'],['側切','#c58bff'],['放短','#8df0d0'],['殺球','#ff7a1c'],['下旋發球','#5cb6ff'],['側旋發球','#c58bff'],['上旋發球','#ffb02e'],['發球','#ffffff']];
export const kind=(sv,up,lat,pw,smash)=>sv?(up<-.34?7:up>.48?9:Math.abs(lat)>.58?8:10):smash?6:up<-.34?(pw<.22?5:Math.abs(lat)>.42?4:3):up>.48?2:pw<.18?0:1;
// 揮的方向是平的，是拍面角度讓它變成別的球路：1 拍面朝上、2 拍面往下壓
const tilt=(kd,y)=>[3,4,5,7].includes(kd)&&y>-.34?1:(kd===2||kd===9)&&y<.48?2:0;
export const HI=TY+.34; // 高過這裡的球才能殺（圈圈會變橘色）
const FAM=[0,0,1,2,3,4,5,2,3,1,0];
// 飛過來的球帶什麼旋轉（by 是打出來的人）：bk 下旋、tp 上旋、sd 側旋，都是 0～1
const read=(b,by)=>{const w=b.wx*(by?1:-1);return{bk:cl((-w-70)/190,0,1),tp:cl((w-200)/320,0,1),sd:cl((Math.abs(b.wy)-110)/200,0,1)}};
export class Match{
  // loc[i]：這台裝置負責該球員；ai[i]：電腦等級或 null；host：由這台記分
  constructor({best=3,hand=[1,1],assist=[0,0],loc=[true,true],ai=[null,null],host=true,first=0,drill=null}={}){Object.assign(this,{best,assist,loc,ai,host,first,drill});this.W=[0,1].map(i=>ASSIST[assist[i]].w*(drill?1.1:ai[1-i]!=null?LEVEL[ai[1-i]].w:.85));this.h={};this.t=0;this.acc=0;this.b=mk({y:-1});this.hist=[];this.score=[0,0];this.games=[0,0];this.gn=0;this.P=[0,1].map(i=>({x:0,z:HZ+.42,fh:true,hand:hand[i]||1,sw:null,whiff:-9,lead:0}));this.st=null;this.con=null;this.rally=0;this.phase='idle'}
  on(k,f){(this.h[k]??=[]).push(f);return this}
  emit(k,...a){for(const f of this.h[k]||[])f(...a)}
  get server(){if(this.drill)return 1;const n=this.score[0]+this.score[1],d=this.score[0]>=10&&this.score[1]>=10;return(this.first+this.gn+(d?n:n>>1))%2}
  start(){this.toServe()}
  toServe(){this.aw2=null;this.phase='serve';this.pt=this.t;this.st=null;this.con=null;this.rally=0;this.hist.length=0;for(const p of this.P){p.sw=null;p.sv=null}this.aiT=this.t+(this.drill?.55:1.1+Math.random()*.7);this.emit('phase','serve',this.server)}
  // 發球前球在手上輕拋，隨時揮拍都打得到
  hand(i){const S=i?-1:1,q=(this.t-this.pt)%1.15,up=Math.max(0,q<.62?2.9*q-4.68*q*q:0);return{x:S*(-.10)+this.P[i].x*1,y:.98+up*.62,z:S*(HZ+.24)}}
  // 揮拍：s={t,p,vx,vy,vz}，t 是估計的擊球時刻（比賽時間），方向以球員自己為準（右、上、前）。s 之後還會被更新
  swing(i,s){const P=this.P[i];if(s.ph)return this.phone(i,s,P);
    const f=(P.fh?1:-1)*P.hand,L=Math.hypot(s.vx,s.vy,s.vz)||1,good=s.vz/L-f*s.vx/L*.7+Math.abs(s.vy/L)*(s.vz<0?.15:.35);
    if(this.phase==='serve'&&this.server===i&&this.t-this.pt>.55){this.doServe(i,s);return'serve'}
    const c=this.con;if(this.phase==='rally'&&c?.ok&&this.st.by!==i&&!P.sw&&!P.done){const W=this.ai[i]!=null?.25:this.W[i],e=s.t-c.t;if(Math.abs(e)<=W&&good<-.1&&this.ai[i]==null){P.pend={s,W};return'pend'}if(Math.abs(e)<=W){P.pend=null;P.sw={s,rx:this.t,e:e/W,th:cl(c.t+e*.42,c.bt+.03,c.t+.12)};this.emit('swing',i,P.sw.th);return'hit'}if(good<-.1&&this.ai[i]==null)return'back';if(e>W)P.done=true;this.emit('whiff',i,s,e<0?'早':'晚');return'whiff'}
    if(good<-.1||this.phase==='rally'&&(P.done||this.st.by===i&&this.t-this.hT<.9)||this.phase==='dead')return'back';this.emit('whiff',i,s,'');return'air'}
  // 手機揮拍：swing.js 已經確定是往前打。這裡只看離球近不近，太早太晚都先等一下，後面有真的打到就不提
  phone(i,s,P){if(this.phase==='serve'){if(this.server!==i||this.t-this.pt<.55)return'back';P.sv={s,t:this.t+.24};return'serve'}
    const c=this.con;if(this.phase!=='rally'||!c?.ok||this.st.by===i||P.done)return'back';const W=this.W[i],e=s.t-c.t;
    if(Math.abs(e)<=W){P.ea=P.pend=null;P.sw={s,rx:this.t,e:e/W,th:cl(c.t+e*.42,c.bt+.03,c.t+.12)};this.emit('swing',i,P.sw.th);return'hit'}
    if(e<0){if(e>-.6)P.ea={s,t:this.t+.36,w:'早'}}else P.ea={s,t:this.t+.2,w:'晚'};return'back'}
  // 玩家手上現在是正拍還是反拍（1／-1），球員會自己站到對的位置；0 就自動選
  grip(i,v){const P=this.P[i],c=this.con;P.pf=v;if(!v||P.sw||P.fh===v>0)return;P.fh=v>0;if(this.phase==='rally'&&c?.ok&&this.st.by!==i&&!P.done)P.tx=(i?-1:1)*((i?-c.x:c.x)-off(P))}
  // 練習用發球機
  feed(){const hi=this.wasHi=!!this.drill.hi,p={x:(Math.random()-.5)*.3,y:1.02,z:-(HZ+.22)},w={wx:-60,wy:0,wz:0},v=plan(p,(Math.random()-.5)*.7,hi?1.06:.95,hi?.68:.54,w,.035);this.begin(1,{...p,vx:v.vx,vy:v.vy,vz:v.vz,...w},false,{pw:.3,q:1,smash:false,up:.2,kd:hi?0:1})}
  doServe(i,s){this.P[i].sv=null;const p=this.hand(i),S=i?-1:1,L=Math.hypot(s.vx,s.vy,s.vz)||1,lat=s.aim??cl(s.vx/L*1.1,-1,1),up=s.up??s.vy/L,pw=cl(s.p,0,1),kd=kind(1,up,s.vx/L,pw),w=this.spin(i,up*.8+.12,s.vx/L,pw*.75,kd),v=serve(p,i,S*lat*.5,-S*lerp(.72,1.12,pw),w,pw);
    this.begin(i,{...p,vx:v.vx,vy:v.vy,vz:v.vz,...w},true,{pw,q:1,smash:false,up,kd,lat:s.vx/L,tl:tilt(kd,s.vy/L)})}
  spin(i,up,lat,p,kd){const d=i?1:-1,a=(40+up*(130+430*p))*(kd===3||kd===7?1.25:1);return{wx:d*a,wy:-lat*(30+150*p)*(kd===4?2.1:kd===8?1.4:1),wz:0}}
  begin(i,b,sv,info){this.aw2=null;this.hT=this.t;Object.assign(this.b,mk(b));this.st={by:i,sv,own:!sv,hit:false,net:false,n:this.rally,kd:info.kd,und:info.und};{const F=FAM[info.kd]??0,p=this.P[i];p.rep=p.fam===F?(p.rep||0)+1:0;p.fam=F}this.rally++;this.phase='rally';this.P[i].sw=null;for(const p of this.P){p.done=false;p.pend=null;p.ea=null}this.look();this.emit('hit',i,{...info,sv,n:this.st.n,v:Math.hypot(b.vx,b.vy,b.vz),b:K.map(k=>this.b[k])})}
  look(){const r=1-this.st.by,c=meet(this.b,r);if(c.ok){c.t+=this.t;c.bt+=this.t}this.con=c;const P=this.P[r];if(c.ok){const lx=r?-c.x:c.x,px=P.x*(r?-1:1);P.fh=P.pf?P.pf>0:(lx-px)*P.hand>-.12;P.tx=(r?-1:1)*(lx-off(P));P.tz=Math.abs(c.z)+.24}
    if(this.ai[r]!=null&&c.ok){const a=LEVEL[this.ai[r]],v=Math.hypot(this.b.vx,this.b.vz),need=Math.abs(P.tx-P.x)/a.mv-(c.t-this.t),s=read(this.b,1-r),ad=1/(1+.55*(this.P[1-r].rep||0)),low=c.y<TY+.12?.5:0,net=(s.bk*.9+low)*a.rb*ad,lng=(s.tp*.6+s.sd*.6)*a.rb*ad,miss=a.ms*(.5+Math.max(0,v-6)*.2)+Math.max(0,need)*1.1+Math.min(.06,this.rally*.0025),r1=Math.random(),r2=Math.random();P.ai={t:r1<miss*.4?c.t+.34:c.t+gauss()*a.sg,rd:s,bad:r2<net?'net':r2<net+lng?'long':r1>=miss*.4&&r1<miss?(Math.random()<.5?'net':'long'):0}}}
  // 某時刻的球（補償手機到平板的傳輸時間）
  past(t){const h=this.hist;for(let i=h.length-1;i>=0;i--)if(h[i].t<=t+DT*.5)return h[i];return h[0]||{t:this.t,...this.b}}
  strike(i){const P=this.P[i],sw=P.sw,c=this.con;P.sw=null;P.done=true;const reach=Math.abs(off(P)*(i?-1:1)+P.x-c.x);if(reach>(this.ai[i]!=null?.55:1.2)){this.emit('whiff',i,sw.s,'遠');return}
    const p=this.past(sw.th),A=ASSIST[this.assist[i]],s=sw.s,L=Math.hypot(s.vx,s.vy,s.vz)||1,up=s.up??s.vy/L,lat=s.vx/L,pw=cl(s.p,0,1),S=i?-1:1,f=(P.fh?1:-1)*P.hand,a=sw.e,ai=this.ai[i]!=null,inc=-p.wx*(i?-1:1);
    const smash=pw>.62&&up>-.55&&(ai?p.y>TY+.24:up<.48&&Math.max(p.y,c.y)>HI),ab=Math.abs(a),ea=Math.max(0,ab-A.tol)/(1-A.tol)*A.err,kd=kind(0,up,lat,pw,smash);let und=0;
    let lx=s.aim??cl(f*a*.55+(lat+f*.4)*.34,-.6,.6),dz=kd===5?.50:lerp(.78,1.12,pw)+(up<-.25?-.10:0),T=smash?lerp(.27,.19,pw):kd===5?.57:lerp(.60,.27,Math.pow(pw,.8))*(up<-.25?1.22:kd===2?1.06:1);
    let w=this.spin(i,up,lat,pw,kd),dv=0;if(ea>0){lx+=(Math.random()-.5)*1.1*ea;if(Math.random()<.55)dz+=ea*(.25+Math.random()*.5);else dv=-ea*(.8+Math.random()*1.4)}
    // 來球下旋卻平平打，球容易下網；來球上旋又往下切，球容易飄長（輕鬆模式不影響）
    if(s.bad){if(s.bad==='long')dz+=.40+Math.random()*.5;else dv=-(1.1+Math.random())}
    if(!ai&&this.assist[i]){const bk=cl((inc-40)/170,0,1),tp=cl((-inc-220)/200,0,1);if(kd<2){dv-=bk*this.assist[i]*.75;und=bk>.3?1:0}if(up<-.25)dz+=tp*this.assist[i]*.16}
    const v=plan(p,S*lx,-S*dz,T,w,smash?.02:.035);this.begin(i,{x:p.x,y:p.y,z:p.z,vx:v.vx,vy:v.vy+dv,vz:v.vz,...w},false,{pw,q:1-ab,smash,up,late:a,kd,und,lat,tl:tilt(kd,s.vy/L),age:this.t-sw.th});
    // 補上已經過去的時間
    for(let t=sw.th;t<this.t-DT*.5;t+=DT)this.move()}
  // 對手平板傳來的擊球
  remote(i,m,lag){if(this.phase==='dead'&&this.lg>=0&&!this.over)this.next();if(m.n===0&&this.phase!=='rally')this.rally=0;this.rally=m.n;const b={};K.forEach((k,j)=>b[k]=m.b[j]);this.begin(i,b,!!m.sv,m);for(let t=0;t<Math.min(lag,.35);t+=DT)this.move()}
  move(){const b=this.b;step(b,DT,(e,x,z,v)=>this.touch(e,x,z,v))}
  touch(e,x,z,v){this.emit(e,x,z,v);const s=this.st;if(!s||this.phase!=='rally')return;const by=s.by,side=z>0?0:1;if(e==='cord'||e==='net'){s.net=e;return}
    if(e==='table'){if(!s.own){if(side===by)s.own=true;else this.end(1-by,'發球失誤')}else if(!s.hit){if(side!==by){s.hit=true;if(s.sv&&s.net==='cord')this.end(-1,'觸網重發')}else this.end(1-by,s.net?'掛網':'沒過網')}else this.end(by,side===by?'得分':'沒接到')}
    else if(e==='floor')this.end(s.hit?by:1-by,s.hit?'沒接到':s.net?'掛網':'出界')}
  // 由「該接球的那一方」的裝置判定；只有主機記分
  end(win,why){const by=this.st.by;if(this.drill){this.phase='dead';this.lg=-1;this.dt=this.t+.45;this.emit('drill',by,win,why);return}if(!this.loc[1-by]){this.aw2??={win,why,t:this.t};return}if(!this.host){this.emit('claim',win,why,this.rally);this.phase='dead';this.dt=this.t+9;return}this.award(win,why)}
  award(win,why){if(this.phase==='dead'&&this.host&&this.dt<1e8&&this.aw===this.rally+'|'+this.score)return;this.phase='dead';if(win>=0)this.score[win]++;let g=-1;const[a,b]=this.score;if(Math.max(a,b)>=11&&Math.abs(a-b)>=2){g=a>b?0:1;this.games[g]++}const over=g>=0&&this.games[g]>this.best/2;this.fin(win,why,g,over);this.emit('sync',{s:this.score,g:this.games,gn:this.gn,win,why,gw:g,over})}
  fin(win,why,g,over){this.phase='dead';this.lg=g;this.over=over;this.dt=this.t+(over?1e9:g>=0?4.2:win<0?1.5:2.1);this.aw=this.rally+'|'+this.score;this.emit('point',win,why,g,over)}
  apply(m){this.score=[...m.s];this.games=[...m.g];this.gn=m.gn;this.fin(m.win,m.why,m.gw,m.over)}
  next(){this.lg=-1;this.gn++;this.score=[0,0];this.emit('newgame')}
  tick(dt){this.acc=Math.min(this.acc+dt,.1);while(this.acc>=DT){this.acc-=DT;this.sub()}}
  sub(){this.t+=DT;const t=this.t;
    if(this.phase==='serve'){const s=this.server,q=this.P[s].sv;if(q&&(t>=q.t||q.s.fin)){this.P[s].sv=null;if(q.s.p>=.10){this.doServe(s,q.s);return}}Object.assign(this.b,mk(this.hand(s)));if(this.drill&&t>this.aiT){this.feed();return}if(this.ai[s]!=null&&t>this.aiT){const a=LEVEL[this.ai[s]],p=lerp(...a.pw,Math.random());this.swing(s,{t,p,vx:(Math.random()-.5)*2.6*a.sp,vy:(Math.random()-.45)*2.6*a.sp,vz:1,aim:(Math.random()-.5)*1.7*(.4+a.ag*.6)})}}
    else if(this.b.y>-.5)this.move();
    if(this.phase==='rally'){const h=this.hist;h.push({t,...this.b});if(h.length>110)h.shift();const r=1-this.st.by,P=this.P[r];if(P.ai&&this.ai[r]!=null&&t>=P.ai.t-.10&&!P.sw&&!P.done&&P.ai.t<1e8){const a=LEVEL[this.ai[r]],c=this.con,hi=c.y>TY+.26,p=cl(lerp(...a.pw,Math.random())+(hi?a.ag*.35:0),0,1),o=this.P[1-r],ox=(r?-1:1)*o.x,aim=Math.random()<a.ag?-Math.sign(ox||Math.random()-.5)*(.25+.35*Math.random()):(Math.random()-.5)*.8;const at=P.ai.t,z=Math.random(),bk=P.ai.rd?.bk||0,cut=a.cut+bk*.22,fast=Math.hypot(this.b.vx,this.b.vz)>6.5;P.ai.t=1e9;const w=!hi&&!fast&&z<a.sh?{p:.05+Math.random()*.12,vx:(Math.random()-.5)*.6,vy:-1.1}:!hi&&z<a.sh+cut?{p:Math.min(p,.5)*.8+.1,vx:Math.random()<.4?(Math.random()<.5?-1.3:1.3):(Math.random()-.5)*.6,vy:-1.1-Math.random()*.6}:{p,vx:(Math.random()-.5)*1.2*a.sp,vy:Math.max(.1,bk*.6)+Math.random()*1.1*a.sp};this.swing(r,{t:at,bad:P.ai.bad,vz:1,aim,...w})}
      // 引拍後面會接著真的揮拍，所以等一下，沒有下一拍才算「太早」
      if(P.ea&&t>=P.ea.t){const{s,w}=P.ea;P.ea=null;if(s.p>=.35&&!P.sw&&!P.done)this.emit('whiff',r,s,w)}
      if(P.pend&&!P.sw&&!P.done&&t>this.con.t+.07){const{s,W}=P.pend,e=s.t-this.con.t;P.pend=null;P.sw={s,rx:t-1,e:cl(e/W,-1,1),th:this.con.t+.05,pd:1};this.emit('swing',r,P.sw.th)}
      if(P.sw&&t>=P.sw.th&&(P.sw.s.fin!==false||t>=P.sw.rx+.075)){const w=P.sw;if(w.s.ph){w.e=cl((w.s.t-this.con.t)/this.W[r],-1,1);
        // 球還沒到就輕輕動一下，多半只是在調整位置：先記著，後面有真的揮就用後面的
        if(!w.pd&&w.s.p<.16&&w.e<-.3){P.pend={s:w.s,W:this.W[r]};P.sw=null}}if(P.sw)this.strike(r)}}
    if(this.host&&this.aw2&&this.phase==='rally'&&t>this.aw2.t+2.2){const a=this.aw2;this.aw2=null;this.award(a.win,a.why)}
    if(this.phase==='dead'&&t>this.dt&&!this.over){if(this.lg>=0)this.next();this.toServe()}
    for(let i=0;i<2;i++){const P=this.P[i],rc=this.phase==='rally'&&this.st.by!==i&&this.con?.ok,sv=this.phase==='serve'&&this.server===i;let x=P.x,z=P.z;if(rc){x=P.tx;z=P.tz}else if(sv){x=(i?1:-1)*.12;z=HZ+.46}else if(this.phase!=='dead'){x=P.x*.35;z=HZ+.55}const mv=(this.ai[i]!=null?LEVEL[this.ai[i]].mv:3.5)*DT;const vt=cl((x-P.x)*9*DT,-mv,mv);P.v=(P.v||0)+(vt/DT-(P.v||0))*.12;P.x+=P.v*DT;P.z+=cl(z-P.z,-2.4*DT,2.4*DT)}}
}
