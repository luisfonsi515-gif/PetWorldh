const STORAGE_KEY = "petworld_state_v1";

function createDefaultState() {
  return {
    products: JSON.parse(JSON.stringify(INITIAL_PRODUCTS)),
    adoptable: JSON.parse(JSON.stringify(INITIAL_ADOPTABLE)),
    groomingPackages: JSON.parse(JSON.stringify(INITIAL_GROOMING_PACKAGES)),
    suppliers: JSON.parse(JSON.stringify(INITIAL_SUPPLIERS)),
    purchaseOrders: JSON.parse(JSON.stringify(INITIAL_PURCHASE_ORDERS)),
    inspections: [],
    userPets: JSON.parse(JSON.stringify(INITIAL_USER_PETS)),
    cart: [],
    orders: [],
    groomingBookings: [],
    currentUser: null
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const merged = { ...createDefaultState(), ...parsed };
    // Ensure older localStorage products have weight and default image
    merged.products = (merged.products || []).map((p) => {
      const def = INITIAL_PRODUCTS.find((d) => d.sku === p.sku);
      return {
        ...p,
        weight: p.weight || (def ? def.weight : "-"),
        image: p.image || (def ? def.image : "")
      };
    });
    // Backfill newly added catalog products (e.g. hamster, snake, bird) for existing localStorage
    INITIAL_PRODUCTS.forEach((def) => {
      if (!merged.products.some((p) => p.sku === def.sku)) {
        merged.products.push(JSON.parse(JSON.stringify(def)));
      }
    });
    merged.adoptable = (merged.adoptable || []).map((a) => {
      const def = INITIAL_ADOPTABLE.find((d) => d.id === a.id);
      return { ...a, image: a.image || (def ? def.image : "") };
    });
    INITIAL_ADOPTABLE.forEach((def) => {
      if (!merged.adoptable.some((a) => a.id === def.id)) {
        merged.adoptable.push(JSON.parse(JSON.stringify(def)));
      }
    });
    merged.userPets = (merged.userPets || []).map((u) => {
      const def = INITIAL_USER_PETS.find((d) => d.id === u.id);
      return { ...u, image: u.image || (def ? def.image : "") };
    });
    if (!Array.isArray(merged.groomingPackages) || merged.groomingPackages.length === 0) {
      merged.groomingPackages = JSON.parse(JSON.stringify(INITIAL_GROOMING_PACKAGES));
    } else {
      INITIAL_GROOMING_PACKAGES.forEach((def) => {
        if (!merged.groomingPackages.some((g) => g.id === def.id)) {
          merged.groomingPackages.push(JSON.parse(JSON.stringify(def)));
        }
      });
    }
    if (!Array.isArray(merged.suppliers) || merged.suppliers.length === 0) {
      merged.suppliers = JSON.parse(JSON.stringify(INITIAL_SUPPLIERS));
    }
    if (!Array.isArray(merged.purchaseOrders)) {
      merged.purchaseOrders = JSON.parse(JSON.stringify(INITIAL_PURCHASE_ORDERS));
    }
    if (!Array.isArray(merged.inspections)) {
      merged.inspections = [];
    }
    return merged;
  } catch {
    return createDefaultState();
  }
}

let state = loadState();
let activeTab = "katalog";
let activeCategory = "Semua";
let activeAdoptSpecies = "Semua";
let activeAdminSubtab = "produk";
let activeMasterTab = "produk";
let activeReportType = "stok";
let selectedGroomId = (state.groomingPackages[0] && state.groomingPackages[0].id) || "GRM-01";
let activePaymentOrderId = null;
let activeVaGuideTab = "mbanking";
let countdownIntervalId = null;
let pollIntervalId = null;

let dbApiAvailable = false;
let dbSyncTimer = null;

function buildDbPayload() {
  return {
    products: state.products,
    adoptable: state.adoptable,
    userPets: state.userPets,
    groomingPackages: state.groomingPackages,
    orders: state.orders,
    groomingBookings: state.groomingBookings,
    purchaseOrders: state.purchaseOrders,
    inspections: state.inspections
  };
}

function scheduleDbSync() {
  if (!dbApiAvailable) return;
  if (dbSyncTimer) clearTimeout(dbSyncTimer);
  dbSyncTimer = setTimeout(() => {
    fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildDbPayload())
    }).catch(() => {
      dbApiAvailable = false;
    });
  }, 220);
}

async function hydrateFromDatabase() {
  if (location.protocol !== "http:" && location.protocol !== "https:") return;
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !data.ok || !data.state) return;
    dbApiAvailable = true;
    const remote = data.state;
    state = {
      ...state,
      products: Array.isArray(remote.products) && remote.products.length ? remote.products : state.products,
      adoptable: Array.isArray(remote.adoptable) && remote.adoptable.length ? remote.adoptable : state.adoptable,
      userPets: Array.isArray(remote.userPets) ? remote.userPets : state.userPets,
      groomingPackages:
        Array.isArray(remote.groomingPackages) && remote.groomingPackages.length
          ? remote.groomingPackages
          : state.groomingPackages,
      suppliers: Array.isArray(remote.suppliers) && remote.suppliers.length ? remote.suppliers : state.suppliers,
      orders: Array.isArray(remote.orders) ? remote.orders : state.orders,
      groomingBookings: Array.isArray(remote.groomingBookings) ? remote.groomingBookings : state.groomingBookings,
      purchaseOrders: Array.isArray(remote.purchaseOrders) ? remote.purchaseOrders : state.purchaseOrders,
      inspections: Array.isArray(remote.inspections) ? remote.inspections : state.inspections
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    expireOverdueOrders(true);
    renderCategoryPills();
    renderProducts();
    renderGroomingView();
    renderAdoptView();
    updateHeaderAuthAndCart();
    if (activeTab === "riwayat") renderHistoryView();
    if (activeTab === "supplier") renderSupplierView();
    if (activeTab === "admin") renderAdminView();
  } catch {
    dbApiAvailable = false;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  scheduleDbSync();
}

function formatRupiah(value) {
  return "Rp " + Number(value || 0).toLocaleString("id-ID");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message) {
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function copyToClipboard(text, successMsg = "Berhasil disalin.") {
  const value = String(text ?? "");
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(value)
      .then(() => showToast(successMsg))
      .catch(() => fallbackCopyText(value, successMsg));
  } else {
    fallbackCopyText(value, successMsg);
  }
}

function fallbackCopyText(text, successMsg) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand("copy");
    showToast(successMsg);
  } catch {
    showToast("Gagal menyalin otomatis. Silakan salin manual.");
  }
  ta.remove();
}

function getOrderStatusBadgeClass(status) {
  if (status === "Selesai") return "stock-ok";
  if (status === "Dibatalkan") return "stock-empty";
  if (status === "Kedaluwarsa") return "stock-expired";
  return "stock-low";
}

function restoreOrderStockAndBookings(order, nextStatus = "Kedaluwarsa") {
  if (!order || order.stockRestored) return;
  (order.items || []).forEach((item) => {
    if (item.type === "product") {
      const product = state.products.find((p) => p.sku === item.refId);
      if (product) product.stock += Number(item.qty) || 0;
    } else if (item.type === "animal") {
      const pet = state.adoptable.find((a) => a.id === item.refId);
      if (pet && pet.status === "Dipesan") pet.status = "Tersedia";
    }
  });
  state.groomingBookings.forEach((g) => {
    if (g.orderId === order.id && (g.status === "Menunggu Pembayaran" || g.status === "Menunggu")) {
      g.status = nextStatus;
    }
  });
  order.stockRestored = true;
}

function markOrderPaid(order, verifiedBy = "Otomatis") {
  if (!order || order.status === "Selesai") return;
  order.status = "Selesai";
  order.paidAt = Date.now();
  order.verifiedBy = verifiedBy;
  (order.items || []).forEach((item) => {
    if (item.type === "animal") {
      const pet = state.adoptable.find((a) => a.id === item.refId);
      if (pet) pet.status = "Terjual";
    }
  });
  state.groomingBookings.forEach((g) => {
    if (g.orderId === order.id && g.status === "Menunggu Pembayaran") {
      g.status = "Menunggu";
    }
  });
  saveState();
  renderProducts();
  renderAdoptView();
  renderGroomingView();
  if (activeTab === "riwayat") renderHistoryView();
  if (activeTab === "admin") renderAdminView();
}

function expireOverdueOrders(silent = false) {
  const now = Date.now();
  const newlyExpired = [];
  state.orders.forEach((order) => {
    if (order.status === "Menunggu Pembayaran" && order.expiresAt && now >= order.expiresAt) {
      order.status = "Kedaluwarsa";
      order.expiredAt = now;
      restoreOrderStockAndBookings(order, "Kedaluwarsa");
      newlyExpired.push(order);
    }
  });

  if (newlyExpired.length > 0) {
    saveState();
    renderProducts();
    renderGroomingView();
    if (activeTab === "riwayat") renderHistoryView();
    if (activeTab === "admin") renderAdminView();
    if (activePaymentOrderId && newlyExpired.some((o) => o.id === activePaymentOrderId)) {
      renderPaymentModal();
    }
    if (!silent) {
      const ids = newlyExpired.map((o) => o.id).join(", ");
      showToast(`Batas waktu 1 jam habis. Pesanan ${ids} kedaluwarsa & stok dikembalikan.`);
    }
  }
}

function cancelPendingOrder(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.status !== "Menunggu Pembayaran") return;
  order.status = "Dibatalkan";
  order.cancelledAt = Date.now();
  restoreOrderStockAndBookings(order, "Dibatalkan");
  saveState();
  renderProducts();
  renderGroomingView();
  if (activeTab === "riwayat") renderHistoryView();
  if (activeTab === "admin") renderAdminView();
  if (activePaymentOrderId === orderId) renderPaymentModal();
  showToast(`Pesanan ${order.id} dibatalkan dan stok dikembalikan.`);
}

function syncCheckoutMethodUI() {
  const method = document.getElementById("chkMethod").value;
  const vaGroup = document.getElementById("chkVaBankGroup");
  const expiryNote = document.getElementById("chkExpiryNote");
  const btn = document.getElementById("btnCheckout");

  const isVa = method === "Virtual Account";
  const isQris = method === "QRIS Otomatis";

  vaGroup.classList.toggle("hidden", !isVa);
  expiryNote.classList.toggle("hidden", !(isVa || isQris));

  if (isQris) btn.textContent = "Buat QRIS & Lanjut Bayar";
  else if (isVa) btn.textContent = "Buat Nomor VA & Lanjut Bayar";
  else btn.textContent = "Bayar & Cetak Struk";
}

function startCountdownLoop() {
  if (countdownIntervalId) clearInterval(countdownIntervalId);
  countdownIntervalId = setInterval(() => {
    expireOverdueOrders(false);
    updateLiveCountdowns();
  }, 1000);
}

function updateLiveCountdowns() {
  const now = Date.now();

  document.querySelectorAll("[data-countdown-order]").forEach((el) => {
    const orderId = el.dataset.countdownOrder;
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.status !== "Menunggu Pembayaran" || !order.expiresAt) {
      el.remove();
      return;
    }
    const cd = formatCountdown(order.expiresAt, now);
    el.textContent = `Sisa ${cd.shortText}`;
    el.classList.toggle("critical", cd.level === "critical" || cd.level === "expired");
  });

  if (activePaymentOrderId) {
    const order = state.orders.find((o) => o.id === activePaymentOrderId);
    if (!order || order.status !== "Menunggu Pembayaran" || !order.expiresAt) return;
    const cd = formatCountdown(order.expiresAt, now);
    const clock = document.getElementById("payTimerClock");
    const card = document.getElementById("payTimerCard");
    const fill = document.getElementById("payProgressFill");
    if (clock) clock.textContent = cd.text;
    if (card) {
      card.classList.remove("level-normal", "level-warning", "level-critical", "level-expired");
      card.classList.add(`level-${cd.level}`);
    }
    if (fill) fill.style.width = `${cd.percent.toFixed(2)}%`;
  }
}

function startPaymentPolling() {
  stopPaymentPolling();
  pollIntervalId = setInterval(() => {
    if (!activePaymentOrderId) {
      stopPaymentPolling();
      return;
    }
    syncFromStorageUpdate();
  }, PAYMENT_CONFIG.POLL_INTERVAL_MS);
}

function stopPaymentPolling() {
  if (pollIntervalId) {
    clearInterval(pollIntervalId);
    pollIntervalId = null;
  }
}

function syncFromStorageUpdate() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.orders)) return;

    const prevOrder = activePaymentOrderId
      ? state.orders.find((o) => o.id === activePaymentOrderId)
      : null;
    const nextOrder = activePaymentOrderId
      ? parsed.orders.find((o) => o.id === activePaymentOrderId)
      : null;

    if (prevOrder && nextOrder && prevOrder.status !== nextOrder.status) {
      state = { ...createDefaultState(), ...parsed };
      updateHeaderAuthAndCart();
      renderProducts();
      renderGroomingView();
      if (activeTab === "riwayat") renderHistoryView();
      if (activeTab === "admin") renderAdminView();
      renderPaymentModal();
      if (nextOrder.status === "Selesai") {
        stopPaymentPolling();
        showToast(`Pembayaran ${nextOrder.id} terverifikasi otomatis!`);
      }
    }
  } catch {
    // Ignore malformed storage updates
  }
}

function openPaymentModal(orderId) {
  expireOverdueOrders(true);
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;
  activePaymentOrderId = order.id;
  activeVaGuideTab = "mbanking";
  document.getElementById("paymentBackdrop").classList.remove("hidden");
  renderPaymentModal();
  if (order.status === "Menunggu Pembayaran") {
    startPaymentPolling();
  }
}

function closePaymentModal() {
  stopPaymentPolling();
  activePaymentOrderId = null;
  document.getElementById("paymentBackdrop").classList.add("hidden");
}

