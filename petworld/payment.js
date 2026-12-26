/* =========================================================
 * PetWorld Payment Module
 * - Dynamic EMVCo QRIS payload generator (with CRC-16/CCITT)
 * - Pure JS offline QR Code renderer (ISO/IEC 18004, EC Level M, V1-V15)
 * - Virtual Account (VA) generator & bank payment guides
 * - 1-hour payment countdown helpers & gateway config hook
 * ========================================================= */

const PAYMENT_CONFIG = {
  // Batas waktu pembayaran: 1 jam (dalam milidetik)
  EXPIRY_MS: 60 * 60 * 1000,
  // Mode simulasi otomatis untuk demo frontend (localStorage).
  // Ubah ke false dan isi endpoint backend jika sudah terhubung ke Midtrans/Xendit/Tripay.
  DEMO_MODE: true,
  POLL_INTERVAL_MS: 4000,
  MERCHANT_NAME: "PETWORLD PETSHOP",
  MERCHANT_CITY: "JAKARTA",
  POSTAL_CODE: "12190",
  NMID: "ID1020260006001",
  MCC: "5995"
};

const VA_BANKS = [
  {
    code: "BCA",
    name: "BCA Virtual Account",
    shortName: "BCA",
    prefix: "88081",
    digits: 16,
    color: "#005baa",
    bg: "#eaf3fc",
    steps: {
      mbanking: [
        "Buka aplikasi myBCA atau BCA mobile, lalu pilih menu m-BCA.",
        "Masuk ke m-Transfer > BCA Virtual Account.",
        "Masukkan Nomor Virtual Account yang tertera di atas.",
        "Periksa nama merchant (PetWorld) dan nominal tagihan sudah sesuai.",
        "Masukkan PIN m-BCA untuk menyelesaikan pembayaran. Status akan terverifikasi otomatis."
      ],
      atm: [
        "Masukkan kartu ATM BCA dan PIN Anda.",
        "Pilih Transaksi Lainnya > Transfer > ke Rek BCA Virtual Account.",
        "Masukkan Nomor Virtual Account PetWorld.",
        "Konfirmasi detail tagihan dan pilih Ya untuk membayar.",
        "Simpan struk sebagai bukti transaksi."
      ],
      ibanking: [
        "Login ke KlikBCA Individual (klikbca.com).",
        "Pilih Transfer Dana > Transfer ke BCA Virtual Account.",
        "Masukkan Nomor Virtual Account dan klik Lanjutkan.",
        "Masukkan respon KeyBCA Appli 1 dan klik Kirim."
      ]
    }
  },
  {
    code: "MANDIRI",
    name: "Mandiri Virtual Account",
    shortName: "Mandiri",
    prefix: "89022",
    digits: 16,
    color: "#003d79",
    bg: "#edf2f8",
    steps: {
      mbanking: [
        "Buka aplikasi Livin' by Mandiri.",
        "Pilih menu Bayar > Cari penyedia jasa atau masukkan kode perusahaan 89022.",
        "Masukkan Nomor Virtual Account PetWorld.",
        "Periksa nominal tagihan dan tekan Lanjut Bayar.",
        "Masukkan PIN Livin' untuk konfirmasi. Status akan terverifikasi otomatis."
      ],
      atm: [
        "Masukkan kartu ATM Mandiri dan PIN.",
        "Pilih Bayar/Beli > Lainnya > Lainnya > Multi Payment.",
        "Masukkan kode perusahaan 89022 lalu Benar.",
        "Masukkan Nomor Virtual Account dan konfirmasi nominal tagihan.",
        "Tekan Ya untuk menyelesaikan pembayaran."
      ],
      ibanking: [
        "Login ke Mandiri Internet Banking.",
        "Pilih menu Bayar > Multi Payment.",
        "Pilih rekening sumber dan penyedia jasa PetWorld (89022).",
        "Masukkan Nomor Virtual Account lalu konfirmasi dengan token."
      ]
    }
  },
  {
    code: "BRI",
    name: "BRI Virtual Account (BRIVA)",
    shortName: "BRI",
    prefix: "26215",
    digits: 16,
    color: "#00529c",
    bg: "#e9f2fb",
    steps: {
      mbanking: [
        "Buka aplikasi BRImo dan login.",
        "Pilih menu BRIVA > Pembayaran Baru.",
        "Masukkan Nomor BRIVA yang tertera di atas.",
        "Pastikan nama penerima PetWorld dan total pembayaran sesuai.",
        "Masukkan PIN BRImo untuk menyelesaikan transaksi."
      ],
      atm: [
        "Masukkan kartu ATM BRI dan PIN.",
        "Pilih Transaksi Lain > Pembayaran > Lainnya > BRIVA.",
        "Masukkan Nomor Virtual Account BRIVA.",
        "Konfirmasi detail transaksi lalu pilih Ya."
      ],
      ibanking: [
        "Login ke Internet Banking BRI.",
        "Pilih Pembayaran > BRIVA.",
        "Masukkan Nomor BRIVA dan password/mToken Anda.",
        "Klik Kirim untuk menyelesaikan pembayaran."
      ]
    }
  },
  {
    code: "BNI",
    name: "BNI Virtual Account",
    shortName: "BNI",
    prefix: "82770",
    digits: 16,
    color: "#e65100",
    bg: "#fff3e6",
    steps: {
      mbanking: [
        "Buka aplikasi wondr by BNI atau BNI Mobile Banking.",
        "Pilih Transfer > Virtual Account Billing.",
        "Masukkan Nomor Virtual Account PetWorld pada tab Input Baru.",
        "Pastikan nama dan nominal sesuai, lalu masukkan password transaksi.",
        "Status pembayaran akan terverifikasi otomatis."
      ],
      atm: [
        "Masukkan kartu ATM BNI dan PIN.",
        "Pilih Menu Lain > Transfer > Rekening Tabungan > ke Rekening BNI.",
        "Masukkan Nomor Virtual Account PetWorld.",
        "Pastikan nominal tepat dan pilih Ya untuk membayar."
      ],
      ibanking: [
        "Login ke BNI Internet Banking.",
        "Pilih Transaksi > Virtual Account Billing.",
        "Masukkan Nomor Virtual Account dan konfirmasi dengan BNI e-Secure."
      ]
    }
  },
  {
    code: "PERMATA",
    name: "Permata Virtual Account",
    shortName: "Permata",
    prefix: "85280",
    digits: 16,
    color: "#1b7a3d",
    bg: "#eaf7ef",
    steps: {
      mbanking: [
        "Buka aplikasi PermataMobile X.",
        "Pilih Bayar Tagihan > Virtual Account.",
        "Masukkan Nomor Virtual Account PetWorld.",
        "Periksa detail tagihan lalu konfirmasi dengan PIN/biometrik."
      ],
      atm: [
        "Masukkan kartu ATM Permata/Jaringan Prima dan PIN.",
        "Pilih Transaksi Lainnya > Pembayaran > Pembayaran Lainnya > Virtual Account.",
        "Masukkan Nomor Virtual Account dan selesaikan transaksi."
      ],
      ibanking: [
        "Login ke PermataNet.",
        "Pilih Pembayaran Tagihan > Virtual Account.",
        "Masukkan Nomor Virtual Account dan konfirmasi dengan kode OTP."
      ]
    }
  },
  {
    code: "BSI",
    name: "BSI Virtual Account",
    shortName: "BSI",
    prefix: "90012",
    digits: 16,
    color: "#00897b",
    bg: "#e6f6f4",
    steps: {
      mbanking: [
        "Buka aplikasi BYOND by BSI / BSI Mobile.",
        "Pilih menu Bayar > e-Commerce / Virtual Account.",
        "Masukkan Nomor Virtual Account PetWorld.",
        "Cek detail tagihan dan masukkan PIN untuk membayar."
      ],
      atm: [
        "Masukkan kartu ATM BSI dan PIN.",
        "Pilih Menu Utama > Pembayaran/Pembelian > Akademik/e-Commerce.",
        "Masukkan Nomor Virtual Account PetWorld dan konfirmasi."
      ],
      ibanking: [
        "Login ke BSI Net Banking.",
        "Pilih Pembayaran > Virtual Account.",
        "Masukkan Nomor Virtual Account dan verifikasi dengan token."
      ]
    }
  }
];

