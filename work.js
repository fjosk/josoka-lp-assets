(function(){
  'use strict';
  var LP=window.LP; if(!LP) return;
  var root=LP.root; if(LP.reduce) return;
  var stats=root.querySelector('[data-stats]');
  var nums=Array.prototype.slice.call(root.querySelectorAll('.lp-stat__num[data-count]'));
  if(!stats || !nums.length) return;
  var counted=false;
  function fmt(n){ return n.toLocaleString('en-US'); }
  function count(){
    if(counted) return; counted=true;
    nums.forEach(function(el){
      var target=parseInt(el.getAttribute('data-count'),10);
      var start=Date.now(), dur=1500;
      el.textContent='0';
      var timer=setInterval(function(){
        var p=Math.min(1,(Date.now()-start)/dur);
        var e=1-Math.pow(1-p,3);
        el.textContent=fmt(Math.round(target*e));
        if(p>=1){ clearInterval(timer); el.textContent=fmt(target); }
      },16);
    });
  }
  nums.forEach(function(el){ el.textContent='0'; });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ count(); io.unobserve(e.target); }
      });
    },{threshold:.14,rootMargin:'0px 0px -6% 0px'});
    io.observe(stats);
  } else { count(); }
})();
