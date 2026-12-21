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

  function cleanTxt(html){ var d=document.createElement('div'); d.innerHTML=html||''; return (d.textContent||'').replace(/\s+/g,' ').trim(); }
  function loadExcerpts(){
    var box=root.querySelector('[data-excerpts]'); if(!box||!window.fetch) return;
    var apiLink=document.querySelector('link[rel="https://api.w.org/"]');
    var api=apiLink?apiLink.href:(location.origin+'/website_d32ed8a1/wp-json/');
    if(api.charAt(api.length-1)!=='/') api+='/';
    var catMap={}, ids=[];
    Promise.all([
      fetch(api+'wp/v2/categories?slug=notes&_fields=id,slug,name').then(function(r){ return r.json(); }),
      fetch(api+'wp/v2/categories?slug=health-log&_fields=id,slug,name').then(function(r){ return r.json(); })
    ]).then(function(cats){
      cats.forEach(function(arr){ (arr||[]).forEach(function(c){ catMap[c.id]=c; ids.push(c.id); }); });
      if(!ids.length) throw new Error('no categories');
      return fetch(api+'wp/v2/posts?categories='+ids.join(',')+'&per_page=12&orderby=date&order=desc&_embed=wp:featuredmedia&_fields=id,date,title,excerpt,link,categories,_links,_embedded').then(function(r){ return r.json(); });
    }).then(function(posts){
      if(!Array.isArray(posts)||!posts.length) return;
      var picked=[], used={};
      posts.forEach(function(p){ var d=(p.date||'').slice(0,10); if(picked.length<3&&!used[d]){ picked.push(p); used[d]=1; } });
      if(picked.length<3) posts.forEach(function(p){ if(picked.length<3&&picked.indexOf(p)<0) picked.push(p); });
      function hasCat(p,slug){ return (p.categories||[]).some(function(id){ return catMap[id]&&catMap[id].slug===slug; }); }
      if(picked.length===3){
        var hasNote=picked.some(function(p){ return hasCat(p,'notes'); }), hasLog=picked.some(function(p){ return hasCat(p,'health-log'); });
        if(!hasNote||!hasLog){
          var alt=posts.filter(function(p){ return picked.indexOf(p)<0 && hasCat(p,!hasNote?'notes':'health-log'); })[0];
          if(alt){ picked[picked.length-1]=alt; picked.sort(function(a,b){ return (b.date||'').localeCompare(a.date||''); }); }
        }
      }
      box.textContent='';
      picked.slice(0,3).forEach(function(p){
        var a=document.createElement('a'); a.className='lp-excerpt'; a.href=p.link||'/website_d32ed8a1/blog/';
        var media=(p._embedded&&p._embedded['wp:featuredmedia']&&p._embedded['wp:featuredmedia'][0])||null;
        if(media&&media.source_url){
          var mwrap=document.createElement('span'); mwrap.className='lp-excerpt__media';
          var img=document.createElement('img'); img.className='lp-excerpt__img'; img.src=media.source_url; img.alt=media.alt_text||cleanTxt(p.title&&p.title.rendered); img.loading='lazy'; img.decoding='async';
          mwrap.appendChild(img); a.appendChild(mwrap);
        }
        var meta=document.createElement('span'); meta.className='lp-excerpt__meta';
        var tag=document.createElement('span'); tag.className='lp-excerpt__tag';
        var cat=null; (p.categories||[]).some(function(id){ if(catMap[id]){ cat=catMap[id]; return true; } });
        tag.textContent=cat&&cat.slug==='notes'?'Notes':'Health log';
        var time=document.createElement('time'); time.dateTime=(p.date||'').slice(0,10);
        var parts=(p.date||'').slice(0,10).split('-');
        if(parts.length===3){ time.textContent=new Date(Date.UTC(+parts[0],+parts[1]-1,+parts[2])).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}); }
        meta.appendChild(tag); meta.appendChild(time);
        var h=document.createElement('h3'); h.className='lp-excerpt__title'; h.textContent=cleanTxt(p.title&&p.title.rendered);
        var txt=cleanTxt(p.excerpt&&p.excerpt.rendered).replace(/\s*\[\u2026\]\s*$/,'');
        if(txt.length>155){ txt=txt.slice(0,155); var sp=txt.lastIndexOf(' '); if(sp>120) txt=txt.slice(0,sp); txt+='\u2026'; }
        var ex=document.createElement('p'); ex.className='lp-excerpt__text'; ex.textContent=txt;
        a.appendChild(meta); a.appendChild(h); a.appendChild(ex); box.appendChild(a);
      });
      box.hidden=!box.children.length;
      if(window.LP&&LP.refresh) LP.refresh();
    }).catch(function(){});
  }
  window.LP={root:root,reduce:reduce,clamp01:clamp01,wholeVisible:wholeVisible,onScroll:onScroll,refresh:runScroll};
  runScroll();
  loadExcerpts();
})();
