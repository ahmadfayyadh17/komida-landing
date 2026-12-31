/* Menu telefon dan kumpulan menu. Dimuatkan pada semua laman. */
(function () {
  'use strict';
  var butang = document.querySelector('.burger');
  var nav = document.getElementById('menu');

  function tetapkan(buka) {
    nav.classList.toggle('open', buka);
    butang.setAttribute('aria-expanded', String(buka));
    butang.textContent = buka ? 'Tutup' : 'Menu';
  }
  if (butang && nav) {
    butang.addEventListener('click', function () { tetapkan(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) tetapkan(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { tetapkan(false); butang.focus(); }
    });
  }

  /* Kumpulan menu pada skrin besar: klik untuk buka, Esc atau klik di luar untuk tutup. */
  var kump = [].slice.call(document.querySelectorAll('.kump-b'));
  function tutupKump(kecuali) {
    kump.forEach(function (b) { if (b !== kecuali) b.setAttribute('aria-expanded', 'false'); });
  }
  kump.forEach(function (b) {
    b.addEventListener('click', function () {
      tutupKump(b);
      b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
    });
    b.parentNode.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !b.parentNode.contains(e.relatedTarget)) b.setAttribute('aria-expanded', 'false');
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.kump')) tutupKump(); });
  document.addEventListener('keydown', function (e) {
    var b = document.querySelector('.kump-b[aria-expanded="true"]');
    if (e.key === 'Escape' && b) { tutupKump(); b.focus(); }
  });
})();
