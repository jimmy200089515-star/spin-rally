// 3D 的牌：上層象牙白（邊緣微微透光）、下層薄荷綠清漆、刻痕用墨的濃淡算出凹凸。144 張一次畫完
import*as THREE from'three';
import{V,Q,PI,std}from'../../js/gfx.js';
import{COLS,ROWS}from'./tiles.js';
export const TW=1,TH=1.34,TD=.8;
const IV=new THREE.Color('#faf2df'),MT=new THREE.Color('#6cc3b0'),SEAM=-.07;
// 圓角長方體：正面的平面帶著牌面座標，中間一道接縫
function geo(){const P=[],N=[],C=[],F=[],I=[],rc=.12,rb=.085,n=3,pts=[];for(let c=0;c<4;c++)for(let i=0;i<=n;i++){const a=(c+i/n)*PI/2,sx=c===0||c===3?1:-1,sy=c<2?1:-1;pts.push([sx*(TW/2-rc),sy*(TH/2-rc),Math.cos(a),Math.sin(a)])}const m=pts.length;
  const ring=(inset,z,nx,nz,col,f)=>{const o=P.length/3;for(const[x,y,c,s]of pts){P.push(x+c*(rc-inset),y+s*(rc-inset),z);N.push(c*nx,s*nx,nz);C.push(col.r,col.g,col.b);F.push(f)}return o},join=(a,b)=>{for(let i=0;i<m;i++){const j=(i+1)%m;I.push(a+i,b+i,a+j,a+j,b+i,b+j)}},cap=(a,d)=>{for(let i=1;i<m-1;i++)d>0?I.push(a,a+i,a+i+1):I.push(a,a+i+1,a+i)};
  let p;const f=TD/2;cap(ring(rb,f,0,1,IV,1),1);for(let i=0;i<=3;i++){const a=i/3*PI/2,q=ring(rb*(1-Math.sin(a)),f-rb*(1-Math.cos(a)),Math.sin(a),Math.cos(a),IV,.5);if(i)join(p,q);p=q}let q=ring(0,SEAM+.012,1,0,IV,.5);join(p,q);const d=IV.clone().multiplyScalar(.45);p=ring(0,SEAM+.012,.8,-.6,d,.5);q=ring(.016,SEAM,1,0,d,.5);join(p,q);p=ring(.016,SEAM,1,0,MT.clone().multiplyScalar(.5),0);q=ring(0,SEAM-.012,.8,.6,MT.clone().multiplyScalar(.5),0);join(p,q);p=ring(0,SEAM-.012,1,0,MT,0);
  for(let i=3;i>=0;i--){const a=i/3*PI/2,q=ring(rb*(1-Math.sin(a)),-f+rb*(1-Math.cos(a)),Math.sin(a),-Math.cos(a),MT,0);join(p,q);p=q}cap(ring(rb,-f,0,-1,MT,0),-1);
  const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));A('position',P,3);A('normal',N,3);A('color',C,3);A('kd',F,1);g.setIndex(I);return g}
