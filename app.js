{
const {langs,units,art}=LM,app=document.getElementById("app"),$=(s,e=app)=>e.querySelector(s),$$=(s,e=app)=>[...e.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

// ── 進度：box[句]=[熟練度0-5, 下次複習日]；best[單元]=最高分 ──
const KEY="lang-market-v1",DAY=864e5,GAP=[0,1,2,4,8,16];
let S={box:{},best:{},root:{},note:{},sens:{}},canSave=true;
const clean=o=>Object.fromEntries(["box","best","root","note","sens"].map(k=>[k,o&&typeof o[k]=="object"&&o[k]||{}]));
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{canSave=false}};
const today=()=>{const d=new Date;return Math.floor((d-d.getTimezoneOffset()*6e4)/DAY)};
const mark=(L,x,ok)=>{const k=L.key+x.id,b=S.box[k]?.[0]||0,n=ok?Math.min(5,b+1):0;S.box[k]=[n,today()+GAP[n]];save()};
const known=L=>[...L.items,...(L.words||[])].filter(x=>S.box[L.key+x.id]);
const due=L=>known(L).filter(x=>S.box[L.key+x.id][1]<=today());
const best=(L,u)=>S.best[L.key+u]||0,passed=L=>units.filter((_,i)=>best(L,i)>=80).length;

// ── 發音：每種語言一個音檔包，第一次用到才載入 ──
const packs={},au=new Audio;let url,turn=0;
const toast=t=>{const e=document.getElementById("say");e.textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>e.textContent="",3500)};
const load=f=>packs[f]??=new Promise((ok,no)=>{const s=document.createElement("script");s.src=f;s.onload=ok;s.onerror=()=>{s.remove();delete packs[f];no(Error("load"))};document.head.append(s)});
// 單字表每種語言一檔，用到才載入
const words=L=>L.words?Promise.resolve(L.words):load(`data/words/${L.key}.js`).then(()=>LM.addWords(L));
const hasWords=L=>Object.keys(S.box).some(k=>k.startsWith(L.key+":"));
// 單字音檔：本機與 GitHub 每 100 字一檔；claude.ai 線上版每 500 字併成一檔（tools/bundle_audio.cjs）
const loadW=(k,w,f)=>{const g=`audio/g/${k}-${w/5|0}.js`,[a,b]=location.protocol=="file:"||location.hostname.endsWith("github.io")?[f,g]:[g,f];return load(a).catch(()=>load(b))};
// 沒有現成音檔時，改用瀏覽器內建語音
const voice=(k,t,slow)=>new Promise((ok,no)=>{const g=langs[k].tag,v=self.speechSynthesis?.getVoices().find(v=>v.lang.toLowerCase().replace("_","-").startsWith(g+"-"));if(!v)return no(Error("voice"));
  const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=slow?.6:.9;u.onend=u.onerror=ok;speechSynthesis.speak(u)});
self.speechSynthesis?.getVoices();
async function speak(k,t,slow,male,w){
  const me=++turn;au.pause();self.speechSynthesis?.cancel();
  try{
    if(w=="x"){await voice(k,t,slow);return me==turn}
    const a=w==null?k:`${k}-${w}`,f=w==null?`audio/${k}.js`:`audio/w/${a}.js`;
    if(!LM.audio[a]){const tm=setTimeout(()=>toast("發音載入中…"),400);try{await(w==null?load(f):loadW(k,w,f))}catch(e){if(w==null)throw e}finally{clearTimeout(tm)}toast("")}
    if(me!=turn)return;
    const b=LM.audio[a]?.[(male?"m:":"")+t];
    if(!b){if(w==null)throw Error("missing");await voice(k,t,slow);return me==turn}
    URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt())],{type:"audio/mpeg"}));
    au.src=url;au.playbackRate=slow?.65:1;await au.play();
    await new Promise(r=>{au.onended=au.onpause=au.onerror=r});
  }catch(e){if(e.name!="AbortError"&&me==turn)toast(e.name=="NotAllowedError"?"請按喇叭播放":"這句暫時無法播放")}
  return me==turn;
}
const horn=`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z"/><path d="M16 8c2 2 2 6 0 8M18.5 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const pb=(k,t,m,w)=>`<button class="play" data-k="${k}" data-t="${esc(t)}" ${m?"data-m=1":""} ${w==null?"":`data-w="${w}"`} aria-label="播放發音">${horn}</button>`;
const slow=(k,t,w)=>`<button class="play slow" data-k="${k}" data-t="${esc(t)}" ${w==null?"":`data-w="${w}"`} data-s="1">慢速</button>`;
const T=(L,t,c="t")=>`<div class="${c}" lang="${L.tag}">${esc(t)}</div>`,R=r=>r?`<div class="r">${esc(r)}</div>`:"";
app.addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(b)speak(b.dataset.k,b.dataset.t,b.dataset.s,b.dataset.m,b.dataset.w)});
const li=(L,x,label)=>`<li>${label?`<span class="chip">${label}</span>`:""}${x.i!=null&&!label?`<a class="pc" href="${wh(L,x)}" aria-label="看 ${esc(x.t)} 怎麼記">${ic(wic(L,x))}</a>`:""}<div>${T(L,x.t)}${R(x.r)}<div class="z">${esc(x.zh)}</div>${x.n?`<div class="note">${esc(x.n)}</div>`:""}${x.i!=null&&x.p&&!label?eq(L,x,"sm"):""}</div>${pb(L.key,x.t,0,x.w)}</li>`;
const pic=k=>`<svg viewBox="0 0 100 92" aria-hidden="true">${art[k]}</svg>`;

// ── 首頁 ──
function home(){
  app.innerHTML=`<section class="band hero"><div class="in"><h1>今天想逛哪一攤？</h1><p>不背清單。每種語言先學字根，一張圖、一句話，再看它長出一整串單字。</p>
  <div class="stalls">${Object.values(langs).map(L=>`<a class="stall" style="--c:${L.color}" href="#${L.key}"><div class="awn"></div><div class="shop">${pic(L.key)}<b lang="${L.tag}">${L.hi}</b></div><div class="counter"><span>${L.name}</span><small>${(n=>n?`學會 ${n} 個字根`:"還沒開始")(Object.keys(S.root).filter(k=>k.startsWith(L.key+"~")).length)}</small></div></a>`).join("")}</div></div></section>
  <footer class="band"><div class="in"><h2>學習紀錄</h2><p style="margin-top:8px">紀錄只存在這個瀏覽器。換裝置前，先複製備份碼，再到新裝置貼上還原。${canSave?"":"目前瀏覽器不允許儲存，關閉後紀錄會消失。"}</p>
  <input class="field" id="backup-code" placeholder="在這裡貼上備份碼" aria-label="備份碼"><div class="row"><button class="btn" id="cp">複製備份碼</button><button class="btn" id="rs">還原</button></div>
  <p style="margin-top:22px">發音為電腦合成語音。羅馬拼音是輔助，請以實際聽到的為準。詞源拆解與單字取自 <a href="https://en.wiktionary.org/">Wiktionary</a>（經 kaikki.org 整理，CC BY-SA）、OpenSubtitles 詞頻表（FrequencyWords，CC BY-SA）與開源柬埔寨語詞庫 SBBIC、khmer_segmenter（MIT）；圖片為 Microsoft Fluent Emoji（MIT），部分例句來自 <a href="https://tatoeba.org/">Tatoeba</a>（CC BY 2.0 FR）。句型的範圍與用法參考 <a href="https://jlptsensei.com/">JLPT Sensei</a>、<a href="https://elon.io/">elon.io</a>、<a href="https://www.topikguide.com/">TOPIK Guide</a>、<a href="https://www.edewakaru.com/">絵でわかる日本語</a>、<a href="https://imabi.org/">IMABI</a>、<a href="https://sayhikorean.com/">Say Hi Korean</a>、韓國國立國語院、泰國皇家學院詞典、<a href="https://learningtagalog.com/">Learning Tagalog</a>、密西根州立大學高棉語教材、SEAlang、KBBI、馬來西亞語文局刊物、維基百科與 Wiktionary 等，說明與例句為另外編寫。中文與記憶句由 AI 協助編寫，少數可能不準確。</p></div></footer>`;
  const f=$("#backup-code");
  $("#cp").onclick=async()=>{f.value=btoa(unescape(encodeURIComponent(JSON.stringify(S))));f.select();try{await navigator.clipboard.writeText(f.value);toast("已複製備份碼")}catch{toast("請手動複製框內文字")}};
  $("#rs").onclick=()=>{try{const o=JSON.parse(decodeURIComponent(escape(atob(f.value.trim()))));if(!o.box||!o.best)throw 0;S=clean(o);save();home();side();toast("已還原")}catch{toast("備份碼不正確，紀錄沒有變動")}};
}

// ── 字根資料：data/roots/<語言>.js，用到才載入 ──
const CAT=[["人與身體","person-raising-hand"],["動作","person-running"],["心情與想法","red-heart"],["自然與動物","deciduous-tree"],["食物","steaming-bowl"],["物品與家","house"],["地方與交通","world-map"],["時間與數量","calendar"],["性質與狀態","balance-scale"],["社會與工作","briefcase"],["文法用字","puzzle-piece"],["前後綴","link"]];
const ic=n=>LM.icons?.[n]?`<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">${LM.icons[n]}</svg>`:"";
const learn=L=>L.roots?Promise.resolve():Promise.all([words(L),load(`data/roots/${L.key}.js`),LM.icons||load("data/icons.js")]).then(()=>{
  const D=LM.rootData[L.key],W=L.words;
  W.forEach((x,i)=>{x.i=i;x.rs=[]});
  L.roots=D.roots.trim().split("\n").map((l,i)=>{const p=l.split("|");return{i,t:p[0],han:p[1],r:p[2],zh:p[3],ic:p[4],cat:+p[5]-1,story:p[6],vs:p[7],ws:p[8].split(" ").map(n=>parseInt(n,36))}});
  L.roots.forEach(r=>r.ws.forEach(i=>W[i].rs.push(r.i)));
  D.parts.trim().split("\n").forEach(l=>{const[i,s]=l.split("=");W[parseInt(i,36)].p=s.split("+").map(q=>{const[f,k,z]=q.split(">");return{f,k:k||"",z}})});
  D.icons.trim().split("\n").forEach(l=>{const[n,s]=l.split(" ");s.split(",").forEach(i=>W[parseInt(i,36)].ic=n)});
  D.ex.trim().split("\n").filter(Boolean).forEach(l=>{const[i,t,z]=l.split("|");(W[parseInt(i,36)].ex??=[]).push({t,zh:z,w:"x"})});
});
const rkey=(L,r)=>L.key+"~"+(r.han||r.t),rdone=(L,r)=>S.root[rkey(L,r)],mains=L=>L.roots.filter(r=>r.cat<10),nextRoot=L=>mains(L).find(r=>r.han&&!rdone(L,r))||mains(L).find(r=>!rdone(L,r))||L.roots.find(r=>!rdone(L,r))||L.roots[0];
const rh=(L,r)=>`#${L.key}-r${r.i+1}`,wh=(L,x)=>`#${L.key}-w${x.i+1}`,z1=x=>x.zh.split("、")[0].replace(/（.*?）/g,"")||x.zh;
// 單字的圖：有專圖用專圖，否則借用字根的圖
const wic=(L,x)=>x.ic||L.roots[x.rs.find(i=>L.roots[i].cat<11)]?.ic||"";
const sayW=(L,x)=>pb(L.key,x.t,0,x.w);
const sayR=(L,r)=>{const x=L.words.find(x=>x.t==r.t);return r.cat==11?"":pb(L.key,r.t,0,x?x.w:"x")};

