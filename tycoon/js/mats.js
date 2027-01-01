// 材質：紙模與噴漆的微凹凸、絨毛邊、會亮的窗戶與燈、海水。時間和天氣的數值放在 U，全部一起變
import*as THREE from'three';
export const U={t:{value:0},night:{value:0},pow:{value:1},rain:{value:0},tx:{value:null},wv:{value:null}};
// 可以無縫接的雜訊
const per=(n,seed)=>{const g=new Float32Array(n*n);let s=seed;for(let i=0;i<g.length;i++){s=(s*1664525+1013904223)>>>0;g[i]=s/4294967296}return(x,y)=>{x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h),q=(a,b)=>g[((b%n+n)%n)*n+(a%n+n)%n];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}};
const caus=(x,y)=>{const T=Math.PI*2,px=x*T-250,py=y*T-250;let ix=px,iy=py,c=1;const t=7.3;for(let n=0;n<4;n++){const k=t*(1-3.5/(n+1)),a=px+Math.cos(k-ix)+Math.sin(k+iy),b=py+Math.sin(k-iy)+Math.cos(k+ix);ix=a;iy=b;c+=1/Math.hypot(px/(Math.sin(ix+k)/.005),py/(Math.cos(iy+k)/.005))}c=1.17-Math.pow(c/4,1.4);return Math.pow(Math.abs(c),8)};
const tex=(d,n)=>{const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
// r 細顆粒、g 大塊深淺、b 水底光紋、a 中等起伏
export const init=()=>{if(U.tx.value)return;const n=256,d=new Uint8Array(n*n*4),A=per(96,3),B=per(40,9),C=per(128,21),E=per(8,5),F=per(17,7);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,k=(j*n+i)*4;d[k]=255*(A(x,y)*.45+B(x,y)*.25+C(x,y)*.3);d[k+1]=255*(E(x,y)*.6+F(x,y)*.4);d[k+2]=255*Math.min(1,caus(x,y));d[k+3]=255*(F(x,y)*.5+B(x,y)*.5)}U.tx.value=tex(d,n);
  const m=128,w=new Uint8Array(m*m*4),P=per(7,11),Q=per(15,13),S=per(31,17),h=(x,y)=>P(x,y)*.5+Q(x,y)*.32+S(x,y)*.18,e=1/m;for(let j=0;j<m;j++)for(let i=0;i<m;i++){const x=i/m,y=j/m,k=(j*m+i)*4;w[k]=128+900*(h(x+e,y)-h(x-e,y))*.5;w[k+1]=128+900*(h(x,y+e)-h(x,y-e))*.5;w[k+2]=255*h(x,y);w[k+3]=255}U.wv.value=tex(w,m)};
// 一般模型。uv.x：9 是窗戶（晚上隨機亮）、10 是燈（照自己的顏色亮）
// 亮度只留正常範圍：側到看不見的面算出來可能是負的或壞掉，景深會把它糊成一塊白
const SAFE='if(!(outgoingLight.r>=0.&&outgoingLight.g>=0.&&outgoingLight.b>=0.))outgoingLight=max(diffuseColor.rgb*.4,0.);outgoingLight=min(outgoingLight,vec3(30.));\n#include <opaque_fragment>';
export const safe=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',SAFE)};m.customProgramCacheKey=()=>'ty-safe';return m};
export const toy=(m,{bump=.007,sc=1.7,blot=.1,fuzz=0,glow=1.7}={})=>{const f=x=>x.toFixed(4);m.onBeforeCompile=s=>{s.uniforms.uTx=U.tx;s.uniforms.uNight=U.night;s.uniforms.uT=U.t;s.uniforms.uPow=U.pow;
  s.vertexShader='varying vec3 vLp,vLn;varying vec2 vGl;\n'+s.vertexShader.replace('#include <project_vertex>','vLp=transformed;vLn=objectNormal;vGl=uv;\n#include <project_vertex>');
  s.fragmentShader='varying vec3 vLp,vLn;varying vec2 vGl;uniform sampler2D uTx;uniform float uNight,uT,uPow;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
vec3 tn=abs(vLn);vec2 tq=(tn.y>tn.x&&tn.y>tn.z?vLp.xz:tn.x>tn.z?vLp.zy:vLp.xy)*${f(sc)};float isW=step(8.5,vGl.x)*step(vGl.x,9.5),isL=step(9.5,vGl.x);
if(isW>.5)diffuseColor.rgb*=1.-uNight*.72;diffuseColor.rgb*=1.+(texture2D(uTx,tq*.23).g-.5)*${f(blot*2)}*(1.-isW)+(texture2D(uTx,tq).r-.5)*${f(blot)}*(1.-isW);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.1,isW);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec2 qx=dFdx(tq),qy=dFdy(tq);float h0=texture2D(uTx,tq).r,hx=texture2D(uTx,tq+qx).r-h0,hy=texture2D(uTx,tq+qy).r-h0;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(hx*r1+hy*r2)*${f(bump)}*(1.-isW);vec3 bn=abs(dt)*normal-gr;float bl=dot(bn,bn);if(bl>1e-16&&dot(bn,normal)>.15*sqrt(bl))normal=bn/sqrt(bl);}`)
   .replace('#include <opaque_fragment>',SAFE)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(vGl.x>8.5){float on=isL>.5?smoothstep(.12,.6,uNight):step(vGl.y*.9+.06,uNight);totalEmissiveRadiance+=(isL>.5?diffuseColor.rgb*(1.+.14*sin(uT*5.+vGl.y*50.)):mix(vec3(1.,.5,.13),vec3(1.,.74,.34),fract(vGl.y*13.7))*(.5+.6*fract(vGl.y*7.3)))*on*uPow*${f(glow)};}
${fuzz?`{float rm=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*rm*rm*${f(fuzz)}*(1.-uNight*.85);}`:''}`)};
  const k=['ty-toy2',bump,sc,blot,fuzz,glow].join('|');m.customProgramCacheKey=()=>k;return m};
