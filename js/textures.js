// 全部材質皆由程式產生，不需下載圖檔
import*as THREE from'three';const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let seed=7;export const reseed=k=>{seed=k};export const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
export const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
// 可無縫拼接的 fbm
export function tileNoise(N,base,oct,pers=.5){const o=new Float32Array(N*N);let amp=1,tot=0;
  for(let k=0,f=base;k<oct;k++,f*=2,amp*=pers){if(f>N)break;const g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=rnd();tot+=amp;
    for(let y=0;y<N;y++){const v=y/N*f,y0=v|0,a=v-y0,fy=a*a*(3-2*a),r0=y0%f*f,r1=(y0+1)%f*f;for(let x=0;x<N;x++){const u=x/N*f,x0=u|0,b=u-x0,fx=b*b*(3-2*b),x1=(x0+1)%f;
      o[y*N+x]+=amp*lerp(lerp(g[r0+x0%f],g[r0+x1],fx),lerp(g[r1+x0%f],g[r1+x1],fx),fy)}}}
  for(let i=0;i<o.length;i++)o[i]/=tot;return o}
const tex=(d,N,srgb,an=8)=>{const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=an;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
const nrm=(h,N,s,out,off)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*s,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*s;out[i*4+off]=clamp(128-dx*127,0,255);out[i*4+off+1]=clamp(128-dy*127,0,255)}};
export function groundTextures(an){
  const N=512,as=new Uint8Array(N*N*4),gr=new Uint8Array(N*N*4),gv=new Uint8Array(N*N*4),nm=new Uint8Array(N*N*4),mc=new Uint8Array(N*N*4);
  // 柏油：石料顆粒
  const h=new Float32Array(N*N),n1=tileNoise(N,64,3,.6),n2=tileNoise(N,6,4);for(let i=0;i<N*N;i++)h[i]=n1[i]*.35;
  const col=new Float32Array(N*N).fill(0);
  for(let k=0;k<15000;k++){const x=rnd()*N,y=rnd()*N,r=1+rnd()*2.1,b=rnd(),H=.25+rnd()*.6;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const d=Math.hypot(i,j)/r;if(d<1){const q=((y+j+N)%N|0)*N+((x+i+N)%N|0),v=H*(1-d*d*.6);if(v>h[q]){h[q]=v;col[q]=b}}}}
  for(let i=0;i<N*N;i++){const v=72+col[i]*34+h[i]*30+(n2[i]-.5)*26;as[i*4]=v*1.02;as[i*4+1]=v;as[i*4+2]=v*.985;as[i*4+3]=clamp(255*(.74+.3*(1-h[i])),0,255)}
  nrm(h,N,1.5,nm,0);
  // 草
  const g1=tileNoise(N,8,6,.62),gh=new Float32Array(N*N),gc=new Float32Array(N*N);
  for(let k=0;k<26000;k++){let x=rnd()*N,y=rnd()*N,a=rnd()*6.28,b=rnd();const l=5+rnd()*9;for(let j=0;j<l;j++){const q=((y+N)%N|0)*N+((x+N)%N|0),v=.2+j/l*.8;if(v>gh[q]){gh[q]=v;gc[q]=b}x+=Math.cos(a);y+=Math.sin(a);a+=(rnd()-.5)*.35}}
  for(let i=0;i<N*N;i++){const v=.34+gh[i]*.62,d=g1[i],y=gc[i]*.5+d*.7;gr[i*4]=clamp((58+y*58)*v,0,255);gr[i*4+1]=clamp((86+y*44)*v,0,255);gr[i*4+2]=clamp((30+y*16)*v,0,255);gr[i*4+3]=255}
  nrm(gh,N,.8,nm,2);
  // 碎石
  const vh=new Float32Array(N*N),vc=new Float32Array(N*N);for(let k=0;k<5200;k++){const x=rnd()*N,y=rnd()*N,r=3+rnd()*4.5,b=rnd(),H=.3+rnd()*.7;for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){const d=Math.hypot(i,j*1.15)/r;if(d<1){const q=((y+j+N)%N|0)*N+((x+i+N)%N|0),v=H*Math.sqrt(1-d*d);if(v>vh[q]){vh[q]=v;vc[q]=b}}}}
  for(let i=0;i<N*N;i++){const v=(.36+vh[i]*.62)*(.75+vc[i]*.4);gv[i*4]=clamp(206*v,0,255);gv[i*4+1]=clamp(186*v,0,255);gv[i*4+2]=clamp(152*v,0,255);gv[i*4+3]=vh[i]*255}
  const a=tileNoise(N,4,7,.55),b=tileNoise(N,5,7,.55),c=tileNoise(N,16,5,.6),q=v=>clamp((v-.5)*2.1+.5,0,1)*255;for(let i=0;i<N*N;i++){mc[i*4]=q(a[i]);mc[i*4+1]=q(b[i]);mc[i*4+2]=q(c[i]);mc[i*4+3]=255}
  return{asphalt:tex(as,N,1,an),grass:tex(gr,N,1,an),gravel:tex(gv,N,1,an),nrm:tex(nm,N,0,an),macro:tex(mc,N,0,4)}}