function renderPaymentModal() {
  const order = state.orders.find((o) => o.id === activePaymentOrderId);
  if (!order) {
    closePaymentModal();
    return;
  }

  const titleEl = document.getElementById("payModalTitle");
  const subEl = document.getElementById("payModalSubtitle");
  const bodyEl = document.getElementById("paymentModalBody");

  subEl.textContent = `${order.id} • ${order.paymentMethod}`;

  if (order.status === "Selesai") {
    stopPaymentPolling();
    titleEl.textContent = "Pembayaran Berhasil";
    bodyEl.innerHTML = `
      <div class="pay-state-box">
        <div class="pay-state-icon success">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <h3>Pembayaran Terverifikasi Otomatis</h3>
        <p>Terima kasih! Pembayaran sebesar <strong>${formatRupiah(order.total)}</strong> untuk pesanan <strong>${escapeHtml(order.id)}</strong> telah diterima.</p>
      </div>
      <div class="pay-amount-box">
        <div>
          <small>Metode Pembayaran</small>
          <strong>${escapeHtml(order.paymentMethod)}</strong>
        </div>
        <div style="text-align:right;">
          <small>Waktu Lunas</small>
          <span style="font-size:0.82rem;font-weight:600;color:#0d6e5e;">${escapeHtml(formatDateTimeId(order.paidAt || Date.now()))}</span>
        </div>
      </div>
      <div class="pay-secondary-actions">
        <button type="button" class="btn-primary" id="btnPayViewReceipt">Lihat &amp; Cetak Struk</button>
        <button type="button" class="btn-outline" id="btnPayDoneClose">Tutup</button>
      </div>
    `;
    document.getElementById("btnPayViewReceipt").addEventListener("click", () => {
      closePaymentModal();
      showReceipt(order);
    });
    document.getElementById("btnPayDoneClose").addEventListener("click", closePaymentModal);
    return;
  }

  if (order.status === "Kedaluwarsa" || order.status === "Dibatalkan") {
    stopPaymentPolling();
    const isExpired = order.status === "Kedaluwarsa";
    titleEl.textContent = isExpired ? "Waktu Pembayaran Habis" : "Pesanan Dibatalkan";
    bodyEl.innerHTML = `
      <div class="pay-state-box">
        <div class="pay-state-icon expired">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
        </div>
        <h3>${isExpired ? "Pembayaran Kedaluwarsa" : "Transaksi Dibatalkan"}</h3>
        <p>${isExpired
        ? `Batas waktu pembayaran 1 jam untuk pesanan <strong>${escapeHtml(order.id)}</strong> telah berakhir. Stok produk telah dikembalikan secara otomatis.`
        : `Pesanan <strong>${escapeHtml(order.id)}</strong> telah dibatalkan dan stok produk sudah dikembalikan.`
      }</p>
      </div>
      <button type="button" class="btn-primary full-width" id="btnPayClosedOk">Kembali ke Katalog</button>
    `;
    document.getElementById("btnPayClosedOk").addEventListener("click", () => {
      closePaymentModal();
      switchTab("katalog");
    });
    return;
  }

  titleEl.textContent = order.paymentType === "va" ? "Pembayaran Virtual Account" : "Scan QRIS Otomatis";
  const cd = formatCountdown(order.expiresAt, Date.now());

  const timerHtml = `
    <div class="pay-timer-card level-${cd.level}" id="payTimerCard">
      <div class="pay-timer-top">
        <span class="pay-timer-label">Batas Waktu Pembayaran</span>
        <span class="pay-timer-clock" id="payTimerClock">${cd.text}</span>
      </div>
      <div class="pay-progress-track">
        <div class="pay-progress-fill" id="payProgressFill" style="width:${cd.percent.toFixed(2)}%"></div>
      </div>
      <div class="pay-timer-due">Selesaikan sebelum <strong>${escapeHtml(formatDateTimeId(order.expiresAt))}</strong> agar pesanan tidak kedaluwarsa otomatis.</div>
    </div>
  `;

  const amountHtml = `
    <div class="pay-amount-box">
      <div>
        <small>Total Pembayaran (Nominal Otomatis)</small>
        <div class="pay-amount-value">${formatRupiah(order.total)}</div>
      </div>
      <button type="button" class="btn-copy" id="btnCopyAmount">Salin Nominal</button>
    </div>
  `;

  let methodHtml = "";
  if (order.paymentType === "va") {
    const bank = getVaBank(order.vaBank);
    const guideSteps = bank.steps[activeVaGuideTab] || bank.steps.mbanking;
    methodHtml = `
      <div class="va-card">
        <div class="va-card-head">
          <span class="va-bank-badge" style="color:${bank.color};background:${bank.bg};">${escapeHtml(bank.name)}</span>
          <span class="mini-tag brand-tag">Verifikasi Otomatis</span>
        </div>
        <div class="va-number-box">
          <div>
            <small>Nomor Virtual Account</small>
            <div class="va-number-text">${escapeHtml(formatVaDisplay(order.vaNumber))}</div>
          </div>
          <button type="button" class="btn-copy" id="btnCopyVa">Salin Nomor</button>
        </div>
        <div class="va-guide">
          <div class="va-guide-tabs">
            <button type="button" class="va-guide-tab ${activeVaGuideTab === "mbanking" ? "active" : ""}" data-va-tab="mbanking">m-Banking</button>
            <button type="button" class="va-guide-tab ${activeVaGuideTab === "atm" ? "active" : ""}" data-va-tab="atm">ATM</button>
            <button type="button" class="va-guide-tab ${activeVaGuideTab === "ibanking" ? "active" : ""}" data-va-tab="ibanking">i-Banking</button>
          </div>
          <ol class="va-steps">
            ${guideSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ol>
        </div>
      </div>
    `;
  } else {
    methodHtml = `
      <div class="qris-frame">
        <div class="qris-head">
          <span class="qris-brand-pill">QRIS <span>DINAMIS</span></span>
          <span class="qris-nmid">NMID: ${escapeHtml(PAYMENT_CONFIG.NMID)}</span>
        </div>
        <div class="qris-merchant">
          <strong>${escapeHtml(PAYMENT_CONFIG.MERCHANT_NAME)}</strong>
          <span>Scan dengan aplikasi m-Banking atau e-Wallet apa saja</span>
        </div>
        <div class="qris-canvas-wrap">
          <canvas id="qrisCanvas" aria-label="Kode QRIS Dinamis"></canvas>
        </div>
        <div class="qris-wallets">
          <span class="wallet-chip">GoPay</span>
          <span class="wallet-chip">OVO</span>
          <span class="wallet-chip">DANA</span>
          <span class="wallet-chip">ShopeePay</span>
          <span class="wallet-chip">LinkAja</span>
          <span class="wallet-chip">m-Banking</span>
        </div>
        <div class="qris-actions">
          <button type="button" class="btn-outline btn-sm" id="btnDownloadQris">Download QR</button>
          <button type="button" class="btn-outline btn-sm" id="btnCopyQrisPayload">Salin Kode QRIS</button>
        </div>
      </div>
    `;
  }

  bodyEl.innerHTML = `
    ${timerHtml}
    ${amountHtml}
    ${methodHtml}
    <div class="proof-upload-box">
      <label for="payProofRef">Bukti Pembayaran (Opsional — untuk verifikasi Admin / arsip SD-03)</label>
      <input type="text" id="payProofRef" placeholder="No. referensi transfer / e-Wallet (opsional)" value="${escapeHtml(order.paymentRef || "")}">
      <input type="file" id="payProofFile" accept="image/*">
      ${order.proofName ? `<span class="proof-meta" id="payProofMeta">Bukti tersimpan: ${escapeHtml(order.proofName)}</span>` : `<span class="proof-meta hidden" id="payProofMeta"></span>`}
    </div>
    <div class="pay-auto-status">
      <div class="pay-auto-left">
        <span class="pulse-dot" aria-hidden="true"></span>
        <span>Pengecekan status pembayaran otomatis aktif...</span>
      </div>
      <button type="button" class="btn-copy" id="btnCheckPayStatus">Cek Status</button>
    </div>
    ${PAYMENT_CONFIG.DEMO_MODE
      ? `
          <div class="pay-demo-box">
            <span class="pay-demo-title">Mode Demo / Simulasi Pembayaran</span>
            <p class="pay-demo-desc">Karena web ini berjalan lokal tanpa backend payment gateway, gunakan tombol di bawah untuk mensimulasikan pembayaran ${order.paymentType === "va" ? "Virtual Account" : "QRIS"} masuk &amp; pencocokan tagihan otomatis.</p>
            <button type="button" class="btn-primary full-width" id="btnSimulatePaid">Simulasikan Pembayaran Berhasil</button>
          </div>
        `
      : ""
    }
    <div class="pay-secondary-actions">
      <button type="button" class="btn-outline" id="btnPayLater">Bayar Nanti</button>
      <button type="button" class="btn-danger-soft" id="btnCancelOrder" style="padding:9px 14px;font-size:0.86rem;">Batalkan Pesanan</button>
    </div>
  `;

  const proofRefInput = document.getElementById("payProofRef");
  if (proofRefInput) {
    proofRefInput.addEventListener("change", () => {
      order.paymentRef = proofRefInput.value.trim();
      saveState();
      showToast("Nomor referensi pembayaran disimpan.");
    });
  }
  const proofFileInput = document.getElementById("payProofFile");
  if (proofFileInput) {
    proofFileInput.addEventListener("change", () => {
      const file = proofFileInput.files && proofFileInput.files[0];
      if (!file) return;
      if (file.size > 700 * 1024) {
        showToast("Ukuran bukti bayar maksimal 700 KB.");
        proofFileInput.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        order.proofData = reader.result;
        order.proofName = file.name;
        order.proofUploadedAt = Date.now();
        saveState();
        const metaEl = document.getElementById("payProofMeta");
        if (metaEl) {
          metaEl.textContent = `Bukti tersimpan: ${file.name}`;
          metaEl.classList.remove("hidden");
        }
        if (activeTab === "admin") renderAdminView();
        showToast(`Bukti pembayaran (${file.name}) berhasil diunggah.`);
      };
      reader.readAsDataURL(file);
    });
  }

  if (order.paymentType === "qris") {
    const canvas = document.getElementById("qrisCanvas");
    if (canvas && order.qrisPayload) {
      try {
        PetWorldQR.drawToCanvas(canvas, order.qrisPayload, { scale: 6, quiet: 4 });
      } catch (err) {
        console.error(err);
      }
    }
    document.getElementById("btnDownloadQris").addEventListener("click", () => {
      const c = document.getElementById("qrisCanvas");
      if (!c) return;
      const link = document.createElement("a");
      link.download = `QRIS-${order.id}.png`;
      link.href = c.toDataURL("image/png");
      link.click();
      showToast(`Gambar QRIS-${order.id}.png diunduh.`);
    });
    document.getElementById("btnCopyQrisPayload").addEventListener("click", () => {
      copyToClipboard(order.qrisPayload, "Kode payload QRIS dinamis disalin.");
    });
  } else {
    document.getElementById("btnCopyVa").addEventListener("click", () => {
      copyToClipboard(order.vaNumber, `Nomor VA ${order.vaBank} disalin.`);
    });
    bodyEl.querySelectorAll("[data-va-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeVaGuideTab = btn.dataset.vaTab;
        renderPaymentModal();
      });
    });
  }

  document.getElementById("btnCopyAmount").addEventListener("click", () => {
    copyToClipboard(String(order.total), "Nominal tagihan disalin.");
  });

  document.getElementById("btnCheckPayStatus").addEventListener("click", () => {
    expireOverdueOrders(false);
    syncFromStorageUpdate();
    const current = state.orders.find((o) => o.id === order.id);
    if (current && current.status === "Menunggu Pembayaran") {
      showToast("Status masih Menunggu Pembayaran.");
    }
  });

  const simBtn = document.getElementById("btnSimulatePaid");
  if (simBtn) {
    simBtn.addEventListener("click", () => {
      simBtn.disabled = true;
      simBtn.textContent = "Memverifikasi pembayaran...";
      setTimeout(() => {
        expireOverdueOrders(true);
        const current = state.orders.find((o) => o.id === order.id);
        if (!current || current.status !== "Menunggu Pembayaran") {
          renderPaymentModal();
          return;
        }
        markOrderPaid(current, current.paymentType === "va" ? `VA ${current.vaBank} Otomatis` : "QRIS Otomatis");
        renderPaymentModal();
        showToast(`Pembayaran ${current.id} terverifikasi otomatis!`);
      }, 850);
    });
  }

  document.getElementById("btnPayLater").addEventListener("click", () => {
    closePaymentModal();
    showToast(`Pesanan ${order.id} tersimpan. Lanjutkan bayar di tab Riwayat sebelum 1 jam.`);
  });

  document.getElementById("btnCancelOrder").addEventListener("click", () => {
    cancelPendingOrder(order.id);
  });
}

function getCategoryMeta(category) {
  switch (category) {
    case "Makanan Hewan":
      return {
        cls: "theme-makanan",
        svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a1 1 0 0 1 1 1 8 8 0 0 1-16 0 1 1 0 0 1-1-1Z"></path><ellipse cx="12" cy="11" rx="8" ry="3"></ellipse><path d="M8 6c0 1.2 1 2 1 2"></path><path d="M12 5c0 1.4 1 2.2 1 2.2"></path><path d="M16 6c0 1.2 1 2 1 2"></path></svg>`
      };
    case "Pasir & Kebersihan":
      return {
        cls: "theme-pasir",
        svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7 6.5 9.2a7 7 0 1 0 11 0L12 2.7Z"></path></svg>`
      };
    case "Perawatan & Grooming":
      return {
        cls: "theme-grooming",
        svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>`
      };
    case "Vitamin & Obat":
      return {
        cls: "theme-vitamin",
        svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"></path><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"></line></svg>`
      };
    case "Aksesoris & Mainan":
      return {
        cls: "theme-aksesoris",
        svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M5.6 5.6a14 14 0 0 1 12.8 12.8"></path><path d="M18.4 5.6A14 14 0 0 0 5.6 18.4"></path></svg>`
      };
    default:
      return {
        cls: "theme-kandang",
        svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V20h14V9.5"></path><path d="M9 20v-6h6v6"></path></svg>`
      };
  }
}

