// 球場：每一洞的形狀、地形高度、地面種類。純計算，畫面和物理用同一份
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const hs=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*u*(u*(u*6-15)+10),b=v*v*v*(v*(v*6-15)+10);return lerp(lerp(hs(i,j),hs(i+1,j),a),lerp(hs(i,j+1),hs(i+1,j+1),a),b)*2-1};
export const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
// 單位公尺。發球台在 (0,0)，往 -z 打
//  path 球道中線 [x,z,半寬]；green [x,z,半徑x,半徑z,轉角,傾斜x,傾斜z]；bunk 沙坑；lake 水池；sea 海岸線 [z,x] 右邊是海；elev 高度 [z,高]
export const HOLES=[
 {n:'老榕樹',par:4,sky:'coast',path:[[0,-45,11],[3,-130,16],[9,-215,17],[7,-300,14]],pin:[9,-337],green:[7,-335,15,12,.25,.010,.016],bunk:[[-20,-196,8,5.5,.5],[33,-226,8,5,-.4],[-13,-328,5.5,4,.6],[26,-341,5,3.8,-.2]],lake:[],elev:[[0,4],[-120,0],[-250,1],[-335,5]],wind:2.5,tree:'round'},
 {n:'湖心果嶺',par:3,sky:'coast',path:[[0,-22,8],[0,-40,7]],pin:[-4,-143],green:[0,-140,14,12.5,.1,-.012,.012],bunk:[[12.5,-127,4.2,3,.5],[-15,-150,4,3,.2]],lake:[[0,-122,62,70,0]],isle:6,elev:[[0,6],[-60,1],[-140,0],[-220,3]],wind:3.5,tree:'round'},
 {n:'海岸大彎',par:4,sky:'coast',path:[[0,-50,12],[2,-140,17],[14,-205,18],[48,-262,15],[80,-300,13]],pin:[101,-325],green:[98,-322,14.5,12,-.7,.014,.010],bunk:[[-16,-214,8,6,.2],[24,-238,6,4.5,.7],[84,-334,5.5,4,.5],[110,-308,4.5,3.6,-.4]],lake:[],sea:[[40,34],[-60,40],[-130,46],[-190,58],[-240,92],[-290,124],[-340,128],[-420,124]],elev:[[0,10],[-140,7],[-260,6],[-330,8]],wind:5,tree:'palm'},
 {n:'斷崖俯衝',par:3,sky:'coast',path:[[2,-120,9],[2,-138,10]],pin:[5,-171],green:[2,-168,15,13,0,.008,-.018],bunk:[[-15,-158,5.5,4,.4],[18,-162,5,4,-.5],[2,-187,8,3.4,0]],lake:[[-34,-120,18,30,.3]],elev:[[10,30],[-8,30],[-52,10],[-110,1],[-168,2],[-230,12]],wind:3.5,tree:'pine'},
 {n:'雙溪',par:5,sky:'beach',path:[[0,-50,12],[-6,-140,17],[-14,-220,16],[-4,-300,15],[18,-380,15],[22,-430,12]],pin:[20,-466],green:[22,-463,16,12.5,-.2,.012,.014],bunk:[[16,-205,8,5,.5],[-34,-236,7,5,-.3],[4,-402,6,4.5,.3],[39,-455,5.5,4,.6],[5,-470,5,3.8,-.4]],lake:[[30,-262,46,7,.18],[-52,-268,42,7,-.12],[46,-420,16,26,.2]],creek:1,elev:[[0,7],[-130,2.5],[-262,0],[-380,1],[-463,3]],wind:4,tree:'pine'},
 {n:'夕陽湖畔',par:4,sky:'beach',path:[[0,-45,11],[-12,-120,15],[-10,-190,14],[4,-238,10]],pin:[22,-268],green:[19,-266,14,11.5,.5,-.014,.014],bunk:[[-32,-168,7,5,.4],[3,-258,5,3.8,.2],[30,-279,5,3.6,-.3]],lake:[[40,-196,30,62,.12]],elev:[[0,9],[-110,3],[-200,1],[-266,3]],wind:4.5,tree:'palm'}
];
const ell=(x,z,[cx,cz,a,b,r=0])=>{const c=Math.cos(r),s=Math.sin(r),u=x-cx,v=z-cz,p=(u*c+v*s),q=(-u*s+v*c),k0=Math.hypot(p/a,q/b),k1=Math.hypot(p/(a*a),q/(b*b));return k1<1e-9?-Math.min(a,b):k0*(k0-1)/k1};
const poly=(L,z)=>{if(z>=L[0][0])return L[0][1];for(let i=0;i<L.length-1;i++)if(z>=L[i+1][0]){const u=(L[i][0]-z)/(L[i][0]-L[i+1][0]);return lerp(L[i][1],L[i+1][1],u*u*(3-2*u))}return L[L.length-1][1]};
export const SEA=0;
export class Hole{
  constructor(d,i=0){Object.assign(this,d);this.name=d.n;delete this.n;this.i=i;this.seed=i*37.7+5;const X=[0,...d.path.map(p=>p[0]),d.green[0]],far=d.green[1];this.box={x0:Math.min(...X)-62,x1:Math.max(...X)+62,z0:far-46,z1:30};this.wl=d.lake.length?Math.min(...d.lake.map(l=>this.el(l[1])))-.9:-1e3;if(d.sea)this.wl=SEA;
    this.gh=this.el(far)+.9;this.len=Math.round(d.path.reduce((a,p,k,L)=>{const q=k?L[k-1]:[0,0];return a+Math.hypot(p[0]-q[0],p[1]-q[1])},0)+Math.hypot(d.pin[0]-d.path.at(-1)[0],d.pin[1]-d.path.at(-1)[1]));this.trees=this.plant();this.pinY=this.h(...d.pin);this.teeY=this.h(0,0)}
  el(z){return poly(this.elev,z)}
  // 各種邊界的距離：負數在裡面
  dF(x,z){let m=1e9;const P=this.path;for(let i=0;i<P.length-1;i++){const[a,b,w]=P[i],[c,d,v]=P[i+1],u=c-a,t=d-b,k=cl(((x-a)*u+(z-b)*t)/(u*u+t*t)),e=Math.hypot(x-a-u*k,z-b-t*k)-lerp(w,v,k);if(e<m)m=e}return m+noise(x*.07+this.seed,z*.07)*2.2}
  dG(x,z){return ell(x,z,this.green)+noise(x*.11+this.seed,z*.11+9)*.9}
  dB(x,z){let m=1e9;for(const b of this.bunk){const e=ell(x,z,b);if(e<m)m=e}return m<20?Math.max(m+noise(x*.35+this.seed,z*.35)*.55,2-this.dG(x,z)):m}
  dW(x,z){let m=1e9;for(const l of this.lake){const e=ell(x,z,l);if(e<m)m=e}if(this.isle)m=Math.max(m,this.isle-this.dG(x,z));if(this.sea){const c=poly(this.sea,z);m=Math.min(m,(c-x)*.9)}return m<40?m+noise(x*.06+3,z*.06+this.seed)*(this.creek&&m<14?1.2:2.6):m}
  dT(x,z){return Math.max(Math.abs(x)-4.2,Math.abs(z)-5.5)}
  // 發球台到球道起點之間不要隆起來擋住視線
  lane(x,z){if(z<this.path[0][1]-30)return 1;const[ax,az]=this.path[0],k=cl((x*ax+z*az)/(ax*ax+az*az));return lerp(ss(14,52,Math.hypot(x-ax*k,z-az*k)),1,ss(ax&&az?az:az,az-30,z))}
  h(x,z){const f=this.dF(x,z),g=this.dG(x,z),w=this.dW(x,z),t=this.dT(x,z),s=this.seed;const rough=ss(0,34,f);
    let y=this.el(z)+noise(x*.021+s,z*.021)*lerp(.9,3.4,rough)+noise(x*.06+s,z*.06+4)*lerp(.18,.7,rough)+(f>22?(f-22)*.085*(this.sea&&x>0?.1:1)*this.lane(x,z):0);
    if(w<60){const wl=this.wl,hi=this.sea&&x>0?Math.max(y,wl+2.2):Math.max(y,wl+.5);y=w<0?wl-.25-Math.min(3,-w*.34):lerp(wl+.05,hi,ss(0,this.sea?9:13,w))}else y=Math.max(y,this.wl+.6);
    if(g<18){const[cx,cz,,,,tx,tz]=this.green,p=this.gh-(x-cx)*tx*1.6+(z-cz)*-tz*1.6+noise(x*.13+s,z*.13)*.10+noise(x*.055,z*.055+s)*.22;y=lerp(p,y,ss(.5,this.isle?7:17,g))}
    if(t<9)y=lerp(this.el(0)+.35,y,ss(0,9,t));
    const b=this.dB(x,z);if(b<1.6)y+=.16*ss(1.6,.2,b)*ss(-.6,.1,b)-Math.min(.95,1.15*ss(.15,-2.6,b));return y}
  // 遠山用的平滑高度
  hf(x,z){return this.el(z)+noise(x*.021+this.seed,z*.021)*1.5+Math.min(60,Math.max(0,this.dF(x,z)-22)*.085)}
  n(x,z,e=.12){const a=this.h(x+e,z)-this.h(x-e,z),b=this.h(x,z+e)-this.h(x,z-e),l=Math.hypot(a,2*e,b);return[-a/l,2*e/l,-b/l]}
  // 地面種類
  at(x,z){const B=this.box;if(this.dW(x,z)<0)return'water';if(x<B.x0||x>B.x1||z<B.z0||z>B.z1)return'ob';if(this.dB(x,z)<0)return'sand';const g=this.dG(x,z);if(g<0)return'green';if(g<2)return'fringe';if(this.dT(x,z)<0)return'tee';const f=this.dF(x,z);return f<0?'fair':f<15?'rough':'deep'}
  plant(){const r=rng(977+this.i*131),B=this.box,T=[];const[ax,az]=this.path[0],al=ax*ax+az*az,open=(x,z)=>{const k=cl((x*ax+z*az)/al);return Math.hypot(x-ax*k,z-az*k)};const ok=(x,z,m)=>this.dF(x,z)>m&&this.dG(x,z)>10&&this.dW(x,z)>3.5&&this.dB(x,z)>4&&Math.hypot(x,z)>11&&open(x,z)>13;
    for(let k=0;k<5200&&T.length<(this.sea?150:230);k++){const x=lerp(B.x0-46,B.x1+46,r()),z=lerp(B.z0-50,B.z1+34,r()),f=this.dF(x,z);if(!ok(x,z,11))continue;const den=ss(10,46,f)*.85+.10*(noise(x*.03+7,z*.03)>.1);if(r()>den)continue;if(T.some(t=>Math.hypot(t.x-x,t.z-z)<4.2))continue;T.push({x,z,y:0,s:.8+r()*.55,r:r()*6.28,k:r()<.8?0:1})}
    for(const t of T)t.y=this.h(t.x,t.z)-.15;return T}
  // 沿著打球路線的點：0 是發球台、1 是旗桿
  aimPath(t){const P=this.pp||=[[0,0],...this.path.map(p=>[p[0],p[1]]),this.pin],L=this.pl||=P.map((p,i)=>i?Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]):0);let d=t*L.reduce((a,b)=>a+b,0);for(let i=1;i<P.length;i++){if(d<=L[i]||i===P.length-1){const k=Math.min(1,d/(L[i]||1));return[lerp(P[i-1][0],P[i][0],k),lerp(P[i-1][1],P[i][1],k)]}d-=L[i]}}
  // 從 (x,z) 往果嶺的下一個目標點：打得到旗子就直接瞄旗子，不然瞄球道
  aim(x,z,reach){const[px,pz]=this.pin,d=Math.hypot(px-x,pz-z);if(d<=reach*1.04)return[px,pz];let best=null,bs=-1e9;const P=this.path;for(let i=0;i<P.length-1;i++)for(let k=0;k<=1;k+=.1){const a=lerp(P[i][0],P[i+1][0],k),b=lerp(P[i][1],P[i+1][1],k),e=Math.hypot(a-x,b-z);if(e>reach||e<30)continue;if(this.dW(a,b)<9||this.dB(a,b)<5)continue;const s=-Math.hypot(px-a,pz-b);if(s>bs){bs=s;best=[a,b]}}return best||[px,pz]}
}