const ct=(c,an=8,rep)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=an;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
// 樹：選幾種放進同一張圖集 0,1 闊葉 2 針葉 3 高闊葉 4 椰子 5,6 櫻花 7 楓 8 積雪針葉 9 積雪枯樹 10 沙漠灌木 11 約書亞樹 12 乾草叢
function dry(g,k,ox,S,q){const st=(x,y,a,l,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()};
  if(k===8){g.fillStyle='#2c241d';g.fillRect(ox-4,S*.3,8,S*.7);const T=13; // 一層一層的枝葉，上緣積雪
    for(let t=0;t<T;t++){const y0=S*(.03+.88*Math.pow(t/T,.92)),w=S*(.045+.25*Math.pow((t+1)/T,.85))*(.9+rnd()*.2),h=S*.13;
      for(let i=0;i<340;i++){const u=rnd()*2-1,v=rnd(),x=ox+u*w*(.25+.75*v),y=y0+h*v*(.55+.45*Math.abs(u))+Math.abs(u)*w*.18;st(x,y,1.2+u*.5,6+rnd()*7,1.4+rnd()*1.4,`hsl(${150+rnd()*26} ${26+rnd()*12}% ${7+rnd()*12+(1-v)*5}%)`)}
      for(let i=0;i<260;i++){const u=rnd()*2-1,v=Math.pow(rnd(),1.7)*.62,x=ox+u*w*(.25+.75*v),y=y0+h*v*(.55+.45*Math.abs(u))+Math.abs(u)*w*.18;g.fillStyle=`hsl(${212+rnd()*12} ${22+rnd()*20}% ${76+rnd()*20-u*6-v*16}%)`;g.beginPath();g.ellipse(x,y,2.4+rnd()*4.4,1.5+rnd()*2,u*.5,0,6.3);g.fill()}}}
  else if(k===9){const br=(x,y,a,l,w,d)=>{const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;st(x,y,a,l,w,'#3b3230');g.strokeStyle='#dfe8f4';g.lineWidth=Math.max(1.1,w*.5);g.beginPath();g.moveTo(x-w*.2,y-w*.35);g.lineTo(x2-w*.2,y2-w*.35);g.stroke();if(d>0)for(let i=0;i<3;i++)br(x2,y2,a+(rnd()-.5)*1.5,l*.74,w*.62,d-1)};br(ox,S-2,-Math.PI/2,S*.21,13*q,6)}
  else if(k===10)for(let i=0;i<1500;i++){const a=-Math.PI*(.04+.92*rnd()),r=Math.sqrt(rnd())*S*.40,x=ox+Math.cos(a)*r*1.1,y=S*.99+Math.sin(a)*r*.86,l=clamp(.2+(S-y)/(S*.4)*.6+(rnd()-.5)*.3,0,1);st(x,y,a+(rnd()-.5)*1.2,7+rnd()*9,1.4+rnd()*1.5,`hsl(${52+rnd()*26} ${20+rnd()*18}% ${16+l*32}%)`)}
  else if(k===11){const tip=(x,y,a)=>{for(let i=0;i<150;i++){const b=a+(rnd()-.5)*4.6,l=S*(.045+rnd()*.05);st(x,y,b,l,1.5+rnd()*1.3,`hsl(${70+rnd()*22} ${24+rnd()*18}% ${15+rnd()*24-Math.sin(b)*9}%)`)}};const br=(x,y,a,l,w,d)=>{const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;for(let i=0;i<=14;i++){g.fillStyle=`hsl(28 ${22+rnd()*10}% ${19+(i%3)*6+rnd()*6}%)`;g.beginPath();g.arc(lerp(x,x2,i/14),lerp(y,y2,i/14),w*.55,0,6.3);g.fill()}if(d>0)for(const s of[-1,1])br(x2,y2,a*.72-Math.PI/2*.28+s*(.42+rnd()*.38),l*.66,w*.8,d-1);else tip(x2,y2,a)};br(ox,S-4,-Math.PI/2+.05,S*.30,26*q,3)}
  else for(let i=0;i<620;i++){const x=ox+(rnd()-.5)*S*.42,h=S*(.18+rnd()*.42),b=(x-ox)*.7+(rnd()-.5)*50;g.strokeStyle=`hsl(${36+rnd()*12} ${38+rnd()*20}% ${26+rnd()*34}%)`;g.lineWidth=1.3+rnd()*1.6;g.beginPath();g.moveTo(x,S);g.quadraticCurveTo(x+b*.2,S-h*.7,x+b,S-h);g.stroke()}}
