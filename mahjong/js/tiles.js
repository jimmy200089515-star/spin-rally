// 牌面：全部用 canvas 畫。一張大圖放 42 種牌，3D 牌桌和手牌共用
import{kName}from'./rules.js';
const R='#c51f2f',G='#0a7a4c',B='#1b4299',K='#17233d',Y='#e39a12',P2=Math.PI*2;
export const FACE='"Noto Serif TC","Songti TC","PMingLiU",serif';
const CH='一二三四五六七八九萬東南西北中發春夏秋冬梅蘭竹菊';
export const CW=192,CHH=256,COLS=8,ROWS=6;
const txt=(g,s,x,y,z,c,w=900,sx=1)=>{g.save();g.translate(x,y);g.scale(sx,1);g.font=`${w} ${z}px ${FACE}`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(s);g.fillStyle=c;g.fillText(s,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);g.restore()};
const disc=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,P2);g.fill()},ring=(g,x,y,r,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,P2);g.stroke()};
const petals=(g,x,y,n,r,pr,c,a0=0,el=1)=>{g.fillStyle=c;for(let i=0;i<n;i++){const a=a0+i/n*P2;g.beginPath();g.ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r,pr*el,pr,a,0,P2);g.fill()}};
// 筒
const dot=(g,x,y,r,c)=>{disc(g,x,y,r,c);ring(g,x,y,r*.72,r*.12,'#fff');disc(g,x,y,r*.42,'#fff');disc(g,x,y,r*.25,c)};
const one=g=>{disc(g,60,80,46,G);ring(g,60,80,39.5,2.6,'#fff');petals(g,60,80,16,32,4,'#fff',0,1.25);disc(g,60,80,25.5,'#fff');disc(g,60,80,22.5,R);petals(g,60,80,8,13.5,4.3,'#fff',0,1.35);disc(g,60,80,7,'#fff');disc(g,60,80,4.6,B)};
const DOT={2:[[60,42,G],[60,118,B],24],3:[[30,34,B],[60,80,R],[90,126,G],19.5],4:[[35,44,B],[85,44,G],[35,116,G],[85,116,B],21],5:[[30,34,B],[90,34,G],[60,80,R],[30,126,G],[90,126,B],18.5],
  6:[[36,32,G],[84,32,G],[36,84,R],[84,84,R],[36,127,R],[84,127,R],18.5],7:[[25,26,G],[60,38,G],[95,50,G],[36,92,R],[84,92,R],[36,131,R],[84,131,R],16.5],8:[24,61.5,99,136].flatMap(y=>[[37,y,B],[83,y,B]]).concat(17),9:[[30,G],[80,R],[130,B]].flatMap(([y,c])=>[24,60,96].map(x=>[x,y,c])).concat(15.6)};
// 條：兩節竹子
const stick=(g,x,y,l,c,a=0,w=13)=>{g.save();g.translate(x,y);g.rotate(a);const h=l/2,q=w/2;g.fillStyle=c;for(const s of[-1,1]){g.beginPath();g.moveTo(-q*.72,0);g.quadraticCurveTo(-q*1.02,s*h*.5,-q*.78,s*(h-3));g.lineTo(q*.78,s*(h-3));g.quadraticCurveTo(q*1.02,s*h*.5,q*.72,0);g.fill()}
  for(const s of[-1,0,1]){g.beginPath();g.ellipse(0,s*(h-2.6),q*1.16,2.9,0,0,P2);g.fill()}g.strokeStyle='#fff';g.lineWidth=2;g.lineCap='round';for(const s of[-1,1]){g.beginPath();g.moveTo(0,s*6.2);g.lineTo(0,s*(h-7.6));g.stroke()}g.restore()};