// ── 圖像算式：成分＋成分＝意思 ──
function eq(L,x,big){
  const W=L.words,c=x.p.map(({f,k,z})=>{const n=parseInt(k.slice(1),36),r=k[0]=="r"&&L.roots[n],w=k[0]=="w"&&W[n],ico=r?r.ic:w?wic(L,w):"",m=r?r.zh.split("、")[0]:w?z1(w):z||"";
    if(!m&&!/[^\u3040-\u30ff]/.test(f))return`<span class="kana" lang="${L.tag}">${esc(f)}</span>`;
    const inner=`${ic(ico)}<b lang="${L.tag}">${esc(f)}</b>${r&&r.han&&r.han!=f?`<em>${r.han}</em>`:""}<small>${esc(m)}</small>`;
    return r?`<a class="${r.cat==11?"p":"rt"}" href="${rh(L,r)}">${inner}</a>`:w?`<a class="o" href="${wh(L,w)}">${inner}</a>`:`<span class="o">${inner}</span>`});
  return`<div class="eq ${big||""}">${c.join("<i>+</i>")}<i>=</i><span class="sum">${esc(z1(x))}</span></div>`}

// ── 心智圖：中間字根，外圈單字；小圖是「另一半」 ──
const ro=new ResizeObserver(a=>a.forEach(({target:e})=>{const w=Math.round(e.clientWidth);if(w&&e._w!=w){e._w=w;e._draw(w)}}));
function mind(el,ctr,items){
  el.className="map";el._draw=W=>{
    const two=W>=620,h=72,g=9,A=two?items.filter((_,i)=>i%2):[],B=two?items.filter((_,i)=>!(i%2)):items,cw=two?Math.min(180,W*.24):Math.min(108,W*.3),ch=two?170:150,H=Math.max(Math.max(A.length,B.length)*(h+g),ch+10),cx=two?W/2:cw/2,nw=two?(W-cw)/2-46:W-cw-26;
    let P="",N="";const side=(a,s)=>a.forEach((o,i)=>{const y=(H-a.length*(h+g))/2+i*(h+g)+g/2,x=s>0?W-nw:0,x1=cx+s*cw/2,x2=s>0?x:nw,m=(x1+x2)/2,ym=y+h/2;
      P+=`<path d="M${x1} ${H/2}C${m} ${H/2} ${m} ${ym} ${x2} ${ym}"/>`;N+=`<a class="nd ${o.me?"me":""}" href="${o.href}" style="left:${x}px;top:${y}px;width:${nw}px;height:${h}px">${ic(o.ic)}<span>${o.html}</span></a>`});
    side(B,1);side(A,-1);el.style.height=H+"px";el.innerHTML=`<svg class="ln" aria-hidden="true">${P}</svg>${N}<div class="ctr" style="left:${cx-cw/2}px;top:${(H-ch)/2}px;width:${cw}px;height:${ch}px">${ctr}</div>`};
  el._w=0;ro.observe(el)}
function rootMap(el,L,r,n,me){
  const other=x=>{if(r.han)return"";const q=x.p?.find(q=>q.k&&q.k!="r"+r.i.toString(36));if(!q)return"";const m=parseInt(q.k.slice(1),36);return q.k[0]=="r"?L.roots[m].ic:wic(L,L.words[m])};
  let ws=r.ws;if(me!=null)ws=[me,...ws.filter(i=>i!=me)];
  mind(el,`${ic(r.ic)}<b lang="${L.tag}">${esc(r.t)}</b>${r.han&&r.han!=r.t?`<em>${r.han}</em>`:""}<small>${esc(r.zh)}</small>`,ws.slice(0,n).map(i=>{const x=L.words[i];return{href:wh(L,x),me:i===me,ic:x.ic||other(x),html:`<b lang="${L.tag}">${esc(x.t)}</b>${x.r?`<small>${esc(x.r)}</small>`:""}<small>${esc(x.zh)}</small>`}}))}
const pane=(el,T)=>{el.innerHTML=`<div class="tabs" role="tablist">${T.map((t,i)=>`<button role="tab" data-i="${i}">${t[0]}</button>`).join("")}</div><div class="pane"></div>`;
  const go=i=>{$$(".tabs button",el).forEach((b,j)=>b.setAttribute("aria-selected",i==j));const p=$(".pane",el);p.innerHTML="";keys={};T[i][1](p)};$$(".tabs button",el).forEach(b=>b.onclick=()=>go(+b.dataset.i));go(0);return go};
const noteBox=(p,k,ph)=>{p.innerHTML=`<textarea id="nt" rows="6" aria-label="筆記" placeholder="${ph}"></textarea><p class="note">邊打邊存，存在這台裝置。左邊「筆記」可以一次看完。</p>`;const t=$("#nt");t.value=S.note[k]||"";t.oninput=()=>{if(t.value.trim())S.note[k]=t.value;else delete S.note[k];save()}};

// ── 小測驗：答錯可以再選，第一次就對才算分 ──
function run(el,qs,end){let i=0,right=0;
  const show=()=>{const q=qs[i];if(!q){keys={};el.innerHTML=`<h2>答對 ${right} 題，共 ${qs.length} 題</h2><div class="row" style="margin-top:16px"></div>`;return end($(".row",el),right,qs.length)}
    let first=true,over=false;const os=shuf([q.a,...q.o]);
    el.innerHTML=`<div class="qz"><div class="row"><span class="note">第 ${i+1} 題，共 ${qs.length} 題</span><div class="bar"><i style="width:${i/qs.length*100}%"></i></div></div>${q.h||""}<h2>${q.s}</h2><div class="opts">${os.map((o,j)=>`<button class="opt" data-i="${j}" ${q.lang?`lang="${q.lang}"`:""}>${esc(o)}</button>`).join("")}</div><div class="fb" role="status"></div><button class="btn go nq" disabled>下一題</button></div>`;
    q.say?.();
    const pick=b=>{if(over||!b||b.disabled)return;if(os[b.dataset.i]!=q.a){first=false;b.classList.add("no");b.disabled=true;$(".fb",el).className="fb n";$(".fb",el).textContent="再想想，看圖找線索";return}
      over=true;b.classList.add("ok");$$(".opt",el).forEach(x=>x.disabled=true);if(first)right++;q.done?.(first);$(".fb",el).className="fb y";$(".fb",el).textContent=q.e||"答對了";const n=$(".nq",el);n.disabled=false;n.focus()};
    $$(".opt",el).forEach(b=>b.onclick=()=>pick(b));$(".nq",el).onclick=()=>{i++;show()};keys=Object.fromEntries([1,2,3,4].map(n=>[n,()=>pick($$(".opt",el)[n-1])]))};show()}
