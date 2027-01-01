// 小圖示：卡片、全場事件、角色的臉。32×32，單色的用 currentColor
const svg=s=>{const t=document.createElement('template');t.innerHTML=s;return t.content.firstChild};
const P={
  // 卡片
  dice:'<rect x="5" y="5" width="22" height="22" rx="5"/><g fill="var(--bk,#fff)"><circle cx="11" cy="11" r="2.300"/><circle cx="21" cy="21" r="2.300"/><circle cx="16" cy="16" r="2.300"/><circle cx="21" cy="11" r="2.300"/><circle cx="11" cy="21" r="2.300"/></g>',
  block:'<path d="M3 10h26v9H3z"/><path d="M6 19h3v8H6zM23 19h3v8h-3zM6 6h3v4H6zM23 6h3v4h-3z"/><path fill="var(--bk,#fff)" d="M8 10h5l-5 9H3v-.5zM18 10h5l-5 9h-5zM28 10h1v6l-2 3h-4z"/>',
  pass:'<path d="M3 9h26v5a2.500 2.500 0 0 0 0 5v5H3v-5a2.500 2.500 0 0 0 0-5z"/><path fill="none" stroke="var(--bk,#fff)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M10 16.500l4 4 8-8"/>',
  buyout:'<path d="M4 15 16 5l12 10v13H4z"/><path fill="var(--bk,#fff)" d="M17.300 12h-2.600v1.600c-2 .4-3.200 1.600-3.200 3.200 0 4 6.200 2.400 6.200 4.200 0 1.600-4.200 1.300-5.600.1l-.8 2.100c.9.6 2.100.9 3.400 1V26h2.600v-1.800c2-.4 3.300-1.600 3.300-3.300 0-4.100-6.200-2.500-6.200-4.200 0-1.300 3.200-1.300 5-.3l.8-2c-.8-.5-1.800-.8-2.900-.9z"/>',
  dig:'<path d="M2 20h14v5H2z"/><circle cx="5" cy="26.500" r="2.500"/><circle cx="13" cy="26.500" r="2.500"/><path d="M5 11h8l2 9H5z"/><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M13 14 21 5l6 8"/><path d="M23 13h8l-1 7c-3 1-6 0-8-3z"/><path fill="var(--bk,#fff)" d="M7 13h4.500l1 4H7z"/>',
  boost:'<circle cx="9" cy="10" r="4"/><circle cx="23" cy="10" r="4"/><circle cx="16" cy="13" r="4.600"/><path d="M2 26c0-7 3-10 7-10 2 0 3 .5 4 1.500-3 2-4 5-4 8.500zM30 26c0-7-3-10-7-10-2 0-3 .5-4 1.500 3 2 4 5 4 8.500zM9.500 28c0-6 2.500-9 6.500-9s6.500 3 6.500 9z"/>',
  swap:'<path fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round" d="M5 11h20l-5-5M27 21H7l5 5"/>',
  treat:'<path d="M5 12h22l-2 16H7z"/><path fill="none" stroke="currentColor" stroke-width="2.600" d="M10 12c0-9 12-9 12 0"/><path fill="var(--bk,#fff)" d="M16 24.500c-4-2.700-5-4.300-5-6 0-2.700 3.700-3 5-.6 1.300-2.400 5-2.100 5 .6 0 1.700-1 3.300-5 6z"/>',
  up:'<path d="M3 28V17l8-6 8 6v11z"/><path fill="var(--bk,#fff)" d="M9 21h4v7H9z"/><path d="M25 27V13h-4l6-9 5 9h-4v14z"/>',
  shield:'<path d="M16 3l11 4v8c0 7-5 11-11 14C10 26 5 22 5 15V7z"/><path fill="none" stroke="var(--bk,#fff)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M11 16l4 4 7-8"/>',
  audit:'<path d="M5 3h15v10a8 8 0 0 0-4 14H5z"/><path fill="var(--bk,#fff)" d="M8 8h9v2H8zM8 13h7v2H8zM8 18h4v2H8z"/><circle cx="21" cy="20" r="5.500" fill="none" stroke="currentColor" stroke-width="3"/><path stroke="currentColor" stroke-width="3.400" stroke-linecap="round" d="M25 24l4 4.500"/>',
  stuck:'<path d="M4 17l3-7h13l4 7h3v7H3v-7z"/><circle cx="9" cy="25" r="3"/><circle cx="21" cy="25" r="3"/><path fill="var(--bk,#fff)" d="M9 12h4v4H7.500zM15 12h4l2 4h-6z"/><path d="M23 2h7v9h-3l-2 3-1-3h-1z"/><path fill="var(--bk,#fff)" d="M25.800 4h1.600v3.300h-1.600zM25.800 8h1.600v1.500h-1.600z"/>',
  bus:'<path d="M5 5h22v19H5z"/><path fill="var(--bk,#fff)" d="M8 9h16v7H8z"/><path d="M7 24h5v4H7zM20 24h5v4h-5z"/><circle cx="10" cy="20" r="1.600" fill="var(--bk,#fff)"/><circle cx="22" cy="20" r="1.600" fill="var(--bk,#fff)"/>',
  steal:'<rect x="4" y="6" width="14" height="19" rx="2.500" transform="rotate(-10 11 15)"/><path d="M15 19c3-3 6-4 9-2l5 3v9h-9c-4 0-5-2-8-4l1.500-2.500 4.500 1.500z" stroke="var(--bk,#fff)" stroke-width="1.600"/>',
  sale:'<path d="M3 15 15 3h13v13L16 28z"/><circle cx="23" cy="8.500" r="2.400" fill="var(--bk,#fff)"/><path stroke="var(--bk,#fff)" stroke-width="2.400" stroke-linecap="round" d="M11 19l8-6"/><circle cx="12.500" cy="14" r="2" fill="var(--bk,#fff)"/><circle cx="17.500" cy="19" r="2" fill="var(--bk,#fff)"/>',
  sky:'<path d="M8 18a6 6 0 0 1 1-12 8 8 0 0 1 15 2 5 5 0 0 1 0 10z"/><path d="M17 15h-5l-3 8h4l-2 7 8-10h-4z" stroke="var(--bk,#fff)" stroke-width="1.400"/>',
  even:'<path d="M15 4h2v22h6v3H9v-3h6z"/><path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" d="M5 9h22"/><path d="M1.500 18 6 9l4.500 9c0 4-9 4-9 0zM21.500 18 26 9l4.500 9c0 4-9 4-9 0z"/>',
  // 全場事件
  rain:'<path fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" d="M16 12a4 4 0 1 1-4 4c0-6 4-10 11-10M16 20a4 4 0 1 1 4-4c0 6-4 10-11 10"/>',
  fest:'<ellipse cx="16" cy="16" rx="10" ry="8.500"/><path d="M12 5h8v3h-8zM12 24h8v3h-8zM15 27h2v4h-2z"/><path fill="none" stroke="var(--bk,#fff)" stroke-width="1.600" d="M16 8v16M11.500 8.600c-2 4-2 11 0 15M20.500 8.600c2 4 2 11 0 15"/>',
  trip:'<path d="M5 10h22v16H5z"/><path fill="none" stroke="currentColor" stroke-width="2.600" d="M12 10V6h8v4"/><path fill="var(--bk,#fff)" d="M9 10h2v16H9zM21 10h2v16h-2z"/>',
  dark:'<path d="M10 20a9 9 0 1 1 12 0l-1 4H11zM12 25.500h8v3h-8z"/><path stroke="var(--bk,#fff)" stroke-width="2.600" stroke-linecap="round" d="M12 9l8 8M20 9l-8 8"/>',
  star:'<path d="M20 4l2.300 6 6.400.4-5 4 1.700 6.200-5.400-3.500-5.300 3.500 1.600-6.200-5-4 6.500-.4z"/><path stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="M11 18 3 27M15 22l-5 6M8 14l-5 5"/>',
  // 其他
  hammer:'<path d="M5 9 14 3l9 7-4 4-3-1-3 4-5-4 1-3z"/><path stroke="currentColor" stroke-width="4" stroke-linecap="round" d="M14 14l12 14"/>',
  deal:'<path d="M2 9h6l8 3 8-3h6v11h-4l-8 7c-2 1-3 0-4-1l-8-6H2z"/><path fill="none" stroke="var(--bk,#fff)" stroke-width="1.800" stroke-linecap="round" d="M16 12l-4 4c2 2 4 1 6-1l6 5"/>',
  stock:'<path fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" d="M4 23l7-8 6 5L27 8M19 8h8v8"/>',
  card:'<rect x="9" y="4" width="16" height="22" rx="3"/><path fill="none" stroke="currentColor" stroke-width="2.400" d="M6 9v17a3 3 0 0 0 3 3h11"/><path fill="var(--bk,#fff)" d="M17 9l1.800 4 4.200.4-3.200 2.800 1 4.200-3.800-2.300-3.800 2.300 1-4.200-3.200-2.800 4.200-.4z"/>',
  ten:'<circle cx="16" cy="18" r="11"/><path d="M13 2h6v4h-6z"/><path stroke="var(--bk,#fff)" stroke-width="2.800" stroke-linecap="round" d="M16 18v-7M16 18l4 3"/>',
  shake:'<rect x="11" y="4" width="10" height="24" rx="2.500"/><path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M7 10v12M25 10v12M3 13v6M29 13v6"/><path fill="var(--bk,#fff)" d="M13 7.500h6v14h-6z"/>',
  coin:'<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="8" fill="none" stroke="var(--bk,#fff)" stroke-width="2"/><path fill="var(--bk,#fff)" d="M14.700 11h2.600v10h-2.600z"/>',
  claw:'<path d="M14.500 2h3v9h-3z"/><path fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" d="M10 26c-5-6-3-13 6-14 9 1 11 8 6 14M16 12v9"/>',
  box:'<path d="M4 11h24v16H4z"/><path d="M2.500 7h27v5h-27z"/><path fill="var(--bk,#fff)" d="M14 7h4v20h-4z"/><path fill="none" stroke="currentColor" stroke-width="2.400" d="M16 7c-7 0-7-6-3-5 2 .5 3 5 3 5s1-4.500 3-5c4-1 4 5-3 5z"/>'};
