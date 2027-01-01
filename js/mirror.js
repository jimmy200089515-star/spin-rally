// 地板倒影：用上下顛倒的鏡頭先畫一次，再由地板材質取用
import*as THREE from'three';
const S=new THREE.Matrix4().makeScale(1,-1,1);
export class Mirror{
  constructor(k=.5){this.k=k;this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});const c=this.cam=new THREE.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrixWorldAutoUpdate=false;this.hide=[];this.u={uMr:{value:this.rt.texture},uMs:{value:new THREE.Vector2(1,1)},uMk:{value:0}}}
  render(r,scene,cam,w,h){const a=Math.max(2,Math.round(w*this.k)),b=Math.max(2,Math.round(h*this.k));if(this.rt.width!==a||this.rt.height!==b)this.rt.setSize(a,b);this.u.uMs.value.set(w,h);const c=this.cam;cam.updateMatrixWorld();c.matrixWorld.copy(S).multiply(cam.matrixWorld).multiply(S);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrix.elements[9]*=-1;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.layers.mask=cam.layers.mask;c.near=cam.near;c.far=cam.far;
    for(const o of this.hide){o.wv=o.visible;o.visible=false}r.setRenderTarget(this.rt);r.clear();r.render(scene,c);r.setRenderTarget(null);for(const o of this.hide)o.visible=o.wv;this.u.uMk.value=1}
  off(){this.u.uMk.value=0}
  // 讓材質會倒映。f0 正看的反射量、lod 模糊、mask 每點的強度（GLSL，可用 wP、nz()）
  apply(m,{f0=.05,lod=2,mask='1.',bump=.0,key=''}={}){const pre=m.onBeforeCompile;m.customProgramCacheKey=()=>'mir'+f0+lod+mask+bump+key;m.onBeforeCompile=(s,r)=>{pre?.call(m,s,r);Object.assign(s.uniforms,this.u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wQ;').replace('#include <project_vertex>','#include <project_vertex>\nwQ=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wQ;uniform sampler2D uMr;uniform vec2 uMs;uniform float uMk;
float hM(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hM(i),hM(i+vec2(1,0)),f.x),mix(hM(i+vec2(0,1)),hM(i+vec2(1,1)),f.x),f.y);}`).replace('#include <opaque_fragment>',`if(uMk>0.){vec2 u=gl_FragCoord.xy/uMs;u.y=1.-u.y;vec3 wP=wQ;float ms=${mask};u+=(vec2(nz(wP.xz*9.),nz(wP.zx*9.+7.))-.5)*${bump.toFixed(4)};float L=${lod.toFixed(2)};vec2 e=exp2(L)*.75/(uMs*${this.k.toFixed(2)});
vec3 R=textureLod(uMr,u,L).rgb*.28;R+=textureLod(uMr,u+e*vec2(1.,.4),L).rgb*.18;R+=textureLod(uMr,u+e*vec2(-.4,1.),L).rgb*.18;R+=textureLod(uMr,u-e*vec2(1.,.4),L).rgb*.18;R+=textureLod(uMr,u-e*vec2(-.4,1.),L).rgb*.18;
float nv=max(0.,dot(normalize(vViewPosition),normal)),F=${f0.toFixed(3)}+(1.-${f0.toFixed(3)})*pow(1.-nv,5.);outgoingLight=mix(outgoingLight,min(R,vec3(6.)),clamp(F*ms,0.,1.));}
#include <opaque_fragment>`)};return m}
  dispose(){this.rt.dispose()}}