const clash=(a,b)=>a.split("、").some(z=>b.split("、").includes(z));
const others=(L,x,bad=[],n=3)=>{const o=[];for(const y of shuf(L.words.slice(Math.max(0,x.i-250),x.i+250))){if(o.length==n)break;if(y.i!=x.i&&y.t!=x.t&&!bad.includes(y.i)&&![x,...o].some(q=>clash(q.zh,y.zh)))o.push(y)}return o};
function rootQs(L,r){
  const q=[],zs=[...new Set(shuf(L.roots.filter(x=>(x.cat==11)==(r.cat==11)&&!clash(x.zh,r.zh))).map(x=>x.zh))].slice(0,3);
  q.push({h:`<div class="qp">${ic(r.ic)}</div>`,s:`看圖想一想，<b lang="${L.tag}">${esc(r.t)}</b> 是什麼意思？`,a:r.zh,o:zs,e:r.story});
  shuf(r.ws.slice(0,14)).slice(0,4).forEach((i,k)=>{const x=L.words[i],o=others(L,x,r.ws);if(o.length<3)return;const e=`${x.t}${x.r?`（${x.r}）`:""}＝${x.zh}`,done=ok=>mark(L,x,ok);
    q.push(k%2?{h:`<div class="row qw"><b lang="${L.tag}">${esc(x.t)}</b>${sayW(L,x)}</div>${R(x.r)}`,s:`裡面有「${esc(r.zh)}」，整個字是什麼意思？`,a:x.zh,o:o.map(y=>y.zh),e,done}
      :{s:`哪一個是「${esc(x.zh)}」？`,h:`<p class="note">提示：找找看誰藏著 <b lang="${L.tag}">${esc(r.t)}</b></p>`,a:x.t,o:o.map(y=>y.t),lang:L.tag,e,done})});
  return q}
function picQs(L,ws){return ws.map(x=>({h:`<div class="qp">${ic(x.ic)}</div>`,s:`這張圖是哪個字？`,a:x.t,o:others(L,x,L.words.filter(y=>y.ic==x.ic).map(y=>y.i)).map(y=>y.t),lang:L.tag,e:`${x.t}${x.r?`（${x.r}）`:""}＝${x.zh}`,done:ok=>{mark(L,x,ok);speak(L.key,x.t,0,0,x.w)}}))}

// ── 語言首頁 ──
const tile=(L,r)=>`<a class="rtile ${rdone(L,r)?"ok":""}" href="${rh(L,r)}">${ic(r.ic)}<b lang="${L.tag}">${esc(r.t)}</b>${r.han&&r.han!=r.t?`<em>${r.han}</em>`:""}<span>${esc(r.zh)}</span>${rdone(L,r)?"<small>學會了</small>":""}</a>`;
const HOW={ms:["一個詞根，長出一整串字","馬來語的字是詞根加上前綴、後綴。認得詞根，再認得十幾個前後綴，就能自己猜出新字。"],id:["一個詞根，長出一整串字","印尼語的字是詞根加上前綴、後綴。認得詞根，再認得十幾個前後綴，就能自己猜出新字。"],fil:["前面加一點，意思就變了","菲律賓語把詞根加上 mag-、-um-、-an，就變成動作、對象或地方。先記詞根，再看它怎麼變。"],
 th:["小字拼成大字，像疊積木","泰語很多字是兩個小字相加：水加硬是冰塊，心加壞是難過。先記小字，大字就看得懂。"],km:["小字拼成大字，像疊積木","柬埔寨語很多字是兩個小字相加：水加眼睛是眼淚。先記小字，大字就看得懂。"],
 vi:["你早就會的漢字，換個唸法","越南語有大量漢字詞：học 就是「學」，học sinh 就是「學生」。把漢字和越南唸法連起來，一次認得一整串。"],ko:["你早就會的漢字，換個唸法","韓語有大量漢字詞：학 就是「學」，학생 就是「學生」。把漢字和韓語唸法連起來，一次認得一整串。"],ja:["漢字你會了，只差怎麼唸","同一個漢字在日語有固定幾種唸法。用一個字串起整個家族，唸法和意思一起記。"]};
function langHome(L){
  const nx=nextRoot(L),n=L.roots.filter(r=>rdone(L,r)).length,kn=known(L),dn=due(L).length,demo=L.words[parseInt(LM.rootData[L.key].demo,36)],[h,p]=HOW[L.key];
  app.innerHTML=`<section class="band lh"><div class="in"><div><h1>${h}</h1><p>${p}</p><div class="row"><a class="btn go" href="${rh(L,nx)}">開始學 <span lang="${L.tag}">${esc(nx.t)}</span></a><a class="btn" href="#${L.key}-quiz">去練習</a></div>
  <dl class="nums"><div><dt>學會字根</dt><dd>${n}<small> / ${L.roots.length}</small></dd></div><div><dt>練過單字</dt><dd>${kn.length}</dd></div><div><dt>要複習</dt><dd>${dn}</dd></div><div><dt>收錄單字</dt><dd>${L.words.length.toLocaleString()}</dd></div></dl></div>
  <div class="demo">${eq(L,demo)}<p class="row"><b lang="${L.tag}" class="dw">${esc(demo.t)}</b>${sayW(L,demo)}</p></div></div></section>
  <section class="band"><div class="in"><div class="today"><div class="row sp"><h2>今天</h2>${dn?`<a class="btn" href="#${L.key}-review">複習 ${dn} 個</a>`:`<span class="note">做過測驗的字，會在這裡提醒你複習</span>`}</div><div class="tl">${ic(nx.ic)}<div><b lang="${L.tag}" class="dw">${esc(nx.t)}</b>${nx.han&&nx.han!=nx.t?` <em>${nx.han}</em>`:""}　<strong>${esc(nx.zh)}</strong><p>${esc(nx.story)}</p></div><a class="btn go" href="${rh(L,nx)}">學這個字根</a></div></div>
  <h2 class="sh">選一類開始</h2><div class="cards">${CAT.map(([c,i],k)=>{const a=L.roots.filter(r=>r.cat==k);if(!a.length)return"";const d=a.filter(r=>rdone(L,r)).length;return`<a class="card" href="#${L.key}-c${k+1}">${ic(i)}<span><b>${c}</b><small lang="${L.tag}">${a.slice(0,4).map(r=>esc(r.t)).join("、")}</small><span class="row nw"><span class="bar"><i style="width:${d/a.length*100}%"></i></span><small>${d}/${a.length}</small></span></span></a>`}).join("")}</div>
  <h2 class="sh">${L.name}　<span lang="${L.tag}">${L.self}</span></h2><p>${L.intro}</p><p class="note">${L.where}。${L.speakers}。</p></div></section>`}
function rootList(L,c){
  const cs=CAT.map((_,k)=>k).filter(k=>L.roots.some(r=>r.cat==k));if(!cs.includes(c))c=cs[0];let n=30;
  app.innerHTML=`<section class="band"><div class="in"><h1>字根</h1><div class="chips">${cs.map(k=>`<a href="#${L.key}-c${k+1}" ${k==c?'aria-current="page"':""}>${ic(CAT[k][1])}${CAT[k][0]}</a>`).join("")}</div><div class="rtiles"></div><button class="btn" id="mo" style="margin-top:20px"></button></div></section>`;
  const a=L.roots.filter(r=>r.cat==c),dr=()=>{$(".rtiles").innerHTML=a.slice(0,n).map(r=>tile(L,r)).join("");$("#mo").hidden=n>=a.length;$("#mo").textContent=`再看 ${a.length-n} 個`};$("#mo").onclick=()=>{n=a.length;dr()};dr()}
