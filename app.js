"use strict";

/*
  Data utama dimuat dari data-keramik.json agar mudah diperbarui pemilik situs.
  FALLBACK_DATA dipakai hanya bila file tidak bisa dimuat (misalnya dibuka lewat file://).
  Bila mengubah harga, ubah data-keramik.json yang menjadi sumber utama di GitHub Pages.
*/
const FALLBACK_DATA = {
  metadata: {
    last_updated: "Des 2026",
    sumber_referensi: "Katalog Ritel Bangunan & Standar AHSP",
    versi_rumus: "1.2-tukang-verified"
  },
  ukuran_keramik: [
    { id: "30x30", label: "30 x 30 cm (Teras / Kamar Mandi)", isi_per_dus: 11, luas_per_dus: 0.99, harga_min: 52000, harga_max: 70000 },
    { id: "40x40", label: "40 x 40 cm (Ruang Standar)", isi_per_dus: 6, luas_per_dus: 0.96, harga_min: 58000, harga_max: 85000 },
    { id: "50x50", label: "50 x 50 cm (Ruang Keluarga)", isi_per_dus: 4, luas_per_dus: 1.0, harga_min: 68000, harga_max: 95000 },
    { id: "60x60", label: "60 x 60 cm (Granit / Ruang Utama)", isi_per_dus: 4, luas_per_dus: 1.44, harga_min: 115000, harga_max: 185000 }
  ],
  material_pendamping: {
    mortar: { nama: "Semen Perekat Keramik (Mortar Instan)", kebutuhan_kg_per_m2: 5, berat_per_sak_kg: 40, harga_sak_min: 110000, harga_sak_max: 125000 },
    nat: { nama: "Tepung Pengisi Nat Keramik", kebutuhan_kg_per_dus: 0.25, berat_per_bungkus_kg: 1, harga_bks_min: 16000, harga_bks_max: 22000 }
  }
};
const DEFAULTS = { panjang: 4, lebar: 3, ukuranId: "40x40", waste: 0.05, hargaManual: 75000 };

const el = (id) => document.getElementById(id);
const els = {
  form: el("calcForm"),
  panjang: el("inputPanjang"),
  lebar: el("inputLebar"),
  errorDimensi: el("errorDimensi"),
  selectKeramik: el("selectKeramik"),
  specKeramikInfo: el("specKeramikInfo"),
  displayLuasBersih: el("displayLuasBersih"),
  radios: [...document.querySelectorAll('input[name="polaPasang"]')],
  btnModePasar: el("btnModePasar"),
  btnModeManual: el("btnModeManual"),
  panelModePasar: el("panelModePasar"),
  panelModeManual: el("panelModeManual"),
  displayRentangHargaDus: el("displayRentangHargaDus"),
  inputHargaManual: el("inputHargaManual"),
  badgeModeHarga: el("badgeModeHarga"),
  displayTotalBiaya: el("displayTotalBiaya"),
  resJumlahDus: el("resJumlahDus"),
  resJumlahKeping: el("resJumlahKeping"),
  resJumlahMortar: el("resJumlahMortar"),
  resDetailMortar: el("resDetailMortar"),
  resJumlahNat: el("resJumlahNat"),
  resDetailNat: el("resDetailNat"),
  tblNamaKeramik: el("tblNamaKeramik"),
  tblCatatanWaste: el("tblCatatanWaste"),
  tblVolKeramik: el("tblVolKeramik"),
  tblBiayaKeramik: el("tblBiayaKeramik"),
  tblVolMortar: el("tblVolMortar"),
  tblBiayaMortar: el("tblBiayaMortar"),
  tblVolNat: el("tblVolNat"),
  tblBiayaNat: el("tblBiayaNat"),
  shoppingChecklist: el("shoppingChecklist"),
  checklistEmpty: el("checklistEmpty"),
  copyChecklistBtn: el("copyChecklistBtn"),
  resetBtn: el("resetBtn"),
  dataSourceLabel: el("dataSourceLabel"),
  lastUpdatedLabel: el("lastUpdatedLabel"),
  toast: el("toast"),
  toastMessage: el("toastMessage"),
  openJsonModalBtn: el("openJsonModalBtn"),
  jsonModal: el("jsonModal"),
  closeJsonModalBtn: el("closeJsonModalBtn"),
  jsonPreviewContent: el("jsonPreviewContent"),
  copyJsonBtn: el("copyJsonBtn"),
  marketLinks: [...document.querySelectorAll("[data-marketplace]")]
};

let DATA = FALLBACK_DATA;
let modeHarga = "pasar";
let teksDaftarBelanjaTerakhir = "";
let toastTimer = null;