function getVaBank(code) {
  return VA_BANKS.find((b) => b.code === code) || VA_BANKS[0];
}

function generateVaNumber(bankCode, invoiceId, phone) {
  const bank = getVaBank(bankCode);
  const invDigits = String(invoiceId || "").replace(/\D/g, "").slice(-4).padStart(4, "0");
  const phoneDigits = String(phone || "").replace(/\D/g, "").slice(-7);
  const seed = (phoneDigits + invDigits + "4289153").slice(0, bank.digits - bank.prefix.length);
  return `${bank.prefix}${seed}`.slice(0, bank.digits);
}

function formatVaDisplay(vaNumber) {
  const clean = String(vaNumber || "").replace(/\s+/g, "");
  return clean.replace(/(.{4})/g, "$1 ").trim();
}

function emvTag(id, value) {
  const str = String(value);
  const len = String(str.length).padStart(2, "0");
  return `${id}${len}${str}`;
}

function crc16Ccitt(text) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function buildQrisPayload({ amount, invoiceId }) {
  const amt = Math.max(0, Math.round(Number(amount) || 0));
  const merchantName = PAYMENT_CONFIG.MERCHANT_NAME.slice(0, 25);
  const merchantCity = PAYMENT_CONFIG.MERCHANT_CITY.slice(0, 15);
  const ref = String(invoiceId || "INV-PW-001").replace(/[^A-Za-z0-9-]/g, "").slice(0, 25);

  const merchantAccount =
    emvTag("00", "ID.CO.QRIS.WWW") +
    emvTag("01", PAYMENT_CONFIG.NMID) +
    emvTag("02", "ID20260006001") +
    emvTag("03", "UMI");

  const nationalAccount =
    emvTag("00", "ID.CO.QRIS.WWW") +
    emvTag("02", PAYMENT_CONFIG.NMID) +
    emvTag("03", "UMI");

  const additionalData =
    emvTag("01", ref) +
    emvTag("07", "PW01");

  const payloadWithoutCrc =
    emvTag("00", "01") +
    emvTag("01", "12") + // 12 = Dynamic QRIS (nominal otomatis)
    emvTag("26", merchantAccount) +
    emvTag("51", nationalAccount) +
    emvTag("52", PAYMENT_CONFIG.MCC) +
    emvTag("53", "360") + // 360 = IDR
    emvTag("54", String(amt)) +
    emvTag("58", "ID") +
    emvTag("59", merchantName) +
    emvTag("60", merchantCity) +
    emvTag("61", PAYMENT_CONFIG.POSTAL_CODE) +
    emvTag("62", additionalData) +
    "6304";

  return payloadWithoutCrc + crc16Ccitt(payloadWithoutCrc);
}

