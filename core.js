(function(){
  'use strict';
  var root=document.querySelector('.jsk-lp'); if(!root) return;
  var reduce=false; try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  function clamp01(v){ return Math.min(1,Math.max(0,v)); }
  function wholeVisible(el){
    var r=el.getBoundingClientRect(); var vh=window.innerHeight||1;
    if(r.bottom>vh) return false; if(r.top>=0) return true; return r.height>vh;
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
  var railLinks=Array.prototype.slice.call(root.querySelectorAll('.lp-rail a'));
  var sections=railLinks.map(function(a){ return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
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
  var progressBar=root.querySelector('.lp-progress__bar');
  onScroll(function(){
    var y=window.scrollY||document.documentElement.scrollTop||0;
    var docH=document.documentElement.scrollHeight-window.innerHeight;
    if(progressBar) progressBar.style.transform='scaleX('+(docH>0?clamp01(y/docH):0)+')';
    if(cta){ var cr=cta.getBoundingClientRect(); var vh=window.innerHeight||1; if(!up){ if((cr.top<vh*0.85 && cr.bottom>0) || cr.bottom<=0) cta.classList.add('is-visible'); } else if(cr.top>=vh){ cta.classList.remove('is-visible'); } else { cta.classList.add('is-visible'); } }
  });

  function loadExcerpts(){
    var box=root.querySelector('[data-excerpts]'); if(!box||!window.fetch) return;
    fetch('/website_d32ed8a1/blog/',{credentials:'same-origin'}).then(function(r){
      if(!r.ok) throw new Error('blog archive fetch failed');
      return r.text();
    }).then(function(html){
      var doc=new DOMParser().parseFromString(html,'text/html');
      var cards=Array.prototype.slice.call(doc.querySelectorAll('article.jsk-post-card'));
      if(!cards.length) throw new Error('no archive cards');
      var picked=[], used={};
      cards.forEach(function(card){
        var t=card.querySelector('time');
        var d=t?(t.getAttribute('datetime')||'').slice(0,10):'';
        if(picked.length<3&&d&&!used[d]){ picked.push(card); used[d]=1; }
      });
      if(picked.length<3) picked=cards.slice(0,3);
      box.textContent='';
      picked.forEach(function(card){
        var clone=document.importNode(card,true);
        clone.classList.add('is-in');
        box.appendChild(clone);
      });
      box.hidden=!box.children.length;
      if(window.LP&&LP.refresh) LP.refresh();
    }).catch(function(){});
  }
  var loader=document.getElementById('lp-loader');
  var loaderBar=loader?loader.querySelector('.lp-loader__bar span'):null;
  var loaderNum=loader?loader.querySelector('.lp-loader__num'):null;
  var loaderMascot=loader?loader.querySelector('.lp-loader__mascot'):null;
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
    root.querySelectorAll('img').forEach(function(im){ var s=im.getAttribute('src'); if(s && !seen[s]){ seen[s]=1; srcs.push(s); } });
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
  window.LP={root:root,reduce:reduce,clamp01:clamp01,wholeVisible:wholeVisible,onScroll:onScroll,refresh:runScroll,onLoaderDone:onLoaderDone};
  runScroll();
  window.addEventListener('load',schedule);
  window.addEventListener('pageshow',schedule);
  setTimeout(schedule,350);
  loadExcerpts();
})();