export function treeAtlas(KD){const S=384,q=S/512,NT=KD.length,[c,g]=cv(S*NT,S);
  for(let n=0;n<NT;n++){const k=KD[n],ox=n*S+S/2;g.save();g.beginPath();g.rect(n*S,0,S,S);g.clip();if(k>7){dry(g,k,ox,S,q);g.restore();continue}
    g.strokeStyle=k===5||k===6?'#4a3634':'#3a2e22';g.lineCap='round';
    if(k!==2&&k!==4){ // 闊葉類
      const tall=k===3,wide=k===5||k===6;const br=(x,y,a,l,w,d)=>{const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();if(d>0)for(let i=0;i<3;i++)br(x2,y2,a+(rnd()-.5)*(wide?1.9:1.5),l*.72,w*.6,d-1)};br(ox,S-2,-Math.PI/2,S*(wide?.2:.22),(tall?10:16)*q,4);
      const cl=[];const n=tall?16:24;for(let i=0;i<n;i++){const a=rnd()*6.28,r=Math.sqrt(rnd());cl.push([ox+Math.cos(a)*r*S*(tall?.2:wide?.40:.36),S*(tall?.38:wide?.40:.41)+Math.sin(a)*r*S*(tall?.32:wide?.25:.29),S*(.07+rnd()*.07)])}
      cl.sort((a,b)=>b[1]-a[1]);const N=wide?800:900;
      for(const[x,y,R]of cl){for(let i=0;i<N;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*R,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.86;const li=clamp(.5-(Math.sin(a)*r/R)*.42-(Math.cos(a)*r/R)*.12-(y/S-.35)*.7+(rnd()-.5)*.34,.05,1);
        g.fillStyle=k===5?`hsl(${340+rnd()*12} ${52+rnd()*22}% ${50+li*38}%)`:k===6?`hsl(${336+rnd()*16} ${34+rnd()*22}% ${60+li*34}%)`:k===7?`hsl(${6+rnd()*30} ${62+rnd()*20}% ${16+li*34}%)`:`hsl(${k===1?72+rnd()*18:90+rnd()*24} ${34+rnd()*16}% ${8+li*25}%)`;g.beginPath();g.ellipse(px,py,(1.2+rnd()*2.6)*q*1.2,(.9+rnd()*1.5)*q*1.2,rnd()*3.14,0,6.3);g.fill()}}}
    else if(k===2){ // 針葉
      g.fillStyle='#33281e';g.fillRect(ox-4,S*.3,8,S*.7);
      for(let y=S*.03;y<S*.93;y+=4){const t=(y-S*.03)/(S*.9),w=S*.27*Math.pow(t,.82)*(0.8+.28*Math.sin(y*.28));for(let i=0;i<50;i++){const u=(rnd()*2-1),px=ox+u*w,py=y+Math.abs(u)*w*.32+rnd()*7;const li=clamp(.42-u*.16+(1-t)*.22+(rnd()-.5)*.4,.04,1);g.strokeStyle=`hsl(${116+rnd()*30} ${32+rnd()*14}% ${5+li*22}%)`;g.lineWidth=1.3+rnd()*1.3;g.beginPath();g.moveTo(px,py);g.lineTo(px+u*9,py+5+rnd()*6);g.stroke()}}}
    else{ // 椰子
      const tx=ox+S*.06,ty=S*.27;for(let i=0;i<60;i++){const t=i/60,x=ox-S*.07+(tx-ox+S*.07)*Math.pow(t,1.6),y=S-(S-ty)*t,w=S*(.032-.014*t);g.fillStyle=`hsl(32 ${18+rnd()*8}% ${26+(i%3)*7+rnd()*6}%)`;g.fillRect(x-w/2,y-S*.014,w,S*.016)}
      for(let f=0;f<17;f++){const a=-Math.PI*(.02+.96*f/16)+(rnd()-.5)*.16+(f%2?.12:-.05),L=S*(.27+rnd()*.10),dr=S*(.16+rnd()*.11)*(1.05-Math.abs(Math.sin(a))*.55);const pt=t=>[tx+Math.cos(a)*L*t,ty+Math.sin(a)*L*t*.95+dr*t*t*1.5];const lb=14+rnd()*16;
        for(let i=2;i<40;i++){const t=i/40,[x,y]=pt(t),[x2,y2]=pt(t+.02),an=Math.atan2(y2-y,x2-x),l=S*.075*Math.sin(Math.min(1,t*1.5+.12)*Math.PI*.62)*(1.1-t*.5);for(const s of[1,-1]){const b=an+s*(1.05-.35*t)+.18;g.strokeStyle=`hsl(${84+rnd()*22} ${40+rnd()*14}% ${lb+rnd()*13}%)`;g.lineWidth=1.5+rnd();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(b)*l*.6,y+Math.sin(b)*l*.6,x+Math.cos(b)*l,y+Math.sin(b)*l+l*.28);g.stroke()}}}
      g.fillStyle='#5a4326';for(let i=0;i<6;i++){g.beginPath();g.arc(tx+(rnd()-.5)*S*.05,ty+S*.02+rnd()*S*.02,S*.012,0,6.3);g.fill()}}
    g.restore()}
  const im=g.getImageData(0,0,S*NT,S),d=im.data;for(let y=0;y<S;y++)for(let x=0;x<S*NT;x++){const i=(y*S*NT+x)*4;if(d[i+3]<20){const k=KD[x/S|0],f=k===5||k===6?[214,150,168]:k===7?[120,52,20]:k===8||k===9?[205,216,232]:k===10||k===12?[128,104,58]:k===11?[84,88,48]:[34,48,20];d[i]=f[0];d[i+1]=f[1];d[i+2]=f[2]}}
  const t=new THREE.DataTexture(new Uint8Array(d.buffer),S*NT,S,THREE.RGBAFormat);t.flipY=true;t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
