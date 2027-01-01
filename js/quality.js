// 自動畫質：太慢時先試著降一次，確認「真的有變順」才留著，沒用就還原。
// 省電模式和網頁內嵌會把畫面鎖在 30 格，這種時候降解析度只會變糊、不會變順。
//   k：解析度倍率，s：邊緣平滑取樣數，fx：接縫陰影、景深等效果（2 全開、1 省一點、0 關）
export const LV=[{k:1,s:4,fx:2},{k:1,s:4,fx:1},{k:.86,s:2,fx:1},{k:.72,s:2,fx:0},{k:.6,s:2,fx:0}];
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
export class Quality{
  constructor(set){this.set=set;this.i=0;this.best=0;this.a=[];this.T=0;this.skip=40;this.base=0;this.lock=0;this.ok=0;this.up=0}
  go(i,skip=14){this.i=i;this.a.length=0;this.T=0;this.skip=skip;this.set(LV[i],i)}
  // ms：這一格花了多久。回傳目前等級
  tick(ms){if(ms>600){this.skip=Math.max(this.skip,4);return this.i}if(this.skip>0){this.skip--;return this.i}this.a.push(ms);this.T+=ms;if(this.a.length<48&&(this.T<2500||this.a.length<9))return this.i;const m=med(this.a);this.a.length=0;this.T=0;
    if(this.tr){const{m:m0,i}=this.tr;this.tr=null;
      if(m<m0*.88){this.ok=0;return this.i} // 有變順，留著
      this.lock=m0;this.ok=0;this.go(i);return this.i} // 沒差，還原
    if(this.pr){const p=this.pr;this.pr=null;if(m>Math.max(19.5,p.m*1.15)){this.up=9;this.go(p.i)}return this.i} // 試著調回來，不行就退回
    if(m>20.5&&m>this.lock*1.25){if(this.i<LV.length-1){this.tr={m,i:this.i};this.go(Math.min(LV.length-1,this.i+(this.i?1:2)))}return this.i}
    if(m<=this.lock*.8)this.lock=0;
    if(m<17.8&&this.i>0){if(++this.ok>=6&&this.up<2){this.ok=0;this.up++;this.pr={m,i:this.i};this.go(this.i-1)}}else this.ok=0;return this.i}
}
