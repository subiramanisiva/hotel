/* eslint-disable no-alert */
(() => {
  "use strict";

  const STORAGE_KEYS = {
    menuItems: "menuItems",
    sales: "sales",
    settings: "settings",
  };

  const DEFAULT_SETTINGS = {
    shopName: "Billing",
    currency: "INR",
    taxRate: 0,
    upiId: "",
  };

  const DEFAULT_MENU = [
    { name: "Idli", category: "Idli", price: 30, imageUrl: svgThumb("Idli", "#6ee7ff", "#0b1220"), isActive: true },
    { name: "Tea", category: "Tea", price: 15, imageUrl: svgThumb("Tea", "#a78bfa", "#0b1220"), isActive: true },
    { name: "Coffee", category: "Coffee", price: 20, imageUrl: svgThumb("Coffee", "#2ee59d", "#0b1220"), isActive: true },
    { name: "Vada", category: "Vada", price: 25, imageUrl: svgThumb("Vada", "#ffd166", "#0b1220"), isActive: true },
    { name: "Puri", category: "Puri", price: 35, imageUrl: svgThumb("Puri", "#ff6b6b", "#0b1220"), isActive: true },
    { name: "Palam Puri", category: "Palam Puri", price: 40, imageUrl: svgThumb("Palam", "#9bf6ff", "#0b1220"), isActive: true },
  ];

  /** @type {{ settings: any, menuItems: any[], sales: any[], cart: Record<string, number>, ui: any }} */
  const state = {
    settings: { ...DEFAULT_SETTINGS },
    menuItems: [],
    sales: [],
    cart: {},
    ui: {
      activeTab: "billing",
      activeCategory: "All",
      search: "",
      reportMonth: monthKey(new Date()),
      lastPayString: "",
    },
  };

  // ---------- Utils ----------
  function uid(prefix = "id") {
    return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
  }

  function monthKey(d) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${yyyy}-${mm}`;
  }

  function formatINR(amount) {
    const v = Number(amount) || 0;
    return v.toLocaleString("en-IN", { style: "currency", currency: "INR" });
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function svgThumb(text, fg, bg) {
    const safe = encodeURIComponent(text.slice(0, 7));
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${fg}" stop-opacity="0.95"/>
            <stop offset="1" stop-color="${fg}" stop-opacity="0.35"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="88" height="88" rx="18" fill="${bg}"/>
        <rect x="10" y="10" width="68" height="68" rx="16" fill="url(#g)"/>
        <text x="44" y="50" text-anchor="middle" font-size="16" font-family="ui-sans-serif,system-ui" fill="${bg}" font-weight="800">${escapeXml(
          text.slice(0, 7),
        )}</text>
      </svg>
    `.trim();
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}#${safe}`;
  }

  function escapeXml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function ensureSeeded() {
    const existing = loadJson(STORAGE_KEYS.menuItems, null);
    if (!existing || !Array.isArray(existing) || existing.length === 0) {
      const seeded = DEFAULT_MENU.map((m) => ({ id: uid("menu"), ...m }));
      saveJson(STORAGE_KEYS.menuItems, seeded);
    }
    const settings = loadJson(STORAGE_KEYS.settings, null);
    if (!settings) saveJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    const sales = loadJson(STORAGE_KEYS.sales, null);
    if (!sales) saveJson(STORAGE_KEYS.sales, []);
  }

  function loadState() {
    ensureSeeded();
    state.settings = { ...DEFAULT_SETTINGS, ...loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS) };
    state.menuItems = loadJson(STORAGE_KEYS.menuItems, []);
    state.sales = loadJson(STORAGE_KEYS.sales, []);
    state.ui.reportMonth = state.ui.reportMonth || monthKey(new Date());
  }

  function persist() {
    saveJson(STORAGE_KEYS.settings, state.settings);
    saveJson(STORAGE_KEYS.menuItems, state.menuItems);
    saveJson(STORAGE_KEYS.sales, state.sales);
  }

  // ---------- DOM ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const els = {
    tabBtns: () => $$(".tabBtn"),
    tabPanels: () => $$(".tabPanel"),
    btnResetDemo: $("#btnResetDemo"),

    categoryChips: $("#categoryChips"),
    menuGrid: $("#menuGrid"),
    menuSearch: $("#menuSearch"),

    cartList: $("#cartList"),
    cartMeta: $("#cartMeta"),
    subtotalValue: $("#subtotalValue"),
    taxValue: $("#taxValue"),
    totalValue: $("#totalValue"),
    taxRate: $("#taxRate"),
    taxRatePill: $("#taxRatePill"),
    upiId: $("#upiId"),

    btnClearCart: $("#btnClearCart"),
    btnPayQr: $("#btnPayQr"),
    btnCompleteSale: $("#btnCompleteSale"),
    btnPrintBill: $("#btnPrintBill"),

    // Menu CRUD
    menuForm: $("#menuForm"),
    menuId: $("#menuId"),
    menuName: $("#menuName"),
    menuCategory: $("#menuCategory"),
    menuPrice: $("#menuPrice"),
    menuActive: $("#menuActive"),
    menuImageFile: $("#menuImageFile"),
    btnCancelEdit: $("#btnCancelEdit"),
    menuTableBody: $("#menuTableBody"),
    menuCount: $("#menuCount"),
    categoryList: $("#categoryList"),

    // Reports
    reportMonth: $("#reportMonth"),
    btnExportCsv: $("#btnExportCsv"),
    btnClearSales: $("#btnClearSales"),
    kpiOrders: $("#kpiOrders"),
    kpiRevenue: $("#kpiRevenue"),
    kpiTopItem: $("#kpiTopItem"),
    topItems: $("#topItems"),
    salesTableBody: $("#salesTableBody"),

    // QR
    qrModal: $("#qrModal"),
    qrCanvas: $("#qrCanvas"),
    qrText: $("#qrText"),
    btnCopyPayString: $("#btnCopyPayString"),

    // Print
    printArea: $("#printArea"),
  };

  // ---------- Core: tabs ----------
  function setTab(tab) {
    state.ui.activeTab = tab;
    els.tabBtns().forEach((b) => b.classList.toggle("isActive", b.dataset.tab === tab));
    els.tabPanels().forEach((p) => p.classList.toggle("isActive", p.dataset.tabPanel === tab));
    if (tab === "reports") renderReports();
    if (tab === "menu") renderMenuAdmin();
    if (tab === "billing") renderBilling();
  }

  // ---------- Menu filtering ----------
  function categories() {
    const set = new Set(state.menuItems.map((m) => m.category).filter(Boolean));
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }

  function visibleMenuItems() {
    const q = (state.ui.search || "").trim().toLowerCase();
    return state.menuItems
      .filter((m) => m.isActive)
      .filter((m) => (state.ui.activeCategory === "All" ? true : m.category === state.ui.activeCategory))
      .filter((m) => (!q ? true : `${m.name} ${m.category}`.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // ---------- Cart ----------
  function addToCart(menuId) {
    state.cart[menuId] = (state.cart[menuId] || 0) + 1;
    renderCart();
  }

  function updateCartQty(menuId, delta) {
    const next = (state.cart[menuId] || 0) + delta;
    if (next <= 0) delete state.cart[menuId];
    else state.cart[menuId] = next;
    renderCart();
  }

  function clearCart() {
    state.cart = {};
    renderCart();
  }

  function cartLines() {
    const idToItem = new Map(state.menuItems.map((m) => [m.id, m]));
    return Object.entries(state.cart)
      .map(([menuId, qty]) => {
        const item = idToItem.get(menuId);
        if (!item) return null;
        const lineTotal = qty * (Number(item.price) || 0);
        return { menuId, qty, name: item.name, price: Number(item.price) || 0, lineTotal };
      })
      .filter(Boolean);
  }

  function computeTotals() {
    const lines = cartLines();
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const taxRate = Math.max(0, Number(state.settings.taxRate) || 0);
    const tax = (subtotal * taxRate) / 100;
    const total = subtotal + tax;
    return { lines, subtotal, taxRate, tax, total };
  }

  // ---------- Billing render ----------
  function renderCategoryChips() {
    const cats = categories();
    els.categoryChips.innerHTML = cats
      .map(
        (c) =>
          `<button class="chip ${c === state.ui.activeCategory ? "isActive" : ""}" type="button" data-cat="${escapeHtml(
            c,
          )}">${escapeHtml(c)}</button>`,
      )
      .join("");
    els.categoryChips.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.ui.activeCategory = btn.dataset.cat;
        renderBilling();
      });
    });
  }

  function renderMenuGrid() {
    const items = visibleMenuItems();
    if (items.length === 0) {
      els.menuGrid.innerHTML = `<div class="muted">No items match your filter.</div>`;
      return;
    }
    els.menuGrid.innerHTML = items
      .map((m) => {
        const price = formatINR(m.price);
        return `
          <button class="menuCard" type="button" data-menu-id="${escapeHtml(m.id)}" title="Add to cart">
            <img class="menuThumb" alt="" src="${escapeHtml(m.imageUrl || svgThumb(m.name, "#6ee7ff", "#0b1220"))}" />
            <div>
              <div class="menuName">${escapeHtml(m.name)}</div>
              <div class="menuMeta">${escapeHtml(m.category || "")}</div>
            </div>
            <div class="menuPrice">${escapeHtml(price)}</div>
          </button>
        `;
      })
      .join("");

    els.menuGrid.querySelectorAll(".menuCard").forEach((card) => {
      card.addEventListener("click", () => addToCart(card.dataset.menuId));
    });
  }

  function renderCart() {
    const { lines, subtotal, taxRate, tax, total } = computeTotals();
    const count = lines.reduce((s, l) => s + l.qty, 0);
    els.cartMeta.textContent = `${count} item${count === 1 ? "" : "s"}`;
    els.subtotalValue.textContent = formatINR(subtotal);
    els.taxValue.textContent = formatINR(tax);
    els.totalValue.textContent = formatINR(total);
    els.taxRatePill.textContent = `${taxRate}%`;

    if (lines.length === 0) {
      els.cartList.innerHTML = `<div class="muted">Cart is empty.</div>`;
      return;
    }

    els.cartList.innerHTML = lines
      .map(
        (l) => `
        <div class="cartItem" data-menu-id="${escapeHtml(l.menuId)}">
          <div>
            <div class="menuName">${escapeHtml(l.name)}</div>
            <div class="menuMeta">${escapeHtml(formatINR(l.price))} × ${l.qty} = ${escapeHtml(formatINR(l.lineTotal))}</div>
          </div>
          <div class="qty">
            <button class="qtyBtn" type="button" data-act="dec" aria-label="Decrease">−</button>
            <div class="qtyNum">${l.qty}</div>
            <button class="qtyBtn" type="button" data-act="inc" aria-label="Increase">+</button>
            <button class="qtyBtn danger" type="button" data-act="del" aria-label="Remove">✕</button>
          </div>
        </div>
      `,
      )
      .join("");

    els.cartList.querySelectorAll(".cartItem").forEach((row) => {
      const id = row.dataset.menuId;
      row.querySelectorAll(".qtyBtn").forEach((b) => {
        b.addEventListener("click", () => {
          const act = b.dataset.act;
          if (act === "inc") updateCartQty(id, 1);
          if (act === "dec") updateCartQty(id, -1);
          if (act === "del") {
            delete state.cart[id];
            renderCart();
          }
        });
      });
    });
  }

  function renderBilling() {
    renderCategoryChips();
    renderMenuGrid();
    renderCart();
  }

  // ---------- CRUD ----------
  function setFormMode(editItem) {
    if (!editItem) {
      els.menuId.value = "";
      els.menuName.value = "";
      els.menuCategory.value = "";
      els.menuPrice.value = "0";
      els.menuActive.value = "true";
      els.menuImageFile.value = "";
      return;
    }
    els.menuId.value = editItem.id;
    els.menuName.value = editItem.name || "";
    els.menuCategory.value = editItem.category || "";
    els.menuPrice.value = String(Number(editItem.price) || 0);
    els.menuActive.value = String(Boolean(editItem.isActive));
    els.menuImageFile.value = "";
  }

  async function fileToDataUrl(file) {
    return await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("Failed to read file"));
      r.readAsDataURL(file);
    });
  }

  async function upsertMenuItemFromForm() {
    const id = els.menuId.value.trim();
    const name = els.menuName.value.trim();
    const category = els.menuCategory.value.trim();
    const price = Math.max(0, Number(els.menuPrice.value) || 0);
    const isActive = els.menuActive.value === "true";

    let imageUrl = "";
    const file = els.menuImageFile.files && els.menuImageFile.files[0];
    if (file) imageUrl = await fileToDataUrl(file);

    if (!name || !category) return;

    if (!id) {
      state.menuItems.unshift({
        id: uid("menu"),
        name,
        category,
        price,
        imageUrl: imageUrl || svgThumb(name, "#6ee7ff", "#0b1220"),
        isActive,
      });
    } else {
      const idx = state.menuItems.findIndex((m) => m.id === id);
      if (idx >= 0) {
        state.menuItems[idx] = {
          ...state.menuItems[idx],
          name,
          category,
          price,
          isActive,
          ...(imageUrl ? { imageUrl } : {}),
        };
      }
    }
    persist();
    setFormMode(null);
    renderMenuAdmin();
    renderBilling();
  }

  function deleteMenuItem(id) {
    const usedInCart = Boolean(state.cart[id]);
    if (usedInCart) delete state.cart[id];
    state.menuItems = state.menuItems.filter((m) => m.id !== id);
    persist();
    renderMenuAdmin();
    renderBilling();
    renderCart();
  }

  function renderMenuAdmin() {
    const cats = categories().filter((c) => c !== "All");
    els.categoryList.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("");

    els.menuCount.textContent = `${state.menuItems.length} item${state.menuItems.length === 1 ? "" : "s"}`;
    els.menuTableBody.innerHTML = state.menuItems
      .slice()
      .sort((a, b) => `${a.category} ${a.name}`.localeCompare(`${b.category} ${b.name}`))
      .map((m) => {
        return `
          <tr data-id="${escapeHtml(m.id)}">
            <td>
              <div class="row gapSm">
                <img class="menuThumb" alt="" src="${escapeHtml(m.imageUrl || svgThumb(m.name, "#6ee7ff", "#0b1220"))}" />
                <div>
                  <div class="menuName">${escapeHtml(m.name)}</div>
                  <div class="menuMeta">${escapeHtml(m.id)}</div>
                </div>
              </div>
            </td>
            <td>${escapeHtml(m.category || "")}</td>
            <td class="right">${escapeHtml(formatINR(m.price))}</td>
            <td>${m.isActive ? '<span class="pill">Active</span>' : '<span class="pill">Inactive</span>'}</td>
            <td class="right">
              <button class="btn btnGhost" type="button" data-act="edit">Edit</button>
              <button class="btn btnGhost danger" type="button" data-act="del">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");

    els.menuTableBody.querySelectorAll("tr").forEach((tr) => {
      const id = tr.dataset.id;
      tr.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          const act = b.dataset.act;
          if (act === "edit") {
            const item = state.menuItems.find((m) => m.id === id);
            setFormMode(item || null);
          }
          if (act === "del") {
            if (confirm("Delete this item?")) deleteMenuItem(id);
          }
        });
      });
    });
  }

  // ---------- Sales + Reports ----------
  function completeSale(paymentMethod) {
    const { lines, subtotal, taxRate, tax, total } = computeTotals();
    if (lines.length === 0) return;
    const sale = {
      id: uid("sale"),
      ts: Date.now(),
      monthKey: monthKey(new Date()),
      items: lines.map((l) => ({ menuId: l.menuId, name: l.name, qty: l.qty, price: l.price })),
      subtotal,
      taxRate,
      tax,
      total,
      paymentMethod: paymentMethod || "cash",
    };
    state.sales.unshift(sale);
    persist();
    renderReports();
  }

  function getMonthlySales(mKey) {
    return state.sales.filter((s) => s.monthKey === mKey);
  }

  function aggregateTopItems(sales) {
    const map = new Map();
    for (const s of sales) {
      for (const it of s.items) {
        const prev = map.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
        prev.qty += Number(it.qty) || 0;
        prev.revenue += (Number(it.qty) || 0) * (Number(it.price) || 0);
        map.set(it.name, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }

  function renderReports() {
    const mKey = state.ui.reportMonth || monthKey(new Date());
    els.reportMonth.value = mKey;
    const sales = getMonthlySales(mKey);
    const revenue = sales.reduce((s, x) => s + (Number(x.total) || 0), 0);
    const top = aggregateTopItems(sales);
    const topItem = top[0] ? `${top[0].name} (${top[0].qty})` : "—";

    els.kpiOrders.textContent = String(sales.length);
    els.kpiRevenue.textContent = formatINR(revenue);
    els.kpiTopItem.textContent = topItem;

    els.topItems.innerHTML =
      top.length === 0
        ? `<div class="muted">No sales yet for this month.</div>`
        : `
          <div class="tableWrap">
            <table class="table">
              <thead><tr><th>Item</th><th class="right">Qty</th><th class="right">Revenue</th></tr></thead>
              <tbody>
                ${top
                  .slice(0, 10)
                  .map(
                    (t) => `
                      <tr>
                        <td>${escapeHtml(t.name)}</td>
                        <td class="right">${t.qty}</td>
                        <td class="right">${escapeHtml(formatINR(t.revenue))}</td>
                      </tr>
                    `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `;

    els.salesTableBody.innerHTML =
      sales.length === 0
        ? `<tr><td colspan="4" class="muted">No sales.</td></tr>`
        : sales
            .slice()
            .sort((a, b) => b.ts - a.ts)
            .map((s) => {
              const d = new Date(s.ts);
              const dateStr = d.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
              const itemsCount = s.items.reduce((n, it) => n + (Number(it.qty) || 0), 0);
              return `
                <tr>
                  <td>${escapeHtml(dateStr)}</td>
                  <td>${itemsCount}</td>
                  <td class="right">${escapeHtml(formatINR(s.total))}</td>
                  <td>${escapeHtml(String(s.paymentMethod || "cash"))}</td>
                </tr>
              `;
            })
            .join("");
  }

  function exportCsvForMonth(mKey) {
    const sales = getMonthlySales(mKey);
    const rows = [
      ["sale_id", "timestamp", "month", "items_count", "subtotal", "taxRate", "tax", "total", "paymentMethod"].join(","),
      ...sales.map((s) => {
        const itemsCount = s.items.reduce((n, it) => n + (Number(it.qty) || 0), 0);
        return [
          s.id,
          new Date(s.ts).toISOString(),
          s.monthKey,
          itemsCount,
          (Number(s.subtotal) || 0).toFixed(2),
          (Number(s.taxRate) || 0).toFixed(2),
          (Number(s.tax) || 0).toFixed(2),
          (Number(s.total) || 0).toFixed(2),
          String(s.paymentMethod || ""),
        ]
          .map((x) => `"${String(x).replaceAll('"', '""')}"`)
          .join(",");
      }),
    ].join("\n");

    const blob = new Blob([rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales_${mKey}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ---------- Printing ----------
  function buildReceiptHtml() {
    const { lines, subtotal, taxRate, tax, total } = computeTotals();
    const now = new Date();
    const ts = now.toLocaleString("en-IN");
    return `
      <div class="receipt">
        <h1>${escapeHtml(state.settings.shopName || "Billing")}</h1>
        <div class="muted">Date: ${escapeHtml(ts)}</div>
        <div class="hr"></div>
        ${lines
          .map(
            (l) => `
              <div class="line"><span>${escapeHtml(l.name)} × ${l.qty}</span><span>${escapeHtml(formatINR(l.lineTotal))}</span></div>
            `,
          )
          .join("")}
        <div class="hr"></div>
        <div class="line"><span>Subtotal</span><span>${escapeHtml(formatINR(subtotal))}</span></div>
        <div class="line"><span>Tax (${taxRate}%)</span><span>${escapeHtml(formatINR(tax))}</span></div>
        <div class="hr"></div>
        <div class="line"><strong>Total</strong><strong>${escapeHtml(formatINR(total))}</strong></div>
        <div class="hr"></div>
        <div class="muted">Thank you!</div>
      </div>
    `.trim();
  }

  function printBill() {
    const { lines } = computeTotals();
    if (lines.length === 0) return;
    els.printArea.innerHTML = buildReceiptHtml();
    window.print();
  }

  // ---------- QR (tiny QR generator) ----------
  // Based on a compact QR encoder (MIT-like patterns), simplified for version 2, error correction L.
  // This is intentionally minimal for small payloads (UPI URI).
  function drawQr(text) {
    const canvas = els.qrCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const qr = QRCodeMinimal.encode(text);
    const size = qr.size;
    const scale = Math.floor(canvas.width / size);
    const pad = Math.floor((canvas.width - size * scale) / 2);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0b1220";

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (qr.get(x, y)) ctx.fillRect(pad + x * scale, pad + y * scale, scale, scale);
      }
    }
  }

  function buildPayString(amount) {
    const amt = (Number(amount) || 0).toFixed(2);
    const upi = (state.settings.upiId || "").trim();
    if (!upi) return `PAYMENT|AMOUNT=${amt}|CURRENCY=INR`;
    const pn = encodeURIComponent(state.settings.shopName || "Billing");
    const pa = encodeURIComponent(upi);
    const am = encodeURIComponent(amt);
    const cu = "INR";
    return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=${cu}`;
  }

  function showQrModal() {
    const { total, lines } = computeTotals();
    if (lines.length === 0) return;
    const s = buildPayString(total);
    state.ui.lastPayString = s;
    els.qrText.textContent = s;
    drawQr(s);
    els.qrModal.showModal();
  }

  // ---------- Events ----------
  function wireEvents() {
    els.tabBtns().forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

    els.menuSearch.addEventListener("input", () => {
      state.ui.search = els.menuSearch.value;
      renderMenuGrid();
    });

    els.btnClearCart.addEventListener("click", () => clearCart());

    els.taxRate.addEventListener("input", () => {
      state.settings.taxRate = Math.max(0, Number(els.taxRate.value) || 0);
      persist();
      renderCart();
    });

    els.upiId.addEventListener("input", () => {
      state.settings.upiId = els.upiId.value.trim();
      persist();
    });

    els.btnPayQr.addEventListener("click", () => showQrModal());

    els.btnCompleteSale.addEventListener("click", () => {
      const { lines } = computeTotals();
      if (lines.length === 0) return;
      completeSale(state.settings.upiId ? "qr" : "cash");
      clearCart();
      alert("Sale saved.");
    });

    els.btnPrintBill.addEventListener("click", () => printBill());

    els.btnCopyPayString.addEventListener("click", async () => {
      const s = state.ui.lastPayString || "";
      if (!s) return;
      try {
        await navigator.clipboard.writeText(s);
        alert("Copied.");
      } catch {
        alert("Copy failed (browser blocked).");
      }
    });

    els.menuForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await upsertMenuItemFromForm();
    });
    els.btnCancelEdit.addEventListener("click", () => setFormMode(null));

    els.reportMonth.addEventListener("change", () => {
      state.ui.reportMonth = els.reportMonth.value || monthKey(new Date());
      renderReports();
    });
    els.btnExportCsv.addEventListener("click", () => exportCsvForMonth(state.ui.reportMonth || monthKey(new Date())));

    els.btnClearSales.addEventListener("click", () => {
      if (!confirm("Clear all sales?")) return;
      state.sales = [];
      persist();
      renderReports();
    });

    els.btnResetDemo.addEventListener("click", () => {
      if (!confirm("Reset menu + sales and clear cart?")) return;
      localStorage.removeItem(STORAGE_KEYS.menuItems);
      localStorage.removeItem(STORAGE_KEYS.sales);
      localStorage.removeItem(STORAGE_KEYS.settings);
      state.cart = {};
      loadState();
      syncSettingsToInputs();
      setFormMode(null);
      renderBilling();
      renderMenuAdmin();
      renderReports();
    });
  }

  function syncSettingsToInputs() {
    els.taxRate.value = String(Number(state.settings.taxRate) || 0);
    els.upiId.value = state.settings.upiId || "";
  }

  // ---------- Minimal QR Encoder (version 2-L only) ----------
  // For typical short UPI strings, this is enough. If the string is too long, it will throw.
  const QRCodeMinimal = (() => {
    const SIZE = 25; // version 2
    const EC_CODEWORDS = 10; // version 2-L
    const DATA_CODEWORDS = 34;

    function gfMul(x, y) {
      if (x === 0 || y === 0) return 0;
      let z = 0;
      for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z & 0x80) ? 0x11d : 0);
        if ((y >>> i) & 1) z ^= x;
      }
      return z & 0xff;
    }

    function rsGeneratorPoly(deg) {
      let poly = [1];
      for (let i = 0; i < deg; i++) {
        poly = polyMul(poly, [1, exp(i)]);
      }
      return poly;
    }

    const EXP = (() => {
      const e = new Array(512);
      let x = 1;
      for (let i = 0; i < 255; i++) {
        e[i] = x;
        x = (x << 1) ^ ((x & 0x80) ? 0x11d : 0);
        x &= 0xff;
      }
      for (let i = 255; i < 512; i++) e[i] = e[i - 255];
      return e;
    })();
    const LOG = (() => {
      const l = new Array(256).fill(0);
      for (let i = 0; i < 255; i++) l[EXP[i]] = i;
      return l;
    })();
    function exp(i) {
      return EXP[i];
    }
    function log(x) {
      return LOG[x];
    }

    function polyMul(p, q) {
      const out = new Array(p.length + q.length - 1).fill(0);
      for (let i = 0; i < p.length; i++) {
        for (let j = 0; j < q.length; j++) {
          out[i + j] ^= gfMul(p[i], q[j]);
        }
      }
      return out;
    }

    function rsComputeRemainder(data, gen) {
      const res = new Array(gen.length - 1).fill(0);
      for (const b of data) {
        const factor = b ^ res[0];
        res.shift();
        res.push(0);
        if (factor === 0) continue;
        for (let i = 0; i < gen.length - 1; i++) {
          res[i] ^= gfMul(gen[i + 1], factor);
        }
      }
      return res;
    }

    function encodeBytes(s) {
      const bytes = new TextEncoder().encode(s);
      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
      };

      // Mode: byte (0100)
      pushBits(0b0100, 4);
      // Count (8 bits for version 1-9)
      if (bytes.length > 255) throw new Error("Payload too large");
      pushBits(bytes.length, 8);
      for (const b of bytes) pushBits(b, 8);

      // Terminator up to capacity
      const totalBits = DATA_CODEWORDS * 8;
      const remaining = totalBits - bits.length;
      if (remaining < 0) throw new Error("Payload too large");
      for (let i = 0; i < Math.min(4, remaining); i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const codewords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let cw = 0;
        for (let j = 0; j < 8; j++) cw = (cw << 1) | bits[i + j];
        codewords.push(cw);
      }

      // Pad to full capacity
      let pad = 0;
      while (codewords.length < DATA_CODEWORDS) {
        codewords.push(pad % 2 === 0 ? 0xec : 0x11);
        pad++;
      }
      return codewords;
    }

    function makeMatrix() {
      const m = new Array(SIZE).fill(null).map(() => new Array(SIZE).fill(null));
      const set = (x, y, v) => {
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
        m[y][x] = v;
      };
      const drawFinder = (x0, y0) => {
        for (let y = -1; y <= 7; y++) {
          for (let x = -1; x <= 7; x++) {
            const xx = x0 + x;
            const yy = y0 + y;
            const on =
              x >= 0 &&
              y >= 0 &&
              x <= 6 &&
              y <= 6 &&
              (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4));
            set(xx, yy, on ? 1 : 0);
          }
        }
      };
      drawFinder(0, 0);
      drawFinder(SIZE - 7, 0);
      drawFinder(0, SIZE - 7);
      // Timing
      for (let i = 8; i < SIZE - 8; i++) {
        set(i, 6, i % 2 === 0 ? 1 : 0);
        set(6, i, i % 2 === 0 ? 1 : 0);
      }
      // Dark module
      set(8, SIZE - 8, 1);
      // Reserve format areas
      for (let i = 0; i < 9; i++) {
        if (m[8][i] === null) set(i, 8, 0);
        if (m[i][8] === null) set(8, i, 0);
      }
      for (let i = SIZE - 8; i < SIZE; i++) {
        if (m[8][i] === null) set(i, 8, 0);
        if (m[i][8] === null) set(8, i, 0);
      }
      return m;
    }

    function placeData(matrix, dataBits) {
      let dirUp = true;
      let x = SIZE - 1;
      let y = SIZE - 1;
      let bitIdx = 0;

      const isEmpty = (xx, yy) => matrix[yy][xx] === null;
      const placeBit = (xx, yy, b) => {
        // Mask 0 (simple): (row + col) % 2 == 0
        const masked = ((yy + xx) % 2 === 0) ? (b ^ 1) : b;
        matrix[yy][xx] = masked;
      };

      while (x > 0) {
        if (x === 6) x--; // skip timing column
        for (let i = 0; i < SIZE; i++) {
          const yy = dirUp ? y - i : i;
          for (let dx = 0; dx < 2; dx++) {
            const xx = x - dx;
            if (!isEmpty(xx, yy)) continue;
            const b = bitIdx < dataBits.length ? dataBits[bitIdx] : 0;
            placeBit(xx, yy, b);
            bitIdx++;
          }
        }
        x -= 2;
        dirUp = !dirUp;
      }
    }

    function bitsFromCodewords(codewords) {
      const bits = [];
      for (const cw of codewords) {
        for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
      }
      return bits;
    }

    // Format info for: EC=L (01) and mask=0 -> 0b01 000 = 0b01000
    // Precomputed with BCH + xor 0x5412 => 0b111011111000100 (0x77C4)
    const FORMAT = 0x77c4;
    function writeFormat(matrix) {
      const bits = [];
      for (let i = 14; i >= 0; i--) bits.push((FORMAT >>> i) & 1);
      const set = (x, y, v) => (matrix[y][x] = v);
      // Around top-left
      for (let i = 0; i <= 5; i++) set(i, 8, bits[i]);
      set(7, 8, bits[6]);
      set(8, 8, bits[7]);
      set(8, 7, bits[8]);
      for (let i = 9; i < 15; i++) set(8, 14 - i, bits[i]);
      // Top-right + bottom-left
      for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, bits[i]);
      for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, bits[i]);
    }

    function encode(text) {
      const data = encodeBytes(text);
      const gen = rsGeneratorPoly(EC_CODEWORDS);
      const ec = rsComputeRemainder(data, gen);
      const codewords = [...data, ...ec];
      const bits = bitsFromCodewords(codewords);
      const matrix = makeMatrix();
      placeData(matrix, bits);
      writeFormat(matrix);
      return {
        size: SIZE,
        get: (x, y) => matrix[y][x] === 1,
      };
    }

    return { encode };
  })();

  // ---------- Init ----------
  function init() {
    loadState();
    syncSettingsToInputs();
    wireEvents();
    setFormMode(null);
    renderBilling();
    renderMenuAdmin();
    renderReports();
    setTab("billing");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