export function tuftTex(){const S=128,[c,g]=cv(S,S);for(let i=0;i<70;i++){const x=S*(.12+rnd()*.76),h=S*(.35+rnd()*.58),b=(rnd()-.5)*34;const gr=g.createLinearGradient(0,S,0,S-h);const H=74+rnd()*22;gr.addColorStop(0,`hsl(${H} 34% 11%)`);gr.addColorStop(1,`hsl(${H-10} 42% ${32+rnd()*14}%)`);g.strokeStyle=gr;g.lineWidth=1.6+rnd()*1.8;g.beginPath();g.moveTo(x,S);g.quadraticCurveTo(x+b*.2,S-h*.6,x+b,S-h);g.stroke()}return ct(c,2)}
const BR=[['ZENTIRE','#f4c400','#111'],['OKTARO','#0a2f6b','#fff'],['VELOQ','#d5181f','#fff'],['雲嶺賽道','#f3f3f0','#14202b'],['MISTRALL','#0f7f6e','#fff'],['NOVA LUBE','#1b1b1e','#ff6a1a'],['HIKARU 光','#ffffff','#c8102e'],['ARCWELD','#ec5b13','#fff']];
export function adAtlas(){const W=1024,H=128,[c,g]=cv(W,H*8);BR.forEach(([t,b,f],i)=>{g.fillStyle=b;g.fillRect(0,i*H,W,H);g.fillStyle=f;g.font=`italic 900 ${H*.66}px "Saira","Arial Black",Impact,"Noto Sans TC","PingFang TC",sans-serif`;g.textAlign='center';g.textBaseline='middle';
    g.fillText(t,W*.27,(i+.54)*H,W*.42);g.fillText(t,W*.77,(i+.54)*H,W*.42);g.fillRect(W*.515,i*H+H*.2,6,H*.6)});return ct(c)}
