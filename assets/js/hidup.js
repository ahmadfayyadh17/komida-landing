/* Gambar pembukaan yang hidup: api lilin, belon, cahaya di celah daun dan kedalaman latar.
   Hiasan sahaja. Gambar biasa kekal di bawahnya jika WebGL tiada, data dijimatkan atau gerakan dimatikan.
   hari-lahir-topeng.webp: merah = hadapan, hijau = belon, biru = daun dan cahaya.
   hari-lahir-padam.webp: kawasan lilin tanpa api (x 1160-1440, y 600-712 pada gambar 2400 x 1025). */
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  var img = hero && hero.querySelector('img');
  var diam = window.matchMedia('(prefers-reduced-motion:reduce)');
  if (!img || diam.matches || (navigator.connection && navigator.connection.saveData)) return;

  var W = 2400, H = 1025;
  var SUMBU = [[1192, 659], [1242.4, 660], [1283, 682], [1314.4, 647], [1341, 688], [1382.4, 656]];
  var PENUH = [0, 0, 1, 1];
  var TELEFON = [1869 / 4384, 56 / 1872, 2108 / 4384, 1810 / 1872];

  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;varying vec2 v;',
    'uniform sampler2D uImg,uTop,uOff;uniform vec4 uCov,uCrop;uniform vec2 uPar;uniform float uT;',
    'uniform vec2 uW[6];uniform vec3 uL[6];', /* tahap, sudut, terang */
    'const vec2 S=vec2(2400.,1025.);',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'vec3 lit(vec2 f){return texture2D(uImg,(f-uCrop.xy)/uCrop.zw).rgb;}',
    'vec3 off(vec2 g){return texture2D(uOff,(g-vec2(1160.,600.))/vec2(280.,112.)).rgb;}',
    'void main(){',
    ' vec2 iv=v*uCov.zw+uCov.xy,f=iv*uCrop.zw+uCrop.xy;vec3 k=texture2D(uTop,f).rgb;',
    ' vec2 e=smoothstep(vec2(0.),vec2(.05),iv)*smoothstep(vec2(0.),vec2(.05),1.-iv);float t=uT;',
    ' vec2 d=uPar*(1.-k.r);',
    ' float daun=k.b*smoothstep(.62,.3,f.y);',
    ' if(daun>.01)d+=daun*vec2(n(f*vec2(22.,11.)+t*.45)-.5,n(f*vec2(18.,9.)-t*.38)-.5)*vec2(.0042,.0062);',
    ' d+=k.g*vec2(sin(t*.85+f.x*22.)*.0042,sin(t*.62+f.x*31.)*.0068);',
    ' vec2 g=f+d*e.x*e.y;vec3 c=lit(g);',
    ' if(k.b>.01){float s=n(f*vec2(9.,4.6)+vec2(t*.13,-t*.07))*.65+n(f*vec2(21.,10.)+vec2(-t*.19,t*.12))*.35;',
    ' float lum=dot(c,vec3(.3,.59,.11));',
    ' c*=1.+k.b*(smoothstep(.34,.68,s)-.42)*(.16+.5*lum);}',
    ' vec2 r=(f-vec2(.2,-.16))*vec2(2.34,1.);float jauh=smoothstep(1.15,.1,length(r))*(1.-k.r);',
    ' if(jauh>.01)c+=vec3(1.,.93,.74)*smoothstep(.42,.82,n(vec2(atan(r.x,r.y)*8.+t*.05,t*.11)))*jauh*.17*(1.-c);',
    ' vec2 q=f*S;',
    ' if(q.x>1150.&&q.x<1450.&&q.y>590.&&q.y<712.){for(int i=0;i<6;i++){',
    '  vec2 w=uW[i],o=q-w;float m=1.-smoothstep(.72,1.,length((o-vec2(9.,-13.))/vec2(25.,25.)));',
    '  if(m>0.)c=mix(c,off(q),m);}',
    ' for(int j=0;j<6;j++){',
    '  vec2 w=uW[j],o=q-w;vec3 l=uL[j];if(l.x<.02||length(o)>52.)continue;',
    '  float b=max(-o.y,0.)/26.;float u=l.y*(.55+.45*b);float cs=cos(u),sn=sin(u);',
    '  vec2 z=vec2(cs*o.x+sn*o.y,-sn*o.x+cs*o.y)/vec2(sqrt(l.x),l.x);',
    '  float mm=1.-smoothstep(.72,1.,length((z-vec2(9.,-13.))/vec2(25.,25.)));',
    '  if(mm>0.)c+=max(lit((w+z)/S)-off(w+z),0.)*mm*l.z;}}',
    ' gl_FragColor=vec4(c,1.);}'
  ].join('\n');

  var bekas = hero.querySelector('.gambar');
  var kv = document.createElement('canvas');
  kv.setAttribute('aria-hidden', 'true');
  var gl = kv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;

  function gambar(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }
  function shader(jenis, kod) {
    var s = gl.createShader(jenis); gl.shaderSource(s, kod); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  }
  function tekstur(unit, sumber) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    isi(unit, sumber);
  }
  function isi(unit, sumber) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sumber);
  }

  var U = {}, potong = PENUH, tutup = [0, 0, 1, 1], lebar = 0, tinggi = 0, had = 1.7e6;

  function pilihPotong() { return /-tel-/.test(img.currentSrc) ? TELEFON : PENUH; }
  function ukur() {
    var r = img.getBoundingClientRect();
    if (!r.width || !r.height) return;
    lebar = r.width; tinggi = r.height;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    dpr = Math.min(dpr, Math.sqrt(had / (lebar * tinggi)));
    kv.width = Math.round(lebar * dpr); kv.height = Math.round(tinggi * dpr);
    gl.viewport(0, 0, kv.width, kv.height);
    /* sama seperti object-fit: cover dengan object-position */
    var nisbah = potong === TELEFON ? 1080 / 927 : W / H, kotak = lebar / tinggi;
    var pos = getComputedStyle(img).objectPosition.split(' ').map(function (x) { return parseFloat(x) / 100; });
    var sx = Math.min(1, kotak / nisbah), sy = Math.min(1, nisbah / kotak);
    tutup = [(1 - sx) * pos[0], (1 - sy) * pos[1], sx, sy];
    gl.uniform4fv(U.uCov, tutup); gl.uniform4fv(U.uCrop, potong);
  }
  /* Butang jeda */
  var kawal = document.createElement('div');
  kawal.className = 'kawal';
  kawal.innerHTML = '<button type="button" class="jeda" aria-pressed="false" aria-label="Hentikan gerakan gambar"></button>';
  var jeda = kawal.querySelector('.jeda');

  /* Setiap api: saiz, sudut, terang */
  function lilin(i, t) {
    var a = .62 + .38 * Math.sin(t * 1.1 + i * 1.9) * Math.sin(t * .43 + i);
    return [
      1 + .07 * Math.sin(t * 7.3 + i * 2.1) + .05 * Math.sin(t * 12.7 + i * 4.3),
      -.16 * a + .05 * Math.sin(t * 5.1 + i * 3.3) + .03 * Math.sin(t * 9.7 + i),
      1 + .07 * Math.sin(t * 10.3 + i * 5.7)
    ];
  }

  /* Gelung: 30 bingkai sesaat, berhenti apabila tidak kelihatan */
  var masa = 0, akhir = 0, tahan = false, nampak = true, id = 0, sasar = [0, 0], kini = [0, 0], sedia = false;
  var L = new Float32Array(18);
  function bingkai(sekarang) {
    id = 0;
    if (sekarang - akhir < 31) { jalan(); return; }
    if (!cukupLaju(sekarang - akhir)) { tamatkan(); return; }
    var dt = Math.min((sekarang - akhir) / 1000, .1); akhir = sekarang;
    masa += dt; lukis(); jalan();
  }
  /* Peranti perlahan: kurangkan butiran dahulu, kemudian kembali kepada gambar biasa */
  var kira = 0, jumlah = 0;
  function cukupLaju(ms) {
    if (ms > 400) return true; /* tab baru dibuka semula */
    jumlah += ms;
    if (++kira < 45) return true;
    var purata = jumlah / kira; kira = jumlah = 0;
    if (purata < 55) return true;
    if (had < 6e5) return false;
    had *= .5; ukur(); return true;
  }
  function lukis() {
    for (var i = 0; i < 6; i++) L.set(lilin(i, masa), i * 3);
    for (var j = 0; j < 2; j++) kini[j] += (sasar[j] - kini[j]) * .07;
    gl.uniform1f(U.uT, masa); gl.uniform3fv(U.uL, L);
    gl.uniform2f(U.uPar, kini[0] * .0062 + Math.sin(masa * .23) * .0022, kini[1] * .0065 + Math.sin(masa * .31) * .0014);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function jalan() {
    if (!id && sedia && nampak && !tahan && !document.hidden) id = requestAnimationFrame(bingkai);
  }
  function berhenti() { if (id) cancelAnimationFrame(id); id = 0; }

  function mulakan(top, off) {
    var p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program');
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(p, 'p')); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
    ['uImg', 'uTop', 'uOff', 'uCov', 'uCrop', 'uPar', 'uT', 'uW', 'uL'].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
    potong = pilihPotong(); tekstur(0, img); tekstur(1, top); tekstur(2, off);
    gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uTop, 1); gl.uniform1i(U.uOff, 2);
    gl.uniform2fv(U.uW, new Float32Array([].concat.apply([], SUMBU)));
    bekas.appendChild(kv); bekas.appendChild(kawal);
    ukur(); lukis(); sedia = true;
    requestAnimationFrame(function () { bekas.classList.add('hidup'); });

    img.addEventListener('load', function () { potong = pilihPotong(); isi(0, img); ukur(); lukis(); });
    new ResizeObserver(function () { ukur(); lukis(); }).observe(bekas);
    new IntersectionObserver(function (e) { nampak = e[0].isIntersecting; if (nampak) { akhir = performance.now(); jalan(); } else berhenti(); }).observe(bekas);
    document.addEventListener('visibilitychange', function () { if (document.hidden) berhenti(); else { akhir = performance.now(); jalan(); } });
    kv.addEventListener('webglcontextlost', tamatkan);
    diam.addEventListener('change', function () { if (diam.matches) tamatkan(); });
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect(); sasar = [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1];
    });
    hero.addEventListener('pointerleave', function () { sasar = [0, 0]; });

    function henti(ya) {
      tahan = ya; jeda.setAttribute('aria-pressed', String(ya)); kawal.classList.toggle('henti', ya);
      if (ya) berhenti(); else { akhir = performance.now(); jalan(); }
    }
    jeda.addEventListener('click', function () {
      henti(!tahan); try { sessionStorage.setItem('komida-diam', tahan ? '1' : '0'); } catch (e) { /* tiada storan */ }
    });
    try { if (sessionStorage.getItem('komida-diam') === '1') henti(true); } catch (e) { /* tiada storan */ }
    akhir = performance.now(); jalan();
  }
  function tamatkan() { berhenti(); sedia = false; [kv, kawal].forEach(function (x) { x.remove(); }); bekas.classList.remove('hidup'); }

  function sudahMuat() { return new Promise(function (ok) { if (img.complete) ok(); else img.addEventListener('load', ok, { once: true }); }); }
  function sediakan() {
    Promise.all([gambar('assets/img/komuniti/hari-lahir-topeng.webp'), gambar('assets/img/komuniti/hari-lahir-padam.webp'), sudahMuat()])
      .then(function (g) { mulakan(g[0], g[1]); }).catch(function () { tamatkan(); });
  }
  if (document.readyState === 'complete') sediakan(); else window.addEventListener('load', sediakan);
})();
