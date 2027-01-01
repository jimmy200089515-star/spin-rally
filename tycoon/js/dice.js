// 骰子：點數先決定好，再把剛體模擬的結果轉到正確的那一面，所以滾動是真的、點數也一定對
import*as THREE from'three';
import{Bag,M,rbox,PI}from'../../js/gfx.js';
const V=THREE.Vector3,Q=THREE.Quaternion;export const DS=.96;const h=DS/2;
const NRM=[null,new V(0,1,0),new V(1,0,0),new V(0,0,1),new V(0,0,-1),new V(-1,0,0),new V(0,-1,0)];
export const dieGeo=()=>{const k=new Bag();k.add(rbox(DS,DS,DS,.17,4),'#fffefa');const o=.24,P={1:[[0,0]],2:[[-o,-o],[o,o]],3:[[-o,-o],[0,0],[o,o]],4:[[-o,-o],[o,o],[-o,o],[o,-o]],5:[[-o,-o],[o,o],[-o,o],[o,-o],[0,0]],6:[[-o,-o],[o,o],[-o,o],[o,-o],[-o,0],[o,0]]};
  for(let n=1;n<7;n++){const q=new Q().setFromUnitVectors(new V(0,0,1),NRM[n]);for(const[x,y]of P[n]){const p=new V(x,y,h+.004).applyQuaternion(q);k.add(new THREE.CircleGeometry(n===1?.17:.092,20),n===1||n===4?'#dd2f1f':'#1b3a40',new THREE.Matrix4().compose(p,q,new V(1,1,1)))}}return k.geo()};
const COR=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])COR.push(new V(x*h*.93,y*h*.93,z*h*.93));
// 回傳每顆骰子的 60 格路徑與碰撞時間。R：盤子半徑
function once(n,R=2.05,rnd=Math.random){const G=30,dt=1/240,I=DS*DS/6,B=[];for(let i=0;i<n;i++){const a=rnd()*PI*2;B.push({p:new V((i-(n-1)/2)*1.15+(rnd()-.5)*.2,2.5+rnd()*.5+i*.35,-1.5),v:new V((rnd()-.5)*2.4,-1.5-rnd(),3.6+rnd()*1.6),q:new Q(rnd()-.5,rnd()-.5,rnd()-.5,rnd()-.5).normalize(),w:new V(11+rnd()*9,(rnd()-.5)*14,(rnd()-.5)*18),f:[],rest:0,done:false})}
  const hits=[],r=new V(),u=new V(),j=new V(),t=new V(),dq=new Q(),N=new V(0,1,0);let end=0;
  const inv=(r,d)=>{t.crossVectors(r,d);return 1+t.lengthSq()/I};
  const push=(b,r,J)=>{b.v.add(J);b.w.addScaledVector(t.crossVectors(r,J),1/I)};
  for(let s=0;s<240*3;s++){for(const b of B){if(!b.done){b.v.y-=G*dt;b.p.addScaledVector(b.v,dt);dq.set(b.w.x*dt/2,b.w.y*dt/2,b.w.z*dt/2,0).multiply(b.q);b.q.set(b.q.x+dq.x,b.q.y+dq.y,b.q.z+dq.z,b.q.w+dq.w).normalize();let pen=0,big=0;
        for(const c of COR){r.copy(c).applyQuaternion(b.q);const y=b.p.y+r.y;if(y>0)continue;pen=Math.min(pen,y);u.crossVectors(b.w,r).add(b.v);if(u.y>=0)continue;const vn=-u.y,e=vn>1.4?.36:0,jn=(1+e)*vn/inv(r,N)*.55;big=Math.max(big,vn);push(b,r,j.set(0,jn,0));u.crossVectors(b.w,r).add(b.v);u.y=0;const l=u.length();if(l>1e-4){const k=Math.min(.5*jn,l/inv(r,u.clone().multiplyScalar(1/l))*.55);push(b,r,j.copy(u).multiplyScalar(-k/l))}}
        if(pen<0){b.p.y-=pen*.5;b.v.multiplyScalar(.9985);b.w.multiplyScalar(.995)}if(big>1.6&&s-(b.h||-99)>14){b.h=s;hits.push([s*dt,Math.min(1,big/9)])}
        const d=Math.hypot(b.p.x,b.p.z),L=R-h*1.25;if(d>L){const nx=b.p.x/d,nz=b.p.z/d,vr=b.v.x*nx+b.v.z*nz;b.p.x=nx*L;b.p.z=nz*L;if(vr>0){b.v.x-=1.45*vr*nx;b.v.z-=1.45*vr*nz;if(vr>1)hits.push([s*dt,Math.min(1,vr/7)])}}
        if(b.v.length()<.5&&b.w.length()<.9&&b.p.y<h*1.12){if(++b.rest>14)b.done=true}else b.rest=0}}
    for(let i=0;i<n;i++)for(let k=i+1;k<n;k++){const a=B[i],b=B[k];u.subVectors(b.p,a.p);const d=u.length(),D=DS*1.22;if(d<D&&d>1e-3){u.multiplyScalar(1/d);if(a.done!==b.done||!a.done){const m=D-d;a.p.addScaledVector(u,-m/2);b.p.addScaledVector(u,m/2);a.p.y=Math.max(a.p.y,h*.99);b.p.y=Math.max(b.p.y,h*.99)}const vr=b.v.dot(u)-a.v.dot(u);if(vr<0){a.v.addScaledVector(u,vr*.7);b.v.addScaledVector(u,-vr*.7);if(vr<-1.2)hits.push([s*dt,Math.min(1,-vr/7)])}}}
    if(s%4===0)for(const b of B)b.f.push([b.p.clone(),b.q.clone()]);end=s;if(B.every(b=>b.done)){break}}
  // 收尾：把最上面那一面擺平
  for(const b of B){let up=null,m=-2;const iq=b.q.clone().invert(),y=new V(0,1,0).applyQuaternion(iq);for(let n=1;n<7;n++){const d=NRM[n].dot(y);if(d>m){m=d;up=NRM[n]}}const w=up.clone().applyQuaternion(b.q),fq=new Q().setFromUnitVectors(w,new V(0,1,0)).multiply(b.q),fp=b.p.clone();fp.y=h;b.up=up;b.turn=b.q.angleTo(fq);for(let i=1;i<=7;i++){const e=i/7;b.f.push([b.p.clone().lerp(fp,e),b.q.clone().slerp(fq,e)])}}
  return{paths:B.map(b=>b.f),up:B.map(b=>b.up),hits,t:end*dt+7/60,turn:Math.max(...B.map(b=>b.turn))}}
// 太久停不下來或最後沒躺平的就重丟
export function simulate(n,R,rnd){let s;for(let i=0;i<12;i++){s=once(n,R,rnd);if(s.t>.85&&s.t<2&&s.turn<.2)break}return s}
// 讓點數 v 最後朝上要先轉多少
export const preRot=(v,up)=>new Q().setFromUnitVectors(NRM[v],up);
// 檢查用：某個姿勢下朝上的點數
export const topFace=q=>{const y=new V(0,1,0).applyQuaternion(q.clone().invert());let b=1,m=-2;for(let n=1;n<7;n++){const d=NRM[n].dot(y);if(d>m){m=d;b=n}}return b};
