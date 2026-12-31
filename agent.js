// 放進每個教具裡的小程式：停住、繼續、抓當下畫面。
// 原樣取自白板 physics-whiteboard v1.12.0 index.html 的 mediaAgent，兩邊要一起改。
(function mediaAgent(){
  const W=window, perf0=performance.now.bind(performance), date0=Date.now.bind(Date), raf0=W.requestAnimationFrame.bind(W), st0=W.setTimeout.bind(W), si0=W.setInterval.bind(W);
  let paused=false, at=0, off=0, n=0, q=new Map(), run=null, asked=false, late=[], anims=[], vids=[];
  // 停住時時間也停住，繼續後動畫接著走、不會跳一大段
  performance.now=()=>(paused?at:perf0())-off; Date.now=()=>Math.round(date0()-off-(paused?perf0()-at:0));
  const ask=()=>{ if(!asked&&!paused&&q.size){ asked=true; raf0(ts=>{ asked=false; if(paused) return; run=q; q=new Map(); for(const [id,f] of run){ run.delete(id); try{f(ts-off);}catch(e){ st0(()=>{throw e;}); } } run=null; ask(); }); } };
  W.requestAnimationFrame=f=>{ q.set(++n,f); ask(); return n; };
  W.cancelAnimationFrame=id=>{ q.delete(id); if(run) run.delete(id); };
  W.setInterval=(f,ms,...a)=>typeof f==='function'?si0(()=>{ if(!paused) f(...a); },ms):si0(f,ms);
  W.setTimeout=(f,ms,...a)=>{ if(typeof f!=='function') return st0(f,ms); const id=st0(()=>{ if(paused) late.push([id,()=>f(...a)]); else f(...a); },ms); return id; };
  const ct0=W.clearTimeout.bind(W); W.clearTimeout=id=>{ late=late.filter(x=>x[0]!==id); ct0(id); };
  function pause(v){ if(v===paused) return;
    if(v){ at=perf0(); paused=true; anims=document.getAnimations().filter(a=>a.playState==='running'); anims.forEach(a=>a.pause()); vids=[...document.querySelectorAll('video,audio')].filter(m=>!m.paused); vids.forEach(m=>m.pause()); }
    else { off+=perf0()-at; paused=false; anims.forEach(a=>{try{a.play();}catch(e){}}); vids.forEach(m=>m.play().catch(()=>{})); const l=late; late=[]; l.forEach(x=>st0(x[1],0)); ask(); } }
  const gc=HTMLCanvasElement.prototype.getContext; // 3D 畫布要保留內容才截得到
  HTMLCanvasElement.prototype.getContext=function(t,o){ return gc.call(this,t,/webgl/.test(t)?Object.assign({},o,{preserveDrawingBuffer:true}):o); };
  async function shot(){
    const w=innerWidth, h=innerHeight, k=Math.min(3,Math.max(2,devicePixelRatio||1),2560/w), out=document.createElement('canvas'); out.width=Math.round(w*k); out.height=Math.round(h*k);
    const g=out.getContext('2d'), bg=e=>{const c=getComputedStyle(e).backgroundColor;return /^rgba\(.*, 0\)$|^transparent$/.test(c)?'':c;};
    g.fillStyle=bg(document.documentElement)||(document.body&&bg(document.body))||'#000'; g.fillRect(0,0,out.width,out.height);
    if(typeof W.wbSnapshot==='function'){ const c=await W.wbSnapshot(); g.drawImage(c,0,0,out.width,out.height); return out; }
    try{
      const src=document.documentElement, cl=src.cloneNode(true), all=(r,s)=>[...r.querySelectorAll(s)];
      const A=all(src,'*'), B=all(cl,'*');
      A.forEach((a,i)=>{ const b=B[i], t=a.localName; try{
        if(t==='canvas'){ if(a.width&&a.height){ b.style.backgroundImage=`url(${a.toDataURL()})`; b.style.backgroundSize='100% 100%'; b.style.backgroundOrigin='content-box'; b.style.backgroundRepeat='no-repeat'; } }
        else if(t==='img'||t==='video'){ const iw=a.naturalWidth||a.videoWidth, ih=a.naturalHeight||a.videoHeight; if(iw&&!/^data:/.test(a.src)){ const c=document.createElement('canvas'); c.width=iw; c.height=ih; c.getContext('2d').drawImage(a,0,0); b.removeAttribute('srcset'); if(t==='img') b.setAttribute('src',c.toDataURL()); else b.setAttribute('poster',c.toDataURL()); } }
        else if(t==='input'){ b.setAttribute('value',a.value); a.checked?b.setAttribute('checked',''):b.removeAttribute('checked'); }
        else if(t==='textarea') b.textContent=a.value;
        else if(t==='option'){ a.selected?b.setAttribute('selected',''):b.removeAttribute('selected'); }
        if(a.scrollTop||a.scrollLeft) if(a!==document.body) [...b.children].forEach(c=>{c.style.translate=`${-a.scrollLeft}px ${-a.scrollTop}px`;});
      }catch(e){} });
      let css=''; for(const sh of document.styleSheets) try{ for(const r of sh.cssRules) css+=r.cssText+'\n'; }catch(e){}
      all(cl,'script,style,link,meta,noscript').forEach(e=>e.remove());
      const st=document.createElement('style'); st.textContent=css.replace(/:root\b/g,'html')+'\nbutton:not([data-wb-keep]),[data-wb-hide]{visibility:hidden!important}*{animation-play-state:paused!important;transition:none!important}'; (cl.querySelector('head')||cl).appendChild(st);
      if(scrollX||scrollY) cl.style.translate=`${-scrollX}px ${-scrollY}px`;
      const xml=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">${new XMLSerializer().serializeToString(cl)}</foreignObject></svg>`;
      const im=new Image(); im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml); await im.decode(); g.drawImage(im,0,0,out.width,out.height); g.getImageData(0,0,1,1); return out;
    }catch(e){ // 整頁轉不出來時，至少把畫布照位置疊起來
      const o2=document.createElement('canvas'); o2.width=out.width; o2.height=out.height; const x=o2.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,o2.width,o2.height); let ok=false;
      for(const c of document.querySelectorAll('canvas')){ const r=c.getBoundingClientRect(); if(r.width&&r.height){ x.drawImage(c,r.left*k,r.top*k,r.width*k,r.height*k); ok=true; } }
      if(!ok) throw e; return o2; }
  }
  addEventListener('message',async e=>{ if(e.source!==parent||!e.data||!e.data.wb) return; const d=e.data;
    if(d.wb==='pause') pause(true); else if(d.wb==='resume') pause(false);
    else if(d.wb==='shot'){ try{ const c=await shot(), b=await new Promise(r=>c.toBlob(r,'image/png')), buf=await b.arrayBuffer(); parent.postMessage({wb:'shot',id:d.id,buf},'*',[buf]); }catch(err){ parent.postMessage({wb:'shot',id:d.id,err:String(err&&err.message||err)},'*'); } } });
})();
