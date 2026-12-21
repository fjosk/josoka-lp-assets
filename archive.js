(function(){
  'use strict';
  var root=document.querySelector('[data-archive]'); if(!root) return;
  var grid=root.querySelector('[data-archive-grid]');
  var monthsBox=root.querySelector('[data-archive-months]');
  var statusEl=root.querySelector('[data-archive-status]');
  var sentinel=root.querySelector('[data-archive-sentinel]');
  var countEl=document.querySelector('[data-archive-count]');
  var category=root.getAttribute('data-category')||'notes';
  var perPage=12;
  var api='/website_d32ed8a1/wp-json/wp/v2';
  var state={catId:0,page:1,totalPages:1,month:'',loading:false,done:false,req:0};
  var monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];

  function setStatus(msg){ if(statusEl) statusEl.textContent=msg||''; }
  function monthLabel(key){
    var p=key.split('-'); return monthNames[parseInt(p[1],10)-1]+' '+p[0];
  }
  function monthRange(key){
    var p=key.split('-'), y=parseInt(p[0],10), m=parseInt(p[1],10);
    var ny=y, nm=m+1; if(nm>12){ nm=1; ny++; }
    function pad(n){ return n<10?'0'+n:String(n); }
    return {after:y+'-'+pad(m)+'-01T00:00:00', before:ny+'-'+pad(nm)+'-01T00:00:00'};
  }
  function makeMonthButton(key,label,active){
    var b=document.createElement('button');
    b.type='button'; b.setAttribute('data-month',key||''); b.textContent=label;
    if(active) b.className='is-active';
    b.addEventListener('click',function(){
      if(state.month===(key||'')) return;
      state.month=key||'';
      monthsBox.querySelectorAll('button').forEach(function(x){ x.classList.toggle('is-active',x===b); });
      resetList();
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
    monthsBox.appendChild(makeMonthButton('','All posts',true));
    keys.forEach(function(k){ monthsBox.appendChild(makeMonthButton(k,monthLabel(k),false)); });
  }
  function loadPage(){
    if(state.loading||state.done) return;
    state.loading=true; var id=state.req; var pageNo=state.page;
    if(pageNo===1) setStatus('Loading posts…'); else setStatus('Loading more…');
    var params=['categories='+state.catId,'per_page='+perPage,'page='+pageNo,'_embed=wp:featuredmedia','_fields=id,date,link,title,excerpt,featured_media,_embedded'];
    if(state.month){ var r=monthRange(state.month); params.push('after='+encodeURIComponent(r.after),'before='+encodeURIComponent(r.before)); }
    fetch(api+'/posts?'+params.join('&'),{credentials:'same-origin'}).then(function(res){
      if(!res.ok) throw new Error('posts fetch failed');
      var total=parseInt(res.headers.get('X-WP-TotalPages')||'1',10)||1;
      return res.json().then(function(posts){ return {posts:posts,totalPages:total}; });
    }).then(function(data){
      if(id!==state.req) return;
      if(pageNo===1&&grid) grid.textContent='';
      var frag=document.createDocumentFragment();
      data.posts.forEach(function(p){
        var card=window.LP&&LP.card?LP.card(p):null; if(card) frag.appendChild(card);
      });
      if(grid) grid.appendChild(frag);
      state.page=pageNo+1; state.totalPages=data.totalPages;
      if(pageNo>=data.totalPages||!data.posts.length){ state.done=true; if(sentinel) sentinel.hidden=true; setStatus('End of archive.'); }
      else setStatus('');
      state.loading=false;
      if(window.LP&&LP.refresh) LP.refresh();
      if(!state.done&&sentinel&&sentinel.getBoundingClientRect().top<=window.innerHeight+800) loadPage();
    }).catch(function(){
      if(id!==state.req) return;
      state.loading=false;
      setStatus('Could not load posts. Use the WordPress archive link below.');
    });
  }
  fetch(api+'/categories?slug='+encodeURIComponent(category)+'&_fields=id,slug',{credentials:'same-origin'}).then(function(r){ return r.json(); }).then(function(cats){
    if(!cats||!cats.length) throw new Error('category missing');
    state.catId=cats[0].id;
    fetch(api+'/posts?categories='+state.catId+'&per_page=100&_fields=date',{credentials:'same-origin'}).then(function(r){
      var total=parseInt(r.headers.get('X-WP-Total')||'0',10);
      if(total&&countEl) countEl.textContent=total.toLocaleString('en-US');
      return r.json();
    }).then(buildMonths).catch(function(){});
    loadPage();
    if('IntersectionObserver' in window&&sentinel){
      var io=new IntersectionObserver(function(entries){
        entries.forEach(function(e){ if(e.isIntersecting) loadPage(); });
      },{rootMargin:'800px 0px'});
      io.observe(sentinel);
    } else {
      window.addEventListener('scroll',function(){
        if(sentinel&&sentinel.getBoundingClientRect().top<=window.innerHeight+800) loadPage();
      },{passive:true});
    }
  }).catch(function(){ setStatus('Could not load posts. Use the WordPress archive link below.'); });
})();
