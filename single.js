(function(){
  'use strict';
  var root=document.querySelector('[data-single]'); if(!root) return;
  var monthsBox=root.querySelector('[data-single-months]');
  var rail=monthsBox?monthsBox.closest('.lp-rail'):null;
  var toggle=rail?rail.querySelector('.jsk-months-toggle'):null;
  if(toggle){ toggle.addEventListener('click',function(){
    var open=rail.classList.toggle('is-open'); toggle.setAttribute('aria-expanded',open?'true':'false');
    var sp=toggle.querySelector('span'); if(sp) sp.textContent=open?'-':'+';
  }); }
  var postId=(document.body.className.match(/postid-(\d+)/)||[])[1];
  var api='/website_d32ed8a1/wp-json/wp/v2';
  var names=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function shiftMonth(key,delta){ var p=key.split('-'); var d=new Date(Date.UTC(parseInt(p[0],10),parseInt(p[1],10)-1+delta,1)); return d.toISOString().slice(0,7); }
  function label(k){ var p=k.split('-'); return names[parseInt(p[1],10)-1]+' '+p[0]; }
  function pad(n){ return n<10?'0'+n:String(n); }
  if(!postId) return;
  fetch(api+'/posts/'+postId+'?_fields=categories,date',{credentials:'same-origin'})
    .then(function(r){ return r.json(); })
    .then(function(post){
      var cats=post.categories||[];
      if(!cats.length) throw new Error('no category');
      return fetch(api+'/categories?include='+cats.join(',')+'&_fields=id,slug,name',{credentials:'same-origin'})
        .then(function(r){ return r.json(); })
        .then(function(list){ var c=(list||[])[0]||{id:cats[0],slug:'blog'}; c.date=post.date||''; return c; });
    })
    .then(function(cat){
      function fetchAllDates(catId){
        var acc=[];
        function step(n){
          return fetch(api+'/posts?categories='+catId+'&per_page=100&page='+n+'&_fields=date',{credentials:'same-origin'}).then(function(r){
            if(!r.ok) throw new Error('dates fetch failed');
            var tp=parseInt(r.headers.get('X-WP-TotalPages')||'1',10)||1;
            return r.json().then(function(posts){ acc=acc.concat(posts||[]); return n<tp?step(n+1):acc; });
          });
        }
        return step(1);
      }
      var isNote=cat.slug==='note';
      if(isNote){ root.querySelectorAll('.jsk-single__meta .wp-block-post-terms a').forEach(function(t){ t.textContent='Note'; }); }
      var page=isNote?'/website_d32ed8a1/note/?v=14':'/website_d32ed8a1/blog/?v=14';
      var active=document.querySelector('.lp-nav__links a[href^="'+(isNote?'/website_d32ed8a1/note/':'/website_d32ed8a1/blog/')+'"]');
      if(active) active.setAttribute('aria-current','page');
      var current=String(cat.date||'').slice(0,7);
      var simulateMonths=parseInt(new URLSearchParams(location.search).get('simulate_months')||'0',10)||0;
      return fetchAllDates(cat.id)
        .then(function(posts){
          var seen={}, keys=[];
          (posts||[]).forEach(function(p){ var k=String(p.date||'').slice(0,7); if(k&&!seen[k]){ seen[k]=1; keys.push(k); } });
          keys.sort().reverse();
          if(monthsBox){
            monthsBox.textContent='';
            var all=document.createElement('a'); all.href=page; all.textContent='All posts'; monthsBox.appendChild(all);
            keys.forEach(function(k){
              var a=document.createElement('a'); a.href=page+'&month='+k; a.textContent=label(k);
              if(k===current) a.className='is-active';
              monthsBox.appendChild(a);
            });
            if(simulateMonths>0){
              var baseKey=keys.length?keys[keys.length-1]:'2026-12';
              for(var si=1;si<=simulateMonths;si++){
                var sk=shiftMonth(baseKey,-si); var sa=document.createElement('a');
                sa.href=page+'&month='+sk; sa.textContent=label(sk); monthsBox.appendChild(sa);
              }
            }
          }
          if(!isNote){
            var content=root.querySelector('.wp-block-post-content');
            if(content){
              var meta=document.createElement('div'); meta.className='jsk-article-meta';
              meta.innerHTML='<span>[ LOG #'+postId+' ]</span><span class="jsk-sep">|</span><span>[ ORCHESTRATOR: HERMES ]</span><span class="jsk-sep">|</span><span>[ INPUT: DAILY METRICS ]</span>';
              content.insertBefore(meta,content.firstChild);
              var call=document.createElement('div'); call.className='jsk-article-callout';
              call.innerHTML='<span class="jsk-article-callout__mark" aria-hidden="true">&gt;</span><span>This entry was drafted, audited, and published autonomously. Need this pipeline for your team\'s data? <a href="/website_d32ed8a1/contact/">[ Deploy this architecture -&gt; ]</a></span>';
              content.appendChild(call);
            }
          }
        });
    })
    .catch(function(){ if(monthsBox) monthsBox.textContent=''; });
})();
