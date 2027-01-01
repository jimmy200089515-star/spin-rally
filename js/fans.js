// 觀眾：真人模型（Microsoft Rocketbox，MIT 授權）。骨架動作預先取樣成一張貼圖，每個人錯開時間播放；
// 激動程度 uE 低的時候站著或坐著呼吸、張望，高的時候拍手、歡呼。資產載不到時用呼叫端給的替代品（fb）
import*as THREE from'three';import{V,Q,PI}from'./gfx.js';import{fogKey}from'./sky.js';
// ── 真人觀眾 ─────────────────────────
// 資產（img/fans/）由離線工具產生：fans.bin（網格三級精細度＋動作）、fans.webp（全部人的貼圖；衣服是灰階，alpha 記「可染色」的範圍）
const U=f=>new URL('../img/fans/'+f,import.meta.url).href;let D=null;
const pic=async(b,w)=>{try{return await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none',...(w?{resizeWidth:w,resizeHeight:w/2,resizeQuality:'high'}:{})})}catch(e){const i=new Image();i.src=URL.createObjectURL(b);await i.decode();return i}};
const get=async f=>{for(let k=0;;k++)try{const r=await fetch(U(f));if(!r.ok)throw Error(f+' '+r.status);return r}catch(e){if(k>1)throw e;await new Promise(q=>setTimeout(q,700))}};
// 解壓縮：新瀏覽器用內建的，舊的（iOS 16.4 以前）自己解
function inflate(s,n){const o=new Uint8Array(n);let p=10,b=0,c=0,q=0;const bits=k=>{while(c<k){b|=s[p++]<<c;c+=8}const v=b&(1<<k)-1;b>>>=k;c-=k;return v},
  tree=l=>{const C=new Uint16Array(16),S=new Uint16Array(l.length),f=[0,0];for(const x of l)C[x]++;C[0]=0;for(let i=1;i<15;i++)f[i+1]=f[i]+C[i];l.forEach((x,i)=>{if(x)S[f[x]++]=i});return[C,S]},
  sym=([C,S])=>{for(let l=1,a=0,f=0,i=0;l<16;l++){a|=bits(1);const m=C[l];if(a-m<f)return S[i+a-f];i+=m;f=f+m<<1;a<<=1}throw Error('壓縮檔壞了')},LB=[],LE=[],DB=[],DE=[];
  for(let i=0,v=3;i<28;i++){LE[i]=i<8?0:(i>>2)-1;LB[i]=v;v+=1<<LE[i]}LB[28]=258;LE[28]=0;for(let i=0,v=1;i<30;i++){DE[i]=i<4?0:(i>>1)-1;DB[i]=v;v+=1<<DE[i]}
  for(let end=0;!end;){end=bits(1);const t=bits(2);if(!t){b=c=0;const m=s[p]|s[p+1]<<8;p+=4;o.set(s.subarray(p,p+m),q);p+=m;q+=m;continue}let L,T;if(t===1){L=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));T=tree(Array(30).fill(5))}else{const a=bits(5)+257,d=bits(5)+1,h=bits(4)+4,z=Array(19).fill(0);for(let i=0;i<h;i++)z[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3);const Z=tree(z),l=[];while(l.length<a+d){const y=sym(Z);if(y<16)l.push(y);else{const v=y===16?l[l.length-1]:0;let m=y===16?3+bits(2):y===17?3+bits(3):11+bits(7);while(m--)l.push(v)}}L=tree(l.slice(0,a));T=tree(l.slice(a))}
    for(;;){const y=sym(L);if(y<256)o[q++]=y;else if(y===256)break;else{let m=LB[y-257]+bits(LE[y-257]);const d=sym(T),k=q-DB[d]-bits(DE[d]);for(let j=k;m--;)o[q++]=o[j++]}}}return o}
// 有差分的段還原（格式見標頭的 sec：[起點, 長度, 間隔]）
async function unpack(f){const n=new DataView(f).getUint32(4,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(f,8,n))),z=new Uint8Array(f,8+n);let u;if(window.DecompressionStream)u=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());else u=inflate(z,H.size);if(u.length!==H.size)throw Error('觀眾資產不完整');
  for(const[o,l,st]of H.sec)if(st){const m=l/2,w=new Uint16Array(m);for(let i=0;i<m;i++){const x=u[o+i]|u[o+m+i]<<8;w[i]=(x>>>1^-(x&1))+(i>=st?w[i-st]:0)}u.set(new Uint8Array(w.buffer),o)}return{H,b:u.buffer}}
