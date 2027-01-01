// 搖動偵測：要來回用力甩才算。走路、拿起來、換手都不會觸發
//  規則：加速度（扣掉重力）超過門檻，而且方向要一直反過來，0.75 秒內反轉 3 次以上才算開始搖；停下來或搖滿 1.1 秒就擲出去
export class Shake{
  constructor({onShake,onThrow}){this.f=onShake;this.g=onThrow;this.armed=false;this.gr=null;this.reset();this.h=e=>this.ev(e)}
  listen(){addEventListener('devicemotion',this.h)}
  reset(){this.pk=[];this.on=0;this.last=null;this.q=0;this.max=0}
  arm(v){if(v&&!this.armed){this.reset();this.t0=performance.now()+350}this.armed=v}
  ev(e){const a=e.acceleration,G=e.accelerationIncludingGravity;let x,y,z;if(a&&a.x!=null){x=a.x;y=a.y;z=a.z}else if(G&&G.x!=null){const g=this.gr||=[G.x,G.y,G.z];const k=.08;g[0]+=(G.x-g[0])*k;g[1]+=(G.y-g[1])*k;g[2]+=(G.z-g[2])*k;x=G.x-g[0];y=G.y-g[1];z=G.z-g[2]}else return;this.seen=true;this.feed(x,y,z,performance.now())}
  feed(x,y,z,t){if(!this.armed||t<this.t0)return;const m=Math.hypot(x,y,z),L=this.last;if(m>11){this.q=t;if(!L||(x*L.x+y*L.y+z*L.z)/(m*L.m)<-.35){if(L&&t-L.t<45)return;this.last={x,y,z,m,t};this.pk.push(t);this.pk=this.pk.filter(p=>t-p<750)}else if(m>L.m){L.x=x;L.y=y;L.z=z;L.m=m}this.max=Math.max(this.max,m)}
    if(this.last&&t-this.last.t>420&&!this.on){this.last=null;this.pk=[]}
    if(!this.on&&this.pk.length>=4)this.on=t;if(this.on){this.f?.(Math.min(1.2,m/26));if(t-this.on>1100||t-this.q>170){this.armed=false;const p=Math.min(1,this.max/40);this.reset();this.g?.(p)}}}
}
