/* Carian borang */
(function () {
  'use strict';
  var cari = document.getElementById('cari');
  if (!cari) return;
  cari.closest('.find').hidden = false;
  var butang = [].slice.call(document.querySelectorAll('.tapis button')), pilihan = '';
  if (butang.length) butang[0].parentNode.hidden = false;
  function tapis() {
    var kata = cari.value.toLowerCase().split(/\s+/).filter(Boolean), jumlah = 0;
    document.querySelectorAll('.grp').forEach(function (g) {
      var ada = 0;
      g.querySelectorAll('.forms li').forEach(function (li) {
        var teks = (li.textContent + ' ' + (li.dataset.kata || '')).toLowerCase();
        li.hidden = !kata.every(function (k) { return teks.indexOf(k) > -1; });
        if (!li.hidden) ada++;
      });
      if (pilihan && g.id !== pilihan) ada = 0;
      g.hidden = !ada;
      jumlah += ada;
    });
    document.getElementById('cari-hasil').textContent = !kata.length && !pilihan ? '' : jumlah ? jumlah + ' borang dijumpai' : 'Tiada borang dijumpai. Cuba perkataan lain, atau tanya kami melalui WhatsApp.';
  }
  cari.addEventListener('input', tapis);
  butang.forEach(function (b) {
    b.addEventListener('click', function () {
      pilihan = b.dataset.grp;
      butang.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      tapis();
    });
  });
})();