function formatCountdown(expiresAt, nowMs = Date.now()) {
  const remainingMs = Math.max(0, Number(expiresAt || 0) - nowMs);
  const totalSec = Math.ceil(remainingMs / 1000);
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");

  let level = "normal";
  if (remainingMs <= 0) level = "expired";
  else if (totalSec <= 120) level = "critical";
  else if (totalSec <= 600) level = "warning";

  return {
    remainingMs,
    totalSec,
    hh: pad(hh),
    mm: pad(mm),
    ss: pad(ss),
    text: `${pad(hh)}:${pad(mm)}:${pad(ss)}`,
    shortText: hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`,
    percent: Math.min(100, Math.max(0, (remainingMs / PAYMENT_CONFIG.EXPIRY_MS) * 100)),
    level,
    expired: remainingMs <= 0
  };
}

function formatDateTimeId(ms) {
  if (!ms) return "-";
  return new Date(ms).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }) + " WIB";
}

/* =========================================================
 * Minimal pure-JS QR Code Encoder (ISO/IEC 18004)
 * Mode: Byte (UTF-8), Error Correction Level: M, Versions 1..15
 * ========================================================= */
const PetWorldQR = (function () {
  // [ecPerBlock, g1Blocks, g1DataCw, g2Blocks, g2DataCw]
  const EC_M_SPECS = [
    null,
    [10, 1, 16, 0, 0],  // V1
    [16, 1, 28, 0, 0],  // V2
    [26, 1, 44, 0, 0],  // V3
    [18, 2, 32, 0, 0],  // V4
    [24, 2, 43, 0, 0],  // V5
    [16, 4, 27, 0, 0],  // V6
    [18, 4, 31, 0, 0],  // V7
    [22, 2, 38, 2, 39], // V8
    [22, 3, 36, 2, 37], // V9
    [26, 4, 43, 1, 44], // V10
    [30, 1, 50, 4, 51], // V11
    [22, 6, 36, 2, 37], // V12
    [22, 8, 37, 1, 38], // V13
    [24, 4, 40, 5, 41], // V14
    [24, 5, 41, 5, 42]  // V15
  ];

  const ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70]
  ];

  // GF(256) tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecLen - 1] = 0;
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      out.push(str.charCodeAt(i) & 0xff);
    }
    return out;
  }

  function pickVersion(byteLen) {
    for (let v = 1; v < EC_M_SPECS.length; v++) {
      const [, g1b, g1d, g2b, g2d] = EC_M_SPECS[v];
      const dataCapacity = g1b * g1d + g2b * g2d;
      const countBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + byteLen * 8;
      if (neededBits <= dataCapacity * 8) return v;
    }
    throw new Error("Payload QRIS terlalu panjang.");
  }

  function buildDataCodewords(bytes, version) {
    const [, g1b, g1d, g2b, g2d] = EC_M_SPECS[version];
    const dataCapacity = g1b * g1d + g2b * g2d;
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);

    const remaining = dataCapacity * 8 - bits.length;
    pushBits(0, Math.min(4, remaining));
    while (bits.length % 8 !== 0) bits.push(0);

    const cw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      cw.push(val);
    }

    const pads = [0xec, 0x11];
    let p = 0;
    while (cw.length < dataCapacity) {
      cw.push(pads[p % 2]);
      p++;
    }
    return cw;
  }

  function interleaveBlocks(dataCw, version) {
    const [ecLen, g1b, g1d, g2b, g2d] = EC_M_SPECS[version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1b; i++) {
      const blk = dataCw.slice(offset, offset + g1d);
      offset += g1d;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecLen));
    }
    for (let i = 0; i < g2b; i++) {
      const blk = dataCw.slice(offset, offset + g2d);
      offset += g2d;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecLen));
    }

    const out = [];
    const maxDataLen = Math.max(g1d, g2d || 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) out.push(blk[i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (const blk of ecBlocks) out.push(blk[i]);
    }
    return out;
  }

  function bchFormatInfo(mask) {
    // EC level M => 00
    const data = (0b00 << 3) | mask;
    let rem = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if (rem & (1 << i)) rem ^= gen << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionInfo(version) {
    let rem = version << 12;
    const gen = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if (rem & (1 << i)) rem ^= gen << (i - 12);
    }
    return (version << 12) | rem;
  }

  function createMatrix(version) {
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (top, left) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(top + dr, left + dc, inOuter && (border || inner));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns (only skip the 3 corners overlapping finder patterns)
    const pos = ALIGN_POS[version];
    const lastIdx = pos.length - 1;
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        if (
          (i === 0 && j === 0) ||
          (i === 0 && j === lastIdx) ||
          (i === lastIdx && j === 0)
        ) {
          continue;
        }
        const cr = pos[i];
        const cc = pos[j];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist !== 1);
          }
        }
      }
    }

    // Dark module
    setFunc(4 * version + 9, 8, true);

    // Reserve format info areas
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = size - 8; i < size; i++) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }

    // Version info for V7+
    if (version >= 7) {
      const vBits = bchVersionInfo(version);
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    return { size, modules, isFunc };
  }

  function applyFormatInfo(mat, mask) {
    const { size, modules } = mat;
    const fmt = bchFormatInfo(mask);
    for (let i = 0; i <= 5; i++) modules[8][i] = (fmt >>> (14 - i)) & 1;
    modules[8][7] = (fmt >>> 8) & 1;
    modules[8][8] = (fmt >>> 7) & 1;
    modules[7][8] = (fmt >>> 6) & 1;
    for (let i = 0; i <= 5; i++) modules[5 - i][8] = (fmt >>> (5 - i)) & 1;

    for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) modules[8][size - 8 + i] = (fmt >>> (7 - i)) & 1;
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function placeData(mat, codewords) {
    const { size, modules, isFunc } = mat;
    const bits = [];
    for (const cw of codewords) {
      for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            modules[r][c] = bitIdx < bits.length ? bits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }
  }

  function penaltyScore(modules) {
    const size = modules.length;
    let score = 0;

    // Rule 1: runs of 5+
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === modules[r][c - 1]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === modules[r - 1][c]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }

    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += modules[r][c];
    }
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;

    return score;
  }

  function encode(text) {
    const bytes = utf8Bytes(text);
    const version = pickVersion(bytes.length);
    const dataCw = buildDataCodewords(bytes, version);
    const allCw = interleaveBlocks(dataCw, version);

    let bestMat = null;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const mat = createMatrix(version);
      placeData(mat, allCw);
      for (let r = 0; r < mat.size; r++) {
        for (let c = 0; c < mat.size; c++) {
          if (!mat.isFunc[r][c] && maskBit(mask, r, c)) {
            mat.modules[r][c] ^= 1;
          }
        }
      }
      applyFormatInfo(mat, mask);
      const s = penaltyScore(mat.modules);
      if (s < bestScore) {
        bestScore = s;
        bestMat = mat;
      }
    }

    return {
      version,
      size: bestMat.size,
      modules: bestMat.modules
    };
  }

  function drawToCanvas(canvas, text, options = {}) {
    const qr = encode(text);
    const quiet = options.quiet ?? 4;
    const scale = options.scale ?? 6;
    const fg = options.fg || "#102421";
    const bg = options.bg || "#ffffff";
    const dim = (qr.size + quiet * 2) * scale;

    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = fg;

    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return qr;
  }

  return { encode, drawToCanvas };
})();

/* =========================================================
 * Exported helper for Node verification (no-op in browser)
 * ========================================================= */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    PAYMENT_CONFIG,
    VA_BANKS,
    getVaBank,
    generateVaNumber,
    formatVaDisplay,
    crc16Ccitt,
    buildQrisPayload,
    formatCountdown,
    PetWorldQR
  };
}
