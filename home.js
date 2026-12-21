(function(){
  'use strict';
  var LP=window.LP; if(!LP) return;
  var root=LP.root;
  var reduce=LP.reduce;
  var clamp01=LP.clamp01;
  var wholeVisible=LP.wholeVisible;
  var loader=document.getElementById('lp-loader');
  var loaderBar=loader?loader.querySelector('.lp-loader__bar span'):null;
  var loaderNum=loader?loader.querySelector('.lp-loader__num'):null;
  var loaderDone=false;
  function closeLoader(){
    if(loaderDone) return; loaderDone=true;
    var hc=root.querySelector('.lp-hero__copy'); if(hc) hc.classList.add('is-visible');
    if(loaderBar) loaderBar.style.transform='scaleX(1)';
    if(loaderNum) loaderNum.textContent='100%';
    if(loader){ loader.classList.add('is-done'); setTimeout(function(){ if(loader.parentNode) loader.parentNode.removeChild(loader); },450); }
  }
  if(loader){
    var srcs=[], seen={};
    root.querySelectorAll('img').forEach(function(im){ var s=im.getAttribute('src'); if(s && !seen[s]){ seen[s]=1; srcs.push(s); } });
    var total=srcs.length, done=0;
    if(total){
      srcs.forEach(function(s){ var im=new Image(); im.onload=function(){ done++; if(loaderBar) loaderBar.style.transform='scaleX('+(done/total).toFixed(3)+')'; if(loaderNum) loaderNum.textContent=Math.round(done/total*100)+'%'; if(done>=total) closeLoader(); }; im.onerror=im.onload; im.src=s; });
      setTimeout(closeLoader,2800);
    } else { closeLoader(); }
  } else { closeLoader(); }
  if(reduce) return;
var proofData=[{w:127.8,s:23.8,sl:3.0},{w:126.8,s:33.7,sl:5.3},{w:128.5,s:43.9,sl:4.8},{w:127.6,s:20.2,sl:5.0},{w:125.8,s:3.3,sl:10.0},{w:123.9,s:13.6,sl:8.6},{w:122.6,s:23.8,sl:7.2},{w:122.7,s:0.0,sl:5.8},{w:121.5,s:0.0,sl:7.2},{w:120.3,s:0.9,sl:8.7},{w:122.5,s:15.0,sl:7.0},{w:121.5,s:11.7,sl:16.0},{w:124.0,s:8.3,sl:11.5},{w:124.0,s:22.5,sl:7.0},{w:124.8,s:20.7,sl:7.0},{w:123.1,s:20.3,sl:8.0},{w:122.4,s:5.9,sl:6.0},{w:123.4,s:33.0,sl:7.5},{w:121.0,s:20.0,sl:5.0},{w:121.3,s:20.1,sl:7.0},{w:122.8,s:25.5,sl:3.5},{w:121.3,s:19.1,sl:7.5},{w:119.6,s:30.5,sl:6.0},{w:119.6,s:17.6,sl:5.0},{w:118.5,s:5.9,sl:7.5},{w:122.0,s:21.4,sl:7.0},{w:119.6,s:8.3,sl:8.0},{w:122.5,s:24.1,sl:8.0},{w:120.6,s:6.3,sl:12.0},{w:122.5,s:22.3,sl:4.0},{w:120.0,s:5.6,sl:8.5},{w:121.4,s:21.4,sl:6.5},{w:122.3,s:18.4,sl:2.0},{w:121.7,s:15.5,sl:11.0},{w:121.4,s:0.0,sl:7.5},{w:120.2,s:9.1,sl:9.0},{w:124.4,s:18.3,sl:8.0},{w:121.3,s:21.5,sl:4.0},{w:120.5,s:14.2,sl:8.0},{w:120.7,s:13.8,sl:7.0},{w:120.8,s:22.1,sl:10.0},{w:121.0,s:26.0,sl:4.0},{w:119.0,s:20.1,sl:10.0},{w:118.1,s:20.1,sl:7.0},{w:118.1,s:16.8,sl:9.0},{w:120.0,s:3.4,sl:6.5},{w:120.5,s:13.0,sl:8.0}];
  var metricEls={}; root.querySelectorAll('[data-metric]').forEach(function(el){ metricEls[el.getAttribute('data-metric')]=el; });
  var proofGrid=root.querySelector('#proof .lp-proof__grid');
  var dash=root.querySelector('.lp-dash');
  var heroVisual=root.querySelector('.lp-hero__visual');
  var cascade=root.querySelector('.lp-cascade__deck');
  var cascadeTitle=root.querySelector('#training .lp-h2');
  var cascadeCards=cascade?Array.prototype.slice.call(cascade.querySelectorAll('.lp-cascade__card')):[];
  var arch=root.querySelector('.lp-arch');
  var archSec=root.querySelector('#architecture');
  var b2b=root.querySelector('.lp-b2b');
  var b2bSec=root.querySelector('#use-cases');
  function syncProof(p){
    if(dash) dash.style.setProperty('--p',p.toFixed(3));
    var n=proofData.length; var idx=p*(n-1); var i=Math.min(n-2,Math.floor(idx)); var f=idx-i;
    var a=proofData[i], b=proofData[i+1];
    var w=a.w+(b.w-a.w)*f, s=a.s+(b.s-a.s)*f, sl=a.sl+(b.sl-a.sl)*f;
    var lost=w-proofData[0].w;
    if(metricEls.weight) metricEls.weight.textContent=w.toFixed(1);
    if(metricEls.lost) metricEls.lost.textContent=(Math.abs(lost)<0.05?0:lost).toFixed(1);
    if(metricEls.steps) metricEls.steps.textContent=s.toFixed(1);
    if(metricEls.sleep) metricEls.sleep.textContent=sl.toFixed(1);
  }
  LP.onScroll(function(){
    var y=window.scrollY||document.documentElement.scrollTop||0;
    if(heroVisual && window.innerWidth>900){ heroVisual.style.transform='translate3d(0,'+(Math.min(y,window.innerHeight)*0.07)+'px,0)'; }
    var vh=window.innerHeight||1;
    if(proofGrid){
      var r=proofGrid.getBoundingClientRect();
      syncProof(clamp01((vh*0.95-r.top)/(vh*0.83)));
    }
    if(arch && archSec && !arch.classList.contains('is-visible') && wholeVisible(archSec)) arch.classList.add('is-visible');
    if(b2b && b2bSec && !b2b.classList.contains('is-visible') && wholeVisible(b2bSec)) b2b.classList.add('is-visible');
    if(cascadeCards.length && cascadeTitle){
      var tr=cascadeTitle.getBoundingClientRect();
      var cp2=clamp01((vh-tr.top)/vh);
      var delays=[.30,.15,0];
      cascadeCards.forEach(function(card,i){
        var lp=Math.min(1,Math.max(0,(cp2-delays[i])/.7));
        card.style.opacity=lp.toFixed(3);
        card.style.transform='translate3d(0,'+((1-lp)*140).toFixed(1)+'px,0) rotate('+((1-lp)*-12).toFixed(2)+'deg)';
      });
    }
  });
  LP.refresh();
})();
