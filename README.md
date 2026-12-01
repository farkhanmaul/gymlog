# Gym Log

Dashboard latihan dengan riwayat Hevy, program V-Taper Hybrid, dan target 2030.

Jalankan `node scripts/build.mjs` dari root untuk menghasilkan Worker di `dist/server/index.js`. Perintah build memakai snapshot kosong. Data latihan produksi dimuat dari penyimpanan privat oleh proses sinkronisasi.

Worker saat ini mengandalkan autentikasi ChatGPT Sites dan binding `BUCKET`. Untuk hosting eksternal, konfigurasi autentikasi dashboard, otorisasi endpoint sinkronisasi, dan penyimpanan sebelum memublikasikan Worker.
