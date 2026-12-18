/**
 * BayarKita - Main Application Controller (SPA)
 * Vanilla ES6+ dengan persistensi state di localStorage.
 */

const STORAGE_KEYS = {
  theme: "bayarkita_theme",
  balance: "bayarkita_balance",
  user: "bayarkita_user",
  transactions: "bayarkita_transactions",
  paidBills: "bayarkita_paid_bills",
  paidInstallments: "bayarkita_paid_installments",
  paidTuitionCodes: "bayarkita_paid_tuition_codes",
};

const PAGE_META = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Ringkasan saldo, statistik, dan aktivitas pembayaran Anda",
  },
  bills: {
    title: "Bayar Tagihan",
    subtitle: "Listrik PLN, Air PDAM, Internet & WiFi, serta Seminar/Event",
  },
  tuition: {
    title: "Biaya Kuliah / SPP",
    subtitle: "Pembayaran cicilan per semester via NIM atau Kode Tagihan",
  },
  pulsa: {
    title: "Isi Pulsa & Paket Data",
    subtitle: "Auto-detect 6 operator Indonesia dengan harga transparan",
  },
  history: {
    title: "Riwayat Transaksi",
    subtitle: "Arsip transaksi lokal, filter pencarian, dan grafik pengeluaran",
  },
  faq: {
    title: "Bantuan & FAQ",
    subtitle: "Panduan penggunaan simulasi pembayaran BayarKita",
  },
};

const state = {
  activeSection: "dashboard",
  balanceVisible: true,
  balance: BAYARKITA_DATA.initialBalance,
  user: { ...BAYARKITA_DATA.defaultUser },
  transactions: [],
  paidBills: {}, // { "pln:512345678904": true }
  paidInstallments: {}, // { "SPP-2215-01": true }
  paidTuitionCodes: {}, // { "986248962486789": true }

  // State Section Tagihan
  activeBillCategory: "pln",
  currentBillRecord: null,

  // State Section SPP
  tuitionMode: "nim",
  currentStudent: null,
  selectedInstallmentIds: new Set(),
  currentTuitionCodeRecord: null,

  // State Section Pulsa & Data
  pulsaTab: "pulsa",
  selectedProviderId: "telkomsel",
  phoneNumber: "",
  selectedPulsaNominal: 50000,
  selectedPulsaPrice: 51000,
  isCustomPulsa: false,
  selectedDataPackageId: null,

  // State Checkout & Struk
  pendingOrder: null,
  selectedPayMethod: null,
  selectedVaBankId: "bca",
  generatedVA: "",
  generatedTellerCode: "",
  qrisTimerInterval: null,
  qrisSecondsLeft: 300,
  currentReceipt: null,

  // Chart.js instance
  expenseChart: null,
};

/* ==========================================================================
   Inisialisasi State & Persistensi localStorage
   ========================================================================== */
function loadInitialState() {
  // Tema
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = savedTheme || (prefersDark ? "dark" : "light");
  applyTheme(theme, false);

  // Saldo
  const savedBalance = Utils.getStorage(STORAGE_KEYS.balance, null);
  state.balance = typeof savedBalance === "number" ? savedBalance : BAYARKITA_DATA.initialBalance;

  // User
  const savedUser = Utils.getStorage(STORAGE_KEYS.user, null);
  state.user = savedUser ? { ...BAYARKITA_DATA.defaultUser, ...savedUser } : { ...BAYARKITA_DATA.defaultUser };

  // Transaksi
  const savedTx = Utils.getStorage(STORAGE_KEYS.transactions, null);
  if (Array.isArray(savedTx)) {
    state.transactions = savedTx;
  } else {
    state.transactions = [...BAYARKITA_DATA.initialTransactions];
    Utils.setStorage(STORAGE_KEYS.transactions, state.transactions);
  }

  // Status Lunas Tagihan Umum
  const seedPaidBills = {};
  Object.entries(BAYARKITA_DATA.bills).forEach(([cat, cfg]) => {
    cfg.records.forEach((rec) => {
      if (rec.status === "paid") seedPaidBills[`${cat}:${rec.id}`] = true;
    });
  });
  state.paidBills = { ...seedPaidBills, ...Utils.getStorage(STORAGE_KEYS.paidBills, {}) };

  // Status Lunas Cicilan SPP
  const seedPaidInst = {};
  BAYARKITA_DATA.students.forEach((stu) => {
    stu.installments.forEach((inst) => {
      if (inst.status === "paid") seedPaidInst[inst.id] = true;
    });
  });
  state.paidInstallments = { ...seedPaidInst, ...Utils.getStorage(STORAGE_KEYS.paidInstallments, {}) };

  // Status Lunas Kode Tagihan
  const seedPaidCodes = {};
  BAYARKITA_DATA.tuitionCodes.forEach((c) => {
    if (c.status === "paid") seedPaidCodes[c.code] = true;
  });
  state.paidTuitionCodes = { ...seedPaidCodes, ...Utils.getStorage(STORAGE_KEYS.paidTuitionCodes, {}) };
}

function saveState() {
  Utils.setStorage(STORAGE_KEYS.balance, state.balance);
  Utils.setStorage(STORAGE_KEYS.user, state.user);
  Utils.setStorage(STORAGE_KEYS.transactions, state.transactions);
  Utils.setStorage(STORAGE_KEYS.paidBills, state.paidBills);
  Utils.setStorage(STORAGE_KEYS.paidInstallments, state.paidInstallments);
  Utils.setStorage(STORAGE_KEYS.paidTuitionCodes, state.paidTuitionCodes);
}

function isBillPaid(category, id) {
  return Boolean(state.paidBills[`${category}:${id}`]);
}

function isInstallmentPaid(id) {
  return Boolean(state.paidInstallments[id]);
}

function isTuitionCodePaid(code) {
  return Boolean(state.paidTuitionCodes[code]);
}

/* ==========================================================================
   Theme Toggle (Dark / Light Mode)
   ========================================================================== */
function applyTheme(theme, persist = true) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  const icon = document.getElementById("themeIcon");
  if (icon) {
    icon.className = isDark ? "fa-regular fa-sun text-sm" : "fa-regular fa-moon text-sm";
  }
  if (persist) {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }
  if (state.expenseChart) {
    renderExpenseChart();
  }
}

function toggleTheme() {
  const isDark = document.documentElement.classList.contains("dark");
  applyTheme(isDark ? "light" : "dark", true);
  Utils.toast(`Tema diubah ke mode ${isDark ? "Terang" : "Gelap"}.`, "info", 1800);
}

/* ==========================================================================
   Navigasi SPA & Mobile Drawer
   ========================================================================== */
function navigateTo(sectionId, updateHash = true) {
  if (!PAGE_META[sectionId]) sectionId = "dashboard";
  state.activeSection = sectionId;

  document.querySelectorAll(".spa-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${sectionId}`);
  });

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === sectionId);
  });

  document.getElementById("pageTitle").textContent = PAGE_META[sectionId].title;
  document.getElementById("pageSubtitle").textContent = PAGE_META[sectionId].subtitle;

  if (updateHash && window.location.hash !== `#${sectionId}`) {
    history.replaceState(null, "", `#${sectionId}`);
  }

  closeSidebar();

  if (sectionId === "dashboard") renderDashboard();
  if (sectionId === "history") renderHistorySection();
  if (sectionId === "pulsa") renderPulsaSection();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openSidebar() {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebarBackdrop").classList.add("active");
}

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarBackdrop").classList.remove("active");
}

/* ==========================================================================
   Helper Loading, Modal, & Inline Error
   ========================================================================== */
function showLoading(text = "Memproses permintaan...") {
  document.getElementById("loadingText").textContent = text;
  document.getElementById("loadingOverlay").classList.add("open");
}

function hideLoading() {
  document.getElementById("loadingOverlay").classList.remove("open");
}

function runWithLoading(text, delayMs, callback) {
  showLoading(text);
  setTimeout(() => {
    hideLoading();
    callback();
  }, delayMs);
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add("open");
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove("open");

  if (modalId === "checkoutModal") {
    stopQrisTimer(true);
  }
}

function setFieldError(inputEl, errorEl, message) {
  if (message) {
    inputEl?.classList.add("is-invalid");
    if (errorEl) {
      errorEl.querySelector("span").textContent = message;
      errorEl.classList.add("visible");
    }
  } else {
    inputEl?.classList.remove("is-invalid");
    if (errorEl) {
      errorEl.classList.remove("visible");
    }
  }
}

/* ==========================================================================
   Header, Saldo, & Profil User (Fake Login)
   ========================================================================== */
function renderUserUI() {
  const name = state.user.name || "Tamu BayarKita";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  document.getElementById("sidebarAvatar").textContent = initials || "BK";
  document.getElementById("sidebarUserName").textContent = name;
  document.getElementById("sidebarUserSub").textContent = state.user.loggedIn
    ? state.user.email
    : "Klik untuk masuk akun demo";
  document.getElementById("topbarProfileLabel").textContent = state.user.loggedIn ? name.split(" ")[0] : "Masuk";
  document.getElementById("dashboardGreetingName").textContent = name;
}

function renderBalanceUI() {
  const formatted = Utils.formatRupiah(state.balance);
  const masked = "Rp •••••••";
  document.getElementById("topbarBalance").textContent = formatted;
  document.getElementById("dashboardBalance").textContent = state.balanceVisible ? formatted : masked;
  document.getElementById("toggleBalanceIcon").className = state.balanceVisible
    ? "fa-regular fa-eye"
    : "fa-regular fa-eye-slash";
}

