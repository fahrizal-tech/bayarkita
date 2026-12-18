/**
 * BayarKita - Kumpulan Fungsi Utilitas
 * Formatter, validator regex, generator kode simulasi, toast, localStorage, dan export PDF.
 */

const Utils = {
  /** Format angka menjadi mata uang Rupiah (contoh: Rp245.000) */
  formatRupiah(amount) {
    const num = Number(amount) || 0;
    return "Rp" + num.toLocaleString("id-ID");
  },

  /** Format string ISO date menjadi tanggal & waktu Bahasa Indonesia */
  formatDateTime(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";
  },

  /** Format tanggal singkat (contoh: 15 Des 2026) */
  formatDateShort(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  },

  /** Escape HTML sederhana untuk mencegah XSS saat merender string dinamis */
  escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  /** Generator ID transaksi unik: BK-YYYYMMDD-XXXX */
  generateTransactionId() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `BK-${y}${m}${d}-${rand}`;
  },

  /** Generator nomor Virtual Account simulasi berdasarkan prefix bank */
  generateVANumber(bankPrefix) {
    const rand = Math.floor(1000000000 + Math.random() * 8999999999).toString();
    return `${bankPrefix}${rand.slice(0, 10)}`;
  },

  /** Generator kode pembayaran Teller / Kasir simulasi */
  generateTellerCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `TKR-${Math.floor(1000 + Math.random() * 9000)}-${suffix}`;
  },

  /** Format nomor VA menjadi kelompok 4 digit agar mudah dibaca */
  formatGroupedCode(code) {
    return String(code).replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  },

  /** Validasi nomor pelanggan umum (8-12 digit angka) */
  validateBillNumber(value, category) {
    const cleaned = String(value || "").trim();
    if (!cleaned) {
      return { valid: false, message: "Nomor pelanggan / kode referensi wajib diisi." };
    }
    if (category === "seminar") {
      if (!/^[A-Za-z0-9]{6,20}$/.test(cleaned)) {
        return {
          valid: false,
          message: "Kode referensi Seminar/Event harus alfanumerik (6–20 karakter).",
        };
      }
      return { valid: true, value: cleaned.toUpperCase() };
    }
    if (!/^\d{8,12}$/.test(cleaned)) {
      return {
        valid: false,
        message: "Nomor pelanggan harus berupa 8–12 digit angka tanpa spasi.",
      };
    }
    return { valid: true, value: cleaned };
  },

  /** Validasi NIM (tepat 12 digit angka) */
  validateNIM(value) {
    const cleaned = String(value || "").trim();
    if (!cleaned) {
      return { valid: false, message: "NIM wajib diisi." };
    }
    if (!/^\d{12}$/.test(cleaned)) {
      return {
        valid: false,
        message: "Format NIM tidak valid. Wajib tepat 12 digit angka.",
      };
    }
    return { valid: true, value: cleaned };
  },

  /** Validasi Kode Tagihan SPP (angka 10-20 digit) */
  validateTuitionCode(value) {
    const cleaned = String(value || "").trim();
    if (!cleaned) {
      return { valid: false, message: "Kode tagihan wajib diisi." };
    }
    if (!/^\d{8,20}$/.test(cleaned)) {
      return {
        valid: false,
        message: "Kode tagihan harus berupa angka (minimal 8 digit).",
      };
    }
    return { valid: true, value: cleaned };
  },

  /** Validasi nomor HP Indonesia (08..., 10-13 digit) */
  validatePhone(value) {
    const cleaned = String(value || "").replace(/\s|-/g, "");
    if (!cleaned) {
      return { valid: false, message: "Nomor HP wajib diisi." };
    }
    if (!/^08\d+$/.test(cleaned)) {
      return {
        valid: false,
        message: "Nomor HP harus diawali '08' dan hanya berisi angka.",
      };
    }
    if (cleaned.length < 10 || cleaned.length > 13) {
      return {
        valid: false,
        message: "Panjang nomor HP harus 10–13 digit.",
      };
    }
    return { valid: true, value: cleaned };
  },

  /** Deteksi provider dari prefix 4 digit nomor HP */
  detectProvider(phone) {
    const cleaned = String(phone || "").replace(/\s|-/g, "");
    if (cleaned.length < 4) return null;
    const prefix = cleaned.slice(0, 4);
    return BAYARKITA_DATA.providers.find((p) => p.prefixes.includes(prefix)) || null;
  },

  /** Wrapper aman localStorage: ambil JSON */
  getStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  /** Wrapper aman localStorage: simpan JSON */
  setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Abaikan error quota penuh
    }
  },

  /** Salin teks ke clipboard dengan fallback textarea */
  async copyText(text, successMsg = "Berhasil disalin ke clipboard!") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement("textarea");
        el.value = text;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      this.toast(successMsg, "success");
    } catch {
      this.toast("Gagal menyalin teks. Silakan salin manual.", "error");
    }
  },

  /** Tampilkan toast notification modern tanpa alert() */
  toast(message, type = "info", duration = 3200) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-exclamation",
      warning: "fa-triangle-exclamation",
      info: "fa-circle-info",
    };

    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info} toast-icon" aria-hidden="true"></i>
      <span class="toast-msg">${this.escapeHtml(message)}</span>
      <button type="button" class="toast-close" aria-label="Tutup notifikasi">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;

    const dismiss = () => {
      el.classList.add("toast-leaving");
      setTimeout(() => el.remove(), 220);
    };

    el.querySelector(".toast-close").addEventListener("click", dismiss);
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add("toast-visible"));
    setTimeout(dismiss, duration);
  },

  /** Export Struk Pembayaran ke PDF menggunakan jsPDF */
  downloadReceiptPDF(tx) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      this.toast("Library jsPDF belum termuat. Periksa koneksi internet.", "error");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a5", orientation: "portrait" });

    // Header hijau brand BayarKita
    doc.setFillColor(13, 148, 136);
    doc.rect(0, 0, 148, 34, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("BayarKita", 14, 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text("Bukti Pembayaran Resmi (Simulasi UAS)", 14, 23);

    doc.setFillColor(209, 250, 229);
    doc.roundedRect(104, 11, 30, 10, 2, 2, "F");
    doc.setTextColor(6, 95, 70);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("BERHASIL", 119, 17.5, { align: "center" });

    // Isi transaksi
    doc.setTextColor(15, 23, 42);
    let y = 46;

    const addRow = (label, value, boldValue = false) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(label, 14, y);
      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", boldValue ? "bold" : "normal");
      const lines = doc.splitTextToSize(String(value), 78);
      doc.text(lines, 134, y, { align: "right" });
      y += Math.max(7.5, lines.length * 5.2 + 2.2);
    };

    addRow("ID Transaksi", tx.id, true);
    addRow("Tanggal / Waktu", this.formatDateTime(tx.date));
    addRow("Kategori", tx.category);
    addRow("Layanan", tx.title, true);
    addRow("Nama / Deskripsi", tx.customerName);
    addRow("Nomor / Kode", tx.customerNumber, true);
    if (tx.detail) addRow("Rincian", tx.detail);
    addRow("Metode Bayar", tx.method);

    // Garis pemisah
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineDashPattern([1.5, 1.5], 0);
    doc.line(14, y, 134, y);
    doc.setLineDashPattern([], 0);
    y += 8;

    addRow("Nominal Pokok", this.formatRupiah(tx.amount));
    if (tx.penalty > 0) addRow("Denda Keterlambatan", this.formatRupiah(tx.penalty));
    addRow("Biaya Admin", tx.adminFee > 0 ? this.formatRupiah(tx.adminFee) : "Gratis");

    // Box Total Akhir
    y += 2;
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.roundedRect(14, y, 120, 14, 2.5, 2.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Total Pembayaran", 20, y + 9);
    doc.setTextColor(13, 148, 136);
    doc.setFontSize(13);
    doc.text(this.formatRupiah(tx.total), 128, y + 9, { align: "right" });

    // Footer
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      "Terima kasih telah menggunakan BayarKita. Simpan bukti pembayaran ini sebagai referensi transaksi simulasi Anda.",
      74,
      194,
      { align: "center", maxWidth: 118 }
    );

    doc.save(`Struk-BayarKita-${tx.id}.pdf`);
    this.toast("Struk PDF berhasil diunduh.", "success");
  },
};