function mat(tex,U){const m=std({vertexColors:true,roughness:.3,envMapIntensity:.8});m.onBeforeCompile=s=>{s.uniforms.ink={value:tex};s.uniforms.uSS=U.ss;s.uniforms.uWin=U.win;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float kd;attribute vec3 uvo;varying float vK;varying vec3 vO,vL,vX,vY;varying float vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=kd;vO=uvo;vL=position;vR=fract(sin(float(gl_InstanceID)*12.9898)*43758.5453);mat3 iR=mat3(instanceMatrix);vX=normalize(normalMatrix*(iR*vec3(1.,0.,0.)));vY=normalize(normalMatrix*(iR*vec3(0.,1.,0.)));');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform sampler2D ink;uniform float uSS,uWin;varying float vK;varying vec3 vO,vL,vX,vY;varying float vR;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=.965+vR*.07;if(vK>.25)diffuseColor.b*=.97+vR*.05;vec2 fu=vL.xy/vec2(${(TW-.15).toFixed(3)},${(TH-.15).toFixed(3)})+.5,cu=(fu+vO.xy)/vec2(${COLS}.,${ROWS}.),gx=dFdx(cu),gy=dFdy(cu);vec2 eG=vec2(0.);float inkA=0.;
      if(vK>.75&&vO.z>.5&&fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.){vec4 q=textureGrad(ink,cu,gx,gy);inkA=q.a;vec2 e=max(vec2(1.2/1536.),(abs(gx)+abs(gy))*.7);eG=vec2(textureGrad(ink,cu+vec2(e.x,0.),gx,gy).a-textureGrad(ink,cu-vec2(e.x,0.),gx,gy).a,textureGrad(ink,cu+vec2(0.,e.y),gx,gy).a-textureGrad(ink,cu-vec2(0.,e.y),gx,gy).a);diffuseColor.rgb=diffuseColor.rgb*(1.-q.a)+q.rgb*vec3(.92,1.02,1.4);diffuseColor.rgb*=1.-.16*clamp(length(eG),0.,1.)*q.a;}`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.2,.3,step(.25,vK)),.48,inkA);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(vX*eG.x+vY*eG.y)*.42);')
    .replace('#include <opaque_fragment>',`if(vK>.25){float ed=max(abs(vL.x)/${(TW/2).toFixed(2)},abs(vL.y)/${(TH/2).toFixed(2)}),nv=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=vec3(1.,.66,.36)*uSS*(1.-inkA)*(.05*smoothstep(.72,1.,ed)+.10*nv*nv+.018);}outgoingLight+=vec3(1.,.82,.5)*uWin*step(1.5,vO.z)*(.10+.5*pow(1.-abs(fract(vL.x*.35+vL.y*.35+uWin*.0)-.5),6.));\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'mjtile';return m}
// 牌底下的接觸陰影：離桌面越高越淡越散
function shade(){const g=new THREE.PlaneGeometry(2,2).rotateX(-PI/2);return new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,vertexShader:'attribute float op;varying vec2 v;varying float a;void main(){v=uv*2.-1.;a=op;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying float a;void main(){vec2 q=1.-smoothstep(.62,1.,abs(v));gl_FragColor=vec4(.05,0.,.02,a*q.x*q.y);}'})}
export class Tiles{
  constructor(sc,atlas,n=144){const tex=new THREE.CanvasTexture(atlas.canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.premultiplyAlpha=true;this.U={ss:{value:1},win:{value:0}};const g=geo();this.uo=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);g.setAttribute('uvo',this.uo);
    this.body=new THREE.InstancedMesh(g,mat(tex,this.U),n);this.body.receiveShadow=true;const IM=this.body.instanceMatrix;
    // 影子用簡單的方塊去算，省很多三角形
    this.caster=new THREE.InstancedMesh(new THREE.BoxGeometry(TW*.97,TH*.97,TD*.97),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),n);this.caster.instanceMatrix=IM;this.caster.castShadow=true;
    const sg=new THREE.PlaneGeometry(2,2).rotateX(-PI/2);this.op=new THREE.InstancedBufferAttribute(new Float32Array(n),1);sg.setAttribute('op',this.op);this.sh=new THREE.InstancedMesh(sg,shade(),n);this.sh.renderOrder=1;
    for(const m of[this.body,this.caster,this.sh]){m.frustumCulled=false;sc.add(m)}this.m=new THREE.Matrix4();this.s=new V();this.q=new Q();this.v=new V()}
  // 放一張牌。k<0 看不到牌面，glow 是胡的那張
  put(i,p,q,s,k,on=true,glow=false){const{m,s:S}=this,e=m.elements;S.setScalar(on?s:0);m.compose(p,q,S);this.body.setMatrixAt(i,m);
    const ax=Math.abs(e[1])*TW/2+Math.abs(e[5])*TH/2+Math.abs(e[9])*TD/2,h=Math.max(0,p.y-ax),yaw=Math.atan2(-e[2],e[0]),d=(Math.hypot(e[4],e[6])*TH+Math.hypot(e[8],e[10])*TD)/2,sp=.16+h*.32,f=Math.max(d,TD*s*.45);this.v.set(p.x+h*.05,.008+(i%9)*.0005,p.z+h*.05);this.q.setFromAxisAngle(UP,yaw);S.set(on?TW*s/2+sp:0,1,on?f+sp:0);m.compose(this.v,this.q,S);this.sh.setMatrixAt(i,m);this.op.setX(i,Math.abs(p.x)>12||Math.abs(p.z)>12||s<.2?0:.62*Math.exp(-h*1.9));
    const z=on&&k>=0?glow?2:1:0,x=k<0?0:k%COLS,y=k<0?0:ROWS-1-(k/COLS|0),u=this.uo;if(u.getZ(i)!==z||z&&(u.getX(i)!==x||u.getY(i)!==y)){u.setXYZ(i,x,y,z);u.needsUpdate=true}
    this.body.instanceMatrix.needsUpdate=this.sh.instanceMatrix.needsUpdate=this.op.needsUpdate=true}
}
const UP=new V(0,1,0);