function getStockBadge(stock) {
  if (stock <= 0) return { cls: "stock-empty", label: "Habis (0)" };
  if (stock <= 5) return { cls: "stock-low", label: `Menipis (${stock})` };
  return { cls: "stock-ok", label: `Tersedia (${stock})` };
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${tab}`);
  });
  if (tab === "admin") renderAdminView();
  if (tab === "supplier") renderSupplierView();
  if (tab === "riwayat") {
    expireOverdueOrders(true);
    renderHistoryView();
  }
  if (tab === "grooming") renderGroomingView();
  if (tab === "adopsi") renderAdoptView();
}

function updateHeaderAuthAndCart() {
  const authLabel = document.getElementById("authLabel");
  if (state.currentUser) {
    if (state.currentUser.role === "admin") authLabel.textContent = "Admin (Keluar)";
    else if (state.currentUser.role === "supplier") authLabel.textContent = "Supplier (Keluar)";
    else authLabel.textContent = `${state.currentUser.name.split(" ")[0]} (Keluar)`;
  } else {
    authLabel.textContent = "Masuk";
  }

  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById("cartBadge");
  badge.textContent = totalQty;
  badge.classList.toggle("hidden", totalQty === 0);
}

function renderCategoryPills() {
  const wrap = document.getElementById("categoryPills");
  wrap.innerHTML = PRODUCT_CATEGORIES.map(
    (cat) =>
      `<button type="button" class="pill ${activeCategory === cat ? "active" : ""}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
  ).join("");
  wrap.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      renderCategoryPills();
      renderProducts();
    });
  });
}

function getFilteredProducts() {
  const keyword = document.getElementById("searchInput").value.trim().toLowerCase();
  const animal = document.getElementById("animalFilter").value;
  const sort = document.getElementById("sortSelect").value;

  const list = state.products.filter((p) => {
    const matchCat = activeCategory === "Semua" || p.category === activeCategory;
    const matchAnimal =
      animal === "Semua" ||
      p.animal === animal ||
      p.animal === "Semua Hewan" ||
      ((animal === "Kucing" || animal === "Anjing") && p.animal === "Kucing & Anjing");
    const matchKey =
      !keyword ||
      p.name.toLowerCase().includes(keyword) ||
      p.sku.toLowerCase().includes(keyword) ||
      p.category.toLowerCase().includes(keyword);
    return matchCat && matchAnimal && matchKey;
  });

  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  if (sort === "stock-desc") list.sort((a, b) => b.stock - a.stock);
  if (sort === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name, "id"));

  return list;
}

function renderProducts() {
  const totalCount = state.products.length;
  const availableCount = state.products.filter((p) => p.stock > 0).length;
  document.getElementById("statTotalProduk").textContent = totalCount;
  document.getElementById("statSiapDipesan").textContent = availableCount;

  const grid = document.getElementById("productGrid");
  const empty = document.getElementById("productEmpty");
  const items = getFilteredProducts();

  if (items.length === 0) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  grid.innerHTML = items
    .map((p) => {
      const meta = getCategoryMeta(p.category);
      const badge = getStockBadge(p.stock);
      const hasImg = p.image && /^https?:\/\//i.test(p.image);
      return `
        <article class="product-card">
          <div class="product-visual ${meta.cls} ${hasImg ? "has-image" : ""}">
            ${hasImg
          ? `<img class="product-photo" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" referrerpolicy="no-referrer" data-detail-sku="${escapeHtml(p.sku)}" onerror="this.parentElement.classList.remove('has-image');this.parentElement.classList.add('img-fallback');">`
          : ""
        }
            <div class="product-icon-box">${meta.svg}</div>
            <div class="visual-meta">
              <span class="stock-badge ${badge.cls}">${badge.label}</span>
              <span class="sku-code">${escapeHtml(p.sku)}</span>
            </div>
          </div>
          <div class="product-body">
            <div class="product-tags">
              <span class="mini-tag brand-tag">${escapeHtml(p.category)}</span>
              <span class="mini-tag">${escapeHtml(p.animal)}</span>
            </div>
            <h3 class="product-name" data-detail-sku="${escapeHtml(p.sku)}">${escapeHtml(p.name)}</h3>
            <p class="product-desc">${escapeHtml(p.desc)}</p>
            <div class="product-footer">
              <span class="product-price">${formatRupiah(p.price)}</span>
              <button
                type="button"
                class="btn-add-cart"
                data-add-sku="${escapeHtml(p.sku)}"
                ${p.stock <= 0 ? "disabled" : ""}
              >
                ${p.stock <= 0 ? "Stok Habis" : "+ Keranjang"}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-add-sku]").forEach((btn) => {
    btn.addEventListener("click", () => addProductToCart(btn.dataset.addSku));
  });

  grid.querySelectorAll("[data-detail-sku]").forEach((el) => {
    el.addEventListener("click", () => openProductDetail(el.dataset.detailSku));
  });
}

function addProductToCart(sku) {
  const product = state.products.find((p) => p.sku === sku);
  if (!product || product.stock <= 0) {
    showToast("Stok produk sedang habis.");
    return;
  }

  const existing = state.cart.find((item) => item.type === "product" && item.refId === sku);
  if (existing) {
    if (existing.qty >= product.stock) {
      showToast(`Jumlah maksimum stok ${product.sku} (${product.stock}) sudah di keranjang.`);
      return;
    }
    existing.qty += 1;
  } else {
    state.cart.push({
      key: `PRD-${sku}`,
      type: "product",
      refId: sku,
      title: product.name,
      subtitle: `${product.sku} • ${product.category}`,
      price: product.price,
      qty: 1
    });
  }

  saveState();
  updateHeaderAuthAndCart();
  renderCart();
  showToast(`${product.name} ditambahkan ke keranjang.`);
}

function openModal(modalId) {
  document.getElementById("modalBackdrop").classList.remove("hidden");
  document.querySelectorAll("#modalBackdrop .modal-card").forEach((card) => {
    card.classList.toggle("hidden", card.id !== modalId);
  });
}

function closeModals() {
  document.getElementById("modalBackdrop").classList.add("hidden");
}

function openProductDetail(sku) {
  const p = state.products.find((item) => item.sku === sku);
  if (!p) return;
  const badge = getStockBadge(p.stock);
  document.getElementById("pmTitle").textContent = p.name;
  const hasImg = p.image && /^https?:\/\//i.test(p.image);
  document.getElementById("pmBody").innerHTML = `
    <div class="pm-detail-box">
      ${hasImg
      ? `<div class="pm-photo-wrap"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" referrerpolicy="no-referrer" onerror="this.parentElement.style.display='none';"></div>`
      : ""
    }
      <div class="pm-meta-grid">
        <div><strong>SKU</strong><br><span class="sku-code">${escapeHtml(p.sku)}</span></div>
        <div><strong>Status Stok</strong><br><span class="stock-badge ${badge.cls}">${badge.label}</span></div>
        <div><strong>Kategori</strong><br>${escapeHtml(p.category)}</div>
        <div><strong>Berat</strong><br>${escapeHtml(p.weight || "-")}</div>
        <div><strong>Untuk Hewan</strong><br>${escapeHtml(p.animal)}</div>
      </div>
      <p style="font-size:0.9rem;color:#364946;">${escapeHtml(p.desc)}</p>
      <div class="form-summary-line">
        <span>Harga Satuan</span>
        <strong>${formatRupiah(p.price)}</strong>
      </div>
      <button type="button" class="btn-primary full-width" id="pmAddBtn" ${p.stock <= 0 ? "disabled" : ""}>
        ${p.stock <= 0 ? "Stok Habis" : "Tambahkan ke Keranjang"}
      </button>
    </div>
  `;
  const addBtn = document.getElementById("pmAddBtn");
  addBtn.addEventListener("click", () => {
    addProductToCart(p.sku);
    closeModals();
  });
  openModal("productModal");
}

function getGroomingSlotStatus(date, time) {
  const booked = state.groomingBookings.filter(
    (g) =>
      g.date === date &&
      g.time === time &&
      g.status !== "Kedaluwarsa" &&
      g.status !== "Dibatalkan"
  ).length;
  const inCart = state.cart.filter(
    (c) => c.type === "grooming" && c.meta && c.meta.date === date && c.meta.time === time
  ).length;
  const used = booked + inCart;
  const remaining = Math.max(0, GROOMING_SLOT_CAPACITY - used);
  return {
    used,
    remaining,
    capacity: GROOMING_SLOT_CAPACITY,
    full: remaining === 0
  };
}

function updateGroomingSlotUI() {
  const dateInput = document.getElementById("groomDate");
  const timeSelect = document.getElementById("groomTime");
  const banner = document.getElementById("groomSlotStatus");
  if (!dateInput || !timeSelect || !banner) return;

  const date = dateInput.value || new Date().toISOString().split("T")[0];
  const prevTime = timeSelect.value || GROOMING_SLOTS[0];

  timeSelect.innerHTML = GROOMING_SLOTS.map((slot) => {
    const info = getGroomingSlotStatus(date, slot);
    const label = info.full
      ? `${slot} WIB — Penuh (${info.used}/${info.capacity})`
      : `${slot} WIB — Tersedia (sisa ${info.remaining})`;
    return `<option value="${slot}" ${slot === prevTime ? "selected" : ""}>${label}</option>`;
  }).join("");

  const activeInfo = getGroomingSlotStatus(date, timeSelect.value);
  banner.classList.remove("available", "limited", "full");
  if (activeInfo.full) {
    banner.classList.add("full");
    banner.textContent = `Slot ${date} pukul ${timeSelect.value} WIB penuh (${activeInfo.used}/${activeInfo.capacity}). Pilih sesi atau tanggal lain.`;
  } else if (activeInfo.remaining === 1) {
    banner.classList.add("limited");
    banner.textContent = `Slot ${date} pukul ${timeSelect.value} WIB tersisa 1 kuota (${activeInfo.used}/${activeInfo.capacity} terisi).`;
  } else {
    banner.classList.add("available");
    banner.textContent = `Slot ${date} pukul ${timeSelect.value} WIB tersedia (${activeInfo.used}/${activeInfo.capacity} terisi).`;
  }
}

function renderGroomingView() {
  const pkgs = state.groomingPackages;
  document.getElementById("statPaketGrooming").textContent = pkgs.length;
  document.getElementById("statBookingAktif").textContent = state.groomingBookings.length;

  if (!pkgs.some((p) => p.id === selectedGroomId) && pkgs.length > 0) {
    selectedGroomId = pkgs[0].id;
  }

  const pkgWrap = document.getElementById("groomingPackages");
  pkgWrap.innerHTML = pkgs
    .map(
      (pkg) => `
        <div class="package-card ${selectedGroomId === pkg.id ? "selected" : ""}">
          <div class="package-head">
            <h3 class="package-title">${escapeHtml(pkg.name)}</h3>
            <span class="package-duration">${escapeHtml(pkg.duration)}</span>
          </div>
          <ul class="package-list">
            ${pkg.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
          </ul>
          <div class="package-footer">
            <strong class="product-price">${formatRupiah(pkg.price)}</strong>
            <button type="button" class="btn-add-cart" data-select-groom="${escapeHtml(pkg.id)}">Pilih Paket</button>
          </div>
        </div>
      `
    )
    .join("");

  const select = document.getElementById("groomPackage");
  select.innerHTML = pkgs
    .map(
      (pkg) =>
        `<option value="${escapeHtml(pkg.id)}" ${pkg.id === selectedGroomId ? "selected" : ""}>${escapeHtml(pkg.name)} — ${formatRupiah(pkg.price)}</option>`
    )
    .join("");

  const chosen = pkgs.find((p) => p.id === select.value) || pkgs[0];
  document.getElementById("groomEstimate").textContent = formatRupiah(chosen ? chosen.price : 0);

  const dateInput = document.getElementById("groomDate");
  if (!dateInput.value) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }
  updateGroomingSlotUI();

  pkgWrap.querySelectorAll("[data-select-groom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedGroomId = btn.dataset.selectGroom;
      renderGroomingView();
    });
  });
}

function renderAdoptView() {
  const total = state.adoptable.length;
  const openCount = state.adoptable.filter((a) => a.status === "Tersedia").length;
  document.getElementById("statHewanAdopsi").textContent = total;
  document.getElementById("statSiapAdopsi").textContent = openCount;

  const list = state.adoptable.filter(
    (pet) => activeAdoptSpecies === "Semua" || pet.species === activeAdoptSpecies
  );

  const grid = document.getElementById("adoptGrid");
  grid.innerHTML = list
    .map((pet) => {
      const cls =
        pet.species === "Kucing"
          ? "adopt-cat"
          : pet.species === "Anjing"
            ? "adopt-dog"
            : pet.species === "Hamster"
              ? "adopt-hamster"
              : pet.species === "Ular"
                ? "adopt-snake"
                : "adopt-bird";
      const badgeCls =
        pet.status === "Tersedia"
          ? "stock-ok"
          : pet.status === "Dipesan"
            ? "stock-low"
            : "stock-empty";
      const feeLabel = pet.fee === 0 ? "Gratis" : formatRupiah(pet.fee);
      const hasImg = pet.image && /^https?:\/\//i.test(pet.image);
      const inCart = state.cart.some((c) => c.type === "animal" && c.refId === pet.id);
      return `
        <article class="adopt-card">
          <div class="adopt-banner ${cls} ${hasImg ? "has-image" : ""}">
            ${
              hasImg
                ? `<img class="adopt-photo" src="${escapeHtml(pet.image)}" alt="${escapeHtml(pet.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.classList.remove('has-image');this.parentElement.classList.add('img-fallback');">`
                : ""
            }
            <div class="adopt-avatar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="7.5" cy="9" r="2"></circle>
                <circle cx="16.5" cy="9" r="2"></circle>
                <circle cx="12" cy="6.5" r="1.8"></circle>
                <path d="M12 19c-3 0-5-1.9-5-4.3 0-2.5 2.2-4.2 5-4.2s5 1.7 5 4.2c0 2.4-2 4.3-5 4.3Z"></path>
              </svg>
            </div>
            <div class="visual-meta">
              <span class="stock-badge ${badgeCls}">${escapeHtml(pet.status)}</span>
              <span class="sku-code">${escapeHtml(pet.id)}</span>
            </div>
          </div>
          <div class="adopt-body">
            <h3>${escapeHtml(pet.name)}</h3>
            <div class="adopt-meta">${escapeHtml(pet.species)} • ${escapeHtml(pet.age)}</div>
            <div class="adopt-footer">
              <strong class="product-price" style="font-size:0.9rem;">${feeLabel}</strong>
              <button type="button" class="btn-add-cart" data-order-pet="${escapeHtml(pet.id)}" ${pet.status !== "Tersedia" || inCart ? "disabled" : ""}>
                ${inCart ? "Di Keranjang" : pet.status === "Tersedia" ? "+ Pesan Hewan" : escapeHtml(pet.status)}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-order-pet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pet = state.adoptable.find((a) => a.id === btn.dataset.orderPet);
      if (!pet || pet.status !== "Tersedia") {
        showToast("Hewan sedang tidak tersedia.");
        return;
      }
      if (state.cart.some((c) => c.type === "animal" && c.refId === pet.id)) {
        showToast(`${pet.name} sudah ada di keranjang.`);
        return;
      }
      state.cart.push({
        key: `HWN-${pet.id}`,
        type: "animal",
        refId: pet.id,
        title: `Hewan: ${pet.name} (${pet.species})`,
        subtitle: `${pet.id} • ${pet.age}`,
        price: Number(pet.fee) || 0,
        qty: 1
      });
      saveState();
      updateHeaderAuthAndCart();
      renderCart();
      renderAdoptView();
      showToast(`${pet.name} (${pet.id}) ditambahkan ke keranjang.`);
    });
  });
}

