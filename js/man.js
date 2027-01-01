// 球員：有關節的角色，手腳用反向運動學，會移位、引拍、擊球、收拍、慶祝
import*as THREE from'three';import{Bag,M,V,Q,PI,cl,lerp,ss,box,rbox,sph,cyl,loft,std,canvas,FONT}from'./gfx.js';import{makePaddle}from'./table.js';import{B,Rig,bodyGeo,headGeo,handGeo,skinMat,topMat,lowMat,shoeMat,hairMat,plainMat,eyeMat,eyeGeo,skinned}from'./body.js';
export const KITS=[['#d3202a','#fff','#7d0f17'],['#1558d6','#fff','#0c2f7a'],['#0f9d6a','#fff','#075a3c'],['#f2b705','#1a1a1a','#c98500'],['#7a2bd0','#fff','#43127c'],['#ff6a1f','#fff','#a83a04'],['#f4f5f7','#15233f','#27457c'],['#17191f','#ff5a6e','#3a3d48']];
export const LOOKS=[{n:'阿凱',sk:'#e9b48e',ha:'#1d1714',st:'spike'},{n:'小晴',f:1,sk:'#f3c7a5',ha:'#2a1a14',st:'pony'},{n:'大勇',sk:'#c98d62',ha:'#120f0e',st:'buzz'},{n:'阿寶',sk:'#efc19c',ha:'#5a3220',st:'curly'},{n:'小霏',f:1,sk:'#f0bd98',ha:'#15131a',st:'bob'},{n:'雷哥',sk:'#8d5a3b',ha:'#0e0c0c',st:'fade'},
  // 6 之後是生涯對手。gl 眼鏡、be 鬍子、vis 護目鏡、cap 帽子
  {n:'林伯',sk:'#dba981',ha:'#d9d9d6',st:'buzz',gl:'#3a3a3a',nb:1},{n:'米米',f:1,sk:'#f6cfae',ha:'#6b3a1f',st:'pony'},{n:'阿豪',sk:'#d9a277',ha:'#e0b23c',st:'spike'},{n:'阿美',f:1,sk:'#e3b18a',ha:'#7a2418',st:'curly'},{n:'福伯',sk:'#cf9c74',ha:'#bdbdb8',st:'fade',be:'#cfcfca',gl:'#8a6a2a'},
  {n:'凱',sk:'#c78a5c',ha:'#e6cf8a',st:'bob',be:'#c9ad63'},{n:'洛可',sk:'#7a4a2e',ha:'#0e0b0a',st:'curly',be:'#120d0b'},{n:'霓虹',f:1,sk:'#f1c6a4',ha:'#19c7d8',st:'bob',gl:'#ff4fa0'},{n:'傑特',sk:'#e8bd98',ha:'#c8322a',st:'spike',be:'#7a241c'},{n:'米拉',f:1,sk:'#9a6442',ha:'#120d0c',st:'pony'},
  {n:'龍教練',sk:'#e0ae86',ha:'#2a2a2c',st:'fade',be:'#2a2a2c',gl:'#15171b'},{n:'諾娃',f:1,sk:'#eec3a2',ha:'#e8e8f2',st:'bob',vis:'#58d6ff'},{n:'奧比特',sk:'#a87048',ha:'#1a1a22',st:'buzz',vis:'#ffb02e'},{n:'球王',sk:'#e9b48e',ha:'#f2f2ee',st:'spike',vis:'#ff3a3a',be:'#e8e8e2'}];
