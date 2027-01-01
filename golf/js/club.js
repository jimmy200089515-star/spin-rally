// 手機當球桿：從姿態和角速度判斷上桿、下桿、觸球。純計算，可以單獨測
import{qm,qr}from'../../js/swing.js';
const inv=q=>[-q[0],-q[1],-q[2],q[3]],cl=(v,a,b)=>v<a?a:v>b?b:v,D=180/Math.PI;
const rv=q=>{let[x,y,z,w]=q;if(w<0){x=-x;y=-y;z=-z;w=-w}const s=Math.hypot(x,y,z);if(s<1e-7)return[2*x,2*y,2*z];const a=2*Math.atan2(s,w)/s;return[x*a,y*a,z*a]};
// 滿力的角速度（度／秒）。一般揮桿、推桿
export const FULL={soft:430,mid:620,hard:860},PUTT={soft:95,mid:130,hard:175};
export class Club{
  constructor(){this.on=false;this.putt=false;this.force='mid';this.q=null;this.ang=0}
  // 按住按鈕：記住握桿的姿勢
  arm(t,putt){this.on=true;this.putt=putt;this.S=[0,0,0];this.a=null;this.ang=0;this.top=0;this.pk=0;this.w=[];this.t0=t;this.q0=this.q;this.lq=this.q;this.lt=t;this.down=false}
  // q 姿態、g 陀螺儀的角速度大小（度／秒，沒有就 null）。觸球時回傳 {p 力道, f 桿面}
  feed(t,q,g){if(!q)return null;const lq=this.lq||q;let d=rv(qm(q,inv(lq))),dt=Math.max(.004,t-(this.lt||t-.016));const m=Math.hypot(...d);this.q=q;this.lq=q;this.lt=t;if(!this.on)return null;if(!this.q0){this.q0=q;return null}
    const w=Math.max(m*D/dt*(dt>.011?1:.8),g||0);this.w.push([t,Math.min(w,2200)]);while(this.w.length&&t-this.w[0][0]>.20)this.w.shift();
    for(let i=0;i<3;i++)this.S[i]+=d[i];const L=Math.hypot(...this.S),mn=this.putt?.045:.30;
    if(!this.a){if(L<mn)return null;this.a=this.S.map(x=>x/L)}
    let an=this.S[0]*this.a[0]+this.S[1]*this.a[1]+this.S[2]*this.a[2];
    if(an>this.top){this.top=an;if(!this.down&&L>mn*1.5)this.a=this.a.map((x,i)=>x*.8+this.S[i]/L*.2);const k=Math.hypot(...this.a);this.a=this.a.map(x=>x/k)}
    this.ang=an;const back=this.top-an;if(back>(this.putt?.03:.20))this.down=true;if(!this.down){this.pk=0;return null}
    // 下桿：回到接近握桿的位置就是觸球
    this.pk=Math.max(...this.w.map(x=>x[1]));if(this.top>=(this.putt?.06:.55)&&an<=this.top*(this.putt?.05:.14)&&this.pk>(this.putt?9:110))return this.hit(q);
    // 停在半路：當成重來
    if(t-this.t0>.3&&w<(this.putt?2:12)&&back>mn&&this.w.length>5&&this.w.every(x=>x[1]<(this.putt?4:25)))this.arm(t,this.putt);
    return null}
  hit(q){this.on=false;const F=(this.putt?PUTT:FULL)[this.force]||620,p=this.pk/F;return{p:cl(this.putt?p:p<.3?p:.3+(p-.3)*.95,.03,1.12),f:this.face(q)}}
  // 桿面：沿著手機長邊的軸轉了多少。往右開是正的
  face(q){const y=qr(this.q0,[0,1,0]),r=rv(qm(q,inv(this.q0))),a=(r[0]*y[0]+r[1]*y[1]+r[2]*y[2])*D*(y[1]>0?-1:1),dz=7,s=Math.sign(a);return cl(s*Math.max(0,Math.abs(a)-dz)/42,-1,1)}
  // 放開按鈕：如果剛剛就是一路揮過去，沒有先往後拉，也算數
  release(){if(!this.on)return null;this.on=false;const pk=this.w.length?Math.max(...this.w.map(x=>x[1])):0;if(!this.down&&!this.putt&&this.top>1.0&&pk>240){this.pk=pk;this.on=true;const h=this.hit(this.q);h.f*=.5;return h}return null}
}
