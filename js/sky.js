import*as THREE from'three';
// 天空、環境光與霧。每張地圖有自己的調色盤；換地圖時重畫天空並讓著色器重新編譯
export const SUN=new THREE.Vector3(.62,.44,.66).normalize();
const v3=a=>`vec3(${a.map(v=>v.toFixed(4))})`;
export const SKY={
 coast:{sun:[.62,.44,.66],ze:[.065,.205,.60],ho:[.60,.67,.76],gl:[1.25,.86,.56],halo:[1,.72,.42],cd:[.46,.50,.60],cl:[1.5,1.28,1.04],cg:[1.6,1.05,.6],cov:[.50,.74],ca:.92,ci:.2,cic:[1.2,1.08,.98],disc:[60,46,30],gnd:[.17,.195,.187],fog:[.60,.67,.76],den:.00078,k:4.6},
 neon:{sun:[-.42,.55,-.72],ze:[.006,.010,.034],ho:[.085,.050,.150],gl:[.16,.12,.26],halo:[.10,.13,.20],cd:[.030,.022,.055],cl:[.13,.075,.17],cg:[.10,.12,.18],cov:[.46,.78],ca:.8,ci:0,cic:[0,0,0],disc:[2.6,2.8,3.2],dr:.99955,gnd:[.05,.045,.075],fog:[.055,.040,.105],den:.00105,k:5.5,stars:.9,city:1},
 canyon:{sun:[-.80,.30,.42],ze:[.10,.17,.42],ho:[.98,.60,.40],gl:[1.9,.92,.42],halo:[1.3,.62,.26],cd:[.46,.30,.36],cl:[1.7,.86,.52],cg:[1.9,.8,.3],cov:[.56,.80],ca:.85,ci:.42,cic:[1.6,.80,.55],disc:[70,40,18],gnd:[.30,.15,.09],fog:[.80,.52,.40],den:.00066,k:3.6},
 beach:{sun:[-.40,.15,-.90],ze:[.040,.120,.40],ho:[1.02,.42,.20],gl:[2.3,.86,.26],halo:[1.7,.66,.18],cd:[.40,.20,.34],cl:[1.9,.70,.40],cg:[2.2,.80,.26],cov:[.58,.86],ca:.80,ci:.40,cic:[1.8,.70,.50],disc:[60,36,16],gnd:[.30,.24,.19],fog:[.82,.44,.32],den:.0009,k:4.6},
 night:{sun:[-.42,.55,-.72],ze:[.010,.014,.038],ho:[.120,.066,.082],gl:[.22,.13,.13],halo:[.10,.13,.20],cd:[.040,.028,.045],cl:[.15,.09,.11],cg:[.10,.12,.18],cov:[.46,.78],ca:.8,ci:0,cic:[0,0,0],disc:[2.6,2.8,3.2],dr:.99955,gnd:[.09,.06,.05],fog:[.085,.052,.062],den:.010,k:4.5,stars:.7,city:1},
 snow:{sun:[.70,.30,.52],ze:[.030,.075,.23],ho:[.40,.47,.66],gl:[1.05,.62,.56],halo:[.75,.45,.36],cd:[.26,.31,.46],cl:[.80,.62,.66],cg:[.9,.55,.45],cov:[.62,.90],ca:.6,ci:.10,cic:[.9,.7,.75],disc:[34,24,18],gnd:[.42,.48,.60],fog:[.40,.47,.64],den:.00072,k:3.4,stars:.55}
};
// 霧色隨太陽方向改變（覆寫 three 的霧）
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogDir;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogDir=mvPosition.xyz*mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogDensity;varying float vFogDepth;varying vec3 vFogDir;\n#endif';
let KEY='';export const fogKey=()=>KEY;THREE.Material.prototype.customProgramCacheKey=function(){return this.onBeforeCompile.toString()+KEY}; // 著色器快取要分地圖
const FOG0=`#ifdef USE_FOG
{float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);}
#endif`;
export const plainFog=(scene,id,c,d)=>{KEY=id;THREE.ShaderChunk.fog_fragment=FOG0;scene.fog=new THREE.FogExp2(c,d)}; // 室內用的單純霧
const setFog=(id,p)=>{KEY=id;SUN.set(...p.sun).normalize();THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{float l=length(vFogDir);vec3 dr=vFogDir/max(l,.001);float sd=max(dot(dr,${v3(SUN.toArray())}),0.);
float ff=1.-exp(-l*fogDensity*(1.-.45*smoothstep(0.,.25,dr.y)));vec3 fc=mix(fogColor,${v3(p.gl)},pow(sd,6.)*.55);gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,min(ff,.94));}
#endif`};
const FS=p=>`varying vec2 vUv;uniform float env;uniform vec3 S;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<7;i++){s+=a*n(p);p=m*p+3.1;a*=.5;}return s;}
void main(){float ph=(vUv.x-.5)*6.2831853,th=(vUv.y-.5)*3.1415927;vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));
float y=max(d.y,0.),sd=max(dot(d,S),0.);
vec3 ze=${v3(p.ze)},ho=${v3(p.ho)};vec3 c=mix(ho,ze,1.-exp(-y*${p.k.toFixed(2)}));
c=mix(c,${v3(p.gl)},pow(sd,5.)*exp(-y*3.4)*.75);c+=${v3(p.halo)}*(pow(sd,28.)*.42+pow(sd,260.)*1.5);
${p.stars?`{vec3 q=d*170.;vec3 i=floor(q);float r=h(i.xy+i.z*7.13),b=h(i.yz+i.x*3.7);vec3 f=fract(q)-.5-(vec3(h(i.zx),b,h(i.xy+3.))-.5)*.5;if(r>.965)c+=mix(vec3(.75,.85,1.2),vec3(1.2,1.,.75),b)*${p.stars.toFixed(2)}*(.4+2.4*b*b*b)*smoothstep(.22,.0,length(f))*smoothstep(.04,.35,d.y)*(1.-env);}`:''}
${p.city?`{float g=exp(-y*7.);c+=g*(vec3(.16,.03,.17)*(.55+.45*sin(ph*2.+.6))+vec3(.02,.10,.17)*(.5+.5*sin(ph*3.+2.4))+vec3(.12,.05,.015)*(.5+.5*sin(ph*5.+1.)));
if(env>.5&&d.y>-.02){float a=ph*7.,i=floor(a),r=h(vec2(i,3.)),t=.10+.55*h(vec2(i,9.));vec3 n=r<.34?vec3(2.6,.18,1.5):r<.67?vec3(.1,1.5,2.6):vec3(2.4,1.2,.35);c+=n*smoothstep(.5,.42,abs(fract(a)-.5)/(.3+.7*r))*smoothstep(t,t-.12,d.y)*.55;}}`:''}
if(d.y>.006){vec2 p=d.xz/(d.y+.11);vec2 w=vec2(fb(p*.7+4.),fb(p*.7+9.));float q=fb(p*.95+w*1.3+2.),cv=smoothstep(${p.cov.map(v=>v.toFixed(3))},q);
 float q2=fb((p+S.xz*.16)*.95+w*1.3+2.);float lit=clamp(.62+(q-q2)*3.4,0.,1.);
 vec3 cc=mix(${v3(p.cd)},${v3(p.cl)},lit)+${v3(p.cg)}*pow(sd,7.)*(1.-cv*.75);
 c=mix(c,cc,cv*smoothstep(.006,.17,d.y)*${p.ca.toFixed(2)});
 float ci=smoothstep(.42,.9,fb(vec2(p.x*.5+p.y*.2,p.y*.9-p.x*.1)*.8+20.))*${p.ci.toFixed(2)}*smoothstep(.05,.3,d.y);c=mix(c,${v3(p.cic)},ci);}
if(env<.5)c+=${v3(p.disc)}*${p.dr?`smoothstep(${p.dr},${p.dr+.00006},dot(d,S))*(.72+.5*fb(d.xy*26.))`:'smoothstep(.99990,.99997,dot(d,S))'};
else if(d.y<0.){vec3 g=${v3(p.gnd)};c=mix(c,g,smoothstep(0.,-.09,d.y));}
gl_FragColor=vec4(c,1.);}`;
export function makeSky(renderer,scene,id='coast',W=2048){
  const p=SKY[id];setFog(id,p);
  const mat=new THREE.ShaderMaterial({uniforms:{env:{value:0},S:{value:SUN}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS(p),depthTest:false,depthWrite:false});
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat),cam=new THREE.Camera(),sc=new THREE.Scene();q.frustumCulled=false;sc.add(q);
  const mk=(w,e)=>{const rt=new THREE.WebGLRenderTarget(w,w/2,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,depthBuffer:false});mat.uniforms.env.value=e;renderer.setRenderTarget(rt);renderer.render(sc,cam);renderer.setRenderTarget(null);rt.texture.mapping=THREE.EquirectangularReflectionMapping;return rt};
  const bg=mk(W,0),e=mk(512,1),pm=new THREE.PMREMGenerator(renderer),pe=pm.fromEquirectangular(e.texture);scene.background=bg.texture;scene.environment=pe.texture;pm.dispose();e.dispose();mat.dispose();q.geometry.dispose();
  scene.fog=new THREE.FogExp2(new THREE.Color(...p.fog),p.den);return()=>{bg.texture.dispose();bg.dispose();pe.texture.dispose();pe.dispose()}}
