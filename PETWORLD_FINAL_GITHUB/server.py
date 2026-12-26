#!/usr/bin/env python3
"""
PetWorld Local Backend Server & SQLite RDBMS
- Zero external dependencies (Python stdlib: http.server + sqlite3)
- Serves static frontend at http://127.0.0.1:8000/
- Persists all PetWorld data in database/petworld.db (RDBMS)
- Endpoints:
    GET  /api/health  -> status server & jumlah baris per tabel
    GET  /api/state   -> baca seluruh state dari SQLite
    PUT  /api/state   -> simpan state ke SQLite secara atomik + catat audit_log
    POST /api/backup  -> buat file backup .db di folder database/
    POST /api/reset   -> reset database ke data awal seed.json
"""

from __future__ import annotations

import json
import mimetypes
import os
import shutil
import socket
import sqlite3
from datetime import datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent
DB_DIR = ROOT_DIR / "database"
DB_PATH = DB_DIR / "petworld.db"
SCHEMA_PATH = DB_DIR / "schema.sql"
SEED_PATH = DB_DIR / "seed.json"
HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", 8000))


def get_lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def log_audit(conn: sqlite3.Connection, action: str, detail: str = "") -> None:
    conn.execute(
        "INSERT INTO audit_log (event_time, action, detail) VALUES (?, ?, ?)",
        (datetime.now().strftime("%Y-%m-%d %H:%M:%S"), action, detail),
    )


def load_seed_json() -> dict:
    if not SEED_PATH.exists():
        return {
            "products": [],
            "adoptable": [],
            "groomingPackages": [],
            "suppliers": [],
            "purchaseOrders": [],
            "userPets": [],
            "accounts": [],
        }
    return json.loads(SEED_PATH.read_text(encoding="utf-8"))