const bird=g=>{g.lineCap='round';g.lineJoin='round';
  // 尾羽
  for(const[x,y,c]of[[95,146,G],[78,150,B],[60,147,G],[106,128,B]]){g.strokeStyle=c;g.lineWidth=5;g.beginPath();g.moveTo(66,88);g.quadraticCurveTo(82,112,x,y-8);g.stroke();disc(g,x,y-7,8.4,c);disc(g,x,y-7,4.8,'#fff');disc(g,x,y-7,2.9,R)}
  // 身體、脖子、頭
  g.fillStyle=G;g.beginPath();g.moveTo(33,38);g.bezierCurveTo(50,24,62,44,60,58);g.bezierCurveTo(88,62,92,92,74,106);g.bezierCurveTo(52,114,26,98,27,74);g.bezierCurveTo(27,62,38,56,35,46);g.closePath();g.fill();disc(g,39,36,14,R);
  g.fillStyle=Y;g.beginPath();g.moveTo(27,31);g.lineTo(10,38);g.lineTo(27,42);g.fill();disc(g,36,34,4.4,'#fff');disc(g,35.4,34,2.5,K);
  g.strokeStyle=R;g.lineWidth=3.6;for(const[x,y]of[[36,10],[46,9],[55,14]]){g.beginPath();g.moveTo(42,24);g.lineTo(x,y);g.stroke();disc(g,x,y,3.2,R)}
  // 翅膀
  g.fillStyle=B;g.beginPath();g.moveTo(44,70);g.bezierCurveTo(62,60,86,72,90,98);g.bezierCurveTo(70,102,48,96,44,70);g.fill();g.strokeStyle='#fff';g.lineWidth=2.6;for(const[a,b,c,d]of[[54,74,80,92],[51,82,70,96]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+c)/2+4,(b+d)/2-5,c,d);g.stroke()}
  g.strokeStyle=R;g.lineWidth=3.6;for(const x of[42,53]){g.beginPath();g.moveTo(x,103);g.lineTo(x-2,124);g.moveTo(x-9,127);g.lineTo(x-2,122);g.lineTo(x+6,127);g.stroke()}};
const ST={2:[[60,44,58,G],[60,116,58,B]],3:[[60,44,58,G],[32,116,58,G],[88,116,58,G]],4:[[34,44,58,G],[86,44,58,B],[34,116,58,B],[86,116,58,G]],5:[[28,44,58,G],[92,44,58,G],[60,80,62,R],[28,116,58,G],[92,116,58,G]],6:[[28,44,58,G],[60,44,58,G],[92,44,58,G],[28,116,58,B],[60,116,58,B],[92,116,58,B]],
  7:[[60,30,40,R],[28,80,44,G],[60,80,44,B],[92,80,44,G],[28,130,44,G],[60,130,44,B],[92,130,44,G]],9:[30,80,130].flatMap(y=>[[26,y,44,G],[60,y,44,R],[94,y,44,B]])};
const eight=g=>{for(const s of[1,-1]){const y=80-s*37,c=s>0?G:B;stick(g,22,y,58,c);stick(g,98,y,58,c);stick(g,48.5,y+s*2,55,c,-s*.42);stick(g,71.5,y+s*2,55,c,s*.42)}};
// 花：角落號碼＋字＋圖
const leaf=(g,x,y,a,l,w,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.45,-w,l,0);g.quadraticCurveTo(l*.45,w,0,0);g.fill();g.restore()};
const bloom=(g,x,y,r,c,n=5,a=-Math.PI/2)=>{petals(g,x,y,n,r*.6,r*.46,c,a,1.05);disc(g,x,y,r*.3,Y)};
const twig=(g,p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(p[2],p[3],p[4],p[5]);g.stroke()};
const FL=[
  g=>{twig(g,[16,146,52,128,98,88],5,'#6b3d22');twig(g,[56,125,70,134,92,134],4,'#6b3d22');for(const[x,y,r]of[[46,112,17],[80,92,19],[88,134,13]])bloom(g,x,y,r,'#e2557a');leaf(g,30,140,-1.9,20,7,G);leaf(g,66,124,.9,18,6,G)},
  g=>{g.fillStyle=G;g.beginPath();g.ellipse(60,138,44,11,0,0,P2);g.fill();twig(g,[60,136,58,122,60,112],5,G);for(const[a,l,w]of[[-.35,40,15],[-2.79,40,15],[-.85,44,16],[-2.29,44,16],[-1.571,46,17]])leaf(g,60,122,a,l,w,a===-1.571?'#e2557a':'#c93a63');disc(g,60,118,4,Y)},
  g=>{twig(g,[60,150,62,132,60,112],5,'#6b3d22');for(const[a,l,w]of[[-1.571,46,13],[-.75,42,12],[-2.39,42,12],[0,34,10],[3.14,34,10]])leaf(g,60,118,a,l,w,R);g.strokeStyle='#fff';g.lineWidth=2;for(const[a,l]of[[-1.571,32],[-.75,28],[-2.39,28],[0,22],[3.14,22]]){g.beginPath();g.moveTo(60,118);g.lineTo(60+Math.cos(a)*l,118+Math.sin(a)*l);g.stroke()}},
  g=>{g.strokeStyle=B;g.lineCap='round';for(let i=0;i<6;i++){g.save();g.translate(60,108);g.rotate(i*Math.PI/3);g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(0,-40);g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(-10,-34);g.lineTo(0,-24);g.lineTo(10,-34);g.moveTo(-7,-20);g.lineTo(0,-13);g.lineTo(7,-20);g.stroke();g.restore()}},
  g=>{twig(g,[26,150,34,112,94,84],6,'#4a2b1a');twig(g,[46,118,40,98,26,92],4,'#4a2b1a');twig(g,[56,106,82,118,96,124],4,'#4a2b1a');for(const[x,y,r]of[[60,104,16],[90,84,15],[28,92,12],[94,126,13]])bloom(g,x,y,r,R)},
  g=>{for(const[x1,y1,x2,y2]of[[24,112,12,126],[38,90,20,84],[76,86,100,84],[88,110,108,130]])twig(g,[60,150,x1,y1,x2,y2],5.5,G);twig(g,[60,150,54,116,62,96],3.6,G);for(const[a,l]of[[-1.571,24],[-.45,24],[-2.69,24],[.7,18],[2.44,18]])leaf(g,62,96,a,l,7.5,'#7a3fa0');disc(g,62,97,4.2,Y)},
  g=>{for(const[x,w,y0]of[[46,11,76],[74,9,88]]){for(let y=y0;y<148;y+=24){g.fillStyle=G;g.beginPath();g.roundRect(x-w/2,y,w,22,3);g.fill()}}for(const[x,y,a,l]of[[50,96,-.5,30],[50,98,.25,28],[42,92,-2.5,26],[78,112,-.35,28],[78,114,.45,26],[70,108,2.7,20],[42,122,2.5,24]])leaf(g,x,y,a,l,6,'#12915c')},
  g=>{twig(g,[60,150,58,138,60,120],5,G);leaf(g,60,142,-.3,32,9,G);leaf(g,60,144,-2.85,32,9,G);petals(g,60,102,16,22,9,Y,0,1.7);petals(g,60,102,12,13,6.5,'#f2b93a',.2,1.6);disc(g,60,102,7.5,R)}];