function openProfileModal() {
  const body = document.getElementById("profileModalBody");
  if (state.user.loggedIn) {
    body.innerHTML = `
      <div class="text-center mb-5">
        <div class="w-16 h-16 rounded-full bg-[var(--brand-hero-bg)] dark:bg-[var(--brand-primary)] dark:text-[#06211d] text-white font-bold text-xl grid place-items-center mx-auto mb-3">
          ${Utils.escapeHtml(
            state.user.name
              .split(" ")
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
          )}
        </div>
        <h3 class="text-lg font-bold">${Utils.escapeHtml(state.user.name)}</h3>
        <p class="text-xs text-muted">${Utils.escapeHtml(state.user.email)}</p>
        <span class="badge badge-success mt-2">Akun Demo Aktif</span>
      </div>
      <div class="space-y-2.5 text-sm p-4 rounded-xl bg-subtle border border-subtle mb-5">
        <div class="flex justify-between"><span class="text-muted">NIM Terhubung</span><span class="font-mono font-bold">${Utils.escapeHtml(state.user.nim || "-")}</span></div>
        <div class="flex justify-between"><span class="text-muted">No. HP Utama</span><span class="font-mono font-bold">${Utils.escapeHtml(state.user.phone || "-")}</span></div>
        <div class="flex justify-between"><span class="text-muted">Saldo Simulasi</span><span class="font-bold text-[var(--brand-primary)]">${Utils.formatRupiah(state.balance)}</span></div>
      </div>
      <button id="logoutFakeBtn" type="button" class="btn btn-danger w-full">
        <i class="fa-solid fa-right-from-bracket"></i> Keluar (Mode Tamu)
      </button>
    `;
    document.getElementById("logoutFakeBtn").addEventListener("click", () => {
      state.user = { ...BAYARKITA_DATA.defaultUser };
      saveState();
      renderUserUI();
      closeModal("profileModal");
      Utils.toast("Berhasil keluar ke mode tamu.", "info");
    });
  } else {
    body.innerHTML = `
      <p class="text-xs text-muted mb-4">Masuk simulasi (tanpa backend). Nama Anda akan ditampilkan pada sapaan dashboard dan disimpan di <code>localStorage</code>.</p>
      <form id="fakeLoginForm" class="space-y-3.5" novalidate>
        <div>
          <label for="loginName" class="form-label">Nama Lengkap</label>
          <input id="loginName" type="text" class="form-input" value="Dicky Darmawan" required />
        </div>
        <div>
          <label for="loginEmail" class="form-label">Email</label>
          <input id="loginEmail" type="email" class="form-input" value="dicky.darmawan@student.id" required />
        </div>
        <div>
          <label for="loginNim" class="form-label">NIM (Opsional)</label>
          <input id="loginNim" type="text" class="form-input font-mono" value="231011402215" maxlength="12" />
        </div>
        <p id="fakeLoginError" class="form-error" role="alert"><i class="fa-solid fa-circle-exclamation"></i><span></span></p>
        <button type="submit" class="btn btn-primary w-full !py-2.5 mt-2">
          <i class="fa-solid fa-right-to-bracket"></i> Masuk ke BayarKita
        </button>
      </form>
    `;
    document.getElementById("fakeLoginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const nameVal = document.getElementById("loginName").value.trim();
      const emailVal = document.getElementById("loginEmail").value.trim();
      const nimVal = document.getElementById("loginNim").value.trim();
      const errEl = document.getElementById("fakeLoginError");

      if (nameVal.length < 3) {
        setFieldError(document.getElementById("loginName"), errEl, "Nama minimal 3 karakter.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setFieldError(document.getElementById("loginEmail"), errEl, "Format email tidak valid.");
        return;
      }
      setFieldError(null, errEl, "");
      state.user = {
        loggedIn: true,
        name: nameVal,
        email: emailVal,
        nim: nimVal || "231011402215",
        phone: state.user.phone || "081234567890",
      };
      saveState();
      renderUserUI();
      closeModal("profileModal");
      Utils.toast(`Selamat datang, ${nameVal}!`, "success");
    });
  }
  openModal("profileModal");
}

/* ==========================================================================
   SECTION 1: DASHBOARD
   ========================================================================== */
function getCategoryMeta(category) {
  const map = {
    PLN: { icon: "fa-bolt", bg: "var(--pastel-pln)", fg: "var(--pastel-pln-ink)" },
    PDAM: { icon: "fa-droplet", bg: "var(--pastel-pdam)", fg: "var(--pastel-pdam-ink)" },
    Internet: { icon: "fa-wifi", bg: "var(--pastel-net)", fg: "var(--pastel-net-ink)" },
    Seminar: { icon: "fa-ticket", bg: "var(--pastel-sem)", fg: "var(--pastel-sem-ink)" },
    SPP: { icon: "fa-graduation-cap", bg: "var(--pastel-spp)", fg: "var(--pastel-spp-ink)" },
    "Pulsa & Data": { icon: "fa-mobile-screen-button", bg: "var(--pastel-pulsa)", fg: "var(--pastel-pulsa-ink)" },
  };
  return map[category] || { icon: "fa-receipt", bg: "var(--bg-subtle)", fg: "var(--text-primary)" };
}

