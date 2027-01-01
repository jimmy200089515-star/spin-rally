// HDR + MSAA → 接縫陰影、景深、陽光光束、泛光 → 速度模糊 / 調色 / 暗角 / 色調映射
//  look({ex,bl,ao:{r 半徑,k 強度},dof:{k,fa 遠處倍率,ne 近處倍率},rays:{k,c},grade:{sat,con,lift,gain},vig,sun})：只給要改的欄位
//  focus(距離,清楚範圍)：景深對焦。tier：2 全開、1 省一點、0 全關
import*as THREE from'three';
const DZ=`uniform sampler2D dp;uniform vec4 P;uniform float sv;float lz(float z){return P.x*P.y/max(P.y-z*(P.y-P.x),1e-4);}
float zAt(vec2 u){return lz(texture2D(dp,u).r);}vec2 lc(vec2 u){return vec2(sv>1.?fract(u.x*sv*.99999):u.x,u.y)*2.-1.;}vec3 vp(vec2 u){float z=zAt(u);return vec3(lc(u)*P.zw*z,-z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r,samples){this.r=r;this.cam=new THREE.Camera();this.sc=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);this.samples=samples;
    const m=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.down=m(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 s=clamp(texture2D(t,v+o*px).rgb,0.,24.);float k=1./(1.+max(s.r,max(s.g,s.b))*.35);c+=s*k;w+=k;}c/=w;
      if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new THREE.Vector2},th:{value:0}});
    this.up=m(`varying vec2 v;uniform sampler2D t,a;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(texture2D(a,v).rgb+c/16.*k,1.);}`,{t:{value:null},a:{value:null},px:{value:new THREE.Vector2},k:{value:.9}});
    const du=()=>({dp:{value:null},P:{value:new THREE.Vector4},sv:{value:1}});
    // 接縫陰影：從深度算出附近有沒有東西擋住環境光。輸出 r 明暗、g 距離
    this.aom=m(`varying vec2 v;${DZ}uniform vec2 px;uniform float R,K,N;void main(){vec3 p=vp(v);float z=-p.z;if(z>P.y*.98||K<=0.){gl_FragColor=vec4(1.,min(z,6e4),0.,1.);return;}
      vec3 r=vp(v+vec2(px.x,0.))-p,l=p-vp(v-vec2(px.x,0.)),u=vp(v+vec2(0.,px.y))-p,b=p-vp(v-vec2(0.,px.y));vec3 ex=abs(r.z)<abs(l.z)?r:l,ey=abs(u.z)<abs(b.z)?u:b,n=normalize(cross(ex,ey));
      vec2 ru=R/(z*P.zw*2.);ru.x/=sv;float big=min(1.,.16/max(ru.y,1e-5));ru*=big;float R2=R*R*big*big,fade=smoothstep(px.y*1.2,px.y*5.,ru.y),a0=ign(gl_FragCoord.xy)*6.28318,oc=0.;
      for(float i=0.;i<12.;i++){if(i>=N)break;float q=(i+.5)/N,a=a0+i*2.39996;vec3 d=vp(v+vec2(cos(a),sin(a))*ru*q*sqrt(q))-p;float dd=dot(d,d);oc+=max(0.,dot(n,d)/sqrt(dd+1e-7)-.10-z*.00045)*max(0.,1.-dd/R2);}
      gl_FragColor=vec4(pow(clamp(1.-oc/N*2.6*K*fade,0.,1.),1.15),min(z,6e4),0.,1.);}`,{...du(),px:{value:new THREE.Vector2},R:{value:.3},K:{value:0},N:{value:11}});
    this.blr=m(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,v).rg;float s=c.r*.28,w=.28;for(int i=-3;i<=3;i++){if(i==0)continue;float f=float(i);vec2 q=texture2D(t,v+px*f).rg;float k=(.26-.055*abs(f))*max(0.,1.-abs(q.g-c.g)/(c.g*.025+.004));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{t:{value:null},px:{value:new THREE.Vector2}});
    // 景深：清楚範圍外的點散成圓形光斑
    const COC=`uniform vec4 D;uniform float DK;float coc(float z){return clamp(z>D.x?(z-D.x-D.y)/(D.x*D.z+D.y):(D.x-D.y-z)/(D.x*D.w),0.,1.)*DK;}`;
    this.dfm=m(`varying vec2 v;${DZ}${COC}uniform sampler2D t;uniform vec2 px;void main(){float c0=coc(zAt(v)),z0=zAt(v);vec3 s=clamp(texture2D(t,v).rgb,0.,10.);float w=1.,m=z0<D.x?c0:0.;float a0=ign(gl_FragCoord.xy)*6.28318;
      for(float i=1.;i<22.;i++){float r=sqrt(i/22.),a=a0+i*2.39996;vec2 u=v+vec2(cos(a),sin(a))*r*px;float z=zAt(u),c=coc(z);float k=z<z0-.02*z0?c:min(c,c0+.02);k=smoothstep(r-.25,r+.05,k);vec3 q=clamp(texture2D(t,u).rgb,0.,10.);k*=1.+.25*max(q.r,max(q.g,q.b));s+=q*k;w+=k;if(z<z0)m=max(m,c*smoothstep(r-.3,r,c));}gl_FragColor=vec4(s/w,m);}`,{...du(),D:{value:new THREE.Vector4(10,4,1.6,.7)},DK:{value:0},t:{value:null},px:{value:new THREE.Vector2}});
    // 陽光光束：天空的亮光從太陽往外拉長，被山和樹擋住的地方沒有
    this.rym=m(`varying vec2 v;uniform sampler2D t,dp;uniform vec2 sc;uniform float L,f,as;void main(){vec2 d=(sc-v)*L/10.;vec3 s=vec3(0.);float w=1.,W=0.;vec2 u=v+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*f;for(int i=0;i<10;i++){vec2 q=clamp(u,0.001,.999);vec3 c=texture2D(t,q).rgb;if(f>.5){float e=length((q-sc)*vec2(as,1.));c=min(c,vec3(3.))*step(.99999,texture2D(dp,q).r)*smoothstep(.75,.02,e);}s+=c*w;W+=w;w*=.93;u+=d;}gl_FragColor=vec4(s/W,1.);}`,{t:{value:null},dp:{value:null},sc:{value:new THREE.Vector2},L:{value:.6},f:{value:1},as:{value:1}});
    this.fin=m(`varying vec2 v;uniform sampler2D t,b,ao,df,ry;uniform float sp,ex,fl,as,bl,sh,vg,sat,con;uniform vec3 lift,gain,ryc,on;uniform vec2 ce,px,hp;${DZ}${COC}
      vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(B*x,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      // 銳化：先把亮度壓到 0～1 再比較上下左右，對比已經很強的邊緣不再加強，所以不會有白邊
      vec3 T(vec2 p){vec3 c=max(texture2D(t,p).rgb,0.);return c/(1.+max(c.r,max(c.g,c.b)));}
      vec3 crisp(){vec3 c=T(v),n=T(v+vec2(0.,px.y)),s=T(v-vec2(0.,px.y)),e=T(v+vec2(px.x,0.)),w=T(v-vec2(px.x,0.));vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));vec3 a=sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(1e-4)),0.,1.))*-sh;
      c=clamp((c+(n+s+e+w)*a)/(1.+4.*a),0.,.985);return c/(1.-max(c.r,max(c.g,c.b)));}
      void main(){vec2 d=v-ce;float r=length(d*vec2(as,1.));vec3 c;
      if(sp>.01){float w=smoothstep(.26,.95,r)*sp*.04;float j=h(v*917.)*.2;c=vec3(0.);for(int i=0;i<5;i++)c+=texture2D(t,v-d*w*(float(i)+j)*.25).rgb;c*=.2;}else c=crisp();
      if(on.x>.5){float z=zAt(v),s=0.,w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5);vec2 q=texture2D(ao,v+o*hp).rg;float k=1./(.002+abs(q.g-z)/z);s+=q.r*k;w+=k;}float a=s/w,l=dot(c,vec3(.3,.59,.11));a=mix(a,1.,smoothstep(.6,3.,l)*.7);vec3 al=clamp(c/(l+.25),0.,1.);c*=mix(vec3(a),pow(vec3(a),vec3(1.)-al*.35),.8);}
      if(on.y>.5){vec4 f=texture2D(df,v);c=mix(c,f.rgb,smoothstep(.06,.34,max(f.a,coc(zAt(v)))));}
      c+=texture2D(b,v).rgb*bl;if(on.z>.5)c+=texture2D(ry,v).rgb*ryc;c*=ex;c*=1.-smoothstep(.45,1.25,r)*vg;c=aces(c*1.45);
      c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),con);c=c*gain+lift*(1.-c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c+=(h(v*733.+fl)-.5)*.012;gl_FragColor=vec4(c,1.);}`,{...du(),ao:{value:null},df:{value:null},ry:{value:null},vg:{value:.34},sat:{value:1.09},con:{value:.16},lift:{value:new THREE.Vector3},gain:{value:new THREE.Vector3(1,1,1)},ryc:{value:new THREE.Vector3},on:{value:new THREE.Vector3},hp:{value:new THREE.Vector2},D:{value:new THREE.Vector4(10,4,1.6,.7)},DK:{value:0},t:{value:null},b:{value:null},sp:{value:0},ex:{value:.92},bl:{value:.085},fl:{value:0},as:{value:1},ce:{value:new THREE.Vector2(.5,.52)},px:{value:new THREE.Vector2},sh:{value:.1}});
  }
  look(o={}){const F=this.fin.uniforms,g=o.grade||{},S=this.set_||={ao:{r:.3,k:0},dof:{k:0,fa:1.6,ne:.7},rays:{k:0,c:[1,.9,.75],L:.65}};F.ex.value=o.ex??F.ex.value;F.bl.value=o.bl??F.bl.value;Object.assign(S.ao,o.ao);Object.assign(S.dof,o.dof);Object.assign(S.rays,o.rays);if(o.sun)S.sun=o.sun;if(o.vig!=null)F.vg.value=o.vig;if(g.sat!=null)F.sat.value=g.sat;if(g.con!=null)F.con.value=g.con;if(g.lift)F.lift.value.set(...g.lift);if(g.gain)F.gain.value.set(...g.gain);
    const n=this.need();if(this.rt&&n!==this.nd)this.size(this.w,this.h)}
  focus(d,r=d*.35){const a=this.fin.uniforms.D.value,S=this.set_?.dof;a.set(d,r,S?.fa??1.6,S?.ne??.7);this.dfm.uniforms.D.value.copy(a)}
  need(){const S=this.set_,t=this.tier??2;return!S||!t?'':(S.ao.k>0?'a':'')+(S.dof.k>0&&t>1?'d':'')+(S.rays.k>0?'r':'')}
  size(w,h){this.rt?.dispose();this.mips?.forEach(m=>m.dispose());const o={type:THREE.HalfFloatType,depthBuffer:false};
    this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:this.samples});for(const t of this.fxs||[])t.dispose();this.fxs=[];const nd=this.nd=this.need(),mk=(a,b,q)=>{const t=new THREE.WebGLRenderTarget(Math.max(2,a),Math.max(2,b),{...o,...q});this.fxs.push(t);return t};
    if(nd){const d=this.rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);d.minFilter=d.magFilter=THREE.NearestFilter;this.fxs.push(d)}const hw=w>>1,hh=h>>1,Lz={format:THREE.RGFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter};if(nd.includes('a')){this.a0=mk(hw,hh,Lz);this.a1=mk(hw,hh,Lz)}if(nd.includes('d'))this.d0=mk(hw,hh);if(nd.includes('r')){this.r0=mk(w>>2,h>>2);this.r1=mk(w>>2,h>>2)}this.mips=[];let a=w>>1,b=h>>1;for(let i=0;i<5;i++){this.mips.push(new THREE.WebGLRenderTarget(Math.max(2,a),Math.max(2,b),o));a>>=1;b>>=1}
    this.ups=this.mips.slice(0,4).map(m=>new THREE.WebGLRenderTarget(m.width,m.height,o));this.w=w;this.h=h;this.fin.uniforms.as.value=w/h;this.fin.uniforms.px.value.set(1/w,1/h)}
  effects(scene,cam,F){const S=this.set_,nd=this.nd,on=F.on.value;on.set(0,0,0);cam=cam||scene.cam;if(!nd||!cam)return;const ty=Math.tan(cam.fov*Math.PI/360)/cam.zoom,sv=scene.split?scene.views||2:1,dp=this.rt.depthTexture;
    for(const m of[this.aom,this.dfm,this.fin]){const U=m.uniforms;U.dp.value=dp;U.P.value.set(cam.near,cam.far,ty*cam.aspect,ty);U.sv.value=sv}
    if(nd.includes('a')){const A=this.aom.uniforms,B=this.blr.uniforms,w=this.a0.width,h=this.a0.height;A.px.value.set(1/w,1/h);A.R.value=S.ao.r;A.K.value=S.ao.k;A.N.value=this.tier===1?6:11;this.pass(this.aom,this.a0);B.t.value=this.a0.texture;B.px.value.set(1/w,0);this.pass(this.blr,this.a1);B.t.value=this.a1.texture;B.px.value.set(0,1/h);this.pass(this.blr,this.a0);F.ao.value=this.a0.texture;F.hp.value.set(1/w,1/h);on.x=1}
    if(nd.includes('d')&&!scene.split){const U=this.dfm.uniforms,r=.021;U.t.value=this.rt.texture;U.DK.value=F.DK.value=S.dof.k;U.px.value.set(r*this.h/this.w,r);this.pass(this.dfm,this.d0);F.df.value=this.d0.texture;on.y=1}
    if(nd.includes('r')&&S.sun&&!scene.split){const p=this.sp_||=new THREE.Vector3();p.copy(S.sun).multiplyScalar(cam.far*.5).add(cam.position).project(cam);const f=this.fw_||=new THREE.Vector3();cam.getWorldDirection(f);const k=Math.max(0,f.dot(S.sun));if(k>.25&&p.z<1){const U=this.rym.uniforms;U.dp.value=dp;U.as.value=this.w/this.h;U.sc.value.set(p.x*.5+.5,p.y*.5+.5);U.t.value=this.rt.texture;U.L.value=S.rays.L;U.f.value=1;this.pass(this.rym,this.r0);U.t.value=this.r0.texture;U.L.value=S.rays.L*.12;U.f.value=0;this.pass(this.rym,this.r1);F.ry.value=this.r1.texture;const q=S.rays.k*Math.min(1,(k-.25)*2);F.ryc.value.set(S.rays.c[0]*q,S.rays.c[1]*q,S.rays.c[2]*q);on.z=1}}}
  pass(m,rt){this.q.material=m;this.r.setRenderTarget(rt);this.r.render(this.sc,this.cam)}
  render(scene,cam,speed,bloom=true){const r=this.r;if(scene.split)scene.draw();else{r.setRenderTarget(this.rt);r.render(scene,cam)}
    if(bloom){let src=this.rt;const D=this.down.uniforms,U=this.up.uniforms;this.mips.forEach((m,i)=>{D.t.value=src.texture;D.px.value.set(.5/m.width,.5/m.height);D.th.value=i?0:1.05;this.pass(this.down,m);src=m});
      for(let i=3;i>=0;i--){U.t.value=src.texture;U.a.value=this.mips[i].texture;U.px.value.set(1/src.width,1/src.height);this.pass(this.up,this.ups[i]);src=this.ups[i]}this.fin.uniforms.b.value=src.texture}
    const F=this.fin.uniforms;this.effects(scene,cam,F);F.t.value=this.rt.texture;F.sp.value=speed;F.fl.value=(F.fl.value+.37)%7;this.pass(this.fin,null)}
}
