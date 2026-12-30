/* Catalogue, reader, checkout card and routing. The 3D hall (hall.js) is optional: everything works without it. */
{
const L=window.LIBRARY, $=id=>document.getElementById(id), B=document.body;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topic=id=>L.topics.find(t=>t.id===id), all=[...L.books.map(b=>(b.id='book-'+b.id,b)),...L.theses], byId=new Map(all.map(b=>[b.id,b]));
const who=b=>b.thesis?b.a.join(', '):b.a, when=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
const year=b=>b.d.slice(0,4), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=()=>matchMedia('(pointer:coarse)').matches||innerWidth<760,mark=()=>B.classList.toggle('touch',touch());mark();addEventListener('resize',mark);
let hall=null, loading=null, current=null, filter='all';

/* sound: made in the browser, no files */
let ac=null, sound=true;
const tone=(f,t,d,v)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+t+d);o.connect(g).connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+d)};
const noise=(d,f,v)=>{const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)**2;const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;q.type='bandpass';q.frequency.value=f;g.gain.value=v;s.connect(q).connect(g).connect(ac.destination);s.start()};
const play=k=>{if(!sound)return;try{ac=ac||new AudioContext();ac.resume();
  if(k==='bell'){tone(2093,0,1.6,.12);tone(4190,0,.9,.05);tone(5640,0,.5,.03)}
  if(k==='page')noise(.32,2600,.35);
  if(k==='stamp'){tone(90,0,.12,.5);noise(.06,500,.6)}
  if(k==='bubble'){tone(420,0,.08,.1);tone(620,.09,.08,.1);tone(880,.18,.1,.08)}
}catch(e){}};

/* checkout card, kept in this browser only */
const KEY='kthq-library-card';let card=[];
try{card=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}
card=Array.isArray(card)?card.filter(c=>c&&byId.has(c.id)):[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(card))}catch(e){}$('cardN').textContent=card.length};save();
function showCard(){
  $('cardBody').innerHTML=`<div class="slip"><h2 id="cH">Checkout card</h2>${card.length?`<table><thead><tr><th>Book</th><th>Stamped</th></tr></thead><tbody>${card.map(c=>`<tr><td><button class="t" data-open="${c.id}">${esc(byId.get(c.id).t)}</button></td><td class="st">${esc(c.on)}</td></tr>`).join('')}</tbody></table><p class="small">No due dates. The card is saved in this browser only.</p>`:'<p style="margin:14px 0">Nothing stamped yet. Open a book and press “Stamp my card” to keep it on your list.</p>'}<p style="margin-top:14px"><button data-shut>Close</button></p></div>`;
  if(!$('card').open)$('card').showModal();
}