function renderDashboard() {
  renderBalanceUI();
  renderUserUI();

  // Sapaan dinamis sesuai waktu + tanggal hari ini
  const now = new Date();
  const hour = now.getHours();
  const greet =
    hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
  const greetEl = document.getElementById("dynamicGreetingText");
  if (greetEl) {
    greetEl.textContent = `${greet} — bayar tagihan jadi santai.`;
  }
  const dateEl = document.getElementById("todayDateLabel");
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  const totalTx = state.transactions.length;
  const monthlySpend = state.transactions
    .filter((tx) => {
      const d = new Date(tx.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);

  document.getElementById("statTotalTx").textContent = String(totalTx);
  document.getElementById("statMonthlySpend").textContent = Utils.formatRupiah(monthlySpend);
  document.getElementById("statMonthLabel").textContent =
    "Periode " + now.toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  // 5 Aktivitas Transaksi Terakhir
  const container = document.getElementById("recentTransactionsList");
  const recent = state.transactions.slice(0, 5);

  if (recent.length === 0) {
    container.innerHTML = `
      <div class="p-10 text-center text-sm text-muted">
        <i class="fa-solid fa-inbox text-3xl mb-2 opacity-60 block"></i>
        Belum ada aktivitas transaksi. Mulai pembayaran pertama Anda sekarang!
      </div>
    `;
    return;
  }

  container.innerHTML = recent
    .map((tx) => {
      const meta = getCategoryMeta(tx.category);
      return `
        <div class="activity-row flex items-center justify-between gap-3 px-5 py-3.5">
          <div class="flex items-center gap-3 min-w-0">
            <div class="icon-tile" style="background: ${meta.bg}; color: ${meta.fg}; border-color: transparent;">
              <i class="fa-solid ${meta.icon}" aria-hidden="true"></i>
            </div>
            <div class="min-w-0">
              <p class="text-[13.5px] font-bold truncate">${Utils.escapeHtml(tx.title)}</p>
              <p class="text-[12px] text-muted truncate">${Utils.escapeHtml(tx.customerName)} • ${Utils.formatDateShort(tx.date)}</p>
            </div>
          </div>
          <div class="flex items-center gap-3 flex-shrink-0">
            <div class="text-right">
              <p class="text-[13.5px] font-bold font-display tabular">${Utils.formatRupiah(tx.total)}</p>
              <span class="text-[11px] font-semibold text-[var(--success-text)]">${Utils.escapeHtml(tx.status)}</span>
            </div>
            <button type="button" class="btn-ghost p-2 rounded-full text-muted hover:text-[var(--text-primary)]" data-view-receipt="${Utils.escapeHtml(tx.id)}" title="Lihat Struk" aria-label="Lihat struk ${Utils.escapeHtml(tx.id)}">
              <i class="fa-regular fa-file-lines text-sm"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

/* ==========================================================================
   SECTION 2: BAYAR TAGIHAN (PLN, PDAM, Internet, Seminar/Event)
   ========================================================================== */
function selectBillCategory(category) {
  if (!BAYARKITA_DATA.bills[category]) return;
  state.activeBillCategory = category;
  state.currentBillRecord = null;

  const cfg = BAYARKITA_DATA.bills[category];

  document.querySelectorAll("[data-bill-tab]").forEach((btn) => {
    const active = btn.dataset.billTab === category;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  const iconBox = document.getElementById("billCategoryIcon");
  iconBox.className = "icon-tile icon-tile-lg icon-tile-brand";
  iconBox.innerHTML = `<i class="fa-solid ${cfg.icon}" aria-hidden="true"></i>`;

  document.getElementById("billCategoryTitle").textContent = cfg.label;
  document.getElementById("billInputLabel").textContent = cfg.inputLabel;

  const input = document.getElementById("billNumberInput");
  input.value = "";
  input.placeholder = cfg.inputPlaceholder;
  input.inputMode = category === "seminar" ? "text" : "numeric";
  document.getElementById("clearBillInputBtn").classList.add("hidden");
  setFieldError(input, document.getElementById("billInputError"), "");

  // Sample chips
  const chipsContainer = document.getElementById("billSampleChips");
  chipsContainer.innerHTML = cfg.records
    .map((rec) => {
      const paid = isBillPaid(category, rec.id);
      const tag = paid ? "Lunas" : rec.penalty > 0 ? "Ada Denda" : "Aktif";
      return `
        <button type="button" class="test-chip" data-fill-bill="${Utils.escapeHtml(rec.id)}" title="${Utils.escapeHtml(rec.name)} (${tag})">
          <span>${Utils.escapeHtml(rec.id)}</span>
          <span class="badge ${paid ? "badge-success" : rec.penalty > 0 ? "badge-danger" : "badge-warning"} !text-[9px] !py-0 !px-1.5">${tag}</span>
        </button>
      `;
    })
    .join("");

  renderBillResultEmpty();
}

function renderBillResultEmpty() {
  document.getElementById("billResultPanel").innerHTML = `
    <div class="text-center py-8 px-4">
      <div class="w-16 h-16 rounded-2xl bg-subtle border border-subtle grid place-items-center text-2xl text-muted mx-auto mb-4">
        <i class="fa-solid fa-file-invoice" aria-hidden="true"></i>
      </div>
      <h3 class="text-base font-bold">Belum Ada Tagihan Dipilih</h3>
      <p class="text-sm text-muted max-w-sm mx-auto mt-1">
        Masukkan nomor pelanggan atau klik salah satu <strong>Contoh Nomor Uji</strong> di sebelah kiri untuk menampilkan rincian tagihan.
      </p>
    </div>
  `;
}

function handleBillSearch(e) {
  if (e) e.preventDefault();
  const input = document.getElementById("billNumberInput");
  const errorEl = document.getElementById("billInputError");
  const cat = state.activeBillCategory;
  const cfg = BAYARKITA_DATA.bills[cat];

  const validation = Utils.validateBillNumber(input.value, cat);
  if (!validation.valid) {
    setFieldError(input, errorEl, validation.message);
    Utils.toast(validation.message, "error");
    return;
  }
  setFieldError(input, errorEl, "");

  runWithLoading(`Mengecek data tagihan ${cfg.shortLabel}...`, 900, () => {
    const found = cfg.records.find((r) => r.id.toUpperCase() === validation.value.toUpperCase());
    if (!found) {
      state.currentBillRecord = null;
      document.getElementById("billResultPanel").innerHTML = `
        <div class="text-center py-8 px-4">
          <div class="w-16 h-16 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 grid place-items-center text-2xl mx-auto mb-4">
            <i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>
          </div>
          <h3 class="text-base font-bold">Nomor Tidak Ditemukan</h3>
          <p class="text-sm text-muted max-w-sm mx-auto mt-1">
            Nomor <strong class="font-mono">${Utils.escapeHtml(validation.value)}</strong> tidak terdaftar pada layanan ${Utils.escapeHtml(cfg.label)}. Silakan coba salah satu Contoh Nomor Uji.
          </p>
        </div>
      `;
      Utils.toast("Tagihan tidak ditemukan pada database simulasi.", "warning");
      return;
    }

    state.currentBillRecord = found;
    renderBillPreview(cat, cfg, found);
    Utils.toast(`Tagihan atas nama ${found.name} ditemukan.`, "success", 2400);
  });
}

function renderBillPreview(cat, cfg, rec) {
  const paid = isBillPaid(cat, rec.id);
  const total = rec.amount + rec.penalty + cfg.adminFee;

  document.getElementById("billResultPanel").innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-subtle">
        <div>
          <span class="badge ${paid ? "badge-success" : "badge-warning"} mb-2">
            <i class="fa-solid ${paid ? "fa-circle-check" : "fa-clock"}"></i>
            ${paid ? "Sudah Lunas" : "Belum Lunas"}
          </span>
          <h3 class="text-xl font-bold">${Utils.escapeHtml(rec.name)}</h3>
          <p class="text-xs text-muted mt-0.5">${Utils.escapeHtml(cfg.label)} • <span class="font-mono font-bold">${Utils.escapeHtml(rec.id)}</span></p>
        </div>
        <div class="text-right">
          <p class="text-xs text-muted">Total Tagihan</p>
          <p class="text-2xl font-bold text-[var(--brand-primary)]">${Utils.formatRupiah(total)}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div class="p-3.5 rounded-xl bg-subtle border border-subtle">
          <p class="text-[11px] font-bold uppercase text-muted">Rincian Layanan</p>
          <p class="font-semibold mt-1">${Utils.escapeHtml(rec.detail)}</p>
        </div>
        <div class="p-3.5 rounded-xl bg-subtle border border-subtle">
          <p class="text-[11px] font-bold uppercase text-muted">Periode / Jadwal</p>
          <p class="font-semibold mt-1">${Utils.escapeHtml(rec.period)}</p>
        </div>
        <div class="sm:col-span-2 p-3.5 rounded-xl bg-subtle border border-subtle">
          <p class="text-[11px] font-bold uppercase text-muted">Keterangan Tambahan</p>
          <p class="font-semibold mt-1">${Utils.escapeHtml(rec.standMeter)}</p>
        </div>
      </div>

      <div class="p-4 rounded-2xl bg-subtle border border-subtle space-y-2 text-sm">
        <div class="flex justify-between"><span class="text-muted">Nominal Tagihan</span><span class="font-semibold">${Utils.formatRupiah(rec.amount)}</span></div>
        <div class="flex justify-between">
          <span class="text-muted">Denda Keterlambatan</span>
          <span class="font-semibold ${rec.penalty > 0 ? "text-red-600 dark:text-red-400" : ""}">
            ${rec.penalty > 0 ? Utils.formatRupiah(rec.penalty) : "Rp0"}
          </span>
        </div>
        <div class="flex justify-between"><span class="text-muted">Biaya Admin</span><span class="font-semibold">${Utils.formatRupiah(cfg.adminFee)}</span></div>
        <div class="receipt-divider"></div>
        <div class="flex justify-between items-center font-bold text-base">
          <span>Total Akhir</span>
          <span class="text-[var(--brand-primary)]">${Utils.formatRupiah(total)}</span>
        </div>
      </div>

      ${
        paid
          ? `<div class="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-3">
              <i class="fa-solid fa-circle-check text-xl"></i>
              <span><strong>Tagihan ini sudah Lunas.</strong> Pembayaran ganda dicegah otomatis oleh sistem.</span>
            </div>
            <button type="button" class="btn btn-secondary w-full" disabled>Sudah Lunas (Tidak Dapat Dibayar Ulang)</button>`
          : `<button id="payCurrentBillBtn" type="button" class="btn btn-primary w-full !py-3">
              <i class="fa-solid fa-credit-card"></i> Lanjut Pilih Metode Pembayaran
            </button>`
      }
    </div>
  `;

  const payBtn = document.getElementById("payCurrentBillBtn");
  if (payBtn) {
    payBtn.addEventListener("click", () => {
      if (isBillPaid(cat, rec.id)) {
        Utils.toast("Tagihan ini sudah lunas!", "warning");
        return;
      }
      openCheckoutModal({
        category: cfg.shortLabel,
        title: `Tagihan ${cfg.label}`,
        customerName: rec.name,
        customerNumber: rec.id,
        detail: `${rec.detail} • ${rec.period}`,
        amount: rec.amount,
        penalty: rec.penalty,
        adminFee: cfg.adminFee,
        total,
        onComplete: () => {
          state.paidBills[`${cat}:${rec.id}`] = true;
          renderBillPreview(cat, cfg, rec);
        },
      });
    });
  }
}

/* ==========================================================================
   SECTION 3: BIAYA KULIAH / SPP (Mode NIM & Mode Kode Tagihan)
   ========================================================================== */
function initTuitionSamples() {
  document.getElementById("nimSampleChips").innerHTML = BAYARKITA_DATA.students
    .map(
      (s) => `
      <button type="button" class="test-chip" data-fill-nim="${s.nim}" title="${Utils.escapeHtml(s.name)}">
        <span>${s.nim}</span>
        ${s.nim === "231011402215" ? '<span class="badge badge-info !text-[9px] !py-0 !px-1.5">Utama</span>' : ""}
      </button>
    `
    )
    .join("");

  document.getElementById("tuitionCodeSampleChips").innerHTML = BAYARKITA_DATA.tuitionCodes
    .map((c) => {
      const paid = isTuitionCodePaid(c.code);
      return `
        <button type="button" class="test-chip" data-fill-tuition-code="${c.code}" title="${Utils.escapeHtml(c.title)}">
          <span>${c.code}</span>
          <span class="badge ${paid ? "badge-success" : "badge-warning"} !text-[9px] !py-0 !px-1.5">${paid ? "Lunas" : "Belum Lunas"}</span>
        </button>
      `;
    })
    .join("");
}

function switchTuitionMode(mode) {
  state.tuitionMode = mode;
  document.querySelectorAll("[data-tuition-mode]").forEach((btn) => {
    const active = btn.dataset.tuitionMode === mode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.getElementById("tuitionNimPane").classList.toggle("hidden", mode !== "nim");
  document.getElementById("tuitionCodePane").classList.toggle("hidden", mode !== "code");
}

function handleNimSearch(e) {
  if (e) e.preventDefault();
  const input = document.getElementById("nimInput");
  const errorEl = document.getElementById("nimInputError");
  const validation = Utils.validateNIM(input.value);

  if (!validation.valid) {
    setFieldError(input, errorEl, validation.message);
    Utils.toast(validation.message, "error");
    return;
  }
  setFieldError(input, errorEl, "");

  runWithLoading("Mencari data mahasiswa & cicilan SPP...", 950, () => {
    const student = BAYARKITA_DATA.students.find((s) => s.nim === validation.value);
    if (!student) {
      state.currentStudent = null;
      document.getElementById("tuitionNimResult").innerHTML = `
        <div class="surface-card p-8 text-center">
          <div class="w-16 h-16 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 grid place-items-center text-2xl mx-auto mb-3">
            <i class="fa-solid fa-user-slash"></i>
          </div>
          <h3 class="text-base font-bold">NIM Tidak Terdaftar</h3>
          <p class="text-sm text-muted mt-1">NIM <strong class="font-mono">${Utils.escapeHtml(validation.value)}</strong> tidak ditemukan. Coba gunakan <strong>231011402215</strong>.</p>
        </div>
      `;
      Utils.toast("NIM tidak ditemukan dalam data simulasi.", "warning");
      return;
    }

    state.currentStudent = student;
    state.selectedInstallmentIds.clear();
    renderStudentInstallments(student);
    Utils.toast(`Data mahasiswa ${student.name} berhasil dimuat.`, "success", 2400);
  });
}

function renderStudentInstallments(student) {
  const unpaidCount = student.installments.filter((i) => !isInstallmentPaid(i.id)).length;
  const rows = student.installments
    .map((inst, idx) => {
      const paid = isInstallmentPaid(inst.id);
      const checked = !paid && state.selectedInstallmentIds.has(inst.id);
      return `
        <tr class="${paid ? "opacity-75" : ""}">
          <td class="font-mono text-xs text-muted">${idx + 1}</td>
          <td>
            <p class="font-bold text-sm">${Utils.escapeHtml(inst.description)}</p>
            <p class="text-[11px] font-mono text-muted">${Utils.escapeHtml(inst.id)}</p>
          </td>
          <td class="font-bold whitespace-nowrap">${Utils.formatRupiah(inst.amount)}</td>
          <td>
            <span class="badge ${paid ? "badge-success" : "badge-warning"}">
              <i class="fa-solid ${paid ? "fa-check" : "fa-clock"}"></i>
              ${paid ? "Lunas" : "Belum Lunas"}
            </span>
          </td>
          <td class="text-center">
            <input
              type="checkbox"
              class="w-4 h-4 accent-teal-600 cursor-pointer disabled:cursor-not-allowed"
              data-inst-checkbox="${inst.id}"
              aria-label="Pilih ${Utils.escapeHtml(inst.description)}"
              ${paid ? "disabled" : ""}
              ${checked ? "checked" : ""}
            />
          </td>
        </tr>
      `;
    })
    .join("");

  document.getElementById("tuitionNimResult").innerHTML = `
    <div class="surface-card overflow-hidden">
      <!-- Identitas Mahasiswa -->
      <div class="p-6 border-b border-subtle bg-subtle flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-[var(--brand-hero-bg)] dark:bg-[var(--brand-primary)] dark:text-[#06211d] text-white font-bold text-xl grid place-items-center flex-shrink-0">
            <i class="fa-solid fa-user-graduate" aria-hidden="true"></i>
          </div>
          <div>
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">${Utils.escapeHtml(student.semester)}</p>
            <h3 class="text-lg font-bold">${Utils.escapeHtml(student.name)}</h3>
            <p class="text-xs text-muted">
              NIM: <strong class="font-mono">${Utils.escapeHtml(student.nim)}</strong> • ${Utils.escapeHtml(student.major)} • ${Utils.escapeHtml(student.classType)}
            </p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="selectAllUnpaidBtn" type="button" class="btn btn-soft !py-2 !px-3.5 text-xs" ${unpaidCount === 0 ? "disabled" : ""}>
            <i class="fa-solid fa-check-double"></i> Pilih Semua Belum Lunas (${unpaidCount})
          </button>
          <button id="clearSelectedInstBtn" type="button" class="btn btn-secondary !py-2 !px-3 text-xs">
            Reset Pilihan
          </button>
        </div>
      </div>

      <!-- Tabel Cicilan -->
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="w-12">No</th>
              <th>Deskripsi Komponen</th>
              <th>Jumlah</th>
              <th>Status</th>
              <th class="text-center w-24">Pilih</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <!-- Sticky Summary Bar -->
      <div class="p-5 border-t border-subtle bg-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p class="text-xs text-muted">
            <strong id="sppSelectedCount">0</strong> item dipilih • Biaya admin Rp3.000/transaksi
          </p>
          <p class="text-2xl font-bold text-[var(--brand-primary)]" id="sppSelectedTotal">Rp0</p>
        </div>
        <button id="paySelectedSppBtn" type="button" class="btn btn-primary !px-6 !py-3">
          <i class="fa-solid fa-credit-card"></i> Bayar Cicilan Terpilih
        </button>
      </div>
    </div>
  `;

  // Bind checkbox events
  document.querySelectorAll("[data-inst-checkbox]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const id = cb.dataset.instCheckbox;
      if (isInstallmentPaid(id)) {
        cb.checked = false;
        Utils.toast("Cicilan tersebut sudah berstatus Lunas.", "warning");
        return;
      }
      if (cb.checked) state.selectedInstallmentIds.add(id);
      else state.selectedInstallmentIds.delete(id);
      updateSppTotals(student);
    });
  });

  document.getElementById("selectAllUnpaidBtn")?.addEventListener("click", () => {
    student.installments.forEach((inst) => {
      if (!isInstallmentPaid(inst.id)) {
        state.selectedInstallmentIds.add(inst.id);
      }
    });
    renderStudentInstallments(student);
    Utils.toast("Semua cicilan belum lunas telah dipilih.", "info", 1800);
  });

  document.getElementById("clearSelectedInstBtn")?.addEventListener("click", () => {
    state.selectedInstallmentIds.clear();
    renderStudentInstallments(student);
  });

  document.getElementById("paySelectedSppBtn")?.addEventListener("click", () => {
    const selectedItems = student.installments.filter(
      (i) => state.selectedInstallmentIds.has(i.id) && !isInstallmentPaid(i.id)
    );
    if (selectedItems.length === 0) {
      Utils.toast("Pilih minimal 1 cicilan SPP yang belum lunas terlebih dahulu.", "error");
      return;
    }

    const subtotal = selectedItems.reduce((sum, i) => sum + i.amount, 0);
    const total = subtotal + student.adminFee;
    const descList = selectedItems.map((i) => i.description).join(", ");

    openCheckoutModal({
      category: "SPP",
      title: `Cicilan Kuliah (${selectedItems.length} item)`,
      customerName: student.name,
      customerNumber: student.nim,
      detail: `${student.semester} • ${descList}`,
      amount: subtotal,
      penalty: 0,
      adminFee: student.adminFee,
      total,
      onComplete: () => {
        selectedItems.forEach((i) => {
          state.paidInstallments[i.id] = true;
        });
        state.selectedInstallmentIds.clear();
        renderStudentInstallments(student);
      },
    });
  });

  updateSppTotals(student);
}

function updateSppTotals(student) {
  const selected = student.installments.filter(
    (i) => state.selectedInstallmentIds.has(i.id) && !isInstallmentPaid(i.id)
  );
  const subtotal = selected.reduce((s, i) => s + i.amount, 0);
  const total = selected.length > 0 ? subtotal + student.adminFee : 0;

  const countEl = document.getElementById("sppSelectedCount");
  const totalEl = document.getElementById("sppSelectedTotal");
  if (countEl) countEl.textContent = String(selected.length);
  if (totalEl) totalEl.textContent = Utils.formatRupiah(total);
}

function handleTuitionCodeSearch(e) {
  if (e) e.preventDefault();
  const input = document.getElementById("tuitionCodeInput");
  const errorEl = document.getElementById("tuitionCodeError");
  const validation = Utils.validateTuitionCode(input.value);

  if (!validation.valid) {
    setFieldError(input, errorEl, validation.message);
    Utils.toast(validation.message, "error");
    return;
  }
  setFieldError(input, errorEl, "");

  runWithLoading("Memverifikasi kode tagihan...", 900, () => {
    const rec = BAYARKITA_DATA.tuitionCodes.find((c) => c.code === validation.value);
    if (!rec) {
      state.currentTuitionCodeRecord = null;
      document.getElementById("tuitionCodeResult").innerHTML = `
        <div class="surface-card p-8 text-center">
          <div class="w-16 h-16 rounded-2xl bg-red-500/15 text-red-600 dark:text-red-400 grid place-items-center text-2xl mx-auto mb-3">
            <i class="fa-solid fa-circle-xmark"></i>
          </div>
          <h3 class="text-base font-bold">Kode Tagihan Tidak Ditemukan</h3>
          <p class="text-sm text-muted mt-1">Kode <strong class="font-mono">${Utils.escapeHtml(validation.value)}</strong> tidak terdaftar. Coba gunakan <strong>986248962486438</strong>.</p>
        </div>
      `;
      Utils.toast("Kode tagihan tidak ditemukan.", "warning");
      return;
    }

    state.currentTuitionCodeRecord = rec;
    renderTuitionCodeResult(rec);
    Utils.toast(`${rec.title} (${rec.semester}) ditemukan.`, "success", 2400);
  });
}

function renderTuitionCodeResult(rec) {
  const paid = isTuitionCodePaid(rec.code);
  const total = rec.amount + rec.penalty + rec.adminFee;

  document.getElementById("tuitionCodeResult").innerHTML = `
    <div class="surface-card p-6 space-y-5">
      <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-subtle">
        <div>
          <span class="badge ${paid ? "badge-success" : "badge-warning"} mb-2">
            <i class="fa-solid ${paid ? "fa-circle-check" : "fa-clock"}"></i>
            ${paid ? "Lunas" : "Belum Lunas"}
          </span>
          <h3 class="text-xl font-bold">${Utils.escapeHtml(rec.title)} | ${Utils.escapeHtml(rec.semester)} | ${paid ? "Lunas" : "Belum Lunas"}</h3>
          <p class="text-xs text-muted mt-1 font-mono">Kode Tagihan: <strong>${Utils.escapeHtml(rec.code)}</strong></p>
        </div>
        <div class="text-right">
          <p class="text-xs text-muted">Total Pembayaran</p>
          <p class="text-2xl font-bold text-[var(--brand-primary)]">${Utils.formatRupiah(total)}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <div class="p-3.5 rounded-xl bg-subtle border border-subtle">
          <p class="text-[11px] font-bold uppercase text-muted">Mahasiswa</p>
          <p class="font-bold mt-1">${Utils.escapeHtml(rec.studentName)}</p>
          <p class="text-xs font-mono text-muted">${Utils.escapeHtml(rec.nim)}</p>
        </div>
        <div class="p-3.5 rounded-xl bg-subtle border border-subtle">
          <p class="text-[11px] font-bold uppercase text-muted">Program Studi</p>
          <p class="font-bold mt-1">${Utils.escapeHtml(rec.major)}</p>
        </div>
        <div class="p-3.5 rounded-xl bg-subtle border border-subtle">
          <p class="text-[11px] font-bold uppercase text-muted">Jatuh Tempo</p>
          <p class="font-bold mt-1">${Utils.escapeHtml(rec.dueDate)}</p>
        </div>
      </div>

      <div class="p-4 rounded-xl bg-subtle border border-subtle space-y-2 text-sm">
        <div class="flex justify-between"><span class="text-muted">Nominal Tagihan</span><span class="font-semibold">${Utils.formatRupiah(rec.amount)}</span></div>
        <div class="flex justify-between"><span class="text-muted">Denda</span><span class="font-semibold ${rec.penalty > 0 ? "text-red-500" : ""}">${Utils.formatRupiah(rec.penalty)}</span></div>
        <div class="flex justify-between"><span class="text-muted">Biaya Admin</span><span class="font-semibold">${Utils.formatRupiah(rec.adminFee)}</span></div>
      </div>

      ${
        paid
          ? `<button type="button" class="btn btn-secondary w-full" disabled>Sudah Lunas (Tidak Dapat Dibayar Ulang)</button>`
          : `<button id="payTuitionCodeBtn" type="button" class="btn btn-primary w-full !py-3">
              <i class="fa-solid fa-credit-card"></i> Bayar Kode Tagihan Ini
            </button>`
      }
    </div>
  `;

  document.getElementById("payTuitionCodeBtn")?.addEventListener("click", () => {
    if (isTuitionCodePaid(rec.code)) {
      Utils.toast("Kode tagihan ini sudah lunas.", "warning");
      return;
    }
    openCheckoutModal({
      category: "SPP",
      title: `${rec.title} (${rec.semester})`,
      customerName: rec.studentName,
      customerNumber: rec.code,
      detail: `NIM ${rec.nim} • ${rec.major}`,
      amount: rec.amount,
      penalty: rec.penalty,
      adminFee: rec.adminFee,
      total,
      onComplete: () => {
        state.paidTuitionCodes[rec.code] = true;
        initTuitionSamples();
        renderTuitionCodeResult(rec);
      },
    });
  });
}

/* ==========================================================================
   SECTION 4: ISI PULSA & PAKET DATA
   ========================================================================== */
function renderPulsaSection() {
  // Sample nomor per operator
  document.getElementById("phoneSampleChips").innerHTML = BAYARKITA_DATA.providers
    .map(
      (p) => `
      <button type="button" class="test-chip !text-[11px]" data-fill-phone="${p.sampleNumber}" title="${p.name}">
        ${p.name.split(" ")[0]}: ${p.sampleNumber.slice(0, 4)}...
      </button>
    `
    )
    .join("");

  // Grid 6 Provider
  document.getElementById("providerGrid").innerHTML = BAYARKITA_DATA.providers
    .map((p) => {
      const selected = p.id === state.selectedProviderId;
      return `
        <button type="button" class="choice-card ${selected ? "selected" : ""}" data-select-provider="${p.id}">
          <div class="flex items-center gap-2.5 mb-1.5">
            <span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background: ${p.color};"></span>
            <p class="font-semibold text-[13.5px] pr-4 truncate">${Utils.escapeHtml(p.name)}</p>
          </div>
          <p class="text-[11.5px] text-muted truncate">${Utils.escapeHtml(p.tagline)}</p>
        </button>
      `;
    })
    .join("");

  const activeProvider =
    BAYARKITA_DATA.providers.find((p) => p.id === state.selectedProviderId) || BAYARKITA_DATA.providers[0];
  document.getElementById("activeProviderLabel").textContent = `Produk ${activeProvider.name}`;

  // Nominal Pulsa
  document.getElementById("pulsaNominalsGrid").innerHTML = BAYARKITA_DATA.pulsaNominals
    .map((item) => {
      const selected = !state.isCustomPulsa && state.selectedPulsaNominal === item.value;
      return `
        <button type="button" class="choice-card ${selected ? "selected" : ""}" data-pulsa-nominal="${item.value}" data-pulsa-price="${item.price}">
          <p class="text-base font-bold">${item.label}</p>
          <p class="text-xs text-muted mt-1">Harga: <strong class="text-[var(--brand-primary)]">${Utils.formatRupiah(item.price)}</strong></p>
        </button>
      `;
    })
    .join("");

  // Paket Data Populer
  if (!activeProvider.packages.some((pkg) => pkg.id === state.selectedDataPackageId)) {
    state.selectedDataPackageId = activeProvider.packages[0]?.id || null;
  }

  document.getElementById("dataPackagesGrid").innerHTML = activeProvider.packages
    .map((pkg) => {
      const selected = state.selectedDataPackageId === pkg.id;
      return `
        <button type="button" class="choice-card ${selected ? "selected" : ""}" data-select-package="${pkg.id}">
          <span class="badge badge-info !text-[10px] mb-1.5">${Utils.escapeHtml(pkg.validity)}</span>
          <p class="font-bold text-sm pr-5">${Utils.escapeHtml(pkg.name)}</p>
          <p class="text-xs text-muted mt-0.5">${Utils.escapeHtml(pkg.quota)}</p>
          <p class="text-base font-bold text-[var(--brand-primary)] mt-2.5">${Utils.formatRupiah(pkg.price)}</p>
        </button>
      `;
    })
    .join("");

  updatePulsaPreview();
}

function handlePhoneInput() {
  const input = document.getElementById("phoneInput");
  const cleaned = input.value.replace(/\D/g, "").slice(0, 13);
  input.value = cleaned;
  state.phoneNumber = cleaned;

  document.getElementById("phoneLengthCounter").textContent = `${cleaned.length}/13`;

  const badge = document.getElementById("detectedProviderBadge");
  const errorEl = document.getElementById("phoneInputError");

  if (!cleaned) {
    badge.classList.add("hidden");
    setFieldError(input, errorEl, "");
    updatePulsaPreview();
    return;
  }

  if (!cleaned.startsWith("08")) {
    badge.classList.add("hidden");
    setFieldError(input, errorEl, "Nomor HP harus diawali '08'.");
    updatePulsaPreview();
    return;
  }

  if (cleaned.length >= 4) {
    const detected = Utils.detectProvider(cleaned);
    if (detected) {
      state.selectedProviderId = detected.id;
      badge.className = "badge badge-success";
      badge.innerHTML = `<i class="fa-solid ${detected.icon}"></i> Terdeteksi: ${Utils.escapeHtml(detected.name)}`;
      setFieldError(input, errorEl, cleaned.length < 10 ? "Lanjutkan hingga 10–13 digit." : "");
      renderPulsaSection();
    } else {
      badge.className = "badge badge-danger";
      badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Prefix tidak dikenali`;
      setFieldError(input, errorEl, `Prefix '${cleaned.slice(0, 4)}' tidak dikenali pada 6 operator Indonesia.`);
    }
  } else {
    badge.classList.add("hidden");
    setFieldError(input, errorEl, "");
  }

  updatePulsaPreview();
}

function updatePulsaPreview() {
  const provider =
    BAYARKITA_DATA.providers.find((p) => p.id === state.selectedProviderId) || BAYARKITA_DATA.providers[0];
  document.getElementById("orderPreviewPhone").textContent = state.phoneNumber || "-";
  document.getElementById("orderPreviewProvider").textContent = provider.name;
  document.getElementById("orderPreviewType").textContent = state.pulsaTab === "pulsa" ? "Pulsa Reguler" : "Paket Data";

  let itemName = "-";
  let price = 0;

  if (state.pulsaTab === "pulsa") {
    itemName = `Pulsa ${Utils.formatRupiah(state.selectedPulsaNominal)}`;
    price = state.selectedPulsaPrice;
  } else {
    const pkg = provider.packages.find((p) => p.id === state.selectedDataPackageId);
    if (pkg) {
      itemName = pkg.name;
      price = pkg.price;
    }
  }

  document.getElementById("orderPreviewItem").textContent = itemName;
  document.getElementById("orderPreviewPrice").textContent = Utils.formatRupiah(price);
  document.getElementById("orderPreviewTotal").textContent = Utils.formatRupiah(price);
}

function handlePulsaProceed() {
  const input = document.getElementById("phoneInput");
  const errorEl = document.getElementById("phoneInputError");
  const validation = Utils.validatePhone(state.phoneNumber);

  if (!validation.valid) {
    setFieldError(input, errorEl, validation.message);
    Utils.toast(validation.message, "error");
    input.focus();
    return;
  }

  const detected = Utils.detectProvider(validation.value);
  if (!detected) {
    setFieldError(input, errorEl, `Prefix nomor '${validation.value.slice(0, 4)}' tidak dikenali.`);
    Utils.toast("Prefix nomor HP tidak dikenali.", "error");
    return;
  }
  setFieldError(input, errorEl, "");

  if (state.pulsaTab === "pulsa") {
    const price = state.selectedPulsaPrice;
    openCheckoutModal({
      category: "Pulsa & Data",
      title: `Pulsa ${detected.name}`,
      customerName: `Pulsa ${Utils.formatRupiah(state.selectedPulsaNominal)}`,
      customerNumber: validation.value,
      detail: `${detected.name} • Reguler Prabayar`,
      amount: price,
      penalty: 0,
      adminFee: 0,
      total: price,
      onComplete: null,
    });
  } else {
    const pkg = detected.packages.find((p) => p.id === state.selectedDataPackageId) || detected.packages[0];
    openCheckoutModal({
      category: "Pulsa & Data",
      title: `Paket Data ${detected.name}`,
      customerName: pkg.name,
      customerNumber: validation.value,
      detail: `${pkg.quota} • Masa aktif ${pkg.validity}`,
      amount: pkg.price,
      penalty: 0,
      adminFee: 0,
      total: pkg.price,
      onComplete: null,
    });
  }
}

/* ==========================================================================
   MODAL CHECKOUT & 3 METODE PEMBAYARAN (VA / QRIS / TELLER)
   ========================================================================== */
function openCheckoutModal(order) {
  state.pendingOrder = order;
  state.selectedPayMethod = null;
  state.generatedVA = "";
  state.generatedTellerCode = "";
  stopQrisTimer(true);

  document.getElementById("checkoutCategoryBadge").textContent = order.category;
  document.getElementById("checkoutTitle").textContent = order.title;
  document.getElementById("checkoutSubtitle").textContent = `${order.customerName} • ${order.customerNumber}`;
  document.getElementById("checkoutTotal").textContent = Utils.formatRupiah(order.total);

  document.getElementById("checkoutBreakdown").innerHTML = `
    <div class="flex justify-between"><span>Nominal Pokok</span><span class="font-semibold">${Utils.formatRupiah(order.amount)}</span></div>
    ${order.penalty > 0 ? `<div class="flex justify-between text-red-600 dark:text-red-400"><span>Denda Keterlambatan</span><span class="font-semibold">${Utils.formatRupiah(order.penalty)}</span></div>` : ""}
    <div class="flex justify-between"><span>Biaya Admin</span><span class="font-semibold">${order.adminFee > 0 ? Utils.formatRupiah(order.adminFee) : "Gratis"}</span></div>
  `;

  document.querySelectorAll("[data-pay-method]").forEach((btn) => btn.classList.remove("selected"));
  document.getElementById("paymentMethodError").classList.remove("visible");
  document.getElementById("paymentMethodDetail").innerHTML = "";

  const insufficient = state.balance < order.total;
  document.getElementById("checkoutBalanceLabel").textContent = Utils.formatRupiah(state.balance);
  document.getElementById("checkoutBalanceWarning").classList.toggle("hidden", !insufficient);

  openModal("checkoutModal");
}

function selectPaymentMethod(method) {
  state.selectedPayMethod = method;
  document.getElementById("paymentMethodError").classList.remove("visible");
  document.querySelectorAll("[data-pay-method]").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.payMethod === method);
  });

  stopQrisTimer(true);

  const detailContainer = document.getElementById("paymentMethodDetail");

  if (method === "va") {
    renderVaDetail(detailContainer);
  } else if (method === "qris") {
    renderQrisDetail(detailContainer);
  } else if (method === "teller") {
    renderTellerDetail(detailContainer);
  }
}

function renderVaDetail(container) {
  const bank = BAYARKITA_DATA.vaBanks.find((b) => b.id === state.selectedVaBankId) || BAYARKITA_DATA.vaBanks[0];
  state.generatedVA = Utils.generateVANumber(bank.prefix);

  container.innerHTML = `
    <div class="p-4 rounded-2xl bg-subtle border border-subtle space-y-4">
      <div>
        <p class="text-xs font-bold uppercase tracking-wider text-muted mb-2">Pilih Bank Virtual Account</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          ${BAYARKITA_DATA.vaBanks
            .map(
              (b) => `
              <button type="button" class="btn !py-2 !px-2 text-xs ${b.id === bank.id ? "btn-primary" : "btn-secondary"}" data-va-bank="${b.id}">
                ${b.short}
              </button>
            `
            )
            .join("")}
        </div>
      </div>

      <div class="p-3.5 rounded-xl border border-subtle" style="background: var(--bg-surface);">
        <p class="text-[11px] font-bold uppercase text-muted">Nomor ${Utils.escapeHtml(bank.name)}</p>
        <div class="flex items-center justify-between gap-3 mt-1.5">
          <p class="font-mono text-lg sm:text-xl font-bold tracking-wider">${Utils.formatGroupedCode(state.generatedVA)}</p>
          <button id="copyVaBtn" type="button" class="btn btn-soft !py-1.5 !px-3 text-xs">
            <i class="fa-regular fa-copy"></i> Salin
          </button>
        </div>
      </div>

      <div>
        <p class="text-xs font-bold mb-1.5">Instruksi Transfer:</p>
        <ol class="list-decimal list-inside space-y-1 text-xs text-secondary-c">
          ${bank.instructions.map((line) => `<li>${Utils.escapeHtml(line)}</li>`).join("")}
        </ol>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-va-bank]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedVaBankId = btn.dataset.vaBank;
      renderVaDetail(container);
    });
  });

  document.getElementById("copyVaBtn")?.addEventListener("click", () => {
    Utils.copyText(state.generatedVA, `Nomor VA ${bank.short} berhasil disalin!`);
  });
}

