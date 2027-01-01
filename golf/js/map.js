// 洞的平面圖（螢幕右上角和手機都用這個）
const C={deep:[52,98,38],rough:[74,128,48],fair:[126,186,74],tee:[126,186,74],fringe:[126,186,74],green:[176,224,110],sand:[242,222,168],water:[72,150,186],ob:[46,88,34]};
export class Map2{
  constructor(H){this.H=H;const[px,pz]=H.pin,L=Math.hypot(px,pz),a=this.a=Math.atan2(px,-pz);this.c=Math.cos(a);this.s=Math.sin(a);// 轉成果嶺在上面
    let u0=0,u1=0;for(const p of[...H.path,H.green]){const[u]=this.uv(p[0],p[1]);u0=Math.min(u0,u);u1=Math.max(u1,u)}const m=34;this.u0=u0-m;this.u1=u1+m;this.v0=-20;this.v1=L+30;const k=this.k=Math.min(1.4,520/(this.v1-this.v0)),w=this.w=Math.round((this.u1-this.u0)*k),h=this.h=Math.round((this.v1-this.v0)*k);
    const c=this.cv=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const[x,z]=this.xz(this.u0+(i+.5)/k,this.v1-(j+.5)/k),q=C[H.at(x,z)]||C.deep,o=(j*w+i)*4;d[o]=q[0];d[o+1]=q[1];d[o+2]=q[2];d[o+3]=255}g.putImageData(im,0,0);
    for(const t of H.trees){const[u,v]=this.uv(t.x,t.z);g.fillStyle='rgba(28,62,24,.85)';g.beginPath();g.arc((u-this.u0)*k,(this.v1-v)*k,2.5*t.s*k,0,7);g.fill()}}
  uv(x,z){return[x*this.c+z*this.s,x*this.s-z*this.c]}
  xz(u,v){return[u*this.c+v*this.s,u*this.s-v*this.c]}
  // 畫到 canvas：balls [[x,z,顏色,是不是輪到他]]、aim 目標點
  draw(cv,{balls=[],aim=null,line=null}={}){const D=Math.min(3,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;if(cv.width!==Math.round(W*D)||cv.height!==Math.round(H*D)){cv.width=Math.round(W*D);cv.height=Math.round(H*D)}const g=cv.getContext('2d');g.setTransform(D,0,0,D,0,0);g.fillStyle='rgb(46,88,34)';g.fillRect(0,0,W,H);const s=Math.min(W/this.w,H/this.h),ox=(W-this.w*s)/2,oy=(H-this.h*s)/2;g.drawImage(this.cv,ox,oy,this.w*s,this.h*s);const P=(x,z)=>{const[u,v]=this.uv(x,z);return[ox+(u-this.u0)*this.k*s,oy+(this.v1-v)*this.k*s]};
    if(line&&line.length>1){g.strokeStyle='#ffd21f';g.lineWidth=2.5;g.beginPath();line.forEach((p,i)=>{const q=P(p[0],p[2]??p[1]);i?g.lineTo(...q):g.moveTo(...q)});g.stroke()}
    const b=balls.find(b=>b[3]);if(aim&&b){const p=P(b[0],b[1]),q=P(...aim);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();g.setLineDash([]);g.beginPath();g.arc(...q,5,0,7);g.stroke()}
    const f=P(...this.H.pin);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(...f);g.lineTo(f[0],f[1]-15);g.stroke();g.fillStyle='#e8321f';g.beginPath();g.moveTo(f[0],f[1]-16);g.lineTo(f[0]+11,f[1]-12);g.lineTo(f[0],f[1]-8);g.fill();
    for(const q of[...balls].sort((a,b)=>!!a[3]-!!b[3])){const p=P(q[0],q[1]);g.fillStyle=q[2];g.strokeStyle='#10231a';g.lineWidth=2;g.beginPath();g.arc(...p,q[3]?6:4.5,0,7);g.fill();g.stroke()}}
}