let cartDrawerStep = "items";

  function setCartStep(step) {
    cartDrawerStep = step === "checkout" && state.cart.length > 0 ? "checkout" : "items";
    const isCheckout = cartDrawerStep === "checkout";
    const stepItems = document.getElementById("cartStepItems");
    const stepCheckout = document.getElementById("checkoutForm");
    const backBtn = document.getElementById("btnBackToCart");
    const titleEl = document.getElementById("cartDrawerTitle");

    if (stepItems) stepItems.classList.toggle("hidden", isCheckout);
    if (stepCheckout) stepCheckout.classList.toggle("hidden", !isCheckout);
    if (backBtn) backBtn.classList.toggle("hidden", !isCheckout);
    if (titleEl) titleEl.textContent = isCheckout ? "Checkout & Pembayaran" : "Keranjang Transaksi";
    if (isCheckout) syncCheckoutMethodUI();
  }

  function renderCart() {
    const wrap = document.getElementById("cartItemsContainer");
    const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
    const totalPrice = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);

    document.getElementById("cartSummaryText").textContent = `${totalQty} item dipilih`;
    document.getElementById("cartSubtotal").textContent = formatRupiah(totalPrice);
    document.getElementById("cartGrandTotal").textContent = formatRupiah(totalPrice);
    document.getElementById("chkSummaryCount").textContent = `${totalQty} item dipilih`;
    document.getElementById("chkSummaryTotal").textContent = formatRupiah(totalPrice);
    document.getElementById("btnGoCheckout").disabled = state.cart.length === 0;
    document.getElementById("btnCheckout").disabled = state.cart.length === 0;

    if (state.cart.length === 0 && cartDrawerStep === "checkout") {
      setCartStep("items");
    }

    if (state.cart.length === 0) {
      wrap.innerHTML = `<div class="empty-inline">Keranjang masih kosong.<br>Tambahkan produk atau layanan grooming untuk memulai transaksi.</div>`;
      return;
    }

    wrap.innerHTML = state.cart
      .map(
        (item) => `
        <div class="cart-item">
          <div class="cart-item-info">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.subtitle)}</span>
            <span class="cart-item-price">${formatRupiah(item.price * item.qty)}</span>
          </div>
          <div class="cart-qty-ctrl">
            ${item.type === "product"
            ? `<button type="button" class="qty-btn" data-qty-dec="${escapeHtml(item.key)}">-</button>
                   <span style="min-width:18px;text-align:center;font-weight:700;font-size:0.85rem;">${item.qty}</span>
                   <button type="button" class="qty-btn" data-qty-inc="${escapeHtml(item.key)}">+</button>`
            : `<span class="mini-tag brand-tag">1x</span>`
          }
            <button type="button" class="btn-danger-soft" data-remove-key="${escapeHtml(item.key)}" style="padding:4px 8px;">&times;</button>
          </div>
        </div>
      `
      )
      .join("");

    wrap.querySelectorAll("[data-qty-inc]").forEach((btn) => {
      btn.addEventListener("click", () => updateCartQty(btn.dataset.qtyInc, 1));
    });
    wrap.querySelectorAll("[data-qty-dec]").forEach((btn) => {
      btn.addEventListener("click", () => updateCartQty(btn.dataset.qtyDec, -1));
    });
    wrap.querySelectorAll("[data-remove-key]").forEach((btn) => {
      btn.addEventListener("click", () => removeCartItem(btn.dataset.removeKey));
    });
  }

  function updateCartQty(key, delta) {
    const item = state.cart.find((i) => i.key === key);
    if (!item) return;
    if (item.type === "product" && delta > 0) {
      const product = state.products.find((p) => p.sku === item.refId);
      if (!product || item.qty >= product.stock) {
        showToast("Jumlah melebihi stok yang tersedia.");
        return;
      }
    }
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.key !== key);
    }
    saveState();
    updateHeaderAuthAndCart();
    renderCart();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveState();
    updateHeaderAuthAndCart();
    renderCart();
    updateGroomingSlotUI();
    renderAdoptView();
  }

  function openCartDrawer() {
    if (state.currentUser) {
      const nameInput = document.getElementById("chkName");
      const phoneInput = document.getElementById("chkPhone");
      const addressInput = document.getElementById("chkAddress");
      if (!nameInput.value) nameInput.value = state.currentUser.name;
      if (!phoneInput.value) phoneInput.value = state.currentUser.phone || "";
      if (addressInput && !addressInput.value) addressInput.value = state.currentUser.address || "";
    }
    renderCart();
    setCartStep("items");
    document.getElementById("cartBackdrop").classList.remove("hidden");
    document.getElementById("cartDrawer").classList.remove("hidden");
  }

  function closeCartDrawer() {
    document.getElementById("cartBackdrop").classList.add("hidden");
    document.getElementById("cartDrawer").classList.add("hidden");
  }

  function showReceipt(order) {
    const itemsHtml = order.items
      .map(
        (i) => `
        <div class="receipt-item-row">
          <div>
            <div><strong>${escapeHtml(i.title)}</strong></div>
            <div style="font-size:0.74rem;color:#64748b;">${i.qty} x ${formatRupiah(i.price)}</div>
          </div>
          <div>${formatRupiah(i.price * i.qty)}</div>
        </div>
      `
      )
      .join("");

    const extraMetaRows = [
      order.paymentId ? `<div><span>ID Pembayaran</span><strong style="font-family:'JetBrains Mono',monospace;">${escapeHtml(order.paymentId)}</strong></div>` : "",
      order.customerAddress ? `<div><span>Alamat</span><span style="text-align:right;max-width:60%;">${escapeHtml(order.customerAddress)}</span></div>` : "",
      order.vaNumber ? `<div><span>No. VA (${escapeHtml(order.vaBank || "")})</span><strong style="font-family:'JetBrains Mono',monospace;">${escapeHtml(formatVaDisplay(order.vaNumber))}</strong></div>` : "",
      order.paymentRef ? `<div><span>Ref. Bayar</span><span>${escapeHtml(order.paymentRef)}</span></div>` : "",
      order.status === "Menunggu Pembayaran" && order.expiresAt
        ? `<div><span>Batas Bayar</span><strong style="color:#b45309;">${escapeHtml(formatDateTimeId(order.expiresAt))}</strong></div>`
        : "",
      order.paidAt
        ? `<div><span>Waktu Lunas</span><span>${escapeHtml(formatDateTimeId(order.paidAt))}</span></div>`
        : ""
    ].join("");

    const footText =
      order.status === "Menunggu Pembayaran"
        ? `Segera selesaikan pembayaran sebelum ${escapeHtml(formatDateTimeId(order.expiresAt))}.`
        : order.status === "Kedaluwarsa"
          ? "Pesanan ini telah kedaluwarsa melewati batas waktu 1 jam."
          : order.status === "Dibatalkan"
            ? "Pesanan ini telah dibatalkan."
            : "Terima kasih telah berbelanja di PetWorld.<br>Simpan struk ini sebagai bukti transaksi sah.";

    document.getElementById("receiptContent").innerHTML = `
    <div class="receipt-header">
      <h3>PetWorld</h3>
      <p>Sistem Informasi Manajemen PetShop • Kelompok 6</p>
      <p>Struk Pembayaran Resmi</p>
    </div>
    <div class="receipt-meta">
      <div><span>No. Struk</span><strong>${escapeHtml(order.id)}</strong></div>
      <div><span>Tanggal</span><span>${escapeHtml(order.date)}</span></div>
      <div><span>Pelanggan</span><span>${escapeHtml(order.customerName)}</span></div>
      <div><span>Telepon</span><span>${escapeHtml(order.phone)}</span></div>
      <div><span>Metode Bayar</span><span>${escapeHtml(order.paymentMethod)}</span></div>
      ${extraMetaRows}
      <div><span>Status</span><strong>${escapeHtml(order.status)}</strong></div>
    </div>
    <div class="receipt-items">${itemsHtml}</div>
    <div class="receipt-total">
      <span>TOTAL BAYAR</span>
      <span>${formatRupiah(order.total)}</span>
    </div>
    <p class="receipt-foot">${footText}</p>
  `;
    document.getElementById("receiptBackdrop").classList.remove("hidden");
  }

  function renderHistoryView() {
    document.getElementById("myPetsCount").textContent = `${state.userPets.length} hewan`;
    const petsGrid = document.getElementById("myPetsGrid");
    if (state.userPets.length === 0) {
      petsGrid.innerHTML = `<div class="empty-inline">Belum ada hewan peliharaan terdaftar.</div>`;
    } else {
    petsGrid.innerHTML = state.userPets
      .map((pet) => {
        const hasImg = pet.image && /^https?:\/\//i.test(pet.image);
        return `
          <div class="pet-item-card">
            <div class="pet-item-row">
              ${
                hasImg
                  ? `<img class="pet-item-photo" src="${escapeHtml(pet.image)}" alt="${escapeHtml(pet.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';">`
                  : ""
              }
              <div class="pet-item-info">
                <div class="pet-item-top">
                  <strong>${escapeHtml(pet.name)}</strong>
                  <span class="mini-tag brand-tag">${escapeHtml(pet.species)}</span>
                </div>
                <span class="sku-code" style="font-size:0.7rem;">${escapeHtml(pet.id)}</span>
                <span style="font-size:0.84rem;color:#475569;">Usia: ${escapeHtml(pet.age)}</span>
              </div>
            </div>
            <div class="table-actions" style="margin-top:8px;">
              <button type="button" class="btn-outline btn-sm" data-edit-pet="${escapeHtml(pet.id)}">Edit</button>
              <button type="button" class="btn-danger-soft" data-delete-pet="${escapeHtml(pet.id)}">Hapus</button>
            </div>
          </div>
        `;
      })
      .join("");
    petsGrid.querySelectorAll("[data-edit-pet]").forEach((btn) => {
      btn.addEventListener("click", () => openPetFormModal(btn.dataset.editPet));
    });
    petsGrid.querySelectorAll("[data-delete-pet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.userPets = state.userPets.filter((p) => p.id !== btn.dataset.deletePet);
        saveState();
        renderHistoryView();
        showToast("Data hewan dihapus.");
      });
    });
  }

    document.getElementById("ordersCount").textContent = `${state.orders.length} transaksi`;
    const ordersBody = document.getElementById("ordersTableBody");
    if (state.orders.length === 0) {
      ordersBody.innerHTML = `<tr><td colspan="7" class="empty-inline">Belum ada transaksi yang selesai.</td></tr>`;
    } else {
      ordersBody.innerHTML = state.orders
        .map((o) => {
          const isPending = o.status === "Menunggu Pembayaran";
          const cd = isPending && o.expiresAt ? formatCountdown(o.expiresAt, Date.now()) : null;
          return `
          <tr>
            <td><span class="sku-code">${escapeHtml(o.id)}</span></td>
            <td>${escapeHtml(o.date)}</td>
            <td>${o.items.reduce((s, i) => s + i.qty, 0)} item</td>
            <td>
              <div>${escapeHtml(o.paymentMethod)}</div>
              ${o.vaNumber ? `<div class="sku-code" style="font-size:0.7rem;color:#64748b;">${escapeHtml(formatVaDisplay(o.vaNumber))}</div>` : ""}
            </td>
            <td><strong>${formatRupiah(o.total)}</strong></td>
            <td>
              <div><span class="stock-badge ${getOrderStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span></div>
              ${cd ? `<span class="countdown-pill ${cd.level === "critical" ? "critical" : ""}" data-countdown-order="${escapeHtml(o.id)}">Sisa ${cd.shortText}</span>` : ""}
            </td>
            <td>
              <div class="table-actions">
                ${isPending ? `<button type="button" class="btn-pay-sm" data-pay-order="${escapeHtml(o.id)}">Bayar</button>` : ""}
                <button type="button" class="btn-outline btn-sm" data-view-receipt="${escapeHtml(o.id)}">Struk</button>
              </div>
            </td>
          </tr>
        `;
        })
        .join("");
      ordersBody.querySelectorAll("[data-pay-order]").forEach((btn) => {
        btn.addEventListener("click", () => openPaymentModal(btn.dataset.payOrder));
      });
      ordersBody.querySelectorAll("[data-view-receipt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const order = state.orders.find((o) => o.id === btn.dataset.viewReceipt);
          if (order) showReceipt(order);
        });
      });
    }

    document.getElementById("groomHistoryCount").textContent = `${state.groomingBookings.length} booking`;
    const groomWrap = document.getElementById("groomHistoryList");
    if (state.groomingBookings.length === 0) {
      groomWrap.innerHTML = `<div class="empty-inline">Belum ada jadwal grooming.</div>`;
    } else {
      groomWrap.innerHTML = state.groomingBookings
        .map(
          (g) => `
          <div class="mini-list-item">
            <div>
              <strong>${escapeHtml(g.packageName)} — ${escapeHtml(g.petName)}</strong>
              <span>${escapeHtml(g.date)} • ${escapeHtml(g.time)} WIB • ${escapeHtml(g.species)}</span>
            </div>
            <span class="stock-badge ${getOrderStatusBadgeClass(g.status)}">${escapeHtml(g.status)}</span>
          </div>
        `
        )
        .join("");
    }

}

  function renderAdminView() {
    const isAdmin = state.currentUser && state.currentUser.role === "admin";
    document.getElementById("adminLocked").classList.toggle("hidden", isAdmin);
    document.getElementById("adminContent").classList.toggle("hidden", !isAdmin);
    if (!isAdmin) return;

    expireOverdueOrders(true);
    const paidRevenue = state.orders
      .filter((o) => o.status === "Selesai" || o.status === "Diproses")
      .reduce((s, o) => s + o.total, 0);
    const pendingCount = state.orders.filter((o) => o.status === "Menunggu Pembayaran").length;
    const ready = state.products.filter((p) => p.stock > 0).length;
    document.getElementById("adminKpis").innerHTML = `
    <div class="kpi-tile"><div class="kpi-label">Total Produk</div><div class="kpi-val">${state.products.length}</div></div>
    <div class="kpi-tile"><div class="kpi-label">Siap Dipesan</div><div class="kpi-val">${ready}</div></div>
    <div class="kpi-tile"><div class="kpi-label">Total Transaksi</div><div class="kpi-val">${state.orders.length}${pendingCount > 0 ? ` <small style="font-size:0.75rem;color:#b45309;font-weight:700;">(${pendingCount} tunggu)</small>` : ""}</div></div>
    <div class="kpi-tile"><div class="kpi-label">Pendapatan Lunas</div><div class="kpi-val">${formatRupiah(paidRevenue)}</div></div>
  `;

    document.querySelectorAll("#adminSubtabs .subtab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.subtab === activeAdminSubtab);
    });
    document.querySelectorAll(".admin-subview").forEach((view) => {
      view.classList.toggle("hidden", view.id !== `admin-sub-${activeAdminSubtab}`);
    });

    const pBody = document.getElementById("adminProductsBody");
    pBody.innerHTML = state.products
      .map(
        (p) => `
        <tr>
          <td><span class="sku-code">${escapeHtml(p.sku)}</span></td>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td>${escapeHtml(p.category)}</td>
          <td>${escapeHtml(p.weight || "-")}</td>
          <td>${escapeHtml(p.animal)}</td>
          <td>${formatRupiah(p.price)}</td>
          <td><span class="stock-badge ${getStockBadge(p.stock).cls}">${p.stock}</span></td>
          <td>
            <div class="table-actions">
              <button type="button" class="btn-outline btn-sm" data-edit-sku="${escapeHtml(p.sku)}">Edit</button>
              <button type="button" class="btn-danger-soft" data-del-sku="${escapeHtml(p.sku)}">Hapus</button>
            </div>
          </td>
        </tr>
      `
      )
      .join("");

    pBody.querySelectorAll("[data-edit-sku]").forEach((btn) => {
      btn.addEventListener("click", () => openAdminProductModal(btn.dataset.editSku));
    });
    pBody.querySelectorAll("[data-del-sku]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.products = state.products.filter((p) => p.sku !== btn.dataset.delSku);
        saveState();
        renderProducts();
        renderAdminView();
        showToast("Produk dihapus dari katalog.");
      });
    });

    // Master switcher panels (Produk / Hewan / Layanan)
    document.querySelectorAll("#masterSwitcher .pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.master === activeMasterTab);
    });
    document.getElementById("master-panel-produk").classList.toggle("hidden", activeMasterTab !== "produk");
    document.getElementById("master-panel-hewan").classList.toggle("hidden", activeMasterTab !== "hewan");
    document.getElementById("master-panel-layanan").classList.toggle("hidden", activeMasterTab !== "layanan");
    const ctxAddBtn = document.getElementById("btnMasterAddContext");
    if (ctxAddBtn) {
      ctxAddBtn.textContent =
        activeMasterTab === "hewan"
          ? "+ Tambah Hewan"
          : activeMasterTab === "layanan"
            ? "+ Tambah Layanan"
            : "+ Tambah Produk";
    }

  const aaBody = document.getElementById("adminAdoptMasterBody");
  if (aaBody) {
    aaBody.innerHTML = state.adoptable
      .map(
        (pet) => `
          <tr>
            <td><span class="sku-code">${escapeHtml(pet.id)}</span></td>
            <td><strong>${escapeHtml(pet.name)}</strong></td>
            <td>${escapeHtml(pet.species)}</td>
            <td>${escapeHtml(pet.age)}</td>
            <td>${pet.fee === 0 ? "Gratis" : formatRupiah(pet.fee)}</td>
            <td><span class="stock-badge ${pet.status === "Tersedia" ? "stock-ok" : pet.status === "Dipesan" ? "stock-low" : "stock-empty"}">${escapeHtml(pet.status)}</span></td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn-outline btn-sm" data-edit-adopt="${escapeHtml(pet.id)}">Edit</button>
                <button type="button" class="btn-danger-soft" data-del-adopt="${escapeHtml(pet.id)}">Hapus</button>
              </div>
            </td>
          </tr>
        `
      )
      .join("");
    aaBody.querySelectorAll("[data-edit-adopt]").forEach((btn) => {
      btn.addEventListener("click", () => openAdminAdoptModal(btn.dataset.editAdopt));
    });
    aaBody.querySelectorAll("[data-del-adopt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.adoptable = state.adoptable.filter((a) => a.id !== btn.dataset.delAdopt);
        saveState();
        renderAdoptView();
        renderAdminView();
        showToast("Data hewan dihapus.");
      });
    });
  }

    const agBody = document.getElementById("adminGroomMasterBody");
    if (agBody) {
      agBody.innerHTML = state.groomingPackages
        .map(
          (pkg) => `
          <tr>
            <td><span class="sku-code">${escapeHtml(pkg.id)}</span></td>
            <td><strong>${escapeHtml(pkg.name)}</strong></td>
            <td>${escapeHtml(pkg.duration)}</td>
            <td><strong>${formatRupiah(pkg.price)}</strong></td>
            <td style="font-size:0.78rem;color:#475569;">${escapeHtml(pkg.items.join(" • "))}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn-outline btn-sm" data-edit-groom="${escapeHtml(pkg.id)}">Edit</button>
                <button type="button" class="btn-danger-soft" data-del-groom="${escapeHtml(pkg.id)}">Hapus</button>
              </div>
            </td>
          </tr>
        `
        )
        .join("");
      agBody.querySelectorAll("[data-edit-groom]").forEach((btn) => {
        btn.addEventListener("click", () => openAdminGroomModal(btn.dataset.editGroom));
      });
      agBody.querySelectorAll("[data-del-groom]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state.groomingPackages.length <= 1) {
            showToast("Minimal harus ada 1 layanan grooming aktif.");
            return;
          }
          state.groomingPackages = state.groomingPackages.filter((g) => g.id !== btn.dataset.delGroom);
          saveState();
          renderGroomingView();
          renderAdminView();
          showToast("Layanan grooming dihapus.");
        });
      });
    }

    const oBody = document.getElementById("adminOrdersBody");
    if (state.orders.length === 0) {
      oBody.innerHTML = `<tr><td colspan="8" class="empty-inline">Belum ada transaksi masuk.</td></tr>`;
    } else {
      oBody.innerHTML = state.orders
        .map((o) => {
          const isPending = o.status === "Menunggu Pembayaran";
          const cd = isPending && o.expiresAt ? formatCountdown(o.expiresAt, Date.now()) : null;
          const hasProof = Boolean(o.proofData || o.paymentRef);
          return `
          <tr>
            <td>
              <div><span class="sku-code">${escapeHtml(o.id)}</span></div>
              ${o.paymentId ? `<div class="sku-code" style="font-size:0.68rem;color:#64748b;">${escapeHtml(o.paymentId)}</div>` : ""}
            </td>
            <td>${escapeHtml(o.customerName)}</td>
            <td>${escapeHtml(o.date)}</td>
            <td>
              <div>${escapeHtml(o.paymentMethod)}</div>
              ${o.vaNumber ? `<div class="sku-code" style="font-size:0.7rem;color:#64748b;">${escapeHtml(formatVaDisplay(o.vaNumber))}</div>` : ""}
            </td>
            <td><strong>${formatRupiah(o.total)}</strong></td>
            <td>
              ${hasProof
              ? `<button type="button" class="btn-outline btn-sm" data-view-proof="${escapeHtml(o.id)}">Bukti</button>`
              : `<span style="font-size:0.76rem;color:#94a3b8;">-</span>`
            }
            </td>
            <td>
              <select data-order-status="${escapeHtml(o.id)}">
                ${["Menunggu Pembayaran", "Diproses", "Selesai", "Kedaluwarsa", "Dibatalkan"]
              .map((st) => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
              </select>
              ${cd ? `<div><span class="countdown-pill ${cd.level === "critical" ? "critical" : ""}" data-countdown-order="${escapeHtml(o.id)}">Sisa ${cd.shortText}</span></div>` : ""}
            </td>
            <td>
              <div class="table-actions">
                ${isPending ? `<button type="button" class="btn-pay-sm" data-admin-verify="${escapeHtml(o.id)}">Verifikasi</button>` : ""}
                <button type="button" class="btn-outline btn-sm" data-admin-receipt="${escapeHtml(o.id)}">Struk</button>
              </div>
            </td>
          </tr>
        `;
        })
        .join("");
      oBody.querySelectorAll("[data-view-proof]").forEach((btn) => {
        btn.addEventListener("click", () => openProofModal(btn.dataset.viewProof));
      });
      oBody.querySelectorAll("[data-admin-verify]").forEach((btn) => {
        btn.addEventListener("click", () => verifyPayment(btn.dataset.adminVerify));
      });
      oBody.querySelectorAll("[data-order-status]").forEach((sel) => {
        sel.addEventListener("change", () => {
          const order = state.orders.find((o) => o.id === sel.dataset.orderStatus);
          if (!order) return;
          const nextStatus = sel.value;
          if (order.stockRestored && (nextStatus === "Selesai" || nextStatus === "Diproses" || nextStatus === "Menunggu Pembayaran")) {
            showToast(`Stok pesanan ${order.id} sudah dikembalikan sebelumnya.`);
            sel.value = order.status;
            return;
          }
          if (nextStatus === "Kedaluwarsa" || nextStatus === "Dibatalkan") {
            order.status = nextStatus;
            restoreOrderStockAndBookings(order, nextStatus);
          } else if (nextStatus === "Selesai" || nextStatus === "Diproses") {
            order.status = nextStatus;
            if (!order.paidAt) order.paidAt = Date.now();
            state.groomingBookings.forEach((g) => {
              if (g.orderId === order.id && g.status === "Menunggu Pembayaran") {
                g.status = "Menunggu";
              }
            });
          } else {
            order.status = nextStatus;
          }
          saveState();
          renderProducts();
          renderGroomingView();
          renderAdminView();
          showToast(`Status ${order.id} diperbarui ke ${nextStatus}.`);
        });
      });
      oBody.querySelectorAll("[data-admin-receipt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const order = state.orders.find((o) => o.id === btn.dataset.adminReceipt);
          if (order) showReceipt(order);
        });
      });
    }

    renderAdminPoSection();
    renderAdminReportsSection();

    const gBody = document.getElementById("adminGroomingBody");
    if (state.groomingBookings.length === 0) {
      gBody.innerHTML = `<tr><td colspan="6" class="empty-inline">Belum ada jadwal grooming.</td></tr>`;
    } else {
      gBody.innerHTML = state.groomingBookings
        .map(
          (g) => `
          <tr>
            <td><span class="sku-code">${escapeHtml(g.id)}</span></td>
            <td>${escapeHtml(g.ownerName)}</td>
            <td>${escapeHtml(g.petName)} (${escapeHtml(g.species)})</td>
            <td>${escapeHtml(g.packageName)}</td>
            <td>${escapeHtml(g.date)} • ${escapeHtml(g.time)}</td>
            <td>
              <select data-groom-status="${escapeHtml(g.id)}">
                ${["Menunggu Pembayaran", "Menunggu", "Dikerjakan", "Selesai", "Kedaluwarsa", "Dibatalkan"]
              .map((st) => `<option value="${st}" ${g.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
              </select>
            </td>
          </tr>
        `
        )
        .join("");
      gBody.querySelectorAll("[data-groom-status]").forEach((sel) => {
        sel.addEventListener("change", () => {
          const booking = state.groomingBookings.find((g) => g.id === sel.dataset.groomStatus);
          if (booking) {
            booking.status = sel.value;
            saveState();
            showToast(`Status booking ${booking.id} diperbarui.`);
          }
        });
      });
    }

}

  function verifyPayment(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    if (order.status !== "Menunggu Pembayaran") {
      showToast(`Pesanan ${order.id} sudah berstatus ${order.status}.`);
      return;
    }
    // Pencocokan tagihan (SD-03 verifyPayment(ID_Pesanan, Total_Harga))
    const expected = Number(order.total);
    const input = window.prompt(
      `Verifikasi tagihan ${order.id} (${order.paymentId || "-"}).\nMasukkan nominal yang diterima (tagihan: ${formatRupiah(expected)}):`,
      String(expected)
    );
    if (input === null) return;
    const paidAmount = Number(String(input).replace(/\D/g, ""));
    if (paidAmount !== expected) {
      showToast(`Nominal tidak cocok! Diterima ${formatRupiah(paidAmount)}, seharusnya ${formatRupiah(expected)}.`);
      return;
    }
    markOrderPaid(order, "Verifikasi Admin");
    showToast(`Tagihan ${order.id} cocok & diverifikasi lunas.`);
  }

  function openProofModal(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    document.getElementById("proofModalTitle").textContent = `Bukti Pembayaran ${order.id}`;
    document.getElementById("proofModalBody").innerHTML = `
    <div class="stack-form">
      <div class="pm-meta-grid">
        <div><strong>ID Pembayaran</strong><br><span class="sku-code">${escapeHtml(order.paymentId || "-")}</span></div>
        <div><strong>Total Tagihan</strong><br><strong>${formatRupiah(order.total)}</strong></div>
        <div><strong>No. Referensi</strong><br>${escapeHtml(order.paymentRef || "-")}</div>
        <div><strong>Status</strong><br><span class="stock-badge ${getOrderStatusBadgeClass(order.status)}">${escapeHtml(order.status)}</span></div>
      </div>
      ${order.proofData
        ? `<img src="${order.proofData}" alt="Bukti pembayaran ${escapeHtml(order.id)}" class="proof-preview-img">`
        : `<div class="empty-inline">Tidak ada lampiran gambar bukti pembayaran (hanya nomor referensi).</div>`
      }
      ${order.status === "Menunggu Pembayaran"
        ? `<button type="button" class="btn-primary full-width" id="btnProofVerifyNow">Cocokkan &amp; Verifikasi Lunas</button>`
        : ""
      }
    </div>
  `;
    const vBtn = document.getElementById("btnProofVerifyNow");
    if (vBtn) {
      vBtn.addEventListener("click", () => {
        closeModals();
        verifyPayment(order.id);
      });
    }
    openModal("proofModal");
  }

  function getPoStatusBadgeClass(status) {
    if (status === "Selesai (Layak)") return "stock-ok";
    if (status === "Ditolak (Tidak Layak)") return "stock-empty";
    if (status === "Diterima (Perlu Inspeksi)") return "stock-low";
    return "stock-expired";
  }

  function renderSupplierView() {
    const isSupplier = state.currentUser && state.currentUser.role === "supplier";
    document.getElementById("supplierLocked").classList.toggle("hidden", isSupplier);
    document.getElementById("supplierContent").classList.toggle("hidden", !isSupplier);
    if (!isSupplier) return;

    const supId = state.currentUser.supplierId || "SUP-001";
    document.getElementById("supplierSubtitle").textContent = `Supplier aktif: ${state.currentUser.name} (${supId}) — Konfirmasi PO dan kirim informasi resi pengiriman.`;

    const list = state.purchaseOrders.filter((po) => po.supplierId === supId);
    const needConfirm = list.filter((po) => po.status === "Menunggu Konfirmasi Supplier").length;
    const shipping = list.filter((po) => po.status === "Dikirim").length;
    const done = list.filter((po) => po.status.startsWith("Selesai") || po.status.startsWith("Diterima")).length;

    document.getElementById("supplierKpis").innerHTML = `
    <div class="kpi-tile"><div class="kpi-label">Total PO Masuk</div><div class="kpi-val">${list.length}</div></div>
    <div class="kpi-tile"><div class="kpi-label">Perlu Konfirmasi</div><div class="kpi-val">${needConfirm}</div></div>
    <div class="kpi-tile"><div class="kpi-label">Dalam Pengiriman</div><div class="kpi-val">${shipping}</div></div>
    <div class="kpi-tile"><div class="kpi-label">Diterima Admin</div><div class="kpi-val">${done}</div></div>
  `;
    document.getElementById("supplierPoCount").textContent = `${list.length} PO`;

    const body = document.getElementById("supplierPoBody");
    if (list.length === 0) {
      body.innerHTML = `<tr><td colspan="7" class="empty-inline">Belum ada Purchase Order masuk untuk supplier ini.</td></tr>`;
      return;
    }

    body.innerHTML = list
      .map(
        (po) => `
        <tr>
          <td><span class="sku-code">${escapeHtml(po.id)}</span></td>
          <td>${escapeHtml(po.orderDate)}</td>
          <td><strong>${escapeHtml(po.productName)}</strong><br><span class="sku-code">${escapeHtml(po.sku)}</span></td>
          <td>${po.qty} unit</td>
          <td>${po.trackingNo ? `Resi: <strong>${escapeHtml(po.trackingNo)}</strong><br><span style="font-size:0.75rem;color:#64748b;">ETA: ${escapeHtml(po.eta || "-")}</span>` : `<span style="color:#94a3b8;font-size:0.8rem;">Belum dikirim</span>`}</td>
          <td><span class="stock-badge ${getPoStatusBadgeClass(po.status)}">${escapeHtml(po.status)}</span></td>
          <td>
            ${po.status === "Menunggu Konfirmasi Supplier"
            ? `<button type="button" class="btn-pay-sm" data-sup-ship="${escapeHtml(po.id)}">Konfirmasi &amp; Kirim</button>`
            : `<span style="font-size:0.76rem;color:#64748b;">Terkirim</span>`
          }
          </td>
        </tr>
      `
      )
      .join("");

    body.querySelectorAll("[data-sup-ship]").forEach((btn) => {
      btn.addEventListener("click", () => openSupplierShipModal(btn.dataset.supShip));
    });
  }

  function renderAdminPoSection() {
    const poBody = document.getElementById("adminPoBody");
    if (!poBody) return;

    if (state.purchaseOrders.length === 0) {
      poBody.innerHTML = `<tr><td colspan="7" class="empty-inline">Belum ada Purchase Order ke supplier.</td></tr>`;
    } else {
      poBody.innerHTML = state.purchaseOrders
        .map(
          (po) => `
          <tr>
            <td><span class="sku-code">${escapeHtml(po.id)}</span></td>
            <td><strong>${escapeHtml(po.supplierName)}</strong><br><span class="sku-code">${escapeHtml(po.supplierId)}</span></td>
            <td>${escapeHtml(po.productName)}<br><span class="sku-code">${escapeHtml(po.sku)}</span></td>
            <td><strong>${po.qty}</strong> unit</td>
            <td style="font-size:0.78rem;">
              ${po.trackingNo ? `Resi: <strong>${escapeHtml(po.trackingNo)}</strong><br>ETA: ${escapeHtml(po.eta || "-")}` : "Menunggu pengiriman supplier"}
              ${po.receivedDate ? `<br>Diterima: ${escapeHtml(po.receivedDate)}` : ""}
            </td>
            <td>
              <span class="stock-badge ${getPoStatusBadgeClass(po.status)}">${escapeHtml(po.status)}</span>
              ${po.inspectionNote ? `<div style="font-size:0.73rem;color:#475569;margin-top:4px;">${escapeHtml(po.inspectionNote)}</div>` : ""}
            </td>
            <td>
              <div class="table-actions">
                ${po.status === "Dikirim"
              ? `<button type="button" class="btn-outline btn-sm" data-po-receive="${escapeHtml(po.id)}">Catat Terima</button>`
              : po.status === "Diterima (Perlu Inspeksi)"
                ? `<button type="button" class="btn-pay-sm" data-po-inspect="${escapeHtml(po.id)}">Periksa Barang</button>`
                : `<span style="font-size:0.75rem;color:#64748b;">-</span>`
            }
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      poBody.querySelectorAll("[data-po-receive]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const po = state.purchaseOrders.find((x) => x.id === btn.dataset.poReceive);
          if (!po) return;
          po.status = "Diterima (Perlu Inspeksi)";
          po.receivedDate = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
          saveState();
          renderAdminView();
          renderSupplierView();
          showToast(`Penerimaan ${po.id} dicatat. Lanjutkan pemeriksaan kelayakan barang.`);
        });
      });

      poBody.querySelectorAll("[data-po-inspect]").forEach((btn) => {
        btn.addEventListener("click", () => openAdminInspectModal(btn.dataset.poInspect));
      });
    }

    document.getElementById("inspectionLogCount").textContent = `${state.inspections.length} log`;
    const inspBody = document.getElementById("adminInspectionBody");
    if (state.inspections.length === 0) {
      inspBody.innerHTML = `<tr><td colspan="7" class="empty-inline">Belum ada log pemeriksaan barang.</td></tr>`;
    } else {
      inspBody.innerHTML = state.inspections
        .map(
          (log) => `
          <tr>
            <td><span class="sku-code">${escapeHtml(log.id)}</span></td>
            <td><span class="sku-code">${escapeHtml(log.poId)}</span></td>
            <td>${escapeHtml(log.productName)} (${escapeHtml(log.sku)})</td>
            <td>${log.qty} unit</td>
            <td><span class="stock-badge ${log.result === "Layak" ? "stock-ok" : "stock-empty"}">${escapeHtml(log.result)}</span></td>
            <td>${escapeHtml(log.date)}</td>
            <td style="font-size:0.78rem;color:#475569;">${escapeHtml(log.note)}</td>
          </tr>
        `
        )
        .join("");
    }
  }

  function buildReportData(type) {
    if (type === "stok") {
      const totalSku = state.products.length;
      const totalUnits = state.products.reduce((s, p) => s + p.stock, 0);
      const lowCount = state.products.filter((p) => p.stock > 0 && p.stock <= 5).length;
      const assetValue = state.products.reduce((s, p) => s + p.stock * p.price, 0);
      return {
        title: "Laporan Stok Barang PetWorld",
        summary: [
          { label: "Total SKU", value: totalSku },
          { label: "Total Unit Stok", value: totalUnits },
          { label: "Stok Menipis (≤5)", value: lowCount },
          { label: "Nilai Aset Stok", value: formatRupiah(assetValue) }
        ],
        headers: ["SKU", "Nama Produk", "Kategori", "Berat", "Harga", "Stok", "Status"],
        rows: state.products.map((p) => [
          p.sku,
          p.name,
          p.category,
          p.weight || "-",
          formatRupiah(p.price),
          p.stock,
          getStockBadge(p.stock).label
        ]),
        csvRows: state.products.map((p) => [p.sku, p.name, p.category, p.weight || "-", p.price, p.stock, getStockBadge(p.stock).label])
      };
    }

    if (type === "penjualan") {
      const paidOrders = state.orders.filter((o) => o.status === "Selesai" || o.status === "Diproses");
      const revenue = paidOrders.reduce((s, o) => s + o.total, 0);
      const pending = state.orders.filter((o) => o.status === "Menunggu Pembayaran").length;
      const expired = state.orders.filter((o) => o.status === "Kedaluwarsa" || o.status === "Dibatalkan").length;
      return {
        title: "Laporan Penjualan & Transaksi PetWorld",
        summary: [
          { label: "Total Pesanan", value: state.orders.length },
          { label: "Pesanan Lunas", value: paidOrders.length },
          { label: "Menunggu Bayar", value: pending },
          { label: "Omzet Lunas", value: formatRupiah(revenue) }
        ],
        headers: ["No. Pesanan", "ID Bayar", "Tanggal", "Pelanggan", "Metode", "Total", "Status"],
        rows: state.orders.map((o) => [
          o.id,
          o.paymentId || "-",
          o.date,
          o.customerName,
          o.paymentMethod,
          formatRupiah(o.total),
          o.status
        ]),
        csvRows: state.orders.map((o) => [o.id, o.paymentId || "-", o.date, o.customerName, o.paymentMethod, o.total, o.status])
      };
    }

    const totalBooking = state.groomingBookings.length;
    const activeBooking = state.groomingBookings.filter((g) => g.status === "Menunggu" || g.status === "Dikerjakan").length;
    const doneBooking = state.groomingBookings.filter((g) => g.status === "Selesai").length;
    return {
      title: "Laporan Layanan Grooming PetWorld",
      summary: [
        { label: "Paket Aktif", value: state.groomingPackages.length },
        { label: "Total Booking", value: totalBooking },
        { label: "Booking Berjalan", value: activeBooking },
        { label: "Selesai Dilayani", value: doneBooking }
      ],
      headers: ["Kode", "No. Pesanan", "Pelanggan", "Hewan", "Paket", "Jadwal", "Status"],
      rows: state.groomingBookings.map((g) => [
        g.id,
        g.orderId || "-",
        g.ownerName,
        `${g.petName} (${g.species})`,
        g.packageName,
        `${g.date} ${g.time} WIB`,
        g.status
      ]),
      csvRows: state.groomingBookings.map((g) => [g.id, g.orderId || "-", g.ownerName, `${g.petName} (${g.species})`, g.packageName, `${g.date} ${g.time}`, g.status])
    };
  }

  function renderAdminReportsSection() {
    const container = document.getElementById("reportTableContainer");
    const cards = document.getElementById("reportSummaryCards");
    if (!container || !cards) return;

    document.querySelectorAll("#reportTypeSwitcher .pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.report === activeReportType);
    });

    const data = buildReportData(activeReportType);
    cards.innerHTML = data.summary
      .map((s) => `<div class="kpi-tile"><div class="kpi-label">${escapeHtml(s.label)}</div><div class="kpi-val" style="font-size:1.25rem;">${escapeHtml(s.value)}</div></div>`)
      .join("");

    const thead = data.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
    const tbody =
      data.rows.length === 0
        ? `<tr><td colspan="${data.headers.length}" class="empty-inline">Belum ada data untuk laporan ini.</td></tr>`
        : data.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("");

    container.innerHTML = `<table class="data-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>`;
  }

  function downloadReportCsv() {
    const data = buildReportData(activeReportType);
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [data.headers.map(esc).join(","), ...data.csvRows.map((r) => r.map(esc).join(","))];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `petworld-laporan-${activeReportType}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Laporan ${activeReportType} berhasil diunduh (CSV).`);
  }

  function printActiveReport() {
    const data = buildReportData(activeReportType);
    const printedAt = formatDateTimeId(Date.now());
    const thead = data.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
    const tbody =
      data.rows.length === 0
        ? `<tr><td colspan="${data.headers.length}" style="text-align:center;padding:12px;">Belum ada data.</td></tr>`
        : data.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("");

    const area = document.getElementById("reportPrintArea");
    area.innerHTML = `
    <div class="report-print-header">
      <h2>${escapeHtml(data.title)}</h2>
      <p>Sistem Informasi Manajemen PetShop PetWorld • Dicetak: ${escapeHtml(printedAt)}</p>
    </div>
    <table class="data-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
  `;
    document.body.classList.add("print-mode-report");
    window.print();
    setTimeout(() => document.body.classList.remove("print-mode-report"), 500);
  }

  function openAdminProductModal(sku = null) {
    const select = document.getElementById("apCategory");
    select.innerHTML = PRODUCT_CATEGORIES.filter((c) => c !== "Semua")
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join("");

    if (sku) {
      const p = state.products.find((item) => item.sku === sku);
      if (!p) return;
      document.getElementById("apModalTitle").textContent = `Edit Produk ${p.sku}`;
      document.getElementById("apOriginalSku").value = p.sku;
      document.getElementById("apSku").value = p.sku;
      document.getElementById("apName").value = p.name;
      document.getElementById("apCategory").value = p.category;
      document.getElementById("apWeight").value = p.weight || "";
      document.getElementById("apAnimal").value = p.animal;
      document.getElementById("apPrice").value = p.price;
      document.getElementById("apStock").value = p.stock;
      document.getElementById("apImage").value = p.image || "";
      document.getElementById("apDesc").value = p.desc;
    } else {
      const nextNum = String(state.products.length + 1).padStart(3, "0");
      document.getElementById("apModalTitle").textContent = "Tambah Produk Baru";
      document.getElementById("apOriginalSku").value = "";
      document.getElementById("apSku").value = `PRD-${nextNum}`;
      document.getElementById("apName").value = "";
      document.getElementById("apCategory").value = "Makanan Hewan";
      document.getElementById("apWeight").value = "";
      document.getElementById("apAnimal").value = "Kucing";
      document.getElementById("apPrice").value = "";
      document.getElementById("apStock").value = 10;
      document.getElementById("apImage").value = "";
      document.getElementById("apDesc").value = "";
    }
    openModal("adminProductModal");
  }

