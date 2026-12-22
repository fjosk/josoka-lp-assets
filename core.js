(function(){
  'use strict';
  var root=document.querySelector('.jsk-lp'); if(!root) return;
  var cfg=window.LP_CONFIG||{};
  var site=String(cfg.site||'/website_d32ed8a1').replace(/\/$/,'');
  var version=String(cfg.version||'');
  var rest=site+'/wp-json/wp/v2';
  var lang=root.getAttribute('data-lang')==='id'?'id':'en';
  var reduce=false; try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  function clamp01(v){ return Math.min(1,Math.max(0,v)); }
  function wholeVisible(el){
    var r=el.getBoundingClientRect(); var vh=window.innerHeight||1;
    if(r.bottom>vh) return false; if(r.top>=0) return true; return r.height>vh;
  }
  function withVersion(url){
    url=String(url||''); if(!url||!version) return url;
    return url+(url.indexOf('?')>-1?'&':'?')+'v='+encodeURIComponent(version);
  }
  var scrollFns=[]; var ticking=false; var lastY=window.scrollY||0; var up=false;
  function onScroll(fn){ if(typeof fn==='function') scrollFns.push(fn); }
  function runScroll(){ ticking=false; var y=window.scrollY||document.documentElement.scrollTop||0; up=y<lastY; lastY=y; for(var i=0;i<scrollFns.length;i++){ scrollFns[i](); } }
  function schedule(){ if(!ticking){ ticking=true; requestAnimationFrame(runScroll); } }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  var revealEls=root.querySelectorAll('[data-reveal],[data-proof]');
  var cta=root.querySelector('.lp-cta');
  function toggleReveals(){
    var vh=window.innerHeight||1;
    revealEls.forEach(function(el){
      var r=el.getBoundingClientRect();
      var top=Math.max(r.top,0), bottom=Math.min(r.bottom,vh*0.94);
      var vis=Math.max(0,bottom-top);
      var ratio=vis/Math.min(r.height||1,vh*0.94);
      var inView=ratio>=0.14;
      if(!up){ if(inView || r.bottom<=0) el.classList.add('is-visible'); }
      else if(r.top>=vh){ el.classList.remove('is-visible'); }
      else { el.classList.add('is-visible'); }
    });
  }
  if(reduce){
    revealEls.forEach(function(el){ el.classList.add('is-visible'); });
    if(cta) cta.classList.add('is-visible');
  } else {
    onScroll(toggleReveals);
  }
  var railLinks=Array.prototype.slice.call(root.querySelectorAll('.lp-rail a')).filter(function(a){
    var href=a.getAttribute('href')||''; return href.charAt(0)==='#';
  });
  var sections=railLinks.map(function(a){ return document.getElementById((a.getAttribute('href')||'').slice(1)); }).filter(Boolean);
  if('IntersectionObserver' in window && sections.length){
    var railIO=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){
          railLinks.forEach(function(a){ a.classList.toggle('is-active',a.getAttribute('href')==='#'+e.target.id); });
        }
      });
    },{rootMargin:'-35% 0px -55% 0px',threshold:0});
    sections.forEach(function(el){ railIO.observe(el); });
  }
  var yearEl=root.querySelector('[data-copyright-year]');
  if(yearEl) yearEl.textContent=String(new Date().getFullYear());
  var progressBar=root.querySelector('.lp-progress__bar');
  onScroll(function(){
    var y=window.scrollY||document.documentElement.scrollTop||0;
    var docH=document.documentElement.scrollHeight-window.innerHeight;
    if(progressBar) progressBar.style.transform='scaleX('+(docH>0?clamp01(y/docH):0)+')';
    if(cta){ var cr=cta.getBoundingClientRect(); var vh=window.innerHeight||1; if(!up){ if((cr.top<vh*0.85 && cr.bottom>0) || cr.bottom<=0) cta.classList.add('is-visible'); } else if(cr.top>=vh){ cta.classList.remove('is-visible'); } else { cta.classList.add('is-visible'); } }
  });

  function escHtml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function decodeHtml(s){ var d=document.createElement('div'); d.innerHTML=s||''; return (d.textContent||'').replace(/\s+/g,' ').trim(); }
  var shortMonths=lang==='id'?['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var moreLabel=lang==='id'?'Baca selengkapnya':'Read more';
  function fmtDate(iso){
    var d=String(iso||'').slice(0,10).split('-'); if(d.length!==3) return '';
    return shortMonths[parseInt(d[1],10)-1]+' '+parseInt(d[2],10)+', '+d[0];
  }
  function makeCard(post){
    var title=decodeHtml(post&&post.title&&post.title.rendered||'');
    var ex=decodeHtml(post&&post.excerpt&&post.excerpt.rendered||'').replace(/\s*\[…\]\s*$/,'').trim();
    var url=withVersion(post&&post.link||'');
    var date=post&&post.date||'';
    var media=(post&&post._embedded&&post._embedded['wp:featuredmedia']&&post._embedded['wp:featuredmedia'][0])||{};
    var sizes=(media.media_details&&media.media_details.sizes)||{};
    var sz=sizes.medium_large||sizes.large||null;
    var img=(sz&&sz.source_url)||media.source_url||'';
    var w=(sz&&sz.width)||1200, h=(sz&&sz.height)||630;
    var alt=media.alt_text||title;
    var art=document.createElement('article');
    art.className='wp-block-group jsk-post-card';
    var htm='';
    if(img) htm+='<figure class="jsk-post-thumb"><a href="'+escHtml(url)+'"><img loading="lazy" width="'+w+'" height="'+h+'" src="'+escHtml(img)+'" alt="'+escHtml(alt)+'"></a></figure>';
    htm+='<div class="jsk-post-date"><time datetime="'+escHtml(date.slice(0,10))+'">'+escHtml(fmtDate(date))+'</time></div>';
    htm+='<h2 class="jsk-post-title"><a href="'+escHtml(url)+'">'+escHtml(title)+'</a></h2>';
    htm+='<div class="jsk-post-excerpt"><p class="wp-block-post-excerpt__excerpt">'+escHtml(ex)+'</p><p class="wp-block-post-excerpt__more-text"><a class="wp-block-post-excerpt__more-link" href="'+escHtml(url)+'">'+moreLabel+' &rarr;</a></p></div>';
    art.innerHTML=htm;
    return art;
  }
  function loadExcerpts(){
    var box=root.querySelector('[data-excerpts]'); if(!box||!window.fetch) return;
    fetch(rest+'/posts?per_page=6&_embed=wp:featuredmedia&_fields=id,date,link,title,excerpt,featured_media,_links,_embedded',{credentials:'same-origin'}).then(function(r){
      if(!r.ok) throw new Error('posts fetch failed');
      return r.json();
    }).then(function(posts){
      if(!posts||!posts.length) throw new Error('no posts');
      var picked=[], used={};
      posts.forEach(function(p){
        var d=String(p.date||'').slice(0,10);
        if(picked.length<3&&d&&!used[d]){ picked.push(p); used[d]=1; }
      });
      if(picked.length<3) picked=posts.slice(0,3);
      box.textContent='';
      picked.forEach(function(p){ var card=makeCard(p); card.classList.add('is-in'); box.appendChild(card); });
      box.hidden=!box.children.length;
      if(window.LP&&LP.refresh) LP.refresh();
    }).catch(function(){});
  }
  var loader=document.getElementById('lp-loader');
  var loaderBar=loader?loader.querySelector('.lp-loader__bar span'):null;
  var loaderNum=loader?loader.querySelector('.lp-loader__num'):null;
  var loaderMascot=loader?loader.querySelector('.lp-loader__mascot'):null;
  if(loaderMascot){ var idleSrc=loaderMascot.getAttribute('data-src'); if(idleSrc&&!loaderMascot.getAttribute('src')) loaderMascot.src=idleSrc; }
  var loaderFinished=false, loaderCbs=[], waveStarted=false, waveRequested=false, ratioNow=0;
  var preloaded=false;
  try{ preloaded=sessionStorage.getItem('lp_preloaded')==='1'; }catch(e){}
  function onLoaderDone(fn){ if(typeof fn!=='function') return; if(loaderFinished) fn(); else loaderCbs.push(fn); }
  function requestWave(){
    if(waveRequested||waveStarted||loaderFinished||!loaderMascot||reduce) return;
    waveRequested=true;
    setTimeout(function(){
      if(loaderFinished||waveStarted||ratioNow>=.65) return;
      var wave=loaderMascot.getAttribute('data-wave');
      if(!wave) return;
      waveStarted=true;
      loaderMascot.classList.add('is-waving');
      loaderMascot.src=wave;
    },0);
  }
  function finishLoader(){
    if(loaderFinished) return; loaderFinished=true;
    try{ sessionStorage.setItem('lp_preloaded','1'); }catch(e){}
    if(loaderBar) loaderBar.style.transform='scaleX(1)';
    if(loaderNum) loaderNum.textContent='100%';
    for(var i=0;i<loaderCbs.length;i++) loaderCbs[i]();
    loaderCbs=[];
    if(loader){ loader.classList.add('is-done'); setTimeout(function(){ if(loader.parentNode) loader.parentNode.removeChild(loader); if(window.LP&&LP.refresh) LP.refresh(); },450); }
  }
  if(loader && preloaded){
    if(loader.parentNode) loader.parentNode.removeChild(loader);
    loader=null; loaderBar=null; loaderNum=null; loaderMascot=null;
  }
  if(loader){
    var srcs=[], seen={};
    root.querySelectorAll('img').forEach(function(im){ if(im.closest('[data-archive-grid]')) return; var s=im.getAttribute('src'); if(s && !seen[s]){ seen[s]=1; srcs.push(s); } });
    (window.LP_PRELOAD||[]).forEach(function(s){ if(s && !seen[s]){ seen[s]=1; srcs.push(s); } });
    var waveSrc=loaderMascot?loaderMascot.getAttribute('data-wave'):''; if(waveSrc && !seen[waveSrc]){ seen[waveSrc]=1; srcs.push(waveSrc); }
    var jobs=srcs.map(function(s){ return new Promise(function(resolve){ var im=new Image(); im.onload=resolve; im.onerror=resolve; im.src=s; }); });
    var preCss=document.querySelector('link[rel="preload"][as="style"]');
    if(preCss) jobs.push(fetch(preCss.href,{cache:'force-cache'}).catch(function(){}));
    if(document.fonts&&document.fonts.ready) jobs.push(document.fonts.ready.catch(function(){}));
    var total=jobs.length, done=0;
    if(!total) finishLoader();
    else jobs.forEach(function(job){
      Promise.resolve(job).then(function(){
        done++;
        var ratio=done/total; ratioNow=ratio;
        if(loaderBar) loaderBar.style.transform='scaleX('+ratio.toFixed(3)+')';
        if(loaderNum) loaderNum.textContent=Math.round(ratio*100)+'%';
        if(ratio>=.5 && ratio<1) requestWave();
        if(done>=total) finishLoader();
      });
    });
  } else { finishLoader(); }

  var LP={
    root:root, site:site, rest:rest, version:version, lang:lang, reduce:reduce,
    clamp01:clamp01, wholeVisible:wholeVisible, onScroll:onScroll, refresh:runScroll,
    onLoaderDone:onLoaderDone, card:makeCard, withVersion:withVersion,
    monthNames:lang==='id'?['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']:['January','February','March','April','May','June','July','August','September','October','November','December'],
  };
  LP.pad=function(n){ return n<10?'0'+n:String(n); };
  LP.monthLabel=function(key){ var p=key.split('-'); return LP.monthNames[parseInt(p[1],10)-1]+' '+p[0]; };
  LP.monthKeys=function(posts){
    var seen={}, keys=[];
    (posts||[]).forEach(function(p){ var k=String(p.date||'').slice(0,7); if(k&&!seen[k]){ seen[k]=1; keys.push(k); } });
    return keys.sort().reverse();
  };
  LP.monthRange=function(key){
    var p=key.split('-'), y=parseInt(p[0],10), m=parseInt(p[1],10);
    var ny=y, nm=m+1; if(nm>12){ nm=1; ny++; }
    return {after:y+'-'+LP.pad(m)+'-01T00:00:00', before:ny+'-'+LP.pad(nm)+'-01T00:00:00'};
  };
  LP.fetchAllDates=function(catId){
    var acc=[];
    function step(n){
      return fetch(rest+'/posts?categories='+catId+'&per_page=100&page='+n+'&_fields=date',{credentials:'same-origin'}).then(function(r){
        if(!r.ok) throw new Error('dates fetch failed');
        var tp=parseInt(r.headers.get('X-WP-TotalPages')||'1',10)||1;
        return r.json().then(function(posts){ acc=acc.concat(posts||[]); return n<tp?step(n+1):acc; });
      });
    }
    return step(1);
  };
  LP.bindMonthsToggle=function(rail,toggle){
    function close(){
      if(!rail||!rail.classList.contains('is-open')||!window.matchMedia('(max-width:1439px)').matches) return;
      rail.classList.remove('is-open'); if(toggle) toggle.setAttribute('aria-expanded','false');
      var sp=toggle?toggle.querySelector('span'):null; if(sp) sp.textContent='+';
    }
    if(toggle){ toggle.addEventListener('click',function(){
      var open=rail.classList.toggle('is-open'); toggle.setAttribute('aria-expanded',open?'true':'false');
      var sp=toggle.querySelector('span'); if(sp) sp.textContent=open?'-':'+';
    }); }
    return close;
  };
  window.LP=LP;
  runScroll();
  window.addEventListener('load',schedule);
  window.addEventListener('pageshow',schedule);
  setTimeout(schedule,350);
  loadExcerpts();
})();
