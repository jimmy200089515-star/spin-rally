// 3D 牌桌：144 張牌用兩個 InstancedMesh（牌身、牌面）。只收公開資訊，不知道的牌就沒有牌面
import*as THREE from'three';
import{V,Q,PI,cl,lerp,M,Bag,rbox,box,cyl,std,canvas}from'../../js/gfx.js';
import{Post}from'../../js/post.js';
import{Quality}from'../../js/quality.js';
import{rnd,reseed}from'../../js/textures.js';
import{kind,WIND}from'./rules.js';
import{tileAtlas,COLS,ROWS,FACE}from'./tiles.js';
const TW=1,TH=1.34,TD=.8,IV='#fffcf2',MINT='#63bfae',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SW=.68,SH=.82,SR=1.12,SF=.66; // 牌牆、手牌、棄牌、花牌的大小
const X90=new V(1,0,0),Y90=new V(0,1,0),ease=t=>1-(1-t)**3;
const turnQ=(s,rx)=>new Q().setFromAxisAngle(Y90,s*PI/2).multiply(new Q().setFromAxisAngle(X90,rx));
const at=(s,x,y,z)=>{const a=s*PI/2,c=Math.round(Math.cos(a)),n=Math.round(Math.sin(a));return new V(x*c+z*n,y,-x*n+z*c)};
const UP=-PI/2,DOWN=PI/2;
// 花布：同色調的大牡丹，只比底色深淺一點
function cloth(){reseed(7);return canvas(1024,1024,(g,w)=>{g.fillStyle='#b0202f';g.fillRect(0,0,w,w);const flower=(x,y,r,a)=>{g.save();g.translate(x,y);g.rotate(a);for(let i=0;i<5;i++){g.save();g.rotate(i*PI*2/5+.3);g.fillStyle='#a21a28';g.beginPath();g.ellipse(0,-r*1.15,r*.24,r*.52,0,0,PI*2);g.fill();g.restore()}
      for(const[k,n,c]of[[1,8,'#bb2a39'],[.72,7,'#c33443'],[.45,6,'#b0202f']])for(let i=0;i<n;i++){g.save();g.rotate(i/n*PI*2+k);g.fillStyle=c;g.strokeStyle='#a21a28';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-r*.5*k,-r*.4*k,-r*.42*k,-r*k,-r*.1*k,-r*.93*k);g.quadraticCurveTo(0,-r*.84*k,r*.1*k,-r*.93*k);g.bezierCurveTo(r*.42*k,-r*k,r*.5*k,-r*.4*k,0,0);g.fill();g.stroke();g.restore()}
      g.fillStyle='#a21a28';g.beginPath();g.arc(0,0,r*.14,0,PI*2);g.fill();g.restore()};
    for(const[x,y,r,a]of[[250,250,150,.2],[760,300,112,1.1],[520,720,164,2],[90,690,96,.7],[930,800,110,.4]])for(const dx of[-w,0,w])for(const dy of[-w,0,w])flower(x+dx,y+dy,r,a);
    g.globalAlpha=.05;for(let i=0;i<w;i+=4){g.fillStyle=i%8?'#fff':'#000';g.fillRect(0,i,w,1);g.fillRect(i,0,1,w)}},{rep:true})}
function terrazzo(){reseed(21);return canvas(1024,1024,(g,w)=>{g.fillStyle='#c6cbc3';g.fillRect(0,0,w,w);const C=['#a3b3ac','#e6e8e2','#b98a80','#8d9b96','#dcc0b2','#b3c2bb','#7c8a86'];for(let i=0;i<2300;i++){const x=rnd()*w,y=rnd()*w,r=2+rnd()**2.4*17,n=5+(rnd()*3|0);g.fillStyle=C[rnd()*C.length|0];const a0=rnd()*6;for(const dx of[0,w,-w])for(const dy of[0,w,-w]){if(x+dx<-20||x+dx>w+20||y+dy<-20||y+dy>w+20)continue;g.beginPath();for(let k=0;k<n;k++){const a=a0+k/n*PI*2,q=r*(.7+((k*37+i)%10)/18);g.lineTo(x+dx+Math.cos(a)*q,y+dy+Math.sin(a)*q*.8)}g.fill()}}g.strokeStyle='#8d7a45';g.lineWidth=5;g.strokeRect(0,0,w,w)},{rep:true})}

