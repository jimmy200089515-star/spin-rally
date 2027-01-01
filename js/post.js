// HDR + MSAA → 泛光 → 速度模糊 / 暗角 / 色調映射
import*as THREE from'three';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r,samples){this.r=r;this.cam=new THREE.Camera();this.sc=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);this.samples=samples;
    const m=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.down=m(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 s=min(texture2D(t,v+o*px).rgb,vec3(24.));float k=1./(1.+max(s.r,max(s.g,s.b))*.35);c+=s*k;w+=k;}c/=w;
      if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new THREE.Vector2},th:{value:0}});
    this.up=m(`varying vec2 v;uniform sampler2D t,a;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(texture2D(a,v).rgb+c/16.*k,1.);}`,{t:{value:null},a:{value:null},px:{value:new THREE.Vector2},k:{value:.9}});
    this.fin=m(`varying vec2 v;uniform sampler2D t,b;uniform float sp,ex,fl,as,bl,sh;uniform vec2 ce,px;
      vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(B*x,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      // 銳化：先把亮度壓到 0～1 再比較上下左右，對比已經很強的邊緣不再加強，所以不會有白邊
      vec3 T(vec2 p){vec3 c=texture2D(t,p).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
      vec3 crisp(){vec3 c=T(v),n=T(v+vec2(0.,px.y)),s=T(v-vec2(0.,px.y)),e=T(v+vec2(px.x,0.)),w=T(v-vec2(px.x,0.));vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));vec3 a=sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(1e-4)),0.,1.))*-sh;
      c=clamp((c+(n+s+e+w)*a)/(1.+4.*a),0.,.985);return c/(1.-max(c.r,max(c.g,c.b)));}
      void main(){vec2 d=v-ce;float r=length(d*vec2(as,1.));vec3 c;
      if(sp>.01){float w=smoothstep(.26,.95,r)*sp*.04;float j=h(v*917.)*.2;c=vec3(0.);for(int i=0;i<5;i++)c+=texture2D(t,v-d*w*(float(i)+j)*.25).rgb;c*=.2;}else c=crisp();
      c+=texture2D(b,v).rgb*bl;c*=ex;float vg=1.-smoothstep(.45,1.25,r)*.34;c*=vg;c=aces(c*1.45);
      c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.09);c+=(h(v*733.+fl)-.5)*.012;gl_FragColor=vec4(c*(1.-0.),1.);}`,{t:{value:null},b:{value:null},sp:{value:0},ex:{value:.92},bl:{value:.085},fl:{value:0},as:{value:1},ce:{value:new THREE.Vector2(.5,.52)},px:{value:new THREE.Vector2},sh:{value:.1}});
  }
  look(o={}){const F=this.fin.uniforms;F.ex.value=o.ex??.92;F.bl.value=o.bl??.085}
  size(w,h){this.rt?.dispose();this.mips?.forEach(m=>m.dispose());const o={type:THREE.HalfFloatType,depthBuffer:false};
    this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:this.samples});this.mips=[];let a=w>>1,b=h>>1;for(let i=0;i<5;i++){this.mips.push(new THREE.WebGLRenderTarget(Math.max(2,a),Math.max(2,b),o));a>>=1;b>>=1}
    this.ups=this.mips.slice(0,4).map(m=>new THREE.WebGLRenderTarget(m.width,m.height,o));this.w=w;this.h=h;this.fin.uniforms.as.value=w/h;this.fin.uniforms.px.value.set(1/w,1/h)}
  pass(m,rt){this.q.material=m;this.r.setRenderTarget(rt);this.r.render(this.sc,this.cam)}
  render(scene,cam,speed,bloom=true){const r=this.r;if(scene.split)scene.draw();else{r.setRenderTarget(this.rt);r.render(scene,cam)}
    if(bloom){let src=this.rt;const D=this.down.uniforms,U=this.up.uniforms;this.mips.forEach((m,i)=>{D.t.value=src.texture;D.px.value.set(.5/m.width,.5/m.height);D.th.value=i?0:1.05;this.pass(this.down,m);src=m});
      for(let i=3;i>=0;i--){U.t.value=src.texture;U.a.value=this.mips[i].texture;U.px.value.set(1/src.width,1/src.height);this.pass(this.up,this.ups[i]);src=this.ups[i]}this.fin.uniforms.b.value=src.texture}
    const F=this.fin.uniforms;F.t.value=this.rt.texture;F.sp.value=speed;F.fl.value=(F.fl.value+.37)%7;this.pass(this.fin,null)}
}
