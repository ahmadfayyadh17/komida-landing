// Panggilan ke Apps Script. Tanpa ENDPOINT (pratonton di luar komida.com.my), guna data contoh.
window.hadirApi = (() => {
  const ENDPOINT = (window.HADIR26 || {}).ENDPOINT || '';
  const PRATONTON = !ENDPOINT && !location.hostname.endsWith('komida.com.my');

  async function api(data) {
    if (!ENDPOINT) {
      if (!PRATONTON) throw new Error('ENDPOINT kosong');
      return contoh(data);
    }
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 25000);
    try {
      // text/plain mengelakkan permintaan CORS preflight, yang tidak disokong oleh Apps Script.
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), signal: stop.signal });
      const out = await res.json();
      if (out && out.ralat) out.ralat = out.ralat.replace(/\bT0\b/g, 'R');
      return out;
    } finally { clearTimeout(timer); }
  }

  // Cuba semula jika rangkaian gagal atau sistem sibuk, supaya imbasan tidak hilang semasa semua orang
  // mengimbas serentak. Masa menunggu rawak supaya telefon tidak mencuba pada saat yang sama.
  // Bayaran tidak diulang selepas talian terputus, kerana bayaran pertama mungkin sudah direkod.
  async function apiCuba(data) {
    const HAD = 5;
    for (let i = 1; ; i++) {
      try {
        const out = await api(data);
        if (!out || out.kod !== 'sibuk' || i === HAD) return out;
      } catch (e) {
        if (i === HAD || data.aksi === 'bayar') throw e;
      }
      await tidur(1000 * i + Math.random() * 2000);
    }
  }
  const tidur = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Data contoh untuk pratonton ---------- */
  function contoh(d) {
    const kini = Date.now(), m = 60000;
    const titik = [
      { c: 'T0', buka: kini - 80 * m, tutup: kini + 100 * m, fizikal: 20 },
      { c: 'T1', buka: kini - 5 * m, tutup: kini + 5 * m, fizikal: 10 },
      { c: 'T2', buka: kini + 25 * m, tutup: kini + 35 * m, fizikal: 10 },
      { c: 'T3', buka: kini + 55 * m, tutup: kini + 65 * m, fizikal: 10 }
    ].map(x => ({ ...x, keadaan: kini < x.buka ? 'belum' : kini > x.tutup ? 'tutup' : 'buka' }));
    const log = JSON.parse(sessionStorage.getItem('contohLog') || '[]');
    const simpan = () => sessionStorage.setItem('contohLog', JSON.stringify(log));
    const daftar = { 'zuraini@mida.gov.my': 'Zuraini Binti Mustapha', 'fayyadh@mida.gov.my': 'Ahmad Fayyadh' };
    const rekod = emel => {
      const r = log.filter(x => x.emel === emel);
      const f = {}; let elaun = 0;
      titik.forEach(t => { f[t.c] = r.some(x => x.c === t.c); if (f[t.c]) elaun += t.fizikal; });
      const dibayar = Number(sessionStorage.getItem('contohBayar:' + emel) || 0);
      return { emel, nama: daftar[emel] || (r[0] && r[0].nama) || '', status: daftar[emel] ? 'Berdaftar' : 'Walk-in',
        fizikal: f, online: { T0: false, T1: false, T2: false, T3: false }, mod: elaun ? 'Fizikal' : 'Tiada', elaun, dibayar, baki: elaun - dibayar };
    };
    const tunda = o => new Promise(r => setTimeout(() => r(o), 400));
    switch (d.aksi) {
      case 'status': return tunda({ ok: true, kini, titik, akhirOnline: null });
      case 'buka': sessionStorage.setItem('contohC', d.c || 'T1'); return tunda({ ok: true, c: d.c || 'T1', s: d.s, tiket: 'contoh', exp: kini + 10 * m });
      case 'daftar': {
        const emel = String(d.emel || '').trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(emel)) return tunda({ ok: false, kod: 'emel', ralat: 'Isi e-mel yang lengkap, contohnya nama@mida.gov.my.' });
        if (!daftar[emel] && !d.walkin) return tunda({ ok: false, kod: 'walkin', ralat: 'E-mel ini tiada dalam senarai pendaftaran. Isi maklumat di bawah untuk merekod kehadiran anda.' });
        const c = sessionStorage.getItem('contohC') || 'T1';
        const sudah = log.some(x => x.emel === emel && x.c === c);
        if (!sudah) { log.push({ emel, c, nama: daftar[emel] || d.walkin.nama }); simpan(); }
        const r = rekod(emel);
        const cara = {}; titik.forEach(t => { cara[t.c] = r.fizikal[t.c] ? 'Fizikal' : ''; });
        return tunda({ ok: true, c, mod: 'Fizikal', sudah, nama: r.nama, walkin: !daftar[emel], titik: r.fizikal, cara });
      }
      case 'semak': {
        const emel = String(d.emel || '').trim().toLowerCase();
        const r = rekod(emel);
        return tunda(r.elaun || daftar[emel] ? { ok: true, jumpa: !!r.elaun, rekod: r, nama: r.nama, akhirOnline: null } : { ok: true, jumpa: false, nama: '' });
      }
      case 'masukPetugas': return tunda(d.pin === '123456' ? { ok: true } : { ok: false, kod: 'pin', ralat: 'PIN petugas salah.' });
      case 'qr': {
        const t = titik.find(x => x.c === d.c);
        return tunda({ ok: true, c: d.c, s: d.s, tetap: d.c === 'T0', k: 'CONTOH' + Math.floor(kini / m) % 1000, sisa: m - kini % m, kini, keadaan: t.keadaan, buka: t.buka, tutup: t.tutup });
      }
      case 'statistik': return tunda({ ok: true, kini, orang: 96, walkin: 4, elaun: 3620, dibayar: 1450, baki: 2170, berdaftar: 120,
        titik: Object.fromEntries(titik.map((t, i) => [t.c, { fizikal: [96, 74, 0, 0][i], online: [31, 28, 0, 0][i], buka: t.buka, tutup: t.tutup }])) });
      case 'cari': {
        const q = String(d.q || '').toLowerCase();
        const semua = Object.keys(daftar).concat(log.map(x => x.emel)).filter((v, i, a) => a.indexOf(v) === i).map(rekod);
        return tunda({ ok: true, hasil: semua.filter(r => r.emel.includes(q) || r.nama.toLowerCase().includes(q)) });
      }
      case 'bayar': {
        const r = rekod(d.emel);
        if (r.baki <= 0) return tunda({ ok: false, ralat: 'Tiada baki. Elaun ' + r.nama + ' telah dibayar (RM' + r.dibayar + ').' });
        sessionStorage.setItem('contohBayar:' + d.emel, String(r.dibayar + r.baki));
        return tunda({ ok: true, nama: r.nama, jumlah: r.baki });
      }
      case 'zoom': return tunda({ ok: true, baris: (d.baris || []).length, orang: new Set((d.baris || []).map(b => b.emel)).size });
    }
    return tunda({ ok: false, ralat: 'Aksi tidak dikenali.' });
  }

  return { api, apiCuba, PRATONTON, ENDPOINT };
})();

window.hadirUtil = {
  // T0 ialah kod dalaman. Orang melihat R (pendaftaran). Jangan tukar kod T0: QR bercetak menggunakannya.
  kod: c => c === 'T0' ? 'R' : c,
  semakan: c => c === 'T0' ? 'pendaftaran (R)' : 'kehadiran ' + c,
  jam(ms) {
    const d = new Date(ms);
    // Paparkan dalam waktu Malaysia walaupun telefon ditetapkan ke zon lain.
    const s = d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kuala_Lumpur' });
    const [hm, ap] = s.split(' ');
    return hm.replace(':', '.') + (/pm/i.test(ap) ? ' petang' : ' pagi');
  },
  rm(n) { return 'RM' + (Number(n) || 0).toLocaleString('en-MY'); },
  peranti() {
    const kunci = 'komida_peranti';
    try {
      let id = localStorage.getItem(kunci);
      if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2, 12)); localStorage.setItem(kunci, id); }
      return id;
    } catch (e) {
      if (!window.__peranti) window.__peranti = 'x' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      return window.__peranti;
    }
  },
  simpan(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  baca(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
};