export class Table{
  constructor(cv,snd){this.cv=cv;this.snd=snd;this.T=[];this.slot=new Map();this.no=null;this.inset={l:0,t:0,r:0,b:0};this.tg=null;this.dirty=3;this.qk=1;this.lt=0;this.pub=false;this.t=performance.now();const S=Math.min(screen.width,screen.height);this.cap=S<620?2.7e6:4.3e6}
  async init(){const r=this.r=new THREE.WebGLRenderer({canvas:this.cv,antialias:false,powerPreference:'high-performance'});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.toneMapping=THREE.NoToneMapping;
    const sc=this.sc=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(30,1,4,160);this.post=new Post(r,4);this.post.look({ex:.9,bl:.05});
    this.cv.addEventListener('webglcontextlost',e=>e.preventDefault());this.cv.addEventListener('webglcontextrestored',()=>this.dirty=5);
    // 環境光
    const e=new THREE.Scene(),b=(c,i,w,h,d,x,y,z)=>{const m=new THREE.Mesh(box(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);e.add(m)};b('#dfe9e4',.5,30,14,30,0,6,0);b('#ffffff',3.2,9,.2,9,0,12,0);b('#ffffff',1.6,12,5,.2,0,7,14.5);b('#b0a096',.35,28,.2,28,0,-.9,0);const pm=new THREE.PMREMGenerator(r);sc.environment=pm.fromScene(e,.04).texture;sc.environmentIntensity=.55;pm.dispose();
    sc.background=new THREE.Color('#8e9f98');sc.fog=new THREE.Fog('#8e9f98',70,210);
    const key=new THREE.DirectionalLight('#fff7ec',2.1);key.position.set(-9,26,-8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:5,far:60});key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=3;const fill=new THREE.DirectionalLight('#e4f2ff',.5);fill.position.set(8,14,16);sc.add(key,fill,new THREE.HemisphereLight('#ffffff','#a8746c',.35));
    // 桌子、地板、塑膠椅
    const ct=cloth();ct.repeat.set(1.5,1.5);const top=new THREE.Mesh(new THREE.PlaneGeometry(22.6,22.6).rotateX(-PI/2),std({map:ct,color:'#d2c4c4',roughness:.95,envMapIntensity:.4}));top.receiveShadow=true;sc.add(top);
    const F=new Bag();for(let s=0;s<4;s++){const p=at(s,0,.12,11.85);F.add(rbox(25,1,1.3,.32,3),MINT,M(p.x,p.y-.2,p.z,0,s*PI/2,0))}for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]]){F.add(rbox(2.1,1.16,2.1,.42,3),MINT,M(x*11.7,-.12,z*11.7));F.add(cyl(.5,.38,12,12),'#3f8f82',M(x*11,-6.5,z*11))}F.add(box(23,.5,23),'#3f8f82',M(0,-.6,0));sc.add(F.mesh(std({vertexColors:true,roughness:.42})));
    const tz=terrazzo();tz.repeat.set(21,21);const fl=new THREE.Mesh(new THREE.PlaneGeometry(420,420).rotateX(-PI/2),std({map:tz,roughness:.45,envMapIntensity:.6}));fl.position.y=-12.5;fl.receiveShadow=true;sc.add(fl);
    const S=new Bag();for(let s=0;s<4;s++){const p=at(s,1.2,0,17.4);S.add(rbox(6,.8,6,.38,3),'#c9202f',M(p.x,-5.6,p.z,0,s*PI/2+.12,0));S.add(cyl(.9,.9,.82,20),'#8f1420',M(p.x,-5.59,p.z));for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]])S.add(box(.8,7,.8),'#b31a28',M(p.x+x*2.5,-9.2,p.z+z*2.5,z*.05,0,-x*.05))}sc.add(S.mesh(std({vertexColors:true,roughness:.35})));
    // 中央：風位、剩幾張、輪到誰
    const cb=new THREE.Mesh(rbox(5,.5,5,.22,4),std({color:'#123c3c',roughness:.4}));cb.position.y=.12;cb.castShadow=cb.receiveShadow=true;sc.add(cb);this.ctex=canvas(768,768,()=>{});const cm=new THREE.Mesh(new THREE.PlaneGeometry(4.5,4.5).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:this.ctex}));cm.position.y=.375;sc.add(cm);
    // 剛打出來的那張：底下一圈亮框
    this.mark=new THREE.Mesh(new THREE.PlaneGeometry(1.36,1.74).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color('#9ff5e2').multiplyScalar(1.25)}));this.mark.visible=false;sc.add(this.mark);
    // 牌
    const B=new Bag();B.add(rbox(TW,TH,TD*.64,.1,3),IV,M(0,0,TD*.18));B.add(rbox(TW,TH,TD*.4,.1,3),MINT,M(0,0,-TD*.3));const bm=std({vertexColors:true,roughness:.5,envMapIntensity:.5});this.body=new THREE.InstancedMesh(B.geo(),bm,144);this.body.castShadow=this.body.receiveShadow=true;
    const at0=await tileAtlas(),ac=document.createElement('canvas');ac.width=at0.canvas.width;ac.height=at0.canvas.height;const g=ac.getContext('2d');g.fillStyle=IV;g.fillRect(0,0,ac.width,ac.height);g.drawImage(at0.canvas,0,0);const tex=new THREE.CanvasTexture(ac);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
    const fg=new THREE.PlaneGeometry(TW-.19,TH-.19);fg.translate(0,0,TD*.5+.004);this.uo=new THREE.InstancedBufferAttribute(new Float32Array(288),2);fg.setAttribute('uvo',this.uo);const fm=std({map:tex,roughness:.5,envMapIntensity:.5});fm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 uvo;').replace('#include <uv_vertex>',`#include <uv_vertex>\nvMapUv=(vec2(.03)+uv*.94+uvo)/vec2(${COLS}.,${ROWS}.);`)};
    this.face=new THREE.InstancedMesh(fg,fm,144);this.face.receiveShadow=true;this.body.frustumCulled=this.face.frustumCulled=false;sc.add(this.body,this.face);
    for(let i=0;i<144;i++){const w=this.wallPose(i,0);this.T.push({i,p:w.p.clone(),q:w.q.clone(),s:w.s,k:-1,sk:-2,mv:[],on:true});this.slot.set('w'+i,this.T[i])}
    this.Qy=new Quality(l=>{this.qk=l.k;this.post.samples=l.s;this.size()});this.size();this.console({turn:-1,left:128,p:[0,1,2,3].map(w=>({w})),dealer:0,rw:0});
    this.T.forEach(t=>this.put(t));r.compile(sc,this.cam)}
  // ── 位置
  wallPose(p,u0){const s=p>>1,u=(u0+s)%72,side=((3-(u/18|0))+4)%4,x=6.2-(u%18+.5)*.69;return{p:at(side,x,TD*SW*(p%2?.5:1.5)+.005,8.35),q:turnQ(side,DOWN),s:SW}}
  // 把一份 view 變成「哪個位置要有哪張牌」
  layout(v){const L=[],base=this.base,rel=i=>(i-base+4)%4,sum=v.dice.reduce((a,b)=>a+b,0),D=(rel(v.dealer)+sum-1)%4,u0=(3-D)*18+sum;this.u0=u0;
    const q=v.wb,a=v.wf,z=143-q;for(let p=a;p<=z;p++){let w=p;if(q%2&&p===z)w=z+1;if(w<144)L.push({key:'w'+w,...this.wallPose(w,u0),src:-1})}
    v.p.forEach((P,i)=>{const s=rel(i),my=!this.pub&&!s,flat=(x,z,k,sc,key,o={})=>{const h=my&&!o.rv;L.push({key,p:at(s,x,TD*sc/2+.005+(o.y||0),h?11.6:z),q:turnQ(s,o.dn?DOWN:UP),s:h?.01:sc,k,src:s,...o})}; // 自己的牌在下面的手牌區，飛過去就縮起來
      
      P.r.forEach((id,j)=>flat(-2.55+SR/2+(j%7)*SR*1.03,3.5+(j/7|0)*SR*TH*1.03,kind(id),SR,'i'+id,{rv:1}));
      let x=9.9;const fw=SF*1.03;[...P.f].reverse().forEach(id=>{flat(x-fw/2,10.35,kind(id),SF,'i'+id);x-=fw});if(P.f.length)x-=.25;
      const mw=SH*1.03;P.m.forEach((m,mi)=>{const ids=m.ids||[null,null,null,null],n=3;x-=mw*n;ids.forEach((id,j)=>{const top=j===3,c=top?1:j;flat(x+mw*(c+.5),10.25,id===null?-1:kind(id),SH,id===null?`d${i}:${mi}:${j}`:'i'+id,{y:top?TD*SH:0,dn:id===null||!m.open&&!top&&v.ph!=='end'})});x-=.22});
      // 手牌
      const E=v.end?.type==='win'&&v.end.i===i?v.end:null,mine=v.me?.i===i?v.me.h:null,ids=E?E.hand.concat(E.id!==null&&!(E.rob)?[E.id]:[]):mine,n=ids?ids.length:P.c,W=n*mw,x0=Math.min(-7.9,x-W-.5);
      for(let j=0;j<n;j++){const id=ids?ids[j]:null,ex=(E?j===n-1&&E.id!==null:n%3===2&&j===n-1)?.3:0,X=x0+(j+.5)*mw+ex,key=id===null?`h${i}:${j}`:'i'+id;
        if(E)flat(X,10.25,kind(id),SH,key);else if(this.pub)L.push({key,p:at(s,X,TD*SH/2+.005,10.25),q:turnQ(s,DOWN),s:SH,k:-1,src:s});else L.push({key,p:at(s,X,TH*SH/2+.005,s?10.35:11.6),q:turnQ(s,s?-.06:-.5),s:s?SH:.01,k:id===null?-1:kind(id),src:s})}});return L}
  // 換到新的狀態。回傳動畫要多久（毫秒）
  show(v,base=0,pub=false){const now=performance.now(),fresh=this.no!==v.gid+':'+v.no,same=!fresh&&this.base===base&&this.pub===pub;this.base=base;this.pub=pub;const L=this.layout(v);this.v=v;this.console(v);let dur=0;
    if(fresh){this.no=v.gid+':'+v.no;if(!calm&&v.p.every(p=>!p.r.length&&!p.m.length))dur=this.deal(now);else{this.slot.clear();this.T.forEach((t,i)=>{t.mv=[];this.slot.set('w'+i,t)})}}
    const next=new Map(),free=new Map(this.slot),need=[];for(const e of L){const t=free.get(e.key);if(t){free.delete(e.key);next.set(e.key,t);this.go(t,e,now+dur,same?170:dur?240:0)}else need.push(e)}
    const pool=[...free].map(([key,t])=>({key,t}));const take=f=>{const i=pool.findIndex(f);return i<0?null:pool.splice(i,1)[0].t};
    need.forEach((e,j)=>{const g=v.p.length&&e.src>=0?(e.src+base)%4:-1,t=(e.key[0]==='h'||v.me&&e.src===0&&!e.rv?take(x=>x.key[0]==='w'):take(x=>x.key.startsWith(`h${g}:`))||take(x=>x.key.startsWith(`d${g}:`)))||take(x=>x.key[0]==='w')||take(()=>true);if(!t)return;next.set(e.key,t);
      const wait=dur?Math.min(1500,(j>>2)*85):0;this.go(t,e,now+dur+wait,dur?300:same?(e.rv?230:260):0,dur?2.2:e.rv?1.5:.8,e.rv&&same)});
    for(const x of pool){x.t.on=false;x.t.mv=[];this.put(x.t)}this.slot=next;this.dirty=Math.max(this.dirty,2);
    const m=v.last&&v.ph!=='end'&&next.get('i'+v.last.id);this.mk=m&&v.p[v.last.i].r.includes(v.last.id)?m:null;
    return dur?dur+1900:0}
  go(t,e,t0,d,arc=0,hit=false){t.on=true;if(d<=0){t.mv=[];t.p.copy(e.p);t.q.copy(e.q);t.s=e.s;t.k=e.k??-1;this.put(t);return}
    const l=t.mv[t.mv.length-1],P=l?l.p:t.p,Qq=l?l.q:t.q;if(P.distanceToSquared(e.p)<1e-5&&Math.abs(Qq.dot(e.q))>.99999){if(!l)t.k=e.k??-1,this.put(t);return}t.mv.push({p:e.p,q:e.q,s:e.s,k:e.k??-1,t0,d,arc,hit})}
  // 洗牌 → 砌牌。回傳砌好的時間，接著由 show 發牌
  deal(now){reseed(now|0);const all=this.T;this.slot.clear();all.forEach((t,i)=>{t.on=true;t.mv=[];const a=rnd()*PI*2,r=3.2+Math.sqrt(rnd())*4.2;for(let n=0;n<3;n++)t.mv.push({p:new V(Math.cos(a+n*.55)*(r+Math.sin(n*2+i)*.9),TD*SW/2+.02+(i%3)*.16,Math.sin(a+n*.55)*(r+Math.cos(n*2+i)*.9)),q:turnQ(0,DOWN).premultiply(new Q().setFromAxisAngle(Y90,rnd()*6)),s:SW,k:-1,t0:now+n*240,d:260,arc:n?0:1.2});
      const w=this.wallPose(i,this.u0);t.mv.push({p:w.p,q:w.q,s:w.s,k:-1,t0:now+800+(i>>1)*5,d:300,arc:1.1});this.slot.set('w'+i,t)});this.snd?.shuffle?.();return 1500}
  put(t){const m=Table.m||=new THREE.Matrix4(),s=Table.s||=new V();s.setScalar(t.on?t.s:0);m.compose(t.p,t.q,s);this.body.setMatrixAt(t.i,m);if(t.k<0||!t.on){s.setScalar(0);m.compose(t.p,t.q,s)}this.face.setMatrixAt(t.i,m);this.body.instanceMatrix.needsUpdate=this.face.instanceMatrix.needsUpdate=true;if(t.k>=0&&t.sk!==t.k){t.sk=t.k;this.uo.setXY(t.i,t.k%COLS,ROWS-1-(t.k/COLS|0));this.uo.needsUpdate=true}this.dirty=Math.max(this.dirty,1)}
  // ── 中央面板
  console(v){const g=this.ctex.g,w=768,c=w/2,key=[v.turn,v.left,v.ph==='end',v.p.map(p=>p.w),v.dealer,this.base].join();if(key===this.ck)return;this.ck=key;g.fillStyle='#123c3c';g.fillRect(0,0,w,w);
    v.p.forEach((p,i)=>{const s=(i-(this.base||0)+4)%4,on=v.turn===i&&v.ph!=='end';g.save();g.translate(c,c);g.rotate(-s*PI/2);g.beginPath();g.moveTo(-c+30,c-12);g.lineTo(c-30,c-12);g.lineTo(150,176);g.lineTo(-150,176);g.closePath();g.fillStyle=on?'#a8f3e2':'#1d5250';g.fill();g.textAlign='center';g.textBaseline='middle';g.font=`900 148px ${FACE}`;g.fillStyle=on?'#0f3535':'#d9eee8';g.fillText(WIND[p.w],0,c-104);
      if(i===v.dealer){g.fillStyle='#d42a3a';g.beginPath();g.roundRect(104,c-146,84,84,14);g.fill();g.fillStyle='#fff';g.font=`900 62px ${FACE}`;g.fillText('莊',146,c-102)}g.restore()});
    g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#ffffff';g.font='700 176px "Chiron GoRound TC",sans-serif';g.fillText(v.left,c,c+44);g.fillStyle='#a9cfc6';g.font='700 50px "Chiron GoRound TC","Noto Sans TC",sans-serif';g.fillText('剩餘',c,c+112);this.ctex.needsUpdate=true;this.dirty=Math.max(this.dirty,1)}
  // ── 鏡頭：把桌面剛好放進沒被介面蓋住的範圍
  frame4(o,jump){if(jump||calm||!this.v||this.hero)Object.assign(this.inset,o),this.tg=null,this.fit();else if(['l','t','r','b'].some(k=>Math.abs((this.tg||this.inset)[k]-o[k])>2))this.tg=o}
  size(){const w=innerWidth,h=innerHeight,D=devicePixelRatio||1,f=Math.min(D,3,Math.sqrt(this.cap/(w*h))),d=Math.max(f*this.qk,Math.min(f,1));this.r.setPixelRatio(f);this.r.setSize(w,h,false);this.post.size(Math.round(w*d),Math.round(h*d));this.post.fin.uniforms.sh.value=d<f*.95?.17:.1;this.fit();this.dirty=3}
  fit(){const w=innerWidth,h=innerHeight,{l,t,r,b}=this.inset,W=Math.max(80,w-l-r),H=Math.max(80,h-t-b),c=this.cam,tall=W/H<1.05,el=this.hero?.62:this.pub?1.2:tall?1.3:1,X=this.pub?11.9:tall?11.1:11.2,Z=this.pub?11.9:tall?9.6:9.1;c.fov=this.pub?24:28;c.aspect=W/H;c.clearViewOffset();c.updateProjectionMatrix();
    const pts=[[-X,0,-11.4],[X,0,-11.4],[-X,0,Z],[X,0,Z],[-X,1.2,-11.2],[X,1.2,-11.2]].map(a=>new V(...a)),p=new V();let lo=15,hi=150,tz=0;const box=d=>{c.position.set(this.hero?d*.28:0,Math.sin(el)*d,tz+Math.cos(el)*d);c.lookAt(0,0,tz);c.updateMatrixWorld();let a=[9,-9,9,-9];for(const q of pts){p.copy(q).project(c);a=[Math.min(a[0],p.x),Math.max(a[1],p.x),Math.min(a[2],p.y),Math.max(a[3],p.y)]}return a};
    for(let n=0;n<4;n++){lo=15;hi=150;for(let i=0;i<22;i++){const m=(lo+hi)/2,a=box(m);if(a[1]-a[0]<1.96&&a[3]-a[2]<1.96)hi=m;else lo=m}const a=box(hi);tz-=(a[2]+a[3])/2*hi*Math.tan(c.fov*PI/360)/Math.sin(el)}
    box(hi);c.setViewOffset(W,H,-l,-t,w,h);c.near=Math.max(1,hi-40);c.far=hi+70;c.updateProjectionMatrix();this.dirty=Math.max(this.dirty,2)}
  // 某一家在畫面上的位置（放「碰」「胡」大字用）
  spot(s,z=6.4){const p=at(s,0,0,z).project(this.cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]}
  tick(now){let mv=false;if(this.tg){const g=this.tg,I=this.inset;let d=0;for(const k in g){I[k]+=(g[k]-I[k])*.16;d=Math.max(d,Math.abs(g[k]-I[k]))}if(d<.6){Object.assign(I,g);this.tg=null}this.fit();this.dirty=2}for(const t of this.T){if(!t.mv.length)continue;mv=true;const m=t.mv[0];if(now<m.t0)continue;if(!m.go){m.go=1;m.a=t.p.clone();m.b=t.q.clone();m.c=t.s;if(m.k>=0||m.arc>1)t.k=m.k}const x=cl((now-m.t0)/m.d,0,1),e=m.hit?x*x*(1.6-.6*x):ease(x);t.p.lerpVectors(m.a,m.p,e);t.p.y+=Math.sin(x*PI)*m.arc;t.q.slerpQuaternions(m.b,m.q,ease(x));t.s=lerp(m.c,m.s,e);if(x>=1){t.k=m.k;t.mv.shift();if(m.hit)this.snd?.clack?.(t.p.x/11)}this.put(t)}
    const mk=this.mk;if(mk&&!mk.mv.length){if(!this.mark.visible||this.mark.position.x!==mk.p.x||this.mark.position.z!==mk.p.z){this.mark.position.set(mk.p.x,.012,mk.p.z);this.mark.quaternion.setFromAxisAngle(Y90,((this.v.last.i-this.base+4)%4)*PI/2);this.mark.visible=true;this.dirty=2}}else if(this.mark.visible){this.mark.visible=false;this.dirty=2}
    const gap=now-this.lt;this.lt=now;if(!this.dirty)return;this.busy=mv;if(this.was&&document.visibilityState==='visible'&&!window.__nr)this.Qy.tick(gap);this.was=true;this.dirty--;if(!this.dirty&&!mv)this.was=false;if(window.__nr)return;this.r.shadowMap.needsUpdate=true;this.post.render(this.sc,this.cam,0,true)}
  // 選單背景：擺幾張翻開的牌
  show0(){this.hero=true;this.pub=false;const now=performance.now(),K=[18,9,0,31,32,33,27,28,29,30,38,39,40,41,35,13,22,6];this.T.forEach((t,i)=>{t.mv=[];t.on=true;const w=this.wallPose(i,0);Object.assign(t,{p:w.p,q:w.q,s:w.s,k:-1})});
    K.forEach((k,j)=>{const t=this.T[143-j],r=j/9|0;t.p=new V(-5.4+(j%9)*1.34+(r?.5:0),r?TD/2+.005:TH/2+.005,r?5.9:3.9);t.q=turnQ(0,r?UP:-.08);if(r)t.q.premultiply(new Q().setFromAxisAngle(Y90,Math.sin(j*5)*.14));t.s=1.15;t.p.y*=1.15;t.k=k});this.mk=null;this.no=null;this.T.forEach(t=>this.put(t));this.fit();this.dirty=3}
}
