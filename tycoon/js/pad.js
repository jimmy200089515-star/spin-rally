// 手機端：個人控制器。輪到你就震動、搖手機擲骰子；別人的回合看棋盤和各家的錢
import{el,btn,tk,applyEv,evText,askView,deed,cardList,miniMap,cellCol,money}from'./ui.js';
import{worth,owned,rank}from'./engine.js';
import{CELLS,GROUPS,MEMBERS,TOKENS,LEVELS,LENGTHS}from'./data.js';
import{Pad}from'../../common/link.js';
import{padForm,base,wake}from'../../common/pair.js';
import{Snd}from'./sound.js';
import{Shake}from'./shake.js';
document.documentElement.classList.add('padm');document.getElementById('cv').remove();
const $=document.getElementById('app'),snd=new Snd(),pad=new Pad({game:'ty'});snd.bgm=false;wake();
const vib=p=>{try{navigator.vibrate?.(p)}catch{}};
let D=null,V=null,me=-1,tab='map',sel=null,left=0,total=0,sent=false,lastId=null,line='',dice=null;
const game=el('main','pg'),lob=el('main','lob');game.hidden=lob.hidden=true;
const head=el('header','me'),stage=el('section','stage'),tabs=el('nav','tabs'),body=el('section','pb'),bar=el('i','bar');game.append(head,stage,tabs,body);
const form=padForm(pad,{title:'旋風大亨',needMotion:true,lines:['輪到你就搖手機擲骰子','買地、蓋房子、用卡片都在手機上按','看不到螢幕也能玩，手機上有棋盤'],go:'加入',onLive:()=>{shake.listen();if(!D)lob.hidden=false},onLost:()=>shake.arm(false),onBack:()=>{location.href=base()}});
$.append(form,lob,game);
const shake=new Shake({onShake:v=>{const n=performance.now();if(n-(shake.l||0)>60){shake.l=n;pad.fast(new Float32Array([1,v]));vib(14);if(Math.random()<.6)snd.die(.5);stage.style.setProperty('--sh',v.toFixed(2))}},onThrow:()=>{vib(60);send({a:'roll'})}});
function send(A){if(sent||!V?.S.ask)return;sent=true;total=0;shake.arm(false);snd.tap();pad.send({k:'act',id:V.S.ask.id,A});stage.classList.add('sent');clearTimeout(send.t);send.t=setTimeout(()=>{if(sent){sent=false;stage.classList.remove('sent');draw()}},3000)}
pad.on('msg',m=>{if(m.k==='lobby'){D=V=null;me=m.me;game.hidden=true;lobby(m)}else if(m.k==='s'){V=m;D=JSON.parse(JSON.stringify(m.S));me=m.me;if(m.log?.length)line=m.log.at(-1);left=m.left;total=m.wait;sent=false;lob.hidden=true;game.hidden=false;draw();const q=m.S.ask;if(q&&q.p===me&&!m.away&&q.id!==lastId){lastId=q.id;vib(q.k==='roll'?[90,60,90]:70);snd.turn()}}
  else if(m.k==='e'&&D){const e=m.e,t=evText(D,e);applyEv(D,e);if(t)line=t;if(e.k==='roll')dice=e.d;if(e.k==='turn')dice=null;V.S={...V.S,ask:null};sent=false;shake.arm(false);if(e.k==='pay'){if(e.b===me){vib(30);snd.coin(e.n)}else if(e.a===me)snd.pay(e.n)}if(e.k==='move'||e.k==='fly')sel=null;draw()}});
// ── 等開始
function lobby(m){lob.hidden=!form.hidden;lob.replaceChildren(el('h1','','連上了'),el('p','lead',`你是${TOKENS[me].n}。等大家都好了就按開始`),el('div','seats',...m.rows.map((r,i)=>el('div','seat '+(r.c==='off'?'off':r.c),tk(i),el('span','row-t',el('b','',r.n),el('small','',i===me?'你':{pad:'手機',here:'螢幕上玩',ai:'電腦',off:'不玩'}[r.c]))))),el('div','seg',...LENGTHS.map((o,i)=>btn(m.len===i?'on':'',()=>pad.send({k:'len',v:i}),el('b','',o.n),el('small','',o.d)))),btn('go',()=>pad.send({k:'go'}),'開始'))}
// ── 遊戲中
function draw(){if(!D)return;const P=D.P[me],o=rank(D),play=!!P;game.style.setProperty('--c',play?TOKENS[me].c:'#143a40');game.classList.toggle('dk',me===1);
  head.replaceChildren(...(play?[tk(me,'big'),el('div','row-t',el('span','pn',P.n),el('b','pm',money(P.c))),el('div','me-r',el('span','',P.bust?'出局':`第 ${o.indexOf(me)+1} 名`),el('span','',`總資產 ${money(worth(D,me))}`),el('span','',V.rounds?`${D.r}／${V.rounds} 回合`:`第 ${D.r} 回合`))]:[el('div','row-t',el('b','','這一局沒有你的位子')),el('div','me-r',el('span','',V.rounds?`${D.r}／${V.rounds} 回合`:`第 ${D.r} 回合`))]));
  drawStage();drawTabs();drawBody()}
