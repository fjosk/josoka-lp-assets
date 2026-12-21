(function(){
  'use strict';
  var root=document.querySelector('[data-archive]'); if(!root) return;
  var T=LP.lang==='id'?{all:'Semua post',end:'Akhir arsip.',err:'Gagal memuat tulisan. Gunakan tautan arsip WordPress di bawah.'}:{all:'All posts',end:'End of archive.',err:'Could not load posts. Use the WordPress archive link below.'};
  var grid=root.querySelector('[data-archive-grid]');
  var monthsBox=document.querySelector('[data-archive-months]');
  var rail=monthsBox?monthsBox.closest('.lp-rail'):null;
  var toggle=rail?rail.querySelector('.jsk-months-toggle'):null;
  var closeMobileMonths=LP.bindMonthsToggle(rail,toggle);
  var statusEl=root.querySelector('[data-archive-status]');
  var sentinel=root.querySelector('[data-archive-sentinel]');
  var countEl=document.querySelector('[data-archive-count]');
  var periodEl=document.querySelector('[data-archive-period]');
  var category=root.getAttribute('data-category')||'note';
  var perPage=12;
  var initialMonth=(new URLSearchParams(location.search).get('month')||'');
  var simulateMonths=parseInt(new URLSearchParams(location.search).get('simulate_months')||'0',10)||0;
  var api='/website_d32ed8a1/wp-json/wp/v2';
  var state={catId:0,page:1,totalPages:1,month:'',loading:false,done:false,req:0};
  function setStatus(msg){ if(statusEl) statusEl.textContent=msg||''; }
  function monthRange(key){
    var p=key.split('-'), y=parseInt(p[0],10), m=parseInt(p[1],10);
    var ny=y, nm=m+1; if(nm>12){ nm=1; ny++; }
    return {after:y+'-'+LP.pad(m)+'-01T00:00:00', before:ny+'-'+LP.pad(nm)+'-01T00:00:00'};
  }
  function makeMonthButton(key,label,active){
    var b=document.createElement('button');
    b.type='button'; b.setAttribute('data-month',key||''); b.textContent=label;
    if(active) b.className='is-active';
    b.addEventListener('click',function(){
      if(state.month===(key||'')) return;
      state.month=key||'';
      monthsBox.querySelectorAll('button').forEach(function(x){ x.classList.toggle('is-active',x===b); });
      resetList(); closeMobileMonths();
    });
    return b;
  }
  function resetList(){
    if(!monthsBox) return;
    state.page=1; state.totalPages=1; state.done=false; state.req++;
    if(grid) grid.textContent='';
    if(sentinel) sentinel.hidden=false;
    loadPage();
  }
  function buildMonths(posts){
    if(!monthsBox) return;
    var seen={}, keys=[];
    (posts||[]).forEach(function(p){
      var k=String(p.date||'').slice(0,7); if(k&&!seen[k]){ seen[k]=1; keys.push(k); }
    });
    keys.sort().reverse();
    monthsBox.textContent='';
    monthsBox.appendChild(makeMonthButton('',T.all,true));
    keys.forEach(function(k){ monthsBox.appendChild(makeMonthButton(k,LP.monthLabel(k),false)); });
    if(simulateMonths>0){
      var baseKey=keys.length?keys[keys.length-1]:'2026-12';
      for(var si=1;si<=simulateMonths;si++){ var sk=LP.shiftMonth(baseKey,-si); monthsBox.appendChild(makeMonthButton(sk,monthLabel(sk),false)); }
    }
    if(initialMonth && monthsBox.querySelector('[data-month="'+initialMonth+'"]')){
      var active=monthsBox.querySelector('[data-month="'+initialMonth+'"]');
      monthsBox.querySelectorAll('button').forEach(function(x){ x.classList.toggle('is-active',x===active); });
      return initialMonth;
    }
    return '';
  }
  function loadPage(){
    if(state.loading||state.done) return;
    state.loading=true; var id=state.req; var pageNo=state.page;
    if(periodEl) periodEl.textContent=state.month?LP.monthLabel(state.month):T.all;
    setStatus('');
    var size=state.month?100:perPage;
    // shortcut: month view loads in one request capped at 100 posts; switch to paging if a month exceeds 100
    var params=['categories='+state.catId,'per_page='+size,'page='+pageNo,'_embed=wp:featuredmedia','_fields=id,date,link,title,excerpt,featured_media,_links,_embedded'];
    if(state.month){ var r=monthRange(state.month); params.push('after='+encodeURIComponent(r.after),'before='+encodeURIComponent(r.before)); }
    fetch(api+'/posts?'+params.join('&'),{credentials:'same-origin'}).then(function(res){
      if(!res.ok) throw new Error('posts fetch failed');
      var total=parseInt(res.headers.get('X-WP-TotalPages')||'1',10)||1;
      var count=parseInt(res.headers.get('X-WP-Total')||'',10);
      return res.json().then(function(posts){ return {posts:posts,totalPages:total,count:count}; });
    }).then(function(data){
      if(id!==state.req) return;
      if(countEl&&!isNaN(data.count)) countEl.textContent=data.count.toLocaleString('en-US');
      if(pageNo===1&&grid) grid.textContent='';
      var frag=document.createDocumentFragment(), added=[];
      data.posts.forEach(function(p){
        var card=window.LP&&LP.card?LP.card(p):null; if(card){ if(pageNo>1) card.classList.add('is-enter'); added.push(card); frag.appendChild(card); }
      });
      if(grid) grid.appendChild(frag);
      if(pageNo>1&&added.length){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ added.forEach(function(c){ c.classList.add('is-in'); }); }); }); }
      state.page=pageNo+1; state.totalPages=data.totalPages;
      if(pageNo>=data.totalPages||!data.posts.length){ state.done=true; if(sentinel) sentinel.hidden=true; setStatus(T.end); }
      else setStatus('');
      state.loading=false;
      if(window.LP&&LP.refresh) LP.refresh();
      maybeLoad();
    }).catch(function(){
      if(id!==state.req) return;
      state.loading=false;
      setStatus(T.err);
    });
  }
  function maybeLoad(){
    if(!sentinel||state.loading||state.done) return;
    if(sentinel.getBoundingClientRect().top<=window.innerHeight+1400) loadPage();
  }
  window.addEventListener('scroll',maybeLoad,{passive:true});
  window.addEventListener('resize',maybeLoad,{passive:true});
  fetch(api+'/categories?slug='+encodeURIComponent(category)+'&_fields=id,slug',{credentials:'same-origin'}).then(function(r){ return r.json(); }).then(function(cats){
    if(!cats||!cats.length) throw new Error('category missing');
    state.catId=cats[0].id;
    LP.fetchAllDates(api,state.catId).then(buildMonths).then(function(applied){
      if(applied){ state.month=applied; resetList(); } else loadPage();
    }).catch(function(){ loadPage(); });
  }).catch(function(){ setStatus(T.err); });
})();