const load=lite=>D||=(async()=>{try{const[{H,b},w]=await Promise.all([get('fans.bin').then(r=>r.arrayBuffer()).then(unpack),get('fans.webp').then(r=>r.blob()).then(b=>pic(b,lite?2048:0))]),A=(i,T)=>new T(b,H.sec[i][0],H.sec[i][1]/T.BYTES_PER_ELEMENT);
  const sk=new THREE.DataTexture(A(0,Uint16Array),H.nb*2,H.rows,THREE.RGBAFormat,THREE.HalfFloatType);sk.needsUpdate=true;const map=new THREE.Texture(w);map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;map.anisotropy=8;map.needsUpdate=true;
  return{H,sk,map,at:[[A(1,Int16Array),4,'position'],[A(2,Int8Array),4,'normal'],[A(3,Uint16Array),2,'uv'],[A(4,Uint8Array),4,'aB'],[A(5,Uint8Array),4,'aW']],ix:A(6,Uint16Array)}}catch(e){D=null;throw e}})();
const geo=(d,k,l)=>{const[v0,nv,i0,ni]=d.H.people[k].l[l],g=new THREE.BufferGeometry();for(const[a,s,n]of d.at)g.setAttribute(n,new THREE.BufferAttribute(a.subarray(v0*s,(v0+nv)*s),s,n!=='aB'));g.setIndex(new THREE.BufferAttribute(d.ix.subarray(i0,i0+ni),1));return g};
// 每個人的衣服顏色
const T1=['#e9e7e2','#f3f2ee','#24272e','#343a46','#808892','#b4bac3','#22406c','#4272ac','#93b5d8','#a2262d','#c64a3c','#dba63c','#2f6b50','#86ab90','#6c5280','#d68ea2','#c6b196','#5b4839','#d97a3e','#3f9aa2'],JN=['#2c3b56','#3c5172','#58728f','#20252f','#7b90a8','#2b2e34'],DK=['#1b1d22','#23293a','#35383f'];
const WD={m01:[T1,['#b39d77','#4b5563','#2f3a4a','#87775e','#cfc4ae']],m06:[T1,JN],m07:[['#474a4c','#2b3240','#5c5346','#3d4a3e','#6a6c70','#23262c'],JN],m09:[T1,JN],m10:[['#9a2126','#1f3a68','#22252b','#2c6a50','#c9732e','#5b6068'],DK],sm4:[['#2350a0','#b3262c','#22252b','#2a7a58','#dd9a2e','#e6e5e0'],['#dedede','#20242c','#22406c','#7d828a']],f03:[['#7c3288','#b13c5c','#2f6f86','#e2ddd2','#22304e','#d2963c','#1f2126'],DK],f08:[T1,JN],f11:[['#44291f','#5e2634','#28344c','#31493f','#6e6a66','#7c4030','#22252b','#a88d74'],JN],f12:[['#24272c','#3c414b','#6b2f6e','#22406c','#8c9098','#7a2a30'],JN],f17:[T1,JN],sf2:[T1,['#1d2026','#4a4d3f','#6b6253','#2b3444']]};
const SET={m:{m06:1,m07:1,m09:1.4,m10:1.4,f03:1.2,f08:1,f11:1.3,sf2:1.3},b:{m01:1.2,sm4:1.1,m09:1,f12:1.1,f08:.9,sf2:1.1,f03:1},a:{m01:1,m06:1,m07:1,m09:1.4,m10:1.4,sm4:.5,f03:1.1,f08:1,f11:1.3,f12:.8,f17:.7,sf2:1.3}};
const VH='#include <common>\nattribute vec4 aB,aW,iA,iB,iC;attribute vec3 iT,iD;uniform highp sampler2D uSk;uniform float uT,uE;varying vec3 vTn;varying float vKn,vFl;',
VF=`
vec3 rq(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void fan(out vec3 P,out vec3 N){float e=smoothstep(iC.x*.8,iC.x*.8+.25,uE),t0=mod(uT*iA.z+iA.w,iA.y),t1=mod(uT*iB.z+iB.w,iB.y),f0=fract(t0),f1=fract(t1);int r0=int(iA.x+.5)+int(t0),r1=int(iB.x+.5)+int(t1);vec4 w=vec4(1.-aW.x-aW.y-aW.z,aW.xyz);vec3 o=position*2.;P=vec3(0.);N=vec3(0.);
for(int i=0;i<4;i++){if(w[i]<.002)continue;int b=int(aB[i]+.5)*2;vec4 q;vec3 p;if(e<1.){q=mix(texelFetch(uSk,ivec2(b,r0),0),texelFetch(uSk,ivec2(b,r0+1),0),f0);p=mix(texelFetch(uSk,ivec2(b+1,r0),0).xyz,texelFetch(uSk,ivec2(b+1,r0+1),0).xyz,f0);}
if(e>0.){vec4 k=mix(texelFetch(uSk,ivec2(b,r1),0),texelFetch(uSk,ivec2(b,r1+1),0),f1);vec3 s=mix(texelFetch(uSk,ivec2(b+1,r1),0).xyz,texelFetch(uSk,ivec2(b+1,r1+1),0).xyz,f1);s.z+=iC.y;if(e<1.){k*=dot(k,q)<0.?-1.:1.;q=mix(q,k,e);p=mix(p,s,e);}else{q=k;p=s;}}
q=normalize(q);P+=w[i]*(rq(q,o-texelFetch(uSk,ivec2(b+1,int(iC.w+.5)),0).xyz)+p);N+=w[i]*rq(q,normal);}
vKn=floor(aW.w*4.25+.5);vTn=vKn<1.5?iT:iD;P.y+=iC.z;}
void main(){vec3 fP,fN;fan(fP,fN);`;
const hook=(m,cU,sk,dep,fl=0)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,cU,{uSk:{value:sk},uFl:{value:fl}});s.vertexShader=s.vertexShader.replace('#include <common>',VH).replace('void main() {',VF).replace('#include <beginnormal_vertex>',dep?'#include <beginnormal_vertex>':'vec3 objectNormal=normalize(fN);').replace('#include <begin_vertex>',`vec3 transformed=fP;${dep?'':'{mat4 mI=modelMatrix*instanceMatrix;vec3 a=normalize(mat3(mI)*fN),b=normalize(vec3(0.,1.2,0.)-(mI*vec4(fP,1.)).xyz);vFl=max(0.,dot(a,b)*.75+.25);}'}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTn;varying float vKn,vFl;uniform float uFl;float fM=0.;vec3 sk(vec3 c){return mix(vec3(dot(c,vec3(.3,.59,.11))),c,.90)*1.45;}').replace('#include <map_fragment>',`{if(vKn<2.5&&!gl_FrontFacing)discard;vec4 x=texture2D(map,vMapUv);if(vKn>2.5){diffuseColor.a=${dep?'x.a':'clamp((x.a-.36)/max(fwidth(x.a),.02)+.5,0.,1.);if(diffuseColor.a<.03)discard'};}else if(vKn>.5){fM=clamp((1.-x.a)*2.,0.,1.);x.rgb=mix(sk(x.rgb),min(vTn*x.rgb*4.55,vec3(.92)),fM);}else x.rgb=sk(x.rgb);diffuseColor.rgb*=x.rgb;}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=vKn>2.5?.70:mix(.62,.93,fM);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(vKn>2.5)normal*=faceDirection;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vFl*uFl;')};m.customProgramCacheKey=()=>'fanR'+(dep?1:0)+fogKey();return m};
// L：{x,y,z,r,c?,k?,l?}（c 上衣顏色、k 指定人、l 指定精細度）。opt：dim 亮度、short 海灘穿著、lite 手機、fl 場中央反射過來的補光、fb 載不到資產時的替代品
export function fans(L,sit,cU,{dim=1,short=0,rnd=Math.random,lite=false,fl=0,fb}={}){const G=new THREE.Group(),sg=new THREE.BufferGeometry(),tag=new THREE.Mesh(sg,new THREE.MeshBasicMaterial());let dead=0,cs=false,dm;tag.visible=false;G.add(tag);sg.addEventListener('dispose',()=>{dead=1;dm?.dispose()});
  Object.defineProperty(G,'castShadow',{get:()=>false,set:x=>{cs=x;G.children.forEach(c=>c.castShadow=x)},configurable:true});
  // 亂數自己一組，載入快慢不影響場景其他東西
  let z=rnd()*4294967296>>>0;const R=()=>{z=z+0x6D2B79F5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},pick=a=>a[R()*a.length|0];
  const S=SET[sit?'a':short?'b':'m'],N=Object.keys(S),W=N.reduce((a,k)=>a+S[k],0);
  // 離鏡頭多遠：兩端球員的眼睛都算，背後看不到的不算
  const far=p=>{let d=99;for(const s of[-1,1])if(s*p.z<3.4)d=Math.min(d,Math.hypot(p.x,p.z-s*3.2));return d};
  // 附近不要出現同一個人、同一色的衣服
  const P=[],nb=p=>{const o=[];for(let i=P.length-1;i>=0&&i>P.length-70;i--){const q=P[i],d=Math.hypot(p.x-q.p.x,p.z-q.p.z);if(d<5)o.push([q,d])}return o},one=()=>{let w=R()*W;return N.find(q=>(w-=S[q])<0)||N[0]};
  for(const p of L){const o=nb(p);let k=p.k,n=0;if(!k)do k=one();while(++n<9&&o.some(([q,d])=>q.k===k&&d<(n<5?2.2:1.1)));let top=p.c,m=0;if(!top)do top=pick(WD[k][0]);while(++m<8&&o.some(([q,d])=>q.top===top&&(d<1.3||q.k===k)));
    const d=far(p),l=p.l??(lite?(d<6?1:2):d<6.6?0:d<13.6?1:2);P.push({p,k,l,top,bot:pick(WD[k][1]),a:R(),b:R(),c:R(),t:R(),y:R(),s:R(),i:R(),h:R(),e:R()})}
  load(lite).then(d=>{if(dead)return;const{H,sk,map}=d,m=hook(new THREE.MeshStandardMaterial({map,side:2,alphaToCoverage:true,envMapIntensity:.6}),cU,sk,0,fl);m.color.setScalar(dim);dm=hook(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map}),cU,sk,1);const B=new Map();for(const q of P){const k=q.k+q.l;B.has(k)||B.set(k,[]);B.get(k).push(q)}
    const c=new THREE.Color(),e=new THREE.Euler(),q=new Q(),M4=new THREE.Matrix4();for(const l of B.values()){const n=l.length,k=H.people.findIndex(o=>o.id===l[0].k),pr=H.people[k],cl_=H.clips[pr.sx],g=geo(d,k,l[0].l),at=(nm,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);g.setAttribute(nm,a);return a},A=at('iA',4),Bb=at('iB',4),Cc=at('iC',4),T=at('iT',3),Dd=at('iD',3),o=new THREE.InstancedMesh(g,m,n);
      l.forEach((u,i)=>{const s=(pr.sx==='m'?.965:.975)+u.a*.07,stand=sit&&u.e>.74;M4.compose(new V(u.p.x,u.p.y,u.p.z),q.setFromEuler(e.set(0,u.p.r+PI+(u.b-.5)*(sit?.34:.5),0)),new V(s*(.96+u.c*.09),s,s));o.setMatrixAt(i,M4);
        const I=cl_[sit?(u.i<.55?'s0':'s1'):u.i<.45?'i0':u.i<.75?'i1':'i2'],X=cl_[sit&&!stand?(u.h<.6?'sc':'sh'):u.h<.45?'c0':u.h<.75?'h0':'h1'];
        A.setXYZW(i,I[0],I[1],I[2]*(.85+u.s*.3),u.t*I[1]);Bb.setXYZW(i,X[0],X[1],X[2]*(.88+u.s*.24),u.y*X[1]);Cc.setXYZW(i,u.y,stand?.36:0,sit?-.02:-pr.g,H.bj[pr.sx]);c.set(u.top);T.setXYZ(i,c.r,c.g,c.b);c.set(u.bot);Dd.setXYZ(i,c.r,c.g,c.b)});
      o.customDepthMaterial=dm;o.frustumCulled=false;o.receiveShadow=l[0].l<2;o.castShadow=cs;G.add(o)}},er=>{console.warn('觀眾模型載不到，改用簡單版',er);if(dead)return;const o=fb?.();for(const c of o?o.isMesh?[o]:[...o.children]:[]){c.castShadow=cs;G.add(c)}});
  return G}
// 先載好（進場前等它，人就不會晚一步才出現）；載不到也不丟例外
export const ready=lite=>(lite==null?D||Promise.resolve():load(lite)).then(()=>true,()=>false);
