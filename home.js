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
  var loaderMascot=loader?loader.querySelector('.lp-loader__mascot'):null;
  var loaderDone=false;
  var opsStats=root.querySelector('.lp-ops__stats');
  var opsEls={}; root.querySelectorAll('[data-ops]').forEach(function(el){ opsEls[el.getAttribute('data-ops')]=el; });
  var opsVals=null, opsScheduled=false, heroShownAt=0;
  function fmtOps(n){ return Math.round(n).toLocaleString('en-US'); }
  function setOps(vals){ Object.keys(vals).forEach(function(k){ if(opsEls[k]) opsEls[k].textContent=fmtOps(vals[k]); }); }
  function animateOps(vals){
    var keys=Object.keys(vals), dur=1500, start=Date.now();
    keys.forEach(function(k){ if(opsEls[k]) opsEls[k].textContent='0'; });
    var timer=setInterval(function(){
      var p=Math.min(1,(Date.now()-start)/dur), e=1-Math.pow(1-p,3);
      keys.forEach(function(k){ if(opsEls[k]) opsEls[k].textContent=fmtOps(vals[k]*e); });
      if(p>=1){ clearInterval(timer); setOps(vals); }
    },16);
  }
  function scheduleOps(){
    if(!opsVals || opsScheduled || !heroShownAt) return;
    opsScheduled=true;
    if(reduce){ setOps(opsVals); return; }
    var wait=Math.max(0,80-(Date.now()-heroShownAt));
    setTimeout(function(){ animateOps(opsVals); },wait);
  }
  function wordsIn(node){
    var n=0,i,k;
    if(Array.isArray(node)){ for(i=0;i<node.length;i++) n+=wordsIn(node[i]); return n; }
    if(node && typeof node==='object'){
      if(typeof node.wordCount==='number') n+=node.wordCount;
      for(k in node){ if(k!=='wordCount' && Object.prototype.hasOwnProperty.call(node,k)) n+=wordsIn(node[k]); }
    }
    return n;
  }
  function wpRoot(){
    var apiLink=document.querySelector('link[rel="https://api.w.org/"]');
    var rest=apiLink?apiLink.href:(location.origin+'/wp-json/');
    return rest.charAt(rest.length-1)==='/'?rest:rest+'/';
  }
  function loadOps(){
    if(!opsStats || !window.fetch) return;
    var rest=wpRoot();
    function getPosts(page,acc){
      var u=rest+'wp/v2/posts?per_page=100&page='+page+'&_fields=id,date,yoast_head_json.schema';
      return fetch(u).then(function(r){
        if(!r.ok) throw new Error('ops');
        var total=parseInt(r.headers.get('X-WP-Total')||'0',10); if(total) acc.total=total;
        return r.json();
      }).then(function(j){
        acc.posts=acc.posts.concat(j);
        if(acc.posts.length<acc.total && j.length===100) return getPosts(page+1,acc);
        return acc;
      });
    }
    getPosts(1,{posts:[],total:0}).then(function(acc){
      var posts=acc.posts; if(!posts.length) return;
      var total=acc.total||posts.length, words=0, oldest=null;
      posts.forEach(function(p){
        words+=wordsIn(p.yoast_head_json||{});
        var d=p.date?new Date(p.date):null; if(d && (!oldest || d<oldest)) oldest=d;
      });
      if(words<=0 || !oldest) return;
      var days=Math.max(0,Math.floor((Date.now()-oldest.getTime())/86400000));
      opsVals={days:days,posts:total,words:words};
      scheduleOps();
    }).catch(function(){});
  }
  function finishLoader(){
    var hc=root.querySelector('.lp-hero__copy'); if(hc) hc.classList.add('is-visible');
    heroShownAt=Date.now(); scheduleOps();
    if(loaderBar) loaderBar.style.transform='scaleX(1)';
    if(loaderNum) loaderNum.textContent='100%';
    if(loader){ loader.classList.add('is-done'); setTimeout(function(){ if(loader.parentNode) loader.parentNode.removeChild(loader); if(window.LP&&LP.refresh) LP.refresh(); },450); }
  }
  function closeLoader(){
    if(loaderDone) return; loaderDone=true;
    var wave=loaderMascot?loaderMascot.getAttribute('data-wave'):'';
    if(loaderMascot && wave && !reduce){
      loaderMascot.classList.add('is-waving');
      loaderMascot.src=wave;
      setTimeout(finishLoader,2000);
    } else finishLoader();
  }
  if(loader){
    var srcs=[], seen={};
    root.querySelectorAll('img').forEach(function(im){ var s=im.getAttribute('src'); if(s && !seen[s]){ seen[s]=1; srcs.push(s); } });
    (window.LP_PRELOAD||[]).forEach(function(s){ if(s && !seen[s]){ seen[s]=1; srcs.push(s); } });
    var waveSrc=loaderMascot?loaderMascot.getAttribute('data-wave'):''; if(waveSrc && !seen[waveSrc]){ seen[waveSrc]=1; srcs.push(waveSrc); }
    var jobs=srcs.map(function(s){
      return new Promise(function(resolve){
        var im=new Image();
        im.onload=resolve; im.onerror=resolve; im.src=s;
      });
    });
    var preCss=document.querySelector('link[rel="preload"][as="style"]');
    if(preCss) jobs.push(fetch(preCss.href,{cache:'force-cache'}).catch(function(){}));
    if(document.fonts&&document.fonts.ready) jobs.push(document.fonts.ready.catch(function(){}));
    var total=jobs.length, done=0;
    if(!total) closeLoader();
    else jobs.forEach(function(job){
      Promise.resolve(job).then(function(){
        done++;
        if(loaderBar) loaderBar.style.transform='scaleX('+(done/total).toFixed(3)+')';
        if(loaderNum) loaderNum.textContent=Math.round(done/total*100)+'%';
        if(done>=total) closeLoader();
      });
    });
  } else { closeLoader(); }
  loadOps();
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
  function sectionReady(sec){
    var r=sec.getBoundingClientRect(), vh=window.innerHeight||1;
    if(wholeVisible(sec)) return true;
    if(window.innerWidth<=900) return r.top<vh*0.82 && r.bottom>0;
    return false;
  }
  function syncProof(p){
    if(dash) dash.style.setProperty('--p',p.toFixed(3));
    var n=proofData.length; var idx=p*(n-1); var i=Math.min(n-2,Math.floor(idx)); var f=idx-i;
    var a=proofData[i], b=proofData[i+1];
    var w=a.w+(b.w-a.w)*f, s=a.s+(b.s-a.s)*f, sl=a.sl+(b.sl-a.sl)*f;
    var lost=134-w;
    if(metricEls.weight) metricEls.weight.textContent=w.toFixed(1);
    if(metricEls.lost) metricEls.lost.textContent=lost.toFixed(1);
    if(metricEls.steps) metricEls.steps.textContent=s.toFixed(1);
    if(metricEls.sleep) metricEls.sleep.textContent=sl.toFixed(1);
  }
  function loadHealthStats(){
    if(!window.fetch) return;
    var rest=wpRoot();
    fetch(rest+'wp/v2/categories?slug=health-log&_fields=id,count')
      .then(function(r){ if(!r.ok) throw new Error('cat'); return r.json(); })
      .then(function(cats){
        if(!cats || !cats.length) return;
        return fetch(rest+'wp/v2/posts?categories='+encodeURIComponent(cats[0].id)+'&per_page=1&_fields=id,date,content')
          .then(function(r){ if(!r.ok) throw new Error('post'); return r.json(); })
          .then(function(posts){ return {cats:cats,posts:posts}; });
      })
      .then(function(res){
        var cats=res.cats, posts=res.posts;
        if(!posts || !posts.length) return;
        var doc=new DOMParser().parseFromString(posts[0].content.rendered,'text/html');
        var vals={};
        doc.querySelectorAll('.stat').forEach(function(el){
          var l=el.querySelector('.l'), v=el.querySelector('.v');
          if(l&&v) vals[l.textContent.trim().toLowerCase()]=v.textContent.trim();
        });
        var num=function(s){ return parseFloat((s||'').replace(/[^0-9.+-]/g,'')); };
        var w=num(vals.weight), st=num(vals.steps), sl=num(vals.sleep);
        if(!isFinite(w)||!isFinite(st)||!isFinite(sl)) return;
        proofData[proofData.length-1]={w:w,s:st/1000,sl:sl};
        if(metricEls.kcal) metricEls.kcal.textContent=(isFinite(num(vals['kcal total']))?num(vals['kcal total']):0).toLocaleString('en-US');
        if(metricEls.deficit) metricEls.deficit.textContent=(isFinite(num(vals['kcal deficit']))?num(vals['kcal deficit']):0).toLocaleString('en-US');
        if(metricEls.delta && isFinite(num(vals['since yesterday']))){ var d=num(vals['since yesterday']); metricEls.delta.textContent=(d>=0?'+':'')+d.toFixed(1); }
        if(metricEls.days) metricEls.days.textContent=String(cats[0].count||'');
        LP.refresh();
      }).catch(function(){});
  }
  loadHealthStats();
  var lastY=window.scrollY||0;
  LP.onScroll(function(){
    var y=window.scrollY||document.documentElement.scrollTop||0;
    var up=y<lastY; lastY=y;
    if(heroVisual && window.innerWidth>900){ heroVisual.style.transform='translate3d(0,'+(Math.min(y,window.innerHeight)*0.07)+'px,0)'; }
    var vh=window.innerHeight||1;
    if(proofGrid){
      var r=proofGrid.getBoundingClientRect();
      syncProof(clamp01((vh*0.95-r.top)/(vh*0.83)));
    }
    if(arch && archSec){ if(!up){ if(sectionReady(archSec)) arch.classList.add('is-visible'); } else if(archSec.getBoundingClientRect().top>=(window.innerHeight||1)) arch.classList.remove('is-visible'); else arch.classList.add('is-visible'); }
    if(b2b && b2bSec){ if(!up){ if(sectionReady(b2bSec)) b2b.classList.add('is-visible'); } else if(b2bSec.getBoundingClientRect().top>=(window.innerHeight||1)) b2b.classList.remove('is-visible'); else b2b.classList.add('is-visible'); }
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
