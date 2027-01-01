// 真人模型：載入、上色、骨架。模型來源 Microsoft Rocketbox（MIT 授權，見 img/people/LICENSE.txt）
import*as THREE from'three';import{V,Q,PI,cl}from'./gfx.js';import{DATA,JOINT,HAND,SKIN,FACE}from'./realdata.js';
const v=(x=0,y=0,z=0)=>new V(x,y,z),M4=THREE.Matrix4,A=a=>v(a[0],a[1],a[2]),U=p=>new URL('../img/people/'+p,import.meta.url).href;
export const B={to:0,pv:1,ul:2,fl:3,wl:4,ur:5,fr:6,wr:7,tl:8,sl:9,ol:10,tr:11,sr:12,or:13,he:14,hl:15,hr:16,N:17};
// ── 載入：網路不穩時自動重試
const again=async f=>{for(let k=0;;k++)try{return await f()}catch(e){if(k>3)throw e;await new Promise(r=>setTimeout(r,350*2**k))}};
const memo={},once=(k,f)=>memo[k]||=f().catch(e=>{delete memo[k];throw e});
const LD=new THREE.TextureLoader();
const tex=(n,srgb)=>once(n,()=>again(async()=>{const t=await LD.loadAsync(U(n+'.webp'));if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;await t.image.decode?.();return t}));
const DONE={};
function part(p,buf){const g=new THREE.BufferGeometry(),n=p.n,P=new Float32Array(n*3),N=new Float32Array(n*3),a=new Int16Array(buf,p.pos,n*3),b=new Int8Array(buf,p.nor,n*4);for(let i=0;i<n;i++)for(let c=0;c<3;c++){P[i*3+c]=a[i*3+c]/16384;N[i*3+c]=b[i*4+c]/127}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(buf,p.uv,n*2),2,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(buf,p.si,n*4),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(buf,p.sw,n*4),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf,p.index,p.ni),1));
  // 表情（變形目標）
  if(p.mo){const id=new Uint16Array(buf,p.mi,p.nm);g.morphTargetsRelative=true;g.morphAttributes.position=FX.map(k=>{const d=new Int16Array(buf,p.mo[k],p.nm*3),o=new Float32Array(n*3);for(let j=0;j<p.nm;j++)for(let c=0;c<3;c++)o[id[j]*3+c]=d[j*3+c]/327670;return new THREE.BufferAttribute(o,3)})}
  return g}