function rootPage(L,r){
  const vs=r.vs?r.vs.split(" ").filter(v=>v!=r.t):[],af=r.cat==11;
  app.innerHTML=`<section class="band rhero"><div class="in"><div><p><a href="#${L.key}-c${r.cat+1}">${CAT[r.cat][0]}</a></p><h1 lang="${L.tag}">${esc(r.t)}${r.han&&r.han!=r.t?` <em>${r.han}</em>`:""}</h1>${R(r.r)}<p class="zh">${esc(r.zh)}</p><p>${esc(r.story)}</p>${vs.length?`<p class="note">${L.key=="ja"?"常見唸法":"也會變成"}：<b lang="${L.tag}">${vs.map(esc).join("、")}</b></p>`:""}<div class="row">${sayR(L,r)}</div></div><div class="pic">${ic(r.ic)}</div></div></section><section class="band"><div class="in" id="tb"></div></section>`;
  const go=pane($("#tb"),[["看心智圖",p=>{let n=innerWidth<900?8:12;p.innerHTML=`<p>中間是${af?"前後綴":"字根"}，外圈是它長出來的字。點一個字看它怎麼拆。</p><div></div><div class="row" style="margin-top:18px"><button class="btn mo">再多看一些</button><button class="btn go">考考自己</button></div>`;
    const dr=()=>{rootMap(p.children[1],L,r,n);$(".mo",p).hidden=n>=r.ws.length};$(".mo",p).onclick=()=>{n+=12;dr()};$(".go",p).onclick=()=>go(2);dr()}],
  ["拆給你看",p=>{const a=r.ws.map(i=>L.words[i]).filter(x=>x.p);p.innerHTML=a.slice(0,8).map(x=>`<div class="cut"><div class="row"><a class="dw" lang="${L.tag}" href="${wh(L,x)}">${esc(x.t)}</a>${sayW(L,x)}<span class="r">${esc(x.r)}</span></div>${eq(L,x)}</div>`).join("")||"<p>這個字根的字變化較大，請看心智圖。</p>"}],
  ["考考自己",p=>run(p,rootQs(L,r),(b,ok,n)=>{const pass=ok>=n-1;if(pass){S.root[rkey(L,r)]=1;save()}const nx=nextRoot(L);b.innerHTML=pass?`<p style="width:100%">這個字根學會了，考過的字會排進複習。</p><a class="btn go" href="${rh(L,nx)}">下一個：<span lang="${L.tag}">${esc(nx.t)}</span></a>`:`<p style="width:100%">再看一次心智圖，答對 ${n-1} 題就算學會。</p><button class="btn go ag">再考一次</button>`;const g=$(".ag",b);if(g)g.onclick=()=>go(2)})],
  ["我的筆記",p=>noteBox(p,rkey(L,r),"寫下你自己的記法")]])}

// ── 單字頁 ──
const SE=[["看","eye","想像它的畫面","你看到什麼顏色、形狀？"],["聽","ear","聽發音，跟著唸","它聽起來像什麼中文或台語？"],["聞","nose","想像它的氣味","這個場景聞起來像什麼？"],["嚐","tongue","想像它的味道","如果放進嘴裡，是什麼味道？"],["觸","hand-with-fingers-splayed","用手指寫一遍","摸起來、做起來是什麼感覺？"]];
// 長得像或同音的字：只差一個字母、或只差聲調
const ed1=(a,b)=>{if(a==b)return false;if(Math.abs(a.length-b.length)>1)return false;let i=0;while(a[i]===b[i]&&i<a.length)i++;return a.slice(i+1)==b.slice(i+1)||a.slice(i+1)==b.slice(i)||a.slice(i)==b.slice(i+1)};
const flat=x=>x.fl??=norm(x.r?x.r.split(" ").slice(L0?1:0).join("")||x.r:x.t).replace(/[\s-]/g,"");let L0=0;
function alike(L,x){L0=L.key=="ja";const f=flat(x),lat=!x.r;if(f.length<2)return[];const o=[];
  for(const y of L.words){if(y.i==x.i||y.t==x.t||clash(y.zh,x.zh)||y.rs.some(r=>x.rs.includes(r)))continue;const g=flat(y);if(g==f)o.push([0,y,x.r&&y.r==x.r?"同音":L.key=="ko"||L.key=="ja"?"音很像":"只差聲調"]);else if(lat&&f.length>3&&ed1(f,g))o.push([1,y,"只差一個字母"])}
  return o.sort((a,b)=>a[0]-b[0]||a[1].i-b[1].i).slice(0,4)}
function examples(L,x){
  const own=[...L.items,...L.grammar.map(g=>({t:g.t.split("→").pop().trim(),r:"",zh:g.zh})),...L.dialog.lines.map(d=>({t:d.t,r:d.r,zh:d.zh,m:d.who=="B"}))],b=c=>!c||/[\s.,?!]/.test(c),low=x.t.toLowerCase();
  const hit=own.filter(e=>{const s=e.t.toLowerCase(),j=s.indexOf(low);return s!=low&&j>=0&&(L.nospace?x.t.length>1||L.key=="ja"&&/[一-龯]/.test(x.t):b(s[j-1])&&(L.key=="ko"&&x.t.length>1||b(s[j+low.length])))});
  return[...hit.slice(0,2),...(x.ex||[])].slice(0,3)}
function wordPage(L,x){
  const main=L.roots[x.rs.find(i=>L.roots[i].cat<10)??x.rs[0]],k=L.key+"~"+x.t,ex=examples(L,x),al=alike(L,x),b=()=>S.box[L.key+x.id],lb=()=>b()?"已在複習":"加入複習";
  app.innerHTML=`<section class="band rhero whero"><div class="in"><div><h1 lang="${L.tag}">${esc(x.t)}</h1>${R(x.r)}<p class="zh">${esc(x.zh)}</p>${x.n?`<p class="note">${esc(x.n)}</p>`:""}<div class="row">${sayW(L,x)}${slow(L.key,x.t,x.w)}<button class="btn" id="rv" ${b()?"disabled":""}>${lb()}</button></div></div><div class="pic">${ic(wic(L,x))}</div></div></section>
  <section class="band"><div class="in">${x.p?`<h2>圖像算式</h2>${eq(L,x,"lg")}`:main?`<h2>含有的字根</h2><div class="eq lg"><a class="rt" href="${rh(L,main)}">${ic(main.ic)}<b lang="${L.tag}">${esc(main.t)}</b><small>${esc(main.zh)}</small></a></div>`:""}
  ${ex.length||al.length?`<div class="gram" style="margin-top:32px">${ex.length?`<div><h2>放進句子</h2><ul class="list">${ex.map(e=>`<li><div>${T(L,e.t)}${R(e.r)}<div>${esc(e.zh)}</div></div>${pb(L.key,e.t,e.m,e.w)}</li>`).join("")}</ul></div>`:""}${al.length?`<div><h2>容易混淆</h2><ul class="list">${al.map(([,y,w])=>`<li><a href="${wh(L,y)}" style="flex:1;text-decoration:none">${T(L,y.t)}${R(y.r)}<div class="z">${esc(y.zh)}</div><div class="note">${w}</div></a>${sayW(L,y)}</li>`).join("")}</ul></div>`:""}</div>`:""}<div id="tb" style="margin-top:36px"></div></div></section>`;
  $("#rv").onclick=e=>{S.box[L.key+x.id]=[0,today()];save();e.target.textContent=lb();e.target.disabled=true;side()};
  const t=[["五感記憶",p=>senses(p,L,x,k)]];if(main)t.push([`「${main.zh.split("、")[0]}」的心智圖`,p=>{p.innerHTML="<div></div>";rootMap(p.firstChild,L,main,innerWidth<900?8:12,x.i)}]);t.push(["我的筆記",p=>noteBox(p,k,"寫下你自己的記法、老師補充或造句")]);pane($("#tb"),t)}
function senses(p,L,x,k){
  const my=S.sens[k]||{};p.innerHTML=`<p>選一兩種最有感覺的來想就好，自己寫的聯想最難忘。</p><div class="sen">${SE.map((s,i)=>`<div class="se"><h3>${ic(s[1])}${s[0]}：${s[2]}</h3>${i==0&&wic(L,x)?`<div class="sp1">${ic(wic(L,x))}</div>`:""}${i==1?`<button class="btn go" id="s3">慢慢唸三次</button>`:""}${i==4?`<canvas aria-label="描寫 ${esc(x.t)}"></canvas><button class="btn" id="cl">擦掉重寫</button>`:""}<textarea id="se${i}" rows="2" aria-label="${s[0]}的聯想" placeholder="${s[3]}"></textarea></div>`).join("")}</div>`;
  SE.forEach((_,i)=>{const t=$("#se"+i);t.value=my[i]||"";t.oninput=()=>{my[i]=t.value;if(!t.value)delete my[i];if(Object.keys(my).length)S.sens[k]=my;else delete S.sens[k];save()}});
  $("#s3").onclick=async()=>{for(let i=0;i<3;i++)if(!await speak(L.key,x.t,1,0,x.w))break};
  const c=$("canvas",p),g=c.getContext("2d"),css=n=>getComputedStyle(c).getPropertyValue(n),fnt=f=>`700 ${f}px ${getComputedStyle(document.body).fontFamily}`;
  const dr=()=>{const d=devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;c.width=W*d;c.height=H*d;g.scale(d,d);let f=84;g.font=fnt(f);f=Math.min(f,f*(W-24)/g.measureText(x.t).width);g.font=fnt(f);g.fillStyle=css("color");g.globalAlpha=.16;g.textAlign="center";g.textBaseline="middle";g.fillText(x.t,W/2,H/2);g.globalAlpha=1;g.lineWidth=6;g.lineCap=g.lineJoin="round";g.strokeStyle=css("border-top-color")};dr();$("#cl").onclick=dr;
  let on=0;const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};c.onpointerdown=e=>{on=1;c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(...at(e))};c.onpointermove=e=>{if(on){g.lineTo(...at(e));g.stroke()}};c.onpointerup=c.onpointercancel=()=>on=0}

