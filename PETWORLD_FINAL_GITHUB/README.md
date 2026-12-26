# PetWorld — Sistem Informasi Manajemen PetShop (Kelompok 6)

Aplikasi web frontend lengkap berbasis **HTML, CSS, dan Vanilla JavaScript** dengan penyimpanan lokal (`localStorage`).

## Struktur File
- `index.html` — Struktur halaman utama, navigasi 5 tab, drawer keranjang, modal pembayaran QRIS/VA, modal form, dan struk cetak.
- `styles.css` — Styling responsif, palet warna emerald/teal PetWorld, UI pembayaran & timer countdown, dan layout cetak `@media print`.
- `data.js` — Data awal (24 produk katalog `PRD-001` s.d. `PRD-024` untuk Kucing, Anjing, Hamster, Ular, dan Burung; 7 paket grooming; 25 hewan adopsi — 5 per jenis hewan; profil hewan contoh; supplier & PO; akun demo).
- `payment.js` — Generator payload QRIS dinamis (EMVCo + CRC-16), renderer QR Code offline, generator nomor Virtual Account multi-bank (BCA/Mandiri/BRI/BNI/Permata/BSI), dan utilitas countdown batas waktu 1 jam.
- `app.js` — Logika interaktif pencarian, filter kategori/hewan, urutkan harga/stok, keranjang terpadu, checkout QRIS otomatis & VA dengan batas waktu 1 jam (auto-kedaluwarsa & pengembalian stok), cetak struk, reservasi grooming, pengajuan adopsi, dan panel admin CRUD.

## Cara Menjalankan
### Cara 1 — Dengan Database SQLite (Direkomendasikan)
1. Pastikan **Python 3** sudah terpasang (tanpa perlu install library tambahan / XAMPP).
2. Double-click **`start_petworld.bat`**, atau jalankan di terminal:
   ```
   cd petworld
   python server.py
   ```
3. Buka **`http://petworld.localhost:8000/`** di browser (alternatif: `http://127.0.0.1:8000/`).
4. Semua data otomatis tersimpan permanen di **`database/petworld.db`** (RDBMS SQLite sesuai skema `database/schema.sql`), lengkap dengan endpoint `/api/health`, `/api/state`, `/api/backup`, dan `/api/reset`.

### Cara 2 — Mode Statis (`localStorage` saja)
Buka `index.html` langsung di browser atau via Live Server. Jika `server.py` tidak dijalankan, aplikasi tetap berjalan normal memakai `localStorage` sebagai fallback.

## Akun Demo (3 Aktor UML)
- **Pelanggan**: `pelanggan@petworld.id` / `123456`
- **Admin**: `admin@petworld.id` / `admin123`
- **Supplier**: `supplier@petworld.id` / `supplier123`

Semua perubahan stok, transaksi, pembayaran (QRIS/VA & bukti bayar), booking grooming, pengajuan adopsi, data master, PO supplier, log inspeksi kelayakan barang, dan data hewan tersimpan otomatis di browser menggunakan `localStorage`.