export function crowdTex(){const W=1024,H=512,[c,g]=cv(W,H);g.fillStyle='#4a4e55';g.fillRect(0,0,W,H);const R=16,rh=H/R;for(let r=0;r<R;r++){const y=r*rh;g.fillStyle='#2b2e33';g.fillRect(0,y+rh*.82,W,rh*.18);g.fillStyle=r%2?'#2f5d94':'#326299';g.fillRect(0,y+rh*.55,W,rh*.27);
    for(let x=4;x<W;x+=12){if(rnd()<.2)continue;const px=x+rnd()*4,py=y+rh*(.3+rnd()*.1);g.fillStyle=`hsl(${rnd()<.5?rnd()*40+200:rnd()*50} ${rnd()<.55?6:38}% ${22+rnd()*48}%)`;g.fillRect(px-4.5,py,9,rh*.5);g.fillStyle=`hsl(${22+rnd()*12} 40% ${38+rnd()*32}%)`;g.beginPath();g.arc(px,py-2,3.6,0,6.3);g.fill();if(rnd()<.5){g.fillStyle=rnd()<.5?'#222':'#d33';g.fillRect(px-3.7,py-6,7.4,3)}}}return ct(c,8,1)}
export function pitTex(){const W=512,H=256,[c,g]=cv(W,H);g.fillStyle='#d9dbdc';g.fillRect(0,0,W,H);g.fillStyle='#14181d';g.fillRect(14,H*.46,W-28,H*.54);const l=g.createLinearGradient(0,H*.46,0,H);l.addColorStop(0,'#7a7468');l.addColorStop(.5,'#3b3d40');l.addColorStop(1,'#1c1e21');g.fillStyle=l;g.fillRect(24,H*.5,W-48,H*.5);
  g.fillStyle='#c9281f';g.fillRect(60,H*.7,70,H*.3);g.fillStyle='#3b6ea8';g.fillRect(W-150,H*.62,80,H*.38);g.fillStyle='#eee';for(let i=0;i<4;i++)g.fillRect(150+i*52,H*.53,36,4);
  const s=g.createLinearGradient(0,0,0,H*.36);s.addColorStop(0,'#22384c');s.addColorStop(1,'#8fb0c4');g.fillStyle=s;g.fillRect(0,H*.07,W,H*.28);g.fillStyle='#b9bdc0';for(let i=0;i<=8;i++)g.fillRect(i*W/8-2,H*.07,4,H*.28);g.fillStyle='#c8201d';g.fillRect(0,H*.39,W,H*.045);return ct(c,8,1)}