// ── 練習、筆記 ──
function practice(L,kind){
  const back=(b,again)=>{b.innerHTML=`<button class="btn go">再練一次</button><a class="btn" href="#${L.key}-quiz">換別的練習</a>`;b.firstChild.onclick=again},wrap=h=>{app.innerHTML=`<section class="band"><div class="narrow"><p><a href="#${L.key}-quiz">回練習</a></p><div id="z" style="margin-top:14px">${h||""}</div></div></section>`;return $("#z")};
  if(kind=="pic"){const st=()=>{const w=L.words.slice(0,5000).filter(x=>x.ic);run(wrap(),picQs(L,shuf(w).slice(0,10)),b=>back(b,st))};return st()}
  if(kind=="root"){const st=()=>{const d=L.roots.filter(r=>rdone(L,r)),a=d.length>=4?d:(m=>m.filter(r=>r.han).length>12?m.filter(r=>r.han):m)(mains(L)).slice(0,12);run(wrap(),shuf(a).slice(0,10).map(r=>rootQs(L,r)[0]),b=>back(b,st))};return st()}
  if(kind=="split"){const st=()=>{const w=L.words.slice(0,6000).filter(x=>x.p&&x.p.length>1&&x.p.every(q=>q.k||q.z));run(wrap(),shuf(w).slice(0,10).map(x=>({h:eq(L,x).replace(/<span class="sum">.*?<\/span>/,'<span class="sum">？</span>'),s:"合起來是什麼意思？",a:x.zh,o:others(L,x).map(y=>y.zh),e:`${x.t}${x.r?`（${x.r}）`:""}＝${x.zh}`,done:ok=>{mark(L,x,ok);speak(L.key,x.t,0,0,x.w)}})),b=>back(b,st))};return st()}
  app.innerHTML=`<section class="band"><div class="in"><h1>練習</h1><div class="cards" style="margin-top:22px">${[["quiz-split","puzzle-piece","拆字猜意思","看圖像算式，猜整個字"],["quiz-root","brain","記住字根","看圖想意思，從學過的字根出題"],["quiz-pic","framed-picture","看圖選單字","用圖片記意思，不看中文"],["review","calendar","間隔複習",`今天有 ${due(L).length} 個該複習`],["words","headphone","聽音選字","從單字庫選一組，聽發音作答"],["order","speech-balloon","排句子","把對話排回正確順序"]].map(c=>`<a class="card" href="#${L.key}-${c[0]}">${ic(c[1])}<span><b>${c[2]}</b><small>${c[3]}</small></span></a>`).join("")}</div></div></section>`}
function noteAll(L){
  const at=k=>{const t=k.slice(L.key.length+1),x=L.words.find(x=>x.t==t),r=L.roots.find(r=>(r.han||r.t)==t);return[r?rh(L,r):x?wh(L,x):"#"+L.key,t]},mine=o=>Object.keys(o).filter(k=>k.startsWith(L.key+"~")),all=L.key+"*";
  const N=[...mine(S.note).map(k=>[...at(k),S.note[k]]),...mine(S.sens).map(k=>[...at(k),Object.entries(S.sens[k]).map(([i,v])=>SE[i][0]+"："+v).join("\n")])];
  app.innerHTML=`<section class="band"><div class="narrow"><h1>${L.name}筆記</h1><textarea id="na" rows="8" style="margin-top:18px" aria-label="筆記本" placeholder="自由寫，什麼都可以記"></textarea><h2 style="margin:32px 0 8px">寫在字根和單字裡的</h2>${N.length?N.map(n=>`<div class="cut"><a class="dw" lang="${L.tag}" href="${n[0]}">${esc(n[1])}</a><p style="white-space:pre-line">${esc(n[2])}</p></div>`).join(""):"<p>還沒有。打開任何一個字根或單字，選「我的筆記」就能寫。</p>"}</div></section>`;
  const t=$("#na");t.value=S.note[all]||"";t.oninput=()=>{if(t.value)S.note[all]=t.value;else delete S.note[all];save()}}

// ── 側欄：電腦固定，手機為抽屜 ──
const NAV=[["","house","今天"],["roots","deciduous-tree","字根"],["words","books","單字庫"],["quiz","pencil","練習"],["review","calendar","複習"],["units","speech-balloon","生活句"],["letters","input-latin-letters","文字發音"],["grammar","puzzle-piece","句型"],["talk","busts-in-silhouette","對話"],["note","memo","筆記"]];
const SV={house:"M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6","deciduous-tree":"M12 3v9M12 12c-4 0-6 3-6 8M12 12c4 0 6 3 6 8M12 12v9",books:"M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11",pencil:"M4 20l1-5L16 4l4 4L9 19zM14 6l4 4",calendar:"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4","speech-balloon":"M4 5h16v11H11l-5 4v-4H4z","input-latin-letters":"M3 18l5-12 5 12M5 14h6M15 18v-8M15 14a3 3 0 1 1 6 0 3 3 0 0 1-6 0","puzzle-piece":"M4 7h6M14 7h6M4 12h16M4 17h10","busts-in-silhouette":"M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 0 0 0-6M17 14c3 0 4 3 4 6",memo:"M6 3h9l4 4v14H6zM9 11h7M9 15h7",shop:"M4 10h16M5 10V20h14V10M4 10l2-6h12l2 6M10 20v-5h4v5",globe:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18",find:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5"};
const lineIc=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${SV[n]}"/></svg>`;
function side(){
  const[a,b=""]=location.hash.slice(1).split("-"),L=Object.hasOwn(langs,a)&&langs[a],g=/^[rc]\d/.test(b)?"roots":/^[wvgt]\d/.test(b)?"words":/^[uq]\d/.test(b)?"units":/^p\d/.test(b)?"grammar":b=="order"?"quiz":b,n=L?due(L).length:0,cur=c=>c?'aria-current="page"':"";
  document.getElementById("nav").innerHTML=`<a href="#home" ${cur(!L&&a!="compare"&&a!="search")}>${lineIc("shop")}所有攤位</a>${L?`<p class="nl"><b>${L.name}</b><span lang="${L.tag}">${L.self}</span></p>${NAV.map(([k,i,t])=>`<a href="#${L.key}${k&&"-"+k}" ${cur(k==g)}>${lineIc(i)}${t}${k=="review"&&n?`<i>${n}</i>`:""}</a>`).join("")}<hr>`:""}<a href="#compare" ${cur(a=="compare")}>${lineIc("globe")}八語對照</a><a href="#search" ${cur(a=="search")}>${lineIc("find")}搜尋</a>`}
{const B=document.body,mb=document.getElementById("mb"),open=o=>{B.classList.toggle("open",o);mb.setAttribute("aria-expanded",o)};mb.onclick=()=>{open(true);document.querySelector("#nav a").focus()};document.getElementById("sh").onclick=()=>open(false);document.getElementById("nav").addEventListener("click",e=>{if(e.target.closest("a"))open(false)});addEventListener("keydown",e=>{if(e.key=="Escape"&&B.classList.contains("open")){open(false);mb.focus()}})}

