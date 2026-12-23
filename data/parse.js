// 把各語言檔的簡寫文字轉成物件，並列出需要發音的句子
(LM=>{
  const cut=(s,ks)=>s.split("\n").map(l=>{const p=l.split("|");return Object.fromEntries(ks.map((k,i)=>[k,(p[i]||"").trim()]))});
  const zh=LM.units.flatMap((u,i)=>u.zh.map((z,j)=>({zh:z,u:i,id:i*10+j})));
  for(const [k,L] of Object.entries(LM.langs)){
    L.key=k;
    L.items=cut(L.items,["t","r","n"]).map((x,i)=>({...x,...zh[i]}));
    L.letters=cut(L.letters,["ch","snd","say","mean"]);
    L.grammar=cut(L.grammar,["h","b","t","r","zh"]);
    L.dialog.lines=cut(L.dialog.lines,["who","seg","r","zh"]).map(x=>{
      const seg=x.seg.split("/").map(s=>s.trim());return{...x,seg,t:seg.join(L.nospace?"":" ")}});
    // [文字, 是否男聲]
    L.clips=()=>[...L.items.map(x=>[x.t,0]),...L.letters.map(x=>[x.say,0]),...L.grammar.map(x=>[x.t.split("→").pop().trim(),0]),
      ...L.dialog.lines.map(x=>[x.t,x.who=="B"?1:0]),[L.hi,0]];
  }
  // 單字表每行：單字|拼音|中文|詞性
  LM.addWords=L=>L.words=cut(LM.words[L.key].trim(),["t","r","zh","n"]).map((x,i)=>({...x,id:":"+x.t,w:Math.floor(i/100)}));
})(window.LM);