function openAdminAdoptModal(id = null) {
  if (id) {
    const pet = state.adoptable.find((a) => a.id === id);
    if (!pet) return;
    document.getElementById("aaModalTitle").textContent = `Edit Hewan ${pet.id}`;
    document.getElementById("aaOriginalId").value = pet.id;
    document.getElementById("aaId").value = pet.id;
    document.getElementById("aaSpecies").value = pet.species;
    document.getElementById("aaName").value = pet.name;
    document.getElementById("aaAge").value = pet.age;
    document.getElementById("aaFee").value = pet.fee;
    document.getElementById("aaImage").value = pet.image || "";
  } else {
    const nextNum = String(state.adoptable.length + 1).padStart(3, "0");
    document.getElementById("aaModalTitle").textContent = "Tambah Data Hewan";
    document.getElementById("aaOriginalId").value = "";
    document.getElementById("aaId").value = `ADP-${nextNum}`;
    document.getElementById("aaSpecies").value = "Kucing";
    document.getElementById("aaName").value = "";
    document.getElementById("aaAge").value = "";
    document.getElementById("aaFee").value = 0;
    document.getElementById("aaImage").value = "";
  }
  openModal("adminAdoptModal");
}

  function openAdminGroomModal(id = null) {
    if (id) {
      const pkg = state.groomingPackages.find((g) => g.id === id);
      if (!pkg) return;
      document.getElementById("agModalTitle").textContent = `Edit Layanan ${pkg.id}`;
      document.getElementById("agOriginalId").value = pkg.id;
      document.getElementById("agId").value = pkg.id;
      document.getElementById("agDuration").value = pkg.duration;
      document.getElementById("agName").value = pkg.name;
      document.getElementById("agPrice").value = pkg.price;
      document.getElementById("agItems").value = pkg.items.join("\n");
    } else {
      const nextNum = String(state.groomingPackages.length + 1).padStart(2, "0");
      document.getElementById("agModalTitle").textContent = "Tambah Layanan Grooming";
      document.getElementById("agOriginalId").value = "";
      document.getElementById("agId").value = `GRM-${nextNum}`;
      document.getElementById("agDuration").value = "60 menit";
      document.getElementById("agName").value = "";
      document.getElementById("agPrice").value = 90000;
      document.getElementById("agItems").value = "";
    }
    openModal("adminGroomModal");
  }

  function openAdminPoModal() {
    document.getElementById("poSupplier").innerHTML = state.suppliers
      .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${escapeHtml(s.id)})</option>`)
      .join("");
    document.getElementById("poProduct").innerHTML = state.products
      .map((p) => `<option value="${escapeHtml(p.sku)}">${escapeHtml(p.name)} — Stok saat ini: ${p.stock}</option>`)
      .join("");
    document.getElementById("poQty").value = 10;
    document.getElementById("poSupplyDate").value = new Date().toISOString().split("T")[0];
    openModal("adminPoModal");
  }

  function openAdminInspectModal(poId) {
    const po = state.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    document.getElementById("inspectPoId").value = po.id;
    document.getElementById("inspectPoLabel").textContent = `${po.id}: ${po.productName} (${po.qty} unit) dari ${po.supplierName}`;
    document.getElementById("inspectResult").value = "Layak";
    document.getElementById("inspectNote").value = "";
    openModal("adminInspectModal");
  }

  function openSupplierShipModal(poId) {
    const po = state.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    document.getElementById("shipPoId").value = po.id;
    document.getElementById("shipPoLabel").textContent = `${po.id}: Kirim ${po.qty} unit ${po.productName}`;
    document.getElementById("shipTracking").value = "";
    document.getElementById("shipEta").value = po.supplyDate || new Date().toISOString().split("T")[0];
    openModal("supplierShipModal");
  }

  function loginAccount(acc) {
    state.currentUser = {
      id: acc.id,
      email: acc.email,
      name: acc.name,
      phone: acc.phone,
      address: acc.address || "",
      role: acc.role,
      supplierId: acc.supplierId || null
    };
    saveState();
    updateHeaderAuthAndCart();
    closeModals();
    showToast(`Selamat datang, ${acc.name}.`);
    if (activeTab === "admin") renderAdminView();
    if (activeTab === "supplier") renderSupplierView();
  }

  function bindEvents() {
    document.getElementById("brandHome").addEventListener("click", (e) => {
      e.preventDefault();
      switchTab("katalog");
    });

    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("searchInput").addEventListener("input", renderProducts);
    document.getElementById("animalFilter").addEventListener("change", renderProducts);
    document.getElementById("sortSelect").addEventListener("change", renderProducts);

    document.getElementById("btnResetFilter").addEventListener("click", () => {
      document.getElementById("searchInput").value = "";
      document.getElementById("animalFilter").value = "Semua";
      document.getElementById("sortSelect").value = "default";
      activeCategory = "Semua";
      renderCategoryPills();
      renderProducts();
    });

    document.getElementById("btnCart").addEventListener("click", openCartDrawer);
    document.getElementById("btnCloseCart").addEventListener("click", closeCartDrawer);
    document.getElementById("cartBackdrop").addEventListener("click", closeCartDrawer);
    document.getElementById("btnGoCheckout").addEventListener("click", () => {
      if (state.cart.length === 0) {
        showToast("Keranjang masih kosong.");
        return;
      }
      setCartStep("checkout");
    });
    document.getElementById("btnBackToCart").addEventListener("click", () => setCartStep("items"));

    document.getElementById("btnAuth").addEventListener("click", () => {
      if (state.currentUser) {
        state.currentUser = null;
        saveState();
        updateHeaderAuthAndCart();
        renderAdminView();
        renderSupplierView();
        showToast("Berhasil keluar dari akun.");
      } else {
        openModal("authModal");
      }
    });

    document.getElementById("btnQuickAdminLogin").addEventListener("click", () => {
      loginAccount(DEMO_ACCOUNTS[1]);
    });
    document.getElementById("btnOpenAuthFromAdmin").addEventListener("click", () => openModal("authModal"));

    document.getElementById("btnQuickSupplierLogin").addEventListener("click", () => {
      loginAccount(DEMO_ACCOUNTS[2]);
    });
    document.getElementById("btnOpenAuthFromSupplier").addEventListener("click", () => openModal("authModal"));

    document.getElementById("demoCustomerBtn").addEventListener("click", () => loginAccount(DEMO_ACCOUNTS[0]));
    document.getElementById("demoAdminBtn").addEventListener("click", () => loginAccount(DEMO_ACCOUNTS[1]));
    document.getElementById("demoSupplierBtn").addEventListener("click", () => loginAccount(DEMO_ACCOUNTS[2]));

    document.getElementById("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value.trim().toLowerCase();
      const pass = document.getElementById("loginPassword").value;
      const found = DEMO_ACCOUNTS.find((a) => a.email === email && a.password === pass);
      if (!found) {
        showToast("Email atau password tidak sesuai akun demo.");
        return;
      }
      loginAccount(found);
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeModals);
    });
    document.getElementById("modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModals();
    });

    document.getElementById("groomPackage").addEventListener("change", (e) => {
      selectedGroomId = e.target.value;
      renderGroomingView();
    });

    document.getElementById("groomDate").addEventListener("change", updateGroomingSlotUI);
    document.getElementById("groomTime").addEventListener("change", updateGroomingSlotUI);

    document.getElementById("groomingForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const pkgId = document.getElementById("groomPackage").value;
      const pkg = state.groomingPackages.find((p) => p.id === pkgId);
      const petName = document.getElementById("groomPetName").value.trim();
      const species = document.getElementById("groomSpecies").value;
      const date = document.getElementById("groomDate").value;
      const time = document.getElementById("groomTime").value;
      const notes = document.getElementById("groomNotes").value.trim();
      if (!pkg || !petName) return;

      const slotInfo = getGroomingSlotStatus(date, time);
      if (slotInfo.full) {
        showToast(`Jadwal ${date} pukul ${time} WIB sudah penuh (${slotInfo.used}/${slotInfo.capacity}). Pilih sesi lain.`);
        return;
      }

      const bookingKey = `GRM-${Date.now()}`;
      state.cart.push({
        key: bookingKey,
        type: "grooming",
        refId: pkg.id,
        title: `Grooming: ${pkg.name} (${petName})`,
        subtitle: `${species} • ${date} ${time} WIB`,
        price: pkg.price,
        qty: 1,
        meta: { petName, species, date, time, notes, packageName: pkg.name }
      });
      saveState();
      updateHeaderAuthAndCart();
      renderCart();
      updateGroomingSlotUI();
      document.getElementById("groomPetName").value = "";
      document.getElementById("groomNotes").value = "";
      showToast(`Reservasi ${pkg.name} ditambahkan ke keranjang.`);
    });

    document.querySelectorAll("#adoptFilterPills .pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeAdoptSpecies = btn.dataset.species;
        document.querySelectorAll("#adoptFilterPills .pill").forEach((p) => {
          p.classList.toggle("active", p.dataset.species === activeAdoptSpecies);
        });
        renderAdoptView();
      });
    });

  document.getElementById("btnAddPet").addEventListener("click", () => openPetFormModal());

  document.getElementById("petForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const editId = document.getElementById("petEditId").value;
    const name = document.getElementById("petName").value.trim();
    const species = document.getElementById("petSpecies").value;
    const age = document.getElementById("petAge").value.trim();
    const image = document.getElementById("petImage").value.trim();

    if (editId) {
      const target = state.userPets.find((p) => p.id === editId);
      if (target) {
        target.name = name;
        target.species = species;
        target.age = age;
        target.image = image;
        showToast(`Data hewan ${target.id} diperbarui.`);
      }
    } else {
      state.userPets.push({
        id: `PET-${Date.now().toString().slice(-4)}`,
        name,
        species,
        age,
        image
      });
      showToast("Data hewan berhasil ditambahkan.");
    }
    saveState();
    closeModals();
    document.getElementById("petForm").reset();
    renderHistoryView();
  });

      document.getElementById("chkMethod").addEventListener("change", syncCheckoutMethodUI);

      document.getElementById("checkoutForm").addEventListener("submit", (e) => {
        e.preventDefault();
        if (state.cart.length === 0) return;

        const customerName = document.getElementById("chkName").value.trim();
        const phone = document.getElementById("chkPhone").value.trim();
        const customerAddress = document.getElementById("chkAddress").value.trim();
        if (!customerName || !phone || !customerAddress) {
          showToast("Lengkapi nama, nomor telepon, dan alamat pemesan terlebih dahulu.");
          return;
        }

        for (const item of state.cart) {
          if (item.type === "product") {
            const product = state.products.find((p) => p.sku === item.refId);
            if (!product || product.stock < item.qty) {
              showToast(`Stok ${item.title} tidak mencukupi.`);
              return;
            }
          }
        }
        const rawMethod = document.getElementById("chkMethod").value;
        const vaBankCode = document.getElementById("chkVaBank").value;

        const isQris = rawMethod === "QRIS Otomatis";
        const isVa = rawMethod === "Virtual Account";
        const isOnline = isQris || isVa;

        const seqNum = String(state.orders.length + 1).padStart(3, "0");
        const orderId = `INV-PW-${seqNum}`;
        const paymentId = `PAY-PW-${seqNum}`;

        state.cart.forEach((item) => {
          if (item.type === "product") {
            const product = state.products.find((p) => p.sku === item.refId);
            if (product) product.stock -= item.qty;
          } else if (item.type === "animal") {
            const pet = state.adoptable.find((a) => a.id === item.refId);
            if (pet) pet.status = isOnline ? "Dipesan" : "Terjual";
          } else if (item.type === "grooming" && item.meta) {
            state.groomingBookings.unshift({
              id: `BK-${String(state.groomingBookings.length + 1).padStart(3, "0")}`,
              orderId,
              ownerName: customerName,
              petName: item.meta.petName,
              species: item.meta.species,
              packageName: item.meta.packageName,
              date: item.meta.date,
              time: item.meta.time,
              notes: item.meta.notes,
              status: isOnline ? "Menunggu Pembayaran" : "Menunggu"
            });
          }
        });

        const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
        const nowMs = Date.now();
        const dateStr = new Date(nowMs).toLocaleString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        });

        const order = {
          id: orderId,
          paymentId,
          date: dateStr,
          createdAt: nowMs,
          expiresAt: isOnline ? nowMs + PAYMENT_CONFIG.EXPIRY_MS : null,
          paidAt: isOnline ? null : nowMs,
          customerName,
          phone,
          customerAddress,
          paymentType: isQris ? "qris" : isVa ? "va" : "cash",
          paymentMethod: isVa ? `VA ${getVaBank(vaBankCode).shortName}` : rawMethod,
          vaBank: isVa ? vaBankCode : null,
          vaNumber: isVa ? generateVaNumber(vaBankCode, orderId, phone) : null,
          qrisPayload: isQris ? buildQrisPayload({ amount: total, invoiceId: orderId }) : null,
          paymentRef: "",
          proofName: "",
          proofData: "",
          items: JSON.parse(JSON.stringify(state.cart)),
          total,
          stockRestored: false,
          status: isOnline ? "Menunggu Pembayaran" : "Selesai"
        };

        state.orders.unshift(order);
        state.cart = [];
        saveState();
        updateHeaderAuthAndCart();
        renderProducts();
        renderGroomingView();
        renderCart();
        closeCartDrawer();

        if (isOnline) {
          openPaymentModal(order.id);
          showToast(`Pesanan ${order.id} dibuat. Selesaikan pembayaran dalam 1 jam.`);
        } else {
          showReceipt(order);
          showToast(`Pembayaran tunai berhasil. Struk ${order.id} siap dicetak.`);
        }
      });

      document.getElementById("btnClosePaymentModal").addEventListener("click", closePaymentModal);
      document.getElementById("paymentBackdrop").addEventListener("click", (e) => {
        if (e.target.id === "paymentBackdrop") closePaymentModal();
      });

      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) syncFromStorageUpdate();
      });

      document.getElementById("btnPrintReceipt").addEventListener("click", () => {
        document.body.classList.remove("print-mode-report");
        window.print();
      });
      document.getElementById("btnCloseReceipt").addEventListener("click", () => {
        document.getElementById("receiptBackdrop").classList.add("hidden");
      });

      document.getElementById("btnAdminNewProduct").addEventListener("click", () => openAdminProductModal());

      document.getElementById("btnMasterAddContext").addEventListener("click", () => {
        if (activeMasterTab === "hewan") openAdminAdoptModal();
        else if (activeMasterTab === "layanan") openAdminGroomModal();
        else openAdminProductModal();
      });

      document.querySelectorAll("#masterSwitcher .pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeMasterTab = btn.dataset.master;
          renderAdminView();
        });
      });

      document.querySelectorAll("#reportTypeSwitcher .pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeReportType = btn.dataset.report;
          renderAdminReportsSection();
        });
      });

      document.getElementById("btnDownloadReportCsv").addEventListener("click", downloadReportCsv);
      document.getElementById("btnPrintReport").addEventListener("click", printActiveReport);
      document.getElementById("btnAdminNewPo").addEventListener("click", openAdminPoModal);

      document.querySelectorAll("#adminSubtabs .subtab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeAdminSubtab = btn.dataset.subtab;
          renderAdminView();
        });
      });

      document.getElementById("adminProductForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const originalSku = document.getElementById("apOriginalSku").value;
        const sku = document.getElementById("apSku").value.trim().toUpperCase();
        const name = document.getElementById("apName").value.trim();
        const payload = {
          sku,
          name,
          category: document.getElementById("apCategory").value,
          weight: document.getElementById("apWeight").value.trim(),
          animal: document.getElementById("apAnimal").value,
          price: Number(document.getElementById("apPrice").value),
          stock: Number(document.getElementById("apStock").value),
          image: document.getElementById("apImage").value.trim(),
          desc: document.getElementById("apDesc").value.trim()
        };

        const dupSku = state.products.some((p) => p.sku === sku && p.sku !== originalSku);
        const dupName = state.products.some((p) => p.name.toLowerCase() === name.toLowerCase() && p.sku !== originalSku);
        if (dupSku) {
          showToast(`Duplikasi terdeteksi: SKU ${sku} sudah digunakan.`);
          return;
        }
        if (dupName) {
          showToast(`Duplikasi terdeteksi: Nama produk "${name}" sudah terdaftar.`);
          return;
        }

        if (originalSku) {
          const idx = state.products.findIndex((p) => p.sku === originalSku);
          if (idx !== -1) state.products[idx] = payload;
          showToast(`Produk ${sku} berhasil diperbarui.`);
        } else {
          state.products.unshift(payload);
          showToast(`Produk ${sku} ditambahkan.`);
        }

        saveState();
        closeModals();
        renderProducts();
        renderAdminView();
      });

      document.getElementById("adminAdoptForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const originalId = document.getElementById("aaOriginalId").value;
        const id = document.getElementById("aaId").value.trim().toUpperCase();
        const name = document.getElementById("aaName").value.trim();
        const species = document.getElementById("aaSpecies").value;

        const dupId = state.adoptable.some((a) => a.id === id && a.id !== originalId);
        const dupName = state.adoptable.some(
          (a) => a.name.toLowerCase() === name.toLowerCase() && a.species === species && a.id !== originalId
        );
        if (dupId) {
          showToast(`Duplikasi terdeteksi: ID Hewan ${id} sudah digunakan.`);
          return;
        }
        if (dupName) {
          showToast(`Duplikasi terdeteksi: ${species} bernama "${name}" sudah terdaftar.`);
          return;
        }

        const existing = originalId ? state.adoptable.find((a) => a.id === originalId) : null;
        const payload = {
          id,
          name,
          species,
          age: document.getElementById("aaAge").value.trim(),
          fee: Number(document.getElementById("aaFee").value),
          status: existing ? existing.status : "Tersedia",
          image: document.getElementById("aaImage").value.trim()
        };

        if (originalId) {
          const idx = state.adoptable.findIndex((a) => a.id === originalId);
          if (idx !== -1) state.adoptable[idx] = payload;
          showToast(`Data hewan ${id} diperbarui.`);
        } else {
          state.adoptable.unshift(payload);
          showToast(`Data hewan ${id} ditambahkan.`);
        }
        saveState();
        closeModals();
        renderAdoptView();
        renderAdminView();
      });

      document.getElementById("adminGroomForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const originalId = document.getElementById("agOriginalId").value;
        const id = document.getElementById("agId").value.trim().toUpperCase();
        const name = document.getElementById("agName").value.trim();

        const dupId = state.groomingPackages.some((g) => g.id === id && g.id !== originalId);
        const dupName = state.groomingPackages.some((g) => g.name.toLowerCase() === name.toLowerCase() && g.id !== originalId);
        if (dupId) {
          showToast(`Duplikasi terdeteksi: ID Layanan ${id} sudah digunakan.`);
          return;
        }
        if (dupName) {
          showToast(`Duplikasi terdeteksi: Layanan "${name}" sudah terdaftar.`);
          return;
        }

        const items = document
          .getElementById("agItems")
          .value.split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        const payload = {
          id,
          name,
          duration: document.getElementById("agDuration").value.trim(),
          price: Number(document.getElementById("agPrice").value),
          items: items.length > 0 ? items : ["Perawatan standar PetWorld"]
        };

        if (originalId) {
          const idx = state.groomingPackages.findIndex((g) => g.id === originalId);
          if (idx !== -1) state.groomingPackages[idx] = payload;
          showToast(`Layanan ${id} diperbarui.`);
        } else {
          state.groomingPackages.push(payload);
          showToast(`Layanan ${id} ditambahkan.`);
        }
        saveState();
        closeModals();
        renderGroomingView();
        renderAdminView();
      });

      document.getElementById("adminPoForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const supId = document.getElementById("poSupplier").value;
        const sku = document.getElementById("poProduct").value;
        const qty = Number(document.getElementById("poQty").value);
        const supplyDate = document.getElementById("poSupplyDate").value;
        const sup = state.suppliers.find((s) => s.id === supId);
        const prod = state.products.find((p) => p.sku === sku);
        if (!sup || !prod || qty <= 0) return;

        const po = {
          id: `PO-${String(state.purchaseOrders.length + 1).padStart(3, "0")}`,
          supplierId: sup.id,
          supplierName: sup.name,
          sku: prod.sku,
          productName: prod.name,
          category: prod.category,
          qty,
          orderDate: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
          supplyDate,
          trackingNo: "",
          eta: "",
          receivedDate: null,
          status: "Menunggu Konfirmasi Supplier",
          inspectionStatus: null,
          inspectionNote: ""
        };
        state.purchaseOrders.unshift(po);
        saveState();
        closeModals();
        renderAdminView();
        renderSupplierView();
        showToast(`PO ${po.id} berhasil dikirim ke ${sup.name}.`);
      });

      document.getElementById("supplierShipForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const poId = document.getElementById("shipPoId").value;
        const po = state.purchaseOrders.find((p) => p.id === poId);
        if (!po) return;
        po.trackingNo = document.getElementById("shipTracking").value.trim();
        po.eta = document.getElementById("shipEta").value;
        po.status = "Dikirim";
        saveState();
        closeModals();
        renderSupplierView();
        renderAdminView();
        showToast(`Konfirmasi pengiriman ${po.id} (Resi: ${po.trackingNo}) terkirim ke Admin.`);
      });

      document.getElementById("adminInspectForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const poId = document.getElementById("inspectPoId").value;
        const result = document.getElementById("inspectResult").value;
        const note = document.getElementById("inspectNote").value.trim();
        const po = state.purchaseOrders.find((p) => p.id === poId);
        if (!po) return;

        po.inspectionStatus = result;
        po.inspectionNote = note;
        po.status = result === "Layak" ? "Selesai (Layak)" : "Ditolak (Tidak Layak)";

        // Strict SD-07 rule: ONLY add stock when inspection result == Layak
        if (result === "Layak") {
          const prod = state.products.find((p) => p.sku === po.sku);
          if (prod) prod.stock += Number(po.qty);
        }

        state.inspections.unshift({
          id: `INS-${String(state.inspections.length + 1).padStart(3, "0")}`,
          poId: po.id,
          sku: po.sku,
          productName: po.productName,
          qty: po.qty,
          result,
          date: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
          note
        });

        saveState();
        closeModals();
        renderProducts();
        renderAdminView();
        showToast(
          result === "Layak"
            ? `Pemeriksaan ${po.id}: Layak. Stok ${po.sku} bertambah +${po.qty}.`
            : `Pemeriksaan ${po.id}: Tidak Layak. Stok tidak ditambahkan.`
        );
      });
    }

function openPetFormModal(petId = null) {
  const titleEl = document.getElementById("petFormTitle");
  const editInput = document.getElementById("petEditId");
  if (petId) {
    const pet = state.userPets.find((p) => p.id === petId);
    if (!pet) return;
    titleEl.textContent = `Edit Data Hewan (${pet.id})`;
    editInput.value = pet.id;
    document.getElementById("petName").value = pet.name;
    document.getElementById("petSpecies").value = pet.species;
    document.getElementById("petAge").value = pet.age;
    document.getElementById("petImage").value = pet.image || "";
  } else {
    titleEl.textContent = "Tambah Hewan Peliharaan";
    editInput.value = "";
    document.getElementById("petForm").reset();
  }
  openModal("petFormModal");
}

function bindFooterLinks() {
  document.querySelectorAll("[data-footer-tab]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      switchTab(el.dataset.footerTab);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.querySelectorAll("[data-footer-animal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const species = btn.dataset.footerAnimal;
      switchTab("katalog");
      document.getElementById("animalFilter").value = species;
      activeCategory = "Semua";
      renderCategoryPills();
      renderProducts();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.querySelectorAll("[data-footer-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.footerAction;
      if (act === "auth") {
        openModal("authModal");
      } else if (act === "cart") {
        openCartDrawer();
      } else if (act === "laporan") {
        activeAdminSubtab = "laporan";
        switchTab("admin");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });
}

function init() {
  expireOverdueOrders(true);
  renderCategoryPills();
  renderProducts();
  renderGroomingView();
  renderAdoptView();
  updateHeaderAuthAndCart();
  syncCheckoutMethodUI();
  bindEvents();
  bindFooterLinks();
  startCountdownLoop();
  hydrateFromDatabase();
}

init();