export const FX=['blink','smile','open','focus','sad'];
// 握拳的手：把指定側的手指換成握住的位置
function gripped(p,buf,g,L,R){const o=g.clone(),P=o.attributes.position.array,N=o.attributes.normal.array,id=new Uint16Array(buf,p.gi,p.ng),a=new Int16Array(buf,p.gp,p.ng*3),b=new Int8Array(buf,p.gn,p.ng*4);for(let j=0;j<p.ng;j++){const i=id[j];if(P[i*3]>0?!R:!L)continue;for(let c=0;c<3;c++){P[i*3+c]=a[j*3+c]/16384;N[i*3+c]=b[j*4+c]/127}}return o}
const load=id=>once('b:'+id,async()=>{const L=DATA[id],[buf,...T]=await Promise.all([again(async()=>{const r=await fetch(U(id+'.bin'));if(!r.ok)throw new Error(id+' '+r.status);return r.arrayBuffer()}),...L.flatMap(p=>p.kind==='body'?[tex(p.src,1),tex(p.src+'_n'),tex(p.src+'_m')]:p.kind==='head'?[tex(id,1),tex(id+'_n')]:[tex(id+'_o',1)])]);let k=0;return DONE[id]=L.map(p=>{const t=T.slice(k,k+=p.kind==='body'?3:p.kind==='head'?2:1),g=part(p,buf);return{p,buf,g,t,v:{}}})});
export const LOOK_F=[0,1,0,0,1,0];
const ids=(look,golf)=>[(golf?'g':'b')+(LOOK_F[look]?'f':'m'),'h'+look];
export const preload=(looks,golf)=>Promise.all([...new Set(looks.flatMap(l=>ids(l,golf)))].map(load));
const handed=(q,L,R)=>q.v[''+!!L+!!R]||=gripped(q.p,q.buf,q.g,L,R);
// ── 材質
const C3=c=>({value:new THREE.Color(c)}),V3=a=>({value:v(...a)});
const SSS=`
#if NUM_DIR_LIGHTS > 0
reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*clamp(dot(normal,normalize(vViewPosition))*.8+.2,0.,1.)*mix(.028,.105,skn);
if(skn>.01){vec3 L=directionalLights[0].direction;float w=dot(normal,L);vec3 sc=vec3(smoothstep(-.28,.22,w)-smoothstep(-.02,.26,w))*vec3(1.,.28,.16);reflectedLight.directDiffuse+=diffuseColor.rgb*sc*directionalLights[0].color*.085*skn;float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.62,.5)*fr*.16*skn;}
#endif
{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.8+.03)*fr*.20*clo;}`;
function inj(m,key,{u={},head='',col='',rough='',end=''}){const nil={onBeforeCompile:{toString:()=>''}};m.customProgramCacheKey=()=>'real'+key+THREE.Material.prototype.customProgramCacheKey.call(nil);m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR;'+head).replace('#include <map_fragment>','#include <map_fragment>\n'+col).replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;'+rough).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+end)};return m}
// 球衣、褲子、皮膚：貼圖裡的衣服是灰階布料，遮罩 r=上衣 g=褲子 r+g=配色 b=皮膚
function bodyMat(q,{K,pants,look,print,arm}){const[map,nm,mk]=q.t,sk=SKIN[q.p.src],f=FACE[look],J=JOINT[LOOK_F[look]?'f':'m'],u={uK:{value:mk},uA:C3(K[0]),uB:C3(K[1]),uC:C3(K[2]),uP:C3(pants),uG:V3(f.map((x,i)=>cl(x/sk[i],.2,2.2))),uY:{value:J.L_UpperArm[1]-.405}};if(print)u.uT={value:print};if(arm){u.uE=V3(arm[0]);u.uD=V3(arm[1])}
  return inj(new THREE.MeshStandardMaterial({map,normalMap:nm,normalScale:new THREE.Vector2(.9,.9),roughness:.8,envMapIntensity:.8,side:arm?0:2,transparent:!!arm}),'B'+!!print+!!arm,{u,head:`uniform sampler2D uK;uniform vec3 uA,uB,uC,uP,uG;uniform float uY;${print?'uniform sampler2D uT;':''}${arm?'uniform vec3 uE,uD;':''}`,col:`vec3 mk=texture2D(uK,vMapUv).rgb;float tr=min(mk.r,mk.g),sh=mk.r-tr,pa=mk.g-tr,skn=mk.b,clo=clamp(sh+pa+tr,0.,1.);{vec3 b=diffuseColor.rgb,c=uA;${print?`
if(abs(vMapUv.x-.5)<.181){bool bk=vR.z>.02;float y=vR.y-uY-(bk?0.:.055);vec2 uv=vec2(bk?.75+vR.x*1.02:.25-vR.x*1.02,(y+.14)*1.45);vec2 dx=dFdx(vec2(vR.x*1.02,y*1.45)),dy=dFdy(vec2(vR.x*1.02,y*1.45));float a=atan(abs(vR.z-.02)*1.25,abs(vR.x)),w=fwidth(a)+.01;c=mix(c,uC,smoothstep(.44+w,.44-w,a)*step(y,.33));c=mix(c,uB,smoothstep(.035+w,.035-w,abs(a-.475))*step(y,.33));if(y<.40)c=mix(c,uB,textureGrad(uT,uv,dx,dy).r);}`:''}
diffuseColor.rgb=b*(1.-clo-skn)+b*2.*(c*sh+uP*pa+uB*tr)+b*uG*skn;${arm?'diffuseColor.a=smoothstep(.10,.46,dot(vR-uE,uD));':''}}`,rough:'roughnessFactor=mix(.62,.84,clo);roughnessFactor=mix(roughnessFactor,.50,skn);',end:SSS})}
const headMat=q=>inj(new THREE.MeshStandardMaterial({map:q.t[0],normalMap:q.t[1],roughness:.55,envMapIntensity:.8}),'H',{col:'float eye=step(vMapUv.x,.34)*step(vMapUv.y,.135)*step(.19,vMapUv.x),skn,clo=0.;{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));skn=smoothstep(.045,.13,l)*(1.-eye)*step(.33,max(vMapUv.y,vMapUv.x));}',rough:'roughnessFactor=mix(mix(.62,.47,skn),.10,eye);',end:SSS});
const hairMat=q=>inj(new THREE.MeshStandardMaterial({map:q.t[0],alphaTest:.38,alphaToCoverage:true,side:2,roughness:.52,envMapIntensity:.8}),'O',{});
// ── 骨架
const FR=(o,y,h)=>{const z=h.clone().addScaledVector(y,-h.dot(y)).normalize();return new M4().makeBasis(v().crossVectors(y,z),y,z).setPosition(o)},Z=v(0,0,1),S_=['L_','R_'];
const q0=new Q(),q1=new Q(),q2=new Q(),t0=v(),t1=v(),X0=new M4(),X1=new M4(),ONE=v(1,1,1);
// 目標＝上一節的方向再接上原本的夾角，然後用最小的扭轉對準 y 軸
function swing(out,par,rel,y){X0.extractRotation(par).multiply(rel);t0.setFromMatrixColumn(X0,1);q0.setFromUnitVectors(t0,y);X1.makeRotationFromQuaternion(q0).multiply(X0);out.copy(X1)}
// 手握東西的座標：y 沿握把往前、z 是掌心方向
export function gripFrame(f,i,th=35,off=[.080,.002,.029]){const[h,K,F,N]=HAND[f?'f':'m'][i].map(A),a=th*PI/180,y=K.clone().multiplyScalar(Math.cos(a)).addScaledVector(F,Math.sin(a)),x=v().crossVectors(y,N);return new M4().makeBasis(x,y,N).setPosition(h.clone().addScaledVector(F,off[0]).addScaledVector(K,off[1]).addScaledVector(N,off[2]))}
export class Rig{
  constructor(g,f){const J=this.J={};for(const[k,a]of Object.entries(JOINT[f?'f':'m']))J[k]=a.length?A(a):a;this.f=f;this.b=Array.from({length:B.N},()=>{const o=new THREE.Bone();o.matrixAutoUpdate=false;g.add(o);return o});const bm=this.bm=Array.from({length:B.N},()=>new M4());
    S_.forEach((s,i)=>{const a=i?B.ur:B.ul,t=i?B.tr:B.tl,U_=J[s+'UpperArm'],E=J[s+'Forearm'],H=J[s+'Hand'],T=J[s+'Thigh'],K=J[s+'Calf'],F=J[s+'Foot'];bm[a]=FR(U_,U_.clone().sub(E).normalize(),Z);bm[a+1]=FR(E,E.clone().sub(H).normalize(),Z);bm[a+2]=bm[a+1].clone();bm[t]=FR(T,T.clone().sub(K).normalize(),Z);bm[t+1]=FR(K,K.clone().sub(F).normalize(),Z);bm[t+2]=new M4().makeRotationY(i?-.25:.25).setPosition(F);bm[i?B.hr:B.hl]=new M4().setPosition(H)});bm[B.he]=new M4().setPosition(J.Head);
    this.L=[J.L_UpperArm.distanceTo(J.L_Forearm),J.L_Forearm.distanceTo(J.L_Hand),J.L_Thigh.distanceTo(J.L_Calf),J.L_Calf.distanceTo(J.L_Foot)];this.ank=J.L_Foot.y-J.ground;this.k=-J.ground/1.005;this.up=J.Head.clone().sub(J.Neck);this.sk=new THREE.Skeleton(this.b,bm.map(m=>m.clone().invert()));
    const R=m=>new M4().extractRotation(m),rel=(p,c)=>R(bm[p]).invert().multiply(R(bm[c]));this.rel={};for(const[p,c]of[[0,2],[2,3],[0,5],[5,6],[1,8],[8,9],[1,11],[11,12],[3,15],[6,16]])this.rel[c]=rel(p,c);this.tw=[0,0];for(let i=0;i<B.N;i++)this.b[i].matrix.copy(bm[i])}
  // hand[i]：手（綁定座標 → 世界）的矩陣；沒給就順著前臂自然放鬆
  fix(hand){const M=i=>this.b[i].matrix,run=(p,a,b)=>{const pa=v().setFromMatrixPosition(M(a)),pb=v().setFromMatrixPosition(M(b)),yb=v().setFromMatrixColumn(M(b),1).normalize();swing(M(a),M(p),this.rel[a],pa.clone().sub(pb).normalize());M(a).setPosition(pa);swing(M(b),M(a),this.rel[b],yb);M(b).setPosition(pb)};run(0,2,3);run(0,5,6);run(1,8,9);run(1,11,12);
    for(let i=0;i<2;i++){const f=i?B.fr:B.fl,h=i?B.hr:B.hl,F=M(f),pf=v().setFromMatrixPosition(F),y=t1.setFromMatrixColumn(F,1).normalize(),wr=pf.clone().addScaledVector(y,-this.L[1]),H0=X0.extractRotation(F).multiply(this.rel[h]);let an=0;
      if(hand[i]){const H=X1.extractRotation(hand[i]);q1.setFromRotationMatrix(H0).invert();q2.setFromRotationMatrix(H).multiply(q1);an=2*Math.atan2(q2.x*y.x+q2.y*y.y+q2.z*y.z,q2.w);while(an-this.tw[i]>PI)an-=2*PI;while(an-this.tw[i]<-PI)an+=2*PI;if(Math.abs(an)>4)an-=Math.sign(an)*2*PI;this.tw[i]=an;M(h).copy(hand[i]).multiply(this.bm[h])}else{this.tw[i]*=.8;M(h).copy(H0).setPosition(wr)}
      const tw=(b,a)=>{q0.setFromAxisAngle(y,a);X1.makeRotationFromQuaternion(q0).multiply(X0.extractRotation(F));M(b).copy(X1).setPosition(pf)};an=cl(an,-2.5,2.5);tw(f+1,an*.92);tw(f,an*.30)}
    for(const o of this.b)o.matrixWorldNeedsUpdate=true}
  dispose(){this.sk.dispose()}}
const skinned=(g,m,sk)=>{const o=new THREE.SkinnedMesh(g,m);o.bind(sk,new M4());o.castShadow=o.receiveShadow=true;o.frustumCulled=false;return o};
// 一個人的所有網格。還沒下載完就先回傳空的，好了自動補上
export function people(G,rig,{look,K,pants,golf,print,hold}){const o={face:null,body:[],mats:[],dead:false};const go=L=>{if(o.dead)return;for(const q of L)if(q.p.kind==='body'){const m=bodyMat(q,{K,pants,look,print}),s=skinned(handed(q,hold[0],hold[1]),m,rig.sk);o.mats.push(m);o.body.push(s);s.layers.mask=G.layers.mask;G.add(s)}else{const m=q.p.kind==='head'?headMat(q):hairMat(q),s=skinned(q.g,m,rig.sk);o.mats.push(m);if(q.p.kind==='head')o.face=s;s.layers.mask=G.layers.mask;G.add(s)}},I=ids(look,golf);
  if(I.every(i=>DONE[i]))go(I.flatMap(i=>DONE[i]));else Promise.all(I.map(load)).then(a=>go(a.flat())).catch(e=>console.error('人物沒有載入',e));
  o.dispose=()=>{o.dead=true;o.mats.forEach(m=>m.dispose())};return o}
// 第一人稱的手：只取一隻前臂，靠近手肘的地方淡出
export class Arm{
  constructor({look=0,K,i=1,grip=true}){const f=LOOK_F[look],G=this.g=new THREE.Group(),R=this.rig=new Rig(G,f);this.i=i;this.f=f;this.G=gripFrame(f,i);this.Gi=this.G.clone().invert();const J=R.J,s=S_[i],e=J[s+'Forearm'],d=J[s+'Hand'].clone().sub(e),l=d.length();d.multiplyScalar(1/(l*l));const own=new Set(i?[B.fr,B.wr,B.hr]:[B.fl,B.wl,B.hl]),id='b'+(f?'f':'m');
    const go=L=>{if(this.dead)return;const q=L[0],k='a'+i+grip,g=q.v[k]||=(()=>{const a=handed(q,!i&&grip,i&&grip).clone(),I=a.index.array,S=a.attributes.skinIndex,W=a.attributes.skinWeight,ok=n=>{let w=0;for(let c=0;c<4;c++)if(own.has(S.getComponent(n,c)))w+=W.getComponent(n,c);return w>.5},o=[];for(let t=0;t<I.length;t+=3)if(ok(I[t])&&ok(I[t+1])&&ok(I[t+2]))o.push(I[t],I[t+1],I[t+2]);a.setIndex(o);return a})();const m=this.m=bodyMat(q,{K,pants:'#222',look,arm:[e.toArray(),d.toArray()]}),o=skinned(g,m,R.sk);o.castShadow=false;o.layers.mask=G.layers.mask;G.add(o)};if(DONE[id])go(DONE[id]);else load(id).then(go).catch(()=>{})}
  // m：握把（或手掌）的座標；el：手肘大概的位置
  set(m,el){const R=this.rig,i=this.i,H=this.Hm||=new M4();H.copy(m).multiply(this.Gi);const wr=R.J[S_[i]+'Hand'].clone().applyMatrix4(H),y=el.clone().sub(wr).normalize(),e=wr.clone().addScaledVector(y,R.L[1]),a=i?B.ur:B.ul;R.b[a].matrix.copy(FR(e.clone().add(v(i?.1:-.1,.24,.1)),v(i?.1:-.1,.24,.1).normalize(),Z));R.b[a+1].matrix.copy(FR(e,y,Z));R.b[0].matrix.identity();R.fix(i?[null,H]:[H,null])}
  // 攤開的手掌托著東西：F 指尖方向、N 掌心方向、p 東西的中心
  hold(F,N,p,el){const f=F.clone().normalize(),n=N.clone().addScaledVector(f,-N.dot(f)).normalize(),G=this.G9||=gripFrame(this.f,this.i,90,[.088,0,.032]).invert(),m=new M4().makeBasis(v().crossVectors(f,n),f,n).setPosition(p);const g=this.Gi;this.Gi=G;this.set(m,el);this.Gi=g}
  dispose(){this.dead=true;this.m?.dispose();this.rig.dispose()}}
