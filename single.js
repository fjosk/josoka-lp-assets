(function(){
  'use strict';
  var root=document.querySelector('[data-single]'); if(!root) return;
  var LP=window.LP; if(!LP) return;
  var monthsBox=root.querySelector('[data-single-months]');
  var rail=monthsBox?monthsBox.closest('.lp-rail'):null;
  var toggle=rail?rail.querySelector('.jsk-months-toggle'):null;
  LP.bindMonthsToggle(rail,toggle);
  var postId=(document.body.className.match(/postid-(\d+)/)||[])[1];
  var api=LP.rest;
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
      var isNote=cat.slug==='note';
      if(isNote){ root.querySelectorAll('.jsk-single__meta .wp-block-post-terms a').forEach(function(t){ t.textContent='Note'; }); }
      var kind=isNote?'note':'blog';
      var page=LP.site+'/'+kind+'/';
      if(LP.version) page+='?v='+encodeURIComponent(LP.version);
      var active=document.querySelector('.lp-nav__links a[href^="'+LP.site+'/'+kind+'/"]');
      if(active) active.setAttribute('aria-current','page');
      var langLink=document.querySelector('.lp-lang'); if(langLink) langLink.href=LP.site+'/id/'+kind+'/'+(LP.version?'?v='+encodeURIComponent(LP.version):'');
      var current=String(cat.date||'').slice(0,7);
      return LP.fetchAllDates(cat.id)
        .then(function(posts){
          var keys=LP.monthKeys(posts);
          if(monthsBox){
            monthsBox.textContent='';
            var all=document.createElement('a'); all.href=page; all.textContent=LP.lang==='id'?'Semua post':'All posts'; monthsBox.appendChild(all);
            keys.forEach(function(k){
              var a=document.createElement('a'); a.href=page+'&month='+k; a.textContent=LP.monthLabel(k);
              if(k===current) a.className='is-active';
              monthsBox.appendChild(a);
            });
          }
          if(!isNote){
            var content=root.querySelector('.wp-block-post-content');
            if(content){
              var meta=document.createElement('div'); meta.className='jsk-article-meta';
              meta.innerHTML='<span>[ LOG #'+postId+' ]</span><span class="jsk-sep">|</span><span>[ ORCHESTRATOR: HERMES ]</span><span class="jsk-sep">|</span><span>[ INPUT: DAILY METRICS ]</span>';
              content.insertBefore(meta,content.firstChild);
              var call=document.createElement('div'); call.className='jsk-article-callout';
              call.innerHTML='<span class="jsk-article-callout__mark" aria-hidden="true">&gt;</span><span>This entry was drafted, audited, and published autonomously. Need this pipeline for your team\'s data? <a href="'+LP.site+'/contact/">[ Deploy this architecture -&gt; ]</a></span>';
              content.appendChild(call);
            }
          }
        });
    })
    .catch(function(){ if(monthsBox) monthsBox.textContent=''; });
})();