function drawStage(){const q=V.S.ask,mine=q&&q.p===me;stage.className='stage';const over=D.over;
  if(over){stage.classList.add('end');stage.replaceChildren(el('h2','',over[0]===me?'你贏了':D.P[over[0]].n+'贏了'),el('ol','rank',...over.map((i,k)=>el('li','',el('b','rk',k+1),tk(i),el('span','row-t',D.P[i].n),el('b','',D.P[i].bust?'出局':money(worth(D,i)))))),btn('go',()=>pad.send({k:'again'}),'再玩一局'));shake.arm(false);return}
  if(D.P[me]&&V.away&&!D.P[me].bust){stage.replaceChildren(el('h2','','電腦正在幫你玩'),btn('go',()=>pad.send({k:'away',v:0}),'換我自己玩'));shake.arm(false);return}
  if(mine){stage.classList.add('mine');const v=askView(V.S,q,send,{shake:pad.motionOK!==false});if(q.k==='roll'){v.prepend(el('div','shk',tk(me),el('b','',q.again?'同點！再搖一次':'搖一搖')));v.querySelector('h2').remove();v.querySelector('.ask-s')?.remove();v.firstChild.after(el('p','ask-s',pad.motionOK===false&&!shake.seen?'這台讀不到搖動，點按鈕擲骰子':'用力來回搖，骰子就會擲出去'))}bar.style.transform=`scaleX(${total?left/total:0})`;stage.replaceChildren(v,bar);shake.arm(q.k==='roll')}
  else{shake.arm(false);const c=D.t,w=D.P[c];const L=el('div','watch',tk(c),el('div','row-t',el('small','',c===me?'你的回合':`輪到${w.n}`),el('b','',!line||line.startsWith('輪到')?`在${CELLS[w.pos].n}`:line)));if(dice)L.append(el('div','dc',...dice.filter(Boolean).map(n=>el('i','d'+n,...Array.from({length:n},()=>el('u'))))));stage.replaceChildren(L)}}
const TABS=[['map','棋盤'],['mine','我的地'],['cards','卡片'],['all','大家']];
function drawTabs(){const P=D.P[me];tabs.replaceChildren(...TABS.filter(t=>P||['map','all'].includes(t[0])).map(([k,n])=>{const c=k==='mine'?owned(D,me).length:k==='cards'?P.cards.length:0,b=btn(tab===k?'on':'',()=>{tab=k;drawTabs();drawBody()},n+(c?` ${c}`:''));b.setAttribute('aria-pressed',tab===k);return b}))}
const map=miniMap(c=>{sel=sel===c?null:c;drawBody()});
function drawBody(){const P=D.P[me];if(tab==='map'){const c=sel??(D.P[me]&&!D.P[me].bust?D.P[me].pos:D.P[D.t].pos);map.show(D,c);if(body.firstChild!==map)body.replaceChildren(map);while(map.nextSibling)map.nextSibling.remove();body.append(sel==null&&D.P[me]?el('p','dim here',`你在${CELLS[c].n}。點格子看過路費`):'',deed(D,c));return}
  if(tab==='mine'){const L=owned(D,me);const g=[];GROUPS.forEach((G,i)=>{const m=MEMBERS[i],h=m.filter(c=>L.includes(c));if(!h.length)return;const d=el('div','gp',el('p','gp-h',el('b','',G.n),el('span','',h.length===m.length?'湊齊，加倍':`${h.length}／${m.length}`)));d.style.borderColor=G.c;for(const c of m){const X=D.L[c],mi=X?.o===me;d.append(el('p',mi?'':'no',el('span','',CELLS[c].n),el('span','',mi?X.m?'抵押中':LEVELS[X.l]:X?D.P[X.o].n+'的':'沒人買')))}g.push(d)});const r=L.filter(c=>CELLS[c].t==='rail');if(r.length){const d=el('div','gp',el('p','gp-h',el('b','','車站'),el('span','',`${r.length}／4`)),...r.map(c=>el('p','',el('span','',CELLS[c].n),el('span','',D.L[c].m?'抵押中':''))));d.style.borderColor='#2b5b66';g.push(d)}body.replaceChildren(...(g.length?g:[el('p','dim','還沒有地。走到沒人的地就能買')]));return}
  if(tab==='cards'){const q=V.S.ask,live=q&&q.p===me&&q.k==='roll';body.replaceChildren(cardList(live?V.S:D,me,send,!!live),live||!P.cards.length?'':el('p','dim','輪到你、擲骰子之前可以用'));return}
  const o=rank(D);body.replaceChildren(el('ol','rank',...o.map((i,k)=>{const e=el('li',D.P[i].bust?'bust':'',el('b','rk',k+1),tk(i),el('span','row-t',el('b','',D.P[i].n+(i===me?'（你）':V.ctl?.[i]==='ai'?'（電腦）':'')),el('small','',D.P[i].bust?'出局':`現金 ${money(D.P[i].c)}・${owned(D,i).length} 地・${D.P[i].cards.length} 卡`)),el('b','',D.P[i].bust?'':money(worth(D,i))));return e})),P&&!P.bust&&!D.over?btn('ghost',()=>pad.send({k:'away',v:1}),'讓電腦幫我玩'):'')}
setInterval(()=>{if(!total||sent||pad.live===false)return;left=Math.max(0,left-.2);bar.style.transform=`scaleX(${left/total})`},200);
globalThis.__pad={pad,shake,send,get D(){return D},get V(){return V}};
