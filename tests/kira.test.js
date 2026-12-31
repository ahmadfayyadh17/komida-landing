const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../assets/js/kira.js');
const P = require('../assets/js/pembiayaan-kira.js');

test('simpanan: caruman sahaja, tanpa andaian dividen', () => {
  assert.equal(K.simpanan(50, 5), 3000);
  assert.equal(K.simpanan(100, 20), 24000);
  assert.equal(K.bulanSasaran(50, 5000), 100);
  assert.equal(K.bulanSasaran(30, 100), 4);
});

test('takaful: RM2 bagi setiap RM100 atau sebahagiannya, paling lama 12 bulan', () => {
  assert.deepEqual(K.takaful(1200, 12), { caj: 24, jumlah: 1224, bulanan: 102 });
  assert.equal(K.takaful(1201, 12).caj, 26);
  assert.equal(K.takaful(50, 1).caj, 2);
});

test('bazar: RM1 bagi setiap RM20 sehingga 10 bulan, 6% setahun selepasnya', () => {
  assert.equal(K.bazar(200, 10).caj, 10);
  assert.equal(K.bazar(201, 10).caj, 11);
  assert.equal(K.bazar(400, 12).caj, 24);
  assert.equal(K.bazar(2000, 36).caj, 360);
  assert.equal(K.bazar(200, 10).bulanan, 21);
});

test('bazar: tempoh maksimum dan penjamin ikut jadual borang', () => {
  for (const [rm, maks] of [[30, 1], [31, 3], [50, 3], [51, 6], [100, 6], [101, 12], [500, 12], [501, 24], [1000, 24], [1001, 36]]) assert.equal(K.tempohBazar(rm).at(-1), maks, 'RM' + rm);
  assert.deepEqual(K.tempohBazar(2000), [3, 6, 10, 12, 24, 36]);
  assert.equal(K.bazar(999, 12).penjamin, false);
  assert.equal(K.bazar(1000, 12).penjamin, true);
});

test('mula menyertai: RM5 + RM100 + caruman pertama', () => assert.equal(K.sertai(50), 155));

test('bajet: ansuran tidak pernah melebihi bajet, dan langkah seterusnya akan melebihinya', () => {
  for (const kod of Object.keys(P.jenis)) {
    const j = P.jenis[kod];
    for (const b of [30, 80, 150, 210, 400, 900]) for (const t of j.tempoh) {
      const n = P.bajet(kod, b, t);
      if (n === null) { assert.ok(P.kira(kod, j.min, t).bulanan > b); continue; }
      assert.ok(n >= j.min && n <= j.maks && (n - j.min) % j.langkah === 0, `${kod} ${n}`);
      assert.ok(P.kira(kod, n, t).bulanan <= b + 0.005);
      if (n < j.maks) assert.ok(P.kira(kod, n + j.langkah, t).bulanan > b);
    }
  }
});

test('had gaji: angka bagi tolok sama dengan peraturan semakan', () => {
  const d = { jumlah: 10000, bulan: 60, gaji: 3000, elaun: 500, potongan: 1000 };
  const h = Object.fromEntries(P.had('berjamin', d).map((x) => [x.id, x]));
  assert.equal(h.nisbah.had, 15000);
  assert.equal(h.sepertiga.had, 1000);
  assert.equal(h.potongan.had, 2100);
  assert.ok(Math.abs(h.potongan.nilai - 1210.42) < 0.01);
  assert.deepEqual(P.had('segera', d), []);
  assert.deepEqual(P.had('berjamin', { jumlah: 10000, bulan: 60, gaji: null, elaun: 0, potongan: 0 }), []);
});
