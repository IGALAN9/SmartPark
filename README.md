# SmartPark — Demo Interaktif

Demo pengelolaan dan booking parkir menggunakan **Next.js, React, TypeScript, dan Tailwind CSS**. Tidak memerlukan backend Express, database, akun, atau password.

## Jalankan lokal

Gunakan Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000, pilih **Demo Admin** atau **Demo User**, lalu klik **Paham** pada Notice untuk memulai sesi. Tidak perlu `.env` atau menjalankan seeder.

```bash
npm run build
npm start
```

## Cara kerja demo

- Template data awal berada di [`src/data/demo.json`](src/data/demo.json), terpisah dari komponen: 2 mall, 3 lantai, dan 36 slot dengan contoh status Available, Booked, dan Occupied.
- Saat demo dimulai, template disalin ke `localStorage` menggunakan key `smartpark:browser-demo:v1`. Template asli tidak ikut berubah.
- Notice ditampilkan sebelum sesi dimulai. Waktu 20 menit baru dihitung setelah pengunjung menekan **Paham**; menutup Notice tidak membuat sesi.
- Tampilan **Admin** bisa menambah/menghapus mall, lantai, slot, mengubah status, serta melihat laporan. Tampilan **Pengguna** bisa booking dan membatalkan satu slot dalam satu waktu.
- Ganti peran melalui banner. Kedua tampilan menggunakan data sesi yang sama tanpa akun sungguhan.
- Sesi berlaku 20 menit sejak dimulai. Refresh, navigasi, dan pergantian peran tidak memperpanjang durasi. Tab dengan origin/browser profile yang sama berbagi demo; pengunjung/perangkat lain memiliki salinan sendiri.
- Saat waktu habis, perubahan tidak dapat dilanjutkan. Data sementara dihapus saat aplikasi aktif, atau saat dibuka kembali jika browser sempat ditutup. Tombol **Akhiri Demo** menghapusnya lebih awal. Demo baru menyalin template bersih lagi.
- Jika penyimpanan browser diblokir/penuh, aplikasi menampilkan peringatan dan menggunakan memori sementara; perubahan mungkin hilang saat refresh.
- Ini **simulasi**, bukan booking nyata, sistem autentikasi, atau tempat menyimpan data pribadi. Data dan batas waktu browser dapat dimodifikasi melalui developer tools. Jangan masukkan informasi sensitif ke JSON.

Untuk mengubah data contoh, edit JSON lalu build/deploy ulang. Struktur halaman menggunakan App Router standar di `src/app`; komponen tampilan tetap berada di `src/Frontend/components`. Logika perubahan dan penyimpanan demo berada di `src/lib/demo.ts` dan `src/lib/demo-store.ts`.

## Deploy ke Vercel

1. Import repository ke Vercel.
2. Gunakan **Framework Preset: Next.js** dan **Root Directory: root repository**.
3. Build command: `npm run build`. Output directory biarkan default Next.js.
4. Tidak perlu `MONGODB_URI`, koneksi database, custom server, atau environment variable lainnya. Hapus kredensial lama dari pengaturan Vercel jika tidak digunakan lagi.

Data lama di MongoDB **tidak dihapus oleh migrasi ini**; aplikasi hanya berhenti menggunakannya. File `.env` lokal tidak diperlukan dan tidak perlu di-upload.

## Pengujian

```bash
npm run test:demo
npm run lint
npm run build
```

Pengujian otomatis memakai storage dan clock sementara, tanpa koneksi database. Cakupannya mencakup data JSON, operasi dashboard, booking, pergantian peran, refresh, sinkronisasi penyimpanan, reset 20 menit, dan storage yang tidak tersedia.

Pengujian browser opsional (setelah `npm run build`):

```bash
npx playwright install chromium
npm run test:e2e
```

Playwright menjalankan server produksi lokal pada port 3178 dan menutupnya setelah pengujian. Untuk memakai browser Edge yang sudah terpasang, set environment variable `PLAYWRIGHT_CHANNEL=msedge`. Hasil pengujian browser tidak dimasukkan ke Git.

Dokumentasi arsitektur database lama disimpan sebagai [arsip](docs/legacy-architecture.md), bukan petunjuk implementasi aktif.
