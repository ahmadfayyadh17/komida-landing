# KOMIDA Landing Page

Laman rasmi **Koperasi MIDA Kuala Lumpur Berhad (KOMIDA)**.

**Live:**
- Primary: https://komida.com.my/
- Fallback: https://ahmadfayyadh17.github.io/komida-landing/

## Pages
- `index.html`: laman utama
- `manfaat.html`: manfaat kebajikan dan cara menuntut
- `jadi-anggota.html`: cara menjadi anggota, bayaran dan borang
- `takaful.html`: takaful
- `sjc.html`: Skim Jimat Cermat
- `pinjaman.html`: pembiayaan, kalkulator dan senarai dokumen
- `borang.html`: muat turun borang
- `bazar.html`: Bazar KOMIDA
- `berita.html`: berita dan pengumuman
- `alp.html`: Lembaga Pengarah

## Shared files
- `assets/css/komida.css`: gaya semua laman
- `assets/js/pembiayaan-kira.js`: had, caj dan syarat pembiayaan. Ubah di sini jika borang berubah.
- `assets/js/kira.js`: kiraan simpanan, ansuran takaful, ansuran bazar dan bayaran menyertai. Ubah di sini jika borang berubah.
- `assets/js/alat.js`: paparan semua kalkulator. `assets/js/rajah.js`: tab dan rajah interaktif.
- `assets/js/hidup.js`: gambar pembukaan yang hidup di laman utama (lilin, belon, cahaya).
- `assets/js/kaca.js`: kaca cecair pada bar pintasan, butang gambar dan butang henti di laman utama. Pembiasan hanya dalam Chrome dan Edge pada skrin lebar.
- Jarak mengikut gandaan 4 dan 8 px. Saiz teks: 14, 16, 18, 20, 24, 32, 40, 48, 64 dan 80 px sahaja.
- `assets/ikon.svg`: semua ikon.
- Kepala dan kaki laman ditulis dalam setiap fail HTML. Ubah pada semua laman jika menunya berubah.

Run the checks with `node --test tests/*.test.js`.

Static site — no build step. Open `index.html` in any browser to preview.

## Deploy (GitHub Pages)
Push all files in this folder to the repo root of `komida-landing` (branch `main`, source `/root`).
The `CNAME` file pins the site to `komida.com.my` — see `DEPLOY-DNS.md` for DNS details.

---
*Dari Ahli, Untuk Ahli, Demi Kemajuan.*
