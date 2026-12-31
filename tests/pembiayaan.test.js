const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../assets/js/pembiayaan-kira.js');

// Jadual Bayaran Balik, borang-pinjaman-berjamin.pdf muka surat 7. Baris: RM1,000 hingga RM20,000.
const BERJAMIN = {
  1: [88, 175, 263, 351, 439, 526, 614, 702, 789, 877, 965, 1053, 1140, 1228, 1316, 1403, 1491, 1579, 1666, 1754],
  2: [46, 92, 138, 184, 230, 276, 322, 368, 414, 460, 506, 553, 599, 645, 691, 737, 783, 829, 875, 921],
  3: [32, 64, 96, 129, 161, 193, 225, 257, 289, 322, 354, 386, 418, 450, 482, 514, 547, 579, 611, 643],
  4: [25, 50, 76, 101, 126, 151, 176, 202, 227, 252, 277, 303, 328, 353, 378, 403, 429, 454, 479, 504],
  5: [21, 42, 63, 84, 105, 126, 147, 168, 189, 210, 231, 253, 274, 295, 316, 337, 358, 379, 400, 421],
  6: [18, 37, 55, 73, 91, 110, 128, 146, 164, 183, 201, 219, 237, 256, 274, 292, 310, 329, 347, 365],
  7: [16, 33, 49, 65, 81, 98, 114, 130, 147, 163, 179, 195, 212, 228, 244, 260, 277, 293, 309, 326],
};
// Jadual Bayaran Balik, borang-pinjaman-segera.pdf muka surat 4.
const SEGERA = { 1: [83, 167, 250, 333, 417], 2: [42, 83, 125, 167, 208], 3: [28, 56, 83, 111, 139] };

test('Berjamin sepadan dengan setiap petak jadual rasmi', () => {
  for (const [tahun, baris] of Object.entries(BERJAMIN)) {
    baris.forEach((rm, i) => {
      assert.equal(Math.round(K.kira('berjamin', (i + 1) * 1000, tahun * 12).bulanan), rm, `RM${(i + 1) * 1000}, ${tahun} tahun`);
    });
  }
});

test('Segera sepadan dengan setiap petak jadual rasmi', () => {
  for (const [tahun, baris] of Object.entries(SEGERA)) {
    baris.forEach((rm, i) => assert.equal(Math.round(K.kira('segera', (i + 1) * 1000, tahun * 12).bulanan), rm));
  }
});

test('caj Segera dan Pelajaran dikenakan sekali sahaja, tidak ikut tempoh', () => {
  assert.equal(K.kira('segera', 5000, 12).cajSekali, 200);
  assert.equal(K.kira('segera', 5000, 36).cajSekali, 200);
  assert.equal(K.kira('pelajaran', 3000, 6).cajSekali, 60);
  assert.equal(K.kira('pelajaran', 3000, 12).cajSekali, 60);
  assert.equal(K.kira('kecemasan', 500, 5).cajSekali, 0);
  assert.equal(K.kira('kecemasan', 500, 5).bulanan, 100);
});

test('kos sekali Berjamin: proses RM10 dan 2% tabung perlindungan', () => {
  assert.equal(K.kira('berjamin', 10000, 60).cajSekali, 210);
});

test('nombor() membaca cara orang menaip gaji', () => {
  assert.equal(K.nombor('4500'), 4500);
  assert.equal(K.nombor('RM4,500'), 4500);
  assert.equal(K.nombor(' rm 4 500.50 '), 4500.5);
  assert.equal(K.nombor(''), null);
  assert.equal(K.nombor('abc'), null);
  assert.equal(K.nombor('-5'), null);
});

const cukup = { jumlah: 10000, bulan: 60, ahli: 36, sjc: 3, gaji: 4000, elaun: 500, potongan: 500, penjamin: 2 };
const status = (jenis, d) => Object.fromEntries(K.semak(jenis, d).map((s) => [s.id, s.status]));

test('Berjamin: semua syarat dipenuhi', () => {
  assert.ok(Object.values(status('berjamin', cukup)).every((s) => s === 'ya'));
});

test('Berjamin: setiap had tepat di sempadan', () => {
  assert.equal(status('berjamin', { ...cukup, ahli: 35 }).ahli, 'tidak');
  assert.equal(status('berjamin', { ...cukup, sjc: 2 }).sjc, 'tidak');
  assert.equal(status('berjamin', { ...cukup, penjamin: 1 }).penjamin, 'tidak');
  assert.equal(status('berjamin', { ...cukup, gaji: 2000 }).nisbah, 'ya');
  assert.equal(status('berjamin', { ...cukup, gaji: 1999 }).nisbah, 'tidak');
  const ansuran = K.kira('berjamin', 10000, 60).bulanan;
  assert.equal(status('berjamin', { ...cukup, gaji: ansuran * 3 }).sepertiga, 'ya');
  assert.equal(status('berjamin', { ...cukup, gaji: ansuran * 3 - 1 }).sepertiga, 'tidak');
  assert.equal(status('berjamin', { ...cukup, potongan: 2700 - ansuran }).potongan, 'ya');
  assert.equal(status('berjamin', { ...cukup, potongan: 2701 - ansuran }).potongan, 'tidak');
});

test('ruang kosong bermaksud belum diisi, bukan tidak layak', () => {
  const s = status('berjamin', { jumlah: 10000, bulan: 60, ahli: null, sjc: null, gaji: null, elaun: null, potongan: null, penjamin: null });
  assert.ok(Object.values(s).every((x) => x === 'kosong'));
});

test('Segera: seorang penjamin ATAU simpanan SJC yang mencukupi', () => {
  const d = { jumlah: 5000, bulan: 36, sjc: 3 };
  assert.equal(status('segera', { ...d, penjamin: 1, simpanan: null }).jaminan, 'ya');
  assert.equal(status('segera', { ...d, penjamin: 0, simpanan: 5000 }).jaminan, 'ya');
  assert.equal(status('segera', { ...d, penjamin: 0, simpanan: 4999 }).jaminan, 'tidak');
  assert.equal(status('segera', { ...d, penjamin: 0, simpanan: null }).jaminan, 'kosong');
  assert.equal(status('segera', { ...d, penjamin: 1 }).ahli, undefined);
});

test('Pelajaran: 36 bulan ahli, 3 bulan SJC, seorang penjamin', () => {
  const d = { jumlah: 3000, bulan: 12, ahli: 36, sjc: 3, penjamin: 1 };
  assert.deepEqual(status('pelajaran', d), { ahli: 'ya', sjc: 'ya', penjamin: 'ya' });
  assert.equal(status('pelajaran', { ...d, penjamin: 0 }).penjamin, 'tidak');
});

test('had setiap jenis mengikut borang', () => {
  const had = (j) => [K.jenis[j].maks, Math.max(...K.jenis[j].tempoh)];
  assert.deepEqual(had('berjamin'), [20000, 84]);
  assert.deepEqual(had('segera'), [5000, 36]);
  assert.deepEqual(had('pelajaran'), [3000, 12]);
  assert.deepEqual(had('kecemasan'), [500, 5]);
});