// ── 語言頁 ──
const PG={units:"生活句",words:"單字庫",letters:"文字發音",grammar:"句型",talk:"對話",review:"複習"};
async function lang(L,tab){
  app.innerHTML=`<section class="band"><div class="in"><h1>${PG[tab]}</h1><div id="tab"></div></div></section>`;
  const box=$("#tab");
  if(tab=="units"){const nx=units.findIndex((_,i)=>best(L,i)<80);
    box.innerHTML=`<div class="units">${units.map((u,i)=>`<a class="unit ${i==nx?"next":""}" href="#${L.key}-u${i+1}"><b>${u.name}</b><small>${best(L,i)?`最佳 ${best(L,i)} 分`:i==nx?"從這裡開始":esc(u.zh.slice(0,3).join("、"))}</small></a>`).join("")}</div>`}
  if(tab=="words"){const lv=L.words.length/LV;
    box.innerHTML=`<p style="margin-bottom:20px">${L.words.length.toLocaleString()} 個單字，由常用到少用分成 ${Math.ceil(lv)} 級，每級 1,000 字，每 20 字一組。</p><div class="units">${Array.from({length:Math.ceil(lv)},(_,i)=>{const d=doneIn(L,i);return`<a class="unit" href="#${L.key}-v${i+1}"><b>第 ${i+1} 級</b><small lang="${L.tag}">${L.words.slice(i*LV,i*LV+3).map(x=>esc(x.t)).join("、")}</small><span class="row" style="flex-wrap:nowrap"><span class="bar"><i style="width:${d*2}%"></i></span><small>${d}/50</small></span></a>`}).join("")}</div>`}
  if(tab=="letters")box.innerHTML=`<h2>${L.lettersTitle}</h2><p>${L.lettersNote||"點一下聽例字。"}</p><div class="letters">${L.letters.map(x=>`<button class="letter" data-k="${L.key}" data-t="${esc(x.say)}"><b lang="${L.tag}">${x.ch}</b><span>${x.snd}</span>${x.mean?`<span class="r">${x.ch.startsWith(x.say)?"":`<i lang="${L.tag}" style="font-style:normal">${x.say}</i> `}${x.mean}</span>`:""}</button>`).join("")}</div>`;
  if(tab=="grammar")return patList(L,box);
  if(tab=="talk"){const D=L.dialog.lines;
    box.innerHTML=`<div class="narrow"><h2>${L.dialog.title}</h2><div class="talk">${D.map(x=>`<div class="say ${x.who}">${pb(L.key,x.t,x.who=="B")}<div>${T(L,x.t)}${R(x.r)}<div>${x.zh}</div></div></div>`).join("")}</div><div class="row"><button class="btn" id="all">從頭播放</button><a class="btn go" href="#${L.key}-order">練習排句子</a></div></div>`;
    $("#all").onclick=async()=>{for(const x of D)if(!await speak(L.key,x.t,0,x.who=="B"))break}}
  if(tab=="review"){const seen=known(L),q=due(L);
    box.innerHTML=`<div><h2>${q.length?`今天有 ${q.length} 個該複習`:seen.length?"今天的複習都做完了":"還沒有要複習的"}</h2><p>${seen.length?"答對的會隔 1、2、4、8、16 天再出現，答錯的當天重來。":"做過字根測驗、單元測驗，或在單字頁按「加入複習」，就會排進這裡。"}</p><p style="margin:20px 0">${q.length?`<button class="btn go" id="rv">開始複習</button>`:""}</p>
    ${seen.length?`<h3>練過的 ${seen.length} 個${seen.length>100?"（列出最近 100 個）":""}</h3><ul class="list">${seen.slice(-100).map(x=>li(L,x)).join("")}</ul>`:""}</div>`;
    if(q.length)$("#rv").onclick=()=>quiz(L,shuf(q).slice(0,15),null)}
}

// ── 句型：data/grammar/<語言>.js，用到才載入 ──
const PC=["基本句","否定","問句","時間與進行","想要、可以、必須","原因與目的","如果、就算","可是、雖然","比較與程度","連接與並列","名詞與修飾","助詞與標記","動詞變化","被動、使役、給予","推測與傳聞","請求與禮貌","語氣詞","數量與範圍","固定說法與書面語"];
const pats=L=>L.pats?Promise.resolve(L.pats):load(`data/grammar/${L.key}.js`).then(()=>LM.addPats(L));
const pdone=(L,x)=>best(L,"p:"+x.t+x.zh)>0,ph=(L,x)=>`#${L.key}-p${x.i+1}`,pw=x=>"p"+(x.i/10|0);
let PV={};
const prow=(L,x)=>`<li><a href="${ph(L,x)}"><span class="lv">${x.lv}</span><span class="pt" lang="${L.tag}">${esc(x.t)}</span><span class="pz">${esc(x.zh)}</span>${pdone(L,x)?`<span class="dn" aria-label="學會了">✓</span>`:""}</a></li>`;
async function patList(L,box){
  const h=location.hash;box.innerHTML="<p>句型載入中…</p>";
  try{await pats(L)}catch{if(h==location.hash)box.innerHTML="<p>句型載入失敗，請重新整理。</p>";return}
  if(h!=location.hash||!box.isConnected)return;
  const lvs=[...new Set(L.pats.map(x=>x.lv))],v=PV[L.key]??={lv:lvs[0],q:"",cat:null};
  box.innerHTML=`<div class="lvs" role="group" aria-label="程度">${lvs.map(l=>`<button class="btn" data-l="${l}">${l}</button>`).join("")}<button class="btn" data-l="">全部</button></div><input class="field" id="pf" type="search" placeholder="找句型，例如：因為、比較" aria-label="找句型" value="${esc(v.q)}"><p id="pn" role="status"></p><div id="pl"></div>`;
  const draw=()=>{const q=norm(v.q.trim()).replace(/[\s～~-]/g,""),inL=L.pats.filter(x=>!v.lv||x.lv==v.lv),xs=q?L.pats.filter(x=>(x.nk??=norm([x.t,x.zh,...x.ex.flatMap(e=>[e.t,e.r,e.zh])].join("|")).replace(/[\s～~-]/g,"")).includes(q)):inL;
    $$(".lvs button").forEach(b=>b.setAttribute("aria-pressed",!q&&b.dataset.l==v.lv));
    $("#pn").innerHTML=q?`找到 ${xs.length} 個句型`:`${xs.length} 個句型，學會 ${xs.filter(x=>pdone(L,x)).length} 個`;
    if(q){$("#pl").innerHTML=`<ul class="plist">${xs.slice(0,80).map(x=>prow(L,x)).join("")}</ul>${xs.length>80?"<p>只列出前 80 個，多打幾個字會更準。</p>":""}`;return}
    const cs=PC.map((n,c)=>[n,c,xs.filter(x=>x.c==c)]).filter(a=>a[2].length);if(!cs.some(a=>a[1]==v.cat))v.cat=cs[0]?.[1];
    $("#pl").innerHTML=cs.map(([n,c,a])=>`<details name="pc" data-c="${c}" ${c==v.cat?"open":""}><summary><b>${n}</b><span>${a.length}</span></summary><ul class="plist">${c==v.cat?a.map(x=>prow(L,x)).join(""):""}</ul></details>`).join("");
    $$("details").forEach(d=>d.ontoggle=()=>{if(!d.open)return;v.cat=+d.dataset.c;const u=$("ul",d);if(!u.childElementCount)u.innerHTML=xs.filter(x=>x.c==v.cat).map(x=>prow(L,x)).join("")})};
  $$(".lvs button").forEach(b=>b.onclick=()=>{v.lv=b.dataset.l;v.q=$("#pf").value="";draw()});
  $("#pf").oninput=e=>{v.q=e.target.value;draw()};draw()}
async function patPage(L,i){
  const h=location.hash;app.innerHTML=`<section class="band"><div class="narrow"><h2>句型載入中…</h2></div></section>`;
  try{await pats(L)}catch{app.innerHTML=`<section class="band"><div class="narrow"><h2>句型載入失敗，請重新整理。</h2></div></section>`;return}
  if(h!=location.hash)return;const x=L.pats[i];if(!x)return lang(L,"grammar");
  const same=L.pats.filter(y=>y.lv==x.lv),at=same.indexOf(x),nx=same[at+1]||L.pats[i+1],pv=same[at-1],cmp=x.cmp.map(c=>[L.pats.find(y=>y.t==c.t),c]);
  app.innerHTML=`<section class="band rhero"><div class="narrow"><p><a href="#${L.key}-grammar">回句型</a>　${x.lv}・${PC[x.c]}</p><h1 lang="${L.tag}" class="ph">${esc(x.t)}</h1><p class="zh">${esc(x.zh)}</p></div></section>
  <section class="band"><div class="narrow"><p class="say1">${esc(x.b)}</p>${x.src[0]=="!"?`<p class="byex">用法依實際例句歸納</p>`:""}${x.f?`<h2>怎麼接</h2><p class="form" lang="${L.tag}">${esc(x.f)}</p>`:""}
  <h2>例句</h2><ul class="list">${x.ex.map((e,j)=>`<li ${j&&!pdone(L,x)?"hidden":""}><div>${T(L,e.t)}${R(e.r)}<div class="z">${esc(e.zh)}</div></div>${pb(L.key,e.t,0,pw(x))}</li>`).join("")}</ul>
  ${cmp.length?`<h2>容易搞混</h2><ul class="plist cmp">${cmp.map(([y,c])=>`<li>${y?`<a href="${ph(L,y)}">`:"<div>"}<span class="pt" lang="${L.tag}">${esc(c.t)}</span><span class="pz">${esc(c.n)}</span>${y?"</a>":"</div>"}</li>`).join("")}</ul>`:""}
  <h2>試試看</h2><div id="pq"></div><div class="row" style="margin-top:28px">${pv?`<a class="btn" href="${ph(L,pv)}">上一個</a>`:""}${nx?`<a class="btn go" href="${ph(L,nx)}">下一個</a>`:""}</div></div></section>`;
  // 小練習：從同程度的例句裡挑出用這個句型的那一句
  const e=x.ex[x.ex.length-1],pool=shuf(L.pats.filter(y=>y!=x&&y.t!=x.t&&!x.cmp.some(c=>c.t==y.t)&&Math.abs(y.i-x.i)<150)).flatMap(y=>y.ex.slice(0,1)),op=[e];
  for(const y of pool)if(op.length<3&&!op.some(o=>o.t==y.t||o.zh==y.zh))op.push(y);
  const os=shuf(op),box=$("#pq");
  box.innerHTML=`<p class="z">「${esc(e.zh)}」怎麼說？</p><div class="opts" style="margin-top:10px">${os.map((o,i)=>`<button class="opt" data-i="${i}" lang="${L.tag}">${esc(o.t)}</button>`).join("")}</div><div class="fb" role="status"></div>`;
  $$(".opt",box).forEach(b=>b.onclick=()=>{const ok=os[b.dataset.i]==e,fb=$(".fb",box);
    if(ok){$$(".opt",box).forEach(o=>o.disabled=true);b.classList.add("ok");$$(".list li[hidden]").forEach(l=>l.hidden=false);S.best[L.key+"p:"+x.t+x.zh]=100;save();speak(L.key,e.t,0,0,pw(x))}else{b.classList.add("no");b.disabled=true}
    fb.className="fb "+(ok?"y":"n");fb.textContent=ok?"答對了，這個句型學會了。":"不是這句，看看上面的接法再選一次。"})}