function formatRupiah(angka) {
  return "Rp\u00a0" + Math.round(angka).toLocaleString("id-ID");
}
function formatDesimal(angka) {
  return Number(angka).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function showToast(pesan) {
  els.toastMessage.textContent = pesan;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 2800);
}

function isValidData(data) {
  return Boolean(data && Array.isArray(data.ukuran_keramik) && data.ukuran_keramik.length &&
    data.material_pendamping && data.material_pendamping.mortar && data.material_pendamping.nat &&
    data.metadata);
}

async function loadData() {
  try {
    const response = await fetch("data-keramik.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (!isValidData(data)) throw new Error("Format data tidak valid");
    DATA = data;
  } catch {
    DATA = FALLBACK_DATA;
  }
}

function initDropdownKeramik() {
  els.lastUpdatedLabel.textContent = DATA.metadata.last_updated;
  els.dataSourceLabel.textContent = DATA.metadata.sumber_referensi;
  els.selectKeramik.replaceChildren();
  for (const item of DATA.ukuran_keramik) {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = item.label;
    if (item.id === DEFAULTS.ukuranId) opt.selected = true;
    els.selectKeramik.appendChild(opt);
  }
  els.jsonPreviewContent.textContent = JSON.stringify(DATA, null, 2);
}

function renderSpecInfo(keramik) {
  els.specKeramikInfo.replaceChildren();
  const parts = [
    ["Isi:", keramik.isi_per_dus + " keping/dus"],
    ["Cakupan:", formatDesimal(keramik.luas_per_dus) + " m\u00b2/dus"]
  ];
  parts.forEach(([label, value], index) => {
    if (index > 0) {
      const dot = document.createElement("span");
      dot.setAttribute("aria-hidden", "true");
      dot.textContent = "\u2022";
      els.specKeramikInfo.appendChild(dot);
    }
    const span = document.createElement("span");
    span.append(label + " ");
    const strong = document.createElement("strong");
    strong.textContent = value;
    span.appendChild(strong);
    els.specKeramikInfo.appendChild(span);
  });
}

function renderShoppingChecklist(data) {
  const items = [
    {
      judul: data.totalDus + " Dus Keramik " + data.keramikLabel,
      sub: "Total " + data.totalKeping + " keping (sudah termasuk cadangan " + data.persenWaste + "%). Pastikan kode produksi/seri bakar sama."
    },
    {
      judul: data.jumlahSakMortar + " Sak Semen Perekat / Mortar Instan (40 kg)",
      sub: "Daya rekat lebih stabil mencegah keramik kopong/mengangkat (popping)."
    },
    {
      judul: data.jumlahBksNat + " Bungkus Tepung Pengisi Nat Keramik (1 kg)",
      sub: "Pilih warna nat yang senada dengan motif dasar keramik."
    },
    {
      judul: "1 Pak Tile Spacer / Nat Plastik (1.5 mm – 2 mm)",
      sub: "Opsional — sangat membantu agar garis pertemuan antar keramik lurus seragam."
    }
  ];
  els.shoppingChecklist.replaceChildren();
  for (const item of items) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const textWrap = document.createElement("span");
    const title = document.createElement("span");
    title.className = "item-title";
    title.textContent = item.judul;
    const sub = document.createElement("span");
    sub.className = "item-sub";
    sub.textContent = item.sub;
    textWrap.append(title, sub);
    label.append(checkbox, textWrap);
    li.appendChild(label);
    els.shoppingChecklist.appendChild(li);
  }
  els.checklistEmpty.hidden = data.totalDus > 0;

  teksDaftarBelanjaTerakhir = [
    "📋 *DAFTAR BELANJA KERAMIK & MATERIAL*",
    "Ukuran Ruangan: " + data.panjang + "m x " + data.lebar + "m (" + formatDesimal(data.luasBersih) + " m\u00b2)",
    "----------------------------------------",
    "1. Keramik " + data.keramikLabel + ": *" + data.totalDus + " dus* (" + data.totalKeping + " keping, cadangan " + data.persenWaste + "%)",
    "2. Semen Perekat (Mortar 40 kg): *" + data.jumlahSakMortar + " sak*",
    "3. Tepung Pengisi Nat (1 kg): *" + data.jumlahBksNat + " bungkus*",
    "4. Tile Spacer 1.5mm/2mm: *1 pak* (opsional)",
    "----------------------------------------",
    "💰 Estimasi Total Material: *" + data.totalBiayaText.replace(/\u00a0/g, " ") + "*",
    "⚠️ Catatan Toko: Cek kode produksi/seri bakar kardus harus sama semua."
  ].join("\n");
}

function setDimensiError(hasError) {
  els.errorDimensi.hidden = !hasError;
  els.panjang.setAttribute("aria-invalid", String(hasError));
  els.lebar.setAttribute("aria-invalid", String(hasError));
}

