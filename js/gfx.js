// 幾何小工具：把很多小零件合成一個網格（頂點色），減少繪製次數
import*as THREE from'three';
export const V=THREE.Vector3,Q=THREE.Quaternion,PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const C=new THREE.Color(),nm=new THREE.Matrix3(),v=new V();
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new V(x,y,z),new Q().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?new V(...s):new V(s,s,s));
export class Bag{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[]}
  add(g,c='#fff',m){C.set(c);const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,K=g.attributes.color,o=this.p.length/3;if(m)nm.getNormalMatrix(m);const fl=m&&m.determinant()<0;
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(m)v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i);if(m)v.applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.u.push(U?U.getX(i):0,U?U.getY(i):0);if(K)this.c.push(K.getX(i),K.getY(i),K.getZ(i));else this.c.push(C.r,C.g,C.b)}
    const n=g.index?g.index.count:P.count;for(let i=0;i<n;i+=3){const a=[0,1,2].map(k=>o+(g.index?g.index.getX(i+k):i+k));fl?this.i.push(a[0],a[2],a[1]):this.i.push(...a)}g.dispose?.();return this}
  geo(){const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',this.p,3);A('normal',this.n,3);A('color',this.c,3);A('uv',this.u,2);g.setIndex(this.i);return g}
  mesh(m,sh=true){const o=new THREE.Mesh(this.geo(),m);o.castShadow=o.receiveShadow=sh;return o}}
export const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),sph=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b),cyl=(a,b,h,s=16,o)=>new THREE.CylinderGeometry(a,b,h,s,1,o);
// 圓角方塊
export const rbox=(w,h,d,r=.02,s=3)=>{r=Math.min(r,w/2,h/2,d/2);const g=new THREE.BoxGeometry(w,h,d,s*2,s*2,s*2),P=g.attributes.position,N=g.attributes.normal,q=[w/2-r,h/2-r,d/2-r],a=[0,0,0];const H=[w/2,h/2,d/2];
  for(let i=0;i<P.count;i++){const p=[P.getX(i),P.getY(i),P.getZ(i)];for(let k=0;k<3;k++){const u=p[k]/H[k];p[k]=Math.sign(u)*(Math.abs(u)>.999?H[k]:q[k]+(H[k]-q[k])*Math.max(0,(Math.abs(u)*s-(s-1)))*.999)*(Math.abs(u)<1e-6?0:1);if(Math.abs(u)<1-1/s+1e-6)p[k]=u*q[k]/(1-1/s)}const c=p.map((t,k)=>cl(t,-q[k],q[k]));v.set(p[0]-c[0],p[1]-c[1],p[2]-c[2]);if(v.lengthSq()<1e-12)v.set(N.getX(i),N.getY(i),N.getZ(i));v.normalize();P.setXYZ(i,c[0]+v.x*r,c[1]+v.y*r,c[2]+v.z*r);N.setXYZ(i,v.x,v.y,v.z)}return g};
// 沿 y 放樣：每圈 [y, 半寬x, 半深z, 前後位移, 方度]
export const loft=(R,n=24,cap=true)=>{const P=[],U=[],I=[],m=R.length;R.forEach(([y,a,b,z=0,sq=2,x=0],k)=>{for(let i=0;i<=n;i++){const t=i/n*PI*2,c=Math.cos(t),s=Math.sin(t),e=2/sq;P.push(x+a*Math.sign(c)*Math.abs(c)**e,y,z+b*Math.sign(s)*Math.abs(s)**e);U.push(1-i/n,k/(m-1))}});const up=R[m-1][0]>R[0][0];
  for(let k=0;k<m-1;k++)for(let i=0;i<n;i++){const a=k*(n+1)+i,b=a+n+1;up?I.push(a,b,a+1,a+1,b,b+1):I.push(a,a+1,b,a+1,b+1,b)}
  if(cap)for(const k of[0,m-1]){const o=P.length/3,r=R[k];P.push(r[5]||0,r[0],r[3]||0);U.push(.5,k?1:0);for(let i=0;i<n;i++){const a=k*(n+1)+i;(k>0)===up?I.push(o,a+1,a):I.push(o,a,a+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  // 接縫法線
  const N=g.attributes.normal;for(let k=0;k<m;k++){const a=k*(n+1),b=a+n;v.set(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}return g};
export const std=o=>new THREE.MeshStandardMaterial(o);
export const canvas=(w,h,f,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(o.rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.g=g;return t};
export const FONT='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
