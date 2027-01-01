// 球員：沿用桌球的身體，換成高爾夫的站姿與揮桿。u：1 上桿頂點、0 觸球、-1 收桿
import*as THREE from'three';import{Man,LOOKS}from'../../js/man.js';import{hand}from'../../js/man.js';import{Bag,M,V,Q,PI,cl,lerp,ss,cyl,rbox,sph,loft,std}from'../../js/gfx.js';
const v=(x,y,z)=>new V(x,y,z),X=v(1,0,0);
const L1=.285,L2=.255,T1=.435,T2=.425;
function clubMesh(c){const g=new THREE.Group(),st=std({color:'#d5d9de',roughness:.22,metalness:1}),bk=std({color:'#15171a',roughness:.85});const add=(a,m,x)=>{const o=new THREE.Mesh(a,m);if(x)o.applyMatrix4(x);o.castShadow=true;g.add(o);return o};const L=c.len;
  add(cyl(.0125,.0095,.27,12),bk,M(0,.005,0,PI));add(cyl(.0062,.0045,L-.14,10),c.k==='wood'?std({color:'#1d2127',roughness:.35,metalness:.4}):st,M(0,.13+(L-.14)/2-.01,0,PI));
  // x 朝目標（桿面方向），z 朝外側
  if(c.k==='wood'){const b=new Bag();b.add(sph(1,26,18),'#16191d',M(-.045,L-.008,.045,0,0,0,[.058,.036,.066]));const m=b.mesh(std({vertexColors:true,roughness:.18,metalness:.25}));m.castShadow=true;g.add(m);add(rbox(.012,.046,.098,.005),std({color:'#ffd21f',roughness:.4}),M(.006,L-.006,.043,0,0,.1))}
  else if(c.k==='putt'){add(rbox(.030,.026,.115,.006),st,M(.0,L-.006,.040));add(rbox(.045,.012,.05,.004),std({color:'#e23b2e',roughness:.4}),M(-.034,L+.001,.040))}
  else add(rbox(.013,.052,.080,.005),st,M(.0,L-.014,.038,-.12,0,.35));
  return g}
