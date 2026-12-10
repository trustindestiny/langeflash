(()=>{
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let INDEX=null,CUR=null,progress=store.get('lf-progress',{}),flt={sec:null,status:'all',shuffle:false,show:false},list=[],mi=-1,cache={};
const KS=["KISIM I","KISIM II","KISIM III","KISIM IV","KISIM V"];

async function j(url){const r=await fetch(url);if(!r.ok)throw new Error(url);return r.json()}
async function chap(n){if(cache[n])return cache[n];return cache[n]=await j('data/ch'+n+'.json')}

function renderSidebar(q=''){
  const el=$('#chList');let h='',last='';
  const nq=q.trim().toLocaleLowerCase('tr');
  for(const c of INDEX.chapters){
    if(nq&&!(c.title.toLocaleLowerCase('tr').includes(nq)||String(c.no)===nq))continue;
    if(c.kisim!==last){last=c.kisim;h+=`<div class="kisim">${esc(c.kisim)} · ${esc(c.kisimTitle)}</div>`}
    const done=Object.keys(progress).filter(k=>k.startsWith(c.no+'-')&&progress[k]==='known').length;
    h+=`<button class="ch${c.cards?'':' soon'}${CUR&&CUR.no===c.no?' on':''}" data-n="${c.no}"><span class="n">${c.no}</span><span class="t">${esc(c.title)}</span><span class="c">${c.cards?(done+'/'+c.cards):'yakında'}</span></button>`;
  }
  el.innerHTML=h||'<div class="empty">Sonuç yok</div>';
}
function openMenu(o){document.body.classList.toggle('menu',o)}

function home(){
  CUR=null;$('#crumb').textContent='Lange Flash';renderSidebar($('#chSearch').value);
  const ready=INDEX.chapters.filter(c=>c.cards),total=ready.reduce((a,c)=>a+c.cards,0);
  const known=Object.values(progress).filter(v=>v==='known').length;
  let h=`<div class="hero home"><div class="ks">Morgan & Mikhail · 7. baskı</div><h1>Klinik Anesteziyoloji Flashcard</h1><div class="meta">59 bölüm · ${ready.length} bölüm hazır · ${total} kart · ${known} bildim</div></div><div class="panel"><h2>Bölümler</h2><div class="tiles">`;
  for(const c of INDEX.chapters)h+=`<button class="tile${c.cards?'':' soon'}" data-n="${c.no}" style="${c.cards?'':'opacity:.5'}"><span class="n">Bölüm ${c.no}</span><span class="tt">${esc(c.title)}</span><small>${c.cards?c.cards+' kart':'yakında'}</small></button>`;
  h+='</div></div>';$('#view').innerHTML=h;$('#view').scrollTop=0;
}

async function openChapter(n,keep){
  const meta=INDEX.chapters.find(c=>c.no===n);if(!meta)return home();
  if(!meta.cards){CUR={no:n};renderSidebar($('#chSearch').value);$('#crumb').textContent='Bölüm '+n;
    $('#view').innerHTML=`<div class="hero"><div class="ks">${esc(meta.kisim)} · ${esc(meta.kisimTitle)}</div><h1>Bölüm ${n}. ${esc(meta.title)}</h1></div><div class="empty">Bu bölümün kartları hazırlanıyor.</div>`;openMenu(false);return}
  $('#view').innerHTML='<div class="empty">Yükleniyor…</div>';
  try{CUR=await chap(n)}catch(e){$('#view').innerHTML='<div class="empty">Bölüm verisi yüklenemedi (çevrimdışı ve önbellekte yok).</div>';return}
  if(!keep)flt={sec:null,status:'all',shuffle:false,show:flt.show};
  openMenu(false);renderSidebar($('#chSearch').value);$('#crumb').textContent='Bölüm '+n+' · '+CUR.title;
  renderChapter();if(!keep)$('#view').scrollTop=0;
}
function counts(){const m={};CUR.cards.forEach(c=>m[c.sec]=(m[c.sec]||0)+1);return m}
function unk(){const m={};CUR.cards.forEach(c=>{if(progress[c.id]==='review')m[c.sec]=(m[c.sec]||0)+1});return m}
function renderChapter(){
  const c=CUR,cm=counts(),um=unk();
  const known=c.cards.filter(x=>progress[x.id]==='known').length,rev=c.cards.filter(x=>progress[x.id]==='review').length;
  let h=`<div class="hero"><div class="ks">${esc(c.kisim)} · ${esc(c.kisimTitle)}</div><h1>Bölüm ${c.no}. ${esc(c.title)}</h1><div class="meta">Kitap s. ${c.pages[0]}–${c.pages[1]} · ${c.cards.length} kart</div><div class="prog"><i style="width:${known/c.cards.length*100}%"></i></div><div class="stats"><span>✓ ${known} bildim</span><span>✗ ${rev} bilmiyorum</span><span>${c.cards.length-known-rev} yeni</span></div></div>`;
  h+=`<div class="panel"><h2>Alt başlıklar</h2><div class="topics"><button class="chip${flt.sec==null?' on':''}" data-sec="all">Tümü <b>${c.cards.length}</b></button>`;
  c.sections.forEach(s=>{if(cm[s.id])h+=`<button class="chip${flt.sec===s.id?' on':''}" data-sec="${s.id}">${esc(titleCase(s.title))} <b>${cm[s.id]}</b>${um[s.id]?`<b class="unk">✗${um[s.id]}</b>`:''}</button>`});
  h+='</div></div>';
  h+=`<div class="tools"><button class="btn${flt.show?' on':''}" id="tShow">Cevapları göster</button><button class="btn${flt.shuffle?' on':''}" id="tShuf">⇄ Karıştır</button><button class="btn${flt.status==='review'?' on':''}" id="tRev">✗ Sadece bilmediklerim</button><button class="btn${flt.status==='new'?' on':''}" id="tNew">Sadece yeni</button><button class="btn" id="tReset">Sıfırla</button></div>`;
  list=c.cards.filter(x=>(flt.sec==null||x.sec===flt.sec)&&(flt.status==='all'||(flt.status==='review'&&progress[x.id]==='review')||(flt.status==='new'&&!progress[x.id])));
  if(flt.shuffle)list=shuffle(list.slice());
  h+=`<div class="grid${flt.show?' show':''}" id="grid">`;
  list.forEach((x,i)=>{const st=progress[x.id]||'';h+=`<div class="card ${st}" data-i="${i}"><div class="top"><span class="tag">${esc(x.topic)}</span><span>${esc(titleCase(c.sections[x.sec].title))}</span></div><button class="qq" data-open="${i}">${esc(x.q)}</button><div class="ans">${esc(x.a)}</div><div class="row"><button class="mini" data-peek="${i}">Cevap</button><button class="mini" data-ok="${i}">✓ Bildim</button><button class="mini" data-rv="${i}">✗ Bilmiyorum</button></div></div>`});
  h+='</div>';if(!list.length)h+='<div class="empty">Bu filtrede kart yok.</div>';
  const top=$('#view').scrollTop;$('#view').innerHTML=h;$('#view').scrollTop=top;
}
function titleCase(s){if(s!==s.toLocaleUpperCase('tr'))return s;return s.toLocaleLowerCase('tr').replace(/(^|[\s(\/-])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase('tr'))}
function shuffle(a){for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a}
function mark(id,v){if(progress[id]===v)delete progress[id];else progress[id]=v;store.set('lf-progress',progress)}

function markup(text,hls){
  const ranges=[];
  for(const h of hls){let i=text.indexOf(h);if(i>=0)ranges.push([i,i+h.length])}
  ranges.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const r of ranges){const l=merged[merged.length-1];if(l&&r[0]<=l[1])l[1]=Math.max(l[1],r[1]);else merged.push(r.slice())}
  let out='',p=0;for(const [a,b] of merged){out+=esc(text.slice(p,a))+'<mark>'+esc(text.slice(a,b))+'</mark>';p=b}
  return (out+esc(text.slice(p))).replace(/\n/g,'<br>');
}
function tbText(b){return [b.cap||'',(new DOMParser().parseFromString(b.html,'text/html').body.textContent||'').replace(/\s+/g,' '),b.note||''].join(' \n ')}
function markTables(hls){
  document.querySelectorAll('#mBody .tbs td,#mBody .tbs th,#mBody figcaption,#mBody figure small').forEach(el=>{
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
    nodes.forEach(n=>{const t=n.nodeValue;let hit=null;for(const h of hls){const i=t.indexOf(h);if(i>=0){hit=[i,i+h.length];break}}
      if(hit){const sp=document.createElement('span');sp.innerHTML=esc(t.slice(0,hit[0]))+'<mark>'+esc(t.slice(hit[0],hit[1]))+'</mark>'+esc(t.slice(hit[1]));n.replaceWith(sp)}});
  });
}
function markSpan(hls){
  document.querySelectorAll('#mBody .tbs table').forEach(tb=>{
    const cells=[...tb.querySelectorAll('td,th')];if(!cells.length||tb.querySelector('mark'))return;
    const tx=cells.map(c=>c.textContent.replace(/\s+/g,' ').trim());let pos=[],j='';
    tx.forEach(t=>{pos.push([j.length,j.length+t.length]);j+=t+' '});
    for(const h of hls){const i=j.indexOf(h);if(i<0)continue;const e=i+h.length;
      cells.forEach((c,k)=>{if(tx[k]&&pos[k][0]<e&&pos[k][1]>i)c.innerHTML='<mark>'+c.innerHTML+'</mark>'})}
  });
}
function openCard(i){
  mi=i;const card=list[i],s=CUR.sections[card.sec];
  $('#mTitle').textContent='Bölüm '+CUR.no+' · '+titleCase(s.title);
  $('#mSub').textContent='Kart '+(i+1)+'/'+list.length;
  $('#mTopic').textContent=card.topic;$('#mQ').textContent=card.q;$('#mA').textContent=card.a;
  const B=s.blocks,has=(t)=>card.hl.some(h=>t.includes(h));
  const isHit=b=>b.t==='p'?has(b.x):b.t==='tb'?has(tbText(b)):false;
  const hit=B.map((b,k)=>isHit(b)?k:-1).filter(k=>k>=0);
  const full=!!window.__full||!hit.length;
  const show=new Set();
  if(full)B.forEach((_,k)=>show.add(k));
  else hit.forEach(k=>{show.add(k);for(let j=k-1;j>=0;j--){if(B[j].t==='h'){show.add(j);break}}});
  let html='';B.forEach((b,k)=>{if(!show.has(k))return;
    if(b.t==='h')html+='<h4 class="hd">'+esc(b.x)+'</h4>';
    else if(b.t==='p')html+='<p>'+markup(b.x,card.hl)+'</p>';
    else html+='<figure class="tbw">'+(b.cap?'<figcaption>'+esc(b.cap)+'</figcaption>':'')+'<div class="tbs">'+b.html+'</div>'+(b.note?'<small>'+esc(b.note)+'</small>':'')+'</figure>'});
  const np=B.filter(b=>b.t!=='h').length;
  $('#mBody').innerHTML=html+(hit.length&&np>hit.length?'<button class="btn" id="mToggle" style="margin-top:6px">'+(window.__full?'Sadece ilgili kısmı göster':'Tüm alt başlığı göster ('+np+' blok)')+'</button>':'');
  markTables(card.hl);markSpan(card.hl);
  $('#modal').hidden=false;document.body.style.overflow='hidden';
  requestAnimationFrame(()=>{const b=$('#mBody');let fs=16;b.style.fontSize=fs+'px';b.style.lineHeight='1.6';
    while(b.scrollHeight>b.clientHeight+1&&fs>10.5){fs-=.5;b.style.fontSize=fs+'px';b.style.lineHeight=fs<13?'1.45':'1.55'}
    b.scrollTop=0;if(b.scrollHeight>b.clientHeight+1){const m=$('#mBody mark');if(m)b.scrollTop=Math.max(0,m.offsetTop-b.offsetTop-40)}});
  $('#mKnown').style.opacity=progress[card.id]==='known'?.6:1;$('#mReview').style.opacity=progress[card.id]==='review'?.6:1;
}
function closeModal(){window.__full=false;$('#modal').hidden=true;document.body.style.overflow='';renderChapter();renderSidebar($('#chSearch').value)}
function step(d){const n=mi+d;if(n>=0&&n<list.length)openCard(n)}

document.addEventListener('click',e=>{
  const t=e.target.closest('button,.scrim');if(!t)return;
  if(t.classList.contains('scrim'))return openMenu(false);
  if(t.id==='menuBtn')return openMenu(true);
  if(t.dataset.n&&(t.classList.contains('ch')||t.classList.contains('tile')))return location.hash='#/ch/'+t.dataset.n;
  if(t.dataset.sec!==undefined){flt.sec=t.dataset.sec==='all'?null:+t.dataset.sec;return renderChapter()}
  if(t.id==='tShow'){flt.show=!flt.show;return renderChapter()}
  if(t.id==='tShuf'){flt.shuffle=!flt.shuffle;return renderChapter()}
  if(t.id==='tRev'){flt.status=flt.status==='review'?'all':'review';return renderChapter()}
  if(t.id==='tNew'){flt.status=flt.status==='new'?'all':'new';return renderChapter()}
  if(t.id==='tReset'){if(confirm('Bu bölümdeki işaretler sıfırlansın mı?')){CUR.cards.forEach(c=>delete progress[c.id]);store.set('lf-progress',progress);renderChapter();renderSidebar($('#chSearch').value)}return}
  if(t.dataset.open!==undefined)return openCard(+t.dataset.open);
  if(t.dataset.peek!==undefined){t.closest('.card').classList.toggle('open');return}
  if(t.dataset.ok!==undefined){mark(list[+t.dataset.ok].id,'known');renderChapter();return renderSidebar($('#chSearch').value)}
  if(t.dataset.rv!==undefined){mark(list[+t.dataset.rv].id,'review');return renderChapter()}
  if(t.id==='mToggle'){window.__full=!window.__full;return openCard(mi)}
  if(t.id==='mClose')return closeModal();
  if(t.id==='mPrev')return step(-1);if(t.id==='mNext')return step(1);
  if(t.id==='mKnown'){mark(list[mi].id,'known');openCard(mi);if(mi<list.length-1)step(1);return}
  if(t.id==='mReview'){mark(list[mi].id,'review');openCard(mi);if(mi<list.length-1)step(1);return}
});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if($('#modal').hidden)return;if(e.key==='Escape')closeModal();if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});
$('#chSearch').addEventListener('input',e=>renderSidebar(e.target.value));
document.querySelector('.brand').addEventListener('click',()=>location.hash='#/');
function route(){const m=location.hash.match(/#\/ch\/(\d+)/);if(m)openChapter(+m[1]);else{home();openMenu(false)}}
window.addEventListener('hashchange',route);
document.documentElement.dataset.theme='light';
(async()=>{
  try{INDEX=await j('data/index.json')}catch(e){$('#view').innerHTML='<div class="empty">Veri yüklenemedi.</div>';return}
  renderSidebar();route();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

// --- Uygulama olarak yükleme + çevrimdışı indirme ---
(()=>{
  const st=$('#offStat'),bo=$('#btnOffline'),bi=$('#btnInstall');
  let dp=null;
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const total=()=>INDEX.chapters.filter(c=>c.cards).map(c=>c.no);
  function msg(t){st.innerHTML=t}
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;bi.hidden=false});
  window.addEventListener('appinstalled',()=>{bi.hidden=true;msg('Uygulama yüklendi.')});
  if(isIOS&&!standalone){bi.hidden=false}
  bi.addEventListener('click',async()=>{
    if(dp){dp.prompt();await dp.userChoice;dp=null;bi.hidden=true}
    else if(isIOS)alert('iPhone/iPad: Safari’de Paylaş (⬆) düğmesine dokun → “Ana Ekrana Ekle”.');
  });
  async function offline(){
    const ns=total();let ok=0,fail=0;bo.disabled=true;
    for(const n of ns){
      try{const r=await fetch('data/ch'+n+'.json');if(!r.ok)throw 0;await r.arrayBuffer();ok++}catch(e){fail++}
      msg('İndiriliyor… '+(ok+fail)+'/'+ns.length+'<div class="bar"><i style="width:'+Math.round((ok+fail)/ns.length*100)+'%"></i></div>');
    }
    bo.disabled=false;
    if(fail){msg('Tamamlanamadı: '+fail+' bölüm inmedi. İnternet açıkken tekrar dene.')}
    else{store.set('lf-offline',Date.now());msg('✓ '+ok+' bölümün tamamı cihazda. İnternetsiz çalışır.')}
  }
  bo.addEventListener('click',offline);
  const had=store.get('lf-offline',0);
  if(had)msg('✓ Çevrimdışı kullanıma hazır.');
  else if(standalone||dp===null&&navigator.onLine)msg('Bir kez indir, sonra internetsiz kullan.');
  if(standalone)bi.hidden=true;
  // yüklü uygulamada ilk açılışta sessizce hepsini indir
  if(standalone&&!had&&navigator.onLine)setTimeout(offline,3000);
})();
})();
})();