// 在 120×160 的格子裡畫第 k 種牌
export function face(g,k){
  if(k<9){txt(g,CH[k],60,44,62,K);txt(g,'萬',60,112,70,R)}
  else if(k<18){const n=k-8;if(n===1)one(g);else{const L=DOT[n],r=L[L.length-1];L.slice(0,-1).forEach(([x,y,c])=>dot(g,x,y,r,c))}}
  else if(k<27){const n=k-17;if(n===1)bird(g);else if(n===8)eight(g);else ST[n].forEach(a=>stick(g,...a))}
  else if(k<31)txt(g,CH[10+k-27],60,80,96,K);else if(k===31)txt(g,'中',60,80,100,R);else if(k===32)txt(g,'發',60,80,96,G);
  else if(k===33){g.strokeStyle=B;g.lineWidth=7;g.beginPath();g.roundRect(20,22,80,116,8);g.stroke();g.lineWidth=2.4;g.beginPath();g.roundRect(30,32,60,96,4);g.stroke()}
  else{const i=k-34,c=i<4?R:B;FL[i](g);txt(g,CH[16+i],82,38,42,c);txt(g,String(i%4+1),30,34,36,c)}}
let atlas;
// 先等字型載入（最多 2.5 秒），再畫一次就好
export async function tileAtlas(){if(atlas)return atlas;try{await Promise.race([document.fonts.load(`900 60px "Noto Serif TC"`,CH+'1234'),new Promise(r=>setTimeout(r,2500))])}catch{}
  const c=document.createElement('canvas');c.width=CW*COLS;c.height=CHH*ROWS;const g=c.getContext('2d');for(let k=0;k<42;k++){g.save();g.translate(k%COLS*CW,(k/COLS|0)*CHH);g.beginPath();g.rect(0,0,CW,CHH);g.clip();g.translate(CW*.04,CHH*.04);g.scale(CW*.92/120,CHH*.92/160);face(g,k);g.restore()}
  const url=await new Promise(r=>c.toBlob(b=>r(URL.createObjectURL(b))));document.documentElement.style.setProperty('--tiles',`url(${url})`);return atlas={canvas:c,url}}
// 一張 DOM 牌。k=-1 是牌背
export function tileEl(k,tag='i'){const e=document.createElement(tag);e.className='t'+(k<0?' back':'');if(k>=0){e.style.setProperty('--x',k%COLS);e.style.setProperty('--y',k/COLS|0);e.setAttribute('aria-label',kName(k));if(tag==='i')e.setAttribute('role','img')}if(tag==='button')e.type='button';return e}
