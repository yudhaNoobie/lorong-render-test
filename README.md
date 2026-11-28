# Tes render GitHub Actions — "1 trik lorong sempit"

Tes klaim postingan Threads @elbiilll (27 Nov 2026): "rendering di VM Muse ❌,
rendering di GitHub ✅". Repo yang dia tunjukin (lb1827/3d-rendering) 404,
jadi setup-nya tidak bisa ditiru — proyek ini membangun ulang idenya untuk
pipeline kita sendiri (Bang Motion + Three.js, bukan Blender): frame dipecah
ke 6 job GitHub Actions yang jalan paralel, lalu di-stitch jadi MP4.

## Video tes (tema baru)

"Lorong sempit" — belum pernah dibuat (yang sudah ada: kamar kecil, jati,
kamar mandi, partisi, lantai). Satu lorong low-poly 3D, kamera push-in
kontinu, 6 detik, 9:16, tanpa dialog/VO, teks pill lower-third.

Timeline (mini, sesuai workflow 5 langkah — dikurasi sebelum produksi):
- 0–2 dtk — Hook: "Lorong sempit / terasa pendek?" + "Satu trik ini bikin beda."
- 2–4,5 dtk — Tip: "Cermin di ujung lorong" + "Pantulannya bikin lorong terasa 2x panjang." (cermin menyala)
  - 4,5–6 dtk — CTA: "SIMPAN VIDEO INI" + "Follow KaInspira Studio"

    ## Smoke test lokal (28 Nov, sebelum push)

    - `npm install` OK (38 dtk, Chrome dari cache).
    - 10 frame pertama render bersih, ~10 dtk/frame di VM ini, tanpa ghosting.
      Frame hook (t=1 dtk), tip (t=3 dtk), CTA (t=5 dtk) dicek visual: teks
      benar, cermin menyala, tidak ada artefak.
  - Dua perbaikan dari smoke test: exporter `networkidle0` → `domcontentloaded`
    (python http.server keep-alive bikin networkidle0 tidak pernah tercapai);
    glow cermin 0,32 → 0,18 supaya tekstur cermin tetap kelihatan.
- `run-full.sh` = render lokal penuh 180 frame + stitch (kontrol).
  Hasil 28 Nov 10:05: **180 frame selesai 34,9 menit (~11,6 dtk/frame)**,
  `lorong-sempit-local.mp4` 6,0 dtk 1080×1920 2,0 MB — frame hook/tip/CTA
  dicek dari MP4 final, semua bersih. Patokan buat GitHub: 6 job paralel
  × 30 frame ≈ 6 menit render + ~3 menit setup → **~9 menit total** vs 35 menit serial.

  ## Cara jalan (GitHub)

  Repo: https://github.com/yudhaNoobie/lorong-render-test (public).

  Isi repo (dibuat lewat web UI GitHub — semua file teks):
  `index.html`, `export-frames.mjs`, `package.json`, `.github/workflows/render.yml`,
  `README.md`, `.gitignore`, `vendor/fonts/fonts.css`.
  Folder `vendor/` (Three.js, GSAP, font woff2) TIDAK ada di repo — workflow
  mengunduhnya dulu sebelum render (langkah "Fetch vendor libs").

  1. Buka tab **Actions** → **"Render lorong sempit (test)"** → **Run workflow**.
  2. Tunggu: 6 job render paralel (masing-masing 30 frame), lalu 1 job stitch.
  3. Download hasilnya dari job `stitch`: artifact **`lorong-sempit-test-mp4`**.

Perkiraan biaya: ~25–40 menit Actions per run. Perbandingan: render
kamar-kecil 3D (720 frame) di VM ini butuh 113,9 menit serial; di sini
180 frame dibagi 6 job — yang diuji adalah waktu tunggu (wall-clock),
bukan total menit.

## Cara jalan (lokal, smoke test)

```bash
cd gh-render-test
npm install
python3 -m http.server 5178 --directory . &
URL="http://127.0.0.1:5178/index.html?clean=1" FPS=30 OUT=frames START=0 END=10 node export-frames.mjs
ffmpeg -y -framerate 30 -i frames/f%05d.png -c:v libx264 -pix_fmt yuv420p -crf 18 -an out.mp4
```

## File

- `index.html` — scene lorong + timeline GSAP (API `window.OPENER` sama seperti kamar-kecil-3d)
- `export-frames.mjs` — exporter Puppeteer, render per frame-range (`START`/`END`); flag `--disable-gpu` (perbaikan ghosting) + `--disable-dev-shm-usage` (runner GitHub)
- `package.json` — `puppeteer ^25.18.1`
- `.github/workflows/render.yml` — matrix 6 job + stitch ffmpeg
- `vendor/` — Three.js + GSAP + font (lokal, tanpa CDN — runner tidak butuh internet untuk lib)

## Catatan

- Kalau hasil tes ini bagus (video bersih + jauh lebih cepat), workflow yang
  sama bisa dipakai untuk video-video berikutnya (kamar mandi, dapur sempit)
  dengan mengganti `index.html` + angka `FRAMES`/`CHUNK`.
- Kalau hasilnya jelek (frame rusak / gagal), tetap berguna: berarti klaim
  postingan itu tidak langsung berlaku untuk pipeline kita.
