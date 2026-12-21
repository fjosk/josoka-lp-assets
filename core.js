(function(){
  'use strict';
  var root=document.querySelector('.jsk-lp'); if(!root) return;
  var reduce=false; try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  function clamp01(v){ return Math.min(1,Math.max(0,v)); }
  function wholeVisible(el){
    var r=el.getBoundingClientRect(); var vh=window.innerHeight||1;
    if(r.bottom>vh) return false; if(r.top>=0) return true; return r.height>vh;
  }
  var scrollFns=[]; var ticking=false;
  function onScroll(fn){ if(typeof fn==='function') scrollFns.push(fn); }
  function runScroll(){ ticking=false; for(var i=0;i<scrollFns.length;i++){ scrollFns[i](); } }
  function schedule(){ if(!ticking){ ticking=true; requestAnimationFrame(runScroll); } }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  var revealEls=root.querySelectorAll('[data-reveal],[data-proof]');
  var cta=root.querySelector('.lp-cta');
  if(reduce){
    revealEls.forEach(function(el){ el.classList.add('is-visible'); });
    if(cta) cta.classList.add('is-visible');
  } else if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    },{threshold:.14,rootMargin:'0px 0px -6% 0px'});
    revealEls.forEach(function(el){ io.observe(el); });
  } else {
    revealEls.forEach(function(el){ el.classList.add('is-visible'); });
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
    if(cta && !cta.classList.contains('is-visible')){ var cr=cta.getBoundingClientRect(); var vh=window.innerHeight||1; if(cr.top<vh*0.85) cta.classList.add('is-visible'); }
  });
  window.LP={root:root,reduce:reduce,clamp01:clamp01,wholeVisible:wholeVisible,onScroll:onScroll,refresh:runScroll};
  runScroll();
})();
