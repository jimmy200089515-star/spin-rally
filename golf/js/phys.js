// 球的飛行、彈跳、滾動、進洞。純計算
import{rng}from'./course.js';
export const R=.0214,G=9.81,CUP=.054;const RHO=1.2,A=Math.PI*R*R,KM=.5*RHO*A/.0459;
// 桿：v 滿力球速、a 起飛角、s 倒旋（轉／分）、len 桿長
export const CLUBS=[{id:'1W',n:'一號木桿',v:69,a:12.5,s:2700,len:1.12,k:'wood'},{id:'3W',n:'三號木桿',v:62.5,a:14,s:3600,len:1.07,k:'wood'},{id:'5I',n:'五號鐵桿',v:54.5,a:16.5,s:5000,len:.97,k:'iron'},{id:'7I',n:'七號鐵桿',v:48.5,a:20,s:6400,len:.94,k:'iron'},{id:'9I',n:'九號鐵桿',v:42.5,a:26,s:7800,len:.91,k:'iron'},{id:'PW',n:'劈起桿',v:37,a:32,s:8600,len:.90,k:'iron'},{id:'SW',n:'沙坑桿',v:28.5,a:42,s:8400,len:.89,k:'iron'},{id:'PT',n:'推桿',v:0,a:0,s:0,len:.86,k:'putt'}];
export const LIE={tee:{v:1,s:1,n:'發球台'},fair:{v:1,s:1,n:'球道'},fringe:{v:.97,s:.9,n:'果嶺邊'},green:{v:1,s:1,n:'果嶺'},rough:{v:.9,s:.6,n:'長草'},deep:{v:.76,s:.4,n:'樹林長草'},sand:{v:.70,s:.7,n:'沙坑'}};
export const lieK=(c,s)=>{const L=LIE[s]||LIE.fair;return s==='sand'&&(c.id==='SW'||c.id==='PW')?{v:.93,s:.9}:s==='rough'&&c.k==='wood'?{v:.82,s:.5}:L};
const SURF={tee:[.32,.45,.24],fair:[.32,.45,.24],fringe:[.28,.5,.15],green:[.30,.42,.060],rough:[.22,.7,.36],deep:[.17,.9,.62],sand:[.05,1.4,1.5],ob:[.2,.7,.5]}; // 彈性、摩擦、滾動阻力
export const ROLL=k=>SURF[k][2];
// 風：高度越高越強
export function launch(dir,club,sp,face,lie={v:1,s:1}){const a=club.a*Math.PI/180,d=dir+face*.085,v=sp*lie.v,c=Math.cos(a)*v;const ax=-face*.42,w=club.s*lie.s*Math.PI/30*(.55+.45*sp/club.v); // face>0 往右
  const fx=Math.sin(d),fz=-Math.cos(d);// 倒旋軸在飛行方向的右手邊；傾斜後產生側旋
  const rx=-fz,rz=fx;return{vx:fx*c,vy:Math.sin(a)*v,vz:fz*c,wx:rx*w*Math.cos(ax),wy:w*Math.sin(ax),wz:rz*w*Math.cos(ax)}}