def seed_database(conn: sqlite3.Connection, force: bool = False) -> None:
    seed = load_seed_json()
    if force:
        for table in [
            "item_pesanan",
            "pembayaran",
            "pesanan",
            "booking_grooming",
            "inspeksi_barang",
            "purchase_order",
            "hewan_pelanggan",
            "hewan",
            "produk",
            "layanan_grooming",
            "supplier",
            "pelanggan",
            "admin",
        ]:
            conn.execute(f"DELETE FROM {table}")

    # Only seed master tables when empty (preserves existing user data on restart)
    if conn.execute("SELECT COUNT(*) FROM pelanggan").fetchone()[0] == 0:
        for acc in seed.get("accounts", []):
            role = acc.get("role")
            if role == "customer":
                conn.execute(
                    "INSERT OR IGNORE INTO pelanggan (id_pelanggan, email, password, nama, alamat, no_telp) VALUES (?, ?, ?, ?, ?, ?)",
                    (acc["id"], acc["email"], acc["password"], acc["name"], acc.get("address", ""), acc.get("phone", "")),
                )
            elif role == "admin":
                conn.execute(
                    "INSERT OR IGNORE INTO admin (id_admin, email, password, nama_admin, jenis_kelamin, umur, no_telp) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (acc["id"], acc["email"], acc["password"], acc["name"], acc.get("gender", ""), acc.get("age", 0), acc.get("phone", "")),
                )

    if conn.execute("SELECT COUNT(*) FROM supplier").fetchone()[0] == 0:
        sup_accounts = {a.get("supplierId"): a for a in seed.get("accounts", []) if a.get("role") == "supplier"}
        for s in seed.get("suppliers", []):
            acc = sup_accounts.get(s["id"], {})
            conn.execute(
                "INSERT OR IGNORE INTO supplier (id_supplier, email, password, nama_supplier, kontak, no_telp, kategori) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (s["id"], acc.get("email"), acc.get("password"), s["name"], s.get("contact", ""), s.get("phone", ""), s.get("category", "")),
            )

    if conn.execute("SELECT COUNT(*) FROM produk").fetchone()[0] == 0:
        for p in seed.get("products", []):
            conn.execute(
                "INSERT OR IGNORE INTO produk (no_barang, nama_barang, jenis_barang, hewan, berat_barang, harga, stok_barang, deskripsi, gambar) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (p["sku"], p["name"], p["category"], p["animal"], p.get("weight", "-"), int(p["price"]), int(p["stock"]), p.get("desc", ""), p.get("image", "")),
            )

    if conn.execute("SELECT COUNT(*) FROM hewan").fetchone()[0] == 0:
        for h in seed.get("adoptable", []):
            conn.execute(
                "INSERT OR IGNORE INTO hewan (id_hewan, nama_hewan, jenis_hewan, usia_hewan, harga, status, gambar) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (h["id"], h["name"], h["species"], h.get("age", ""), int(h.get("fee", 0)), h.get("status", "Tersedia"), h.get("image", "")),
            )

    if conn.execute("SELECT COUNT(*) FROM layanan_grooming").fetchone()[0] == 0:
        for g in seed.get("groomingPackages", []):
            conn.execute(
                "INSERT OR IGNORE INTO layanan_grooming (id_layanan, jenis_layanan, durasi, deskripsi, harga) VALUES (?, ?, ?, ?, ?)",
                (g["id"], g["name"], g.get("duration", ""), json.dumps(g.get("items", []), ensure_ascii=False), int(g["price"])),
            )

    if conn.execute("SELECT COUNT(*) FROM hewan_pelanggan").fetchone()[0] == 0:
        for up in seed.get("userPets", []):
            conn.execute(
                "INSERT OR IGNORE INTO hewan_pelanggan (id_hewan, id_pelanggan, nama_hewan, jenis_hewan, usia_hewan, gambar) VALUES (?, ?, ?, ?, ?, ?)",
                (up["id"], "PLG-001", up["name"], up["species"], up.get("age", ""), up.get("image", "")),
            )

    if conn.execute("SELECT COUNT(*) FROM purchase_order").fetchone()[0] == 0:
        for po in seed.get("purchaseOrders", []):
            conn.execute(
                """INSERT OR IGNORE INTO purchase_order
                   (id_po, id_supplier, nama_supplier, no_barang, nama_produk, kategori, qty, order_date, supply_date, tracking_no, eta, received_date, status, inspection_status, inspection_note)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    po["id"], po["supplierId"], po["supplierName"], po["sku"], po["productName"],
                    po.get("category", ""), int(po["qty"]), po.get("orderDate", ""), po.get("supplyDate", ""),
                    po.get("trackingNo", ""), po.get("eta", ""), po.get("receivedDate"),
                    po.get("status", "Menunggu Konfirmasi Supplier"), po.get("inspectionStatus"), po.get("inspectionNote", ""),
                ),
            )

    log_audit(conn, "DB_RESET" if force else "DB_INIT", "Seed data siap digunakan.")


def init_db() -> None:
    DB_DIR.mkdir(parents=True, exist_ok=True)
    with get_conn() as conn:
        conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        seed_database(conn, force=False)
        conn.commit()


def read_state_from_db() -> dict:
    with get_conn() as conn:
        products = [
            {
                "sku": r["no_barang"],
                "name": r["nama_barang"],
                "category": r["jenis_barang"],
                "animal": r["hewan"],
                "weight": r["berat_barang"],
                "price": r["harga"],
                "stock": r["stok_barang"],
                "desc": r["deskripsi"],
                "image": r["gambar"],
            }
            for r in conn.execute("SELECT * FROM produk ORDER BY no_barang ASC")
        ]

        adoptable = [
            {
                "id": r["id_hewan"],
                "name": r["nama_hewan"],
                "species": r["jenis_hewan"],
                "age": r["usia_hewan"],
                "fee": r["harga"],
                "status": r["status"],
                "image": r["gambar"],
            }
            for r in conn.execute("SELECT * FROM hewan ORDER BY id_hewan ASC")
        ]

        user_pets = [
            {
                "id": r["id_hewan"],
                "name": r["nama_hewan"],
                "species": r["jenis_hewan"],
                "age": r["usia_hewan"],
                "image": r["gambar"],
            }
            for r in conn.execute("SELECT * FROM hewan_pelanggan ORDER BY id_hewan ASC")
        ]

        grooming_packages = [
            {
                "id": r["id_layanan"],
                "name": r["jenis_layanan"],
                "duration": r["durasi"],
                "items": json.loads(r["deskripsi"] or "[]"),
                "price": r["harga"],
            }
            for r in conn.execute("SELECT * FROM layanan_grooming ORDER BY id_layanan ASC")
        ]

        suppliers = [
            {
                "id": r["id_supplier"],
                "name": r["nama_supplier"],
                "contact": r["kontak"],
                "phone": r["no_telp"],
                "category": r["kategori"],
            }
            for r in conn.execute("SELECT * FROM supplier ORDER BY id_supplier ASC")
        ]

        orders = []
        for r in conn.execute("SELECT * FROM pesanan ORDER BY created_at DESC, id_pesanan DESC"):
            pay = conn.execute("SELECT * FROM pembayaran WHERE id_pesanan = ?", (r["id_pesanan"],)).fetchone()
            items = [
                {
                    "key": it["id_item"],
                    "type": it["item_type"],
                    "refId": it["ref_id"],
                    "title": it["title"],
                    "subtitle": it["subtitle"],
                    "price": it["harga_satuan"],
                    "qty": it["jumlah"],
                    "meta": json.loads(it["meta_json"] or "{}"),
                }
                for it in conn.execute("SELECT * FROM item_pesanan WHERE id_pesanan = ?", (r["id_pesanan"],))
            ]
            orders.append(
                {
                    "id": r["id_pesanan"],
                    "paymentId": pay["id_pembayaran"] if pay else "",
                    "date": r["tgl_pesan"],
                    "createdAt": r["created_at"],
                    "expiresAt": r["expires_at"],
                    "paidAt": r["paid_at"],
                    "customerName": r["nama_pemesan"],
                    "phone": r["no_telp"],
                    "customerAddress": r["alamat"],
                    "paymentType": pay["tipe_bayar"] if pay else "qris",
                    "paymentMethod": pay["metode_bayar"] if pay else "QRIS Otomatis",
                    "vaBank": pay["va_bank"] if pay else None,
                    "vaNumber": pay["va_number"] if pay else None,
                    "qrisPayload": pay["qris_payload"] if pay else None,
                    "paymentRef": pay["payment_ref"] if pay else "",
                    "proofName": pay["proof_name"] if pay else "",
                    "proofData": pay["proof_data"] if pay else "",
                    "verifiedBy": pay["verified_by"] if pay else "",
                    "items": items,
                    "total": r["total"],
                    "stockRestored": bool(r["stock_restored"]),
                    "status": r["status_pesanan"],
                }
            )

        grooming_bookings = [
            {
                "id": r["id_booking"],
                "orderId": r["id_pesanan"],
                "ownerName": r["nama_pemilik"],
                "petName": r["nama_hewan"],
                "species": r["jenis_hewan"],
                "packageName": r["nama_paket"],
                "date": r["tanggal"],
                "time": r["waktu"],
                "notes": r["catatan"],
                "status": r["status"],
            }
            for r in conn.execute("SELECT * FROM booking_grooming ORDER BY rowid DESC")
        ]

        purchase_orders = [
            {
                "id": r["id_po"],
                "supplierId": r["id_supplier"],
                "supplierName": r["nama_supplier"],
                "sku": r["no_barang"],
                "productName": r["nama_produk"],
                "category": r["kategori"],
                "qty": r["qty"],
                "orderDate": r["order_date"],
                "supplyDate": r["supply_date"],
                "trackingNo": r["tracking_no"],
                "eta": r["eta"],
                "receivedDate": r["received_date"],
                "status": r["status"],
                "inspectionStatus": r["inspection_status"],
                "inspectionNote": r["inspection_note"],
            }
            for r in conn.execute("SELECT * FROM purchase_order ORDER BY rowid DESC")
        ]

        inspections = [
            {
                "id": r["id_log"],
                "poId": r["id_po"],
                "sku": r["no_barang"],
                "productName": r["nama_produk"],
                "qty": r["qty"],
                "result": r["hasil"],
                "date": r["tanggal"],
                "note": r["catatan"],
            }
            for r in conn.execute("SELECT * FROM inspeksi_barang ORDER BY rowid DESC")
        ]

        return {
            "products": products,
            "adoptable": adoptable,
            "userPets": user_pets,
            "groomingPackages": grooming_packages,
            "suppliers": suppliers,
            "orders": orders,
            "groomingBookings": grooming_bookings,
            "purchaseOrders": purchase_orders,
            "inspections": inspections,
        }


def write_state_to_db(payload: dict) -> None:
    with get_conn() as conn:
        if "products" in payload:
            conn.execute("DELETE FROM produk")
            for p in payload["products"]:
                conn.execute(
                    "INSERT INTO produk (no_barang, nama_barang, jenis_barang, hewan, berat_barang, harga, stok_barang, deskripsi, gambar) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (p["sku"], p["name"], p["category"], p["animal"], p.get("weight", "-"), int(p["price"]), int(p["stock"]), p.get("desc", ""), p.get("image", "")),
                )

        if "adoptable" in payload:
            conn.execute("DELETE FROM hewan")
            for h in payload["adoptable"]:
                conn.execute(
                    "INSERT INTO hewan (id_hewan, nama_hewan, jenis_hewan, usia_hewan, harga, status, gambar) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (h["id"], h["name"], h["species"], h.get("age", ""), int(h.get("fee", 0)), h.get("status", "Tersedia"), h.get("image", "")),
                )

        if "userPets" in payload:
            conn.execute("DELETE FROM hewan_pelanggan")
            for up in payload["userPets"]:
                conn.execute(
                    "INSERT INTO hewan_pelanggan (id_hewan, id_pelanggan, nama_hewan, jenis_hewan, usia_hewan, gambar) VALUES (?, ?, ?, ?, ?, ?)",
                    (up["id"], "PLG-001", up["name"], up["species"], up.get("age", ""), up.get("image", "")),
                )

        if "groomingPackages" in payload:
            conn.execute("DELETE FROM layanan_grooming")
            for g in payload["groomingPackages"]:
                conn.execute(
                    "INSERT INTO layanan_grooming (id_layanan, jenis_layanan, durasi, deskripsi, harga) VALUES (?, ?, ?, ?, ?)",
                    (g["id"], g["name"], g.get("duration", ""), json.dumps(g.get("items", []), ensure_ascii=False), int(g["price"])),
                )

        if "orders" in payload:
            conn.execute("DELETE FROM item_pesanan")
            conn.execute("DELETE FROM pembayaran")
            conn.execute("DELETE FROM pesanan")
            for o in payload["orders"]:
                conn.execute(
                    """INSERT INTO pesanan
                       (id_pesanan, tgl_pesan, created_at, expires_at, paid_at, nama_pemesan, no_telp, alamat, total, status_pesanan, stock_restored)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        o["id"], o.get("date", ""), o.get("createdAt"), o.get("expiresAt"), o.get("paidAt"),
                        o.get("customerName", ""), o.get("phone", ""), o.get("customerAddress", ""),
                        int(o.get("total", 0)), o.get("status", "Menunggu Pembayaran"), 1 if o.get("stockRestored") else 0,
                    ),
                )
                pay_id = o.get("paymentId") or f"PAY-{o['id']}"
                conn.execute(
                    """INSERT INTO pembayaran
                       (id_pembayaran, id_pesanan, tipe_bayar, metode_bayar, va_bank, va_number, qris_payload, payment_ref, proof_name, proof_data, status_bayar, verified_by)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        pay_id, o["id"], o.get("paymentType", "qris"), o.get("paymentMethod", "QRIS Otomatis"),
                        o.get("vaBank"), o.get("vaNumber"), o.get("qrisPayload"),
                        o.get("paymentRef", ""), o.get("proofName", ""), o.get("proofData", ""),
                        o.get("status", "Menunggu Pembayaran"), o.get("verifiedBy", ""),
                    ),
                )
                for idx, it in enumerate(o.get("items", [])):
                    item_id = f"{o['id']}-{it.get('key', idx)}"
                    qty = int(it.get("qty", 1))
                    price = int(it.get("price", 0))
                    conn.execute(
                        """INSERT INTO item_pesanan
                           (id_item, id_pesanan, item_type, ref_id, title, subtitle, harga_satuan, jumlah, subtotal, meta_json)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            item_id, o["id"], it.get("type", "product"), it.get("refId", ""),
                            it.get("title", ""), it.get("subtitle", ""), price, qty, price * qty,
                            json.dumps(it.get("meta") or {}, ensure_ascii=False),
                        ),
                    )

        if "groomingBookings" in payload:
            conn.execute("DELETE FROM booking_grooming")
            for g in reversed(payload["groomingBookings"]):
                conn.execute(
                    """INSERT INTO booking_grooming
                       (id_booking, id_pesanan, nama_pemilik, nama_hewan, jenis_hewan, nama_paket, tanggal, waktu, catatan, status)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        g["id"], g.get("orderId"), g.get("ownerName", ""), g.get("petName", ""),
                        g.get("species", ""), g.get("packageName", ""), g.get("date", ""),
                        g.get("time", ""), g.get("notes", ""), g.get("status", "Menunggu"),
                    ),
                )

        if "purchaseOrders" in payload:
            conn.execute("DELETE FROM purchase_order")
            for po in reversed(payload["purchaseOrders"]):
                conn.execute(
                    """INSERT INTO purchase_order
                       (id_po, id_supplier, nama_supplier, no_barang, nama_produk, kategori, qty, order_date, supply_date, tracking_no, eta, received_date, status, inspection_status, inspection_note)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        po["id"], po["supplierId"], po["supplierName"], po["sku"], po["productName"],
                        po.get("category", ""), int(po["qty"]), po.get("orderDate", ""), po.get("supplyDate", ""),
                        po.get("trackingNo", ""), po.get("eta", ""), po.get("receivedDate"),
                        po.get("status", "Menunggu Konfirmasi Supplier"), po.get("inspectionStatus"), po.get("inspectionNote", ""),
                    ),
                )

        if "inspections" in payload:
            conn.execute("DELETE FROM inspeksi_barang")
            for ins in reversed(payload["inspections"]):
                conn.execute(
                    """INSERT INTO inspeksi_barang
                       (id_log, id_po, no_barang, nama_produk, qty, hasil, tanggal, catatan)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    (ins["id"], ins["poId"], ins["sku"], ins["productName"], int(ins["qty"]), ins["result"], ins["date"], ins.get("note", "")),
                )

        log_audit(conn, "STATE_SYNC", f"orders={len(payload.get('orders', []))}, products={len(payload.get('products', []))}")
        conn.commit()


class PetWorldHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def _send_json(self, code: int, data: dict) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw)

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/health":
            with get_conn() as conn:
                counts = {
                    t: conn.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
                    for t in ["produk", "hewan", "layanan_grooming", "pesanan", "booking_grooming", "supplier", "purchase_order", "inspeksi_barang", "audit_log"]
                }
            return self._send_json(HTTPStatus.OK, {"ok": True, "database": DB_PATH.name, "counts": counts})

        if path == "/api/state":
            return self._send_json(HTTPStatus.OK, {"ok": True, "state": read_state_from_db()})

        if path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/state":
            try:
                payload = self._read_json()
                write_state_to_db(payload)
                return self._send_json(HTTPStatus.OK, {"ok": True})
            except Exception as exc:
                return self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
        return self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Endpoint tidak ditemukan"})

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/backup":
            stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            backup_path = DB_DIR / f"backup_petworld_{stamp}.db"
            shutil.copy2(DB_PATH, backup_path)
            with get_conn() as conn:
                log_audit(conn, "DB_BACKUP", backup_path.name)
                conn.commit()
            return self._send_json(HTTPStatus.OK, {"ok": True, "backupFile": backup_path.name})

        if path == "/api/reset":
            with get_conn() as conn:
                seed_database(conn, force=True)
                conn.commit()
            return self._send_json(HTTPStatus.OK, {"ok": True, "state": read_state_from_db()})

        return self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Endpoint tidak ditemukan"})

    def log_message(self, fmt: str, *args) -> None:
        print(f"[PetWorld] {self.address_string()} - {fmt % args}")


if __name__ == "__main__":
    init_db()
    mimetypes.add_type("application/javascript", ".js")
    lan_ip = get_lan_ip()
    print("=" * 56)
    print("PetWorld Server + SQLite RDBMS aktif!")
    print(f"Database  : {DB_PATH}")
    print(f"Lokal     : http://127.0.0.1:{PORT}/")
    print(f"Satu WiFi : http://{lan_ip}:{PORT}/")
    print("Tekan Ctrl+C untuk menghentikan server.")
    print("=" * 56)
    ThreadingHTTPServer((HOST, PORT), PetWorldHandler).serve_forever()
