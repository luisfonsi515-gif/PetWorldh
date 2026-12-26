-- =========================================================
-- PetWorld RDBMS Schema (SQLite / kompatibel konsep SQL)
-- Selaras dengan Class Diagram (Gambar 11) & Deployment Diagram (Gambar 12)
-- =========================================================

PRAGMA foreign_keys = ON;

-- 1. Aktor: Pelanggan
CREATE TABLE IF NOT EXISTS pelanggan (
  id_pelanggan TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  nama TEXT NOT NULL,
  alamat TEXT DEFAULT '',
  no_telp TEXT DEFAULT ''
);

-- 2. Aktor: Admin
CREATE TABLE IF NOT EXISTS admin (
  id_admin TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  nama_admin TEXT NOT NULL,
  jenis_kelamin TEXT DEFAULT '',
  umur INTEGER DEFAULT 0,
  no_telp TEXT DEFAULT ''
);

-- 3. Aktor: Supplier
CREATE TABLE IF NOT EXISTS supplier (
  id_supplier TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  password TEXT,
  nama_supplier TEXT NOT NULL,
  kontak TEXT DEFAULT '',
  no_telp TEXT DEFAULT '',
  kategori TEXT DEFAULT ''
);

-- 4. Master Produk (Class Produk)
CREATE TABLE IF NOT EXISTS produk (
  no_barang TEXT PRIMARY KEY,
  nama_barang TEXT NOT NULL,
  jenis_barang TEXT NOT NULL,
  hewan TEXT NOT NULL,
  berat_barang TEXT DEFAULT '-',
  harga INTEGER NOT NULL DEFAULT 0,
  stok_barang INTEGER NOT NULL DEFAULT 0,
  deskripsi TEXT DEFAULT '',
  gambar TEXT DEFAULT ''
);

-- 5. Master Hewan Katalog (Class Hewan - untuk pemesanan UC-01)
CREATE TABLE IF NOT EXISTS hewan (
  id_hewan TEXT PRIMARY KEY,
  nama_hewan TEXT NOT NULL,
  jenis_hewan TEXT NOT NULL,
  usia_hewan TEXT DEFAULT '',
  harga INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Tersedia',
  gambar TEXT DEFAULT ''
);

-- 6. Profil Hewan Peliharaan Pelanggan (Class Hewan + Relasi Pelanggan 1..0..*)
CREATE TABLE IF NOT EXISTS hewan_pelanggan (
  id_hewan TEXT PRIMARY KEY,
  id_pelanggan TEXT,
  nama_hewan TEXT NOT NULL,
  jenis_hewan TEXT NOT NULL,
  usia_hewan TEXT DEFAULT '',
  gambar TEXT DEFAULT ''
);

-- 7. Master Layanan Grooming (Class LayananGrooming)
CREATE TABLE IF NOT EXISTS layanan_grooming (
  id_layanan TEXT PRIMARY KEY,
  jenis_layanan TEXT NOT NULL,
  durasi TEXT DEFAULT '',
  deskripsi TEXT DEFAULT '[]',
  harga INTEGER NOT NULL DEFAULT 0
);

-- 8. Pesanan (Class Pesanan)
CREATE TABLE IF NOT EXISTS pesanan (
  id_pesanan TEXT PRIMARY KEY,
  tgl_pesan TEXT NOT NULL,
  created_at INTEGER,
  expires_at INTEGER,
  paid_at INTEGER,
  nama_pemesan TEXT NOT NULL,
  no_telp TEXT NOT NULL,
  alamat TEXT DEFAULT '',
  total INTEGER NOT NULL DEFAULT 0,
  status_pesanan TEXT NOT NULL,
  stock_restored INTEGER NOT NULL DEFAULT 0
);

-- 9. Item Pesanan (Class ItemPesanan, relasi Pesanan 1..1..*)
CREATE TABLE IF NOT EXISTS item_pesanan (
  id_item TEXT PRIMARY KEY,
  id_pesanan TEXT NOT NULL,
  item_type TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  harga_satuan INTEGER NOT NULL DEFAULT 0,
  jumlah INTEGER NOT NULL DEFAULT 1,
  subtotal INTEGER NOT NULL DEFAULT 0,
  meta_json TEXT DEFAULT '{}',
  FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE
);

-- 10. Pembayaran (Class Pembayaran, relasi Pesanan 1..1)
CREATE TABLE IF NOT EXISTS pembayaran (
  id_pembayaran TEXT PRIMARY KEY,
  id_pesanan TEXT UNIQUE NOT NULL,
  tipe_bayar TEXT NOT NULL,
  metode_bayar TEXT NOT NULL,
  va_bank TEXT,
  va_number TEXT,
  qris_payload TEXT,
  payment_ref TEXT DEFAULT '',
  proof_name TEXT DEFAULT '',
  proof_data TEXT DEFAULT '',
  status_bayar TEXT NOT NULL,
  verified_by TEXT DEFAULT '',
  FOREIGN KEY (id_pesanan) REFERENCES pesanan(id_pesanan) ON DELETE CASCADE
);

-- 11. Booking Jadwal Grooming (UC-02 / FR-02)
CREATE TABLE IF NOT EXISTS booking_grooming (
  id_booking TEXT PRIMARY KEY,
  id_pesanan TEXT,
  nama_pemilik TEXT NOT NULL,
  nama_hewan TEXT NOT NULL,
  jenis_hewan TEXT NOT NULL,
  nama_paket TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  waktu TEXT NOT NULL,
  catatan TEXT DEFAULT '',
  status TEXT NOT NULL
);

-- 12. Purchase Order Supplier (UC-06 / SD-06)
CREATE TABLE IF NOT EXISTS purchase_order (
  id_po TEXT PRIMARY KEY,
  id_supplier TEXT NOT NULL,
  nama_supplier TEXT NOT NULL,
  no_barang TEXT NOT NULL,
  nama_produk TEXT NOT NULL,
  kategori TEXT DEFAULT '',
  qty INTEGER NOT NULL DEFAULT 0,
  order_date TEXT DEFAULT '',
  supply_date TEXT DEFAULT '',
  tracking_no TEXT DEFAULT '',
  eta TEXT DEFAULT '',
  received_date TEXT,
  status TEXT NOT NULL,
  inspection_status TEXT,
  inspection_note TEXT DEFAULT ''
);

-- 13. Inspeksi Kelayakan Barang (UC-07 / SD-07)
CREATE TABLE IF NOT EXISTS inspeksi_barang (
  id_log TEXT PRIMARY KEY,
  id_po TEXT NOT NULL,
  no_barang TEXT NOT NULL,
  nama_produk TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 0,
  hasil TEXT NOT NULL,
  tanggal TEXT NOT NULL,
  catatan TEXT DEFAULT ''
);

-- 14. Audit Log (NFR-04 / Deployment Diagram)
CREATE TABLE IF NOT EXISTS audit_log (
  id_audit INTEGER PRIMARY KEY AUTOINCREMENT,
  event_time TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT DEFAULT ''
);
