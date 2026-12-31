/* Kiraan simpanan, takaful, bazar dan bayaran menyertai, mengikut borang rasmi KOMIDA.
   Fail ini hanya mengira. Paparan ada dalam alat.js. Ujian: node --test tests/*.test.js */
(function (root) {
  'use strict';
  var api = {
    simpanan: function (sebulan, tahun) { return sebulan * 12 * tahun; },
    bulanSasaran: function (sebulan, sasaran) { return Math.ceil(sasaran / sebulan); },

    /* Borang Pembayaran Skim Insurans: RM2 bagi setiap RM100 atau sebahagiannya. */
    takaful: function (rm, bulan) {
      var caj = Math.ceil(rm / 100) * 2;
      return { caj: caj, jumlah: rm + caj, bulanan: (rm + caj) / bulan };
    },

    /* Borang Kuning Bazar: RM1 bagi setiap RM20 atau sebahagiannya sehingga 10 bulan, 6% setahun jika lebih. */
    bazar: function (rm, bulan) {
      var caj = bulan <= 10 ? Math.ceil(rm / 20) : rm * 0.06 * bulan / 12;
      return { caj: caj, jumlah: rm + caj, bulanan: (rm + caj) / bulan, penjamin: rm >= 1000 };
    },
    tempohBazar: function (rm) {
      if (rm <= 30) return [1];
      var maks = rm <= 50 ? 3 : rm <= 100 ? 6 : rm <= 500 ? 12 : rm <= 1000 ? 24 : 36;
      return [3, 6, 10, 12, 24, 36].filter(function (b) { return b <= maks; });
    },

    sertai: function (sebulan) { return 5 + 100 + sebulan; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KIRA = api;
})(typeof window !== 'undefined' ? window : this);