function hitungKebutuhan() {
  const panjangRaw = parseFloat(els.panjang.value);
  const lebarRaw = parseFloat(els.lebar.value);
  const panjang = Math.max(0, panjangRaw || 0);
  const lebar = Math.max(0, lebarRaw || 0);
  const dimensiValid = Number.isFinite(panjangRaw) && Number.isFinite(lebarRaw) && panjang > 0 && lebar > 0;
  setDimensiError(!dimensiValid);

  const luasBersih = panjang * lebar;
  const keramik = DATA.ukuran_keramik.find((k) => k.id === els.selectKeramik.value) || DATA.ukuran_keramik[0];
  renderSpecInfo(keramik);
  els.displayRentangHargaDus.textContent = formatRupiah(keramik.harga_min) + " \u2013\u00a0" + formatRupiah(keramik.harga_max) + " / dus";

  const checkedRadio = els.radios.find((r) => r.checked);
  const faktorWaste = checkedRadio ? parseFloat(checkedRadio.value) : DEFAULTS.waste;
  const persenWaste = Math.round(faktorWaste * 100);
  const luasDenganCadangan = luasBersih * (1 + faktorWaste);

  const totalDus = luasBersih > 0 ? Math.ceil(luasDenganCadangan / keramik.luas_per_dus) : 0;
  const totalKeping = totalDus * keramik.isi_per_dus;
  const luasTotalKeramik = totalDus * keramik.luas_per_dus;

  const mMortar = DATA.material_pendamping.mortar;
  const kebutuhanMortarKg = luasBersih * mMortar.kebutuhan_kg_per_m2;
  const jumlahSakMortar = luasBersih > 0 ? Math.ceil(kebutuhanMortarKg / mMortar.berat_per_sak_kg) : 0;
  const biayaMortarMin = jumlahSakMortar * mMortar.harga_sak_min;
  const biayaMortarMax = jumlahSakMortar * mMortar.harga_sak_max;

  const mNat = DATA.material_pendamping.nat;
  const kebutuhanNatKg = totalDus * mNat.kebutuhan_kg_per_dus;
  const jumlahBksNat = totalDus > 0 ? Math.ceil(kebutuhanNatKg / mNat.berat_per_bungkus_kg) : 0;
  const biayaNatMin = jumlahBksNat * mNat.harga_bks_min;
  const biayaNatMax = jumlahBksNat * mNat.harga_bks_max;

  let biayaKeramikText;
  let totalBiayaText;
  if (modeHarga === "pasar") {
    const biayaKeramikMin = totalDus * keramik.harga_min;
    const biayaKeramikMax = totalDus * keramik.harga_max;
    biayaKeramikText = formatRupiah(biayaKeramikMin) + " \u2013\u00a0" + formatRupiah(biayaKeramikMax);
    totalBiayaText = formatRupiah(biayaKeramikMin + biayaMortarMin + biayaNatMin) + " \u2013\u00a0" + formatRupiah(biayaKeramikMax + biayaMortarMax + biayaNatMax);
    els.badgeModeHarga.textContent = "Mode Rentang Pasar";
  } else {
    const hargaManual = Math.max(0, parseFloat(els.inputHargaManual.value) || 0);
    const biayaKeramikPasti = totalDus * hargaManual;
    biayaKeramikText = formatRupiah(biayaKeramikPasti) + " (Pasti)";
    totalBiayaText = formatRupiah(biayaKeramikPasti + biayaMortarMin + biayaNatMin) + " \u2013\u00a0" + formatRupiah(biayaKeramikPasti + biayaMortarMax + biayaNatMax);
    els.badgeModeHarga.textContent = "Manual: " + formatRupiah(hargaManual) + "/dus";
  }

  els.displayLuasBersih.textContent = formatDesimal(luasBersih) + " m\u00b2";
  els.displayTotalBiaya.textContent = totalBiayaText;
  els.resJumlahDus.textContent = String(totalDus);
  els.resJumlahKeping.textContent = "Total " + totalKeping + " keping (cakupan " + formatDesimal(luasTotalKeramik) + " m\u00b2)";
  els.resJumlahMortar.textContent = String(jumlahSakMortar);
  els.resDetailMortar.textContent = "Est. " + formatDesimal(kebutuhanMortarKg) + " kg (" + mMortar.kebutuhan_kg_per_m2 + " kg/m\u00b2)";
  els.resJumlahNat.textContent = String(jumlahBksNat);
  els.resDetailNat.textContent = "Est. " + formatDesimal(kebutuhanNatKg) + " kg (" + mNat.kebutuhan_kg_per_dus + " kg/dus)";

  els.tblNamaKeramik.textContent = "Keramik " + keramik.label.split("(")[0].trim();
  els.tblCatatanWaste.textContent = "Termasuk cadangan potong & pecah " + persenWaste + "%";
  els.tblVolKeramik.textContent = totalDus + " dus";
  els.tblBiayaKeramik.textContent = biayaKeramikText;
  els.tblVolMortar.textContent = jumlahSakMortar + " sak";
  els.tblBiayaMortar.textContent = formatRupiah(biayaMortarMin) + " \u2013\u00a0" + formatRupiah(biayaMortarMax);
  els.tblVolNat.textContent = jumlahBksNat + " bks";
  els.tblBiayaNat.textContent = formatRupiah(biayaNatMin) + " \u2013\u00a0" + formatRupiah(biayaNatMax);

  renderShoppingChecklist({
    panjang, lebar, luasBersih,
    keramikLabel: keramik.label,
    totalDus, totalKeping, persenWaste,
    jumlahSakMortar, jumlahBksNat,
    totalBiayaText
  });
}