function renderQrisDetail(container) {
  state.qrisSecondsLeft = 300; // 5 menit

  container.innerHTML = `
    <div class="p-5 rounded-2xl bg-subtle border border-subtle text-center space-y-3">
      <div class="flex items-center justify-center gap-2 text-xs font-bold">
        <span class="badge badge-info">QRIS Nasional (Simulasi)</span>
        <span id="qrisCountdownBadge" class="badge badge-warning font-mono">05:00</span>
      </div>
      <div class="flex justify-center">
        <div id="qrisCanvasBox" class="qr-box" aria-label="QR Code pembayaran QRIS simulasi"></div>
      </div>
      <p class="text-xs text-muted max-w-sm mx-auto">
        Pindai QR code di atas menggunakan aplikasi e-wallet atau mobile banking. Selesaikan pembayaran sebelum timer 5 menit berakhir.
      </p>
    </div>
  `;

  const qrBox = document.getElementById("qrisCanvasBox");
  const payload = JSON.stringify({
    merchant: "BayarKita ID",
    category: state.pendingOrder?.category,
    ref: state.pendingOrder?.customerNumber,
    amount: state.pendingOrder?.total,
    ts: Date.now(),
  });

  if (typeof QRCode !== "undefined") {
    new QRCode(qrBox, {
      text: payload,
      width: 168,
      height: 168,
      colorDark: "#0f172a",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M,
    });
  } else {
    qrBox.innerHTML = `<p class="text-xs text-muted p-4">Library QRCode gagal dimuat.</p>`;
  }

  startQrisTimer();
}

