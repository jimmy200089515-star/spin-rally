// 球員：有關節的角色，手腳用反向運動學，會移位、引拍、擊球、收拍、慶祝
import*as THREE from'three';import{V,Q,PI,cl,lerp,ss,canvas,FONT}from'./gfx.js';import{makePaddle}from'./table.js';import{B,Rig,Arm,people,preload,gripFrame,LOOK_F}from'./real.js';export{Arm,preload};
export const KITS=[['#d3202a','#fff','#7d0f17'],['#1558d6','#fff','#0c2f7a'],['#0f9d6a','#fff','#075a3c'],['#f2b705','#1a1a1a','#c98500'],['#7a2bd0','#fff','#43127c'],['#ff6a1f','#fff','#a83a04'],['#f4f5f7','#15233f','#27457c'],['#17191f','#ff5a6e','#3a3d48']];
export const LOOKS=[{n:'阿凱'},{n:'小晴',f:1},{n:'大勇'},{n:'阿寶'},{n:'小霏',f:1},{n:'雷哥'}];
export const PLAYABLE=6;
const v=(x,y,z)=>new V(x,y,z);
// 手（綁定座標）放到握把座標上：握把中心在球拍原點下方一點
const SLIDE=new THREE.Matrix4().makeTranslation(0,-.036,0);
export const palmFrame=(R,i,F,N,w,o=new THREE.Matrix4())=>{const G=R.G0||=[0,1].map(k=>gripFrame(R.f,k,90,[0,0,0])),f=F.clone().normalize(),n=N.clone().addScaledVector(f,-N.dot(f)).normalize(),t=new THREE.Matrix4().makeBasis(v().crossVectors(f,n),f,n).setPosition(w);return o.copy(t).multiply(new THREE.Matrix4().copy(G[i]).invert())};
export class Man{
  constructor({look=0,kit=0,name='',hand:hd=1,num=7,pad=null,style='sport',pants='#2b3344'}={}){look=(look|0)%LOOKS.length;const K=KITS[kit%KITS.length],golf=style==='golf';this.hd=hd;const G=this.g=new THREE.Group();
    // 印在球衣上的名字、號碼、標誌（白色的地方會染成球衣的配色）。u=.75 是後背（+z）、.25 是胸前（-z）
    const jt=this.jt=golf?null:canvas(1024,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=`900 54px "Saira",${FONT}`;g.fillText(name.slice(0,8),768,h-352,210);g.font='900 170px "Saira",sans-serif';g.fillText(num,768,h-215);g.font='900 74px "Saira",sans-serif';g.fillText(num,312,h-262);g.save();g.translate(196,h-280);g.rotate(-.7);g.beginPath();g.ellipse(0,-5,13,15,0,0,7);g.fill();g.fillRect(-3.5,8,7,15);g.restore()},{rep:1});
    const R=this.rig=new Rig(G,LOOK_F[look]),b=R.b;this.P=people(G,R,{look,K,golf,print:jt,pants:golf?pants:K[0]==='#17191f'?'#343843':'#1b1f29',hold:golf?[1,1]:[hd<0,hd>0]});
    this.HG=[0,1].map(i=>new THREE.Matrix4().copy(SLIDE).multiply(gripFrame(R.f,i).invert()));this.W=[0,1].map(i=>R.J[i?'R_Hand':'L_Hand'].clone().applyMatrix4(this.HG[i]));this.HM=[new THREE.Matrix4(),new THREE.Matrix4()];
    this.to=b[B.to];this.pv=b[B.pv];this.he=b[B.he];this.legs=[[b[B.tl],b[B.sl],b[B.ol]],[b[B.tr],b[B.sr],b[B.or]]];this.arms=[[b[B.ul],b[B.fl]],[b[B.ur],b[B.fr]]];
    this.pad=makePaddle(pad||undefined);this.pad.matrixAutoUpdate=false;G.add(this.pad);
    // 狀態
    this.feet=[-1,1].map(s=>({x:s*.27,z:s*.08,tx:0,tz:0,k:1,s}));this.x=0;this.z=0;this.hp=v(hd*.2,1.0,-.42);this.tip=v(0,.6,-.8);this.nr=v(-1,0,0);this.yaw=0;this.lean=.34;this.hy=.80;this.mood=0;this.moT=9;this.swT=9;this.t=Math.random()*9;this.lk=v(0,.8,-2);this.lh=v(-hd*.24,1.0,-.34);this.m4=new THREE.Matrix4();this.bk=1+Math.random()*3;this.fx=[0,0,0,0,0]}
  // 表情：眨眼、笑、張嘴、專注、難過
  face(dt,T){this.bk-=dt;if(this.bk<-.16)this.bk=1.6+Math.random()*3.6;T[0]=Math.max(T[0],this.bk<0?1-Math.abs(this.bk+.08)/.08:0);const m=this.P.face?.morphTargetInfluences,k=1-Math.exp(-dt*9);for(let i=0;i<5;i++){this.fx[i]=i?this.fx[i]+(T[i]-this.fx[i])*k:T[0];if(m)m[i]=this.fx[i]}}
  shoulder(i){return this.rig.J[i?'R_UpperArm':'L_UpperArm'].clone()}hipj(i){return this.rig.J[i?'R_Thigh':'L_Thigh'].clone()}
  // 頭：接在脖子上，跟著身體轉一半
  head(neck,tq,hq){const u=this.rig.up.clone().applyQuaternion(tq.clone().slerp(hq,.5));this.he.matrix.compose(neck.clone().add(u),hq,v(1,1,1))}
  bone(o,a,b,h){const y=v().subVectors(a,b).normalize(),z=h.clone().addScaledVector(y,-h.dot(y)).normalize(),x=v().crossVectors(y,z);o.matrix.makeBasis(x,y,z).setPosition(a);o.matrixWorldNeedsUpdate=true}
  ik(s,t,l1,l2,pole){const d=t.clone().sub(s),D=Math.min(d.length(),(l1+l2)*.9985);if(D<1e-4)return s.clone();d.normalize();const e=s.clone();const tt=s.clone().addScaledVector(d,D);t.copy(tt);const a=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-a*a)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return e.addScaledVector(d,a).addScaledVector(p,h)}
  // s：{x,z 站位(本地座標), v 速度, tau 距離預計擊球的秒數(負=還沒到), c 擊球點(本地), fh, sw 是否真的揮了, up, pw, serve 拋球中的球, look 看哪裡, q 手機姿態}
  update(dt,s){const H=this.hd,F=s.fh?1:-1;this.t+=dt;this.moT+=dt;this.x=s.x;this.z=s.z;
    // 站姿
    const act=s.tau!=null&&s.tau>-.75&&s.tau<.5,cheer=this.mood&&this.moT<2.6,w=(n,r)=>1-Math.exp(-dt*r);
    const crouch=cheer?(this.mood>0?.90:.87):act?.775:s.idle?.86:.805;this.hy+=(crouch-this.hy)*w(0,7);const bob=.012*Math.sin(this.t*(act?9:3.2))+(cheer&&this.mood>0?.07*Math.abs(Math.sin(this.moT*7))*ss(2.4,1.6,this.moT):0);
    // 腳步
    for(const f of this.feet){const dx=this.x+f.s*(act?.31:.25)+cl(s.v*.10,-.16,.16),dz=this.z+(f.s*H>0?.10:-.10)+.04;if(Math.hypot(dx-f.x,dz-f.z)>.8){f.x=f.sx=dx;f.z=f.sz=dz;f.k=1}if(f.k>=1){const o=this.feet[f.s>0?0:1],e=Math.hypot(dx-f.x,dz-f.z);if(o.k>=.6&&e>(act?.10:.13)){f.k=0;f.sx=f.x;f.sz=f.z;f.d=cl(.10+e*.18,.11,.22)}}if(f.k<1){f.k=Math.min(1,f.k+dt/f.d);const q=ss(0,1,f.k);f.x=lerp(f.sx,dx,q);f.z=lerp(f.sz,dz,q);f.y=Math.sin(PI*f.k)*.055}else f.y=0}
    // 揮拍關鍵姿勢
    const R0={h:v(H*.20,1.02+.02*Math.sin(this.t*2.1),-.44),t:v(-H*.25,.62,-.75),n:v(-H,.05,.2),y:0,le:.34};let hp=R0.h,tip=R0.t,nr=R0.n,yaw=0,le=R0.le,fast=11;
    if(s.idle&&!s.serve){hp=v(H*.27,.86,-.20);tip=v(H*.1,-.35,-.9);nr=v(-H,0,0);le=.10}
    if(s.serve){const b=s.serve;hp=v(H*.30,.98,-.10);tip=v(H*.75,.25,-.45);nr=v(-.35*H,.2,-.9);yaw=-H*.45;le=.40}
    if(act){const u=cl(s.up??.4,-1,1),pw=s.pw??.3,c=s.c?v(s.c.x-this.x,s.c.y,s.c.z-this.z):v(F*H*.34,1.0,-.24);const ct=F>0?v(H*.72,.22,-.42):v(-H*.70,.30,-.40),cn=v(0,u<-.2?.38:-.18,-1).multiplyScalar(F);ct.normalize();
      const C_=c.clone().addScaledVector(ct,-.085),B_=F>0?v(H*(.50+.14*pw),lerp(1.05,.80,cl(u+.3,0,1)),.10+.12*pw):v(-H*.06,lerp(1.12,.84,cl(u+.3,0,1)),-.14),W_=F>0?v(-H*(.10+.12*pw),lerp(.92,1.40,cl(u+.5,0,1)),-.50):v(H*(.42+.12*pw),lerp(.92,1.36,cl(u+.5,0,1)),-.50);
      const bt=F>0?v(H*.95,-.12,.35):v(-H*.75,-.05,.1),bn=F>0?v(-.2*H,-.45,-.9):v(H*.3,.5,.85),wt=F>0?v(-H*.35,.75,-.35):v(H*.75,.55,-.30),wn=F>0?v(-H*.75,-.55,-.4):v(-H*.2,.45,.85);
      const T=s.tau,a=ss(-.60,-.16,T),b=T<0?ss(-.13,0,T):1,e=ss(0,.17,T),r=ss(.22,.46,T);const go=s.sw?1:0;
      hp=R0.h.clone().lerp(B_,a);tip=R0.t.clone().lerp(bt,a);nr=R0.n.clone().lerp(bn,a);yaw=-H*F*(F>0?.62:.40)*a;
      if(go){hp.lerp(C_,b*b);tip.lerp(ct,b);nr.lerp(cn,b);yaw=lerp(yaw,H*F*.05,b);hp.lerp(W_,e);tip.lerp(wt,e);nr.lerp(wn,e);yaw=lerp(yaw,H*F*.55,e);fast=T>-.14&&T<.2?60:18}
      hp.lerp(R0.h,r);tip.lerp(R0.t,r);nr.lerp(R0.n,r);yaw*=1-r;le=.36+.10*pw}
    let lh=v(-H*.25,1.0,-.36);if(act)lh=v(-H*(.30+.1*F),1.06,-.30);if(s.idle&&!s.serve)lh=v(-H*.27,.80,-.08);if(s.serve)lh=v(s.serve.hx-this.x,s.serve.hy-.055,s.serve.hz-this.z);
    if(cheer){const k=ss(0,.22,this.moT)*ss(2.6,2.0,this.moT);if(this.mood>0){lh.lerp(v(-H*.26,1.62,-.18),k);hp=hp.clone().lerp(v(H*.30,1.50,-.18),k);tip=tip.clone().lerp(v(0,1,.1),k);le=lerp(le,-.05,k)}else{lh.lerp(v(-H*.30,.80,0),k);hp=hp.clone().lerp(v(H*.30,.78,0),k);tip=tip.clone().lerp(v(0,-.9,-.3),k);le=lerp(le,.48,k)}}
    this.hp.lerp(hp,w(0,fast));this.tip.lerp(tip,w(0,fast)).normalize();this.nr.lerp(nr,w(0,fast));this.yaw+=(yaw-this.yaw)*w(0,fast>20?30:10);this.lean+=(le-this.lean)*w(0,8);this.lh.lerp(lh,w(0,s.serve?40:10));
    // 組骨架
    const R=this.rig,J=R.J,[L1,L2,T1,T2]=R.L;const hipY=(this.hy+bob)*R.k,tq=new Q().setFromEuler(new THREE.Euler(-this.lean,this.yaw,cl(-s.v*.035,-.12,.12),'YXZ')),pq=new Q().setFromEuler(new THREE.Euler(-this.lean*.35,this.yaw*.35,0,'YXZ')),hip=v(this.x,hipY,this.z+.10+this.lean*.20);const at=(p,q,o)=>p.applyQuaternion(q).add(o);
    this.to.matrix.compose(hip,tq,v(1,1,1));this.pv.matrix.compose(hip,pq,v(1,1,1));
    this.legs.forEach((l,i)=>{const s_=i?1:-1,f=this.feet[i],a=at(this.hipj(i),pq,hip),k=v(f.x,f.y+R.ank,f.z+.02),n=this.ik(a,k,T1,T2,v(s_*.28,0,-1)),fw=v(s_*.12,0,-1);const bk=v(0,0,1);this.bone(l[0],a,n,bk);this.bone(l[1],n,k,bk);const st=f.k<1?Math.sin(PI*f.k)*.35:0;l[2].matrix.compose(k,new Q().setFromEuler(new THREE.Euler(-st*.5,-s_*.18,0,'YXZ')),v(1,1,1))});
    const neck=at(J.Neck.clone(),tq,hip);const eye=neck.clone().add(v(0,.15,0)),d=(s.look?v(s.look.x,s.look.y,s.look.z):v(0,.9,-2)).sub(eye);this.lk.lerp(d.normalize(),w(0,14));const hy=cl(Math.atan2(-this.lk.x,-this.lk.z),this.yaw-1,this.yaw+1),hx=cl(Math.asin(cl(this.lk.y,-1,1)),-.6,.5)-(cheer&&this.mood<0?.35:0);this.head(neck,tq,new Q().setFromEuler(new THREE.Euler(hx*.8,hy,0,'YXZ')));
    const O=v(this.x,0,this.z),hm=[null,null];[-1,1].forEach((s_,i)=>{const sh=at(this.shoulder(i),tq,hip),pw=s_===H;let t=(pw?this.hp:this.lh).clone().add(O),wr;if(pw){const y=this.tip.clone().normalize(),z=this.nr.clone().addScaledVector(y,-this.nr.dot(y)).normalize(),x=v().crossVectors(y,z);const m=this.m4.makeBasis(x,y,z);if(s.q&&!act&&!s.serve&&!cheer){const q0=new Q().setFromRotationMatrix(m),q1=new Q(...s.q);q0.slerp(q1,.75);m.makeRotationFromQuaternion(q0)}m.setPosition(t);
          // 手腕在球拍座標裡的位置是固定的；手搆不到時整支拍子跟著退回來
          wr=this.W[i].clone().applyMatrix4(m);const w0=wr.clone(),el=this.ik(sh,wr,L1,L2,v(s_*.55,-1,.35));t.add(wr).sub(w0);m.setPosition(t);this.pad.matrix.copy(m);this.pad.matrixWorldNeedsUpdate=true;hm[i]=this.HM[i].copy(m).multiply(this.HG[i]);this.bone(this.arms[i][0],sh,el,v(0,0,1));this.bone(this.arms[i][1],el,wr,v(0,0,1))}
      else{if(s.serve){const F_=v(-s_*.25,.05,-1).normalize(),N_=v(0,1,.05);t.addScaledVector(F_,-.088);t.y+=.022;const el=this.ik(sh,t,L1,L2,v(s_*.7,-1,.2));hm[i]=palmFrame(R,i,F_,N_,t,this.HM[i]);this.bone(this.arms[i][0],sh,el,v(0,0,1));this.bone(this.arms[i][1],el,t,v(0,0,1))}else{const el=this.ik(sh,t,L1,L2,v(s_*.7,-1,.2));this.bone(this.arms[i][0],sh,el,v(0,0,1));this.bone(this.arms[i][1],el,t,v(0,0,1))}}});
    R.fix(hm);this.face(dt,[0,cheer&&this.mood>0?1:s.idle?.15:0,cheer&&this.mood>0?.45:act&&s.sw?.3:0,act?1:.25,cheer&&this.mood<0?1:0]);for(const o of this.g.children)o.matrixWorldNeedsUpdate=true}
  react(win){this.mood=win?1:-1;this.moT=0}
  dispose(){this.P.dispose();this.pad.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of[].concat(o.material))m.dispose()});this.rig.dispose();this.jt?.dispose()}
}