export const ic=(k,c='')=>{const s=svg(`<svg viewBox="0 0 32 32" class="ic ${c}" aria-hidden="true" fill="currentColor">${P[k]||P.card}</svg>`);return s};
// 卡片底色：移動黃、幫自己綠、整別人紅、遇到才用藍
export const cardCol=k=>({dice:'#e59a00',bus:'#e59a00',swap:'#e59a00',pass:'#1a7fdb',shield:'#1a7fdb',boost:'#0f8f72',up:'#0f8f72',sale:'#0f8f72',treat:'#0f8f72',sky:'#4b2f9e',even:'#4b2f9e'}[k]||'#d93422');
// 六個角色的臉
const SK='#f7cda6',H='#2b2320',face=(x='')=>`<circle cx="24" cy="25" r="13" fill="${SK}"/>${x}<circle cx="19" cy="26" r="1.700" fill="#23383c"/><circle cx="29" cy="26" r="1.700" fill="#23383c"/><ellipse cx="16" cy="30" rx="2.400" ry="1.500" fill="#f2937c" opacity=".8"/><ellipse cx="32" cy="30" rx="2.400" ry="1.500" fill="#f2937c" opacity=".8"/>`,smile='<path d="M20 31c2 2.600 6 2.600 8 0" fill="none" stroke="#23383c" stroke-width="1.800" stroke-linecap="round"/>';
const F=[
  // 包租婆：髮捲、紅唇、眼鏡
  ['#e0588c',`<path d="M10 48c1-8 7-11 14-11s13 3 14 11z" fill="#8b2f6b"/>${face(`<path d="M10 24c0-11 6-15 14-15s14 4 14 15c-3-5-6-7-14-7s-11 2-14 7z" fill="${H}"/><g fill="#ffb3cf" stroke="#d9487f" stroke-width="1"><rect x="11" y="9" width="9" height="6.500" rx="3.200"/><rect x="19.500" y="5.500" width="9" height="6.500" rx="3.200"/><rect x="28" y="9" width="9" height="6.500" rx="3.200"/></g>`)}<path d="M20.500 31.500c1.500-1.500 2.500-.7 3.500 0 1-.7 2-1.500 3.500 0-1.500 2.600-5.500 2.600-7 0z" fill="#d4213d"/><path d="M14.500 23.500c3-1 6-1 8 0v3c-1 3-7 3-8 0zM25.500 23.500c3-1 6-1 8 0v3c-1 3-7 3-8 0zM22.500 24.500h3" fill="none" stroke="#8b2f6b" stroke-width="1.400"/>`],
  // 工頭：黃色安全帽、鬍子
  ['#f08a1d',`<path d="M10 48c1-8 7-11 14-11s13 3 14 11z" fill="#ff8a1f"/><path d="M19 37h3v11h-3zM26 37h3v11h-3z" fill="#fff6a8"/>${face()}<path d="M9 20c0-9 6-14 15-14s15 5 15 14z" fill="#ffc62e"/><path d="M7 19h34v3.500H7zM21.500 5h5v14h-5z" fill="#f2a800"/><path d="M18 31c2-2.500 10-2.500 12 0-1 1.500-3 1.300-6 .6-3 .7-5 .9-6-.6z" fill="#5a3a26"/>`],
  // 業務：西裝、油頭
  ['#1a7fdb',`<path d="M9 48c1-9 7-11 15-11s14 2 15 11z" fill="#23407c"/><path d="M20 37h8l-4 8z" fill="#fff"/><path d="M23 39h2l1.500 8h-5z" fill="#d93422"/>${face(`<path d="M10.500 23c-1-10 5-15 13-15 9 0 15 5 13.500 15-1-5-3-7-6-8-6 1.500-12 1-15-1-3 2-4.500 5-5.500 9z" fill="${H}"/>`)}${smile}`],
  // 快遞員：鴨舌帽
  ['#0f8f72',`<path d="M10 48c1-8 7-11 14-11s13 3 14 11z" fill="#12a594"/>${face(`<path d="M11 24c-1-4 0-8 2-10h22c2 2 3 6 2 10-2-3-3-4-4-4H15c-1 0-2 1-4 4z" fill="${H}"/>`)}<path d="M11 18c0-8 5-12 13-12s13 4 13 12z" fill="#12a594"/><path d="M10 17.500h28c3 0 5 2 5 4-6-1.500-12-1.500-33-1z" fill="#0b6f63"/><path d="M19 10h10v5H19z" fill="#fff"/>${smile}`],
  // 算命師：頭巾、水晶球
  ['#7a2fb8',`<path d="M10 48c1-8 7-11 14-11s13 3 14 11z" fill="#4b2f9e"/>${face()}<path d="M10 22c-1-11 6-16 14-16s15 5 14 16c-7-5-21-5-28 0z" fill="#7a2fb8"/><path d="M36 15c5 1 7 5 6 9-3 0-5-3-6-9z" fill="#5b1f92"/><circle cx="24" cy="13" r="3" fill="#ffc62e"/>${smile}<circle cx="24" cy="43" r="6" fill="#bfe9ff"/><circle cx="22" cy="41" r="1.800" fill="#fff"/>`],
  // 收藏家：貝雷帽、單片眼鏡
  ['#c26a00',`<path d="M10 48c1-8 7-11 14-11s13 3 14 11z" fill="#6e3b1c"/>${face(`<path d="M10.500 26c-1-5 0-10 3-12h21c3 2 4 7 3 12-1-4-3-6-4-7H14.500c-1 1-3 3-4 7z" fill="#a9683a"/>`)}<path d="M8 15c2-8 10-10 18-9 8 0 13 4 12 9-8 3-22 3-30 0z" fill="#b5301f"/><circle cx="27" cy="5" r="1.800" fill="#b5301f"/><circle cx="29" cy="26" r="4.600" fill="none" stroke="#e5b93a" stroke-width="1.600"/><path d="M32 30l2 8" stroke="#e5b93a" stroke-width="1.200"/>${smile}`]];
export const roleFace=(i,c='')=>{const[b,s]=F[i]||['#8fa3a6','<text x="24" y="33" text-anchor="middle" font-size="26" font-weight="900" fill="#fff">?</text>'];return svg(`<svg viewBox="0 0 48 48" class="rf ${c}" aria-hidden="true"><rect width="48" height="48" fill="${b}"/>${s}</svg>`)};
