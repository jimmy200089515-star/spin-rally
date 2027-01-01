// 球的物理：重力、空氣阻力、旋轉造成的弧線（馬格努斯力）、桌面摩擦彈跳、球網。單位公尺、秒
export const R=.02,TY=.76,HX=.7625,HZ=1.37,NET=.9125,NX=.915,G=9.81,DT=1/240;
const KD=.112,KL=.0056,E=.90,MU=.25,H=TY+R;
export const mk=o=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,...o});
// 只有空氣中的飛行
export function fly(b,dt){const{vx,vy,vz,wx,wy,wz}=b,V=Math.sqrt(vx*vx+vy*vy+vz*vz),k=KD*V,KM=KL*V/(V+.04*Math.sqrt(wx*wx+wy*wy+wz*wz)+1e-6); // 旋轉越強，升力越接近飽和
 
  b.vx+=(-k*vx+KM*(wy*vz-wz*vy))*dt;b.vy+=(-G-k*vy+KM*(wz*vx-wx*vz))*dt;b.vz+=(-k*vz+KM*(wx*vy-wy*vx))*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt}
// 桌面彈跳：法向恢復係數 0.90；切向依接觸點滑動速度算摩擦，上旋會往前竄、下旋會煞住
export function bounce(b){const vn=-b.vy,ux=b.vx+b.wz*R,uz=b.vz-b.wx*R,u=Math.sqrt(ux*ux+uz*uz);b.vy=vn*E;if(u>1e-6){const j=Math.min(MU*(1+E)*vn,u*.4),a=-j*ux/u,c=-j*uz/u;b.vx+=a;b.vz+=c;b.wx+=-1.5/R*c;b.wz+=1.5/R*a}}
export function step(b,dt,ev){const X=b.x,Y=b.y,Z=b.z;fly(b,dt);
  if((Z>0)!==(b.z>0)){const f=Z/(Z-b.z),y=Y+(b.y-Y)*f,x=X+(b.x-X)*f;if(Math.abs(x)<NX&&y<NET+R*.8&&y>TY-.02){
      if(y>NET-R*.35){b.vz*=.62;b.vx*=.8;b.vy=Math.abs(b.vy)*.25+.75;b.wx*=.4;b.y=NET+R*.8;ev?.('cord',x,y,0)}
      else{const v=Math.abs(b.vz);b.z=(Z>0?1:-1)*R*1.1;b.x=x;b.y=y;b.vz*=-.10;b.vx*=.25;b.vy=b.vy*.3;b.wx*=.2;b.wy*=.2;b.wz*=.2;ev?.('net',x,y,v)}}}
  if(Y>=H&&b.y<H&&b.vy<0){const f=(Y-H)/(Y-b.y),x=X+(b.x-X)*f,z=Z+(b.z-Z)*f;if(Math.abs(x)<=HX+R*.4&&Math.abs(z)<=HZ+R*.4){const v=-b.vy;b.x=x;b.z=z;bounce(b);const r=(1-f)*dt;b.x+=b.vx*r;b.z+=b.vz*r;b.y=H+b.vy*r;ev?.('table',x,z,v)}}
  if(b.y<R&&b.vy<0){const v=-b.vy;b.y=R;bounce(b);b.vy=v*(v>.5?.72:0);b.vx*=.93;b.vz*=.93;ev?.('floor',b.x,b.z,v)}}
// 解出「從 p 出發、帶旋轉 w、T 秒後落在 (tx,tz)」的初速；c 是過網高度
export function shoot(p,tx,tz,T,w,ty=H){const N=Math.max(8,Math.round(T/DT)),d=T/N;let vx=(tx-p.x)/T,vy=(ty-p.y)/T+G*T/2,vz=(tz-p.z)/T,c=9;
  for(let k=0;k<8;k++){const b=mk({x:p.x,y:p.y,z:p.z,vx,vy,vz,...w});c=9;for(let i=0;i<N;i++){const Y=b.y,Z=b.z;fly(b,d);if((Z>0)!==(b.z>0))c=Y+(b.y-Y)*Z/(Z-b.z)-NET}if(k<7){vx+=(tx-b.x)/T;vy+=(ty-b.y)/T;vz+=(tz-b.z)/T}}return{vx,vy,vz,c,T}}
// 過不了網就放慢、拉高弧線，直到物理上打得過去
export function plan(p,tx,tz,T,w,cl=.035){let s=shoot(p,tx,tz,T,w);for(let k=0;k<30&&s.c<cl;k++)s=shoot(p,tx,tz,T*=1.06,w);return s}
// 發球：先彈自己半場再過網。side 0 在 +z
export function serve(p,side,tx,tz,w,fast=.4){const S=side?-1:1;let best=null;
  for(const z1 of[1.2,1.05,.9,.75,.6])for(const T of[.09,.115,.145,.18,.22,.27]){let x1=p.x+(tx-p.x)*.35,r;for(let k=0;k<3;k++){const s=shoot(p,x1,z1*S,T,w),b=mk({x:p.x,y:p.y,z:p.z,...s,...w});let n=0,c=9,land=null,t=0;
        while(t<1.6&&!land){const Y=b.y,Z=b.z;step(b,DT,(e,x,z)=>{if(e==='net'||e==='cord')c=-1;if(e==='table'){n++;if(n===2)land={x,z,t}}if(e==='floor')land={x,z,t,bad:1}});if((Z>0)!==(b.z>0)&&c>0)c=Y+(b.y-Y)*Z/(Z-b.z)-NET;t+=DT}
        if(!land||land.bad||c<.02||land.z*S>0){r=null;break}r={vx:s.vx,vy:s.vy,vz:s.vz,c,cost:Math.abs(land.z-tz)+Math.abs(land.x-tx)*.5+Math.abs(land.t-(.85-.4*fast))*.9+Math.max(0,c-.12)*1.5};x1+=(tx-land.x)*.35}
      if(r&&(!best||r.cost<best.cost))best=r}
  return best||{...shoot(p,p.x*.6,S*.9,.16,w)}}
// 預測來球：落點與最好打的位置。side 是接球的人
export function meet(b0,side){const b=mk(b0),S=side?-1:1;let t=0,n=0,bn=null,ap=null,out=null;const at=()=>({t,x:b.x,y:b.y,z:b.z});
  while(t<2.6&&!out){const V=b.vy;step(b,DT,(e,x,z)=>{if(e==='table'){if(z*S>0){if(++n===1)bn={t:t+DT,x,z};else out=ap||at()}else if(bn)out=ap||at();else if(n<0)out={bad:1}}if(e==='floor')out=bn?(ap||at()):{bad:1}});t+=DT;
    if(bn&&!out){if(V>0&&b.vy<=0)ap=at();const z=b.z*S;if(z>HZ+.20&&(b.y<1.30||z>HZ+1.25))out=at();else if(z>HZ&&b.vy<0&&b.y<TY+.05)out=at()}}
  return out&&!out.bad&&bn?{...out,bt:bn.t,bx:bn.x,bz:bn.z,ok:true}:{ok:false}}
