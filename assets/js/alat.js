/* Kalkulator KOMIDA: <div data-alat="simpanan|pembiayaan|takaful|bazar|sertai"></div>
   Peraturan kiraan ada dalam kira.js dan pembiayaan-kira.js. Fail ini hanya memaparkannya. */
(function () {
  'use strict';
  var K = window.KIRA, P = window.KOMIDA, KUNCI = 'komida-pilihan';
  var WA = 'https://wa.me/60193798434?text=';

  function rm(n, sen) {
    var s = sen && Math.abs(n - Math.round(n)) > 0.004 ? 2 : 0;
    return 'RM' + n.toLocaleString('en-MY', { minimumFractionDigits: s, maximumFractionDigits: s });
  }
  function ikon(n) { return '<svg class="i" aria-hidden="true"><use href="assets/ikon.svg#' + n + '"/></svg>'; }
  function tempoh(b) {
    var t = Math.floor(b / 12), l = b % 12;
    return [t ? t + ' tahun' : '', l ? l + ' bulan' : ''].filter(Boolean).join(' ');
  }
  function pendek(b) { return b % 12 ? b + ' bln' : b / 12 + ' thn'; }
  function tajuk(ik, teks) { return '<div class="tajuk"><span class="ik">' + ikon(ik) + '</span><h2>' + teks + '</h2></div>'; }

  /* Julat dan kotak nombor yang bergerak bersama. */
  function medan(id, label, unit) {
    return '<div class="med"><div class="atas"><label for="' + id + '">' + label + '</label><span class="rm">' + (unit === 'RM' ? 'RM' : '') +
      '<input id="' + id + '-n" type="text" inputmode="numeric" autocomplete="off" aria-label="' + label + (unit === 'RM' ? ' dalam ringgit' : ' dalam ' + unit) + '">' +
      (unit === 'RM' ? '' : ' ' + unit) + '</span></div><input id="' + id + '" type="range"><div class="hujung"><span></span><span></span></div></div>';
  }
  function pasang(el, id, unit, ubah) {
    var j = el.querySelector('#' + id), n = el.querySelector('#' + id + '-n'), h = j.parentNode.querySelectorAll('.hujung span');
    var teks = function (v) { return unit === 'RM' ? rm(+v) : v + ' ' + unit; };
    function warna() {
      j.style.setProperty('--p', (j.value - j.min) / (j.max - j.min || 1) * 100 + '%');
      j.setAttribute('aria-valuetext', teks(j.value));
    }
    j.addEventListener('input', function () { n.value = (+j.value).toLocaleString('en-MY'); warna(); ubah(+j.value); });
    n.addEventListener('focus', function () { n.select(); });
    n.addEventListener('change', function () {
      var v = P.nombor(n.value);
      if (v !== null) j.value = v; /* pelayar mengehadkan kepada julat dan langkah yang dibenarkan */
      n.value = (+j.value).toLocaleString('en-MY'); warna(); ubah(+j.value);
    });
    n.addEventListener('keydown', function (e) { if (e.key === 'Enter') n.blur(); });
    return function (v, min, maks, langkah) {
      if (min !== undefined) { j.min = min; j.max = maks; j.step = langkah; h[0].textContent = teks(min); h[1].textContent = teks(maks); }
      j.value = v; n.value = (+j.value).toLocaleString('en-MY'); warna();
      return +j.value;
    };
  }

  /* Pilihan tempoh sebagai carta bar: data = [{bulan, nilai|null}] */
  function bars(nama, data, pilih, teks) {
    var maks = Math.max.apply(null, data.map(function (d) { return d.nilai || 0; }));
    return data.map(function (d) {
      var tiada = d.nilai === null;
      return '<label' + (tiada ? ' class="xada"' : '') + '><input type="radio" name="' + nama + '" value="' + d.bulan + '"' + (d.bulan === pilih ? ' checked' : '') + (tiada ? ' disabled' : '') +
        ' aria-label="' + tempoh(d.bulan) + ', ' + (tiada ? 'bajet terlalu kecil' : teks(d.nilai)) + '"><span class="ruang"><span>' + (tiada ? '–' : teks(d.nilai).replace('RM', '')) +
        '</span><i style="--h:' + (tiada ? 0 : d.nilai / maks) + '"></i></span>' + pendek(d.bulan) + '</label>';
    }).join('');
  }
  /* Jika set tempoh sama, kemas kini bar sedia ada supaya fokus papan kekunci tidak hilang. */
  function lukisBar(bekas, nama, data, pilih, teks) {
    var kunci = data.map(function (d) { return d.bulan; }).join();
    var baharu = document.createElement('div');
    baharu.innerHTML = bars(nama, data, pilih, teks);
    if (bekas.dataset.kunci !== kunci) { bekas.replaceChildren.apply(bekas, [].slice.call(baharu.children)); bekas.dataset.kunci = kunci; return; }
    [].forEach.call(baharu.children, function (b, i) {
      var a = bekas.children[i], ia = a.querySelector('input'), ib = b.querySelector('input');
      a.className = b.className; ia.disabled = ib.disabled; ia.checked = ib.checked;
      ia.setAttribute('aria-label', ib.getAttribute('aria-label'));
      a.querySelector('.ruang span').textContent = b.querySelector('.ruang span').textContent;
      a.querySelector('i').style.setProperty('--h', b.querySelector('i').style.getPropertyValue('--h'));
    });
  }

  function legenda(bahagian) {
    return '<ul class="lg">' + bahagian.filter(function (b) { return b.nilai; }).map(function (b) {
      return '<li style="--w:' + b.warna + '">' + b.nama + '<b>' + rm(b.nilai, true) + '</b></li>';
    }).join('') + '</ul>';
  }
  function donat(el, bahagian, tengah) {
    var C = 2 * Math.PI * 43, jum = bahagian.reduce(function (a, b) { return a + b.nilai; }, 0), mula = 0;
    if (!el.firstChild) {
      el.innerHTML = '<div class="bulat"><svg viewBox="0 0 100 100" aria-hidden="true">' + bahagian.map(function (b) { return '<circle cx="50" cy="50" r="43" stroke="' + b.warna + '" stroke-dasharray="0 ' + C + '"/>'; }).join('') +
        '</svg><div class="dalam"></div></div><div class="ket"></div>';
    }
    var ada = bahagian.filter(function (b) { return b.nilai; }).length;
    [].forEach.call(el.querySelectorAll('circle'), function (c, i) {
      var p = bahagian[i].nilai / jum * C, celah = ada > 1 ? 1.6 : 0;
      c.style.strokeDasharray = Math.max(0, p - celah) + ' ' + C; c.style.strokeDashoffset = -mula; mula += p;
    });
    el.querySelector('.dalam').innerHTML = tengah;
    el.querySelector('.ket').innerHTML = legenda(bahagian);
  }
  function lapis(el, bahagian) {
    if (!el.firstChild) el.innerHTML = '<div class="lapis" aria-hidden="true">' + bahagian.map(function (b) { return '<i style="--w:' + b.warna + '"></i>'; }).join('') + '</div><div class="ket" style="margin-top:14px"></div>';
    [].forEach.call(el.querySelectorAll('.lapis i'), function (i, n) { i.style.setProperty('--n', bahagian[n].nilai); i.hidden = !bahagian[n].nilai; });
    el.querySelector('.ket').innerHTML = legenda(bahagian);
  }
  function cincin(h, teks) {
    return '<div class="cincin"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="jalur" cx="50" cy="50" r="43"/><circle class="isi" cx="50" cy="50" r="43" pathLength="100" style="stroke-dasharray:' +
      Math.min(100, h * 100) + ' 100;opacity:' + (h ? 1 : 0) + '"/></svg><div class="dalam">' + teks + '</div></div>';
  }
  function putar(el, h, teks) {
    if (!el.firstChild) el.innerHTML = cincin(h, teks);
    var c = el.querySelector('.isi'); c.style.strokeDasharray = Math.min(100, h * 100) + ' 100'; c.style.opacity = h ? 1 : 0;
    el.querySelector('.dalam').innerHTML = teks;
  }
  function siar(nama, d) { document.dispatchEvent(new CustomEvent('komida:' + nama, { detail: d })); }

  var BIRU = '#0071e3', JINGGA = '#e06c00', KELABU = '#8e8e93';
  var alat = {};

  alat.simpanan = function (el) {
    var s = { rm: 50, tahun: 5, sasar: 5000 };
    el.innerHTML = tajuk('simpanan', 'Kira simpanan saya') + '<div class="dua"><div class="kiri">' +
      medan('sp-rm', 'Caruman sebulan', 'RM') + medan('sp-th', 'Selama', 'tahun') + medan('sp-ss', 'Sasaran saya', 'RM') +
      '</div><div class="hasil"><div aria-live="polite"><p class="jwb"></p><b class="besar"></b></div>' +
      '<div class="naik"><p class="baca"></p><div class="plot"></div></div>' +
      '<div class="kemaju"><div class="cc"></div><p class="kata"></p></div>' +
      '<p class="nota">Caruman anda sahaja, sebelum sebarang pengeluaran.</p></div></div>';
    var q = function (x) { return el.querySelector(x); }, plot = q('.plot');
    function baca(t) { q('.baca').innerHTML = '<span>Selepas ' + t + ' tahun</span><b>' + rm(K.simpanan(s.rm, t)) + '</b>'; }
    function papar() {
      var jum = K.simpanan(s.rm, s.tahun), skala = Math.max(jum, s.sasar) * 1.12, b = K.bulanSasaran(s.rm, s.sasar), t, i;
      q('.jwb').textContent = 'Simpanan dalam ' + s.tahun + ' tahun'; q('.besar').textContent = rm(jum);
      while (plot.querySelectorAll('i').length > s.tahun) plot.removeChild(plot.querySelector('i:last-of-type'));
      while (plot.querySelectorAll('i').length < s.tahun) { i = document.createElement('i'); plot.insertBefore(i, plot.querySelector('.garis')); }
      if (!plot.querySelector('.garis')) plot.insertAdjacentHTML('beforeend', '<div class="garis"><span></span></div>');
      [].forEach.call(plot.querySelectorAll('i'), function (x, n) {
        t = n + 1; x.dataset.t = t; x.style.setProperty('--h', K.simpanan(s.rm, t) / skala); x.classList.toggle('capai', t * 12 >= b);
      });
      q('.garis').style.setProperty('--g', s.sasar / skala); q('.garis span').textContent = 'Sasaran ' + rm(s.sasar);
      plot.setAttribute('role', 'img');
      plot.setAttribute('aria-label', 'Carta simpanan setiap tahun, daripada ' + rm(K.simpanan(s.rm, 1)) + ' pada tahun pertama kepada ' + rm(jum) + ' pada tahun ke-' + s.tahun);
      baca(s.tahun);
      var h = jum / s.sasar;
      putar(q('.cc'), h, Math.min(100, Math.floor(h * 100 + 1e-9)) + '%');
      q('.kata').innerHTML = '<b>' + rm(s.sasar) + ' dicapai dalam ' + tempoh(b) + '</b><br><span class="soft small">' +
        (h >= 1 ? 'Sasaran anda tercapai dalam tempoh ini.' : 'Dalam ' + s.tahun + ' tahun, anda perlu tambah ' + rm(s.sasar - jum) + ' lagi.') + '</span>';
      siar('simpanan', { jumlah: jum });
    }
    plot.addEventListener('pointermove', function (e) {
      var k = plot.getBoundingClientRect(), t = Math.max(1, Math.min(s.tahun, Math.ceil((e.clientX - k.left) / k.width * s.tahun)));
      [].forEach.call(plot.querySelectorAll('i'), function (x) { x.classList.toggle('sasar', +x.dataset.t === t); }); baca(t);
    });
    plot.addEventListener('pointerleave', function () { var x = plot.querySelector('.sasar'); if (x) x.classList.remove('sasar'); baca(s.tahun); });
    pasang(el, 'sp-rm', 'RM', function (v) { s.rm = v; papar(); })(50, 30, 100, 10);
    pasang(el, 'sp-th', 'tahun', function (v) { s.tahun = v; papar(); })(5, 1, 20, 1);
    pasang(el, 'sp-ss', 'RM', function (v) { s.sasar = v; papar(); })(5000, 500, 24000, 500);
    papar();
  };

  alat.pembiayaan = function (el) {
    var ke = el.dataset.ke, sini = ke.charAt(0) === '#';
    var rupa = { berjamin: ['rumah', 'Berjamin'], segera: ['kilat', 'Segera'], pelajaran: ['pelajar', 'Pelajaran'], kecemasan: ['cemas', 'Kecemasan'] };
    var s = { kod: 'berjamin', mod: 'jumlah', jumlah: 10000, bajet: 200, bulan: 60 };
    el.innerHTML = tajuk('kira', 'Kira bayaran bulanan') + '<div class="dua"><div class="kiri">' +
      '<fieldset><legend class="sr">Jenis pembiayaan</legend><div class="pils">' + Object.keys(rupa).map(function (k) {
        return '<label class="pil"><input type="radio" name="pb-jenis" value="' + k + '"><span class="ik">' + ikon(rupa[k][0]) + '</span>' + rupa[k][1] + '<small>' + rm(P.jenis[k].maks) + '</small></label>';
      }).join('') + '</div></fieldset>' +
      '<fieldset><legend class="sr">Cara mengira</legend><div class="suisan"><label class="suis"><input type="radio" name="pb-mod" value="jumlah" checked>Ikut jumlah</label><label class="suis"><input type="radio" name="pb-mod" value="bajet">Ikut bajet sebulan</label></div></fieldset>' +
      '<div class="m-j">' + medan('pb-j', 'Jumlah pembiayaan', 'RM') + '</div><div class="m-b">' + medan('pb-b', 'Saya mampu bayar sebulan', 'RM') + '</div>' +
      '<fieldset class="bar"><legend class="t"></legend><div class="bars"></div></fieldset></div>' +
      '<div class="hasil"><div aria-live="polite"><p class="jwb"></p><b class="besar"></b><p class="nota sah"></p></div><div class="donat"></div><p class="nota kos"></p>' +
      '<div class="acts"><a class="btn p terus" href="' + ke + '">' + (sini ? 'Semak syarat saya' : 'Semak syarat dan dokumen') + '</a><a class="more wa" href="' + WA + encodeURIComponent('Salam KOMIDA, saya ingin bertanya tentang pembiayaan.') + '" target="_blank" rel="noopener">Tanya KOMIDA</a></div></div></div>';
    var q = function (x) { return el.querySelector(x); }, mesej = '';
    /* Google Analytics merekodkan alamat pautan yang diklik. Jadi pautan ini kekal umum,
       dan jenis, jumlah serta tempoh hanya dimasukkan semasa WhatsApp dibuka. Didengar pada
       window supaya Analytics, yang mendengar pada document, sempat mengira klik itu dahulu. */
    window.addEventListener('click', function (e) {
      if (!q('.wa').contains(e.target)) return;
      e.preventDefault();
      var alamat = WA + encodeURIComponent(mesej), w = window.open(alamat, '_blank');
      if (w) w.opener = null; else location.href = alamat;
    });
    var setJ = pasang(el, 'pb-j', 'RM', function (v) { s.jumlah = v; papar(); });
    var setB = pasang(el, 'pb-b', 'RM', function (v) { s.bajet = v; papar(); });

    function pilih(kod, jumlah, bulan) {
      var j = P.jenis[kod];
      s.kod = kod; q('[name=pb-jenis][value=' + kod + ']').checked = true;
      s.bulan = j.tempoh.indexOf(bulan) > -1 ? bulan : j.tempohMula;
      s.jumlah = setJ(jumlah || j.mula, j.min, j.maks, j.langkah);
      var panjang = j.tempoh[j.tempoh.length - 1];
      s.bajet = setB(Math.round(P.kira(kod, s.jumlah, s.bulan).bulanan / 10) * 10,
        Math.ceil(P.kira(kod, j.min, panjang).bulanan / 10) * 10, Math.ceil(P.kira(kod, j.maks, j.tempoh[0]).bulanan / 10) * 10, 10);
      papar();
    }
    function papar() {
      var j = P.jenis[s.kod], ikutBajet = s.mod === 'bajet', data;
      q('.m-j').hidden = ikutBajet; q('.m-b').hidden = !ikutBajet;
      if (ikutBajet) {
        data = j.tempoh.map(function (b) { return { bulan: b, nilai: P.bajet(s.kod, s.bajet, b) }; });
        var ada = data.filter(function (d) { return d.nilai !== null; });
        if (!ada.some(function (d) { return d.bulan === s.bulan; })) s.bulan = ada[0].bulan;
        s.jumlah = data.filter(function (d) { return d.bulan === s.bulan; })[0].nilai;
      } else data = j.tempoh.map(function (b) { return { bulan: b, nilai: Math.round(P.kira(s.kod, s.jumlah, b).bulanan) }; });
      q('.bar .t').textContent = ikutBajet ? 'Tempoh, dan jumlah yang muat (RM)' : 'Tempoh, dan bayaran sebulan (RM)';
      lukisBar(q('.bars'), 'pb-tempoh', data, s.bulan, rm);

      var h = P.kira(s.kod, s.jumlah, s.bulan), peratus = j.cajPeratus * 100;
      q('.jwb').textContent = ikutBajet ? 'Jumlah yang muat dalam bajet anda' : 'Anggaran bayaran sebulan';
      q('.besar').textContent = ikutBajet ? rm(s.jumlah) : rm(Math.round(h.bulanan));
      q('.sah').textContent = ikutBajet ? rm(Math.round(h.bulanan)) + ' sebulan selama ' + tempoh(s.bulan) + (s.jumlah === j.maks ? '. Ini had maksimum.' : '') : 'selama ' + tempoh(s.bulan);
      donat(q('.donat'), [
        { nama: 'Jumlah pembiayaan', nilai: s.jumlah, warna: BIRU },
        { nama: 'Kos perkhidmatan 5.25% setahun', nilai: Math.round(h.untung), warna: JINGGA },
        { nama: s.kod === 'berjamin' ? 'Caj sekali: RM10 dan 2%' : 'Caj sekali: ' + peratus + '%', nilai: h.cajSekali, warna: KELABU }
      ], rm(Math.round(s.jumlah + h.untung + h.cajSekali)) + '<small>jumlah dibayar</small>');
      q('.kos').textContent = s.kod === 'berjamin' ? 'Caj sekali ialah RM10 proses dan 2% Tabung Perlindungan Pinjaman. Laporan kredit kira-kira RM10 setiap satu, tidak termasuk di sini.'
        : j.cajPeratus ? 'Caj dikenakan sekali sahaja, bukan setiap tahun.' : 'Tiada caj perkhidmatan. Sertakan bukti kecemasan.';
      mesej = 'Salam KOMIDA, saya ingin bertanya tentang ' + j.nama + ' ' + rm(s.jumlah) + ' selama ' + tempoh(s.bulan) + '.';
      siar('pembiayaan', { kod: s.kod, jumlah: s.jumlah, bulan: s.bulan });
    }
    el.addEventListener('change', function (e) {
      if (e.target.name === 'pb-jenis') pilih(e.target.value);
      if (e.target.name === 'pb-tempoh') { s.bulan = +e.target.value; papar(); }
      if (e.target.name === 'pb-mod') {
        s.mod = e.target.value;
        if (s.mod === 'bajet') s.bajet = setB(Math.ceil(P.kira(s.kod, s.jumlah, s.bulan).bulanan / 10) * 10); else setJ(s.jumlah);
        papar();
      }
    });

    /* Laman utama menyerahkan jenis, jumlah dan tempoh (bukan gaji) kepada laman pembiayaan, sekali guna. */
    var mula = ['berjamin'];
    if (sini) {
      var a = location.hash.slice(1);
      if (P.jenis[a]) mula = [a];
      try { var d = JSON.parse(sessionStorage.getItem(KUNCI)); sessionStorage.removeItem(KUNCI); if (d && P.jenis[d[0]]) mula = d; } catch (e) {}
      window.addEventListener('hashchange', function () {
        var b = location.hash.slice(1);
        if (P.jenis[b]) { pilih(b); document.getElementById('kira').scrollIntoView(); }
      });
      if (P.jenis[a]) window.addEventListener('load', function () { document.getElementById('kira').scrollIntoView(); });
    } else q('.terus').addEventListener('click', function () {
      try { sessionStorage.setItem(KUNCI, JSON.stringify([s.kod, s.jumlah, s.bulan])); } catch (e) {}
    });
    pilih(mula[0], mula[1], mula[2]);
  };

  alat.takaful = function (el) {
    var s = { rm: 1200, bulan: 12 }, i, kotak = '';
    for (i = 1; i <= 12; i++) kotak += '<label><input type="radio" name="tk-b" value="' + i + '" aria-label="' + i + ' bulan"' + (i === 12 ? ' checked' : '') + '>' + i + '</label>';
    el.innerHTML = tajuk('kereta', 'Kira ansuran takaful') + '<div class="dua"><div class="kiri">' + medan('tk-rm', 'Jumlah takaful', 'RM') +
      '<fieldset><legend style="font-weight:500;margin-bottom:10px">Potong gaji selama berapa bulan?</legend><div class="kotak12">' + kotak + '</div></fieldset>' +
      '<p class="nota">Untuk takaful kenderaan, Home Protect dan bukan motor. Bayaran perkhidmatan RM2 bagi setiap RM100 atau sebahagiannya.</p></div>' +
      '<div class="hasil"><div aria-live="polite"><p class="jwb">Potongan gaji sebulan</p><b class="besar"></b><p class="nota sah"></p></div><div class="lp"></div>' +
      '<div class="acts"><a class="btn p" href="borang-skim-insuran.pdf">' + ikon('muat') + 'Muat turun borang</a></div></div></div>';
    var q = function (x) { return el.querySelector(x); };
    function papar() {
      var h = K.takaful(s.rm, s.bulan);
      q('.besar').textContent = rm(h.bulanan, true); q('.sah').textContent = 'selama ' + tempoh(s.bulan) + ', jumlah ' + rm(h.jumlah);
      [].forEach.call(el.querySelectorAll('.kotak12 label'), function (l, n) { l.classList.toggle('isi', n < s.bulan); });
      lapis(q('.lp'), [{ nama: 'Takaful', nilai: s.rm, warna: BIRU }, { nama: 'Bayaran perkhidmatan', nilai: h.caj, warna: JINGGA }]);
    }
    el.addEventListener('change', function (e) { if (e.target.name === 'tk-b') { s.bulan = +e.target.value; papar(); } });
    pasang(el, 'tk-rm', 'RM', function (v) { s.rm = v; papar(); })(1200, 100, 6000, 50);
    papar();
  };

  alat.bazar = function (el) {
    var s = { rm: 600, bulan: 10 };
    el.innerHTML = tajuk('beg', 'Kira ansuran belian') + '<div class="dua"><div class="kiri">' + medan('bz-rm', 'Jumlah belian', 'RM') +
      '<fieldset class="bar"><legend class="t">Tempoh, dan bayaran sebulan (RM)</legend><div class="bars"></div></fieldset>' +
      '<p class="nota">Tempoh yang ditawarkan bergantung pada jumlah belian.</p></div>' +
      '<div class="hasil"><div aria-live="polite"><p class="jwb">Potongan gaji sebulan</p><b class="besar"></b><p class="nota sah"></p></div><div class="lp"></div><p class="nota jamin"></p>' +
      '<div class="acts"><a class="btn p" href="borang-kuning-bazar.pdf">' + ikon('muat') + 'Muat turun borang</a></div></div></div>';
    var q = function (x) { return el.querySelector(x); };
    function papar() {
      var t = K.tempohBazar(s.rm);
      if (t.indexOf(s.bulan) < 0) s.bulan = t[t.length - 1];
      lukisBar(q('.bars'), 'bz-b', t.map(function (b) { return { bulan: b, nilai: Math.round(K.bazar(s.rm, b).bulanan) }; }), s.bulan, rm);
      var h = K.bazar(s.rm, s.bulan);
      q('.besar').textContent = rm(h.bulanan, true); q('.sah').textContent = 'selama ' + tempoh(s.bulan) + ', jumlah ' + rm(h.jumlah, true);
      lapis(q('.lp'), [{ nama: 'Harga barangan', nilai: s.rm, warna: BIRU }, { nama: s.bulan <= 10 ? 'Caj RM1 bagi setiap RM20' : 'Caj 6% setahun', nilai: h.caj, warna: JINGGA }]);
      q('.jamin').textContent = h.penjamin ? 'Belian RM1,000 ke atas memerlukan seorang penjamin.' : 'Tidak memerlukan penjamin.';
    }
    el.addEventListener('change', function (e) { if (e.target.name === 'bz-b') { s.bulan = +e.target.value; papar(); } });
    pasang(el, 'bz-rm', 'RM', function (v) { s.rm = v; papar(); })(600, 30, 3000, 10);
    papar();
  };

  alat.sertai = function (el) {
    el.innerHTML = tajuk('kira', 'Berapa untuk bermula?') + '<div class="kiri">' + medan('jd-rm', 'Caruman SJC sebulan', 'RM') +
      '<div class="hasil"><div aria-live="polite"><p class="jwb">Bayaran masuk, modal saham dan caruman pertama</p><b class="besar"></b><p class="nota sah"></p></div><div class="lp"></div></div></div>';
    function papar(v) {
      el.querySelector('.besar').textContent = rm(K.sertai(v)); el.querySelector('.sah').textContent = 'Kemudian ' + rm(v) + ' sebulan ke dalam simpanan anda.';
      lapis(el.querySelector('.lp'), [{ nama: 'Modal saham minimum', nilai: 100, warna: BIRU }, { nama: 'Caruman SJC pertama', nilai: v, warna: JINGGA }, { nama: 'Bayaran masuk, sekali', nilai: 5, warna: KELABU }]);
    }
    pasang(el, 'jd-rm', 'RM', papar)(50, 30, 100, 10); papar(50);
  };

  window.CARTA = { putar: putar, rm: rm, ikon: ikon };
  document.querySelectorAll('[data-alat]').forEach(function (el) { alat[el.dataset.alat](el); });
})();
