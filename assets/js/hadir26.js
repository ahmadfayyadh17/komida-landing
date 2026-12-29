(() => {
  // Jangan berfungsi di dalam bingkai laman lain yang menyamar sebagai KOMIDA.
  if (window.top !== window.self) return;

  const { apiCuba, PRATONTON } = window.hadirApi;
  const U = window.hadirUtil;
  const PEJABAT = window.KOMIDA_PEJABAT || {};
  const KUNCI_EMEL = 'komida_hadir_emel';
  const $ = id => document.getElementById(id);
  const TITIK = ['T0', 'T1', 'T2', 'T3'];
  const dev = U.peranti();

  let status = null;   // jadual titik semak dari pelayan
  let tiket = null, titikKini = null;
  let modWalkin = false, sibuk = false;

  $('preview').hidden = !PRATONTON;

  /* ---------- Jadual ---------- */
  function keadaanKini(t) {
    const kini = Date.now() + (status ? status.kini - status.diterima : 0);
    return kini < t.buka ? 'belum' : kini > t.tutup ? 'tutup' : 'buka';
  }

  function lukisJadual() {
    const LABEL = { belum: 'Belum dibuka', buka: 'Dibuka sekarang', tutup: 'Ditutup' };
    $('jadual').replaceChildren(...status.titik.map(t => {
      const k = keadaanKini(t);
      const li = el('li', { class: k });
      // Masa hanya dipaparkan semasa QR dibuka.
      const isi = el('span', { class: 'isi' }, el('b', {}, t.c === 'T0' ? 'Pendaftaran' : 'Semakan kehadiran ' + t.c.slice(1)));
      if (k === 'buka') isi.append(el('small', {}, 'Dibuka hingga ' + U.jam(t.tutup)));
      li.append(el('span', { class: 'kod' }, U.kod(t.c)), isi, el('span', { class: 'badge ' + k }, LABEL[k]));
      return li;
    }));
  }

  /* ---------- Imbas QR ---------- */
  async function bukaQr(c, k, s) {
    // Buang kod dari alamat supaya tangkapan skrin atau pautan yang dikongsi tidak boleh diguna semula.
    history.replaceState(null, '', location.pathname);
    $('rekod').hidden = false;
    $('rekodTajuk').textContent = 'Rekod ' + U.semakan(c);
    $('rekodMasa').textContent = 'Memeriksa kod QR…';
    $('hantar').disabled = true;
    let out;
    try { out = await apiCuba({ aksi: 'buka', c, k, s, dev }); } catch (e) { out = { ok: false, ralat: 'Talian terputus. Imbas QR sekali lagi.' }; }
    if (!out.ok) return ralatQr(out.ralat);
    tiket = out.tiket; titikKini = out.c;
    const online = out.s === 'Z';
    $('rekodMasa').textContent = 'Tekan butang di bawah untuk merekod kehadiran ' + (online ? 'online' : 'fizikal') + ' anda.';
    if (online) $('emelLabel').textContent = 'E-mel yang anda guna untuk mendaftar di Zoom';
    $('hantar').disabled = false;
    $('hantar').textContent = 'Rekod ' + U.semakan(titikKini);
    tetapkanKenal(U.baca(KUNCI_EMEL));
    (U.baca(KUNCI_EMEL) ? $('hantar') : $('emel')).focus();
  }

  function ralatQr(teks) {
    $('rekod').hidden = true;
    $('ralatQr').hidden = false;
    $('ralatTeks').textContent = teks;
    $('ralatTajuk').focus();
  }

  function tetapkanKenal(emel) {
    const ada = !!emel;
    $('kenal').hidden = !ada;
    $('tukar').hidden = !ada;
    $('emelField').hidden = ada;
    if (ada) { $('kenalEmel').textContent = emel; $('emel').value = emel; }
  }

  $('tukar').addEventListener('click', () => {
    tetapkanKenal(null);
    $('emel').value = '';
    $('emel').focus();
  });

  /* ---------- Walk-in ---------- */
  const pilihan = (select, kosong, senarai) => select.replaceChildren(new Option(kosong, ''), ...senarai.map(n => new Option(n, n)));
  pilihan($('kategori'), 'Pilih kategori', Object.keys(PEJABAT));
  $('kategori').addEventListener('change', () => {
    const k = $('kategori').value;
    pilihan($('pejabat'), k ? 'Pilih satu' : 'Pilih kategori dahulu', k ? PEJABAT[k] : []);
    if (k && PEJABAT[k].length === 1) $('pejabat').value = PEJABAT[k][0];
    $('pejabat').disabled = !k;
  });

  /* ---------- Hantar ---------- */
  $('borang').addEventListener('submit', async e => {
    e.preventDefault();
    if (sibuk || !tiket) return;
    const emel = $('emel').value.trim().toLowerCase();
    $('rekodErr').textContent = '';
    if (!/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(emel)) {
      tetapkanKenal(null);
      $('rekodErr').textContent = 'Isi e-mel yang lengkap, contohnya nama@mida.gov.my.';
      return $('emel').focus();
    }
    const data = { aksi: 'daftar', tiket, dev, emel };
    if (modWalkin) {
      const nama = $('nama').value.trim();
      if (nama.length < 3) { $('rekodErr').textContent = 'Isi nama penuh anda.'; return $('nama').focus(); }
      if (!$('kategori').value || !$('pejabat').value) { $('rekodErr').textContent = 'Pilih kategori dan bahagian atau pejabat anda.'; return $('kategori').focus(); }
      data.walkin = { nama, kategori: $('kategori').value, pejabat: $('pejabat').value };
    }
    sibuk = true;
    $('hantar').setAttribute('aria-disabled', 'true');
    $('hantar').textContent = 'Merekod…';
    let out;
    try { out = await apiCuba(data); } catch (err) { out = { ok: false, ralat: 'Talian terputus. Tekan butang sekali lagi.' }; }
    sibuk = false;
    $('hantar').removeAttribute('aria-disabled');
    $('hantar').textContent = 'Rekod ' + U.semakan(titikKini);

    if (out.ok) return berjaya(emel, out);
    if (out.kod === 'walkin') {
      modWalkin = true;
      $('walkin').hidden = false;
      tetapkanKenal(null);
      $('emel').value = emel;
      return $('nama').focus();
    }
    if (out.kod === 'tiket' || out.kod === 'qr') return ralatQr(out.ralat);
    $('rekodErr').textContent = out.ralat || 'Tidak dapat merekod. Cuba sekali lagi.';
  });

  function berjaya(emel, out) {
    U.simpan(KUNCI_EMEL, emel);
    $('semakEmel').value = emel;
    $('rekod').hidden = true;
    $('berjaya').hidden = false;
    $('berjayaTajuk').textContent = (out.c === 'T0' ? 'Pendaftaran (R)' : 'Kehadiran ' + out.c) + (out.sudah ? ' sudah direkod' : ' direkod');
    $('berjayaNama').textContent = out.nama + (out.walkin ? ' (walk-in)' : '');
    $('berjayaTicks').replaceChildren(...Object.keys(out.titik).map(c => tick(c, out.titik[c], out.cara[c])));
    const n = Object.values(out.titik).filter(Boolean).length;
    $('berjayaElaun').textContent = n + ' daripada ' + Object.keys(out.titik).length + ' semakan kehadiran direkod.';
    const lagi = status && status.titik.find(t => !out.titik[t.c] && keadaanKini(t) === 'belum');
    $('berjayaSeterusnya').hidden = !lagi;
    if (lagi) $('berjayaSeterusnya').textContent = 'Seterusnya: imbas QR ' + U.kod(lagi.c) + ' apabila dipaparkan di ' + (out.mod === 'Online' ? 'skrin Zoom.' : 'skrin dewan.');
    else if (out.titik.T3) { $('berjayaSeterusnya').hidden = false; $('berjayaSeterusnya').textContent = 'Terima kasih kerana kekal hingga tamat. Semak status di bawah dan tunjukkan kad status ' + (out.mod === 'Online' ? 'di pejabat KOMIDA.' : 'di kaunter bayaran.'); }
    $('berjayaTajuk').focus();
  }

  function tick(c, on, jenis) {
    return el('div', { class: 'tick' + (on ? ' on' : '') }, el('b', {}, U.kod(c)), el('small', {}, on ? jenis : 'Belum'));
  }

  /* ---------- Semak status dan kad bayaran ---------- */
  $('semakBorang').addEventListener('submit', async e => {
    e.preventDefault();
    const emel = $('semakEmel').value.trim().toLowerCase();
    $('semakErr').textContent = '';
    if (!/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(emel)) { $('semakErr').textContent = 'Isi e-mel yang lengkap.'; return; }
    $('semakBtn').setAttribute('aria-disabled', 'true');
    $('semakBtn').textContent = 'Menyemak…';
    let out;
    try { out = await apiCuba({ aksi: 'semak', emel }); } catch (err) { out = { ok: false, ralat: 'Talian terputus. Cuba sekali lagi.' }; }
    $('semakBtn').removeAttribute('aria-disabled');
    $('semakBtn').textContent = 'Semak';
    if (!out.ok) { $('semakErr').textContent = out.ralat; return; }
    lukisKad(out);
  });

  function lukisKad(out) {
    const kad = $('kad');
    kad.hidden = false;
    if (!out.jumpa) {
      kad.replaceChildren(el('p', { class: 'note' }, out.nama
        ? out.nama + ', tiada kehadiran direkod lagi. Imbas QR di dewan atau di skrin Zoom semasa semakan kehadiran dibuka.'
        : 'Tiada rekod untuk e-mel ini. Semak ejaan, atau guna e-mel yang anda isi semasa mengimbas QR.'));
      return;
    }
    const r = out.rekod;
    const ticks = el('div', { class: 'ticks' }, ...TITIK.map(c =>
      tick(c, r.fizikal[c] || r.online[c], r.fizikal[c] ? 'Fizikal' : 'Online')));
    const online = r.mod === 'Online';
    let arahan;
    if (r.baki <= 0 && r.dibayar > 0) arahan = 'Elaun anda telah dibayar. Terima kasih.';
    else if (online) arahan = 'Tuntut elaun secara tunai di pejabat KOMIDA. Tunjukkan skrin ini kepada petugas.' +
      (out.akhirOnline ? ' Tarikh akhir: ' + new Date(out.akhirOnline).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' }) + '.' : '');
    else arahan = 'Tunjukkan skrin ini di kaunter bayaran selepas T3. Petugas akan menyemak nama anda.';
    const jumlah = TITIK.filter(c => r.fizikal[c] || r.online[c]).length;
    const dl = el('dl', {},
      baris('Mod', r.mod), baris('Semakan kehadiran', jumlah + ' daripada ' + TITIK.length),
      baris('Elaun', r.dibayar > 0 && r.baki <= 0 ? 'Telah dibayar' : r.dibayar > 0 ? 'Dibayar sebahagian' : 'Belum dituntut'));
    kad.replaceChildren(el('div', { class: 'pay' },
      el('div', { class: 'nm' }, r.nama || r.emel),
      el('div', { class: 'lead' }, 'Kehadiran direkod'),
      el('div', { class: 'amt' + (jumlah === TITIK.length ? '' : ' zero') }, jumlah + '/' + TITIK.length),
      ticks, dl, el('p', { class: 'note' }, (jumlah === TITIK.length ? 'Layak elaun penuh. ' : '') + arahan)));
  }
  const baris = (a, b) => el('div', {}, el('dt', {}, a), el('dd', {}, b));

  function el(tag, attrs, ...anak) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    anak.forEach(a => n.append(a));
    return n;
  }

  /* ---------- Mula ---------- */
  const p = new URLSearchParams(location.search);
  async function muatStatus() {
    const s = await apiCuba({ aksi: 'status' }).catch(() => null);
    if (s && s.ok) { s.diterima = Date.now(); status = s; lukisJadual(); }
  }
  muatStatus();
  setInterval(muatStatus, 60000);

  const emelLama = U.baca(KUNCI_EMEL);
  if (emelLama) $('semakEmel').value = emelLama;
  if (p.get('c') && p.get('k')) bukaQr(p.get('c').toUpperCase().slice(0, 4), p.get('k').slice(0, 40), p.get('s') === 'Z' ? 'Z' : 'D');
})();
