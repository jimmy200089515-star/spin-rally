// 3D 牌桌：牌、桌子、鏡頭、動畫。只收公開資訊，不知道的牌就沒有牌面。周圍的客廳在 room.js
import*as THREE from'three';
import{V,Q,PI,cl,lerp,ss,M,Bag,rbox,box,cyl,std,canvas}from'../../js/gfx.js';
import{Post}from'../../js/post.js';
import{Quality}from'../../js/quality.js';
import{rnd,reseed}from'../../js/textures.js';
import{kind,WIND}from'./rules.js';
import{tileAtlas,FACE}from'./tiles.js';
import{Tiles,TW,TH,TD}from'./tile3d.js';
import{Dice,Party}from'./fx.js';
import{Room,FL}from'./room.js';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SW=.68,SH=.82,SR=1.12,SF=.66; // 牌牆、手牌、棄牌、花牌的大小
const X90=new V(1,0,0),Y90=new V(0,1,0),ease=t=>1-(1-t)**3,io=t=>t*t*(3-2*t);
const turnQ=(s,rx)=>new Q().setFromAxisAngle(Y90,s*PI/2).multiply(new Q().setFromAxisAngle(X90,rx));
const at=(s,x,y,z)=>{const a=s*PI/2,c=Math.round(Math.cos(a)),n=Math.round(Math.sin(a));return new V(x*c+z*n,y,-x*n+z*c)};
const jig=(k,n)=>{let h=n*7919;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i)*131)%99991;return(h*.61803%1)*2-1}; // 打出去的牌不會排得像用尺量的
const UP=-PI/2,DOWN=PI/2,DEAL=2250;
// 花布：同色調的大牡丹，只比底色深淺一點；四周一圈金線
function cloth(){reseed(7);return canvas(1536,1536,(g,w)=>{g.fillStyle='#8e1d2a';g.fillRect(0,0,w,w);
    const leaf=(x,y,a,l,wd,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.3,-wd,l*.8,-wd*.7,l,0);g.bezierCurveTo(l*.8,wd*.7,l*.3,wd,0,0);g.fill();g.strokeStyle='rgba(160,60,66,.35)';g.lineWidth=3;g.beginPath();g.moveTo(l*.06,0);g.lineTo(l*.92,0);g.stroke();g.restore()};
    const flower=(x,y,r,a)=>{for(let i=0;i<7;i++)leaf(x+Math.cos(a+i*.9)*r*.72,y+Math.sin(a+i*.9)*r*.72,a+i*.9,r*.86,r*.25,i%2?'#7a1624':'#811926');g.save();g.translate(x,y);g.rotate(a);
      for(const[k,n,c,d]of[[1,9,'#982835','#851f2c'],[.8,8,'#a0303c','#8a222f'],[.58,7,'#972733','#811d2a'],[.36,6,'#a43541','#8b242f']])for(let i=0;i<n;i++){g.save();g.rotate(i/n*PI*2+k*3);const q=g.createLinearGradient(0,0,0,-r*k);q.addColorStop(0,d);q.addColorStop(1,c);g.fillStyle=q;g.strokeStyle='rgba(96,14,26,.7)';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-r*.52*k,-r*.4*k,-r*.44*k,-r*k,-r*.1*k,-r*.94*k);g.quadraticCurveTo(0,-r*.84*k,r*.1*k,-r*.94*k);g.bezierCurveTo(r*.44*k,-r*k,r*.52*k,-r*.4*k,0,0);g.fill();g.stroke();g.restore()}
      for(let i=0;i<16;i++){const b=i*2.4,q=r*.12*Math.sqrt(i/16);g.fillStyle='#c98a3e';g.globalAlpha=.55;g.beginPath();g.arc(Math.cos(b)*q,Math.sin(b)*q,r*.018+1,0,PI*2);g.fill()}g.restore()};
    for(const[x,y,r,a]of[[330,330,176,.2],[1190,300,150,1.1],[1210,1200,182,2],[310,1220,150,.7],[770,140,104,.4],[120,770,100,2.3],[1420,760,104,1.7],[780,1400,104,.9],[560,620,84,.3],[985,905,88,1.3],[1010,560,70,2.6],[545,960,72,.1]])flower(x,y,r,a);
    g.strokeStyle='#c79a4c';g.globalAlpha=.62;g.lineWidth=5;g.strokeRect(38,38,w-76,w-76);g.lineWidth=2;g.strokeRect(50,50,w-100,w-100);g.lineWidth=4;for(const[x,y,a]of[[0,0,0],[w,0,1],[w,w,2],[0,w,3]]){g.save();g.translate(x,y);g.rotate(a*PI/2);g.beginPath();g.moveTo(62,150);g.lineTo(62,62);g.lineTo(150,62);g.moveTo(76,128);g.lineTo(76,76);g.lineTo(128,76);g.lineTo(128,104);g.lineTo(102,104);g.stroke();g.restore()}g.globalAlpha=1;
    const e=g.createRadialGradient(w/2,w/2,w*.3,w/2,w/2,w*.76);e.addColorStop(0,'rgba(255,190,150,.07)');e.addColorStop(.6,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(30,0,12,.5)');g.fillStyle=e;g.fillRect(0,0,w,w)})}
// 織紋：一上一下的線，做成法線圖
function weave(){const n=128,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),I=g.createImageData(n,n),T=n/4,h=(x,y)=>{const a=(x/T|0)%4,b=(y/T|0)%4,u=(x%T)/T-.5,v=(y%T)/T-.5;return(a+b)%2?Math.cos(u*PI)*(.72+.28*Math.cos(v*PI*1.1)):Math.cos(v*PI)*(.72+.28*Math.cos(u*PI*1.1))};for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=h((x+1)%n,y)-h((x+n-1)%n,y),dy=h(x,(y+1)%n)-h(x,(y+n-1)%n),l=Math.hypot(dx*3,dy*3,1),i=(y*n+x)*4;I.data.set([128-dx*3/l*127,128+dy*3/l*127,128+127/l,255],i)}g.putImageData(I,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.repeat.set(44,44);return t}

export class Table{
  constructor(cv,snd){this.cv=cv;this.snd=snd;this.T=[];this.slot=new Map();this.no=null;this.inset={l:0,t:0,r:0,b:0};this.tg=null;this.dirty=3;this.qk=1;this.lt=0;this.lr=0;this.pub=false;this.t=performance.now();this.act=this.t;this.lit=[0,0,0,0];this.want=[0,0,0,0];this.sk=0;this.low=0;this.k0=.14;this.play=0;const S=Math.min(screen.width,screen.height);this.small=S<620;this.cap=S<620?2.6e6:4e6;this.base={p:new V(0,40,30),t:new V(),fov:28};this.cur={p:new V(0,40,30),t:new V(),fov:28}}
  async init(){const r=this.r=new THREE.WebGLRenderer({canvas:this.cv,antialias:false,powerPreference:'high-performance'});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.toneMapping=THREE.NoToneMapping;
    const sc=this.sc=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(30,1,4,260);this.post=new Post(r,4);this.post.tier=2;this.post.look({ex:.92,bl:.07,ao:{r:1.5,k:.95},dof:{k:.55,fa:.55,ne:.8},vig:.42,grade:{sat:.98,con:.2}});
    this.cv.addEventListener('webglcontextlost',e=>e.preventDefault());this.cv.addEventListener('webglcontextrestored',()=>{this.room.time(this.room.k,true);this.dirty=5});
    this.room=new Room(r,sc);this.desk(sc);this.room.bake(sc);const atlas=await tileAtlas();this.tiles=new Tiles(sc,atlas);this.dice=new Dice(sc);this.party=new Party(sc);
    for(let i=0;i<144;i++){const w=this.wallPose(i,0);this.T.push({i,p:w.p.clone(),q:w.q.clone(),s:w.s,k:-1,mv:[],on:true});this.slot.set('w'+i,this.T[i])}
    this.Qy=new Quality(l=>{this.qk=l.k;this.post.samples=l.s;this.post.tier=l.fx;this.size()});this.size();this.console({turn:-1,left:128,p:[0,1,2,3].map(w=>({w})),dealer:0,rw:0});
    this.T.forEach(t=>this.put(t));this.setTime(this.k0);r.setRenderTarget(this.post.rt);try{await Promise.race([r.compileAsync(sc,this.cam),new Promise(f=>setTimeout(f,6000))])}catch{}r.setRenderTarget(null)}
  // ── 桌子
  desk(sc){const U=this.U={uT:{value:new THREE.Vector4()},uP:{value:1}},cm=std({map:cloth(),normalMap:weave(),normalScale:new THREE.Vector2(.55,.55),roughness:.96,envMapIntensity:.35});
    cm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uT;uniform float uP;varying vec3 vW;').replace('#include <opaque_fragment>',`{vec3 N=normalize(vNormal);float f=pow(1.-saturate(dot(N,normalize(vViewPosition))),2.6);outgoingLight+=diffuseColor.rgb*f*(.25+reflectedLight.indirectDiffuse*1.6)+vec3(.05,.015,.012)*f;
      vec2 p=vW.xz;vec4 al=vec4(p.y,p.x,-p.y,-p.x),sd=abs(vec4(p.x,p.y,p.x,p.y));vec4 g=exp(-sd*sd*.06)*smoothstep(1.9,3.1,al)*exp(-max(al-2.9,vec4(0.))*.55)*.9+smoothstep(10.4,11.6,al)*smoothstep(10.5,5.,sd)*.42;outgoingLight+=vec3(.20,1.,.74)*dot(g,uT)*uP*.55;}\n#include <opaque_fragment>`)};cm.customProgramCacheKey=()=>'mjcloth';
    const top=new THREE.Mesh(new THREE.PlaneGeometry(22.8,22.8).rotateX(-PI/2),cm);top.receiveShadow=true;sc.add(top);
    const F=new Bag(),W=new Bag(),B=new Bag(),L=new Bag(),mint='#86c9b8',dk='#3d7c6e';for(let s=0;s<4;s++){const p=at(s,0,-.12,12.05),g=(b,geo,c,x,y,z,rx=0,rz=0)=>{const q=at(s,x,y,z);b.add(geo,c,M(q.x,q.y,q.z,0,s*PI/2,0).multiply(M(0,0,0,rx,0,rz)))};F.add(rbox(24.4,1.3,1.55,.4,3),mint,M(p.x,p.y,p.z,0,s*PI/2,0));g(W,rbox(22.8,.62,.5,.14,2),'#7d4625',0,.1,11.32);g(F,rbox(21,3.2,.7,.2,2),mint,0,-2.1,11.5);g(F,rbox(8.4,2.3,.5,.16,2),'#9ad6c6',0,-2.1,11.85);g(B,cyl(.42,.34,.5,16),'#d8ae52',0,-2.1,12.3,PI/2);
      const C=['#ff0000','#00ff00','#0000ff','#000000'][s];g(L,rbox(15,.13,.2,.06,2),C,0,.43,11.32)}
    for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){F.add(rbox(2.5,1.5,2.5,.5,3),mint,M(x*11.95,-.1,z*11.95));B.add(cyl(.78,.84,.14,28),'#d8ae52',M(x*11.95,.68,z*11.95));B.add(cyl(.5,.5,.16,24),'#8a6426',M(x*11.95,.69,z*11.95));F.add(cyl(.95,.55,-FL-1,14),dk,M(x*11.3,(FL-1)/2,z*11.3));B.add(cyl(.66,.66,.8,14),'#c9a04a',M(x*11.3,FL+.5,z*11.3))}F.add(box(23,.5,23),dk,M(0,-.9,0));
    // 中央：風位、剩幾張、輪到誰
    F.add(rbox(5.3,.56,5.3,.24,4),'#0d2a2a',M(0,.1,0));B.add(rbox(5.06,.5,5.06,.2,3),'#d8ae52',M(0,.16,0));
    sc.add(F.mesh(std({vertexColors:true,roughness:.24,envMapIntensity:.95})),W.mesh(this.room.wood.material),B.mesh(std({vertexColors:true,roughness:.26,metalness:1,envMapIntensity:1.5})));
    this.ctex=canvas(1024,1024,()=>{});const cf=new THREE.Mesh(rbox(4.78,.5,4.78,.14,3),std({color:'#041413',roughness:.16,envMapIntensity:.55}));cf.position.y=.2;cf.receiveShadow=true;const pl=new THREE.Mesh(new THREE.PlaneGeometry(4.56,4.56).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:this.ctex,color:new THREE.Color(.95,.95,.95)}));pl.position.y=.456;pl.receiveShadow=true;sc.add(cf,pl);
    // 桌邊燈條：輪到誰那一邊就亮
    const lm=new THREE.ShaderMaterial({uniforms:U,vertexShader:'attribute vec3 color;varying vec3 c;varying vec2 v;void main(){c=color;v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c;varying vec2 v;uniform vec4 uT;uniform float uP;void main(){float k=c.r*uT.x+c.g*uT.y+c.b*uT.z+(1.-c.r-c.g-c.b)*uT.w,e=min(abs(v.x),abs(v.y));k*=uP*smoothstep(7.6,4.5,e);gl_FragColor=vec4(vec3(.035,.07,.06)+vec3(.42,1.9,1.45)*k,1.);}'});this.led=new THREE.Mesh(L.geo(),lm);sc.add(this.led);
    // 剛打出來的那張：底下一圈柔光
    this.mark=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.9).rotateX(-PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uP:U.uP},vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uP;void main(){vec2 q=abs(v)-vec2(.5,.69);float d=length(max(q,0.))+min(max(q.x,q.y),0.);float k=smoothstep(.13,.05,abs(d-.07))*1.5+exp(-max(d,0.)*5.5)*.55;gl_FragColor=vec4(vec3(.62,1.35,1.12)*k*(.72+.28*uP),1.);}'}));this.mark.renderOrder=3;this.mark.visible=false;sc.add(this.mark)}
  // ── 位置
  wallPose(p,u0){const s=p>>1,u=(u0+s)%72,side=((3-(u/18|0))+4)%4,x=6.2-(u%18+.5)*.69;return{p:at(side,x,TD*SW*(p%2?.5:1.5)+.005,8.35),q:turnQ(side,DOWN),s:SW}}
  // 把一份 view 變成「哪個位置要有哪張牌」
  layout(v){const L=[],base=this.base0||0,rel=i=>(i-base+4)%4,sum=v.dice.reduce((a,b)=>a+b,0),D=(rel(v.dealer)+sum-1)%4,u0=(3-D)*18+sum;this.u0=u0;
    const q=v.wb,a=v.wf,z=143-q;for(let p=a;p<=z;p++){let w=p;if(q%2&&p===z)w=z+1;if(w<144)L.push({key:'w'+w,...this.wallPose(w,u0),src:-1})}
    v.p.forEach((P,i)=>{const s=rel(i),my=!this.pub&&!s,flat=(x,z,k,sc,key,o={})=>{const h=my&&!o.rv&&!o.rs;const jr=o.rv?jig(key,1):0;L.push({key,p:at(s,x+(o.rv?jig(key,2)*.035:0),TD*sc/2+.005+(o.y||0),h?11.6:z+(o.rv?jig(key,3)*.03:0)),q:jr?turnQ(s,UP).premultiply(new Q().setFromAxisAngle(Y90,jr*.035)):turnQ(s,o.dn?DOWN:UP),s:h?.01:sc,k,src:s,...o})}; // 自己的牌在下面的手牌區，飛過去就縮起來
      
      P.r.forEach((id,j)=>flat(-2.55+SR/2+(j%7)*SR*1.03,3.5+(j/7|0)*SR*TH*1.03,kind(id),SR,'i'+id,{rv:1}));
      let x=9.9;const fw=SF*1.03;[...P.f].reverse().forEach(id=>{flat(x-fw/2,10.35,kind(id),SF,'i'+id);x-=fw});if(P.f.length)x-=.25;
      const mw=SH*1.03;P.m.forEach((m,mi)=>{const ids=m.ids||[null,null,null,null],n=3;x-=mw*n;ids.forEach((id,j)=>{const top=j===3,c=top?1:j;flat(x+mw*(c+.5),10.25,id===null?-1:kind(id),SH,id===null?`d${i}:${mi}:${j}`:'i'+id,{mi,y:top?TD*SH:0,dn:id===null||!m.open&&!top&&v.ph!=='end'})});x-=.22});
      // 手牌
      const E=v.end?.type==='win'&&v.end.i===i?v.end:null,mine=v.me?.i===i?v.me.h:null,ids=E?E.hand.concat(E.id!==null&&!(E.rob)?[E.id]:[]):mine,n=ids?ids.length:P.c,W=n*mw,x0=Math.min(-7.9,x-W-.5);
      for(let j=0;j<n;j++){const id=ids?ids[j]:null,ex=(E?j===n-1&&E.id!==null:n%3===2&&j===n-1)?.3:0,X=x0+(j+.5)*mw+ex,key=id===null?`h${i}:${j}`:'i'+id;
        if(E)flat(X,10.25,kind(id),SH,key,{rw:j,hu:j===n-1&&E.id!==null&&!E.rob,rs:1});else if(this.pub)L.push({key,p:at(s,X,TD*SH/2+.005,10.25),q:turnQ(s,DOWN),s:SH,k:-1,src:s});else L.push({key,p:at(s,X,TH*SH/2+.005,s?10.35:11.6),q:turnQ(s,s?-.06:-.5),s:s?SH:.01,k:id===null?-1:kind(id),src:s})}});return L}
  // 換到新的狀態。回傳動畫要多久（毫秒）
  show(v,base=0,pub=false){const now=performance.now(),fresh=this.no!==v.gid+':'+v.no,same=!fresh&&this.base0===base&&this.pub===pub;this.act=now;this.base0=base;this.pub=pub;const L=this.layout(v);this.v=v;this.console(v);let dur=0;
    if(fresh){this.no=v.gid+':'+v.no;this.calmDown();if(!calm&&v.p.every(p=>!p.r.length&&!p.m.length))dur=this.deal(now,v);else{this.slot.clear();this.T.forEach((t,i)=>{t.mv=[];this.slot.set('w'+i,t)})}}
    const E=v.end?.type==='win'?v.end:null,won=E&&same&&this.won!==this.no;if(E)this.won=this.no;const slow=won&&!calm;
    const next=new Map(),free=new Map(this.slot),need=[];for(const e of L){const t=free.get(e.key);if(t){free.delete(e.key);next.set(e.key,t);t.glow=!!e.hu;if(slow&&e.rw!==undefined)this.open(t,e,now);else if(e.mi!==undefined&&same&&!calm&&t.p.distanceToSquared(e.p)>6)this.push(t,e,now);else this.go(t,e,now+dur,same?170:dur?240:0)}else need.push(e)}
    const pool=[...free].map(([key,t])=>({key,t}));const take=f=>{const i=pool.findIndex(f);return i<0?null:pool.splice(i,1)[0].t};
    need.forEach((e,j)=>{const g=v.p.length&&e.src>=0?(e.src+base)%4:-1,t=(e.key[0]==='h'||v.me&&e.src===0&&!e.rv&&!e.rs?take(x=>x.key[0]==='w'):take(x=>x.key.startsWith(`h${g}:`))||take(x=>x.key.startsWith(`d${g}:`)))||take(x=>x.key[0]==='w')||take(()=>true);if(!t)return;next.set(e.key,t);t.glow=!!e.hu;
      if(slow&&e.rw!==undefined)return this.open(t,e,now);if(e.mi!==undefined&&same&&!calm)return this.push(t,e,now);
      const wait=dur?Math.min(1300,(j>>2)*78):0;this.go(t,e,now+dur+wait,dur?300:same?(e.rv?300:280):0,dur?2.4:e.rv?1.9:.9,e.rv&&same)});
    for(const x of pool){x.t.on=false;x.t.mv=[];this.put(x.t)}this.slot=next;this.dirty=Math.max(this.dirty,2);
    const m=v.last&&v.ph!=='end'&&next.get('i'+v.last.id);this.mk=m&&v.p[v.last.i].r.includes(v.last.id)?m:null;if(won)this.cheer(v,now,L.filter(e=>e.rw!==undefined));
    return dur?dur+1700:0}
  go(t,e,t0,d,arc=0,hit=false,o){t.on=true;if(d<=0||calm){t.mv=[];t.p.copy(e.p);t.q.copy(e.q);t.s=e.s;t.k=e.k??-1;this.put(t);return}
    const l=t.mv[t.mv.length-1],P=l?l.p:t.p,Qq=l?l.q:t.q;if(P.distanceToSquared(e.p)<1e-5&&Math.abs(Qq.dot(e.q))>.99999){if(!l)t.k=e.k??-1,this.put(t);return}t.mv.push({p:e.p,q:e.q,s:e.s,k:e.k??-1,t0,d,arc,hit,...o})}
  // 吃碰槓：先在自己面前亮出來，再往旁邊推過去靠好
  push(t,e,now){const s=e.src,n=(e.key.charCodeAt(e.key.length-1)+t.i)%3,p=e.p.clone().multiplyScalar(.72);p.y=e.p.y;const X=at(s,1,0,0),x=e.p.dot(X);p.addScaledVector(X,x*.34-x*.72);this.go(t,{...e,p,s:SH},now+n*40,240,1.3,true,{soft:.55});this.go(t,e,now+430,270,0,false,{slide:1,end:n===0})}
  // 胡牌：手牌一張一張攤開，胡的那張最後落下
  open(t,e,now){const j=e.hu?0:e.rw,d0=e.hu?1050:120+j*42;t.mv=[];this.go(t,e,now+d0,e.hu?520:330,e.hu?4.2:.55,true,{soft:e.hu?1.6:.3,big:e.hu})}
  cheer(v,now,H){const s=(v.end.i-this.base0+4)%4,ax=at(s,1,0,0),xs=H.map(e=>e.p.dot(ax));if(calm)return;const h=this.T.find(t=>t.glow),p=h?.mv.length?h.mv[h.mv.length-1].p:h?.p||at(s,0,0,8);this.party.fire(p,now+(h?1570:500));this.cut();this.cine={s,t0:now,x:xs.length?(Math.min(...xs)+Math.max(...xs))/2:0,hw:xs.length?(Math.max(...xs)-Math.min(...xs))/2+1.7:8}}
  calmDown(){this.party.stop();this.T.forEach(t=>t.glow=false);this.tiles.U.win.value=0;if(this.cine){this.cut();this.cine=null}}
  // 洗牌 → 砌牌 → 擲骰。回傳開始發牌的時間，接著由 show 發牌
  deal(now,v){reseed(now|0);const all=this.T;this.slot.clear();all.forEach((t,i)=>{t.on=true;t.mv=[];const a=rnd()*PI*2,r=3.4+Math.sqrt(rnd())*4.6,sp=rnd()<.5?1:-1;for(let n=0;n<4;n++)t.mv.push({p:new V(Math.cos(a+n*.5*sp)*(r+Math.sin(n*2+i)*.9),TD*SW/2+.02+(i%3)*.16,Math.sin(a+n*.5*sp)*(r+Math.cos(n*2+i)*.9)),q:turnQ(0,DOWN).premultiply(new Q().setFromAxisAngle(Y90,rnd()*6)),s:SW,k:-1,t0:now+n*245,d:265,arc:n?0:1.2});
      const w=this.wallPose(i,this.u0);t.mv.push({p:w.p,q:w.q,s:w.s,k:-1,t0:now+1000+(i>>1)*5.5,d:310,arc:1.3});this.slot.set('w'+i,t)});this.dice.roll((v.dealer-this.base0+4)%4,v.dice,now+1420,rnd);this.snd?.shuffle?.();return DEAL}
  put(t){this.tiles.put(t.i,t.p,t.q,t.s,t.k,t.on,t.glow);this.dirty=Math.max(this.dirty,1);this.shd=true}
  // ── 中央面板
  console(v){const g=this.ctex.g,w=1024,c=w/2,key=[v.turn,v.left,v.ph==='end',v.p.map(p=>p.w),v.dealer,this.base0].join();this.want=[0,1,2,3].map(s=>v.turn===(s+(this.base0||0))%4&&v.ph!=='end'?1:0);if(key===this.ck)return;this.ck=key;g.fillStyle='#030f0f';g.fillRect(0,0,w,w);
    v.p.forEach((p,i)=>{const s=(i-(this.base0||0)+4)%4,on=v.turn===i&&v.ph!=='end';g.save();g.translate(c,c);g.rotate(-s*PI/2);g.beginPath();g.moveTo(-c+34,c-14);g.lineTo(c-34,c-14);g.lineTo(212,246);g.lineTo(-212,246);g.closePath();const q=g.createLinearGradient(0,240,0,c);if(on){q.addColorStop(0,'#3fd0ae');q.addColorStop(1,'#c4ffee')}else{q.addColorStop(0,'#0c2b2a');q.addColorStop(1,'#123a38')}g.fillStyle=q;g.fill();g.lineWidth=5;g.strokeStyle=on?'#eafff8':'#2c6e66';g.stroke();
      g.textAlign='center';g.textBaseline='middle';g.font=`900 190px ${FACE}`;g.fillStyle=on?'#062523':'#bfe3da';g.fillText(WIND[p.w],0,c-130);
      if(i===v.dealer){g.fillStyle='#e0303f';g.beginPath();g.roundRect(150,c-186,108,108,16);g.fill();g.strokeStyle='#f2c86a';g.lineWidth=5;g.stroke();g.fillStyle='#fff6e0';g.font=`900 80px ${FACE}`;g.fillText('莊',204,c-129)}g.restore()});
    g.strokeStyle='#8a6a2c';g.lineWidth=5;g.beginPath();g.arc(c,c,196,0,PI*2);g.stroke();g.strokeStyle='#1f5750';g.lineWidth=12;g.beginPath();g.arc(c,c,178,0,PI*2);g.stroke();g.strokeStyle='#f0c662';g.lineCap='round';g.beginPath();g.arc(c,c,178,-PI/2,-PI/2+PI*2*cl(v.left/128,.001,1));g.stroke();
    g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#fff8e6';g.font='700 190px "Chiron GoRound TC",sans-serif';g.fillText(v.left,c,c+44);g.fillStyle='#9fd0c4';g.font='700 56px "Chiron GoRound TC","Noto Sans TC",sans-serif';g.fillText('剩餘',c,c+116);this.ctex.needsUpdate=true;this.dirty=Math.max(this.dirty,1)}
  // ── 鏡頭：把桌面剛好放進沒被介面蓋住的範圍
  frame4(o,jump){if(jump||calm||!this.v||this.hero)Object.assign(this.inset,o),this.tg=null,this.fit();else if(['l','t','r','b'].some(k=>Math.abs((this.tg||this.inset)[k]-o[k])>2))this.tg=o}
  size(){const w=innerWidth,h=innerHeight,D=devicePixelRatio||1,f=Math.min(D,3,Math.sqrt(this.cap/(w*h))),d=Math.max(f*this.qk,Math.min(f,1));this.r.setPixelRatio(f);this.r.setSize(w,h,false);this.post.size(Math.round(w*d),Math.round(h*d));this.post.fin.uniforms.sh.value=d<f*.95?.17:.1;this.room.dust.material.uniforms.z.value=h*d*1.6;this.fit();this.dirty=3}
  fit(){const w=innerWidth,h=innerHeight,{l,t,r,b}=this.inset,W=Math.max(80,w-l-r),H=Math.max(80,h-t-b),c=this.cam,B=this.base,asp=W/H,tall=asp<1.05;c.aspect=asp;this.rg=[W,H,-l,-t,w,h];this.asp=asp;
    if(this.hero){const k=Math.max(1,1.12/asp)**.8,f=this.low0=asp<.8?.5:.3;B.fov=36;B.t.set(.4,3.4,-2);B.p.set(8.5*k,lerp(9.5,15,(f-.3)/.2)*k**.6,2+25*k);c.fov=B.fov;c.clearViewOffset();this.apply(performance.now());this.dirty=Math.max(this.dirty,2);return}
    const el=this.pub?1.2:tall?1.28:.97,X=this.pub?12.2:tall?11.3:11.6,Z=this.pub?12.2:tall?9.7:9.2;c.fov=B.fov=this.pub?24:28;c.clearViewOffset();c.near=2;c.far=260;c.updateProjectionMatrix();
    const pts=[[-X,0,-11.8],[X,0,-11.8],[-X,0,Z],[X,0,Z],[-X,1.2,-11.6],[X,1.2,-11.6]].map(a=>new V(...a)),p=new V();let lo=15,hi=150,tz=0;const box=d=>{c.position.set(0,Math.sin(el)*d,tz+Math.cos(el)*d);c.lookAt(0,0,tz);c.updateMatrixWorld();let a=[9,-9,9,-9];for(const q of pts){p.copy(q).project(c);a=[Math.min(a[0],p.x),Math.max(a[1],p.x),Math.min(a[2],p.y),Math.max(a[3],p.y)]}return a};
    for(let n=0;n<4;n++){lo=15;hi=150;for(let i=0;i<20;i++){const m=(lo+hi)/2,a=box(m);if(a[1]-a[0]<1.96&&a[3]-a[2]<1.96)hi=m;else lo=m}const a=box(hi);tz-=(a[2]+a[3])/2*hi*Math.tan(c.fov*PI/360)/Math.sin(el)}
    box(hi);B.p.copy(c.position);B.t.set(0,0,tz);this.low0=0;this.apply(performance.now());this.dirty=Math.max(this.dirty,2)}
  // 換鏡位時從現在的位置慢慢移過去
  cut(ms=1500){this.bl={p:this.cur.p.clone(),t:this.cur.t.clone(),fov:this.cur.fov,low:this.low,t0:performance.now(),d:calm?1:ms}}
  apply(now){const c=this.cam,B=this.base,C=this.cur,t=now/1000;let low=this.low0?1:0,fd,fr;C.p.copy(B.p);C.t.copy(B.t);C.fov=B.fov;
    if(this.hero&&!calm){const a=Math.sin(t*.13)*.16,x=C.p.x-C.t.x,z=C.p.z-C.t.z;C.p.x=C.t.x+x*Math.cos(a)+z*Math.sin(a);C.p.z=C.t.z+z*Math.cos(a)-x*Math.sin(a);C.p.y+=Math.sin(t*.19)*.5}
    if(this.cine){const q=this.cine,u=cl((now-q.t0)/9000,0,1),a=lerp(.62,-.5,1-(1-u)**1.7),x=q.x,o=at(q.s,x,.3,8.6),hw=Math.max(6.5,q.hw),d=Math.max(20,hw/(Math.tan(15*PI/180)*Math.min(this.asp,1.9))*.95);o.addScaledVector(at(q.s,0,0,1),0);C.t.copy(o).add(at(q.s,0,1.1+d*.02,-1.2));C.p.copy(o).add(at(q.s,Math.sin(a)*d*.86,d*lerp(.62,.46,u),Math.cos(a)*d*.8));C.fov=30;low=1}
    if(this.bl){const b=this.bl,u=cl((now-b.t0)/b.d,0,1),e=io(u);C.p.lerpVectors(b.p,C.p,e);C.t.lerpVectors(b.t,C.t,e);C.fov=lerp(b.fov,C.fov,e);low=lerp(b.low,low,e);if(u>=1)this.bl=null;this.dirty=Math.max(this.dirty,2)}
    this.low=low;c.position.copy(C.p);if(!calm&&!this.hero){c.position.x+=Math.sin(t*.46)*.16;c.position.y+=Math.sin(t*.33+1)*.12}if(this.sk>.001){const k=this.sk*(C.p.distanceTo(C.t)/50);c.position.y+=Math.sin(now*.11)*k;c.position.x+=Math.cos(now*.13)*k*.6}c.fov=C.fov;c.near=low>.5?1.5:Math.max(2,C.p.distanceTo(C.t)-44);c.far=low>.02?240:C.p.distanceTo(C.t)+90;c.lookAt(C.t);const g=this.rg;if(g)c.setViewOffset(...g);else c.updateProjectionMatrix();c.updateMatrixWorld();
    fd=C.p.distanceTo(C.t);fr=lerp(fd*.33,this.hero?5.5:7,low);this.post.set_&&Object.assign(this.post.set_.dof,{k:lerp(.42,.4,low),fa:lerp(.6,1.3,low)});this.post.focus?.(fd*(low&&this.cine?1:1),fr);this.room.low(low,cl((C.p.z-C.t.z)/fd*1.15,.1,1))}
  // 某一家在畫面上的位置（放「碰」「胡」大字用）
  spot(s,z=6.4){const p=at(s,0,0,z).project(this.cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]}
  setTime(k){if(!this.room.time(k))return;const n=this.room.k;this.post.look({ex:lerp(.9,.96,n),grade:{lift:[lerp(.012,.0,n),lerp(.002,.004,n),lerp(.012,.02,n)],gain:[lerp(1.03,.985,n),lerp(1,.99,n),lerp(.95,1.03,n)]}})}
  move(t,now){const m=t.mv[0];if(now<m.t0)return;if(!m.go){m.go=1;m.a=t.p.clone();m.b=t.q.clone();m.c=t.s;if(m.k>=0||m.arc>1)t.k=m.k;if(m.slide&&m.end)this.snd?.slide?.(t.p.x/11)}const x=cl((now-m.t0)/m.d,0,1);
    if(m.hit){const b=cl((now-m.t0-m.d)/170,0,1),S=m.soft??1;if(x<1){const h=m.big?x*x:lerp(x,io(x),.6);t.p.lerpVectors(m.a,m.p,h);t.p.y+=m.arc*Math.sin(PI*x**.72);t.q.slerpQuaternions(m.b,m.q,cl(io(Math.min(1,x*1.2)),0,1));t.s=lerp(m.c,m.s,Math.min(1,x*1.5));tilt(t.q,.34*Math.sin(PI*x)*(m.big?0:1))}else{if(!m.h1){m.h1=1;this.snd?.clack?.(t.p.x/11,.34+.5*Math.min(1.2,S),t.p.z/11);if(S>=1)this.sk=Math.max(this.sk,.05+.07*S);if(m.big){this.flash=now;this.snd?.slam?.()}}t.p.copy(m.p);t.p.y+=.15*Math.min(1.2,S)*Math.sin(PI*b)*(1-b);t.q.copy(m.q);tilt(t.q,.05*Math.min(1,S)*Math.sin(PI*b)*(1-b));t.s=m.s;t.k=m.k;if(b>=1){t.p.copy(m.p);t.q.copy(m.q);t.mv.shift()}}}
    else{const e=m.slide?io(x):ease(x);t.p.lerpVectors(m.a,m.p,e);t.p.y+=Math.sin(x*PI)*m.arc;t.q.slerpQuaternions(m.b,m.q,ease(x));t.s=lerp(m.c,m.s,e);if(x>=1){t.k=m.k;t.mv.shift();if(m.slide&&m.end)this.snd?.clack?.(t.p.x/11,.35,t.p.z/11)}}this.put(t)}
  tick(now){let mv=false;if(this.tg){const g=this.tg,I=this.inset;let d=0;for(const k in g){I[k]+=(g[k]-I[k])*.16;d=Math.max(d,Math.abs(g[k]-I[k]))}if(d<.6){Object.assign(I,g);this.tg=null}this.fit();this.dirty=2}
    for(const t of this.T)if(t.mv.length){mv=true;this.move(t,now)}if(this.dice?.D){mv=true;if(this.dice.tick(now,(x,v)=>this.snd?.die?.(x,v)))this.shd=true}if(this.party?.t0){mv=true;this.party.tick(now);this.tiles.U.win.value=this.party.t0?cl((now-this.party.t0)/300,0,1)*(1-cl((now-this.party.t0-4500)/2000,0,1)):0}
    if(this.sk>.001){this.sk*=.86;mv=true}if(mv||this.bl)this.dirty=Math.max(this.dirty,2);
    for(let s=0;s<4;s++){const d=this.want[s]-this.lit[s];if(d){this.lit[s]=Math.abs(d)<.02||calm?this.want[s]:this.lit[s]+d*.2;this.dirty=Math.max(this.dirty,1)}}
    const mk=this.mk;if(mk&&!mk.mv.length){if(!this.mark.visible||this.mark.position.x!==mk.p.x||this.mark.position.z!==mk.p.z){this.mark.position.set(mk.p.x,.014,mk.p.z);this.mark.quaternion.setFromAxisAngle(Y90,((this.v.last.i-this.base0+4)%4)*PI/2);this.mark.visible=true;this.dirty=2}}else if(this.mark?.visible){this.mark.visible=false;this.dirty=2}
    const gap=now-this.lt;this.lt=now;
    // 沒有動作時只用很低的頻率更新背景小物；放著不動就更慢，系統設定減少動態時完全不動
    const slow=this.cine&&now-this.cine.t0<9000||this.hero&&now-this.act<9e4?30:now-this.act<4e4?80:200;let amb=false;if(!this.dirty){if(calm||document.hidden||now-this.lr<slow)return;amb=true}
    this.busy=mv;if(amb)this.was=false;else{if(this.was&&document.visibilityState==='visible'&&!window.__nr)this.Qy.tick(gap);this.was=true;this.dirty--;if(!this.dirty&&!mv)this.was=false}
    if(!this.hero&&this.v&&!this.hold)this.play+=Math.min(400,now-this.lr);this.lr=now;if(window.__nr)return;const t=now/1000;if(!calm)this.room.move(t);this.setTime(this.hero?this.k0:cl(this.k0+this.play/78e4,0,1));this.U.uT.value.fromArray(this.lit);this.U.uP.value=calm?1:.82+.18*Math.sin(t*2.4);this.apply(now);
    this.r.shadowMap.needsUpdate=!!this.shd||this.fr===undefined;this.fr=1;this.shd=false;this.post.render(this.sc,this.cam,0,true)}
  // 選單背景：擺幾張翻開的牌
  show0(){if(this.cine||this.v)this.cut();this.hero=true;this.cine=null;this.party.stop();this.dice.D=null;this.dice.m.visible=false;this.pub=false;this.v=null;this.act=performance.now();this.want=[0,0,0,0];const K=[18,9,0,31,32,33,27,28,29,30,38,39,40,41,35,13,22,6];this.T.forEach((t,i)=>{t.mv=[];t.glow=false;const w=this.wallPose(i,0);t.on=w.p.z<5;Object.assign(t,{p:w.p,q:w.q,s:w.s,k:-1})});
    K.forEach((k,j)=>{const t=this.T[143-j],r=j/9|0;t.on=true;t.p=new V(-5.4+(j%9)*1.34+(r?.5:0),r?TD/2+.005:TH/2+.005,r?5.9:3.9);t.q=turnQ(0,r?UP:-.08);if(r)t.q.premultiply(new Q().setFromAxisAngle(Y90,Math.sin(j*5)*.14));t.s=1.15;t.p.y*=1.15;t.k=k});this.mk=null;this.no=null;this.T.forEach(t=>this.put(t));this.fit();this.dirty=3}
  // 從選單進到牌局
  enter(){if(this.hero)this.cut(2100);this.hero=false;this.play=0;this.act=performance.now()}
}
const tq=new Q(),tilt=(q,a)=>{if(a)q.multiply(tq.setFromAxisAngle(X90,a))};