/* some in-app browsers have no clipboard API */
async function copy(text,near){try{await navigator.clipboard.writeText(text);return true}catch(e){}const a=document.createElement('textarea');a.value=text;a.readOnly=true;a.style.cssText='position:fixed;opacity:0';near.after(a);a.select();a.setSelectionRange(0,text.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();return ok}
/* reader */
const laurel='<svg viewBox="0 0 80 60" fill="none" stroke="#8e2430" stroke-width="2" aria-hidden="true"><path d="M40 56C18 52 8 34 14 10M40 56c22-4 32-22 26-46"/>'+[0,1,2,3,4].map(i=>{const y=16+i*8,x=13+i*i*.9;return `<path fill="#8e2430" stroke="none" d="M${x} ${y}q-12-2-12-11q10 1 12 11M${80-x} ${y}q12-2 12-11q-10 1-12 11"/>`}).join('')+'</svg>';
function related(b){const w=new Set(b.t.toLowerCase().match(/[a-z]{5,}/g));const s=x=>[...new Set(x.t.toLowerCase().match(/[a-z]{5,}/g))].filter(k=>w.has(k)).length+(x.topic===b.topic?1.5:0)+(x.thesis!==b.thesis?.4:0);return all.filter(x=>x!==b&&x.t!==b.t).map(x=>[s(x),x]).sort((p,q)=>q[0]-p[0]).slice(0,3).map(x=>x[1])}
let absP=null;const abstracts=()=>absP=absP||fetch('library/abstracts.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{absP=null;throw e});
const cite=b=>`${b.a.join(', ')}. (${year(b)}). ${b.t}. Naval Postgraduate School, NPS Graduate Student Theses & Reports. ${b.url}`;
function render(b){
  const tp=topic(b.topic),on=card.some(c=>c.id===b.id),long=b.t.length>60?' class="long"':'';
  const left=b.thesis?`<div class="plate">${laurel}<p class="small">Written by</p><p class="names">${b.a.map(esc).join('<br>')}</p><h2 id="rT"${long}>${esc(b.t)}</h2><p class="small">Naval Postgraduate School, ${when(b.d)}</p></div>`
   :`<h2 id="rT"${long}>${esc(b.t)}</h2>${b.s?`<p>${esc(b.s)}</p>`:''}<p class="who">${esc(b.a)}</p><p class="small">${esc(b.y)}</p>`;
  const home=b.sec?`<h3>On the shelf</h3><p>${esc(b.sec)}. ${esc(b.secNote)}</p>`:`<h3>Reach for it when</h3><p>${esc(b.use)}</p>`,cur=b.cur||(b.access==='borrow'?'Commercial book. Check for the newest edition when you borrow it.':b.status==='current'?'Posted by its publisher as the working version when we shelved it in December 2026.':b.status==='older'?'Written before the FAR overhaul. The thinking holds up better than the citations, so check the cites against the current text.':'');
  const libby='<p class="small">Free with a DoD MWR Libraries sign-in. <a href="working-theory/shelf.html" target="_blank" rel="noopener">Who can use it and how to set it up</a>.</p>';
  const facts=b.thesis?`<h3>On the shelf</h3><p>Graduate Wing, filed under ${esc(tp.name)}.</p><h3>Abstract</h3><p id="abs" class="abs">Loading…</p>`
   :`<h3>What it covers</h3><p>${esc(b.about)}</p>${home}${cur?`<h3>Currency</h3><p>${esc(cur)}</p>`:''}`;
  $('spread').innerHTML=`<div class="spread" style="--c:${tp.hue}"><div class="pg">${left}</div><div class="pg">${facts}
   <div class="row"><a class="btn main" href="${esc(b.url)}" target="_blank" rel="noopener">${b.thesis?'Read it at NPS':({borrow:'Find a copy to borrow',libby:'Borrow it free on Libby',store:'See it at the publisher',listing:'See the book listing'})[b.access]||'Read it free'}</a><button data-stamp>${on?'Remove from my card':'Stamp my card'}</button></div>
   ${b.access==='libby'?libby:''}${b.cited?`<h3>Shows up in</h3><p>${b.cited.map(([h,t])=>`<a href="${esc(h)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('<br>')}</p>`:''}${b.retitled?'<p class="small">NPS lists this paper under a different title. The title here is from the paper itself.</p>':''}${b.thesis?`<div class="row"><button data-copy="link">Copy link to this thesis</button><button data-copy="cite">Copy citation</button></div><p class="small">Is this yours? <a href="https://kthq.org/contact.html" target="_blank" rel="noopener">Tell us</a> if anything on this page should change.</p>`:''}
   <h3>Shelved nearby</h3><ul class="more">${related(b).map(r=>`<li><button data-open="${r.id}">${esc(r.t)}</button></li>`).join('')}</ul>
   <button class="shut" data-shut>Put it back</button></div></div>`;
  if(b.thesis)abstracts().then(x=>{if(current===b)$('abs').textContent=x[b.n]||'No abstract here. Open the full text at NPS.'},()=>{if(current===b)$('abs').textContent='The abstract did not load. It is on the NPS record.'});
  if(!$('reader').open)$('reader').showModal();$('reader').scrollTop=0;
}
async function openBook(id,fromHash){
  const b=byId.get(id);if(!b)return;
  if($('card').open)$('card').close();
  const swap=$('reader').open;current=b;play('page');
  if(!fromHash)history[swap?'replaceState':'pushState']({book:id},'','#'+id);
  if(hall&&B.classList.contains('walking')&&!swap)await hall.pull(id);
  if(current===b)render(b);
}
let popped=false;/* the phone's Back button closes the book instead of leaving the page */
addEventListener('popstate',()=>{if($('reader').open&&!byId.has(location.hash.slice(1))){popped=true;$('reader').close()}});
$('reader').addEventListener('close',()=>{current=null;if(popped)popped=false;else if(history.state?.book)history.back();else history.replaceState(null,'',location.pathname+location.search);play('page');if(hall)hall.putBack()});
for(const d of ['reader','card'])$(d).addEventListener('click',e=>{
  const t=e.target.closest('button');if(e.target===$(d))return $(d).close();if(!t)return;
  if('shut' in t.dataset)return $(d).close();
  if(t.dataset.open)return openBook(t.dataset.open);
  if('stamp' in t.dataset){const i=card.findIndex(c=>c.id===current.id);if(i>=0)card.splice(i,1);else{card.push({id:current.id,on:new Date().toLocaleDateString('en-US',{day:'2-digit',month:'short',year:'numeric'})});play('stamp')}save();t.textContent=i>=0?'Stamp my card':'Remove from my card'}
  if(t.dataset.copy){const text=t.dataset.copy==='cite'?cite(current):location.origin+location.pathname+'#'+current.id,old=t.textContent;copy(text,t).then(ok=>t.textContent=ok?'Copied':'Copying is blocked here').then(()=>setTimeout(()=>t.textContent=old,1800))}
});

/* catalogue */
$('chips').innerHTML=[['all','Everything'],...L.topics.map(t=>[t.id,t.name]),['theses','Graduate Wing']].map(([i,n])=>`<button type="button" data-f="${i}">${esc(n)}</button>`).join('');
$('chips').onclick=e=>{const b=e.target.closest('button');if(b){filter=b.dataset.f;list()}};
$('q').oninput=()=>list();
/* the theses can be narrowed by topic and year */
let byTopic='',byYear='';
$('fTopic').onchange=e=>{byTopic=e.target.value;list()};$('fYear').onchange=e=>{byYear=e.target.value;list()};
function refine(found){$('refine').hidden=filter!=='theses';if(filter!=='theses')return;const opts=(el,first,rows,now)=>{el.innerHTML=`<option value="">${first}</option>`+rows.map(([v,n,c])=>`<option value="${v}"${v===now?' selected':''}>${esc(n)} (${c})</option>`).join('')};
  const T=found.filter(b=>!byYear||year(b)===byYear),Y=found.filter(b=>!byTopic||b.topic===byTopic),n=(a,f)=>a.filter(f).length;
  opts($('fTopic'),'All topics',L.topics.map(t=>[t.id,t.name,n(T,b=>b.topic===t.id)]).filter(r=>r[2]||r[0]===byTopic),byTopic);
  opts($('fYear'),'All years',[...new Set(L.theses.map(year))].sort().reverse().map(y=>[y,y,n(Y,b=>year(b)===y)]).filter(r=>r[2]||r[0]===byYear),byYear)}
function list(){
  const words=$('q').value.toLowerCase().split(/\s+/).filter(Boolean);
  for(const b of $('chips').children){const on=b.dataset.f===filter;b.setAttribute('aria-pressed',on);if(on)requestAnimationFrame(()=>$('chips').scrollTo({left:b.offsetLeft-$('chips').offsetLeft-60}))}
  const found=all.filter(b=>(filter==='all'||(filter==='theses'?b.thesis:b.topic===filter))&&words.every(w=>[b.t,b.s,who(b),b.y,b.d,b.about,b.sec,topic(b.topic).name].join(' ').toLowerCase().includes(w)));refine(found);
  const only=filter==='theses',hit=only?found.filter(b=>(!byTopic||b.topic===byTopic)&&(!byYear||year(b)===byYear)).sort((a,b)=>b.d<a.d?-1:b.d>a.d?1:0):found;
  const row=b=>`<li><button type="button" data-id="${b.id}" style="--c:${topic(b.topic).hue}"><i></i><span><b>${esc(b.t)}</b><span>${esc(who(b))}</span><span>${b.thesis?when(b.d):esc(b.y)}${b.access==='borrow'?', borrow':b.sec?'':!b.thesis&&b.status==='older'?', predates the FAR overhaul':''}</span></span></button></li>`;
  const sec=(h,x)=>x.length?`<h3>${esc(h)}</h3><ul>${x.map(row).join('')}</ul>`:'';
  $('count').textContent=hit.length?only?`${hit.length} ${hit.length===1?'thesis':'theses'}, newest first`:`${hit.filter(b=>!b.thesis).length} books and ${hit.filter(b=>b.thesis).length} theses`:'Nothing matches. Try one word, or a last name.';
  $('list').innerHTML=only?[...new Set(hit.map(year))].map(y=>sec(y,hit.filter(b=>year(b)===y))).join(''):L.topics.map(t=>sec(t.name,hit.filter(b=>!b.thesis&&b.topic===t.id))).join('')+sec('The Graduate Wing: NPS theses',hit.filter(b=>b.thesis));
}
$('list').onclick=e=>{const b=e.target.closest('button');if(b)openBook(b.dataset.id)};list();

/* views */
function view(v){B.classList.remove('intro','walking','list');B.classList.add(v);$('bWalk').hidden=v==='walking';$('bList').hidden=v==='list';if(hall)hall.active(v!=='list');scrollTo(0,0)}
const showList=()=>{view('list');$('catalogue').focus()};
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
function load(){return loading=loading||(async()=>{
  $('loadNote').textContent='Turning on the lamps…';
  const c=document.createElement('canvas');if(!c.getContext('webgl2'))throw Error('no webgl2');
  if(!window.THREE)await script('top-priority/play/lib/three.js');await script('library/hall.js?v=4');
  await Promise.all(['40px "Libre Caslon Display"','600 20px "Libre Franklin"'].map(f=>document.fonts.load(f))).catch(()=>{});
  await new Promise(r=>setTimeout(r,30));
  hall=window.Hall($('hall'),{L,all,topic,who,calm,play,tip:$('tip'),touch,onMove:hint,onLost:()=>{hall=null;fromHall=0;loading=null;B.classList.remove('has3d');showList();$('count').textContent='This phone ran out of room for the 3D hall. Every book is here in the catalogue.'},
    onBook:id=>openBook(id),onPeek:id=>peek(id,true),onPlace:p=>{peek(null);strip(p);sheet(false);if(p.id!=='desk')hint();$('where').innerHTML=`${esc(p.name)}${p.line?`<small>${esc(p.line)}</small>`:''}`;const w=p.wing||p.id==='wing';for(const b of $('places').children){b.setAttribute('aria-current',b.dataset.p===p.id);if('wing' in b.dataset)b.hidden=!w;else if('shelf' in b.dataset)b.hidden=!!w}},
    onThing:k=>{if(k==='bell'){play('bell');setTimeout(()=>openBook(all[Math.random()*all.length|0].id),500)}if(k==='cards')toList();if(k==='ollie')play('bubble')}});
  window.kthqHall=hall;
  $('places').innerHTML=hall.places.map(p=>`<button type="button" data-p="${p.id}"${p.wing?' data-wing hidden':L.topics.some(t=>t.id===p.id)?' data-shelf':''}>${esc(p.name)}</button>`).join('')+'<button type="button" data-p="author" data-wing hidden>Find an author</button><button type="button" data-p="surprise">Surprise me</button>';
  new ResizeObserver(()=>{if(hall)hall.inset(B.classList.contains('touch')&&B.classList.contains('walking')&&innerHeight>innerWidth?($('walk').offsetHeight-50)/2:0)}).observe($('walk'));
  B.classList.add('has3d');$('loadNote').textContent='';
})().catch(e=>{console.error(e);loading=null;$('loadNote').textContent='The 3D hall will not run in this browser. The catalogue has every book.';throw e})}
/* phone controls */
let hints=0;function hint(){if(++hints===6)$('help').hidden=true}
function sheet(on){B.classList.toggle('sheet',on);$('bAll').setAttribute('aria-expanded',on);$('bAll').textContent=on?'Close':'All shelves'}
function strip(p){const x=p.books||[];const w=p.wing||p.id==='wing';$('strip').hidden=!x.length&&!w;$('strip').innerHTML=(w?`<button type="button" class="all" data-browse><b>See all ${L.theses.length} theses in a list</b><span>By topic or year</span></button>`:'')+x.map(b=>`<button type="button" data-id="${b.id}" style="--c:${b.thesis?'#1d2f4d':topic(b.topic).hue}"><b>${esc(b.t)}</b><span>${esc(who(b))}</span></button>`).join('');$('strip').scrollLeft=0}
/* peek: slide a book out and show its full title without opening it */
let peeked=null,swiping=false;
function peek(id,scroll){peeked=id;if(hall)hall.peek(id);const b=byId.get(id);$('peek').hidden=!b;$('where').hidden=!!b;let c=null;for(const x of $('strip').children){const on=!!b&&x.dataset.id===id;x.classList.toggle('on',on);if(on)c=x}
  if(!b)return;$('peek').innerHTML=`<span><b${b.t.length>165?' class="long xl"':b.t.length>105?' class="long"':''}>${esc(b.t)}</b><small>${esc(who(b))}, ${b.thesis?year(b):esc(b.y)}</small></span><i>Open</i>`;$('help').hidden=true;
  if(scroll&&c){swiping=false;$('strip').scrollTo({left:c.offsetLeft-($('strip').clientWidth-c.offsetWidth)/2,behavior:calm?'auto':'smooth'})}}
$('peek').onclick=()=>peeked&&openBook(peeked);
/* swiping the cards slides out each matching book on the shelf */
for(const n of ['touchstart','wheel'])$('strip').addEventListener(n,()=>swiping=true,{passive:true});
$('strip').addEventListener('scroll',()=>{if(!swiping)return;const s=$('strip'),x=s.scrollLeft+s.clientWidth*s.scrollLeft/Math.max(1,s.scrollWidth-s.clientWidth),c=[...s.children].find(c=>c.offsetLeft+c.offsetWidth+4>x);if(c&&c.dataset.id&&c.dataset.id!==peeked)peek(c.dataset.id)},{passive:true});
$('strip').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('browse' in b.dataset)browse('theses');else openBook(b.dataset.id)};
/* open the catalogue from the hall; Back returns to the same shelf */
let fromHall=0;
function toList(){if(B.classList.contains('walking')){fromHall=Date.now();history.pushState({list:fromHall},'')}showList()}
function browse(f){filter=f;$('q').value='';list();toList()}
addEventListener('popstate',()=>{const s=history.state;if(hall&&fromHall&&B.classList.contains('list')&&s?.list!==fromHall&&!s?.book&&!byId.has(location.hash.slice(1))){fromHall=0;view('walking')}});
$('bPrev').onclick=()=>hall.step(-1);$('bNext').onclick=()=>hall.step(1);$('bAll').onclick=()=>sheet(!B.classList.contains('sheet'));
$('places').onclick=e=>{const b=e.target.closest('button');if(!b)return;sheet(false);if(b.dataset.p==='author'){browse('theses');$('q').focus()}else if(b.dataset.p==='surprise'){play('bell');openBook(all[Math.random()*all.length|0].id)}else hall.go(b.dataset.p)};
if(touch())$('help').textContent='Tap a shelf to walk there. Tap a book for its title, or hold and slide along the shelf.';
let been=false;
const enter=()=>load().then(()=>{view('walking');if(!been)hall.go('desk');been=true},()=>{if(!B.classList.contains('intro'))showList()});
$('enter').onclick=enter;$('bWalk').onclick=()=>hall&&fromHall?history.back():enter();$('toList').onclick=$('bList').onclick=toList;$('bCard').onclick=showCard;
$('bSound').onclick=()=>{sound=!sound;$('bSound').textContent=sound?'Sound on':'Sound off';$('bSound').setAttribute('aria-pressed',sound)};
document.querySelector('.skip').onclick=e=>{e.preventDefault();showList()};
const route=()=>{const id=location.hash.slice(1);if(byId.has(id)){if(B.classList.contains('intro'))view('list');openBook(id,true)}else if(id==='catalogue')showList()};
addEventListener('hashchange',route);
if(innerWidth>=800&&!navigator.connection?.saveData&&!location.hash)load().catch(()=>{});
route();
}
