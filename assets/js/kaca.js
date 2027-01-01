/* Kaca cecair: tepi kawalan membiaskan gambar di belakangnya.
   Pembiasan hanya disokong Chromium; pelayar lain kekal dengan kabur dan kilauan tepi. */
(function(){
  const PILIH='.dok,.hero .btn.g,.kawal .jeda',siap=new Set();let n=0;
  const boleh=!!window.chrome&&CSS.supports('backdrop-filter','url(#x)')&&!matchMedia('(prefers-reduced-transparency:reduce)').matches;
  const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('aria-hidden','true');svg.style.cssText='position:absolute;width:0;height:0';document.body.append(svg);
  const E=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
  const pasang=el=>{if(siap.has(el))return;siap.add(el);el.classList.add('cecair');if(!boleh)return;const i=n++;let lama='';
    const lukis=()=>{const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(!w||!h||innerWidth<=1240){el.style.removeProperty('--k-bias');lama='';return}if(lama===w+'x'+h)return;lama=w+'x'+h;
      const r=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2),tepi=Math.min(28,h*.4),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),m=g.createImageData(w,h),d=m.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const px=x+.5-w/2,py=y+.5-h/2,qx=Math.abs(px)-(w/2-r),qy=Math.abs(py)-(h/2-r);let nx,ny,s;if(qx>0&&qy>0){const l=Math.hypot(qx,qy);s=r-l;nx=qx/l;ny=qy/l}else if(qx>qy){s=r-qx;nx=1;ny=0}else{s=r-qy;nx=0;ny=1}
        const t=Math.max(0,1-Math.max(0,s)/tepi),k=t*t,o=(y*w+x)*4;d[o]=128-127*k*nx*Math.sign(px);d[o+1]=128-127*k*ny*Math.sign(py);d[o+2]=128;d[o+3]=255}
      g.putImageData(m,0,0);svg.querySelector('#bias'+i)?.remove();
      const f=E('filter',{id:'bias'+i,filterUnits:'userSpaceOnUse',x:0,y:0,width:w,height:h,'color-interpolation-filters':'sRGB'},svg);E('feImage',{href:c.toDataURL(),x:0,y:0,width:w,height:h,result:'peta',preserveAspectRatio:'none'},f);E('feDisplacementMap',{in:'SourceGraphic',in2:'peta',scale:Math.min(88,h*.8),xChannelSelector:'R',yChannelSelector:'G'},f);
      el.style.setProperty('--k-bias','url(#bias'+i+')')};
    new ResizeObserver(lukis).observe(el);lukis()};
  const cari=()=>document.querySelectorAll(PILIH).forEach(pasang);cari();
  const hero=document.querySelector('.hero');if(hero)new MutationObserver(cari).observe(hero,{childList:true,subtree:true});
})();
