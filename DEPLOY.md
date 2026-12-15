# Panduan Deploy Produksi (Supabase Cloud + GitHub + Vercel)

## 1. Setup Database di Supabase Cloud
1. Buka dashboard proyek Anda di [supabase.com](https://supabase.com).
2. Masuk ke menu **SQL Editor** → **New query**.
3. Salin dan jalankan seluruh isi file `supabase/migrations/001_initial_schema.sql`.
   - Ini otomatis membuat seluruh tabel inti, *Exclusion Constraint* anti-overlap booking, *Partial Unique Index* anti-double Open Table, kebijakan **Row Level Security (RLS)**, dan mengaktifkan **Supabase Realtime**.
4. Jalankan isi file `supabase/seed.sql` untuk mengisi 10 meja biliar awal (`T01`–`T10`) dan 12 menu FnB.
5. Buka **Project Settings → API** dan salin:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public key` (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)

## 2. Push ke Repository GitHub
Jalankan perintah berikut di dalam folder `billiard-3d-pos`:
```bash
git init
git add .
git commit -m "feat: CUE3D Billiard 3D POS, FnB, Booking & KDS v1.0"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
git push -u origin main
```

## 3. Deploy ke Vercel
1. Login ke [vercel.com](https://vercel.com) → **Add New Project** → pilih repositori GitHub Anda.
2. Pada bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Klik **Deploy**. Setelah selesai, buka URL produksi Vercel Anda di Desktop POS, Tablet KDS, dan HP pelanggan!

## 4. Verifikasi Automated Test & Build Lokal
```bash
npm test
npm run build
```
