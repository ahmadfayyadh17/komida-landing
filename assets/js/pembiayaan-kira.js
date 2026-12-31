/* Peraturan pembiayaan KOMIDA, diambil terus daripada borang rasmi.
   Fail ini hanya mengira. Paparan ada dalam pembiayaan.js.
   Jika borang berubah, ubah angka di sini dan jalankan: node --test tests/ */
(function (root) {
  'use strict';

  var jenis = {
    berjamin: {
      nama: 'Pinjaman Berjamin',
      min: 1000, maks: 20000, langkah: 500, mula: 10000,
      tempoh: [12, 24, 36, 48, 60, 72, 84], tempohMula: 60,
      kadarSetahun: 0.0525,
      cajPeratus: 0.02, cajTetap: 10,
      borang: 'borang-pinjaman-berjamin.pdf',
      proses: '2 hingga 4 minggu',
      dokumen: [
        'Borang permohonan asal yang lengkap',
        'Salinan kad pengenalan anda',
        'Surat pengesahan jawatan MIDA',
        'Salinan kad pengenalan penjamin pertama',
        'Salinan kad pengenalan penjamin kedua',
        'Penyata gaji anda, satu bulan terkini',
        'Penyata gaji penjamin pertama, satu bulan terkini',
        'Penyata gaji penjamin kedua, satu bulan terkini'
      ]
    },
    segera: {
      nama: 'Pinjaman Segera',
      min: 500, maks: 5000, langkah: 100, mula: 3000,
      tempoh: [12, 24, 36], tempohMula: 24,
      kadarSetahun: 0,
      cajPeratus: 0.04, cajTetap: 0,
      borang: 'borang-pinjaman-segera.pdf',
      proses: '1 minggu',
      dokumen: [
        'Borang permohonan yang lengkap',
        'Salinan kad pengenalan anda',
        'Salinan kad pengenalan penjamin, jika ada',
        'Penyata gaji anda, satu bulan terkini',
        'Penyata gaji penjamin, satu bulan terkini, jika ada',
        'Penyata bank anda, satu bulan terkini'
      ]
    },
    pelajaran: {
      nama: 'Pinjaman Pelajaran',
      min: 500, maks: 3000, langkah: 100, mula: 2000,
      tempoh: [3, 6, 9, 12], tempohMula: 12,
      kadarSetahun: 0,
      cajPeratus: 0.02, cajTetap: 0,
      borang: 'borang-pinjaman-pelajaran.pdf',
      proses: '2 hingga 4 minggu',
      dokumen: [
        'Borang permohonan yang lengkap',
        'Salinan kad pengenalan anda',
        'Salinan kad pengenalan penjamin',
        'Penyata gaji anda, satu bulan terkini',
        'Penyata gaji penjamin, satu bulan terkini',
        'Salinan sijil kelahiran anak',
        'Surat tawaran belajar, kad pelajar atau dokumen berkaitan'
      ]
    },
    kecemasan: {
      nama: 'Pinjaman Kecemasan',
      min: 100, maks: 500, langkah: 50, mula: 500,
      tempoh: [1, 2, 3, 4, 5], tempohMula: 5,
      kadarSetahun: 0,
      cajPeratus: 0, cajTetap: 0,
      borang: 'borang-pinjaman-segera.pdf',
      proses: '',
      dokumen: [
        'Borang Pinjaman Segera yang lengkap (borang yang sama digunakan)',
        'Bukti kecemasan, contohnya sijil kematian atau laporan perubatan'
      ]
    }
  };

  function kira(kod, jumlah, bulan) {
    var j = jenis[kod];
    var untung = jumlah * j.kadarSetahun * (bulan / 12);
    return {
      bulanan: (jumlah + untung) / bulan,
      untung: untung,
      cajSekali: Math.round((jumlah * j.cajPeratus + j.cajTetap) * 100) / 100
    };
  }

  /* "RM4,500" -> 4500. Kosong atau bukan nombor -> null. */
  function nombor(teks) {
    var t = String(teks == null ? '' : teks).replace(/rm/i, '').replace(/[,\s]/g, '');
    return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
  }

  function semak(kod, d) {
    var hasil = [];
    var bulanan = kira(kod, d.jumlah, d.bulan).bulanan;
    var hampir = 0.005; /* setengah sen, supaya pembundaran tidak menggagalkan sempadan */

    function tambah(id, teks, nilai, lulus) {
      var kosong = nilai.some(function (n) { return n == null; });
      hasil.push({ id: id, teks: teks, status: kosong ? 'kosong' : (lulus() ? 'ya' : 'tidak') });
    }

    if (kod === 'berjamin' || kod === 'pelajaran') {
      tambah('ahli', 'Menjadi anggota sekurang-kurangnya 36 bulan', [d.ahli], function () { return d.ahli >= 36; });
    }
    if (kod !== 'kecemasan') {
      tambah('sjc', 'Mencarum dalam Skim Jimat Cermat sekurang-kurangnya 3 bulan', [d.sjc], function () { return d.sjc >= 3; });
    }
    if (kod === 'berjamin') {
      tambah('nisbah', 'Jumlah pinjaman tidak melebihi 5 kali gaji pokok', [d.gaji], function () { return d.jumlah <= d.gaji * 5; });
      tambah('sepertiga', 'Ansuran tidak melebihi satu pertiga gaji pokok', [d.gaji], function () { return bulanan <= d.gaji / 3 + hampir; });
      tambah('potongan', 'Semua potongan, termasuk ansuran ini, tidak melebihi 60% gaji pokok dan elaun tetap', [d.gaji, d.elaun, d.potongan], function () {
        return d.potongan + bulanan <= (d.gaji + d.elaun) * 0.6 + hampir;
      });
      tambah('penjamin', 'Dua penjamin yang juga anggota KOMIDA sekurang-kurangnya 36 bulan', [d.penjamin], function () { return d.penjamin >= 2; });
    }
    if (kod === 'pelajaran') {
      tambah('penjamin', 'Seorang penjamin yang juga anggota KOMIDA', [d.penjamin], function () { return d.penjamin >= 1; });
    }
    if (kod === 'segera') {
      var adaPenjamin = d.penjamin != null && d.penjamin >= 1;
      tambah('jaminan', 'Seorang penjamin, atau simpanan SJC yang menyamai jumlah pinjaman', [adaPenjamin ? 1 : d.simpanan], function () {
        return adaPenjamin || d.simpanan >= d.jumlah;
      });
    }
    return hasil;
  }

  /* Jumlah terbesar yang ansurannya tidak melebihi bajet sebulan. null jika bajet terlalu kecil. */
  function bajet(kod, sebulan, bulan) {
    var j = jenis[kod];
    var pokok = (sebulan + 0.005) * bulan / (1 + j.kadarSetahun * bulan / 12);
    if (pokok < j.min) return null;
    return Math.min(j.maks, j.min + Math.floor((pokok - j.min) / j.langkah) * j.langkah);
  }

  /* Nilai semasa dan had gaji bagi Pinjaman Berjamin, untuk dilukis sebagai tolok. */
  function had(kod, d) {
    if (kod !== 'berjamin' || d.gaji == null) return [];
    var b = kira(kod, d.jumlah, d.bulan).bulanan;
    var h = [
      { id: 'nisbah', teks: 'Jumlah pinjaman', nota: '5 kali gaji pokok', nilai: d.jumlah, had: d.gaji * 5 },
      { id: 'sepertiga', teks: 'Ansuran sebulan', nota: 'satu pertiga gaji pokok', nilai: b, had: d.gaji / 3 }
    ];
    if (d.elaun != null && d.potongan != null) {
      h.push({ id: 'potongan', teks: 'Semua potongan sebulan', nota: '60% gaji pokok dan elaun tetap', nilai: d.potongan + b, had: (d.gaji + d.elaun) * 0.6 });
    }
    return h;
  }

  var api = { jenis: jenis, kira: kira, semak: semak, nombor: nombor, bajet: bajet, had: had };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KOMIDA = api;
})(typeof window !== 'undefined' ? window : this);
