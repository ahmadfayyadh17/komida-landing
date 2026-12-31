/* Rajah dan pilihan interaktif: tab, rajah perlindungan, simpanan boleh dikeluarkan, 650 titik. */
(function () {
  'use strict';
  var semua = function (x, el) { return [].slice.call((el || document).querySelectorAll(x)); };

  /* Tab (papan kekunci: anak panah, Home, End). Panel dan gambar berkaitan bertukar bersama. */
  semua('[role=tablist]').forEach(function (tl) {
    var t = semua('[role=tab]', tl);
    function pilih(i, fokus) {
      t.forEach(function (b, n) {
        b.setAttribute('aria-selected', String(n === i)); b.tabIndex = n === i ? 0 : -1;
        document.getElementById(b.getAttribute('aria-controls')).hidden = n !== i;
        semua('[data-tab="' + b.id + '"]').forEach(function (g) { g.hidden = n !== i; });
      });
      if (fokus) t[i].focus();
    }
    t.forEach(function (b, i) {
      b.addEventListener('click', function () { pilih(i); });
      b.addEventListener('keydown', function (e) {
        var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: t.length - 1 }[e.key];
        if (n !== undefined) { e.preventDefault(); pilih((n + t.length) % t.length, true); }
      });
    });
    function ikutAlamat() {
      var i = t.map(function (b) { return b.dataset.sauh; }).indexOf(location.hash.slice(1));
      if (i > -1 && location.hash) { pilih(i); tl.scrollIntoView({ block: 'center' }); }
    }
    pilih(0); ikutAlamat(); window.addEventListener('hashchange', ikutAlamat);
  });

  semua('.hayat').forEach(function (h) {
    var b = semua('.pring button', h);
    function pilih(i) {
      b.forEach(function (x, n) { x.setAttribute('aria-pressed', String(n === i)); });
      semua('.rel', h).forEach(function (r) { semua('i', r).forEach(function (x, n) { x.classList.toggle('malap', n !== i && !x.classList.contains('tiada')); }); });
      h.querySelector('.hsl').textContent = b[i].dataset.teks;
    }
    b.forEach(function (x, i) { x.addEventListener('click', function () { pilih(i); }); });
    pilih(0);
  });

  document.addEventListener('komida:simpanan', function (e) {
    semua('[data-bahagian]').forEach(function (el) { el.textContent = window.CARTA.rm(e.detail.jumlah * el.dataset.bahagian); });
    semua('[data-jumlah]').forEach(function (el) { el.textContent = window.CARTA.rm(e.detail.jumlah); });
  });

  /* Setiap titik ialah seorang anggota. Titik terakhir untuk pembaca. */
  semua('.titik svg').forEach(function (s) {
    var L = 26, isi = '', i;
    for (i = 0; i < 650; i++) isi += '<circle cx="' + (i % L * 20 + 10) + '" cy="' + (Math.floor(i / L) * 20 + 10) + '" r="6"/>';
    s.innerHTML = isi + '<circle class="anda" cx="10" cy="510" r="8"/>';
    var c = semua('circle:not(.anda)', s);
    s.addEventListener('pointermove', function (e) {
      var k = s.getBoundingClientRect(), x = (e.clientX - k.left) / k.width * 520, y = (e.clientY - k.top) / k.width * 520;
      c.forEach(function (t, n) { t.classList.toggle('dekat', Math.hypot(n % L * 20 + 10 - x, Math.floor(n / L) * 20 + 10 - y) < 46); });
    });
    s.addEventListener('pointerleave', function () { c.forEach(function (t) { t.classList.remove('dekat'); }); });
  });
})();