export const PLAYABLE=6;
const v=(x,y,z)=>new V(x,y,z);
const L1=.285,L2=.255,T1=.435,T2=.425;
// 眼鏡、護目鏡、頭帶：照臉的座標放（+z 是正面，最後轉過去）
function extras(L){const b=new Bag(),f=M(0,0,0,0,PI),A=(g,c,m)=>b.add(g,c,m.premultiply(f));if(L.gl){for(const s of[-1,1]){const g=new THREE.TorusGeometry(.0225,.0020,8,30);g.scale(1.04,.84,1);A(g,L.gl,M(s*.0335,.000,.0920,0,s*.20,0));A(rbox(.0035,.0045,.098,.0015),L.gl,M(s*.0765,.006,.040,0,s*.14,0))}A(rbox(.014,.0036,.0036,.0014),L.gl,M(0,.005,.0975))}
  if(L.vis){A(new THREE.CylinderGeometry(.100,.098,.038,40,1,true,-1.1,2.2),L.vis,M(0,.004,.000));const h=new THREE.CylinderGeometry(.0965,.0965,.012,44,1,true);h.scale(.90,1,1.07);A(h,'#15171b',M(0,.016,-.004))}
  return b.p.length?b:null}
// 髮帶：沿著頭的形狀
function bandGeo(){const P=[],I=[],n=56,m=6;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=i/n*PI*2,u=j/m*2-1,y=.0500-.006*Math.cos(a)+u*.0115,k=1+.022*Math.sqrt(Math.max(0,1-u*u));P.push(Math.sin(a)*.0845*k,y,-.008+Math.cos(a)*(Math.cos(a)>0?.0945:.0995)*k);if(i<n&&j<m){const o=i*(m+1)+j,q=o+m+1;I.push(o,q,o+1,o+1,q,q+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.rotateY(PI);return g}
// 手：回傳能直接加進場景的網格
const hg=k=>sk=>({mesh:()=>{const o=new THREE.Mesh(handGeo(k),skinMat(sk));o.castShadow=o.receiveShadow=true;return o}});
export const hand=hg('grip'),openHand=hg('open');
export class Man{
  constructor({look=0,kit=0,name='',hand:hd=1,num=7,pad=null,style='sport',pants='#2b3344'}={}){const L={...LOOKS[look%LOOKS.length]},K=KITS[kit%KITS.length],golf=style==='golf';this.hd=hd;const G=this.g=new THREE.Group();const jt=canvas(1024,512,(g,w,h)=>{const[a,b,c]=K;g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle=c;for(const x of[0,512,1024]){g.beginPath();g.moveTo(x-70,h);g.lineTo(x+70,h);g.lineTo(x+22,0);g.lineTo(x-22,0);g.fill()}g.save();g.globalAlpha=.9;g.strokeStyle=b;g.lineWidth=9;for(const x of[0,512,1024])for(const s of[-1,1]){g.beginPath();g.moveTo(x+s*82,h);g.lineTo(x+s*32,0);g.stroke()}g.restore();
      g.fillStyle=b;g.textAlign='center';g.textBaseline='middle';
      // u=.75 是後背（+z）、.25 是胸前（-z）
      g.font=`900 54px "Saira",${FONT}`;g.fillText(name.slice(0,8),768,h-352,210);g.font='900 170px "Saira",sans-serif';g.fillText(num,768,h-215);g.font='900 74px "Saira",sans-serif';g.fillText(num,312,h-262);g.save();g.translate(196,h-280);g.rotate(-.7);g.beginPath();g.ellipse(0,-5,13,15,0,0,7);g.fill();g.fillRect(-3.5,8,7,15);g.restore()},{rep:1});this.jt=jt;
    const fx=this.fx=L.f?.90:1,R=this.rig=new Rig(G,L.f),b=R.b,bg=bodyGeo(L.f,style),hg_=headGeo(L,golf),sk=this.sm=skinMat(L.sk,L.ha,'#f4f4f2',K[0]),face=skinMat(L.sk,L.ha,'#fff','#fff',1,L.f),tm=topMat(K,golf?null:jt,golf,fx),lm=lowMat(golf?pants:K[0]==='#17191f'?'#2a2d36':'#1a1d25',golf?'#15100c':K[0],golf),sh=shoeMat(K[0]==='#f4f5f7'?'#e9ecf2':'#f3f4f6',K[2],K[0]),hr=hairMat(L.ha),ey=eyeMat(L.st==='curly'?'#6b4420':L.sk==='#8d5a3b'||L.sk==='#7a4a2e'?'#2c170c':'#43291a');this.M=[sk,face,tm,lm,sh,hr,ey];
    for(const[g,m]of[[bg.arms,sk],[bg.legs,sk],[bg.top,tm],[bg.low,lm],[bg.col,tm],[hg_.skin,face],[hg_.hair,hr],[hg_.beard,L.be&&(this.M[7]=hairMat(L.be))]])if(g)G.add(skinned(g,m,R.sk));
    const add=(g,m)=>{const o=g.isObject3D?g:new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;G.add(o);return o};const he=this.he=b[B.he];
    for(const s of[-1,1]){const e=new THREE.Mesh(eyeGeo(),ey);e.position.set(s*.0330,.0015,-.0655);e.rotation.y=PI;he.add(e)}const ex=extras(L);if(ex)he.add(ex.mesh(this.M[8]=std({vertexColors:true,roughness:.3,envMapIntensity:1})));
    if(golf)for(const g of hg_.cap){const o=new THREE.Mesh(g,this.capM||=this.M[9]=plainMat(K[0]));o.castShadow=o.receiveShadow=true;he.add(o)}
    else if(['buzz','pony','spike'].includes(L.st)&&!L.nb&&!L.vis){const o=new THREE.Mesh(bandGeo(),this.M[10]=std({color:K[0]==='#f4f5f7'?K[2]:K[0],roughness:.9,side:2}));o.castShadow=true;he.add(o)}
    this.to=b[B.to];this.pv=b[B.pv];this.co={matrix:new THREE.Matrix4()};this.legs=[[b[B.tl],b[B.sl],b[B.ol]],[b[B.tr],b[B.sr],b[B.or]]];for(const l of this.legs){const o=new THREE.Mesh(bg.shoe,sh);o.castShadow=o.receiveShadow=true;l[2].add(o)}this.arms=[[b[B.ul],b[B.fl]],[b[B.ur],b[B.fr]]];
    this.hR=add(handGeo('grip'),sk);this.hL=add(handGeo(golf?'grip':'open'),golf?(this.M[11]=plainMat('#f2f2ee',.7)):sk);
    this.pad=makePaddle(pad||undefined);this.pad.matrixAutoUpdate=false;G.add(this.pad);
    // 狀態
    this.feet=[-1,1].map(s=>({x:s*.27,z:s*.08,tx:0,tz:0,k:1,s}));this.x=0;this.z=0;this.hp=v(hd*.2,1.0,-.42);this.tip=v(0,.6,-.8);this.nr=v(-1,0,0);this.yaw=0;this.lean=.34;this.hy=.80;this.mood=0;this.moT=9;this.swT=9;this.t=Math.random()*9;this.lk=v(0,.8,-2);this.lh=v(-hd*.24,1.0,-.34);this.m4=new THREE.Matrix4()}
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
    const hipY=this.hy+bob,tq=new Q().setFromEuler(new THREE.Euler(-this.lean,this.yaw,cl(-s.v*.035,-.12,.12),'YXZ')),pq=new Q().setFromEuler(new THREE.Euler(-this.lean*.35,this.yaw*.35,0,'YXZ')),hip=v(this.x,hipY,this.z+.10+this.lean*.20);const at=(p,q,o)=>p.applyQuaternion(q).add(o);
    this.to.matrix.compose(hip,tq,v(1,1,1));this.co.matrix.copy(this.to.matrix);this.pv.matrix.compose(hip,pq,v(1,1,1));
    this.legs.forEach((l,i)=>{const s_=i?1:-1,f=this.feet[i],a=at(v(s_*.092,-.06,0),pq,hip),k=v(f.x,f.y+.085,f.z+.02),n=this.ik(a,k,T1,T2,v(s_*.28,0,-1)),fw=v(s_*.12,0,-1);const bk=v(0,0,1);this.bone(l[0],a,n,bk);this.bone(l[1],n,k,bk);const st=f.k<1?Math.sin(PI*f.k)*.35:0;l[2].matrix.compose(v(k.x,k.y-.085,k.z-.0),new Q().setFromEuler(new THREE.Euler(-st*.5,-s_*.18,0,'YXZ')),v(1,1,1))});
    const neck=at(v(0,.50,.0),tq,hip);const eye=neck.clone().add(v(0,.13,0)),d=(s.look?v(s.look.x,s.look.y,s.look.z):v(0,.9,-2)).sub(eye);this.lk.lerp(d.normalize(),w(0,14));const hy=cl(Math.atan2(-this.lk.x,-this.lk.z),-1.1,1.1),hx=cl(Math.asin(cl(this.lk.y,-1,1)),-.7,.5)-(cheer&&this.mood<0?.4:0);this.he.matrix.compose(neck.clone().add(v(0,.142,-.030-.03*Math.sin(this.lean))),new Q().setFromEuler(new THREE.Euler(hx*.85,hy,0,'YXZ')),v(1.06,1.06,1.06));
    const O=v(this.x,0,this.z);[-1,1].forEach((s_,i)=>{const sh=at(v(s_*.190*this.fx,.405,.0),tq,hip),pw=s_===H,t=(pw?this.hp:this.lh).clone().add(O);let wr;if(pw){const y=this.tip.clone().normalize(),z=this.nr.clone().addScaledVector(y,-this.nr.dot(y)).normalize(),x=v().crossVectors(y,z);const m=this.m4.makeBasis(x,y,z);if(s.q&&!act&&!s.serve&&!cheer){const q0=new Q().setFromRotationMatrix(m),q1=new Q(...s.q);q0.slerp(q1,.75);m.makeRotationFromQuaternion(q0)}m.setPosition(t);this.pad.matrix.copy(m);this.pad.matrixWorldNeedsUpdate=true;
          wr=t.clone().add(v(0,-.055,.0).applyMatrix4(new THREE.Matrix4().extractRotation(m))).add(v(0,-.01,.045));const w0=wr.clone(),el=this.ik(sh,wr,L1,L2,v(s_*.55,-1,.35));const sl=wr.clone().sub(w0);if(sl.lengthSq()>1e-8){t.add(sl);m.setPosition(t);this.pad.matrix.copy(m)}this.hR.matrix.copy(m);this.bone(this.arms[i][0],sh,el,v(0,0,1));this.bone(this.arms[i][1],el,wr,v(0,0,1))}
      else{const el=this.ik(sh,t,L1,L2,v(s_*.7,-1,.2));this.bone(this.arms[i][0],sh,el,v(0,0,1));this.bone(this.arms[i][1],el,t,v(0,0,1));const palm=s.serve||cheer?v(0,-1,0):v(0,-.6,-.8);if(s.serve){const y=v(0,0,1),z=v(0,1,0),x=v().crossVectors(y,z);this.hL.matrix.makeBasis(x,y,z).setPosition(t.clone().add(v(0,-.01,.05)))}else this.bone(this.hL,t,t.clone().add(t.clone().sub(el).normalize().add(v(0,-.25,-.2))),v(0,.4,.6))}});
    const r_=this.hd>0;this.rig.fix(r_?[this.hL.matrix,this.hR.matrix,'z','x']:[this.hR.matrix,this.hL.matrix,'x','z']);for(const o of this.g.children)o.matrixWorldNeedsUpdate=true}
  react(win){this.mood=win?1:-1;this.moT=0}
  dispose(){for(const m of this.M)m?.dispose();this.pad.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of[].concat(o.material))m.dispose()});this.rig.dispose();this.jt.dispose()}
}
