// 手機感應 → 球拍姿態與揮拍。純計算，不碰畫面，方便測試
// 遊戲座標：x 右、y 上、-z 朝球桌。球拍座標：+y 拍頭、+z 正拍面（紅色）
const R=Math.PI/180,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qr=(q,v)=>{const[x,y,z,w]=q,[a,b,c]=v,i=w*a+y*c-z*b,j=w*b+z*a-x*c,k=w*c+x*b-y*a,l=-x*a-y*b-z*c;return[i*w-l*x-j*z+k*y,j*w-l*y-k*x+i*z,k*w-l*z-i*y+j*x]};
const ax=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]},cj=q=>[-q[0],-q[1],-q[2],q[3]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=v=>Math.hypot(v[0],v[1],v[2]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const E2G=ax(1,0,0,-Math.PI/2),FLIP=[0,1,0,0]; // 地球座標（東、北、上）→ 遊戲座標；FLIP 是繞拍柄轉半圈
export const toQ=(a,b,g)=>qm(E2G,qm(ax(0,0,1,a*R),qm(ax(1,0,0,b*R),ax(0,1,0,g*R))));
// 各門檻（公尺／秒）。TH：揮拍總速度；HF：手往前推的速度，換正反手、翻面時手沒有往前推，所以不算。靈敏度 k 會縮放
export const TH=1.35,HF=.62,TAU=.42,ARM=.16,PIV=.09;
export class Swing{
  constructor(on){this.on=on;this.k=1;this.hand=1;this.seq=0;this.q=[0,0,0,1];this.sg=0;this.fx=1;this.cA=this.cB=0;this.reset()}
  // 重新定位
  reset(){this.ok=false;this.cal=0;this.hd=null;this.flip=false;this.why='';this.vI=[0,0,0];this.w=[0,0,0];this.h=[];this.st=0;this.s=null;this.fh=0;this.v=[0,0,0]}
  ori(a,b,g,t){const q=this.raw=toQ(a,b,g),h=this.h;h.push({q,t});while(h.length>5||h.length>2&&t-h[0].t>60)h.shift();
    if(h.length>1){const o=h[0],dt=(t-o.t)/1000;if(dt>.004){let d=qm(q,cj(o.q));if(d[3]<0)d=d.map(v=>-v);const s=len(d),k=2*Math.atan2(s,d[3])/dt/(s||1);this.w=[d[0]*k,d[1]*k,d[2]*k]}}
    if(!this.ok){this.find(t);if(!this.ok)return}
    this.q=qm(this.hd,this.flip?qm(q,FLIP):q);this.side();this.drift(t);if(!this.tm||t-this.tm>150)this.motion(null,null,null,t)}
  // 定位：手機打橫立起來（長邊水平、螢幕朝側面），拍頭指向平板，拿穩一下
  find(t){const q=this.raw,y=qr(q,[0,1,0]),z=qr(q,[0,0,1]),flat=Math.abs(y[1])<.45,edge=Math.abs(z[1])<.5,still=len(this.w)<.7;this.why=!flat?'tilt':!edge?'edge':!still?'move':'hold';
    if(flat&&edge&&still){this.t1??=t;this.cal=cl((t-this.t1)/900)}else{this.t1=null;this.cal=0}
    if(this.cal>=1){this.t1=null;this.set(y,z)}}
  // 不等定位，直接用目前的方向
  force(){if(this.raw&&!this.ok)this.set(qr(this.raw,[0,1,0]),qr(this.raw,[0,0,1]))}
  set(y,z){this.hd=ax(0,1,0,Math.atan2(y[0],-y[2]));const n=qr(this.hd,z);this.flip=n[0]*this.hand>0;this.ok=true;this.cal=1;this.vI=[0,0,0];this.st=0;this.fh=1;this.lost=false;this.D={m:0,x:0,z:0,X:0,Z:0,W:0,n:0}}
  // 目前擺的是正拍還是反拍：看哪一面朝前、拍頭在身體哪一側。1 正拍、-1 反拍、0 還分不出來
  side(){const n=qr(this.q,[0,0,1]),y=qr(this.q,[0,1,0]),s=-n[2]+.5*this.hand*y[0];this.sc=s;if(s>.30)this.fh=1;else if(s<-.30)this.fh=-1}
  // 拿穩、拍頭大致朝前時，慢慢修正方向漂移
  drift(){const y=qr(this.q,[0,1,0]),z=qr(this.q,[0,0,1]);if(len(this.w)>.35||Math.abs(y[1])>.35||Math.abs(z[1])>.45)return;const e=Math.atan2(y[0],-y[2]);if(Math.abs(e)<.35)this.hd=qm(ax(0,1,0,e*.012),this.hd)}
  // acc 線性加速度、ag 含重力加速度（手機座標）、m 角速度大小（弧度／秒）
  motion(acc,ag,m,t){const dt=cl((t-(this.tm??t-16))/1000,.001,.05);this.tm=t;if(!this.raw)return;const u=qr(cj(this.raw),[0,1,0]);
    // iPhone 與 Android 的加速度正負相反：先用重力方向判斷，再用揮拍時的離心力方向驗證
    if(ag){this.sg+=(cl(dot(acc?[ag[0]-acc[0],ag[1]-acc[1],ag[2]-acc[2]]:ag,u)/9.8,-1,1)-this.sg)*.1;if(!acc)acc=ag.map((x,i)=>x-Math.sign(this.sg||1)*9.81*u[i])}
    if(acc&&len(acc)>95)acc=acc.map(x=>x*95/len(acc)); // 突波
    if(!this.ok)return;const W=this.hd,wl=len(this.w),l=wl||1,k=m==null?1:cl(m/l,.6,1.7),w=qr(W,this.w).map(x=>x*k),y=qr(this.q,[0,1,0]),R_=cross(w,y);
    if(acc){const s=(this.sg<0?-1:1)*this.fx,wy=dot(w,y),wp=Math.max(0,dot(w,w)-wy*wy);if(wp>16){const c=Math.min(wp,300);this.cA+=acc[1]*s*c*dt;this.cB+=c*c*dt;if(this.cB>700){const e=this.cA/this.cB;this.est=e;if(e>.05){this.fx=-this.fx;this.cA=-this.cA*.5}else this.cA*=.5;this.cB*=.5}}
      const a=qr(qm(W,this.raw),acc),still=len(acc)<.9&&wl<.8;this.sl=still?(this.sl||0)+dt:0;const f=Math.exp(-dt/(this.sl>.06?.05:TAU));this.vI=this.vI.map((v,i)=>v*f+a[i]*s*dt);
      // 手機中心的速度扣掉繞手腕的轉動 = 手的速度；再加上拍頭的轉動 = 拍頭速度
      this.hv=this.vI.map((v,i)=>v-R_[i]*PIV);this.v=[0,1,2].map(i=>this.hv[i]+R_[i]*(PIV+ARM))}
    else{this.hv=null;this.v=R_.map(x=>x*ARM*2.2)}
    this.v[2]=-this.v[2];this.feed(t)}
  // 只有「往前打出去」才算揮拍：往後引拍、左右移拍、翻面都不會觸發
  feed(t){if(this.hv)this.dir();const v=this.v,S=len(v),E=v[2]+.5*Math.abs(v[1])+.2*Math.abs(v[0]),T=TH/this.k,h=this.hv,hf=h?-h[2]+.35*Math.abs(h[1])-.25*Math.abs(h[0]):9,ok=v[2]>.12*S&&(!h||-h[2]>.1);this.E=E;this.hf=hf;
    if(this.st===0){if(E>T&&ok&&hf>HF/this.k){this.st=1;this.t0=t;this.pk=0;this.av=[0,0,0];this.s={seq:++this.seq,t,fin:0};this.acc(t,E,S);this.on(this.s)}}
    else if(this.st===1){const up=E>this.pk;if(ok)this.acc(t,E,S);if(E<this.pk*.8||!ok||t-this.t0>220){this.s.fin=1;this.on(this.s);this.st=2}else if(up)this.on(this.s,1)}
    else if(t-this.t0>160&&(E<T*.55||v[2]<0))this.st=0}
  // 每次用力的動作，手往哪個方向去。正反拍平均起來應該朝前；一直偏一邊，多半是定位時方向拿錯了
  dir(){const x=this.hv[0],z=-this.hv[2],s=Math.hypot(x,z),d=this.D;if(s>d.m){d.m=s;d.x=x/s;d.z=z/s}else if(s<d.m*.5){if(d.m>1.15){const w=Math.min(d.m,3)**2;d.X=d.X*.86+d.x*w;d.Z=d.Z*.86+d.z*w;d.W=d.W*.86+w;d.n++}d.m=0}const h=Math.hypot(d.X,d.Z);this.lost=d.n>=7&&d.Z<.58*h&&h>.55*d.W}
  acc(t,E,S){const g=E*E;for(let i=0;i<3;i++)this.av[i]+=this.v[i]*g;if(E>this.pk){this.pk=E;this.s.pk=t-this.t0;this.s.pt=t;this.sp=S;const n=qr(this.q,[0,0,1]),l=len(this.v)||1,d=(n[0]*this.v[0]+n[1]*this.v[1]-n[2]*this.v[2])/l,f=d+this.sc*.6;this.s.fh=f>=0?1:-1;this.ny=n[1]*this.s.fh}
    const l=len(this.av)||1,s=this.s;s.v=this.av.map(x=>x/l);s.p=cl((this.sp*this.k-1.1)/4.9);
    // 揮的角度（正弦值，正往上、負往下）＋拍面仰角的影響；拍面稍微歪不算
    const y=s.v[1],o=Math.sign(this.ny)*Math.max(0,Math.abs(this.ny)-.36)*.9;s.face=this.ny;s.up=cl(y-o*(o*y>0?cl(1.5-Math.abs(y)*3):1),-1,1)}
}
