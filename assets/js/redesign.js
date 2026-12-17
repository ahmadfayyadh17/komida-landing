/* =========================================================
   KOMIDA redesign: cinematic hero scrub + Lenis smooth scroll.
   Runs only on desktop (>=1024px) with motion allowed. Phones,
   tablets and reduced-motion users keep the static poster and
   download no frames and no Lenis.
========================================================= */
(function(){
  var desktopMotion=window.matchMedia('(min-width:1024px) and (prefers-reduced-motion:no-preference)');
  if(!desktopMotion.matches)return;

  /* ---- Lenis smooth scrolling (pinned version) ---- */
  var lenisScript=document.createElement('script');
  lenisScript.src='assets/js/lenis-1.3.26.min.js';
  lenisScript.async=true;
  lenisScript.onload=function(){
    if(!window.Lenis)return;
    new window.Lenis({autoRaf:true,anchors:true});
  };
  document.head.appendChild(lenisScript);

  /* ---- Hero image-sequence scrub ---- */
  var hero=document.getElementById('top');
  var media=hero&&hero.querySelector('.hero-media');
  var canvas=media&&media.querySelector('.hero-canvas');
  if(!canvas||!canvas.getContext)return;
  var ctx=canvas.getContext('2d');

  var FRAME_COUNT=120,EAGER=10;
  var frames=new Array(FRAME_COUNT);
  var shown=-1;

  function frameSrc(i){return 'assets/hero/frames/f'+String(i+1).padStart(3,'0')+'.webp';}

  function loadFrame(i){
    return new Promise(function(resolve){
      var img=new Image();
      img.decoding='async';
      img.onload=function(){frames[i]=img;resolve();};
      img.onerror=resolve; // a missing frame falls back to its nearest neighbour
      img.src=frameSrc(i);
    });
  }

  /* 0 at the top of the hero, 1 when its scroll track is used up */
  function progress(){
    var track=hero.offsetHeight-window.innerHeight;
    if(track<=0)return 0;
    return Math.min(Math.max(-hero.getBoundingClientRect().top/track,0),1);
  }

  function nearestLoaded(i){
    for(var j=i;j>=0;j--)if(frames[j])return j;
    for(j=i+1;j<FRAME_COUNT;j++)if(frames[j])return j;
    return -1;
  }

  /* draw like object-fit:cover with object-position:50% 100% (matches the poster <img>) */
  function draw(img){
    var cw=canvas.width,ch=canvas.height;
    var scale=Math.max(cw/img.naturalWidth,ch/img.naturalHeight);
    var w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,cw,ch);
    ctx.drawImage(img,(cw-w)/2,ch-h,w,h);
  }

  function render(){
    var i=nearestLoaded(Math.round(progress()*(FRAME_COUNT-1)));
    if(i<0||i===shown)return;
    shown=i;
    draw(frames[i]);
  }

  function resize(){
    var dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
    shown=-1;
    render();
  }

  var ticking=false;
  function onScroll(){
    if(ticking)return;
    ticking=true;
    requestAnimationFrame(function(){ticking=false;render();});
  }

  /* Remaining frames load a few at a time once the page has settled */
  function loadRest(){
    var next=EAGER,inFlight=0,PARALLEL=4;
    function pump(){
      while(inFlight<PARALLEL&&next<FRAME_COUNT){
        inFlight++;
        loadFrame(next++).then(function(){inFlight--;render();pump();});
      }
    }
    pump();
  }

  var eager=[];
  for(var i=0;i<EAGER;i++)eager.push(loadFrame(i));
  Promise.all(eager).then(function(){
    resize();
    media.classList.add('is-live');
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',resize);
    if(document.readyState==='complete')loadRest();
    else window.addEventListener('load',loadRest);
  });
})();