function startQrisTimer() {
  stopQrisTimer(false);
  updateQrisCountdownText();
  state.qrisTimerInterval = setInterval(() => {
    state.qrisSecondsLeft -= 1;
    if (state.qrisSecondsLeft <= 0) {
      stopQrisTimer(false);
      const badge = document.getElementById("qrisCountdownBadge");
      if (badge) {
        badge.className = "badge badge-danger font-mono";
        badge.textContent = "Kedaluwarsa";
      }
      Utils.toast("Waktu pembayaran QRIS habis. Silakan pilih ulang metode QRIS.", "warning");
      return;
    }
    updateQrisCountdownText();
  }, 1000);
}

function updateQrisCountdownText() {
  const badge = document.getElementById("qrisCountdownBadge");
  if (!badge) return;
  const min = String(Math.floor(state.qrisSecondsLeft / 60)).padStart(2, "0");
  const sec = String(state.qrisSecondsLeft % 60).padStart(2, "0");
  badge.textContent = `${min}:${sec}`;
}

function stopQrisTimer(reset = false) {
  if (state.qrisTimerInterval) {
    clearInterval(state.qrisTimerInterval);
    state.qrisTimerInterval = null;
  }
  if (reset) {
    state.qrisSecondsLeft = 300;
  }
}

function renderTellerDetail(container) {
  state.generatedTellerCode = Utils.generateTellerCode();
  container.innerHTML = `
    <div class="p-4 rounded-2xl bg-subtle border border-subtle space-y-4">
      <div class="p-3.5 rounded-xl border border-subtle" style="background: var(--bg-surface);">
        <p class="text-[11px] font-bold uppercase text-muted">Kode Pembayaran Teller / Kasir</p>
        <div class="flex items-center justify-between gap-3 mt-1.5">
          <p class="font-mono text-lg sm:text-xl font-bold tracking-wider">${state.generatedTellerCode}</p>
          <button id="copyTellerBtn" type="button" class="btn btn-soft !py-1.5 !px-3 text-xs">
            <i class="fa-regular fa-copy"></i> Salin
          </button>
        </div>
      </div>

      <div>
        <p class="text-xs font-bold mb-2">Lokasi Kantor / Mitra Pembayaran Terdekat:</p>
        <div class="space-y-2">
          ${BAYARKITA_DATA.tellerLocations
            .map(
              (loc) => `
              <div class="p-2.5 rounded-xl border border-subtle text-xs" style="background: var(--bg-surface);">
                <p class="font-bold"><i class="fa-solid fa-location-dot text-[var(--brand-primary)] mr-1.5"></i>${Utils.escapeHtml(loc.name)}</p>
                <p class="text-muted mt-0.5">${Utils.escapeHtml(loc.address)}</p>
                <p class="text-[11px] text-[var(--brand-primary)] font-semibold mt-0.5">${Utils.escapeHtml(loc.hours)}</p>
              </div>
            `
            )
            .join("")}
        </div>
      </div>
    </div>
  `;

  document.getElementById("copyTellerBtn")?.addEventListener("click", () => {
    Utils.copyText(state.generatedTellerCode, "Kode pembayaran teller berhasil disalin!");
  });
}