// 海。sd：每一點離岸多遠
export const sea=(m,sd,[SX,SZ,cz])=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTx:U.tx,uWv:U.wv,uSd:{value:sd},uT:U.t,uNight:U.night,uRain:U.rain});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=`varying vec3 vW;uniform sampler2D uTx,uWv,uSd;uniform float uT,uNight,uRain;float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n`+s.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
vec2 w=vW.xz;float sd=texture2D(uSd,vec2(w.x/${SX.toFixed(3)}+.5,(w.y-(${cz.toFixed(3)}))/${SZ.toFixed(3)}+.5)).r*2.;vec2 wa=texture2D(uWv,w*.085+vec2(uT*.011,uT*.007)).xy-.5,wb=texture2D(uWv,w*.19-vec2(uT*.016,-uT*.012)).xy-.5,wv=wa*1.1+wb*.9;
float ca=min(texture2D(uTx,w*.17+wv*.05+vec2(uT*.012,uT*.006)).b,texture2D(uTx,w*.205-wv*.05-vec2(uT*.009,-uT*.011)).b);float sh=1.-smoothstep(.25,1.9,sd);
diffuseColor.rgb*=.93+.16*(wa.x+wb.y+.3);diffuseColor.rgb+=vec3(.42,.75,.66)*ca*(.28+.75*sh)*(1.-uNight*.8);
float nz=texture2D(uTx,w*.31+vec2(uT*.006,-uT*.004)).a,ed=.085+.05*sin(uT*.9+nz*8.+w.x*.7),f1=smoothstep(ed+.05,ed-.02,sd+(nz-.5)*.13),b2=fract(sd*1.9-uT*.12+(nz-.5)*.3),f2=smoothstep(.0,.06,b2)*smoothstep(.16,.07,b2)*smoothstep(.62,.2,sd)*smoothstep(.34,.6,nz);
float foam=clamp(f1+f2*.5,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,1.,.985),foam*.92);
if(uRain>.01){for(int i=0;i<2;i++){vec2 g=w*(1.7+float(i)*.9)+float(i)*9.3,c=floor(g),f=fract(g)-.5;float h=hq(c),T=uT*1.7+h*7.,k=fract(T),h2=hq(c+floor(T));if(h2>.42)continue;h2*=2.3;float d=length(f-(vec2(h2,fract(h2*57.))-.5)*.5);foam+=0.;diffuseColor.rgb+=uRain*(1.-k)*(1.-k)*smoothstep(.03,0.,abs(d-k*.24))*vec3(.5);}}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,foam);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(normalize(vec3(wv.x*(.34+uRain*.5),1.,wv.y*(.34+uRain*.5))),0.)).xyz);')
   .replace('#include <opaque_fragment>',SAFE)};m.customProgramCacheKey=()=>'ty-sea5';return m};
