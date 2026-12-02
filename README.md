# Gym Log

Dashboard statis dengan visual Three.js dan grafik latihan. Versi GitHub Pages membaca snapshot Hevy yang sudah tertanam di halaman; tidak ada impor, login, atau sinkronisasi otomatis untuk versi publik. Jangan menambahkan riwayat baru ke snapshot publik tanpa izin.

Pilihan periode di Ikhtisar dan Progres mengatur seluruh dashboard. Grafik menunjukkan beban tertinggi (atau bantuan terendah) per sesi; kartu min/max mencakup semua set non-pemanasan dalam periode tersebut. Grafik mendukung sentuhan, keyboard, dan tampilan data per sesi.

Di Settings → Pages, pilih GitHub Actions sebagai sumber deployment. Workflow memeriksa JavaScript dan menerbitkan direktori `pages/` saat push ke `main`; workflow juga bisa dijalankan dari tab Actions.