function setModeHarga(mode) {
  modeHarga = mode;
  const isPasar = mode === "pasar";
  els.btnModePasar.setAttribute("aria-pressed", String(isPasar));
  els.btnModeManual.setAttribute("aria-pressed", String(!isPasar));
  els.panelModePasar.hidden = !isPasar;
  els.panelModeManual.hidden = isPasar;
  if (!isPasar) {
    const keramik = DATA.ukuran_keramik.find((k) => k.id === els.selectKeramik.value);
    if (keramik && (!els.inputHargaManual.value || Number(els.inputHargaManual.value) <= 0)) {
      els.inputHargaManual.value = String(Math.round((keramik.harga_min + keramik.harga_max) / 2));
    }
  }
  hitungKebutuhan();
}

async function salinTeks(teks) {
  // jalankan dulu secara sinkron agar izin klik pengguna masih berlaku,
  // sama seperti kode asli di Google Sites yang memakai execCommand.
  const textarea = document.createElement("textarea");
  textarea.value = teks;
  textarea.readOnly = true;
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let berhasil = false;
  try {
    berhasil = document.execCommand("copy");
  } catch {
    berhasil = false;
  }
  textarea.remove();
  if (berhasil) return true;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(teks);
      return true;
    } catch {
      // Clipboard API juga ditolak, pakai opsi salin manual.
    }
  }
  return false;
}

// Prevent a plain form submit (Enter in a number field) from reloading the page.
els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  hitungKebutuhan();
});
els.panjang.addEventListener("input", hitungKebutuhan);
els.lebar.addEventListener("input", hitungKebutuhan);
els.selectKeramik.addEventListener("change", hitungKebutuhan);
els.inputHargaManual.addEventListener("input", hitungKebutuhan);
for (const radio of els.radios) radio.addEventListener("change", hitungKebutuhan);
els.btnModePasar.addEventListener("click", () => setModeHarga("pasar"));
els.btnModeManual.addEventListener("click", () => setModeHarga("manual"));

els.openJsonModalBtn.addEventListener("click", () => {
  els.jsonModal.showModal();
});

els.closeJsonModalBtn.addEventListener("click", () => {
  els.jsonModal.close();
});

els.jsonModal.addEventListener("click", (event) => {
  if (event.target === els.jsonModal) els.jsonModal.close();
});

els.copyJsonBtn.addEventListener("click", async () => {
  let berhasil = false;
  try {
    berhasil = await salinTeks(JSON.stringify(DATA, null, 2));
  } catch {
    berhasil = false;
  }
  showToast(berhasil ? "Struktur JSON berhasil disalin!" : "Gagal menyalin JSON.");
});

for (const link of els.marketLinks) {
  link.addEventListener("click", () => {
    showToast("Simulasi tautan afiliasi: " + link.dataset.marketplace);
  });
}

els.copyChecklistBtn.addEventListener("click", async () => {
  let berhasil = false;
  try {
    berhasil = await salinTeks(teksDaftarBelanjaTerakhir);
  } catch {
    berhasil = false;
  }
  showToast(berhasil ? "Daftar belanja berhasil disalin! Siap ditempel ke WhatsApp." : "Gagal menyalin otomatis. Silakan coba lagi.");
});

els.resetBtn.addEventListener("click", () => {
  els.panjang.value = String(DEFAULTS.panjang);
  els.lebar.value = String(DEFAULTS.lebar);
  els.selectKeramik.value = DEFAULTS.ukuranId;
  els.inputHargaManual.value = String(DEFAULTS.hargaManual);
  els.radios.forEach((radio, index) => { radio.checked = index === 0; });
  setModeHarga("pasar");
  showToast("Pengaturan dikembalikan ke ukuran standar 4m x 3m.");
});

loadData().then(() => {
  initDropdownKeramik();
  hitungKebutuhan();
});