function handleConfirmPayment() {
  if (!state.pendingOrder) return;

  if (!state.selectedPayMethod) {
    document.getElementById("paymentMethodError").classList.add("visible");
    Utils.toast("Pilih metode pembayaran terlebih dahulu!", "error");
    return;
  }

  if (state.selectedPayMethod === "qris" && state.qrisSecondsLeft <= 0) {
    Utils.toast("QRIS telah kedaluwarsa. Pilih ulang QRIS untuk membuat kode baru.", "error");
    return;
  }

  if (state.balance < state.pendingOrder.total) {
    Utils.toast("Saldo simulasi tidak mencukupi. Silakan Top Up saldo terlebih dahulu.", "error");
    return;
  }

  const order = state.pendingOrder;
  const bank = BAYARKITA_DATA.vaBanks.find((b) => b.id === state.selectedVaBankId);
  const methodLabel =
    state.selectedPayMethod === "va"
      ? `Virtual Account (${bank?.short || "VA"})`
      : state.selectedPayMethod === "qris"
      ? "QRIS"
      : `Teller / Kasir (${state.generatedTellerCode})`;

  closeModal("checkoutModal");

  runWithLoading("Memproses pembayaran & menerbitkan struk...", 1200, () => {
    const tx = {
      id: Utils.generateTransactionId(),
      date: new Date().toISOString(),
      category: order.category,
      title: order.title,
      customerName: order.customerName,
      customerNumber: order.customerNumber,
      detail: order.detail,
      method: methodLabel,
      methodCode: state.selectedPayMethod,
      amount: order.amount,
      penalty: order.penalty,
      adminFee: order.adminFee,
      total: order.total,
      status: "Berhasil",
    };

    state.balance -= order.total;
    state.transactions.unshift(tx);

    if (typeof order.onComplete === "function") {
      order.onComplete();
    }

    saveState();
    renderBalanceUI();
    renderDashboard();
    if (state.activeSection === "history") renderHistorySection();

    state.pendingOrder = null;
    openReceiptModal(tx);
    Utils.toast("Pembayaran berhasil! Bukti transaksi tersimpan.", "success");
  });
}

