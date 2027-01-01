const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const akar = path.join(__dirname, '..');
const laman = fs.readdirSync(akar).filter((f) => f.endsWith('.html'));
const baharu = laman;
const html = Object.fromEntries(laman.map((f) => [f, fs.readFileSync(path.join(akar, f), 'utf8')]));
const ikon = new Set([...fs.readFileSync(path.join(akar, 'assets/ikon.svg'), 'utf8').matchAll(/<symbol [^>]*id="([^"]+)"/g)].map((m) => m[1]));
const semuaId = (f) => new Set([...html[f].matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

for (const f of baharu) {
  test(`${f}: pautan, sauh, gambar dan PDF wujud`, () => {
    const rujukan = [...html[f].matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    for (const m of html[f].matchAll(/srcset="([^"]+)"/g)) rujukan.push(...m[1].split(',').map((x) => x.trim().split(' ')[0]));
    for (const r of rujukan) {
      if (/^(https?:|mailto:|tel:|data:)/.test(r)) continue;
      const [fail, sauh] = r.replace(/^\//, '').split('#');
      const sasaran = fail || (r.startsWith('/') ? 'index.html' : f);
      assert.ok(fs.existsSync(path.join(akar, sasaran)), `${r} tiada`);
      if (sasaran === 'assets/ikon.svg') { assert.ok(ikon.has(sauh), `ikon ${sauh} tiada`); continue; }
      if (sauh) assert.ok(semuaId(sasaran).has(sauh), `${r}: sauh tiada`);
    }
  });

  test(`${f}: struktur asas`, () => {
    const s = html[f];
    assert.equal((s.match(/<h1[\s>]/g) || []).length, 1, 'satu h1');
    for (const m of s.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /\salt="/, m[0]);
    for (const m of s.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /width="\d+" height="\d+"/, m[0]);
    const id = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(id).size, id.length, 'id berulang');
    for (const m of s.matchAll(/<label for="([^"]+)"/g)) assert.ok(id.includes(m[1]), `label ${m[1]}`);
    assert.match(s, /<title>[^<]+<\/title>/);
    assert.match(s, /<meta name="description" content="[^"]+">/);
  });

  test(`${f}: keputusan kandungan dipatuhi`, () => {
    const teks = html[f].replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.doesNotMatch(teks, /bencana alam|banjir|tanah runtuh|ribut/i);
    assert.doesNotMatch(teks, /\b[24]%\s*setahun/i);
    assert.doesNotMatch(teks, /Akan Diumumkan|Tiada penjamin untuk jumlah kecil/i);
  });
}

test('sauh lama masih berfungsi', () => {
  for (const id of ['top', 'faq', 'tentang', 'manfaat', 'pinjaman', 'takaful', 'sjc', 'bazar']) assert.ok(semuaId('index.html').has(id), id);
  for (const id of ['keanggotaan', 'pembiayaan', 'simpanan', 'takaful', 'aktiviti']) assert.ok(semuaId('borang.html').has('grp-' + id), id);
});

test('setiap borang PDF boleh dicapai dari borang.html', () => {
  const salinan = 'borang-jadi-anggota-komida.pdf'; // fail yang sama dengan borang-keanggotaan-komida.pdf
  for (const p of fs.readdirSync(akar).filter((f) => f.endsWith('.pdf') && f !== salinan)) assert.ok(html['borang.html'].includes(`"${p}"`), p);
});

// AGM Ke-26 selesai pada 30 Disember 2026: pendaftaran, kehadiran dan halaman petugas tidak lagi disiarkan.
test('sistem AGM Ke-26 tidak disiarkan', () => {
  const fail = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: akar }).toString().split(/\r?\n/).filter((f) => f && !/^(docs|tests|\.claude)\//.test(f) && fs.existsSync(path.join(akar, f)));
  assert.deepEqual(fail.filter((f) => /agm26|hadir26|petugas26|qrcode/i.test(f)), []);
  for (const f of fail.filter((x) => /\.(html|js|css|xml|txt|md|yml)$/.test(x))) {
    assert.doesNotMatch(fs.readFileSync(path.join(akar, f), 'utf8'), /agm26|hadir26|petugas26|script\.google|zoom\.us|docs\.google|Daftar kehadiran/i, f);
  }
});

test('berita AGM Ke-26: acara selesai', () => {
  assert.match(html['berita.html'], /telah selesai, dengan 317 peserta direkodkan/);
  assert.match(html['berita.html'], /Terima kasih kepada semua yang hadir\. Ringkasan penuh akan menyusul\./);
});

test('gambar pembukaan telefon di bawah 200 KB', () => {
  for (const w of [750, 1080]) assert.ok(fs.statSync(path.join(akar, `assets/img/komuniti/hari-lahir-tel-${w}.webp`)).size < 200 * 1024);
});

test('peta laman menyenaraikan setiap laman awam', () => {
  const peta = fs.readFileSync(path.join(akar, 'sitemap.xml'), 'utf8');
  for (const f of baharu.filter((x) => !['404.html', 'index.html'].includes(x))) assert.ok(peta.includes('/' + f), f);
});

test('tiada tatal licin: ia membatalkan pautan #bahagian dari laman lain', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '../assets/css/komida.css'), 'utf8');
  assert.doesNotMatch(css, /scroll-behavior\s*:\s*smooth/);
});

test('menu: setiap item membuka laman sebenar, dan semua laman ada dalam menu', () => {
  const dijangka = ['manfaat', 'takaful', 'sjc', 'pinjaman', 'bazar', 'berita', 'alp', 'borang', 'jadi-anggota'].map((x) => x + '.html');
  for (const f of baharu) {
    const menu = html[f].match(/<nav class="nav"[^>]*>([\s\S]*?)\n  <\/nav>/)[1];
    const pautan = [...menu.matchAll(/<a[^>]*href="\/?([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(pautan, dijangka, f);
    const semasa = [...menu.matchAll(/href="\/?([^"]+)" aria-current="page"/g)].map((m) => m[1]);
    assert.deepEqual(semasa, dijangka.includes(f) ? [f] : [], f);
  }
});

test('jejak "Anda di sini" ada pada setiap laman dalaman sahaja', () => {
  for (const f of baharu) {
    const ada = /<nav class="jejak"[\s\S]*?href="index\.html">Laman utama<[\s\S]*?aria-current="page"/.test(html[f]);
    assert.equal(ada, !['index.html', '404.html'].includes(f), f);
  }
});

test('nama pautan di kaki laman sama dengan nama dalam menu', () => {
  for (const f of baharu) {
    const nama = Object.fromEntries([...html[f].match(/<nav class="nav"[\s\S]*?\n  <\/nav>/)[0].matchAll(/<a[^>]*href="\/?([^"]+)"[^>]*>(?:<b>)?([^<]+)/g)].map((m) => [m[1], m[2]]));
    const kaki = [...html[f].match(/<footer>[\s\S]*?<\/footer>/)[0].matchAll(/<a href="\/?([^"]+)">([^<]+)<\/a>/g)].filter((m) => nama[m[1]]);
    assert.ok(kaki.length >= 8, f);
    for (const m of kaki) assert.equal(m[2], nama[m[1]], `${f}: ${m[1]}`);
  }
});

test('laman utama tidak menyenaraikan jumlah manfaat kebajikan', () => {
  const utama = html['index.html'].match(/<main[\s\S]*<\/main>/)[0];
  assert.doesNotMatch(utama, /Anak cemerlang|Dimasukkan ke wad|Sakit kritikal|Kehilangan orang|Insentif Pelajar|RM200\b|RM2,000|RM1,000/);
});

test('ikon dalam skrip wujud, dan setiap kalkulator ada pada lamannya', () => {
  const js = fs.readFileSync(path.join(akar, 'assets/js/alat.js'), 'utf8');
  for (const m of js.matchAll(/(?:ikon|tajuk)\('([a-z]+)'/g)) assert.ok(ikon.has(m[1]), m[1]);
  const di = { 'index.html': ['simpanan', 'takaful', 'pembiayaan'], 'sjc.html': ['simpanan'], 'pinjaman.html': ['pembiayaan'], 'takaful.html': ['takaful'], 'bazar.html': ['bazar'], 'jadi-anggota.html': ['sertai'] };
  for (const f in di) {
    assert.deepEqual([...html[f].matchAll(/data-alat="([^"]+)"/g)].map((m) => m[1]), di[f], f);
    assert.match(html[f], /pembiayaan-kira\.js[\s\S]*alat\.js/, f);
  }
});

test('gambar hidup: ringan, hanya di laman utama, dan menghormati tetapan pelawat', () => {
  const js = fs.readFileSync(path.join(akar, 'assets/js/hidup.js'), 'utf8');
  assert.match(js, /prefers-reduced-motion:reduce/);
  assert.match(js, /saveData/);
  for (const m of js.matchAll(/assets\/img\/[\w/-]+\.webp/g)) assert.ok(fs.statSync(path.join(akar, m[0])).size < 10 * 1024, m[0]);
  for (const m of js.matchAll(/ikon\.svg#([a-z]+)/g)) assert.ok(ikon.has(m[1]), m[1]);
  for (const f in html) assert.equal(html[f].includes('hidup.js'), f === 'index.html', f);
});

test('analitis: kedua-dua ID ada pada setiap laman kecuali 404', () => {
  for (const f of laman) {
    const id = [...html[f].matchAll(/gtag\('config', '([^']+)'\)/g)].map((m) => m[1]);
    assert.deepEqual(id, f === '404.html' ? [] : ['G-T5LB98DCKP', 'G-KWQSHFD8BJ'], f);
  }
});

test('analitis: butiran pembiayaan tidak berada dalam pautan WhatsApp', () => {
  const js = fs.readFileSync(path.join(akar, 'assets/js/alat.js'), 'utf8');
  assert.doesNotMatch(js, /q\('\.wa'\)\.href\s*=/);
  assert.match(js, /href="' \+ WA \+ encodeURIComponent\('Salam KOMIDA, saya ingin bertanya tentang pembiayaan\.'\)/);
});

test('notis privasi: dwibahasa dan dipautkan dari kaki setiap laman', () => {
  for (const f of laman) assert.match(html[f].match(/<footer>[\s\S]*<\/footer>/)[0], /href="\/?privasi\.html">Notis privasi</, f);
  const s = html['privasi.html'], [ms, en] = s.match(/<main[\s\S]*<\/main>/)[0].split('id="english" lang="en"');
  assert.equal((ms.match(/<h2>/g) || []).length, (en.match(/<h3>/g) || []).length);
  for (const x of ['Google Analytics', 'WhatsApp']) assert.ok(ms.includes(x) && en.includes(x), x);
});

test('gaya: saiz teks daripada satu skala, dan jarak pada gandaan 4', () => {
  const css = fs.readFileSync(path.join(akar, 'assets/css/komida.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const skala = [14, 16, 18, 20, 24, 32, 40, 48, 64, 80];
  const saiz = [...css.matchAll(/(?:font-size|--t-[\w-]+)\s*:\s*([\d.]+)px/g)].map((m) => +m[1]);
  assert.ok(saiz.length > 20);
  assert.deepEqual([...new Set(saiz.filter((x) => !skala.includes(x)))], []);
  const sumber = [css, ...Object.values(html), ...['alat', 'rajah', 'pembiayaan', 'borang'].map((f) => fs.readFileSync(path.join(akar, 'assets/js', f + '.js'), 'utf8'))].join('\n');
  const luar = new Set();
  for (const m of sumber.matchAll(/(?:^|[;{"\s])(?:margin|padding|gap|row-gap|column-gap)(?:-\w+)?\s*:\s*([^;}"]+)/g)) {
    for (const n of m[1].matchAll(/(?<![\w.])(\d+(?:\.\d+)?)px/g)) if (+n[1] > 2 && +n[1] % 4) luar.add(m[0].trim());
  }
  assert.deepEqual([...luar], []);
});

test('kaca cecair hanya di laman utama, dan butang kedua mengikut saiz skrin', () => {
  for (const f of laman) assert.equal(html[f].includes('kaca.js'), f === 'index.html', f);
  assert.match(html['index.html'], /<a class="btn g besar-sahaja" href="#rancang">Cuba kalkulator<\/a><a class="btn g kecil-sahaja" href="jadi-anggota\.html">Jadi anggota<\/a>/);
  assert.match(html['index.html'], /id="rancang"/);
});
