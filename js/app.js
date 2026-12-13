/* Motiondex · https://github.com/josefloresdesign/motiondex
   Data lives in data/animations.json and data/psychology.json. */
function boot(DATA){
  const A=DATA.animations, SOURCES=DATA.sources;
  const PSY_RESEARCH=DATA.psychology.research, PSY_LAWS=DATA.psychology.laws;
  /* ===== State & facets ===== */
  const $=s=>document.querySelector(s);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const state={q:'',cat:null,sort:'rec',f:{plat:new Set(),tech:new Set(),beh:new Set(),deps:new Set()}};
  function stackTech(l){if(/swift/i.test(l))return'SwiftUI';if(/flutter/i.test(l))return'Flutter';if(/compose/i.test(l))return'Compose';if(/native/i.test(l))return'React Native';if(/tailwind/i.test(l))return'Tailwind';if(/^css$|animate\.css/i.test(l))return'CSS';if(/react|motion/i.test(l))return'React';if(/gsap|anime/i.test(l))return'JavaScript';if(/web component/i.test(l))return'Web Components';return l}
  function stackDeps(a,i){const s=a.stacks[i];return s.deps||(i===0?a.deps:[])}
  const FACETS=[
   {key:'plat',title:'Platform',hint:'Where you use it',get:a=>a.plat,order:['Web','App']},
   {key:'tech',title:'Technology',hint:'Your stack, including translated versions',get:a=>[...new Set([a.tech,...a.stacks.map(s=>stackTech(s.label))])],limit:7},
   {key:'beh',title:'Behavior',hint:'How it runs in your product',get:a=>[a.beh],order:['Loop','Once','On interaction']},
   {key:'deps',title:'Install',hint:'“No dependencies” means at least one version needs nothing installed',get:a=>[a.stacks.some((s,i)=>!stackDeps(a,i).length)?'No dependencies':'With dependencies'],order:['No dependencies','With dependencies']},
  ];
  function techIndex(a){const sel=state.f.tech;if(!sel.size)return 0;const i=a.stacks.findIndex(s=>sel.has(stackTech(s.label)));return i<0?0:i}
  const CATS=['Originals',...new Set(A.map(a=>a.cat).filter(c=>c!=='Originals'))];
  let techOpen=false;

  function matches(a,skip){
    if(state.q&&!qMatch(hay(a),state.q))return false;
    if(skip!=='cat'&&state.cat&&a.cat!==state.cat)return false;
    for(const F of FACETS){if(F.key===skip)continue;const sel=state.f[F.key];if(sel.size&&!F.get(a).some(v=>sel.has(v)))return false}
    return true;
  }
  function countFor(key,val){return A.filter(a=>matches(a,key)&&(key==='cat'?a.cat===val:FACETS.find(F=>F.key===key).get(a).includes(val))).length}
  function activeCount(){return Object.values(state.f).reduce((n,s)=>n+s.size,0)+(state.cat?1:0)}

  function renderCats(){
    const el=$('#cats');const all=A.filter(a=>matches(a,'cat')).length;el.innerHTML='';
    const mk=(label,val,n)=>{const b=document.createElement('button');b.className='cat';b.type='button';b.setAttribute('aria-pressed',state.cat===val);b.innerHTML=esc(label)+(val==='Originals'?' <span class="beta">Beta</span>':'');b.disabled=n===0&&state.cat!==val;b.onclick=()=>{state.cat=val;update()};el.appendChild(b)};
    mk('All',null,all);CATS.forEach(c=>mk(c,c,countFor('cat',c)));
  }
  function renderFacets(container,idp){
    container.innerHTML='';
    FACETS.forEach(F=>{
      const vals=F.order||[...new Set(A.flatMap(F.get))].sort((x,y)=>countFor(F.key,y)-countFor(F.key,x)||x.localeCompare(y));
      const d=document.createElement('details');d.className='fgroup';d.open=true;
      d.innerHTML='<summary>'+F.title+'</summary>'+(F.hint?'<p class="hint">'+F.hint+'</p>':'');
      const lim=F.limit&&!techOpen?F.limit:Infinity;
      vals.filter((v,i)=>i<lim||state.f[F.key].has(v)).forEach(v=>{
        const n=countFor(F.key,v);const id=idp+F.key+'-'+v.replace(/\W+/g,'');
        const l=document.createElement('label');l.className='opt'+(n===0&&!state.f[F.key].has(v)?' zero':'');l.htmlFor=id;
        l.innerHTML='<input type="checkbox" id="'+id+'"'+(state.f[F.key].has(v)?' checked':'')+'><span>'+esc(v)+'</span>';
        l.querySelector('input').onchange=e=>{e.target.checked?state.f[F.key].add(v):state.f[F.key].delete(v);update()};
        d.appendChild(l);
      });
      if(F.limit&&vals.length>F.limit){const m=document.createElement('button');m.type='button';m.className='more';m.textContent=techOpen?'Show less':'Show more';m.onclick=()=>{techOpen=!techOpen;renderFacets($('#facetsSide'),'s-');renderFacets($('#facetsSheet'),'m-')};d.appendChild(m)}
      container.appendChild(d);
    });
  }
  function renderApplied(){
    const el=$('#applied');el.innerHTML='';
    const add=(label,fn)=>{const b=document.createElement('button');b.className='achip';b.type='button';b.setAttribute('aria-label','Remove filter '+label);b.innerHTML=esc(label)+'<i aria-hidden="true">✕</i>';b.onclick=fn;el.appendChild(b)};
    if(state.q)add('“'+state.q+'”',()=>{state.q='';$('#q').value='';update()});
    if(state.cat)add(state.cat,()=>{state.cat=null;update()});
    FACETS.forEach(F=>state.f[F.key].forEach(v=>add(v,()=>{state.f[F.key].delete(v);update()})));
    if(el.children.length>1){const c=document.createElement('button');c.className='clearall';c.type='button';c.textContent='Clear all';c.onclick=clearAll;el.appendChild(c)}
  }
  function clearAll(){state.q='';$('#q').value='';state.cat=null;Object.values(state.f).forEach(s=>s.clear());update()}

  let io;
  function renderGrid(){
    const g=$('#grid');g.innerHTML='';
    let list=A.filter(a=>matches(a));
    if(state.sort==='az')list=[...list].sort((x,y)=>x.name.localeCompare(y.name));
    if(state.sort==='deps')list=[...list].sort((x,y)=>x.deps.length-y.deps.length);
    if(state.sort==='stacks')list=[...list].sort((x,y)=>y.stacks.length-x.stacks.length);
    $('#count').textContent='Pick one to get its code';
    $('#orignote').hidden=state.cat!=='Originals';
    const n=activeCount();$('#fbadge').hidden=!n;$('#fbadge').textContent=n;
    $('#sheetApply').textContent='Apply';
    if(!list.length){g.innerHTML=emptyState();wireEmpty();return}
    gridList=list;gridShown=0;appendBatch();
  }
  const BATCH=12;let gridList=[],gridShown=0,moreTick=false;
  /* Load the next batch when the skeleton row is near or above the viewport, even after a jump to the end */
  function checkMore(){moreTick=false;const s=document.querySelector('#grid .sk-more .sk');if(s&&s.getBoundingClientRect().top<innerHeight+400)appendBatch()}
  addEventListener('scroll',()=>{if(!moreTick){moreTick=true;requestAnimationFrame(checkMore)}},{passive:true});
  const SKEL='<div class="card sk" aria-hidden="true"><div class="pv"></div><div class="body"><i></i><i></i><i></i></div></div>';
  function appendBatch(){
    const g=$('#grid');const old=g.querySelector('.sk-more');if(old)old.remove();
    const bcls={'Loop':'loop','Once':'once','On interaction':'int'};
    gridList.slice(gridShown,gridShown+BATCH).forEach(a=>{
      const ti=techIndex(a);
      const c=document.createElement('button');c.type='button';c.className='card';c.setAttribute('aria-label',a.name+', from '+a.src+'. Open details');
      c.innerHTML='<div class="pv">'+a.demo+(a.approx?'<span class="approx">approx.</span>':'')+'</div><div class="body"><h3>'+esc(a.name)+'</h3><div class="src">'+esc(a.src)+'</div><div class="tags">'+a.plat.map(p=>'<span class="tag'+(p==='App'?' app':'')+'">'+p+'</span>').join('')+'<span class="tag '+bcls[a.beh]+'">'+a.beh+'</span>'+(a.beta?'<span class="tag beta">Beta</span>':'')+((CUSTOM[a.id]||a.custom)?'<span class="tag cust">Customizable</span>':'')+'</div><div class="stacks">'+(state.f.tech.size&&ti>0?'<span class="incl">Includes '+esc(a.stacks[ti].label)+' version</span>':a.stacks.length>1?a.stacks.length+' stacks: '+a.stacks.map(s=>s.label.replace(/ \(.+\)/,'')).slice(0,4).join(', ')+(a.stacks.length>4?'…':''):esc(a.stacks[0].label.replace(/ \(.+\)/,'')))+'</div></div>';
      c.onclick=()=>openDrawer(a,c);
      c.onmouseenter=c.onfocus=()=>c.classList.add('live');
      c.onmouseleave=c.onblur=()=>c.classList.remove('live');
      g.appendChild(c);
      if(io)io.observe(c.querySelector('.pv'));
    });
    gridShown=Math.min(gridShown+BATCH,gridList.length);
    if(gridShown<gridList.length){
      const more=document.createElement('div');more.className='sk-more';more.style.display='contents';more.innerHTML=SKEL+SKEL+SKEL;g.appendChild(more);
      requestAnimationFrame(checkMore);
    }
  }
  if('IntersectionObserver' in window)io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('off',!e.isIntersecting)),{rootMargin:'100px'});
  function update(){
    {const qc=$('#qClear'),qi=$('#q');if(qc&&qi)qc.hidden=!qi.value}
    const fid=document.activeElement&&document.activeElement.id;const wasSide=fid&&fid.startsWith('s-');
    renderCats();renderFacets($('#facetsSide'),'s-');renderFacets($('#facetsSheet'),'m-');renderApplied();renderGrid();
    if(fid&&document.getElementById(fid))document.getElementById(fid).focus({preventScroll:true});
    if(wasSide){const r=$('#results').getBoundingClientRect();if(r.top<0)$('#results').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
  }

  let qt;$('#q').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>{state.q=e.target.value.trim().toLowerCase();update()},150)});
  $('#sort').onchange=e=>{state.sort=e.target.value;renderGrid()};
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)&&!$('#view-catalog').hidden){e.preventDefault();$('#q').focus()}});

  /* ===== AI prompt ===== */
  function aiPrompt(a,s){
    return 'I want to add this animation to my project.\n\n'+
    'Animation: '+a.name+'\nOriginal source: '+a.src+(a.url?' · '+a.url+'\nSection: '+a.sec:'')+'\nLicense: '+a.lic+' (respect it and keep the credit if it asks for one)\n'+
    'Behavior: '+a.beh+'\nDependencies: '+(stackDeps(a,a.stacks.indexOf(s)).join(', ')||'none')+'\n\n'+
    'Reference code ('+s.label+'):\n'+s.code+'\n\n'+
    'My stack is: [write it here, e.g. Next.js + Tailwind v4, SwiftUI or Flutter]\n\n'+
    'Instructions:\n1. Adapt it to my stack without adding dependencies it doesn\'t need.\n2. Respect the reduce-motion setting (prefers-reduced-motion on web, Reduce Motion on iOS, animation scale on Android).\n3. Animate only transform and opacity so it stays smooth.\n4. Give me code ready to paste and tell me which file it goes in.';
  }

  /* ===== Drawer ===== */
  let cur=null,curStack=0,lastFocus=null;
  function lock(on){document.documentElement.classList.toggle('lock',on)}
  let hashBeforeDrawer=null;
  function setHash(h){try{history.replaceState(null,'',h)}catch(e){}}
  function shareUrl(a){return location.origin+location.pathname+'#a-'+a.id}
  const track=n=>window.clarity&&window.clarity('event',n);
  function openDrawer(a,from){
    track('open_animation');
    if(!location.hash.startsWith('#a-'))hashBeforeDrawer=location.hash||'#catalog';
    setHash('#a-'+a.id);
    cur=a;curStack=techIndex(a);lastFocus=from;
    $('#d-title').textContent=a.name;$('#d-sub').textContent=a.src+' · '+a.stacks.length+(a.stacks.length>1?' stacks':' stack');
    $('#d-pv').innerHTML=a.demo+(a.approx?'<span class="approx">approximate preview</span>':'');
    $('#d-link').hidden=!a.url;if(a.url)$('#d-link').href=a.url;
    const f=$('#d-facts');f.innerHTML='';
    [[a.url?'Taken from':'Made by',a.url?a.sec:'Motiondex Originals (Beta)'],['Behavior',a.beh],['Dependencies',''],['License',a.lic],['Platform',a.plat.join(' + ')]].forEach(([k,v])=>{const dt=document.createElement('dt');dt.textContent=k;const dd=document.createElement('dd');dd.textContent=v;if(k==='Dependencies')dd.id='d-deps';f.append(dt,dd)});
    const t=$('#d-tabs');t.innerHTML='';
    a.stacks.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=s.label;b.setAttribute('aria-selected',i===curStack);b.onclick=()=>{curStack=i;t.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-selected',j===i));showCode()};t.appendChild(b)});
    showCode();
    renderCustom(a);
    $('#d-note').textContent=a.beta?'Beta: made by Motiondex. Tell us on LinkedIn if something breaks.':a.approx?'The preview imitates the effect with CSS. The code is the library\'s original.':'Live CSS preview. Check the license before using it in a commercial product.';
    $('#scrim').hidden=false;$('#drawer').hidden=false;$('.dscroll').scrollTop=0;lock(true);$('#d-close').focus();
  }
  function showCode(){const s=cur.stacks[curStack];const dp=stackDeps(cur,curStack);$('#d-deps').textContent=(dp.length?dp.join(', '):'None')+' ('+s.label+' version)';$('#d-lang').textContent=s.lang;$('#d-code').textContent=s.code;$('#d-fixnote').hidden=!(custVals&&s.fixed);$('#d-copy').textContent='Copy '+s.label.replace(/ \(.+\)/,'')+' code'}
  function closeAll(){if(typeof closeLaw==='function')closeLaw();if(!$('#drawer').hidden){$('#drawer').hidden=true;lastFocus&&lastFocus.focus();if(location.hash.startsWith('#a-'))setHash(hashBeforeDrawer||'#catalog')}if(!$('#sheet').hidden){$('#sheet').hidden=true;$('#openSheet').focus()}$('#scrim').hidden=true;lock(false)}
  $('#d-close').onclick=closeAll;$('#scrim').onclick=closeAll;
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
  $('#d-share').onclick=()=>{
    const url=shareUrl(cur);
    if(navigator.share&&matchMedia('(hover:none)').matches){navigator.share({title:cur.name+' · Motiondex',text:cur.name+' ('+cur.src+'), ready to copy for your stack',url}).catch(()=>{})}
    else copy(url,'Link copied',null);
  };
  $('#d-replay').onclick=()=>{const p=$('#d-pv');const h=p.innerHTML;p.innerHTML='';void p.offsetWidth;p.innerHTML=h};
  function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t._t);t._t=setTimeout(()=>t.hidden=true,2200)}
  function copy(text,okMsg,fallbackEl){
    const sel=()=>{if(!fallbackEl)return toast('Couldn\'t copy. Try again');const r=document.createRange();r.selectNodeContents(fallbackEl);const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Text selected: press Cmd+C')};
    try{navigator.clipboard.writeText(text).then(()=>toast(okMsg),sel)}catch(e){sel()}
  }
  $('#d-copy').onclick=()=>(track('copy_code'),copy(cur.stacks[curStack].code,'Code copied',$('#d-code')));
  $('#d-ai').onclick=()=>(track('copy_ai'),copy(aiPrompt(cur,cur.stacks[curStack]),'Prompt copied. Paste it into your AI',null));

  /* ===== Sheet (mobile) ===== */
  $('#openSheet').onclick=()=>{$('#scrim').hidden=false;$('#sheet').hidden=false;lock(true);$('#closeSheet').focus()};
  $('#closeSheet').onclick=closeAll;$('#sheetApply').onclick=closeAll;
  $('#sheetClear').onclick=()=>{Object.values(state.f).forEach(s=>s.clear());state.sort=$('#sort').value='rec';update()};

  /* ===== Mobile: menu, and Sort lives inside the filter sheet ===== */
  const menuBtn=$('#menuBtn'),topBar=$('#top');
  function setMenu(on){topBar.classList.toggle('menu-open',on);menuBtn.setAttribute('aria-expanded',on)}
  menuBtn.onclick=()=>setMenu(!topBar.classList.contains('menu-open'));
  document.addEventListener('click',e=>{if(!menuBtn.contains(e.target))setMenu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&topBar.classList.contains('menu-open')){setMenu(false);menuBtn.focus()}});
  const sortSel=document.querySelector('.sortsel'),sortHome=$('#pauseLink'),narrow=matchMedia('(max-width:63.99rem)');
  function placeSort(){if(narrow.matches)$('#sortSlot').append(sortSel);else sortHome.before(sortSel)}
  narrow.addEventListener('change',placeSort);placeSort();

  /* ===== Pause ===== */
  function setPaused(p){document.body.classList.toggle('paused',p);$('#pauseLink').setAttribute('aria-pressed',p);$('#pauseLink').textContent=p?'Play animations':'Pause animations';}
  $('#pauseLink').onclick=()=>{const p=!document.body.classList.contains('paused');setPaused(p);try{localStorage.setItem('mdx-pause-choice',p?'1':'0')}catch(e){}};
  (function(){let p=false;try{p=localStorage.getItem('mdx-pause-choice')==='1'}catch(e){}setPaused(p)})();

  /* ===== Sources ===== */
  SOURCES.forEach(([n,u,p,w,h,l])=>{const tr=document.createElement('tr');tr.innerHTML='<td><a target="_blank" rel="noopener" href="'+esc(u)+'">'+esc(n)+' ↗</a></td><td data-label="Platform">'+esc(p)+'</td><td data-label="What you get">'+esc(w)+'</td><td data-label="How to use it">'+esc(h)+'</td><td data-label="License">'+esc(l)+'</td>';$('#srcTable tbody').appendChild(tr)});

  /* ===== Hash routes ===== */
  const LEGAL={terms:'sec-terms',ownership:'sec-ownership',removal:'sec-removal',privacy:'sec-privacy',credits:'sec-credits'};
  const slug=c=>c.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  function route(){
    closeSug();
    const h=(location.hash||'#catalog').slice(1);
    let view='catalog',nav='catalog',scrollTo=null;
    if(LEGAL[h]){view='terms';nav=null}
    else if(h==='psychology'||h==='sources'){view=h;nav=h}
    else if(h==='originals'){state.cat='Originals';nav='originals';scrollTo='cats';update()}
    else if(h.startsWith('cat-')){const c=CATS.find(x=>'cat-'+slug(x)===h);if(c){state.cat=c;update();scrollTo='cats'}}
    else if(h==='catalog'&&state.cat){state.cat=null;update()}
    const deep=h.startsWith('a-')?A.find(x=>'a-'+x.id===h):null;
    if(view==='catalog'&&nav==='catalog'&&state.cat==='Originals')nav='originals';
    ['catalog','psychology','sources','terms'].forEach(v=>$('#view-'+v).hidden=v!==view);
    document.querySelectorAll('.mainnav a').forEach(a=>{if(a.dataset.route===nav)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    if(deep){if($('#drawer').hidden||cur!==deep){closeAll();hashBeforeDrawer='#catalog';openDrawer(deep,null)}return}
    closeAll();
    if(LEGAL[h]&&h!=='terms')requestAnimationFrame(()=>document.getElementById(LEGAL[h]).scrollIntoView());
    else if(scrollTo)requestAnimationFrame(()=>document.getElementById(scrollTo).scrollIntoView());
    else window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',route);
  $('#toTop').onclick=e=>{e.preventDefault();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
  /* ===== Psychology ===== */
  const IL={
   ribs:'<div class="il-bar"><i></i></div>',
   time:'<div class="il-fill"><i></i></div><span class="il-lbl">5.5 s</span>',
   guide:'<div class="il-btns"><i></i><i style="width:80%"></i><i></i></div>',
   map:'<div class="il-tiles"><i></i><i></i><i></i><i></i><i></i><i></i><b></b></div>',
   spot:'<div class="il-spot"><i></i><i></i><i class="on"></i><i></i><i></i></div>',
   skel:'<div class="il-skel"><i></i><i></i><i></i></div>',
   ring:'<div class="il-dot"><svg viewBox="0 0 84 84"><circle class="bg" cx="42" cy="42" r="36"/><circle class="fg" cx="42" cy="42" r="36"/></svg><span>0.4s</span></div>',
   steps:'<div class="il-steps"><i></i><i></i><i></i><i></i><i></i></div>',
   odd:'<div class="il-odd"><i></i><i></i><i class="on"></i><i></i><i></i></div>',
   peak:'<div class="il-peak"><svg viewBox="0 0 200 90"><path d="M5 70 C 30 65, 40 60, 60 62 S 90 15, 105 18 S 130 70, 150 62 S 180 40, 195 30"/><circle cx="105" cy="18" r="6"/><circle cx="195" cy="30" r="6"/></svg></div>',
   fate:'<div class="il-fate"><i></i><i class="m"></i><i></i><i class="m"></i><i class="m"></i><i></i><i class="m"></i><i></i></div>',
  };
  function psyCard(x,i){
    const b=document.createElement('button');b.type='button';b.className='pcard';b.setAttribute('aria-label',x.t+'. Read more');
    b.innerHTML='<div class="ill t-'+x.tone+'"><span class="num">'+String(i+1).padStart(2,'0')+'</span>'+IL[x.ill]+'</div><div class="pb"><span class="k">'+esc(x.k)+'</span><h3>'+esc(x.t)+'</h3><p>'+esc(x.s)+'</p><span class="more2">Read more →</span></div>';
    b.onclick=()=>openLaw(x,i,b);return b;
  }
  PSY_RESEARCH.forEach((x,i)=>$('#psyResearch').appendChild(psyCard(x,i)));
  PSY_LAWS.forEach((x,i)=>$('#psyLaws').appendChild(psyCard(x,i+PSY_RESEARCH.length)));
  let lawFrom=null;
  function openLaw(x,i,from){
    lawFrom=from;
    $('#lawIll').className='ill t-'+x.tone;$('#lawIll').innerHTML='<span class="num">'+String(i+1).padStart(2,'0')+'</span>'+IL[x.ill];
    $('#lawK').textContent=x.k;$('#lawT').textContent=x.t;$('#lawBody').textContent=x.body;$('#lawTip').textContent=x.tip;
    const L=$('#lawLinks');L.innerHTML='';x.cats.forEach(c=>{const a=document.createElement('a');a.className='btn sm';a.href='#cat-'+c.toLowerCase().replace(/[^a-z0-9]+/g,'-');a.textContent='See '+c+' animations';L.appendChild(a)});
    const R=$('#lawRefs');R.innerHTML='<span>Source</span>';x.refs.forEach(([n,u])=>{const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.textContent=n+' ↗';R.appendChild(a)});
    $('#scrim').hidden=false;$('#law').hidden=false;lock(true);$('#lawClose').focus();
  }
  function closeLaw(){if($('#law').hidden)return;$('#law').hidden=true;lawFrom&&lawFrom.focus()}
  $('#lawClose').onclick=()=>{closeLaw();$('#scrim').hidden=true;lock(false)};
  $('#law').addEventListener('click',e=>{if(e.target.id==='law'){closeLaw();$('#scrim').hidden=true;lock(false)}});


  /* ===== Customizer (Beta, first on Ping) ===== */
  const EASINGS=[['Ease out','cubic-bezier(0,0,.2,1)'],['Linear','linear'],['Ease in-out','cubic-bezier(.4,0,.2,1)'],['Bouncy','cubic-bezier(.34,1.56,.64,1)']];
  const SWATCHES=['#7d49f8','#1b6ddf','#1f9d55','#e5484d','#f59e0b','#0ea5e9'];
  const CUSTOM={
   'tw-ping':{
    defaults:{color:'#1b6ddf',dur:1,ease:EASINGS[0][1],scale:2},
    demo:v=>'<span class="ping big" style="--c:'+v.color+';--d:'+v.dur+'s;--e:'+v.ease+';--s:'+v.scale+'"><i></i><b></b></span>',
    stacks:v=>[
     {label:'CSS',lang:'html + css',code:'<span class="ping" aria-hidden="true"></span>\n\n.ping { position: relative; width: 12px; height: 12px; }\n.ping::before, .ping::after {\n  content: ""; position: absolute; inset: 0;\n  border-radius: 50%; background: '+v.color+';\n}\n.ping::before {\n  opacity: .75;\n  animation: ping '+v.dur+'s '+v.ease+' infinite;\n}\n@keyframes ping {\n  75%, 100% { transform: scale('+v.scale+'); opacity: 0; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .ping::before { animation: none; }\n}'},
     {label:'Tailwind v4',lang:'css + html',deps:['tailwindcss'],code:'/* app.css */\n@theme {\n  --animate-ping-custom: ping-custom '+v.dur+'s '+v.ease+' infinite;\n  @keyframes ping-custom {\n    75%, 100% { transform: scale('+v.scale+'); opacity: 0; }\n  }\n}\n\n<span class="relative flex size-3">\n  <span class="absolute inline-flex size-full rounded-full bg-['+v.color+'] opacity-75 animate-ping-custom motion-reduce:animate-none"></span>\n  <span class="relative inline-flex size-3 rounded-full bg-['+v.color+']"></span>\n</span>'},
     {label:'React (Motion)',lang:'tsx',deps:['motion'],code:'import { motion } from "motion/react";\n\n<span className="relative flex size-3">\n  <motion.span\n    className="absolute inset-0 rounded-full"\n    style={{ background: "'+v.color+'" }}\n    initial={{ scale: 1, opacity: 0.75 }}\n    animate={{ scale: '+v.scale+', opacity: 0 }}\n    transition={{ duration: '+v.dur+', ease: '+easeToMotion(v.ease)+', repeat: Infinity }}\n  />\n  <span className="relative size-3 rounded-full" style={{ background: "'+v.color+'" }} />\n</span>'},
    ]
   }
  };
  CUSTOM['tw-ping'].params=[
    {type:'color',key:'color',label:'Color'},
    {type:'number',key:'dur',label:'Duration',unit:'s',min:0.2,max:5,step:0.1,presets:[['Fast',0.5],['Normal',1],['Slow',2]]},
    {type:'choice',key:'ease',label:'Easing',options:EASINGS},
  ];
  function easeToMotion(e){if(e==='linear')return'"linear"';const m=e.match(/cubic-bezier\(([^)]+)\)/);return m?'['+m[1].split(',').map(x=>x.trim()).join(', ')+']':'"easeOut"'}
  let custVals=null;
  /* ===== Customizer controls (reusable components) =====
     Each control: html(param, id) returns markup; bind(el, param, get, set) wires it.
     A param looks like {type:'color'|'number'|'choice', key, label, ...}. */
  const CURVES={'cubic-bezier(.3,1.35,.5,1)':'M2 18 C8 -4 12 2 22 2','linear':'M2 18 L22 2','cubic-bezier(0,0,.2,1)':'M2 18 C6 4 12 2 22 2','cubic-bezier(.4,0,.2,1)':'M2 18 C10 18 12 2 22 2','cubic-bezier(.34,1.56,.64,1)':'M2 18 C8 -6 14 2 22 2'};
  const fmt=(v,step)=>{const d=(String(step).split('.')[1]||'').length;return (+v).toFixed(d)};
  const CTL={
   color:{
    html:(p,id)=>'<div class="sw" role="radiogroup" aria-labelledby="'+id+'-l">'+SWATCHES.map(c=>'<button type="button" role="radio" class="swb" data-c="'+c+'" style="--sw:'+c+'" aria-label="'+c+'"></button>').join('')+'</div>'+
      '<div class="hexf"><label class="swpick" title="Pick any color"><input type="color" aria-label="Pick any color"><span class="chip-c"></span></label><input class="hexin" type="text" inputmode="text" maxlength="7" spellcheck="false" aria-label="'+p.label+' hex value"></div>',
    bind:(el,p,get,set)=>{
      const pick=el.querySelector('input[type=color]'),hex=el.querySelector('.hexin');
      el.querySelectorAll('.swb').forEach(b=>b.onclick=()=>set(b.dataset.c));
      pick.oninput=e=>set(e.target.value);
      const commit=()=>{let v=hex.value.trim();if(!v.startsWith('#'))v='#'+v;if(/^#[0-9a-f]{6}$/i.test(v))set(v.toLowerCase());else{hex.value=get();hex.classList.add('bad');setTimeout(()=>hex.classList.remove('bad'),600)}};
      hex.onchange=commit;hex.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}};
      return ()=>{const v=get();pick.value=v;if(document.activeElement!==hex)hex.value=v;el.querySelector('.chip-c').style.background=v;el.querySelectorAll('.swb').forEach(b=>b.setAttribute('aria-checked',b.dataset.c===v))};
    }},
   number:{
    html:(p,id)=>(p.presets?'<div class="seg" role="radiogroup" aria-labelledby="'+id+'-l">'+p.presets.map(([n,v])=>'<button type="button" role="radio" data-v="'+v+'">'+n+'</button>').join('')+'</div>':'')+
      '<div class="stepper"><button type="button" class="stb" data-d="-1" aria-label="Decrease '+p.label+'">−</button><input type="text" inputmode="decimal" aria-labelledby="'+id+'-l" aria-describedby="'+id+'-h"><span class="unit" aria-hidden="true">'+p.unit+'</span><button type="button" class="stb" data-d="1" aria-label="Increase '+p.label+'">+</button></div>'+
      '<span class="hint" id="'+id+'-h">'+fmt(p.min,p.step)+' to '+fmt(p.max,p.step)+' '+p.unit+'</span>',
    bind:(el,p,get,set)=>{
      const inp=el.querySelector('.stepper input');
      const clamp=v=>Math.min(p.max,Math.max(p.min,Math.round(v/p.step)*p.step));
      const nudge=d=>set(+fmt(clamp(get()+d*p.step),p.step));
      el.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>set(+b.dataset.v));
      el.querySelectorAll('.stb').forEach(b=>b.onclick=()=>nudge(+b.dataset.d));
      const commit=()=>{const v=parseFloat(inp.value.replace(',','.'));if(isNaN(v)){inp.value=fmt(get(),p.step);return}set(+fmt(clamp(v),p.step))};
      inp.onchange=commit;
      inp.onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();nudge(e.key==='ArrowUp'?(e.shiftKey?10:1):(e.shiftKey?-10:-1))}else if(e.key==='Enter'){e.preventDefault();commit()}};
      return ()=>{const v=get();inp.value=fmt(v,p.step);el.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-checked',Math.abs(+b.dataset.v-v)<1e-9));el.querySelector('[data-d="-1"]').disabled=v<=p.min;el.querySelector('[data-d="1"]').disabled=v>=p.max};
    }},
   choice:{
    html:(p,id)=>'<div class="seg seg-curve" role="radiogroup" aria-labelledby="'+id+'-l">'+p.options.map(([n,v])=>'<button type="button" role="radio" data-v="'+v+'"><svg viewBox="0 0 24 20" aria-hidden="true"><path d="'+(CURVES[v]||'')+'"/></svg>'+n+'</button>').join('')+'</div>',
    bind:(el,p,get,set)=>{
      el.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>set(b.dataset.v));
      return ()=>el.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-checked',b.dataset.v===get()));
    }},
  };
  /* Slim preview bar: shown on small screens when the big preview has scrolled out of view */
  let pvIO=null;
  const splitMQ=matchMedia('(min-width:64rem)');
  function syncMini(){const m=$('#d-mini');if(!m.hidden)m.innerHTML=$('#d-pv').innerHTML}
  function setMini(show){const m=$('#d-mini');show=show&&$('#drawer').classList.contains('has-custom')&&!splitMQ.matches;if(m.hidden===!show)return;m.hidden=!show;m.style.top=$('#drawer .dhead').offsetHeight+'px';syncMini()}
  function watchPreview(){
    pvIO&&pvIO.disconnect();setMini(false);
    if(!$('#drawer').classList.contains('has-custom')||!('IntersectionObserver' in window))return;
    pvIO=new IntersectionObserver(es=>es.forEach(e=>setMini(e.intersectionRatio<0.35)),{root:$('.dscroll'),threshold:[0,0.35,1]});
    pvIO.observe($('#d-pv'));
  }
  (splitMQ.addEventListener?splitMQ.addEventListener('change',()=>watchPreview()):splitMQ.addListener(()=>watchPreview()));
  /* Generic customizer built from data/animations.json:
     custom.params says which controls apply; a stack's `tpl` holds its code with «tokens» (e.g. «dur», «dist*1000»).
     Stacks without a tpl keep the library defaults and say so. */
  function fillTpl(tpl,v){return tpl.replace(/«(\w+)(?:\*([\d.]+))?»/g,(m,k,mul)=>{let x=v[k];if(typeof x==='number'){x=mul?Math.round(x*+mul*10)/10:x;x=String(+x.toFixed(3))}return x})}
  function genCustom(a){
    const X=a.custom;if(!X)return null;
    return {
      params:X.params,
      defaults:Object.fromEntries(X.params.map(p=>[p.key,p.default])),
      demo:v=>'<div class="cv" style="'+X.params.map(p=>'--'+p.key+':'+v[p.key]).join(';')+'">'+a.demo+'</div>',
      stacks:v=>a.stacks.map(s=>s.tpl?{...s,code:fillTpl(s.tpl,v)}:{...s,fixed:true}),
    };
  }
  function renderCustom(a){
    const box=$('#d-custom');const C=CUSTOM[a.id]||genCustom(a);
    $('#drawer').classList.toggle('has-custom',!!C);
    if(!C){box.hidden=true;box.innerHTML='';custVals=null;watchPreview();return}
    custVals={...C.defaults};
    box.hidden=false;
    box.innerHTML='<div class="cust-h"><strong>Customize</strong><span class="beta">Beta</span><button type="button" class="linkbtn" id="cuReset">Reset</button></div>'+
      C.params.map((p,i)=>{const id='cu-'+p.key;return '<div class="ctl" data-k="'+p.key+'"><span class="cl" id="'+id+'-l">'+p.label+'</span>'+CTL[p.type].html(p,id)+'</div>'}).join('');
    const apply=()=>{
      refreshers.forEach(f=>f());
      $('#d-pv').innerHTML=C.demo(custVals);syncMini();
      cur={...a,stacks:C.stacks(custVals)};if(curStack>=cur.stacks.length)curStack=0;
      const t=$('#d-tabs');if(t.children.length!==cur.stacks.length){t.innerHTML='';cur.stacks.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=s.label;b.setAttribute('aria-selected',i===curStack);b.onclick=()=>{curStack=i;t.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-selected',j===i));showCode()};t.appendChild(b)})}
      showCode();
      [...$('#d-tabs').children].forEach((b,i)=>b.classList.toggle('live',!!cur.stacks[i]&&!cur.stacks[i].fixed));
      $('#d-sub').textContent=a.src+' · '+cur.stacks.length+(cur.stacks.length>1?' stacks':' stack');
    };
    const refreshers=C.params.map(p=>CTL[p.type].bind(box.querySelector('.ctl[data-k="'+p.key+'"]'),p,()=>custVals[p.key],v=>{custVals[p.key]=v;apply()}));
    $('#cuReset').onclick=()=>{custVals={...C.defaults};apply()};
    apply();
    requestAnimationFrame(watchPreview);
  }

  /* ===== Search: synonyms, typo tolerance, suggestions ===== */
  const SYN={spinner:['loader','spin'],loading:['loader','skeleton','spinner'],toggle:['switch'],notification:['toast','badge','ping'],alert:['toast','shake','ping'],fade:['entrance','fade'],appear:['entrance'],shimmer:['shimmer','skeleton'],placeholder:['skeleton'],hover:['hover','grow'],button:['button','tap','grow','send'],success:['check','success'],error:['shake','wrong'],ios:['swiftui'],android:['compose'],mobile:['app'],typing:['typing','text'],tab:['tabs','tab'],copy:['copy']};
  function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}
  function hay(a){return (a.name+' '+a.src+' '+a.cat+' '+a.tech+' '+a.plat.join(' ')+' '+a.beh+' '+a.stacks.map(s=>s.label).join(' ')+(a.beta?' originals beta':'')).toLowerCase()}
  function wordMatch(w,h,toks){
    if(h.includes(w))return true;
    if(SYN[w]&&SYN[w].some(x=>h.includes(x)))return true;
    if(w.length>=4)return toks.some(t=>t.length>=3&&lev(w,t)<=(w.length>=7?2:1));
    return false;
  }
  function qMatch(h,q){const toks=h.split(/[^a-z0-9]+/);return q.split(/\s+/).filter(Boolean).every(w=>wordMatch(w,h,toks))}
  const VOCAB=[...new Set(A.flatMap(a=>hay(a).split(/[^a-z0-9]+/)).filter(t=>t.length>=4)),...Object.keys(SYN)];
  function didYouMean(q){
    const hits=x=>A.filter(a=>qMatch(hay(a),x)).length;const cands=[];
    q.split(/\s+/).forEach(w=>{if(w.length<3)return;let best=null,bd=9;VOCAB.forEach(t=>{const d=lev(w,t);if(d>0&&d<bd&&d<=2){bd=d;best=t}});if(best){cands.push(q.replace(w,best));cands.push(best)}});
    q.split(/\s+/).forEach(w=>{if(w.length>=3&&hits(w))cands.push(w)});
    return cands.find(c=>c!==q&&hits(c))||null;
  }
  const POPULAR=['loader','text','spring','SwiftUI','toast','skeleton'];
  function recent(){try{return JSON.parse(localStorage.getItem('mdx-recent')||'[]')}catch(e){return[]}}
  function saveRecent(q){q=q.trim();if(q.length<2)return;try{const r=[q,...recent().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,4);localStorage.setItem('mdx-recent',JSON.stringify(r))}catch(e){}}
  const qIn=$('#q'),sug=$('#sugg'),qClear=$('#qClear');
  let sugItems=[],sugIdx=-1;
  function mark(text,q){const i=text.toLowerCase().indexOf(q.toLowerCase());if(!q||i<0)return esc(text);return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length))}
  function renderSug(){
    const q=qIn.value.trim();sugItems=[];sugIdx=-1;let html='';
    const opt=(item,inner)=>{const id='sg-'+sugItems.length;sugItems.push(item);return '<li role="option" id="'+id+'" class="sopt" data-i="'+(sugItems.length-1)+'">'+inner+'</li>'};
    if(!q){
      const r=recent();
      if(r.length)html+='<li class="sh" role="presentation">Recent</li>'+r.map(x=>opt({type:'term',v:x},'<span class="si">↺</span>'+esc(x))).join('');
      html+='<li class="sh" role="presentation">Popular searches</li>'+POPULAR.map(x=>opt({type:'term',v:x},'<span class="si">↗</span>'+esc(x))).join('');
    }else{
      const ql=q.toLowerCase();
      const anim=A.filter(a=>qMatch(hay(a),ql)).slice(0,5);
      const cats=CATS.filter(c=>c.toLowerCase().includes(ql)||(SYN[ql]||[]).some(s=>c.toLowerCase().includes(s)));
      const techs=[...new Set(A.flatMap(FACETS[1].get))].filter(t=>t.toLowerCase().includes(ql));
      if(anim.length)html+='<li class="sh" role="presentation">Animations</li>'+anim.map(a=>opt({type:'anim',a},'<span class="sn">'+mark(a.name,q)+'</span><span class="sm">'+esc(a.cat)+' · '+esc(a.src)+'</span>')).join('');
      if(cats.length)html+='<li class="sh" role="presentation">Categories</li>'+cats.map(c=>opt({type:'cat',v:c},'<span class="si">#</span><span class="sn">'+mark(c,q)+'</span><span class="sm">'+A.filter(a=>a.cat===c).length+'</span>')).join('');
      if(techs.length)html+='<li class="sh" role="presentation">Technology</li>'+techs.map(t=>opt({type:'tech',v:t},'<span class="si">⌘</span><span class="sn">'+mark(t,q)+'</span><span class="sm">Filter</span>')).join('');
      if(!sugItems.length){const d=didYouMean(ql);html+='<li class="sh" role="presentation">No matches</li>'+(d?opt({type:'term',v:d},'Did you mean <strong>'+esc(d)+'</strong>?'):'')+POPULAR.slice(0,3).map(x=>opt({type:'term',v:x},'<span class="si">↗</span>Try '+esc(x))).join('')}
    }
    sug.innerHTML=html;sug.hidden=!html;qIn.setAttribute('aria-expanded',!sug.hidden);qIn.removeAttribute('aria-activedescendant');
    sug.querySelectorAll('.sopt').forEach(li=>{li.onmousedown=e=>{e.preventDefault();pick(+li.dataset.i)}});
  }
  function closeSug(){sug.hidden=true;qIn.setAttribute('aria-expanded','false');qIn.removeAttribute('aria-activedescendant')}
  function setQuery(v){closeSug();qIn.value=v;state.q=v.trim().toLowerCase();qClear.hidden=!v;update()}
  function pick(i){
    const it=sugItems[i];if(!it)return;closeSug();
    if(it.type==='term'){setQuery(it.v);saveRecent(it.v)}
    else if(it.type==='anim'){saveRecent(qIn.value);openDrawer(it.a,qIn)}
    else if(it.type==='cat'){setQuery('');state.cat=it.v;update();$('#cats').scrollIntoView({block:'start'})}
    else if(it.type==='tech'){setQuery('');state.f.tech.add(it.v);update()}
  }
  function moveSug(d){if(sug.hidden||!sugItems.length)return;sugIdx=(sugIdx+d+sugItems.length)%sugItems.length;sug.querySelectorAll('.sopt').forEach((li,j)=>li.classList.toggle('on',j===sugIdx));const id='sg-'+sugIdx;qIn.setAttribute('aria-activedescendant',id);document.getElementById(id).scrollIntoView({block:'nearest'})}
  qIn.addEventListener('focus',renderSug);
  qIn.addEventListener('input',()=>{qClear.hidden=!qIn.value;renderSug()});
  qIn.addEventListener('blur',()=>setTimeout(closeSug,120));
  qIn.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){e.preventDefault();if(sug.hidden)renderSug();moveSug(1)}
    else if(e.key==='ArrowUp'){e.preventDefault();moveSug(-1)}
    else if(e.key==='Enter'){e.preventDefault();if(sugIdx>=0)pick(sugIdx);else{saveRecent(qIn.value);closeSug();$('#results').scrollIntoView({block:'start'})}}
    else if(e.key==='Escape'){e.preventDefault();if(!sug.hidden){e.stopPropagation();closeSug()}else if(qIn.value){setQuery('')}}
  });
  qClear.onclick=()=>{setQuery('');qIn.focus()};
  function emptyState(){
    const q=state.q;const others=activeCount();
    const withoutFilters=q?A.filter(a=>qMatch(hay(a),q)).length:0;
    const d=q?didYouMean(q):null;
    let h='<div class="empty"><strong>'+(q?'No animations for “'+esc(q)+'”'+(others?' with these filters':''):'No animations match these filters.')+'</strong>';
    if(d)h+='<span>Did you mean <button type="button" class="linkbtn" data-q="'+esc(d)+'">'+esc(d)+'</button>?</span>';
    else h+='<span>'+(q?'Check the spelling or try a broader word.':'Remove a filter to see more.')+'</span>';
    h+='<div class="tryrow">';
    if(others&&withoutFilters)h+='<button type="button" class="btn primary" id="emptyAll">Search all '+withoutFilters+' results</button>';
    h+='<button type="button" class="btn" id="emptyClear">Clear '+(q?'search and filters':'filters')+'</button></div>';
    if(q)h+='<div class="tryrow"><span class="note">Popular:</span>'+POPULAR.map(p=>'<button type="button" class="chip" data-q="'+esc(p)+'">'+esc(p)+'</button>').join('')+'</div>';
    return h+'</div>';
  }
  function wireEmpty(){
    const g=$('#grid');
    g.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>setQuery(b.dataset.q));
    const all=$('#emptyAll');if(all)all.onclick=()=>{state.cat=null;Object.values(state.f).forEach(s=>s.clear());update()};
    $('#emptyClear').onclick=()=>{qClear.hidden=true;clearAll()};
  }

  update();route();
}

(function(){
  if(window.__MOTIONDEX__)return boot(window.__MOTIONDEX__);
  const V=(document.currentScript&&new URL(document.currentScript.src).searchParams.get('v'))||'';const q=V?'?v='+V:'';
  Promise.all([fetch('data/animations.json'+q).then(r=>r.json()),fetch('data/psychology.json'+q).then(r=>r.json())])
    .then(([a,p])=>boot({...a,psychology:p}))
    .catch(()=>{const g=document.getElementById('grid');if(g)g.innerHTML='<div class="empty"><strong>Couldn\'t load the animations.</strong><span>Check your connection and reload the page.</span></div>'});
})();