/* ==========================================================================
   MODAL STRUK / BUKTI PEMBAYARAN
   ========================================================================== */
function openReceiptModal(tx) {
  state.currentReceipt = tx;
  document.getElementById("receiptBody").innerHTML = `
    <div class="flex justify-between gap-3"><span class="text-muted">ID Transaksi</span><span class="font-mono font-bold">${Utils.escapeHtml(tx.id)}</span></div>
    <div class="flex justify-between gap-3"><span class="text-muted">Tanggal &amp; Waktu</span><span class="font-semibold text-right">${Utils.formatDateTime(tx.date)}</span></div>
    <div class="flex justify-between gap-3"><span class="text-muted">Layanan</span><span class="font-bold text-right">${Utils.escapeHtml(tx.title)}</span></div>
    <div class="flex justify-between gap-3"><span class="text-muted">Nama / Item</span><span class="font-semibold text-right">${Utils.escapeHtml(tx.customerName)}</span></div>
    <div class="flex justify-between gap-3"><span class="text-muted">No. Pelanggan / Kode</span><span class="font-mono font-bold text-right">${Utils.escapeHtml(tx.customerNumber)}</span></div>
    ${tx.detail ? `<div class="flex justify-between gap-3"><span class="text-muted">Rincian</span><span class="text-right text-xs max-w-[60%]">${Utils.escapeHtml(tx.detail)}</span></div>` : ""}
    <div class="flex justify-between gap-3"><span class="text-muted">Metode Bayar</span><span class="font-semibold text-right">${Utils.escapeHtml(tx.method)}</span></div>
    <div class="receipt-divider"></div>
    <div class="flex justify-between gap-3"><span class="text-muted">Nominal Pokok</span><span class="font-semibold">${Utils.formatRupiah(tx.amount)}</span></div>
    ${tx.penalty > 0 ? `<div class="flex justify-between gap-3 text-red-600 dark:text-red-400"><span>Denda</span><span class="font-semibold">${Utils.formatRupiah(tx.penalty)}</span></div>` : ""}
    <div class="flex justify-between gap-3"><span class="text-muted">Biaya Admin</span><span class="font-semibold">${tx.adminFee > 0 ? Utils.formatRupiah(tx.adminFee) : "Gratis"}</span></div>
    <div class="receipt-divider"></div>
    <div class="flex justify-between items-center p-3.5 rounded-lg bg-[var(--brand-soft)] border border-[var(--brand-soft-strong)]">
      <span class="font-semibold">Total Akhir</span>
      <span class="text-[18px] font-bold tracking-tight tabular text-[var(--brand-primary)]">${Utils.formatRupiah(tx.total)}</span>
    </div>
  `;
  openModal("receiptModal");
}

/* ==========================================================================
   SECTION 5: RIWAYAT TRANSAKSI + CHART.JS
   ========================================================================== */
function renderHistorySection() {
  const search = document.getElementById("historySearchInput").value.trim().toLowerCase();
  const catFilter = document.getElementById("historyCategoryFilter").value;
  const statusFilter = document.getElementById("historyStatusFilter").value;

  const filtered = state.transactions.filter((tx) => {
    const matchCat = catFilter === "all" || tx.category === catFilter;
    const matchStatus = statusFilter === "all" || tx.status === statusFilter;
    const haystack = `${tx.id} ${tx.title} ${tx.customerName} ${tx.customerNumber} ${tx.category} ${tx.method}`.toLowerCase();
    const matchSearch = !search || haystack.includes(search);
    return matchCat && matchStatus && matchSearch;
  });

  // Ringkasan keseluruhan
  const totalSum = state.transactions.reduce((s, t) => s + (Number(t.total) || 0), 0);
  const byCat = {};
  state.transactions.forEach((t) => {
    byCat[t.category] = (byCat[t.category] || 0) + (Number(t.total) || 0);
  });
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

  document.getElementById("historyCountStat").textContent = String(state.transactions.length);
  document.getElementById("historySumStat").textContent = Utils.formatRupiah(totalSum);
  document.getElementById("historyTopCatStat").textContent = topCat
    ? `${topCat[0]} (${Utils.formatRupiah(topCat[1])})`
    : "-";

  const tbody = document.getElementById("historyTableBody");
  const emptyState = document.getElementById("historyEmptyState");
  const clearBtn = document.getElementById("clearHistoryBtn");
  clearBtn.disabled = state.transactions.length === 0;

  if (filtered.length === 0) {
    tbody.innerHTML = "";
    emptyState.classList.remove("hidden");
  } else {
    emptyState.classList.add("hidden");
    tbody.innerHTML = filtered
      .map(
        (tx) => `
        <tr>
          <td>
            <p class="font-mono font-bold text-xs">${Utils.escapeHtml(tx.id)}</p>
            <p class="text-[11px] text-muted">${Utils.formatDateTime(tx.date)}</p>
          </td>
          <td><span class="badge badge-info">${Utils.escapeHtml(tx.category)}</span></td>
          <td>
            <p class="font-bold text-sm">${Utils.escapeHtml(tx.title)}</p>
            <p class="text-xs text-muted">${Utils.escapeHtml(tx.customerName)} • <span class="font-mono">${Utils.escapeHtml(tx.customerNumber)}</span></p>
          </td>
          <td class="text-xs font-medium">${Utils.escapeHtml(tx.method)}</td>
          <td class="text-right font-bold whitespace-nowrap">${Utils.formatRupiah(tx.total)}</td>
          <td><span class="badge badge-success">${Utils.escapeHtml(tx.status)}</span></td>
          <td class="text-center">
            <button type="button" class="btn btn-soft !py-1.5 !px-2.5 text-xs" data-view-receipt="${Utils.escapeHtml(tx.id)}">
              <i class="fa-solid fa-receipt"></i>
            </button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  renderExpenseChart();
}

function renderExpenseChart() {
  const canvas = document.getElementById("expenseChart");
  if (!canvas || typeof Chart === "undefined") return;

  const isDark = document.documentElement.classList.contains("dark");
  const textColor = isDark ? "#a5b5ae" : "#566862";
  const gridColor = isDark ? "rgba(198,240,94,0.08)" : "rgba(13,43,36,0.06)";
  const barColors = isDark
    ? ["#94a3b8", "#38bdf8", "#818cf8", "#34d399", "#c6f05e", "#fb7185"]
    : ["#d97706", "#0284c7", "#4f46e5", "#059669", "#0d2b24", "#e11d48"];

  const labels = ["PLN", "PDAM", "Internet", "Seminar", "SPP", "Pulsa & Data"];
  const totals = labels.map((cat) =>
    state.transactions.filter((t) => t.category === cat).reduce((s, t) => s + (Number(t.total) || 0), 0)
  );

  if (state.expenseChart) {
    state.expenseChart.destroy();
  }

  state.expenseChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Total Pengeluaran",
          data: totals,
          backgroundColor: barColors,
          borderRadius: 10,
          maxBarThickness: 42,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? "#1a222d" : "#11181c",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => " " + Utils.formatRupiah(ctx.raw),
          },
        },
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { family: "Plus Jakarta Sans", weight: "500", size: 11 } },
          grid: { display: false },
          border: { display: false },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          ticks: {
            color: textColor,
            font: { family: "Plus Jakarta Sans", size: 11 },
            callback: (val) => (val >= 1000 ? `${Math.round(val / 1000)}rb` : val),
          },
          grid: { color: gridColor },
        },
      },
    },
  });
}

/* ==========================================================================
   SECTION 6: BANTUAN & FAQ (Accordion)
   ========================================================================== */
function renderFaq() {
  const container = document.getElementById("faqAccordion");
  container.innerHTML = BAYARKITA_DATA.faqs
    .map(
      (item, idx) => `
      <div class="faq-item ${idx === 0 ? "open" : ""}">
        <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? "true" : "false"}">
          <span>${Utils.escapeHtml(item.q)}</span>
          <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
        </button>
        <div class="faq-content">
          <p>${Utils.escapeHtml(item.a)}</p>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const willOpen = !item.classList.contains("open");
      item.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });
}

/* ==========================================================================
   Top Up Saldo
   ========================================================================== */
function addBalance(amount) {
  const val = Number(amount);
  if (!Number.isFinite(val) || val < 10000) {
    Utils.toast("Minimal nominal Top Up simulasi adalah Rp10.000.", "error");
    return;
  }
  state.balance += val;
  saveState();
  renderBalanceUI();
  closeModal("topupModal");
  Utils.toast(`Saldo simulasi bertambah ${Utils.formatRupiah(val)}!`, "success");
}

/* ==========================================================================
   Global Event Delegation & Setup Listeners
   ========================================================================== */