// ── 單元：字卡／清單 ──
const LV=1000,GP=20;
const doneIn=(L,v)=>{let n=0;for(let g=v*50;g<v*50+50;g++)if(best(L,"g"+g)>=80)n++;return n};
const need=async L=>{const h=location.hash;app.innerHTML=`<section class="band"><div class="narrow"><h2>單字載入中…</h2></div></section>`;
  try{await learn(L);return h==location.hash}catch{if(h==location.hash)app.innerHTML=`<section class="band"><div class="narrow"><h2>教材載入失敗</h2><p style="margin:12px 0 20px">請檢查網路後重新整理。</p><a class="btn" href="#${L.key}">回${L.name}</a></div></section>`;return false}};
// 一組教材：u＝成績鍵，back／quiz／next＝連結
const unitSet=(L,u)=>({u,name:units[u].name,xs:L.items.slice(u*10,u*10+10),card:`${L.key}-u${u+1}`,quiz:`${L.key}-q${u+1}`,back:[L.key+"-units","回生活句"],next:u<11&&[`${L.key}-u${u+2}`,`下一單元：${units[u+1].name}`]});
const wordSet=(L,g)=>{const v=Math.floor(g*GP/LV),end=(g+1)*GP>=L.words.length;return{u:"g"+g,name:`第 ${v+1} 級・第 ${g%50+1} 組`,xs:L.words.slice(g*GP,g*GP+GP),card:`${L.key}-g${g+1}`,quiz:`${L.key}-t${g+1}`,back:[`${L.key}-v${v+1}`,`回第 ${v+1} 級`],next:!end&&[`${L.key}-g${g+2}`,"下一組"]}};
function level(L,v){
  if(v*LV>=L.words.length)return lang(L,"words");
  const n=Math.ceil(Math.min(LV,L.words.length-v*LV)/GP),nx=Array.from({length:n},(_,i)=>v*50+i).find(g=>best(L,"g"+g)<80);
  app.innerHTML=`<section class="band"><div class="in"><p><a href="#${L.key}-words">回單字庫</a></p><h1 style="margin:8px 0 22px">第 ${v+1} 級</h1><div class="groups">${Array.from({length:n},(_,i)=>{const g=v*50+i,b=best(L,"g"+g);return`<a class="unit ${g==nx?"next":""}" href="#${L.key}-g${g+1}"><b>第 ${i+1} 組</b><small>${b?`最佳 ${b} 分`:`<span lang="${L.tag}">${esc(L.words[g*GP].t)}</span>`}</small></a>`}).join("")}</div></div></section>`}
function unit(L,U){
  const xs=U.xs,N=xs.length;let i=0,all=false,hide=false;
  const draw=()=>{const x=xs[i];
    app.innerHTML=`<section class="band"><div class="narrow"><p><a href="#${U.back[0]}">${U.back[1]}</a></p><h1 style="margin:8px 0 18px">${U.name}</h1>
    <div class="row"><button class="btn" id="md">${all?"看字卡":"看清單"}</button>${all?"":`<button class="btn" id="hd" aria-pressed="${hide}">${hide?"顯示中文":"遮住中文"}</button>`}<a class="btn go" href="#${U.quiz}">開始測驗</a></div>
    ${all?`<ul class="list" style="margin-top:14px">${xs.map(x=>li(L,x)).join("")}</ul>`:`<div class="big">${x.i!=null&&!hide?`<div class="bp">${ic(wic(L,x))}</div>`:""}${T(L,x.t)}${R(x.r)}${hide?`<div class="zh"><button class="btn" id="pk">看答案</button></div>`:`<div class="zh">${esc(x.zh)}</div>${x.n?`<div class="note">${esc(x.n)}</div>`:""}${x.p?eq(L,x,"mid"):""}`}<div class="row">${pb(L.key,x.t,0,x.w)}${slow(L.key,x.t,x.w)}${x.i!=null?`<a class="btn alt" href="${wh(L,x)}">怎麼記</a>`:""}</div></div>
    <div class="row"><button class="btn" id="pv" ${i?"":"disabled"}>上一句</button><div class="bar"><i style="width:${(i+1)/N*100}%"></i></div><button class="btn" id="nx" ${i<N-1?"":"disabled"}>下一句</button></div>`}</div></section>`;
    $("#md").onclick=()=>{all=!all;draw()};
    if(all)return;
    $("#hd").onclick=()=>{hide=!hide;draw()};
    if(hide)$("#pk").onclick=e=>{const d=e.target.parentNode;d.textContent=x.zh;if(x.p)d.insertAdjacentHTML("afterend",eq(L,x,"mid"))};
    const go=d=>{if(!xs[i+d])return;i+=d;draw();$(d>0?"#nx":"#pv").focus();speak(L.key,xs[i].t,0,0,xs[i].w)};
    $("#pv").onclick=()=>go(-1);$("#nx").onclick=()=>go(1);keys={ArrowLeft:()=>go(-1),ArrowRight:()=>go(1)}};
  draw();
}

// ── 測驗：聽音選義、看字選義、看義選字；答錯的最後再考一次 ──
function quiz(L,xs,U){
  const u=U?.u;
  let q=shuf(xs).map((x,i)=>({x,k:i%3})),n=0,right=0;const first=q.length,missed=[];
  const end=()=>{keys={};const sc=Math.round(right/first*100);if(u!=null&&sc>best(L,u)){S.best[L.key+u]=sc;save()}
    app.innerHTML=`<section class="band"><div class="narrow"><h1>${sc} 分</h1><p style="margin:12px 0 22px">${first} 題第一次就答對 ${right} 題。${u==null?"":sc>=80?"這個單元過關了。":"80 分過關，再練一次就好。"}</p>
    <div class="row">${u==null?"":`<a class="btn" href="#${U.card}">回去看字卡</a>`}<button class="btn" id="ag">再測一次</button>${U&&sc>=80&&U.next?`<a class="btn go" href="#${U.next[0]}">${U.next[1]}</a>`:`<a class="btn go" href="#${U?U.back[0]:L.key}">${U?U.back[1]:`回${L.name}`}</a>`}</div>
    ${missed.length?`<h2 style="margin-top:36px">答錯的句子</h2><ul class="list">${missed.map(x=>li(L,x)).join("")}</ul>`:""}</div></section>`;$("#ag").onclick=()=>quiz(L,xs,U)};
  const ask=()=>{
    if(n>=q.length)return end();
    const {x,k,re}=q[n],src=x.w==null?L.items:L.words,at=src.indexOf(x),near=x.w==null?L.items.filter(y=>y.u==x.u):L.words.slice(Math.max(0,at-60),at+60),pool=[...shuf(near),...shuf(L.items)],clash=(a,b)=>a.split("、").some(z=>b.split("、").includes(z)),op=[x];
    for(const y of pool)if(op.length<4&&!op.some(o=>o.t==y.t||clash(o.zh,y.zh)||(o.r&&o.r==y.r)))op.push(y);
    const os=shuf(op);
    app.innerHTML=`<section class="band"><div class="narrow"><div class="row"><a href="#${U?U.card:L.key+"-review"}">離開</a><div class="bar"><i style="width:${n/q.length*100}%"></i></div></div>
    <div class="big" style="min-height:190px">${k==0?`<h2>聽到的是哪一句？</h2><div class="row">${pb(L.key,x.t,0,x.w)}${slow(L.key,x.t,x.w)}</div>`:k==1?`${T(L,x.t)}${R(x.r)}<div class="note">是什麼意思？</div>`:`<div class="zh" style="font-size:30px">${esc(x.zh)}</div><div class="note">${L.name}怎麼說？</div>`}</div>
    <div class="opts">${os.map((o,i)=>`<button class="opt" data-i="${i}" ${k==2?`lang="${L.tag}"`:""}>${esc(k==2?o.t:o.zh)}${k==2&&o.r?` <span class="r">${esc(o.r)}</span>`:""}</button>`).join("")}</div>
    <div class="fb" role="status"></div><button class="btn go" id="nq" disabled>下一題</button></div></section>`;
    if(k==0)speak(L.key,x.t,0,0,x.w);
    const pick=b=>{if(!b||b.disabled)return;const ok=os[b.dataset.i]==x,fb=$(".fb");
      $$(".opt").forEach(o=>{o.disabled=true;if(os[o.dataset.i]==x)o.classList.add("ok")});if(!ok)b.classList.add("no");
      fb.className="fb "+(ok?"y":"n");fb.textContent=`${ok?"答對了":"答案是"}：${x.t}${x.r?`（${x.r}）`:""}＝${x.zh}`;
      if(!re){mark(L,x,ok);if(ok)right++;else missed.push(x)}
      if(!ok)q.push({x,k:1+(k%2),re:true});
      if(k)speak(L.key,x.t,0,0,x.w);const nb=$("#nq");nb.disabled=false;nb.focus()};
    $$(".opt").forEach(b=>b.onclick=()=>pick(b));$("#nq").onclick=()=>{n++;ask()};
    keys=Object.fromEntries([1,2,3,4].map(i=>[i,()=>pick($$(".opt")[i-1])]))};
  ask();
}

