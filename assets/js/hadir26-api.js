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
      return await res.json();
    } finally { clearTimeout(timer); }
  }

  // Cuba semula sekali jika rangkaian gagal atau sistem sibuk, supaya imbasan tidak hilang.
  async function apiCuba(data) {
    try {
      const out = await api(data);
      if (out && out.kod === 'sibuk') { await tidur(1500); return await api(data); }
      return out;
    } catch (e) {
      await tidur(1500);
      return api(data);
    }
  }
  const tidur = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Data contoh untuk pratonton ---------- */
  function contoh(d) {
    const kini = Date.now(), m = 60000;
    const titik = [
      { c: 'T1', buka: kini - 20 * m, tutup: kini + 10 * m, fizikal: 15, online: 10 },
      { c: 'T2', buka: kini + 35 * m, tutup: kini + 45 * m, fizikal: 15, online: 10 },
      { c: 'T3', buka: kini + 75 * m, tutup: kini + 100 * m, fizikal: 20, online: 10 }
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
        fizikal: f, online: { T1: false, T2: false, T3: false }, mod: elaun ? 'Fizikal' : 'Tiada', elaun, dibayar, baki: elaun - dibayar };
    };
    const tunda = o => new Promise(r => setTimeout(() => r(o), 400));
    switch (d.aksi) {
      case 'status': return tunda({ ok: true, kini, titik, akhirOnline: null });
      case 'buka': return tunda({ ok: true, c: d.c || 'T1', tiket: 'contoh', exp: kini + 10 * m });
      case 'daftar': {
        const emel = String(d.emel || '').trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(emel)) return tunda({ ok: false, kod: 'emel', ralat: 'Isi e-mel yang lengkap, contohnya nama@mida.gov.my.' });
        if (!daftar[emel] && !d.walkin) return tunda({ ok: false, kod: 'walkin', ralat: 'E-mel ini tiada dalam senarai pendaftaran. Isi maklumat di bawah untuk merekod kehadiran anda.' });
        const sudah = log.some(x => x.emel === emel && x.c === 'T1');
        if (!sudah) { log.push({ emel, c: 'T1', nama: daftar[emel] || d.walkin.nama }); simpan(); }
        const r = rekod(emel);
        return tunda({ ok: true, c: 'T1', sudah, nama: r.nama, walkin: !daftar[emel], titik: r.fizikal, elaun: r.elaun });
      }
      case 'semak': {
        const emel = String(d.emel || '').trim().toLowerCase();
        const r = rekod(emel);
        return tunda(r.elaun || daftar[emel] ? { ok: true, jumpa: !!r.elaun, rekod: r, nama: r.nama, akhirOnline: null } : { ok: true, jumpa: false, nama: '' });
      }
      case 'masukPetugas': return tunda(d.pin === '123456' ? { ok: true } : { ok: false, kod: 'pin', ralat: 'PIN petugas salah.' });
      case 'qr': {
        const t = titik.find(x => x.c === d.c);
        return tunda({ ok: true, c: d.c, k: 'CONTOH' + Math.floor(kini / m) % 1000, sisa: m - kini % m, kini, keadaan: t.keadaan, buka: t.buka, tutup: t.tutup });
      }
      case 'statistik': return tunda({ ok: true, kini, orang: 96, walkin: 4, elaun: 3620, dibayar: 1450, baki: 2170, berdaftar: 120,
        titik: { T1: { fizikal: 74, online: 31, buka: titik[0].buka, tutup: titik[0].tutup }, T2: { fizikal: 0, online: 0, buka: titik[1].buka, tutup: titik[1].tutup }, T3: { fizikal: 0, online: 0, buka: titik[2].buka, tutup: titik[2].tutup } } });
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