function bindEvents() {
  // Navigasi SPA
  document.addEventListener("click", (e) => {
    const navBtn = e.target.closest("[data-nav]");
    if (navBtn) {
      e.preventDefault();
      navigateTo(navBtn.dataset.nav);
      return;
    }

    const quickBillBtn = e.target.closest("[data-quick-bill]");
    if (quickBillBtn) {
      navigateTo("bills");
      selectBillCategory(quickBillBtn.dataset.quickBill);
      return;
    }

    const demoNim = e.target.closest("[data-demo-tuition-nim]");
    if (demoNim) {
      navigateTo("tuition");
      switchTuitionMode("nim");
      document.getElementById("nimInput").value = demoNim.dataset.demoTuitionNim;
      handleNimSearch();
      return;
    }

    const demoCode = e.target.closest("[data-demo-tuition-code]");
    if (demoCode) {
      navigateTo("tuition");
      switchTuitionMode("code");
      document.getElementById("tuitionCodeInput").value = demoCode.dataset.demoTuitionCode;
      handleTuitionCodeSearch();
      return;
    }

    const demoBill = e.target.closest("[data-demo-bill-cat]");
    if (demoBill) {
      navigateTo("bills");
      selectBillCategory(demoBill.dataset.demoBillCat);
      document.getElementById("billNumberInput").value = demoBill.dataset.demoBillId;
      document.getElementById("clearBillInputBtn").classList.remove("hidden");
      handleBillSearch();
      return;
    }

    const fillBill = e.target.closest("[data-fill-bill]");
    if (fillBill) {
      const inp = document.getElementById("billNumberInput");
      inp.value = fillBill.dataset.fillBill;
      document.getElementById("clearBillInputBtn").classList.remove("hidden");
      setFieldError(inp, document.getElementById("billInputError"), "");
      inp.focus();
      return;
    }

    const fillNim = e.target.closest("[data-fill-nim]");
    if (fillNim) {
      const inp = document.getElementById("nimInput");
      inp.value = fillNim.dataset.fillNim;
      setFieldError(inp, document.getElementById("nimInputError"), "");
      inp.focus();
      return;
    }

    const fillCode = e.target.closest("[data-fill-tuition-code]");
    if (fillCode) {
      const inp = document.getElementById("tuitionCodeInput");
      inp.value = fillCode.dataset.fillTuitionCode;
      setFieldError(inp, document.getElementById("tuitionCodeError"), "");
      inp.focus();
      return;
    }

    const fillPhone = e.target.closest("[data-fill-phone]");
    if (fillPhone) {
      document.getElementById("phoneInput").value = fillPhone.dataset.fillPhone;
      handlePhoneInput();
      return;
    }

    const selectProv = e.target.closest("[data-select-provider]");
    if (selectProv) {
      state.selectedProviderId = selectProv.dataset.selectProvider;
      renderPulsaSection();
      return;
    }

    const nomBtn = e.target.closest("[data-pulsa-nominal]");
    if (nomBtn) {
      state.isCustomPulsa = false;
      state.selectedPulsaNominal = Number(nomBtn.dataset.pulsaNominal);
      state.selectedPulsaPrice = Number(nomBtn.dataset.pulsaPrice);
      document.getElementById("customPulsaInput").value = "";
      renderPulsaSection();
      return;
    }

    const pkgBtn = e.target.closest("[data-select-package]");
    if (pkgBtn) {
      state.selectedDataPackageId = pkgBtn.dataset.selectPackage;
      renderPulsaSection();
      return;
    }

    const receiptBtn = e.target.closest("[data-view-receipt]");
    if (receiptBtn) {
      const tx = state.transactions.find((t) => t.id === receiptBtn.dataset.viewReceipt);
      if (tx) openReceiptModal(tx);
      return;
    }

    const openTopup = e.target.closest("[data-open-topup]");
    if (openTopup) {
      openModal("topupModal");
      return;
    }

    const topupAmt = e.target.closest("[data-topup-amount]");
    if (topupAmt) {
      addBalance(Number(topupAmt.dataset.topupAmount));
      return;
    }

    const closeBtn = e.target.closest("[data-close-modal]");
    if (closeBtn) {
      closeModal(closeBtn.dataset.closeModal);
      return;
    }
  });

  // Tutup modal saat klik backdrop gelap (kecuali loadingOverlay)
  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    if (overlay.id === "loadingOverlay") return;
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  // Escape menutup modal & drawer
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSidebar();
      ["checkoutModal", "receiptModal", "topupModal", "confirmClearModal", "profileModal"].forEach(closeModal);
    }
  });

  // Drawer mobile
  document.getElementById("openSidebarBtn").addEventListener("click", openSidebar);
  document.getElementById("closeSidebarBtn").addEventListener("click", closeSidebar);
  document.getElementById("sidebarBackdrop").addEventListener("click", closeSidebar);

  // Theme & Profile
  document.getElementById("themeToggleBtn").addEventListener("click", toggleTheme);
  document.getElementById("topbarProfileBtn").addEventListener("click", openProfileModal);
  document.getElementById("sidebarProfileBtn").addEventListener("click", openProfileModal);

  // Toggle visibilitas saldo
  document.getElementById("toggleBalanceBtn").addEventListener("click", () => {
    state.balanceVisible = !state.balanceVisible;
    renderBalanceUI();
  });

  // Tab Tagihan
  document.querySelectorAll("[data-bill-tab]").forEach((btn) => {
    btn.addEventListener("click", () => selectBillCategory(btn.dataset.billTab));
  });

  // Form Tagihan + real-time error clear
  const billInput = document.getElementById("billNumberInput");
  billInput.addEventListener("input", () => {
    document.getElementById("clearBillInputBtn").classList.toggle("hidden", !billInput.value);
    if (billInput.value.trim()) {
      const v = Utils.validateBillNumber(billInput.value, state.activeBillCategory);
      setFieldError(billInput, document.getElementById("billInputError"), v.valid ? "" : v.message);
    } else {
      setFieldError(billInput, document.getElementById("billInputError"), "");
    }
  });
  document.getElementById("clearBillInputBtn").addEventListener("click", () => {
    billInput.value = "";
    document.getElementById("clearBillInputBtn").classList.add("hidden");
    setFieldError(billInput, document.getElementById("billInputError"), "");
    billInput.focus();
  });
  document.getElementById("billSearchForm").addEventListener("submit", handleBillSearch);

  // Tab & Form SPP
  document.querySelectorAll("[data-tuition-mode]").forEach((btn) => {
    btn.addEventListener("click", () => switchTuitionMode(btn.dataset.tuitionMode));
  });
  document.getElementById("nimInput").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 12);
    if (e.target.value.length > 0 && e.target.value.length < 12) {
      setFieldError(e.target, document.getElementById("nimInputError"), "NIM harus tepat 12 digit angka.");
    } else {
      setFieldError(e.target, document.getElementById("nimInputError"), "");
    }
  });
  document.getElementById("tuitionNimForm").addEventListener("submit", handleNimSearch);

  document.getElementById("tuitionCodeInput").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 20);
    setFieldError(e.target, document.getElementById("tuitionCodeError"), "");
  });
  document.getElementById("tuitionCodeForm").addEventListener("submit", handleTuitionCodeSearch);

  // Pulsa & Data
  document.getElementById("phoneInput").addEventListener("input", handlePhoneInput);
  document.querySelectorAll("[data-pulsa-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.pulsaTab = btn.dataset.pulsaTab;
      document.querySelectorAll("[data-pulsa-tab]").forEach((b) => {
        const active = b.dataset.pulsaTab === state.pulsaTab;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      document.getElementById("pulsaNominalsPane").classList.toggle("hidden", state.pulsaTab !== "pulsa");
      document.getElementById("dataPackagesPane").classList.toggle("hidden", state.pulsaTab !== "data");
      updatePulsaPreview();
    });
  });

  document.getElementById("applyCustomPulsaBtn").addEventListener("click", () => {
    const val = Number(document.getElementById("customPulsaInput").value);
    if (!Number.isFinite(val) || val < 5000 || val > 1000000) {
      Utils.toast("Nominal pulsa custom harus antara Rp5.000 – Rp1.000.000.", "error");
      return;
    }
    state.isCustomPulsa = true;
    state.selectedPulsaNominal = val;
    state.selectedPulsaPrice = val + 1500;
    renderPulsaSection();
    Utils.toast(`Nominal custom ${Utils.formatRupiah(val)} diterapkan.`, "success", 2000);
  });

  document.getElementById("pulsaProceedBtn").addEventListener("click", handlePulsaProceed);

  // Checkout Modal Methods
  document.querySelectorAll("[data-pay-method]").forEach((btn) => {
    btn.addEventListener("click", () => selectPaymentMethod(btn.dataset.payMethod));
  });
  document.getElementById("confirmPayBtn").addEventListener("click", handleConfirmPayment);

  // Receipt Actions
  document.getElementById("printReceiptBtn").addEventListener("click", () => {
    window.print();
  });
  document.getElementById("downloadPdfBtn").addEventListener("click", () => {
    if (state.currentReceipt) Utils.downloadReceiptPDF(state.currentReceipt);
  });

  // Top Up Custom Form
  document.getElementById("customTopupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("customTopupInput");
    const err = document.getElementById("customTopupError");
    const val = Number(inp.value);
    if (!Number.isFinite(val) || val < 10000) {
      setFieldError(inp, err, "Nominal minimal Rp10.000.");
      return;
    }
    setFieldError(inp, err, "");
    inp.value = "";
    addBalance(val);
  });

  // Riwayat Filter & Clear History Modal
  document.getElementById("historySearchInput").addEventListener("input", renderHistorySection);
  document.getElementById("historyCategoryFilter").addEventListener("change", renderHistorySection);
  document.getElementById("historyStatusFilter").addEventListener("change", renderHistorySection);

  document.getElementById("clearHistoryBtn").addEventListener("click", () => {
    if (state.transactions.length === 0) {
      Utils.toast("Riwayat transaksi sudah kosong.", "info");
      return;
    }
    openModal("confirmClearModal");
  });

  document.getElementById("confirmClearHistoryBtn").addEventListener("click", () => {
    state.transactions = [];
    saveState();
    closeModal("confirmClearModal");
    renderHistorySection();
    renderDashboard();
    Utils.toast("Semua riwayat transaksi berhasil dihapus.", "success");
  });

  // Reset Data Demo (di halaman FAQ)
  document.getElementById("resetDemoDataBtn").addEventListener("click", () => {
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.theme) localStorage.removeItem(k);
    });
    loadInitialState();
    selectBillCategory(state.activeBillCategory);
    initTuitionSamples();
    renderDashboard();
    renderHistorySection();
    renderPulsaSection();
    Utils.toast("Seluruh data simulasi berhasil di-reset ke awal.", "success");
  });

  // Hash navigation fallback
  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace("#", "");
    if (PAGE_META[hash] && hash !== state.activeSection) {
      navigateTo(hash, false);
    }
  });
}

/* ==========================================================================
   Bootstrap Aplikasi
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  loadInitialState();
  bindEvents();
  selectBillCategory("pln");
  initTuitionSamples();
  renderPulsaSection();
  renderFaq();
  renderDashboard();

  const initialHash = window.location.hash.replace("#", "");
  navigateTo(PAGE_META[initialHash] ? initialHash : "dashboard", false);
});