// ── 排句子 ──
function order(L){
  const D=L.dialog.lines;let n=0;
  const ask=()=>{const x=D[n];
    if(!x){app.innerHTML=`<section class="band"><div class="narrow"><h1>整段對話排完了</h1><div class="row" style="margin-top:22px"><a class="btn go" href="#${L.key}-talk">回對話</a></div></div></section>`;return}
    const pool=x.seg.map((s,i)=>({s,i}));let mix=shuf(pool),ans=[],bad="";
    if(mix.every((m,i)=>m.i==i))mix.reverse();
    const draw=()=>{const full=ans.length==x.seg.length,ok=full&&ans.every((a,i)=>a.s==x.seg[i]);
      app.innerHTML=`<section class="band"><div class="narrow"><div class="row"><a href="#${L.key}-talk">離開</a><div class="bar"><i style="width:${n/D.length*100}%"></i></div></div><h1 style="font-size:30px;margin:24px 0">${x.zh}</h1>
      <div class="tiles ans" aria-label="你的排列">${ans.map(a=>`<button class="tile" lang="${L.tag}" data-b="${a.i}" ${ok?"disabled":""}>${esc(a.s)}</button>`).join("")}</div>
      <div class="tiles">${mix.filter(m=>!ans.includes(m)).map(m=>`<button class="tile" lang="${L.tag}" data-a="${m.i}">${esc(m.s)}</button>`).join("")}</div>
      <div class="fb ${ok?"y":"n"}" role="status">${ok?`排對了${x.r?`：${esc(x.r)}`:""}`:full?"順序還不對，點上排的字可以拿下來。":""}</div>
      <div class="row">${pb(L.key,x.t,x.who=="B")}<span class="note">聽提示</span><button class="btn go" id="nq" ${ok?"":"disabled"}>下一句</button></div></div></section>`;
      $$("[data-a]").forEach(b=>b.onclick=()=>{ans.push(pool[b.dataset.a]);draw();if(ans.length==x.seg.length&&ans.every((a,i)=>a.s==x.seg[i])){$("#nq").focus();speak(L.key,x.t,0,x.who=="B")}});
      $$("[data-b]").forEach(b=>b.onclick=()=>{ans=ans.filter(a=>a.i!=b.dataset.b);draw()});
      $("#nq").onclick=()=>{n++;ask()}};draw()};
  ask();
}

// ── 八語對照、搜尋 ──
let cmp=0;
function compare(){
  app.innerHTML=`<section class="band"><div class="narrow"><h1>同一句話，八種說法</h1><select class="field" id="cmp-item" aria-label="選一句話">${units.map((u,i)=>`<optgroup label="${u.name}">${u.zh.map((z,j)=>`<option value="${i*10+j}" ${i*10+j==cmp?"selected":""}>${z}</option>`).join("")}</optgroup>`).join("")}</select><ul class="list"></ul></div></section>`;
  const f=()=>{$(".list").innerHTML=Object.values(langs).map(L=>li(L,{...L.items[cmp],zh:""},L.name)).join("")};
  $("#cmp-item").onchange=e=>{cmp=+e.target.value;f()};f();
}
let term="";
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase();
function search(){
  app.innerHTML=`<section class="band"><div class="narrow"><h1>搜尋</h1><input class="field" id="find" type="search" placeholder="中文、原文或拼音，例如：多少錢、sawatdii" aria-label="搜尋句子" value="${esc(term)}"><p id="cnt" role="status"></p><ul class="list"></ul></div></section>`;
  const Ls=Object.values(langs);let left=Ls.filter(L=>!L.words).length;
  if(left)Ls.forEach(L=>L.words||words(L).catch(()=>{}).finally(()=>{left--;if(!left&&$("#find"))f()}));
  const f=()=>{const q=norm(term.trim()),q2=q.replace(/[\s-]/g,"");const hit=q2?Object.values(langs).flatMap(L=>[...L.items,...(L.words||[])].map(x=>{x.k??=norm(x.zh+"|"+x.t+"|"+x.r);x.j??=norm("|"+x.r.replace(/\s/g,"|")+"|"+x.t+"|").replace(/[\s-]/g,"");
      // 完全相同排最前，其次開頭相同
      const e=("|"+x.k.replace(/、/g,"|")+"|"+x.j).includes("|"+q+"|")||x.j.includes("|"+q2+"|")?0:x.k.startsWith(q)||x.j.includes("|"+q2)?1:x.k.includes(q)||x.j.includes(q2)?2:9;return[L,x,e]}).filter(a=>a[2]<9)).sort((a,b)=>a[2]-b[2]):[];
    $("#cnt").textContent=q2?(hit.length?`找到 ${hit.length} 筆${hit.length>60?"，顯示前 60 筆":""}`:left?"":"找不到，換個詞試試")+(left?"　單字表載入中…":""):"";$(".list").innerHTML=hit.slice(0,60).map(([L,x])=>li(L,x,L.name)).join("")};
  $("#find").oninput=e=>{term=e.target.value;f()};f();
}

// ── 路由 ──
let keys={};
addEventListener("keydown",e=>{if(!e.target.matches("input,select")&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&keys[e.key]){e.preventDefault();keys[e.key]()}});
async function route(ev){
  turn++;au.pause();keys={};
  const [a,b="",c=""]=location.hash.slice(1).split("-"),L=Object.hasOwn(langs,a)&&langs[a],m=b.match(/^([uqvgtrcwp])(\d+)$/),u=m&&m[2]-1,h=location.hash;
  document.body.style.setProperty("--c",L?L.color:"");
  document.title=(L?L.name+"・":"")+"語言夜市";side();
  if(ev){scrollTo(0,0);app.focus({preventScroll:true})}
  if(!L)return a=="compare"?compare():a=="search"?search():home();
  if(!L.roots&&!await need(L)||h!=location.hash)return;side();
  const k=m?.[1];
  if(k=="p"&&u>=0)return patPage(L,u);
  if(k&&"uq".includes(k)&&units[u]){const U=unitSet(L,u);k=="u"?unit(L,U):quiz(L,U.xs,U)}
  else if(k=="v"&&u>=0)level(L,u);
  else if(k&&"gt".includes(k)&&u>=0){const U=wordSet(L,u);if(!U.xs.length)lang(L,"words");else k=="g"?unit(L,U):quiz(L,U.xs,U)}
  else if(k=="r"&&L.roots[u])rootPage(L,L.roots[u]);
  else if(k=="w"&&L.words[u])wordPage(L,L.words[u]);
  else if(k=="c"||b=="roots")rootList(L,u??0);
  else if(b=="quiz")practice(L,c);
  else if(b=="note")noteAll(L);
  else if(b=="order")order(L);
  else if(PG[b])lang(L,b);
  else langHome(L);
}
addEventListener("hashchange",route);route();
}