export function fenceTex(){const S=128,[c,g]=cv(S,S);g.strokeStyle='rgba(170,176,182,1)';g.lineWidth=3;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,S);g.moveTo(0,i*32);g.lineTo(S,i*32);g.stroke()}return ct(c,8,1)}
export function label(t,bg,fg,w=256,h=256,fs=.6){const[c,g]=cv(w,h);g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`900 ${h*fs}px "Saira","Arial Black","Noto Sans TC","PingFang TC",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h*.54,w*.92);return ct(c)}
export function checker(){const[c,g]=cv(512,64);for(let y=0;y<4;y++)for(let x=0;x<32;x++){g.fillStyle=(x+y)&1?'#111214':'#e9e9e6';g.fillRect(x*16,y*16,16,16)}return ct(c)}
export function blob(){const S=256,[c,g]=cv(S,S),im=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=Math.max(0,Math.abs(x/S*2-1)-.42)/.58,v=Math.max(0,Math.abs(y/S*2-1)-.62)/.38,d=Math.min(1,Math.hypot(u,v));im.data[(y*S+x)*4+3]=255*Math.pow(1-d,1.6)*.86}g.putImageData(im,0,0);return ct(c)}
export function smokeTex(){const S=128,[c,g]=cv(S,S),n=tileNoise(S,4,5,.6),im=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const d=Math.hypot(x/S*2-1,y/S*2-1),i=y*S+x,a=clamp((1-d)*1.7-n[i]*.75,0,1);im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=255;im.data[i*4+3]=255*a*a}g.putImageData(im,0,0);return ct(c)}
// ───── 城市
export function facade(k,night){const N=512,W=16,[c,g]=cv(N,N),[e,h]=cv(N,N),p=N/W;const wall=['#7d97a8','#b9a892','#d9d5cc','#5b5f6b'][k],gl=['#31556c','#2b3640','#38505f','#20303f'][k];g.fillStyle=wall;g.fillRect(0,0,N,N);h.fillStyle='#000';h.fillRect(0,0,N,N);
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){const X=x*p,Y=y*p,m=k===0||k===3?[1.5,2.5,p-3,p-6]:k===1?[6,7,p-12,p-15]:[3,8,p-6,p-16];const v=rnd();const q=g.createLinearGradient(X,Y,X+p,Y+p);q.addColorStop(0,gl);q.addColorStop(1,v<.12?'#6d8fa3':v<.6?'#2f4f62':'#24404f');g.fillStyle=q;g.fillRect(X+m[0],Y+m[1],m[2],m[3]);if(k===1){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(X+4,Y+p-8,p-8,3)}if(k===2){g.fillStyle='#f1eee6';g.fillRect(X,Y+p-7,p,4)}
    if(rnd()<(night?(y%5===k?.8:.30):k===3?.20:.13)){const w=rnd();h.fillStyle=night?(w<.80?`hsl(${33+rnd()*13} ${48+rnd()*24}% ${9+rnd()*rnd()*44}%)`:w<.97?`hsl(${205+rnd()*14} ${24+rnd()*18}% ${12+rnd()*rnd()*44}%)`:`hsl(${rnd()<.5?312:182} 70% 34%)`):`hsl(${34+rnd()*12} ${50+rnd()*25}% ${22+rnd()*26}%)`;h.fillRect(X+m[0],Y+m[1],m[2],m[3])}}
  return{map:ct(c,8,1),em:ct(e,4,1)}}
const SG1=[['牛肉麵','#c81e1e','#fff3c4'],['珍珠奶茶','#f4a41c','#40210a'],['海鮮熱炒','#0d6fb8','#fff'],['夜市','#e0267a','#fff'],['茶','#157a4a','#fff'],['豆花','#fff6e0','#b02020'],['旅店','#3a2a8c','#ffe07a'],['書店','#1a1a1e','#8fe3ff']];
const SG2=[['拉麵','#ff2f6a','#160410'],['霓虹灣','#08070f','#35e6ff'],['電玩城','#5a1cff','#f7ff5a'],['遊戲','#08070f','#ff3fb0'],['夜市','#ff5a1f','#fff3c4'],['酒吧','#07131c','#5affc8'],['音樂','#e01fd0','#fff'],['旅店','#0a0a14','#ffcf3a']];
export function signAtlas(set){const SG=set?SG2:SG1;const W=128,H=512,[c,g]=cv(W*8,H);SG.forEach(([t,b,f],i)=>{g.fillStyle=b;g.fillRect(i*W,0,W,H);g.strokeStyle=f;g.lineWidth=7;g.strokeRect(i*W+9,9,W-18,H-18);g.fillStyle=f;const n=t.length,s=Math.min(92,(H-60)/n);g.font=`900 ${s}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;g.textAlign='center';g.textBaseline='middle';[...t].forEach((q,k)=>g.fillText(q,(i+.5)*W,H/2+(k-(n-1)/2)*s*1.12))});return ct(c,8)}
export function chevron(){const[c,g]=cv(256,256);g.fillStyle='#e9e9e4';g.fillRect(0,0,256,256);g.fillStyle='#d0151d';for(const x of[-10,118]){g.beginPath();g.moveTo(x+20,14);g.lineTo(x+78,14);g.lineTo(x+138,128);g.lineTo(x+78,242);g.lineTo(x+20,242);g.lineTo(x+80,128);g.fill()}return ct(c,8)}
export function tunnelTex(){const N=512,[c,g]=cv(N,N),[e,h]=cv(N,N);g.fillStyle='#8d8b84';g.fillRect(0,0,N,N);g.fillStyle='#dcdad0';g.fillRect(0,0,N,N*.21);g.fillRect(0,N*.79,N,N*.21);g.fillStyle='#1d5fa8';g.fillRect(0,N*.215,N,9);g.fillRect(0,N*.785-9,N,9);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=2;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,N);g.stroke()}for(const y of[.07,.14,.86,.93]){g.beginPath();g.moveTo(0,y*N);g.lineTo(N,y*N);g.stroke()}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*.05})`;g.fillRect(rnd()*N,rnd()*N,rnd()*60,rnd()*8)}
  h.fillStyle='#1c1710';h.fillRect(0,0,N,N);for(const v of[.36,.64])for(const x of[0,N/2,N]){const q=h.createRadialGradient(x,v*N,4,x,v*N,N*.42);q.addColorStop(0,'rgba(255,205,130,.95)');q.addColorStop(.35,'rgba(200,140,74,.45)');q.addColorStop(1,'rgba(90,60,30,0)');h.fillStyle=q;h.fillRect(0,0,N,N)}return{map:ct(c,8,1),em:ct(e,4,1)}}
export function waveTex(){const N=256,h=tileNoise(N,7,5,.58),d=new Uint8Array(N*N*4);nrm(h,N,7,d,0);for(let i=0;i<N*N;i++){d[i*4+2]=clamp((h[i]-.5)*2.4+.5,0,1)*255;d[i*4+3]=255}return tex(d,N,0,8)}
export function petalTex(){const[c,g]=cv(64,64);g.fillStyle='#ffd7e2';g.beginPath();g.ellipse(32,32,24,13,.6,0,6.3);g.fill();g.fillStyle='rgba(255,140,170,.5)';g.beginPath();g.ellipse(26,28,10,5,.6,0,6.3);g.fill();return ct(c)}
export function paper(){const[c,g]=cv(256,256),C=['#e8352c','#f6c21c','#2a7de1','#f3f3ee','#18a572','#f47c20'];for(let i=0;i<12;i++){g.fillStyle=C[i%6];g.fillRect(i*256/12,0,256/12+1,256)}g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,150,256,14);g.fillRect(0,100,256,6);return ct(c,4,1)}
