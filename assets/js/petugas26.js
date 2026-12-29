(() => {
  if (window.top !== window.self) return;
  const { api, apiCuba, PRATONTON } = window.hadirApi;
  const U = window.hadirUtil;
  const $ = id => document.getElementById(id);
  let pin = '';
  try { pin = sessionStorage.getItem('komida_pin') || ''; } catch (e) {}

  $('preview').hidden = !PRATONTON;

  const panggil = data => apiCuba({ ...data, pin }).then(out => {
    if (out && out.kod === 'pin') keluar(out.ralat);
    return out;
  });

  /* ---------- Log masuk ---------- */
  $('pinBorang').addEventListener('submit', async e => {
    e.preventDefault();
    pin = $('pin').value.trim();
    $('pinErr').textContent = '';
    $('pinBtn').setAttribute('aria-disabled', 'true');
    const out = await api({ aksi: 'masukPetugas', pin }).catch(() => ({ ok: false, ralat: 'Talian terputus.' }));
    $('pinBtn').removeAttribute('aria-disabled');
    if (!out.ok) { $('pinErr').textContent = out.ralat; return; }
    try { sessionStorage.setItem('komida_pin', pin); } catch (err) {}
    mula();
  });

  function keluar(sebab) {
    pin = '';
    try { sessionStorage.removeItem('komida_pin'); } catch (e) {}
    $('app').hidden = true;
    $('masuk').hidden = false;
    $('pinErr').textContent = sebab || '';
  }

  function mula() {
    $('masuk').hidden = true;
    $('app').hidden = false;
    pilihTab('pQr');
  }

  /* ---------- Tab ---------- */
  let tabKini = 'pQr';
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => pilihTab(b.dataset.tab)));
  function pilihTab(id) {
    tabKini = id;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
    ['pQr', 'pKaunter', 'pStat', 'pZoom'].forEach(p => { $(p).hidden = p !== id; });
    if (id === 'pQr') muatQr();
    if (id === 'pStat') muatStat();
    if (id === 'pKaunter') $('cari').focus();
  }

  /* ---------- QR ---------- */
  let qrC = 'T1', qrS = 'D', qrTimer = null, qrNo = 0, qrUrl = '';
  document.querySelectorAll('#segTempat button').forEach(b => b.addEventListener('click', () => {
    qrS = b.dataset.s;
    document.querySelectorAll('#segTempat button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('salin').hidden = qrS !== 'Z';
    muatQr();
  }));
  $('salin').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(qrUrl); $('salin').textContent = 'Pautan disalin'; }
    catch (e) { prompt('Salin pautan ini:', qrUrl); }
    setTimeout(() => { $('salin').textContent = 'Salin pautan untuk chat Zoom'; }, 3000);
  });
  document.querySelectorAll('#segQr button').forEach(b => b.addEventListener('click', () => {
    qrC = b.dataset.c;
    document.querySelectorAll('#segQr button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    muatQr();
  }));

  async function muatQr() {
    clearTimeout(qrTimer);
    if (tabKini !== 'pQr' || !pin) return;
    const no = ++qrNo;
    let out;
    try { out = await panggil({ aksi: 'qr', c: qrC, s: qrS }); } catch (e) { out = null; }
    if (no !== qrNo) return; // petugas sudah menukar pilihan
    if (!out || !out.ok) {
      $('qrErr').textContent = (out && out.ralat) || 'Talian terputus. Mencuba semula…';
      qrTimer = setTimeout(muatQr, 5000);
      return;
    }
    $('qrErr').textContent = '';
    qrUrl = location.origin + location.pathname.replace(/petugas26\.html$/, 'hadir26.html') + '?c=' + out.c + (out.s === 'Z' ? '&s=Z' : '') + '&k=' + encodeURIComponent(out.k);
    const qr = qrcode(0, 'M');
    qr.addData(qrUrl);
    qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
    $('qr').classList.toggle('closed', out.keadaan !== 'buka');
    $('qrTajuk').textContent = out.keadaan === 'buka' ? (out.s === 'Z' ? 'Peserta online: imbas untuk rekod ' : 'Imbas untuk rekod ') + (out.s === 'Z' ? U.kod(out.c) : U.semakan(out.c))
      : out.keadaan === 'belum' ? U.kod(out.c) + ' belum dibuka' : U.kod(out.c) + ' telah ditutup';
    $('qrMasa').textContent = 'Dibuka ' + U.jam(out.buka) + ' – ' + U.jam(out.tutup) + (out.tetap ? '. QR ini tetap dan tidak bertukar.' : '');
    $('qrBar').parentElement.hidden = out.tetap;
    // Bar menunjukkan masa sebelum kod bertukar.
    const bar = $('qrBar');
    bar.style.transition = 'none';
    bar.style.transform = 'scaleX(' + (out.sisa / 60000) + ')';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.style.transition = 'transform ' + (out.sisa / 1000) + 's linear';
      bar.style.transform = 'scaleX(0)';
    }));
    qrTimer = setTimeout(muatQr, Math.min(out.sisa + 400, 20000));
  }

  $('penuh').addEventListener('click', async () => {
    document.body.classList.add('penuh');
    try { await document.documentElement.requestFullscreen(); } catch (e) {}
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('penuh'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('penuh'); });
  document.addEventListener('dblclick', () => document.body.classList.remove('penuh'));

  /* ---------- Kaunter ---------- */
  $('petugas').value = U.baca('komida_petugas') || '';
  $('kaunter').value = U.baca('komida_kaunter') || 'Venue';
  $('petugas').addEventListener('change', () => U.simpan('komida_petugas', $('petugas').value.trim()));
  $('kaunter').addEventListener('change', () => U.simpan('komida_kaunter', $('kaunter').value));

  let cariTimer = null, cariNo = 0;
  $('cari').addEventListener('input', () => { clearTimeout(cariTimer); cariTimer = setTimeout(jalankanCari, 400); });

  async function jalankanCari() {
    const q = $('cari').value.trim();
    const no = ++cariNo;
    $('cariErr').textContent = '';
    if (q.length < 2) { $('hasil').replaceChildren(); return; }
    const out = await panggil({ aksi: 'cari', q }).catch(() => ({ ok: false, ralat: 'Talian terputus.' }));
    if (no !== cariNo) return; // abaikan jawapan carian lama
    if (!out.ok) { $('cariErr').textContent = out.ralat; return; }
    if (!out.hasil.length) { $('hasil').replaceChildren(el('p', { class: 'note' }, 'Tiada padanan. Cuba sebahagian nama atau e-mel.')); return; }
    $('hasil').replaceChildren(...out.hasil.map(kadOrang));
  }

  function kadOrang(r) {
    const chips = Object.keys(r.fizikal).map(c => {
      const on = r.fizikal[c] || r.online[c];
      return el('span', { class: 'chip' + (on ? ' on' : '') }, U.kod(c) + (on ? (r.fizikal[c] ? ' fizikal' : ' online') : ' –'));
    });
    if (r.status === 'Walk-in') chips.push(el('span', { class: 'chip walk' }, 'Walk-in'));
    if (/online/i.test(r.mod)) chips.push(el('span', { class: 'chip ' + (r.zoom ? 'on' : 'walk') }, r.zoom ? 'Ada dalam laporan Zoom' : 'Tiada dalam laporan Zoom'));
    const btn = el('button', { class: 'btn', type: 'button' }, r.baki > 0 ? 'Bayar ' + U.rm(r.baki) : r.dibayar > 0 ? 'Sudah dibayar' : 'Tiada elaun');
    if (r.baki <= 0) btn.disabled = true;
    btn.addEventListener('click', () => bayar(r, btn));
    return el('div', { class: 'org' },
      el('div', {}, el('div', { class: 'nm' }, r.nama || r.emel), el('div', { class: 'sub' }, r.emel + ' · ' + r.mod + ' · elaun ' + U.rm(r.elaun) + ', dibayar ' + U.rm(r.dibayar))),
      btn, el('div', { class: 'mini' }, ...chips));
  }

  async function bayar(r, btn) {
    const petugas = $('petugas').value.trim();
    if (!petugas) { $('cariErr').textContent = 'Isi nama petugas dahulu.'; return $('petugas').focus(); }
    if (!confirm('Bayar ' + U.rm(r.baki) + ' tunai kepada ' + (r.nama || r.emel) + '?\n\nSemak nama dengan kad pekerja atau IC sebelum membayar.')) return;
    btn.disabled = true;
    btn.textContent = 'Merekod…';
    const out = await panggil({ aksi: 'bayar', emel: r.emel, kaunter: $('kaunter').value, petugas }).catch(() => ({ ok: false, ralat: 'Talian terputus. Semak tab Bayaran sebelum cuba lagi.' }));
    if (!out.ok) { $('cariErr').textContent = out.ralat; btn.disabled = false; btn.textContent = 'Bayar ' + U.rm(r.baki); return; }
    $('bayarOk').textContent = 'Direkod: ' + U.rm(out.jumlah) + ' dibayar kepada ' + out.nama + '.';
    setTimeout(() => { $('bayarOk').textContent = ''; }, 8000);
    jalankanCari();
  }

  /* ---------- Statistik ---------- */
  let statTimer = null;
  async function muatStat() {
    clearTimeout(statTimer);
    if (tabKini !== 'pStat' || !pin) return;
    const s = await panggil({ aksi: 'statistik' }).catch(() => null);
    if (s && s.ok) {
      $('statMasa').textContent = 'Dikemas kini ' + new Date(s.kini).toLocaleTimeString('ms-MY', { timeZone: 'Asia/Kuala_Lumpur' }) + '.';
      $('stats').replaceChildren(
        stat('Pra-daftar (e-mel)', s.berdaftar), stat('Hadir (orang)', s.orang), stat('Walk-in', s.walkin),
        stat('Jumlah elaun', U.rm(s.elaun)), stat('Telah dibayar', U.rm(s.dibayar)), stat('Baki', U.rm(s.baki)));
      $('statJadual').replaceChildren(...Object.keys(s.titik).map(c => {
        const t = s.titik[c];
        return el('tr', {}, el('td', {}, el('b', {}, U.kod(c)), ' ' + U.jam(t.buka) + ' – ' + U.jam(t.tutup)),
          el('td', {}, String(t.fizikal)), el('td', {}, String(t.online)), el('td', {}, el('b', {}, String(t.fizikal + t.online))));
      }));
    }
    statTimer = setTimeout(muatStat, 30000);
  }
  const stat = (a, b) => el('div', { class: 'stat' }, el('small', {}, a), el('b', {}, String(b)));

  /* ---------- Zoom ---------- */
  let barisZoom = [];
  $('zoomFail').addEventListener('change', async () => {
    $('zoomErr').textContent = ''; $('zoomOk').textContent = '';
    $('zoomHantar').hidden = true;
    const f = $('zoomFail').files[0];
    if (!f) return;
    try {
      barisZoom = bacaZoom(await f.text());
    } catch (e) { barisZoom = []; $('zoomErr').textContent = e.message; return; }
    const orang = new Set(barisZoom.map(b => b.emel)).size;
    $('zoomPratonton').replaceChildren(el('p', { class: 'note' },
      barisZoom.length + ' sesi daripada ' + orang + ' peserta. Contoh: ' +
      barisZoom.slice(0, 2).map(b => b.nama + ' (' + b.masuk.slice(11, 16) + '–' + b.keluar.slice(11, 16) + ')').join(', ') + '.'));
    $('zoomHantar').hidden = !barisZoom.length;
  });

  $('zoomHantar').addEventListener('click', async () => {
    if (!confirm('Ganti semua data dalam tab Zoom dengan ' + barisZoom.length + ' baris ini?')) return;
    $('zoomHantar').setAttribute('aria-disabled', 'true');
    const out = await panggil({ aksi: 'zoom', baris: barisZoom }).catch(() => ({ ok: false, ralat: 'Talian terputus.' }));
    $('zoomHantar').removeAttribute('aria-disabled');
    if (!out.ok) { $('zoomErr').textContent = out.ralat; return; }
    $('zoomOk').textContent = out.baris + ' baris (' + out.orang + ' peserta) disimpan. Kaunter bayaran kini menunjukkan siapa yang ada dalam laporan Zoom.';
  });

  // Laporan Zoom mempunyai beberapa bahagian (Host, Panelist, Attendee), setiap satu dengan baris tajuk sendiri.
  function bacaZoom(teks) {
    const baris = csv(teks.replace(/^\uFEFF/, ''));
    const hasil = [];
    let peta = null;
    baris.forEach(r => {
      const sel = r.map(x => x.trim());
      const iEmel = sel.findIndex(x => /^e-?mail$/i.test(x));
      const iMasuk = sel.findIndex(x => /^join time$/i.test(x));
      if (iEmel >= 0 && iMasuk >= 0) {
        peta = { emel: iEmel, masuk: iMasuk, keluar: sel.findIndex(x => /^leave time$/i.test(x)),
          nama: sel.findIndex(x => /^(user )?name/i.test(x)), hadir: sel.findIndex(x => /^attended$/i.test(x)) };
        return;
      }
      if (!peta || sel.length <= peta.masuk) return;
      if (peta.hadir >= 0 && !/^yes$/i.test(sel[peta.hadir])) return;
      const emel = (sel[peta.emel] || '').toLowerCase();
      const masuk = tarikh(sel[peta.masuk]), keluar = tarikh(sel[peta.keluar]);
      if (!/@/.test(emel) || !masuk || !keluar) return;
      hasil.push({ emel, nama: (sel[peta.nama] || '').replace(/\s*\(.*\)$/, ''), masuk, keluar });
    });
    if (!hasil.length) throw new Error('Tiada baris peserta ditemui. Pastikan ini laporan "Attendee report" daripada Zoom, dalam format CSV.');
    return hasil;
  }

  const BULAN = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  // Masa Zoom dianggap waktu Malaysia (zon akaun Zoom MIDA).
  function tarikh(s) {
    s = String(s || '').trim();
    let y, mo, d, h, mi, se = '0', ap;
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?$/i);
    if (m) [, mo, d, y, h, mi, se = '0', ap] = m;
    else if ((m = s.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?$/i))) {
      [, mo, d, y, h, mi, se = '0', ap] = m; mo = BULAN[mo.toLowerCase()];
    } else if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/))) [, y, mo, d, h, mi, se = '0'] = m;
    else return null;
    h = Number(h);
    if (ap) { if (/pm/i.test(ap) && h < 12) h += 12; if (/am/i.test(ap) && h === 12) h = 0; }
    const p = n => String(n).padStart(2, '0');
    return y + '-' + p(mo) + '-' + p(d) + 'T' + p(h) + ':' + p(mi) + ':' + p(se) + '+08:00';
  }

  function csv(t) {
    const out = []; let row = [], cell = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) {
        if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && t[i + 1] === '\n') i++;
        row.push(cell); out.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); out.push(row); }
    return out;
  }
  window.__bacaZoom = bacaZoom; // untuk ujian

  function el(tag, attrs, ...anak) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    anak.forEach(a => n.append(a));
    return n;
  }

  if (pin) mula();
})();