export class Golfer extends Man{
  constructor({look=0,kit=0,left=false}={}){super({look:look%6,kit,name:'',num:''});this.g.remove(this.pad);this.g.remove(this.hL);const L=LOOKS[look];
    this.noBand(look);const sm=this.sm,h=hand(L.sk).mesh(sm);h.castShadow=true;h.matrixAutoUpdate=false;this.hL=h;this.g.add(h);
    this.cap=this.mkCap(kit);this.left=left;this.u=0;this.clubs={};this.foot=0;this.wg=0;this.lookT=0;this.root=new THREE.Group();this.root.add(this.g);if(left)this.g.scale.x=-1;this.len=.9;this.t=0;this.g.traverse(o=>o.frustumCulled=false)}
  // 頭帶和太高的頭髮會穿出帽子，把帽子範圍內的點往裡收
  noBand(){const P=this.he.geometry.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i)-.030,z=P.getZ(i)-.006;if(y<.012)continue;const k=Math.hypot(x/.104,y/.106,z/.115);if(k>1)P.setXYZ(i,x/k,y/k+.030,z/k+.006)}P.needsUpdate=true}
  mkCap(kit){const C=['#ffd21f','#f4f5f7','#17191f','#e23b2e','#f4f5f7','#1558d6'][kit%6],b=new Bag(),s=sph(1,30,16);const P=s.attributes.position;for(let i=0;i<P.count;i++)if(P.getY(i)<0)P.setY(i,P.getY(i)*.10);s.computeVertexNormals();b.add(s,C,M(0,.030,.006,-.10,0,0,[.113,.116,.128]));
    const r=new THREE.CylinderGeometry(.098,.100,.007,26,1,false,-1.15,2.3);b.add(r,C,M(0,.034,-.052,.16,PI,0,[1,1,1.25]));b.add(sph(.009,8,6),C,M(0,.140,.014));const m=b.mesh(this.sm);m.castShadow=true;m.matrixAutoUpdate=false;this.g.add(m);return m}
  club(c){if(this.cur===c.id)return;this.cur=c.id;if(this.cm)this.g.remove(this.cm);this.cm=this.clubs[c.id]||=clubMesh(c);this.cm.matrixAutoUpdate=false;this.g.add(this.cm);this.c=c}
  // 球到腳的水平距離
  reach(c=this.c){return Math.sqrt(Math.max(.05,c.len**2-.78**2))+(c.k==='putt'?.24:.31)}
  // mode: swing 揮桿、stand 站著等、joy 開心、sad 可惜
  pose(dt,{u=0,mode='swing',target=null}={}){const c=this.c,putt=c.k==='putt';this.t+=dt;const w=r=>1-Math.exp(-dt*r),T=this.t;if(mode!==this.md){this.md=mode;this.mt=0}this.mt+=dt;
    const at=(p,q,o)=>p.applyQuaternion(q).add(o);const b=cl(u,0,1.1),f=cl(-u,0,1),amp=putt?.34:1;
    // 手的角度與手腕
    const ph=(u>=0?b*2.15:-f*2.15)*amp,ps=putt?0:(u>=0?ss(.10,.85,b)*1.62:-ss(.12,.95,f)*1.75),lean=(putt?.56:.47)*(1-f*.72)+.02*Math.sin(T*1.4),hy=(putt?.845:.825)+f*.045-.02*b;
    const yaw=(u>=0?-b*1.42:f*1.50)*(putt?.30:1),hx=putt?0:b*.035-f*.11;
    let hip=v(hx,hy,.13-.05*f),tq=new Q().setFromAxisAngle(X,-lean).multiply(new Q().setFromAxisAngle(v(0,1,0),yaw)),pq=new Q().setFromAxisAngle(X,-lean*.35).multiply(new Q().setFromAxisAngle(v(0,1,0),yaw*(u>=0?.42:.78)));
    const rest=mode!=='swing';if(rest){const j=mode==='joy'?Math.abs(Math.sin(this.mt*6.5))*.10*ss(2.6,1.6,this.mt):0;hip=v(0,.868+j,.02);tq=new Q().setFromEuler(new THREE.Euler(mode==='sad'?-.20:-.03,Math.sin(T*.5)*.06,0,'YXZ'));pq=new Q().setFromAxisAngle(v(0,1,0),0)}
    this.to.matrix.compose(hip,tq,v(1,1,1));this.co.matrix.copy(this.to.matrix);this.pv.matrix.compose(hip,pq,v(1,1,1));
    // 腳：收桿時右腳跟抬起
    const sw=rest?.13:putt?.15:lerp(.17,.235,cl((c.len-.88)/.24,0,1));this.legs.forEach((l,i)=>{const s=i?1:-1,up=!rest&&!putt&&s>0?ss(.25,1,f):0,fx=s*sw-up*.05,tl=up*.95,fy=up*.075,a=at(v(s*.092,-.06,0),pq,hip),k=v(fx,fy+.085,.03-up*.06),n=this.ik(a,k,T1,T2,v(s*.12-up*.9,0,-1)),bk=v(0,0,1);this.bone(l[0],a,n,bk);this.bone(l[1],n,k,bk);l[2].matrix.compose(v(k.x,k.y-.085,k.z),new Q().setFromEuler(new THREE.Euler(-tl,-s*.22+up*.9,0,'YXZ')),v(1,1,1))});
    // 球桿與雙手
    const R=this.reach(c),C=v(0,hy+(putt?.395:.395),-.055),h0=v(0,.775,putt?-.27:-.335),wv=h0.clone().sub(C),r=wv.length()*(1-.13*ss(.5,1,Math.abs(u))*(putt?0:1));wv.normalize();const s0=v(0,-.775,-(R+h0.z)).normalize();
    const A=ph+ps;let hp=C.clone().addScaledVector(wv,r*Math.cos(ph)).addScaledVector(X,r*Math.sin(ph)),d=s0.clone().multiplyScalar(Math.cos(A)).addScaledVector(X,Math.sin(A)),tn=s0.clone().multiplyScalar(Math.sin(A)).addScaledVector(X,-Math.cos(A));
    if(u<0&&!putt)hp.y+=f*.10;
    if(rest){hp=v(.20,.90,-.24);d=v(.10,-.96,-.22).normalize();tn=v(-1,-.1,0);if(mode==='joy'){const k=ss(0,.25,this.mt)*ss(2.8,2.2,this.mt);hp.lerp(v(.30,1.62,-.14),k);d.lerp(v(-.25,.95,.1),k).normalize()}}
    if(!this.hpS){this.hpS=hp.clone();this.dS=d.clone();this.tS=tn.clone()}const sm=rest||this.bl<1?w(9):1;this.bl=rest?0:Math.min(1,(this.bl||0)+dt*2.2);const km=Math.max(sm,rest?0:this.bl**3);this.hpS.lerp(hp,km);this.dS.lerp(d,km).normalize();this.tS.lerp(tn,km);
    const y=this.dS.clone(),x=this.tS.clone().addScaledVector(y,-this.tS.dot(y)).normalize(),z=v().crossVectors(x,y),m=new THREE.Matrix4().makeBasis(x,y,z);this.cm.matrix.copy(m).setPosition(this.hpS);
    // 右手在下、左手在上
    [-1,1].forEach((s,i)=>{const sh=at(v(s*.190*this.fx,.405,0),tq,hip),low=s>0;let g=this.hpS.clone().addScaledVector(y,low?.055:-.035);let free=rest&&!low;if(free){g=mode==='joy'?v(-.28,1.58+.05*Math.sin(this.mt*9),-.18).lerp(v(-.25,.82,-.06),1-ss(0,.25,this.mt)*ss(2.8,2.2,this.mt)):v(-.25,.82,-.06+.01*Math.sin(T))}
      const wr=g.clone().addScaledVector(y,free?0:-.045).add(free?v(0,0,0):x.clone().multiplyScalar(low?-.018:.012));const e=this.ik(sh,wr,L1,L2,rest?v(s*.6,-1,.5):v(s*(.55-.3*Math.abs(u)),-1,.30));this.bone(this.arms[i][0],sh,e,v(0,0,1));this.bone(this.arms[i][1],e,wr,v(0,0,1));
      const o=low?this.hR:this.hL;if(free){const yy=e.clone().sub(wr).normalize(),zz=v(0,0,1).addScaledVector(yy,-yy.z).normalize(),xx=v().crossVectors(yy,zz);o.matrix.makeBasis(xx.negate(),yy,zz).setPosition(wr)}else{const mm=new THREE.Matrix4().makeBasis(low?z.clone().negate():z.clone(),y,low?x:x).setPosition(g);o.matrix.copy(mm)}});
    // 頭：觸球後才抬頭看球
    const neck=at(v(0,.50,0),tq,hip),eye=neck.clone().add(v(0,.13,0)),lk=target?target.clone():rest?v(-1.5,1.35,-1.6):v(0,0,-R);if(!rest&&u<-.25&&!putt)lk.copy(v(-6,1.9+f,-.6));this.lk.lerp(lk.sub(eye).normalize(),w(u<0?9:14)).normalize();const hY=cl(Math.atan2(-this.lk.x,-this.lk.z),-1.5,1.5),hX=cl(Math.asin(cl(this.lk.y,-1,1)),rest?-.5:-.80,.5)-(mode==='sad'?.3:0);
    const hq=new Q().setFromEuler(new THREE.Euler(hX*.86,hY,0,'YXZ'));this.he.matrix.compose(neck.clone().add(v(0,.147,-.016).applyQuaternion(hq)),hq,v(1.09,1.09,1.09));this.cap.matrix.copy(this.he.matrix);
    for(const o of this.g.children)o.matrixWorldNeedsUpdate=true}
}
