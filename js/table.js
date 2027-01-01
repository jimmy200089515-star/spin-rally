// 球桌、球網、球拍、球
import*as THREE from'three';import{Bag,M,box,rbox,cyl,std,canvas,PI,V,FONT}from'./gfx.js';import{TY,HX,HZ,NX,R}from'./ball.js';
export function makeTable({top='#1450a8',leg='#23272d'}={}){const G=new THREE.Group(),W=HX*2,L=HZ*2;
  const T=canvas(1024,1840,(g,w,h)=>{g.fillStyle=top;g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.025)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}const s=w/W;g.fillStyle='#f4f5f2';const e=.02*s;g.fillRect(0,0,w,e);g.fillRect(0,h-e,w,e);g.fillRect(0,0,e,h);g.fillRect(w-e,0,e,h);g.fillRect(w/2-1.6,0,3.2,h)});
  const t=new THREE.Mesh(box(W,.028,L),[0,1,2,3,4,5].map(i=>i===2?std({map:T,roughness:.42,metalness:0,envMapIntensity:.7}):std({color:'#e9ebe8',roughness:.5})));t.position.y=TY-.014;t.castShadow=t.receiveShadow=true;G.add(t);
  const b=new Bag(),F=leg;b.add(box(W-.1,.055,.035),F,M(0,TY-.055,L/2-.07)).add(box(W-.1,.055,.035),F,M(0,TY-.055,-L/2+.07));for(const s of[-1,1]){b.add(box(.035,.055,L-.14),F,M(s*(HX-.06),TY-.055,0));
    for(const z of[-1,1]){b.add(rbox(.055,.70,.055,.012),F,M(s*(HX-.22),.35,z*(HZ-.42),z*.10));b.add(cyl(.045,.045,.03,18),'#111',M(s*(HX-.22),.045,z*(HZ-.40),0,0,PI/2));b.add(box(.04,.04,.75),F,M(s*(HX-.22),.36,z*(HZ-.80),z*.55))}b.add(box(.04,.05,1.3),F,M(s*(HX-.22),.17,0))}
  for(const z of[-1,1])b.add(box(W-.44,.04,.04),F,M(0,.22,z*(HZ-.42)));b.add(box(W-.44,.05,.05),F,M(0,.17,.0));
  G.add(b.mesh(std({vertexColors:true,roughness:.45,metalness:.45})));
  // 網
  const n=canvas(256,32,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(18,22,28,.95)';g.lineWidth=2.1;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16,h);g.stroke()}for(let i=0;i<=2;i++){g.beginPath();g.moveTo(0,i*16);g.lineTo(w,i*16);g.stroke()}},{rep:1});n.repeat.set(8,5);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(NX*2,.1425),std({map:n,transparent:true,side:2,roughness:.9,alphaTest:.15}));net.position.y=TY+.07;net.castShadow=true;G.add(net);
  const k=new Bag();k.add(box(NX*2,.013,.006),'#f6f6f2',M(0,TY+.146,0));for(const s of[-1,1]){k.add(cyl(.009,.009,.17,10),'#15181c',M(s*NX,TY+.07,0));k.add(rbox(.10,.03,.05,.008),'#15181c',M(s*(NX-.06),TY-.02,0));k.add(cyl(.014,.014,.05,10),'#c9ccd0',M(s*(NX-.06),TY-.055,0))}G.add(k.mesh(std({vertexColors:true,roughness:.5})));
  return G}
// 球拍：原點在握把上緣，+y 是拍頭，+z 是紅面
export function makePaddle({c0:col='#d8201f',c1:back='#15161a',wd='#d9ab6c',hd='#8a4a22'}={}){const G=new THREE.Group(),b=new Bag(),S=new THREE.Shape();const w=.0755,h=.158;
  S.moveTo(-.014,-.004);S.bezierCurveTo(-.026,.010,-w,.018,-w,h*.52);S.bezierCurveTo(-w,h*.86,-w*.55,h,0,h);S.bezierCurveTo(w*.55,h,w,h*.86,w,h*.52);S.bezierCurveTo(w,.018,.026,.010,.014,-.004);
  const ex=(d,k=1)=>{const g=new THREE.ExtrudeGeometry(S,{depth:d,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0006,bevelSegments:1,curveSegments:20});g.translate(0,0,-d/2);if(k!==1){g.translate(0,-h/2,0);g.scale(k,k,1);g.translate(0,h/2,0)}return g};
  b.add(ex(.0060),wd);b.add(loft2(),hd);G.add(b.mesh(std({vertexColors:true,roughness:.55})));
  const r1=new THREE.Mesh(ex(.0036,.985),std({color:col,roughness:.36}));r1.position.z=.0050;r1.position.y=.004;const r2=new THREE.Mesh(ex(.0036,.985),std({color:back,roughness:.4}));r2.position.z=-.0050;r2.position.y=.004;for(const r of[r1,r2]){r.castShadow=true;G.add(r)}G.rub=r1;return G;
  function loft2(){const g=new THREE.CylinderGeometry(.0150,.0178,.10,18,6);g.scale(1,1,.74);g.translate(0,-.046,0);return g}}
export function makeBall(){const m=new THREE.Mesh(new THREE.SphereGeometry(R*1.12,24,16),std({map:canvas(256,128,(g,w,h)=>{g.fillStyle='#fffdf4';g.fillRect(0,0,w,h);g.fillStyle='rgba(210,205,190,.9)';g.fillRect(0,h/2-1,w,2);g.fillStyle='#2a57c4';g.font='900 26px Saira,sans-serif';g.textAlign='center';g.fillText('★★★',w*.25,h*.40);g.fillText('40+',w*.75,h*.40)}),roughness:.38,emissive:'#fff6dd',emissiveIntensity:.30}));m.castShadow=true;return m}
