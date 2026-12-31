/* Semakan syarat, tolok gaji dan senarai dokumen di laman pembiayaan. Mendengar kalkulator dalam alat.js.
   Gaji dan butiran keanggotaan tidak disimpan dan tidak dihantar ke mana-mana. */
(function () {
  'use strict';
  var K = window.KOMIDA, C = window.CARTA, kini, kodDok;
  var $ = function (id) { return document.getElementById(id); };
  var n = function (id) { return K.nombor($(id).value); };

  function dokumen() {
    var semua = $('dok').querySelectorAll('input'), siap = $('dok').querySelectorAll('input:checked').length;
    $('d-kira').textContent = siap + ' daripada ' + semua.length + ' sudah sedia';
    $('d-bar').style.setProperty('--h', siap / semua.length);
  }

  function semakan() {
    var d = { jumlah: kini.jumlah, bulan: kini.bulan, ahli: n('s-ahli'), sjc: n('s-sjc'), gaji: n('s-gaji'), elaun: n('s-elaun'), potongan: n('s-potongan'), simpanan: n('s-simpanan'), penjamin: n('s-penjamin') };
    var senarai = K.semak(kini.kod, d);
    var kira = function (s) { return senarai.filter(function (x) { return x.status === s; }).length; };
    var label = { ya: 'Dipenuhi', tidak: 'Belum cukup', kosong: 'Belum diisi' }, ik = { ya: 'semak', tidak: 'tolak', kosong: 'titik' };
    $('semak').innerHTML = senarai.map(function (x) {
      return '<li class="' + x.status + '"><span class="st">' + C.ikon(ik[x.status]) + '</span><div><b>' + label[x.status] + '</b>' + x.teks + '</div></li>';
    }).join('');
    $('s-cincin').hidden = !senarai.length;
    if (senarai.length) C.putar($('s-cincin'), kira('ya') / senarai.length, kira('ya') + '/' + senarai.length + ' <small>syarat</small>');
    $('s-ringkas').textContent = !senarai.length
      ? 'Pinjaman ini memerlukan bukti kecemasan. Hubungi KOMIDA jika anda tidak pasti dokumen yang sesuai.'
      : kira('tidak') ? kira('tidak') + ' syarat belum dipenuhi. Cuba ubah jumlah atau tempoh, atau tanya KOMIDA.'
      : kira('kosong') ? 'Isi butiran untuk melihat syarat yang sudah anda penuhi.'
      : 'Berkemungkinan layak. Keputusan muktamad dibuat oleh KOMIDA.';
    $('s-tolok').innerHTML = K.had(kini.kod, d).map(function (h) {
      var lebih = h.nilai > h.had + 0.005;
      return '<div class="tk' + (lebih ? ' lebih' : '') + '"><p><b>' + h.teks + '</b><span>' + C.rm(Math.round(h.nilai)) + ' daripada ' + C.rm(Math.floor(h.had)) + '</span></p><div class="rel" aria-hidden="true"><i style="--h:' +
        Math.min(1.25, h.had ? h.nilai / h.had : 1.25) + '"></i></div><p><span>' + (lebih ? 'Melebihi had' : 'Dalam had') + ', ' + h.nota + '</span></p></div>';
    }).join('');
  }

  document.addEventListener('komida:pembiayaan', function (e) {
    kini = e.detail;
    if (!$('semak')) return;
    C = window.CARTA;
    if (kodDok !== kini.kod) {
      kodDok = kini.kod;
      var j = K.jenis[kini.kod];
      $('s-nama').textContent = j.nama;
      $('dok').innerHTML = j.dokumen.map(function (d) { return '<li><label><input type="checkbox"><span>' + d + '</span></label></li>'; }).join('');
      $('k-borang').href = j.borang;
      $('k-proses').textContent = j.proses ? 'Tempoh proses: ' + j.proses + ' selepas borang lengkap diterima.' : '';
      document.querySelectorAll('[data-untuk]').forEach(function (el) { el.hidden = el.dataset.untuk.split(' ').indexOf(kini.kod) < 0; });
      dokumen();
    }
    semakan();
  });
  document.querySelectorAll('[id^="s-"]').forEach(function (el) { el.addEventListener('input', semakan); });
  if ($('dok')) $('dok').addEventListener('change', dokumen);
})();