export class Ball{
  constructor(H,x,z){this.H=H;this.x=x;this.z=z;this.y=H.h(x,z)+R;this.vx=this.vy=this.vz=this.wx=this.wy=this.wz=0;this.st='rest';this.easy=1}
  hit(L){Object.assign(this,L);this.st=this.vy>.3?'air':'roll';this.t=0;this.nb=0;this.slow=0;this.land=null;this.safe=[this.x,this.z];this.from=[this.x,this.z];this.tc=new Set;this.r=rng(((this.x*977+this.z*131+this.vx*7919)|0)>>>0)}
  // 推進 dt 秒；ev(種類, 強度)
  step(dt,W,ev){const H=this.H;this.t+=dt;if(this.st==='air'){const g=H.h(this.x,this.z),hh=Math.max(0,this.y-g),k=Math.min(1.25,.45+hh*.035),ux=this.vx-W[0]*k,uy=this.vy,uz=this.vz-W[1]*k,V=Math.hypot(ux,uy,uz)||1e-6,om=Math.hypot(this.wx,this.wy,this.wz),S=om*R/V,Cd=.225+.20*Math.min(.6,S),Cl=Math.min(.30,.62*Math.pow(S,.62)),D=KM*Cd*V,L=om>1?KM*Cl*V/om:0;
      const ax=-D*ux+L*(this.wy*uz-this.wz*uy),ay=-D*uy+L*(this.wz*ux-this.wx*uz)-G,az=-D*uz+L*(this.wx*uy-this.wy*ux);const ox=this.x,oz=this.z;
      this.x+=this.vx*dt+ax*dt*dt/2;this.y+=this.vy*dt+ay*dt*dt/2;this.z+=this.vz*dt+az*dt*dt/2;this.vx+=ax*dt;this.vy+=ay*dt;this.vz+=az*dt;const e=Math.exp(-dt*.045);this.wx*=e;this.wy*=e;this.wz*=e;
      if(hh<14)this.hitTree(ev);this.pole(ox,oz,ev);
      const gy=H.h(this.x,this.z);if(this.y-R<=gy){const s=H.at(this.x,this.z);if(s==='water'){this.y=H.wl;return this.end('water',ev)}this.y=gy+R;this.bounce(s,ev)}else if(H.dW(this.x,this.z)<0&&this.y<H.wl)return this.end('water',ev);
      if(this.y<-60)return this.end('ob',ev)}
    else if(this.st==='roll')this.roll(dt,ev);
    if(this.st!=='air'&&this.st!=='roll')return this.st;if(H.dW(this.x,this.z)>2.2&&H.at(this.x,this.z)!=='ob')this.safe=[this.x,this.z];if(this.t>70)this.end('rest',ev);return this.st}
  bounce(s,ev){const H=this.H,[nx,ny,nz]=H.n(this.x,this.z),[e0,mu]=SURF[s]||SURF.rough,vn=this.vx*nx+this.vy*ny+this.vz*nz;if(vn>=0)return;if(!this.land)this.land=[this.x,this.z];const iv=-vn,e=e0*(iv>12?.72:iv>5?.86:1)*(s==='green'&&iv>9?.8:1);let tx=this.vx-vn*nx,ty=this.vy-vn*ny,tz=this.vz-vn*nz;
    // 接觸點滑動速度 = 切線速度 + ω×(-R n)
    const sx=tx-R*(this.wy*nz-this.wz*ny),sy=ty-R*(this.wz*nx-this.wx*nz),sz=tz-R*(this.wx*ny-this.wy*nx),sl=Math.hypot(sx,sy,sz)||1e-6,j=Math.min(mu*(1+e)*iv,sl*2/7),a=j/sl;
    tx-=sx*a;ty-=sy*a;tz-=sz*a;const q=2.5*a/R; // 轉動跟著改變：Δω = (-n R × J) / I
    const jx=-sx*q,jy=-sy*q,jz=-sz*q;this.wx+=-(ny*jz-nz*jy);this.wy+=-(nz*jx-nx*jz);this.wz+=-(nx*jy-ny*jx);
    const dig=Math.min(1,iv/16),soft=s==='sand'?.25:s==='deep'?.5:s==='rough'?.62:s==='green'?1-.34*dig:1-.42*dig;this.vx=tx*soft+nx*iv*e;this.vy=ty*soft+ny*iv*e;this.vz=tz*soft+nz*iv*e;this.nb++;ev?.('bounce',iv,s);
    if(iv*e<.55||s==='sand'){this.st='roll';const k=this.vx*nx+this.vy*ny+this.vz*nz;this.vx-=k*nx;this.vy-=k*ny;this.vz-=k*nz}}
  roll(dt,ev){const H=this.H,s=H.at(this.x,this.z);if(s==='water')return this.end('water',ev);const[nx,ny,nz]=H.n(this.x,this.z,.06),sp=Math.hypot(this.vx,this.vz);
    // 下坡加速度（滾動的球是 5/7）
    const gx=G*nx*ny*5/7,gz=G*nz*ny*5/7,f=(SURF[s]||SURF.rough)[2]*G;let vx=this.vx+gx*dt,vz=this.vz+gz*dt;const v=Math.hypot(vx,vz),d=f*dt;if(v<=d||(sp<.05&&Math.hypot(gx,gz)<f)){this.slow+=dt;vx=vz=0;if(this.slow>.05){this.vx=this.vz=this.vy=0;return this.end(s==='ob'?'ob':'rest',ev)}}else{const k=(v-d)/v;vx*=k;vz*=k;this.slow=0}
    this.vx=vx;this.vz=vz;const ox=this.x,oz=this.z;this.x+=vx*dt;this.z+=vz*dt;const gy=H.h(this.x,this.z);
    if(gy+R<this.y-.03-Math.hypot(vx,vz)*dt*.8){this.st='air';this.vy=0;return}this.y=gy+R;this.cup(ox,oz,ev)}
  cup(ox,oz,ev){const[px,pz]=this.H.pin,rc=CUP*(1+.75*this.easy),dx=this.x-ox,dz=this.z-oz,L=dx*dx+dz*dz;if(L<1e-12)return;const k=Math.max(0,Math.min(1,((px-ox)*dx+(pz-oz)*dz)/L)),d=Math.hypot(ox+dx*k-px,oz+dz*k-pz);if(d>rc)return;const v=Math.hypot(this.vx,this.vz),mx=(1.55+1.0*this.easy)*Math.sqrt(Math.max(0,1-(d/rc)**2))+.25;
    if(v<mx){this.x=px;this.z=pz;this.y=this.H.pinY-.06;return this.end('in',ev)}
    if(!this.lip){this.lip=1;const s=((px-ox)*dz-(pz-oz)*dx)>0?1:-1,a=s*.5*(d/rc+.3),c=Math.cos(a),n=Math.sin(a),q=this.vx;this.vx=(q*c-this.vz*n)*.72;this.vz=(q*n+this.vz*c)*.72;ev?.('lip',v)}}
  // 旗桿
  pole(ox,oz,ev){const[px,pz]=this.H.pin,y=this.y-this.H.pinY;if(y<0||y>2.2||this.pl)return;const dx=this.x-ox,dz=this.z-oz,L=dx*dx+dz*dz;if(L<1e-9)return;const k=Math.max(0,Math.min(1,((px-ox)*dx+(pz-oz)*dz)/L));if(Math.hypot(ox+dx*k-px,oz+dz*k-pz)<.045){this.pl=1;this.vx*=-.12;this.vz*=-.12;this.vy*=.4;this.wx=this.wy=this.wz=0;ev?.('pole',5)}}
  hitTree(ev){for(const t of this.H.trees){const dx=this.x-t.x,dz=this.z-t.z,r=3.1*t.s;if(dx>r||dx<-r||dz>r||dz<-r||this.tc.has(t))continue;const y=this.y-t.y,H=7.4*t.s,d=Math.hypot(dx,dz);if(y>H||y<0)continue;const rr=y<H*.32?.3:r*Math.sqrt(Math.max(0,1-((y-H*.64)/(H*.38))**2));if(d<rr){this.tc.add(t);if(y<H*.32){const n=[dx/d,dz/d],k=this.vx*n[0]+this.vz*n[1];this.vx=(this.vx-1.6*k*n[0])*.5;this.vz=(this.vz-1.6*k*n[1])*.5}else if(this.r()<.72){const k=.18+.34*this.r();this.vx=this.vx*k+(this.r()-.5)*3;this.vz=this.vz*k+(this.r()-.5)*3;this.vy=this.vy*.35-1}else continue;this.wx*=.2;this.wy*=.2;this.wz*=.2;ev?.('tree',3)}}}
  end(s,ev){this.st=s;ev?.(s,0);return s}
}
export const DT=1/240;
// 直接算到停。cut：第一次落地就停
export function sim(H,x,z,L,W,{easy=0,cut=false,trace,dt=1/120}={}){const b=new Ball(H,x,z);b.easy=easy;b.hit(L);let n=0;const m=Math.max(1,Math.round(6/(dt*120)));while((b.st==='air'||b.st==='roll')&&n++<7000){b.step(b.st==='air'?dt:DT*1.5,W);if(trace&&n%m===0)trace.push([b.x,b.y,b.z]);if(cut&&b.nb)break}return b}
// 力道 → 球速。力道 70% 就是大約 70% 的距離
const FLAT={h:()=>0,n:()=>[0,1,0],at:()=>'fair',dW:()=>1e9,trees:[],pin:[1e6,1e6],pinY:0,wl:-1e3};
const TB=CLUBS.map(c=>{if(c.k==='putt')return null;const T=[[0,0]];for(let k=.2;k<=1.121;k+=.06){const b=sim(FLAT,0,0,launch(0,c,c.v*k,0),[0,0],{cut:true});T.push([Math.hypot(b.x,b.z),k])}return T});
export const carry=i=>{const T=TB[i];for(let k=1;k<T.length;k++)if(T[k][1]>=1){const a=T[k-1],b=T[k];return a[0]+(b[0]-a[0])*(1-a[1])/(b[1]-a[1])}return T.at(-1)[0]};
export const CARRY=CLUBS.map((c,i)=>c.k==='putt'?0:carry(i));
export const speedFor=(i,p)=>{const d=p*CARRY[i],T=TB[i];for(let k=1;k<T.length;k++)if(T[k][0]>=d){const a=T[k-1],b=T[k];return CLUBS[i].v*(a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]))}return CLUBS[i].v*T.at(-1)[1]};
// 推桿：平地上剛好滾 d 公尺的初速
export const puttV=d=>Math.sqrt(2*SURF.green[2]*G*Math.max(0,d));
export function putt(dir,d,face=0){const v=puttV(d),a=dir+face*.07;return{vx:Math.sin(a)*v,vy:0,vz:-Math.cos(a)*v,wx:0,wy:0,wz:0}}
// 推桿滿力距離：看離洞多遠自動換檔
export const puttMax=d=>[4,8,15,25,40].find(m=>m>=d*1.3)||60;
