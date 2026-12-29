/* ============================================================================
   B-TECH ELECTRONICS — Admin sign in & product control
   Admin access and every change (products, orders, sales, photos) are stored in
   this browser (localStorage), so staff can always sign in and manage the shop.
   ============================================================================ */
(function () {
  'use strict';

  const LOCAL_ADMIN = { email: 'admin@btech.co.tz', password: 'Admin@2026' };
  const SESSION_KEY = 'btech_admin_session';
  const IMAGE_CACHE_KEY = 'btech_image_cache';
  const PAGE_SIZE = 12;
  const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1550985543-49bee3167284?auto=format&fit=crop&w=650&q=80';

  const EXPORT_HISTORY_KEY = 'btech_admin_export_history';
  const EXPORT_NAME_RE = /^[A-Za-z0-9_-]+$/;

  const admin = {
    session: loadSession(),
    tab: 'overview',
    search: '',
    page: 1,
    salesSearch: '',
    salesFilter: 'all',
    salesPage: 1,
    invSearch: '',
    invPage: 1,
    dailyPage: 1,
    exportKind: null,
    exportHistory: loadExportHistory(),
    salePickerCatalog: [],
    saleSelectedId: null,
    saleTab: 'picker',
    saleProductSearch: '',
    saleCategoryFilter: 'all',
    productTab: 'basics',
    editingImage: '',
    previewObjectUrl: null
  };
  const SALES_KEY = 'btech_sales';
  const EXPORT_ARCHIVE_DB = 'btech_export_archive';
  const EXPORT_ARCHIVE_STORE = 'files';
  let exportArchiveDbPromise = null;

  function loadSales() {
    try {
      const list = JSON.parse(localStorage.getItem(SALES_KEY) || '[]');
      return Array.isArray(list) ? list.filter(x => x && x.id) : [];
    } catch { return []; }
  }
  function saveSales(list) {
    try { localStorage.setItem(SALES_KEY, JSON.stringify(list.slice(0, 500))); } catch { /* ignore */ }
  }
  function loadExportHistory() {
    try {
      const list = JSON.parse(localStorage.getItem(EXPORT_HISTORY_KEY) || '[]');
      return Array.isArray(list) ? list.filter(x => x && x.name) : [];
    } catch { return []; }
  }
  function saveExportHistory() {
    admin.exportHistory = admin.exportHistory.slice(-50);
    try { localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(admin.exportHistory)); } catch { /* ignore */ }
  }
  function openExportArchive() {
    if (!window.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable.'));
    if (exportArchiveDbPromise) return exportArchiveDbPromise;
    exportArchiveDbPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(EXPORT_ARCHIVE_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(EXPORT_ARCHIVE_STORE)) db.createObjectStore(EXPORT_ARCHIVE_STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open export archive.'));
      request.onblocked = () => reject(new Error('Export archive is blocked by another tab.'));
    });
    return exportArchiveDbPromise;
  }
  async function saveExportSnapshot(id, snapshot) {
    const db = await openExportArchive();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(EXPORT_ARCHIVE_STORE, 'readwrite');
      tx.objectStore(EXPORT_ARCHIVE_STORE).put({ id, snapshot });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('Could not save export file.'));
      tx.onabort = () => reject(tx.error || new Error('Export archive save was cancelled.'));
    });
  }
  async function getExportSnapshot(id) {
    if (!id) return null;
    const db = await openExportArchive();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(EXPORT_ARCHIVE_STORE, 'readonly');
      const request = tx.objectStore(EXPORT_ARCHIVE_STORE).get(id);
      request.onsuccess = () => resolve(request.result ? request.result.snapshot : null);
      request.onerror = () => reject(request.error || new Error('Could not read export file.'));
    });
  }
  async function pruneExportSnapshots() {
    const db = await openExportArchive();
    const keep = new Set(admin.exportHistory.map(item => item.snapshotId || item.id).filter(Boolean));
    return new Promise((resolve, reject) => {
      const tx = db.transaction(EXPORT_ARCHIVE_STORE, 'readwrite');
      const objectStore = tx.objectStore(EXPORT_ARCHIVE_STORE);
      const request = objectStore.getAllKeys();
      request.onsuccess = () => request.result.forEach(key => { if (!keep.has(key)) objectStore.delete(key); });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error('Could not clean the export archive.'));
    });
  }
  function recordExportEvent(data, snapshot, sharedSnapshotId) {
    const id = `export-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const event = {
      ...data,
      id,
      snapshotId: sharedSnapshotId || id,
      createdAt: new Date().toISOString()
    };
    admin.exportHistory.push(event);
    saveExportHistory();
    const archive = snapshot && !sharedSnapshotId
      ? saveExportSnapshot(event.snapshotId, snapshot)
      : Promise.resolve(true);
    archive.then(pruneExportSnapshots).catch(() => {
      event.archiveUnavailable = true;
      saveExportHistory();
    });
    return event;
  }
  function todayInput() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  const $ = (id) => document.getElementById(id);
  const store = () => window.BTechStore;
  const esc = (s) => store().escapeHtml(String(s == null ? '' : s));
  const cash = (n) => store().formatPrice(Number(n) || 0);
  const toast = (title, msg) => store().showToast(title, msg);
  const stockCount = (p) => (store() && store().stockOf)
    ? store().stockOf(p)
    : Math.max(0, Number(p && p.stock != null ? p.stock : (p && p.inStock === false ? 0 : 10)));

  function syncBodyScroll() {
    const anyOpen = !!document.querySelector('.modal.open, .product-popup.open, .cart-drawer.open, .nav-drawer.open');
    document.body.classList.toggle('no-scroll', anyOpen);
  }

  function revokePreviewUrl() {
    if (admin.previewObjectUrl) {
      URL.revokeObjectURL(admin.previewObjectUrl);
      admin.previewObjectUrl = null;
    }
  }

  function adjustCatalogStock(changes) {
    if (!Array.isArray(changes) || !changes.length) return;
    const ids = new Set(store().getCatalog().map(p => String(p.id)));
    const valid = changes.filter(c => c && ids.has(String(c.id)));
    if (!valid.length) return;
    store().adjustStock(valid);
  }

  function loadSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return s && s.email ? s : null;
    } catch { return null; }
  }
  function saveSession(s) {
    admin.session = s;
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch { /* ignore */ }
  }

  /* ---------------- Login / logout ---------------- */
  function openLogin() {
    $('admin-login-error').textContent = '';
    $('admin-login-form').reset();
    $('admin-login-modal').classList.add('open');
    $('admin-login-modal').setAttribute('aria-hidden', 'false');
    syncBodyScroll();
    setTimeout(() => $('admin-email').focus(), 50);
  }
  function closeLogin() {
    $('admin-login-modal').classList.remove('open');
    $('admin-login-modal').setAttribute('aria-hidden', 'true');
    syncBodyScroll();
  }
  function openAdminEntry() {
    if (admin.session) openPanel('products');
    else openLogin();
  }
  function logout() {
    saveSession(null);
    toast('Logged out', 'Admin access closed.');
    store().showView('home');
  }

  function submitLogin(e) {
    e.preventDefault();
    const email = $('admin-email').value.trim().toLowerCase();
    const password = $('admin-password').value;
    const err = $('admin-login-error');
    err.textContent = '';

    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Please enter a valid email address.'; return; }
    if (!password) { err.textContent = 'Please enter your password.'; return; }

    if (email === LOCAL_ADMIN.email && password === LOCAL_ADMIN.password) {
      saveSession({ mode: 'local', email, name: 'Store Admin' });
      closeLogin();
      openPanel('products');
      toast('Welcome back', 'Signed in to admin panel.');
    } else {
      err.textContent = 'Invalid email or password. Use the demo account shown below.';
    }
  }

  /* ---------------- Admin panel ---------------- */
  function openPanel(tab) {
    if (!admin.session) return openLogin();
    admin.tab = tab || admin.tab;
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.toggle('active', b.dataset.adminTab === admin.tab));
    const label = $('admin-session-label');
    if (label) {
      label.textContent = `${admin.session.name || admin.session.email} · changes saved in this browser`;
    }
    store().showView('admin');
    renderPanel();
    const activeTab = document.querySelector('.admin-tab.active');
    if (activeTab && activeTab.scrollIntoView) activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refreshOrders() {
    if (admin.session && (admin.tab === 'orders' || admin.tab === 'overview') && store().getOrders) renderPanel();
  }

  function renderPanel() {
    if (!admin.session) return;
    if (admin.tab === 'overview') renderOverview();
    else if (admin.tab === 'products') renderProducts();
    else if (admin.tab === 'sales') renderSales();
    else if (admin.tab === 'inventory') renderInventory();
    else renderOrders();
  }

  function findCatalogProduct(productId, productName) {
    const catalog = store().getCatalog();
    if (productId != null && productId !== '') {
      const byId = catalog.find(p => String(p.id) === String(productId));
      if (byId) return byId;
    }
    if (productName) {
      const target = String(productName).trim().toLowerCase();
      return catalog.find(p => String(p.name || '').trim().toLowerCase() === target) || null;
    }
    return null;
  }

  function buildOverviewAnalytics(sales, orders) {
    const dayKey = (offset) => {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() + offset);
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };
    const daily = new Map();
    for (let offset = -6; offset <= 0; offset++) {
      const date = dayKey(offset);
      daily.set(date, { date, revenue: 0, quantity: 0, orders: 0 });
    }
    const today = dayKey(0);
    const weekStart = dayKey(-6);
    const previousStart = dayKey(-13);
    const previousEnd = dayKey(-7);
    const monthStart = dayKey(-29);
    let previousRevenue = 0;
    let weeklyOrders = 0;
    const products = new Map();
    const addProduct = (id, name, date, qty, revenue) => {
      if (date < monthStart || date > today) return;
      const key = String(id || name || 'product');
      const item = products.get(key) || { name: name || 'Product', quantity: 0, revenue: 0 };
      item.quantity += qty;
      item.revenue += revenue;
      products.set(key, item);
    };

    sales.forEach((sale) => {
      const date = localDateKey(sale.date) || localDateKey(sale.createdAt);
      if (!date) return;
      const quantity = Number(sale.quantity) || 0;
      const revenue = (Number(sale.soldPrice) || 0) * quantity;
      const day = daily.get(date);
      if (day) { day.revenue += revenue; day.quantity += quantity; }
      if (date >= previousStart && date <= previousEnd) previousRevenue += revenue;
      addProduct(sale.productId, sale.productName, date, quantity, revenue);
    });

    orders.forEach((order) => {
      const date = localDateKey(order.createdAt) || localDateKey(order.date);
      if (!date) return;
      const quantity = (order.items || []).reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
      const revenue = Number(order.total) || 0;
      const day = daily.get(date);
      if (day) { day.revenue += revenue; day.quantity += quantity; day.orders += 1; }
      if (date >= weekStart && date <= today) weeklyOrders += 1;
      (order.items || []).forEach((item) => {
        const qty = Number(item.qty) || 0;
        const lineRevenue = item.lineTotal != null ? Number(item.lineTotal) : (Number(item.price) || 0) * qty;
        addProduct(item.productId || item.id, item.name || item.productName, date, qty, Number.isFinite(lineRevenue) ? lineRevenue : 0);
      });
    });

    const days = Array.from(daily.values());
    const weeklyRevenue = days.reduce((sum, day) => sum + day.revenue, 0);
    const weeklyQuantity = days.reduce((sum, day) => sum + day.quantity, 0);
    const bestProducts = Array.from(products.values())
      .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
      .slice(0, 5);
    return { days, weeklyRevenue, weeklyQuantity, weeklyOrders, previousRevenue, bestProducts };
  }

  function compactCash(value) {
    const amount = Math.max(0, Number(value) || 0);
    if (amount >= 1000000) return `TSh ${(amount / 1000000).toFixed(amount >= 10000000 ? 0 : 1)}m`;
    if (amount >= 1000) return `TSh ${(amount / 1000).toFixed(amount >= 100000 ? 0 : 1)}k`;
    return `TSh ${Math.round(amount)}`;
  }

  function renderRevenueChart(days) {
    const width = 640;
    const height = 220;
    const left = 66;
    const right = 628;
    const top = 15;
    const bottom = 184;
    const max = Math.max(1, ...days.map(day => day.revenue));
    const x = (index) => left + (index * (right - left) / Math.max(1, days.length - 1));
    const y = (value) => bottom - ((value / max) * (bottom - top));
    const points = days.map((day, index) => `${x(index).toFixed(1)},${y(day.revenue).toFixed(1)}`);
    const line = points.join(' ');
    const area = `M${left},${bottom} L${points.join(' L')} L${right},${bottom} Z`;
    const ticks = [0, max / 2, max];
    const grid = ticks.map(value => {
      const yy = y(value).toFixed(1);
      return `<line x1="${left}" y1="${yy}" x2="${right}" y2="${yy}" class="analytics-gridline"/><text x="${left - 8}" y="${Number(yy) + 3}" text-anchor="end" class="analytics-axis-label">${esc(compactCash(value))}</text>`;
    }).join('');
    const labels = days.map((day, index) => {
      const [year, month, date] = day.date.split('-').map(Number);
      const label = new Date(year, month - 1, date, 12).toLocaleDateString(undefined, { weekday: 'short' });
      return `<text x="${x(index).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="analytics-axis-label">${esc(label)}</text>`;
    }).join('');
    const dots = days.map((day, index) => `<circle cx="${x(index).toFixed(1)}" cy="${y(day.revenue).toFixed(1)}" r="3.5" class="analytics-dot"><title>${esc(day.date)}: ${esc(cash(day.revenue))}</title></circle>`).join('');
    return `<svg class="sales-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Sales revenue trend for the last seven days">${grid}<path d="${area}" class="analytics-area"/><polyline points="${line}" class="analytics-line"/>${dots}${labels}</svg>`;
  }

  function renderOverview() {
    const items = store().getCatalog();
    const orders = store().getOrders ? store().getOrders() : [];
    const sales = loadSales();
    const today = todayInput();

    const recordedRevenue = sales.reduce((s, x) => s + (Number(x.soldPrice) || 0) * (Number(x.quantity) || 0), 0);
    const ordersRevenue = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalSalesValue = recordedRevenue + ordersRevenue;

    let todayRevenue = 0;
    let todayQty = 0;
    sales.forEach(x => {
      if ((localDateKey(x.date) || localDateKey(x.createdAt)) === today) {
        const q = Number(x.quantity) || 0;
        todayQty += q;
        todayRevenue += (Number(x.soldPrice) || 0) * q;
      }
    });
    orders.forEach(o => {
      if ((localDateKey(o.createdAt) || localDateKey(o.date)) === today) {
        todayRevenue += Number(o.total) || 0;
        todayQty += (o.items || []).reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
      }
    });

    const totalStockLeft = items.reduce((s, p) => s + stockCount(p), 0);
    const outOfStock = items.filter(p => p.inStock === false || stockCount(p) <= 0).length;
    const lowStock = items.filter(p => stockCount(p) > 0 && stockCount(p) <= 5).length;

    const recentSales = sales
      .slice()
      .sort((a, b) => {
        const dc = String(b.date || '').localeCompare(String(a.date || ''));
        return dc !== 0 ? dc : String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      })
      .slice(0, 6);

    const stockAlerts = items
      .filter(p => p.inStock === false || stockCount(p) <= 5)
      .sort((a, b) => stockCount(a) - stockCount(b) || String(a.name || '').localeCompare(String(b.name || '')))
      .slice(0, 6);
    const analytics = buildOverviewAnalytics(sales, orders);
    const previousDelta = analytics.weeklyRevenue - analytics.previousRevenue;
    const previousPercent = analytics.previousRevenue > 0
      ? Math.round((previousDelta / analytics.previousRevenue) * 100)
      : (analytics.weeklyRevenue > 0 ? null : 0);
    const trendLabel = previousPercent == null
      ? 'New sales this week'
      : `${previousDelta > 0 ? '+' : ''}${previousPercent}% vs previous 7 days`;
    const bestRevenue = Math.max(1, ...analytics.bestProducts.map(product => product.revenue));

    $('admin-panel-content').innerHTML = `
      <div class="admin-stats">
        <div class="admin-stat">
          <span>Today's sales</span>
          <strong>${cash(todayRevenue)}</strong>
          <small>${todayQty} qty sold today</small>
        </div>
        <div class="admin-stat">
          <span>Total sales</span>
          <strong>${cash(totalSalesValue)}</strong>
          <small>${sales.length} recorded · ${orders.length} online</small>
        </div>
        <div class="admin-stat">
          <span>Qty left in stock</span>
          <strong>${totalStockLeft}</strong>
          <small>${items.length} products</small>
        </div>
        <div class="admin-stat">
          <span>Low / out of stock</span>
          <strong>${lowStock} / ${outOfStock}</strong>
          <small>${outOfStock ? 'Needs restocking' : (lowStock ? 'Running low' : 'Stock healthy')}</small>
        </div>
      </div>
      <div class="admin-analytics-grid">
        <section class="admin-card analytics-card">
          <div class="admin-card-head">
            <div>
              <h2>Sales trend <span class="admin-count">7 days</span></h2>
              <p class="admin-muted">Daily revenue from recorded sales and online orders on this device.</p>
            </div>
            <strong class="analytics-total">${cash(analytics.weeklyRevenue)}</strong>
          </div>
          ${renderRevenueChart(analytics.days)}
          <div class="analytics-foot">
            <span>${analytics.weeklyQuantity} items sold · ${analytics.weeklyOrders} online orders</span>
            <span class="analytics-change ${previousDelta < 0 ? 'down' : 'up'}">${esc(trendLabel)}</span>
          </div>
        </section>
        <section class="admin-card analytics-card">
          <div class="admin-card-head">
            <div>
              <h2>Top products <span class="admin-count">30 days</span></h2>
              <p class="admin-muted">Ranked by sales value from records and online orders.</p>
            </div>
            <button class="admin-link" data-admin-tab-go="inventory" type="button">Full report</button>
          </div>
          ${analytics.bestProducts.length ? `<div class="analytics-rank-list">${analytics.bestProducts.map((product, index) => `
            <div class="analytics-rank-row">
              <span class="analytics-rank-number">${index + 1}</span>
              <div class="analytics-rank-main">
                <div class="analytics-rank-meta"><strong>${esc(product.name)}</strong><span>${product.quantity} sold · ${cash(product.revenue)}</span></div>
                <div class="analytics-track"><span style="width:${Math.max(4, Math.round((product.revenue / bestRevenue) * 100))}%"></span></div>
              </div>
            </div>`).join('')}</div>` : '<p class="admin-muted analytics-empty">Product rankings will appear after sales or online orders are recorded.</p>'}
        </section>
      </div>
      <div class="admin-card">
        <div class="admin-card-head">
          <div>
            <h2>Quick actions</h2>
            <p class="admin-muted">Record a sale, add a product, or check what is left in stock.</p>
          </div>
          <div class="admin-card-head-btns">
            <button class="btn btn-secondary btn-sm" id="admin-quick-sale" type="button">+ Record sale</button>
            <button class="btn btn-primary btn-sm" id="admin-quick-add" type="button">+ Add product</button>
          </div>
        </div>
        <div class="admin-quick-links">
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="sales" type="button">Sales record</button>
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="inventory" type="button">Inventory &amp; daily sales</button>
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="products" type="button">Manage products</button>
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="orders" type="button">Online orders (${orders.length})</button>
        </div>
      </div>
      <div class="admin-overview-grid">
        <div class="admin-card">
          <div class="admin-card-head">
            <h2>Recent sales <span class="admin-count">${recentSales.length}</span></h2>
            <button class="admin-link" data-admin-tab-go="sales" type="button">View all</button>
          </div>
          ${recentSales.length ? `
            <div class="admin-tablewrap">
              <table class="admin-table admin-table-compact">
                <thead><tr><th>Product</th><th>Date</th><th>Qty sold</th><th>Qty left</th><th>Total sales</th></tr></thead>
                <tbody>
                  ${recentSales.map(s => {
                    const p = findCatalogProduct(s.productId, s.productName);
                    const qty = Number(s.quantity) || 0;
                    const left = p ? stockCount(p) : null;
                    return `
                      <tr>
                        <td><strong>${esc(s.productName || 'Product')}</strong></td>
                        <td>${esc(s.date || '')}</td>
                        <td>${qty}</td>
                        <td>${left == null ? '—' : `<span class="admin-stock ${left <= 5 ? 'low' : ''}">${left}</span>`}</td>
                        <td><strong>${cash((Number(s.soldPrice) || 0) * qty)}</strong></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : '<p class="admin-muted">No sales recorded yet. Tap "+ Record sale" to start tracking sales and stock.</p>'}
        </div>
        <div class="admin-card">
          <div class="admin-card-head">
            <h2>Stock alerts <span class="admin-count">${lowStock + outOfStock}</span></h2>
            <button class="admin-link" data-admin-tab-go="inventory" type="button">Inventory</button>
          </div>
          ${stockAlerts.length ? `
            <div class="admin-summary-list">
              ${stockAlerts.map(p => {
                const left = stockCount(p);
                const isOut = p.inStock === false || left <= 0;
                return `
                  <div class="admin-summary-row">
                    <div class="admin-summary-main">
                      <strong>${esc(p.name)}</strong>
                      <span class="inv-pill ${isOut ? 'out' : 'low'}">${isOut ? 'Out of stock' : 'Low stock'} · ${left} left</span>
                    </div>
                    <button class="admin-link" data-restock-product="${esc(p.id)}" type="button">Update</button>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<p class="admin-muted">All products have healthy stock levels.</p>'}
        </div>
      </div>
    `;
    $('admin-quick-add').addEventListener('click', () => openProductEditor(null));
    $('admin-quick-sale').addEventListener('click', () => openSaleEditor(null));
    $('admin-panel-content').querySelectorAll('[data-admin-tab-go]').forEach(b => {
      b.addEventListener('click', () => openPanel(b.dataset.adminTabGo));
    });
    $('admin-panel-content').querySelectorAll('[data-restock-product]').forEach(b => {
      b.addEventListener('click', () => openProductEditor(b.dataset.restockProduct));
    });
  }

  function renderProducts() {
    const items = store().getCatalog();
    const q = admin.search.trim().toLowerCase();
    const filtered = q
      ? items.filter(p => `${p.name} ${p.brand || ''} ${p.category}`.toLowerCase().includes(q))
      : items;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (admin.page > totalPages) admin.page = totalPages;
    const shown = filtered.slice((admin.page - 1) * PAGE_SIZE, admin.page * PAGE_SIZE);

    $('admin-panel-content').innerHTML = `
      <div class="admin-card">
        <div class="admin-card-head">
          <div>
            <h2>Products <span class="admin-count">${items.length}</span></h2>
            <p class="admin-muted">Add, edit, or remove products. Changes appear in the shop right away.</p>
          </div>
          <button class="btn btn-primary btn-sm" id="admin-add-product" type="button">+ Add product</button>
        </div>
        <div class="admin-tools">
          <input class="field-input" id="admin-product-search" type="search" placeholder="Search products by name, brand, or category" value="${esc(admin.search)}">
          <span class="admin-muted">${filtered.length} shown</span>
        </div>
        <div class="admin-tablewrap">
          <table class="admin-table">
            <thead><tr><th>Photo</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
            <tbody>
              ${shown.length ? shown.map(p => `
                <tr>
                  <td><img class="admin-thumb" src="${esc(p.image || FALLBACK_IMAGE)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'"></td>
                  <td><strong>${esc(p.name)}</strong><span class="admin-subline">${esc(p.brand || '')}</span></td>
                  <td>${esc(categoryName(p.category))}</td>
                  <td>${cash(p.price)}</td>
                  <td><span class="admin-stock ${stockCount(p) <= 5 ? 'low' : ''}">${stockCount(p)}</span></td>
                  <td class="admin-actions">
                    <button class="admin-link" data-edit-product="${esc(p.id)}" type="button">Edit</button>
                    <button class="admin-link danger" data-delete-product="${esc(p.id)}" type="button">Delete</button>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="6" class="admin-empty">No products found. Try a different search or add a product.</td></tr>'}
            </tbody>
          </table>
        </div>
        ${totalPages > 1 ? `
          <div class="admin-pager">
            <button class="btn btn-secondary btn-sm" id="admin-page-prev" ${admin.page <= 1 ? 'disabled' : ''} type="button">Previous</button>
            <span class="admin-muted">Page ${admin.page} of ${totalPages}</span>
            <button class="btn btn-secondary btn-sm" id="admin-page-next" ${admin.page >= totalPages ? 'disabled' : ''} type="button">Next</button>
          </div>
        ` : ''}
      </div>
    `;

    $('admin-add-product').addEventListener('click', () => openProductEditor(null));
    $('admin-product-search').addEventListener('input', (e) => {
      admin.search = e.target.value;
      admin.page = 1;
      const pos = e.target.selectionStart;
      renderProducts();
      const input = $('admin-product-search');
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    });
    $('admin-panel-content').querySelectorAll('[data-edit-product]').forEach(b => {
      b.addEventListener('click', () => openProductEditor(b.dataset.editProduct));
    });
    $('admin-panel-content').querySelectorAll('[data-delete-product]').forEach(b => {
      b.addEventListener('click', () => deleteProduct(b.dataset.deleteProduct));
    });
    const prev = $('admin-page-prev');
    const next = $('admin-page-next');
    if (prev) prev.addEventListener('click', () => { admin.page--; renderProducts(); });
    if (next) next.addEventListener('click', () => { admin.page++; renderProducts(); });
  }

  function renderOrders() {
    const orders = store().getOrders ? store().getOrders() : [];
    $('admin-panel-content').innerHTML = `
      <div class="admin-card">
        <div class="admin-card-head"><h2>Orders <span class="admin-count">${orders.length}</span></h2></div>
        ${orders.length ? `
          <div class="admin-tablewrap">
            <table class="admin-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Date</th></tr></thead>
              <tbody>${orders.map(o => `
                <tr>
                  <td><strong>${esc(o.id)}</strong></td>
                  <td>${esc(o.name)}<span class="admin-subline">${esc(o.phone || '')}</span></td>
                  <td>${(o.items || []).reduce((s, i) => s + Number(i.qty || 0), 0)}</td>
                  <td>${cash(o.total)}</td>
                  <td>${esc(o.payment === 'mobile' ? 'Mobile money' : 'Pay on delivery')}</td>
                  <td>${new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              `).join('')}</tbody>
            </table>
          </div>
        ` : '<p class="admin-muted">No orders placed in this browser yet. Orders placed from this device appear here.</p>'}
      </div>
    `;
  }

  function getFilteredSales() {
    const q = admin.salesSearch.trim().toLowerCase();
    const all = loadSales();
    const filtered = q ? all.filter(s => {
      const hay = `${s.productName || ''} ${s.productId || ''} ${s.date || ''} ${s.soldBy || ''}`.toLowerCase();
      if (admin.salesFilter === 'product') return String(s.productName || '').toLowerCase().includes(q);
      if (admin.salesFilter === 'date') return String(s.date || '').toLowerCase().includes(q);
      return hay.includes(q);
    }) : all;
    return filtered.sort((a, b) => {
      const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
      if (dateCmp !== 0) return dateCmp;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function renderSales() {
    const all = loadSales();
    const filtered = getFilteredSales();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (admin.salesPage > totalPages) admin.salesPage = totalPages;
    const shown = filtered.slice((admin.salesPage - 1) * PAGE_SIZE, admin.salesPage * PAGE_SIZE);
    const totalValue = filtered.reduce((sum, s) => sum + (Number(s.soldPrice) || 0) * (Number(s.quantity) || 0), 0);
    const totalQty = filtered.reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
    const grouped = {};
    filtered.forEach(s => {
      const key = s.productName || s.productId || 'Product';
      if (!grouped[key]) {
        const prod = findCatalogProduct(s.productId, s.productName);
        grouped[key] = { qty: 0, revenue: 0, left: prod ? stockCount(prod) : null };
      }
      const q = Number(s.quantity) || 0;
      grouped[key].qty += q;
      grouped[key].revenue += (Number(s.soldPrice) || 0) * q;
    });
    const summary = Object.entries(grouped).sort((a, b) => b[1].revenue - a[1].revenue || b[1].qty - a[1].qty);
    const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);
    const hasFilter = admin.salesSearch.trim() || admin.salesFilter !== 'all';

    $('admin-panel-content').innerHTML = `
      <div class="admin-card mkeka-card">
        <div class="admin-card-head">
          <div>
            <h2>Sales record <span class="admin-count">${all.length}</span></h2>
            <p class="admin-muted">Record every sale so you always know what sold, for how much, and when. Saved on this device.</p>
          </div>
          <button class="btn btn-primary btn-sm" id="admin-add-sale" type="button">+ Record sale</button>
        </div>
        <div class="mkeka-toolbar">
          <label class="mkeka-search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input id="admin-sales-search" type="search" placeholder="Search sales..." value="${esc(admin.salesSearch)}">
          </label>
          <div class="mkeka-toolbar-controls">
            <label class="mkeka-filter-control"><span>Filter by</span>
              <select id="admin-sales-filter" aria-label="Filter sales records">
                <option value="all" ${admin.salesFilter === 'all' ? 'selected' : ''}>All fields</option>
                <option value="product" ${admin.salesFilter === 'product' ? 'selected' : ''}>Product name</option>
                <option value="date" ${admin.salesFilter === 'date' ? 'selected' : ''}>Date</option>
              </select>
            </label>
            <button class="btn btn-secondary btn-sm" id="admin-sales-export" type="button">Export Excel</button>
            <button class="btn btn-secondary btn-sm" id="admin-sales-report" type="button">Export shop report</button>
            <span class="mkeka-count">${filtered.length} sale${filtered.length === 1 ? '' : 's'}</span>
          </div>
        </div>
        <div class="admin-tablewrap">
          <table class="admin-table mkeka-table">
            <thead><tr><th>Product ID</th><th>Product name</th><th>Category</th><th>Selling price</th><th>Sold price</th><th>Qty sold</th><th>Qty left</th><th>Total sales</th><th>Sold by</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              ${shown.length ? shown.map(s => {
                const p = findCatalogProduct(s.productId, s.productName);
                const left = p ? stockCount(p) : null;
                return `
                <tr>
                  <td class="admin-id-cell">${esc(s.productId || '—')}</td>
                  <td><strong>${esc(s.productName || 'Product')}</strong></td>
                  <td>${esc(categoryName(s.category || ''))}</td>
                  <td>${cash(s.normalPrice)}</td>
                  <td>${cash(s.soldPrice)}</td>
                  <td>${Number(s.quantity) || 0}</td>
                  <td>${left == null ? '—' : `<span class="admin-stock ${left <= 5 ? 'low' : ''}">${left}</span>`}</td>
                  <td><strong>${cash((Number(s.soldPrice) || 0) * (Number(s.quantity) || 0))}</strong></td>
                  <td>${esc(s.soldBy || 'Admin')}</td>
                  <td>${esc(s.date || '')}${s.createdAt ? `<span class="admin-subline">${esc(new Date(s.createdAt).toLocaleTimeString())}</span>` : ''}</td>
                  <td class="admin-actions">
                    <button class="admin-link" data-edit-sale="${esc(s.id)}" type="button">Edit</button>
                    <button class="admin-link danger" data-delete-sale="${esc(s.id)}" type="button">Delete</button>
                  </td>
                </tr>
              `;
              }).join('') : `<tr><td colspan="11" class="admin-empty">${hasFilter ? 'No sales match your filter.' : 'No sales recorded yet. Tap "Record sale" after you sell a product.'}</td></tr>`}
            </tbody>
          </table>
        </div>
        ${totalPages > 1 ? `
          <div class="admin-pager admin-pager-numbers">
            <button class="btn btn-secondary btn-sm" id="admin-sales-prev" ${admin.salesPage <= 1 ? 'disabled' : ''} type="button">Previous</button>
            ${pageNumbers.map(n => `<button class="admin-page-btn ${n === admin.salesPage ? 'active' : ''}" data-sales-page="${n}" type="button">${n}</button>`).join('')}
            <button class="btn btn-secondary btn-sm" id="admin-sales-next" ${admin.salesPage >= totalPages ? 'disabled' : ''} type="button">Next</button>
          </div>
        ` : ''}
        <div class="admin-total-band">
          <div><span>Total sales value</span><strong>${cash(totalValue)}</strong></div>
          <div><span>Products sold</span><strong>${totalQty}</strong></div>
          <div><span>Sale entries</span><strong>${filtered.length}</strong></div>
        </div>
      </div>
      <div class="admin-bottom-grid">
        <div class="admin-card admin-summary-card">
          <div class="admin-card-head">
            <div class="admin-card-title-row"><h2>Sales &amp; stock overview</h2><span class="admin-count">${summary.length}</span></div>
            <button class="btn btn-secondary btn-sm" id="admin-sales-summary-pdf" type="button">Export PDF</button>
          </div>
          ${summary.length ? `<div class="admin-summary-list">${summary.map(([name, info]) => `
            <div class="admin-summary-row"><strong>${esc(name)}</strong><span>${info.qty} sold · ${info.left == null ? '—' : `${info.left} left`} · <strong>${cash(info.revenue)}</strong></span></div>
          `).join('')}</div>` : '<p class="admin-muted">No records yet.</p>'}
        </div>
        <aside class="admin-danger-card">
          <h3>Data Management</h3>
          <p>Delete every sale record saved on this device and restore their quantities to stock. This cannot be undone.</p>
          <button class="btn btn-danger-outline btn-sm" id="admin-sales-clear" type="button">Clean Data</button>
        </aside>
      </div>
    `;

    $('admin-add-sale').addEventListener('click', () => openSaleEditor(null));
    $('admin-sales-search').addEventListener('input', (e) => {
      admin.salesSearch = e.target.value;
      admin.salesPage = 1;
      const pos = e.target.selectionStart;
      renderSales();
      const input = $('admin-sales-search');
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    });
    $('admin-sales-filter').addEventListener('change', (e) => {
      admin.salesFilter = e.target.value;
      admin.salesPage = 1;
      renderSales();
    });
    $('admin-sales-export').addEventListener('click', exportSales);
    const reportBtn = $('admin-sales-report');
    if (reportBtn) reportBtn.addEventListener('click', exportShopReport);
    $('admin-sales-clear').addEventListener('click', clearSales);
    const summaryPdfBtn = $('admin-sales-summary-pdf');
    if (summaryPdfBtn) summaryPdfBtn.addEventListener('click', exportSalesSummaryPdf);
    $('admin-panel-content').querySelectorAll('[data-edit-sale]').forEach(b => {
      b.addEventListener('click', () => openSaleEditor(b.dataset.editSale));
    });
    $('admin-panel-content').querySelectorAll('[data-delete-sale]').forEach(b => {
      b.addEventListener('click', () => deleteSale(b.dataset.deleteSale));
    });
    $('admin-panel-content').querySelectorAll('[data-sales-page]').forEach(b => {
      b.addEventListener('click', () => {
        admin.salesPage = Number(b.dataset.salesPage) || 1;
        renderSales();
      });
    });
    const prev = $('admin-sales-prev');
    const next = $('admin-sales-next');
    if (prev) prev.addEventListener('click', () => { admin.salesPage--; renderSales(); });
    if (next) next.addEventListener('click', () => { admin.salesPage++; renderSales(); });
  }

  function renderSaleProductList() {
    const list = $('as-product-list');
    if (!list) return;
    const q = String(admin.saleProductSearch || '').trim().toLowerCase();
    const items = admin.salePickerCatalog.filter(p => {
      if (admin.saleCategoryFilter !== 'all' && String(p.category || '') !== String(admin.saleCategoryFilter)) return false;
      if (!q) return true;
      const hay = `${p.name || ''} ${p.brand || ''} ${categoryName(p.category || '')}`.toLowerCase();
      return hay.includes(q);
    });
    if (!items.length) {
      list.innerHTML = '<p class="sale-product-empty">No products match your search. Try another name or category.</p>';
      return;
    }
    const scrollTop = list.scrollTop;
    list.innerHTML = items.map(p => {
      const selected = String(admin.saleSelectedId || '') === String(p.id);
      return `
        <button class="sale-product-item${selected ? ' selected' : ''}" type="button" data-sale-product="${esc(p.id)}" role="option" aria-selected="${selected}">
          <span class="sale-product-thumb"><img src="${esc(p.image || FALLBACK_IMAGE)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'"></span>
          <span class="sale-product-info">
            <strong>${esc(p.name || 'Product')}</strong>
            <small>${esc(categoryName(p.category || ''))}${p.brand ? ' · ' + esc(p.brand) : ''}${p.removed ? ' · Removed from shop' : ''}</small>
          </span>
          <span class="sale-product-price">${cash(p.price)}</span>
          <span class="sale-product-check" aria-hidden="true">${selected ? '✓' : ''}</span>
        </button>
      `;
    }).join('');
    list.scrollTop = scrollTop;
    list.querySelectorAll('[data-sale-product]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.saleProduct;
        const alreadySelected = String(admin.saleSelectedId || '') === String(id);
        selectSaleProduct(id, { preservePrices: alreadySelected });
      });
    });
  }

  function setSaleTab(tab) {
    const hasProduct = !!String($('as-product').value || '').trim();
    const details = tab === 'details' && hasProduct;
    admin.saleTab = details ? 'details' : 'picker';
    $('as-tab-picker').classList.toggle('active', !details);
    $('as-tab-details').classList.toggle('active', details);
    $('as-tab-picker').setAttribute('aria-selected', String(!details));
    $('as-tab-details').setAttribute('aria-selected', String(details));
    $('as-sale-picker').hidden = details;
    $('as-sale-details').hidden = !details;
  }

  function selectSaleProduct(id, options = {}) {
    const p = admin.salePickerCatalog.find(x => String(x.id) === String(id));
    if (!p) return;
    admin.saleSelectedId = String(p.id);
    $('as-product').value = p.id;
    $('as-tab-details').disabled = false;
    const selectedWrap = $('as-selected-product');
    if (selectedWrap) {
      selectedWrap.innerHTML = `
        <span class="sale-selected-thumb"><img src="${esc(p.image || FALLBACK_IMAGE)}" alt=""></span>
        <span class="sale-selected-info">
          <strong>${esc(p.name || 'Product')}</strong>
          <small>${esc(categoryName(p.category || ''))}${p.removed ? ' · Removed from shop' : ''}</small>
        </span>
        <span class="sale-selected-price">${cash(p.price)}</span>
      `;
    }
    if (!options.preservePrices && !p.removed) {
      $('as-normal-price').value = Number(p.price) || 0;
      $('as-sold-price').value = Number(p.price) || 0;
    }
    setSaleTab('details');
    $('admin-sale-submit').disabled = false;
    renderSaleProductList();
    if (!options.silent) {
      setTimeout(() => { const qty = $('as-qty'); if (qty) qty.focus({ preventScroll: true }); }, 60);
    }
  }

  function openSaleEditor(id) {
    const catalog = store().getCatalog();
    const sale = id ? loadSales().find(s => String(s.id) === String(id)) : null;
    admin.saleProductSearch = '';
    admin.saleCategoryFilter = 'all';
    admin.saleSelectedId = null;

    let pickerCatalog = catalog.slice();
    if (sale && !catalog.some(p => String(p.id) === String(sale.productId))) {
      pickerCatalog = [{
        id: sale.productId,
        name: sale.productName || 'Saved product',
        category: sale.category || '',
        brand: '',
        price: Number(sale.normalPrice) || 0,
        image: FALLBACK_IMAGE,
        removed: true
      }, ...pickerCatalog];
    }
    admin.salePickerCatalog = pickerCatalog;

    const cats = store().getCategories().filter(c => c.id !== 'all');
    const knownCats = new Set(cats.map(c => c.id));
    const extraCats = [...new Set(pickerCatalog
      .map(p => String(p.category || ''))
      .filter(cat => cat && !knownCats.has(cat)))];
    const filterOptions = [
      { id: 'all', name: 'All categories' },
      ...cats.map(c => ({ id: c.id, name: c.name })),
      ...extraCats.map(cat => ({ id: cat, name: categoryName(cat) }))
    ];
    $('as-category-filter').innerHTML = filterOptions
      .map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    $('as-category-filter').value = 'all';
    $('as-product-search').value = '';
    $('admin-sale-error').textContent = '';
    $('admin-sale-title').textContent = sale ? 'Edit sale' : 'Record sale';
    $('as-id').value = sale ? sale.id : '';
    $('as-product').value = '';
    $('as-selected-product').innerHTML = '';
    $('as-tab-details').disabled = true;
    setSaleTab('picker');
    $('admin-sale-submit').disabled = true;
    $('as-qty').value = sale ? (Number(sale.quantity) || 1) : 1;
    $('as-date').value = sale ? (sale.date || todayInput()) : todayInput();
    $('as-normal-price').value = sale ? (sale.normalPrice ?? '') : '';
    $('as-sold-price').value = sale ? (sale.soldPrice ?? '') : '';

    renderSaleProductList();
    if (sale) selectSaleProduct(sale.productId, { preservePrices: true, silent: true });

    $('admin-sale-modal').classList.add('open');
    $('admin-sale-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    setTimeout(() => {
      const focusTarget = sale ? $('as-qty') : ($('as-product-search') || $('as-qty'));
      if (focusTarget) focusTarget.focus();
    }, 50);
  }
  function closeSaleEditor() {
    $('admin-sale-modal').classList.remove('open');
    $('admin-sale-modal').setAttribute('aria-hidden', 'true');
    syncBodyScroll();
  }

  function saveSale(e) {
    e.preventDefault();
    const err = $('admin-sale-error');
    const btn = $('admin-sale-submit');
    err.textContent = '';
    const id = $('as-id').value;
    const productId = $('as-product').value;
    const catalog = store().getCatalog();
    const product = catalog.find(p => String(p.id) === String(productId));
    const existing = id ? loadSales().find(s => String(s.id) === String(id)) : null;
    const qty = Number($('as-qty').value);
    const normalPrice = Number($('as-normal-price').value);
    const soldPrice = Number($('as-sold-price').value);
    const date = $('as-date').value;
    if (!productId) { err.textContent = 'Choose a product in step 1 first.'; return; }
    if (!product && !existing) { err.textContent = 'This product is no longer in the shop. Choose another product.'; return; }
    if (!Number.isInteger(qty) || qty < 1) { err.textContent = 'Quantity must be a whole number (1 or more).'; return; }
    if (!Number.isFinite(normalPrice) || normalPrice < 0) { err.textContent = 'Enter a valid normal price.'; return; }
    if (!Number.isFinite(soldPrice) || soldPrice < 0) { err.textContent = 'Enter a valid sold price.'; return; }
    if (!date) { err.textContent = 'Choose the sale date.'; return; }

    const oldQty = existing ? (Number(existing.quantity) || 0) : 0;
    const oldProductId = existing ? String(existing.productId) : '';
    if (product) {
      const restoring = existing && oldProductId === String(productId) ? oldQty : 0;
      const available = stockCount(product) + restoring;
      if (qty > available) {
        err.textContent = `Only ${available} of ${product.name} available in stock.`;
        return;
      }
    } else if (existing && String(existing.productId) !== String(productId)) {
      err.textContent = 'This product is no longer in the shop. Choose another product.';
      return;
    }

    const sale = {
      id: id || ('sale-' + Date.now().toString(36)),
      productId,
      productName: product ? product.name : (existing ? existing.productName : 'Product'),
      category: product ? product.category : (existing ? existing.category : ''),
      quantity: qty,
      normalPrice,
      soldPrice,
      date,
      soldBy: (admin.session && (admin.session.name || admin.session.email)) || 'Admin',
      createdAt: existing ? existing.createdAt : new Date().toISOString()
    };
    const list = loadSales().filter(s => String(s.id) !== String(sale.id));
    list.unshift(sale);
    saveSales(list);

    // Keep inventory accurate: restore the old quantity, then deduct the new sale.
    const stockChanges = [];
    if (existing) stockChanges.push({ id: existing.productId, delta: oldQty });
    stockChanges.push({ id: sale.productId, delta: -sale.quantity });
    adjustCatalogStock(stockChanges);

    closeSaleEditor();
    admin.tab = 'sales';
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.toggle('active', b.dataset.adminTab === 'sales'));
    renderPanel();
    const updatedProduct = store().getCatalog().find(p => String(p.id) === String(sale.productId));
    const stockNote = updatedProduct ? ` ${stockCount(updatedProduct)} left in stock.` : '';
    toast(sale.id === id ? 'Sale updated' : 'Sale recorded', `${sale.productName} × ${sale.quantity} saved.${stockNote}`);
  }

  function deleteSale(id) {
    const sale = loadSales().find(s => String(s.id) === String(id));
    if (!sale) return;
    if (!window.confirm(`Delete sale of "${sale.productName}" (${sale.quantity} sold)?`)) return;
    saveSales(loadSales().filter(s => String(s.id) !== String(id)));
    adjustCatalogStock([{ id: sale.productId, delta: Number(sale.quantity) || 0 }]);
    renderSales();
    toast('Sale deleted', 'The record was removed and its quantity restored to stock.');
  }

  function clearSales() {
    if (!loadSales().length) { toast('Nothing to clear', 'There are no sale records yet.'); return; }
    if (!window.confirm('Delete every sale record on this device and restore their quantities to stock? This cannot be undone.')) return;
    const existingSales = loadSales();
    saveSales([]);
    adjustCatalogStock(existingSales.map(s => ({ id: s.productId, delta: Number(s.quantity) || 0 })));
    admin.salesPage = 1;
    renderSales();
    toast('Sales cleared', 'All sale records were removed and stock was restored.');
  }

  /* ---------------- Lomi-style named exports with history ---------------- */
  const EXPORT_META = {
    sales: {
      title: 'Export sales record',
      desc: 'Name this export so you can track its version later, for example <strong>1new</strong>, <strong>1up</strong>, or <strong>2up</strong>.',
      emptyTitle: 'Nothing to export',
      emptyMsg: 'Record a sale first.'
    },
    daily: {
      title: 'Export daily sales',
      desc: 'Name this export so you can track its version later, for example <strong>1new</strong>, <strong>1up</strong>, or <strong>2up</strong>.',
      emptyTitle: 'Nothing to export',
      emptyMsg: 'No sales recorded yet. Record a sale or place an order first.'
    },
    report: {
      title: 'Export shop report',
      desc: 'Name this shop report so you can track its version later, for example <strong>1new</strong>, <strong>1up</strong>, or <strong>2up</strong>.',
      emptyTitle: 'Nothing to export',
      emptyMsg: 'Add products to the shop first.'
    },
    pdf: {
      title: 'Export sales record',
      desc: 'Name this export so you can track its version later, for example <strong>1new</strong>, <strong>1up</strong>, or <strong>2up</strong>.',
      emptyTitle: 'Nothing to export',
      emptyMsg: 'Record a sale first.'
    }
  };

  function exportHistoryGroup(kind) {
    return kind === 'sales' || kind === 'daily' ? 'excel' : kind;
  }

  function exportHistoryTitle(kind) {
    const group = exportHistoryGroup(kind);
    if (group === 'excel') return 'Previous Excel exports';
    if (group === 'report') return 'Previous shop reports';
    if (group === 'pdf') return 'Previous PDF exports';
    return 'Previous exports';
  }

  function exportHistoryList() {
    const group = exportHistoryGroup(admin.exportKind);
    return admin.exportHistory
      .map((item, index) => ({ item, index }))
      .filter(entry => exportHistoryGroup(entry.item.kind) === group)
      .reverse();
  }

  function renderExportHistory() {
    const box = $('admin-export-history');
    if (!box) return;
    const list = exportHistoryList();
    if (!list.length) {
      box.innerHTML = `<div class="export-history-empty">No previous ${esc(exportHistoryGroup(admin.exportKind) === 'excel' ? 'Excel exports' : (admin.exportKind === 'report' ? 'shop reports' : 'PDF exports'))} yet.</div>`;
      return;
    }
    box.innerHTML = list.map(({ item, index }) => `
      <div class="export-history-item">
        <span>
          <strong>${esc(item.name)}</strong>
          <small>${esc(item.kindLabel || 'Export')}${item.records != null ? ` · ${item.records} ${item.records === 1 ? 'record' : 'records'}` : ''}</small>
        </span>
        <div class="export-history-actions">
          <small>${esc(new Date(item.createdAt).toLocaleString())}</small>
          <button class="btn btn-secondary btn-sm export-history-again" type="button" data-export-history-index="${index}">${item.archiveUnavailable || !item.id ? 'Rebuild export' : 'Export again'}</button>
        </div>
      </div>
    `).join('');
    box.querySelectorAll('[data-export-history-index]').forEach(button => {
      button.addEventListener('click', async () => {
        const index = Number(button.dataset.exportHistoryIndex);
        const item = admin.exportHistory[index];
        if (!item) return;
        button.disabled = true;
        let snapshot = null;
        let filename = item.filename;
        let records = item.records;
        let sharedSnapshotId = null;
        try {
          try { snapshot = await getExportSnapshot(item.snapshotId || item.id); } catch { snapshot = null; }
          if (snapshot) {
            sharedSnapshotId = item.snapshotId || item.id;
            if (snapshot.type === 'pdf') {
              if (!printReportHtml(snapshot.html)) throw new Error('Could not open the saved PDF report.');
            }
            else downloadBlob(filename, snapshot.blob);
          } else {
            const result = createNamedExport(item.kind, item.name);
            if (!result) return;
            snapshot = result.snapshot;
            filename = result.filename;
            records = result.records;
          }
          recordExportEvent({ name: item.name, kind: item.kind, kindLabel: item.kindLabel, filename, records }, snapshot, sharedSnapshotId);
          closeExportModal();
          toast('Exported again', `${records} ${records === 1 ? 'record' : 'records'} exported to ${filename}`);
        } catch (error) {
          button.disabled = false;
          toast('Export unavailable', 'This saved file could not be opened. Try exporting the report again.');
        }
      });
    });
  }

  function openExportModal(kind) {
    const meta = EXPORT_META[kind];
    if (!meta) return;
    admin.exportKind = kind;
    $('admin-export-title').textContent = meta.title;
    $('admin-export-desc').innerHTML = meta.desc;
    $('admin-export-history-title').textContent = exportHistoryTitle(kind);
    $('admin-export-name').value = '';
    $('admin-export-error').textContent = '';
    $('admin-export-name').classList.remove('invalid');
    renderExportHistory();
    $('admin-export-modal').classList.add('open');
    $('admin-export-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    setTimeout(() => { const input = $('admin-export-name'); if (input) input.focus(); }, 60);
  }

  function closeExportModal() {
    admin.exportKind = null;
    const modal = $('admin-export-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    syncBodyScroll();
  }

  function createNamedExport(kind, name) {
    if (kind === 'sales') return createSalesExport(name);
    if (kind === 'daily') return createDailyExport(name);
    if (kind === 'report') return createShopReport(name);
    if (kind === 'pdf') return createSalesSummaryPdf(name);
    return null;
  }

  function confirmExport(e) {
    e.preventDefault();
    const err = $('admin-export-error');
    const input = $('admin-export-name');
    err.textContent = '';
    input.classList.remove('invalid');
    const name = String(input.value || '').trim();
    if (!name) {
      err.textContent = 'Give this export a name first, for example 2up.';
      input.classList.add('invalid');
      input.focus();
      return;
    }
    if (!EXPORT_NAME_RE.test(name)) {
      err.textContent = 'Use letters, numbers, hyphens, or underscores only.';
      input.classList.add('invalid');
      input.focus();
      return;
    }
    const kind = admin.exportKind;
    const result = createNamedExport(kind, name);
    if (!result) return;
    recordExportEvent({
      name,
      kind,
      kindLabel: result.label,
      filename: result.filename,
      records: result.records
    }, result.snapshot);
    closeExportModal();
    toast('Exported', `${result.records} ${result.records === 1 ? 'record' : 'records'} exported to ${result.filename}`);
  }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadCsv(filename, rows, footerRows) {
    const headers = Object.keys(rows[0]);
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [headers.map(cell).join(',')];
    rows.forEach(r => lines.push(headers.map(h => cell(r[h])).join(',')));
    (footerRows || []).forEach(fr => lines.push(fr.map(c => (c && typeof c === 'object' ? '' : cell(c))).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(filename + '.csv', blob);
    return blob;
  }

  const OFFICE_PALETTE = {
    forest: '084F42',
    green: '0B6B5A',
    mint: 'E7F3F0',
    pale: 'F4F8F7',
    line: 'D7E3E0',
    ink: '182321',
    muted: '5A6A67',
    white: 'FFFFFF',
    red: 'C45444'
  };

  function shiftWorksheetRows(sheet, amount) {
    const XLSX = window.XLSX;
    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1:A1');
    for (let row = range.e.r; row >= 0; row--) {
      for (let col = 0; col <= range.e.c; col++) {
        const from = XLSX.utils.encode_cell({ r: row, c: col });
        const to = XLSX.utils.encode_cell({ r: row + amount, c: col });
        if (sheet[from]) {
          sheet[to] = sheet[from];
          delete sheet[from];
        }
      }
    }
    Object.keys(sheet).forEach((address) => {
      const cell = sheet[address];
      if (cell && cell.f) {
        cell.f = cell.f.replace(/(\$?[A-Z]{1,3}\$?)(\d+)/g, (_, column, row) => `${column}${Number(row) + amount}`);
      }
      if (cell && cell.l) delete cell.l;
    });
    range.e.r += amount;
    sheet['!ref'] = XLSX.utils.encode_range(range);
  }

  function styleOfficeWorksheet(sheet, definition, metadata) {
    const XLSX = window.XLSX;
    shiftWorksheetRows(sheet, 3);
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const lastCol = range.e.c;
    const lastColLetter = XLSX.utils.encode_col(lastCol);
    const dateText = metadata.date || new Date().toLocaleString();
    const exportName = metadata.name || 'Shop report';
    const title = definition.title || String(definition.name || 'Shop report').toUpperCase();
    const subtitle = definition.subtitle || 'B-Tech Electronics  ·  Management report';
    const setCell = (row, col, value, style) => {
      const address = XLSX.utils.encode_cell({ r: row, c: col });
      sheet[address] = { t: 's', v: value, s: style };
    };
    const fillCell = (row, col, style) => {
      const address = XLSX.utils.encode_cell({ r: row, c: col });
      const cell = sheet[address] || { t: 's', v: '' };
      cell.s = style;
      sheet[address] = cell;
    };

    const titleStyle = {
      font: { name: 'Aptos Display', sz: 18, bold: true, color: { rgb: OFFICE_PALETTE.white } },
      fill: { patternType: 'solid', fgColor: { rgb: OFFICE_PALETTE.forest } },
      alignment: { vertical: 'center', horizontal: 'left' }
    };
    const subtitleStyle = {
      font: { name: 'Aptos', sz: 10, color: { rgb: OFFICE_PALETTE.white } },
      fill: { patternType: 'solid', fgColor: { rgb: OFFICE_PALETTE.green } },
      alignment: { vertical: 'center', horizontal: 'left' }
    };
    const metaStyle = {
      font: { name: 'Aptos', sz: 9, color: { rgb: OFFICE_PALETTE.muted } },
      fill: { patternType: 'solid', fgColor: { rgb: OFFICE_PALETTE.mint } },
      alignment: { vertical: 'center', horizontal: 'left' }
    };
    for (let col = 0; col <= lastCol; col++) {
      fillCell(0, col, titleStyle);
      fillCell(1, col, subtitleStyle);
      fillCell(2, col, metaStyle);
    }
    setCell(0, 0, title, titleStyle);
    setCell(1, 0, subtitle, subtitleStyle);
    setCell(2, 0, `Export: ${exportName}   ·   Prepared: ${dateText}   ·   ${definition.rows.length} records`, metaStyle);
    sheet['!merges'] = (sheet['!merges'] || []).concat([
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: lastCol } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: lastCol } }
    ]);

    const headerRow = 3;
    const headers = Array.from({ length: lastCol + 1 }, (_, col) => {
      const cell = sheet[XLSX.utils.encode_cell({ r: headerRow, c: col })];
      return String(cell && cell.v || '');
    });
    const headerStyle = {
      font: { name: 'Aptos', sz: 10, bold: true, color: { rgb: OFFICE_PALETTE.white } },
      fill: { patternType: 'solid', fgColor: { rgb: OFFICE_PALETTE.green } },
      alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
      border: { bottom: { style: 'medium', color: { rgb: OFFICE_PALETTE.forest } } }
    };
    for (let col = 0; col <= lastCol; col++) fillCell(headerRow, col, headerStyle);

    const usedRows = range.e.r;
    for (let row = headerRow + 1; row <= usedRows; row++) {
      const first = sheet[XLSX.utils.encode_cell({ r: row, c: 0 })];
      const firstValue = first ? String(first.v || '').trim().toUpperCase() : '';
      const isTotal = firstValue === 'TOTAL';
      let isBlank = true;
      for (let col = 0; col <= lastCol; col++) {
        const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
        if (cell && cell.v !== '' && cell.v != null) { isBlank = false; break; }
      }
      if (isBlank) continue;
      const band = (row - headerRow) % 2 === 0 ? OFFICE_PALETTE.pale : OFFICE_PALETTE.white;
      for (let col = 0; col <= lastCol; col++) {
        const address = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = sheet[address] || { t: 's', v: '' };
        const boldColumn = /product name|^product$|sale total/i.test(headers[col]);
        if (isTotal) {
          cell.s = {
            font: { name: 'Aptos', sz: 10, bold: true, color: { rgb: OFFICE_PALETTE.forest } },
            fill: { patternType: 'solid', fgColor: { rgb: OFFICE_PALETTE.mint } },
            border: { top: { style: 'medium', color: { rgb: OFFICE_PALETTE.green } } },
            alignment: { vertical: 'center', horizontal: typeof cell.v === 'number' || cell.f ? 'right' : 'left' }
          };
        } else {
          cell.s = {
            font: { name: 'Aptos', sz: 10, bold: boldColumn, color: { rgb: OFFICE_PALETTE.ink } },
            fill: { patternType: 'solid', fgColor: { rgb: band } },
            border: { bottom: { style: 'hair', color: { rgb: OFFICE_PALETTE.line } } },
            alignment: { vertical: 'center', horizontal: typeof cell.v === 'number' || cell.f ? 'right' : 'left', wrapText: true }
          };
        }
        if (typeof cell.v === 'number' || cell.f) {
          const heading = headers[col];
          cell.s.numFmt = /TSh|price|revenue|value|sales/i.test(heading) ? '#,##0;[Red](#,##0)' : '#,##0';
        }
        sheet[address] = cell;
      }
    }

    sheet['!rows'] = sheet['!rows'] || [];
    sheet['!rows'][0] = { hpt: 31 };
    sheet['!rows'][1] = { hpt: 20 };
    sheet['!rows'][2] = { hpt: 19 };
    sheet['!rows'][3] = { hpt: 30 };
    sheet['!autofilter'] = { ref: `A4:${lastColLetter}${Math.max(4, 4 + definition.rows.length)}` };
    sheet['!margins'] = { left: 0.25, right: 0.25, top: 0.45, bottom: 0.45, header: 0.2, footer: 0.2 };
    sheet['!sheetPr'] = { tabColor: { rgb: OFFICE_PALETTE.red } };
  }

  function tryWriteWorkbook(filename, sheetDefs, metadata) {
    if (!(window.XLSX && window.XLSX.utils)) return false;
    try {
      const wb = window.XLSX.utils.book_new();
      sheetDefs.forEach(def => {
        const sheet = window.XLSX.utils.json_to_sheet(def.rows);
        if (def.footerAoa && def.footerAoa.length) {
          window.XLSX.utils.sheet_add_aoa(sheet, def.footerAoa, { origin: -1 });
        }
        if (def.cols) sheet['!cols'] = def.cols;
        styleOfficeWorksheet(sheet, def, metadata || {});
        window.XLSX.utils.book_append_sheet(wb, sheet, def.name);
      });
      const output = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      return new Blob([output], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    } catch (err) { return null; }
  }

  function exportSales() {
    if (!getFilteredSales().length) {
      const meta = EXPORT_META.sales;
      toast(meta.emptyTitle, meta.emptyMsg);
      return;
    }
    openExportModal('sales');
  }

  function createSalesExport(name) {
    const sales = getFilteredSales();
    if (!sales.length) { closeExportModal(); toast('Nothing to export', 'Record a sale first.'); return null; }
    const rows = sales.map((s, index) => ({
      '#': index + 1,
      'Product ID': s.productId || '',
      'Product Name': s.productName || 'Product',
      'Product Category': categoryName(s.category || ''),
      'Sold By': s.soldBy || 'Admin',
      'Quantity Sold': Number(s.quantity) || 0,
      'Selling Price (TSh)': Number(s.normalPrice) || 0,
      'Sold Price (TSh)': Number(s.soldPrice) || 0,
      'Sale Total (TSh)': (Number(s.soldPrice) || 0) * (Number(s.quantity) || 0),
      'Date': s.createdAt ? new Date(s.createdAt).toLocaleString() : (s.date || '')
    }));
    const date = new Date();
    const filename = `mauzo-ya-${name}_${todayInput()}`;
    const totalSales = rows.reduce((sum, r) => sum + r['Sale Total (TSh)'], 0);
    const lastRow = rows.length + 1;
    const footerHead = [
      [],
      ['Export date', date.toLocaleString()],
      ['Export name', name]
    ];
    const footerAoa = footerHead.concat([
      ['Records', rows.length, '', '', '', '', '', 'Total Sales', { t: 'n', f: `SUM(I2:I${lastRow})`, v: totalSales }]
    ]);
    const footerCsv = footerHead.concat([
      ['Records', rows.length, '', '', '', '', '', 'Total Sales', totalSales]
    ]);
    const cols = [{ wch: 6 }, { wch: 16 }, { wch: 28 }, { wch: 20 }, { wch: 18 }, { wch: 15 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 23 }];
    const workbook = tryWriteWorkbook(filename, [{ name: 'Sales', title: 'SALES RECORD', subtitle: 'B-Tech Electronics  ·  Sales transactions', rows, footerAoa, cols }], { name, date: date.toLocaleString() });
    const blob = workbook || downloadCsv(filename, rows, footerCsv);
    const extension = workbook ? 'xlsx' : 'csv';
    if (workbook) downloadBlob(`${filename}.xlsx`, workbook);
    return { filename: `${filename}.${extension}`, records: rows.length, label: 'Sales record', snapshot: { type: 'file', blob } };
  }

  /* ---------------- Inventory & shop report ---------------- */
  function getInventoryReport() {
    const catalog = store().getCatalog();
    const sales = loadSales();
    const orders = store().getOrders ? store().getOrders() : [];
    const entries = catalog.map(p => ({
      id: String(p.id),
      name: p.name || 'Product',
      category: p.category || '',
      categoryLabel: categoryName(p.category || ''),
      price: Number(p.price) || 0,
      stockLeft: stockCount(p),
      inStock: p.inStock !== false && stockCount(p) > 0,
      recordedQty: 0,
      recordedRevenue: 0,
      orderQty: 0,
      orderRevenue: 0,
      removed: false
    }));
    const byId = new Map(entries.map(e => [e.id, e]));
    const entryFor = (productId, productName, category) => {
      if (productId && byId.has(String(productId))) return byId.get(String(productId));
      if (productName) {
        const byName = entries.find(e => e.name.toLowerCase() === String(productName).toLowerCase());
        if (byName) return byName;
      }
      const id = String(productId || ('removed:' + (productName || 'product')));
      if (byId.has(id)) return byId.get(id);
      const e = {
        id,
        name: productName || 'Removed product',
        category: category || '',
        categoryLabel: category ? categoryName(category) : 'Removed product',
        price: 0,
        stockLeft: 0,
        inStock: false,
        recordedQty: 0,
        recordedRevenue: 0,
        orderQty: 0,
        orderRevenue: 0,
        removed: true
      };
      entries.push(e);
      byId.set(id, e);
      return e;
    };
    sales.forEach(s => {
      const e = entryFor(s.productId, s.productName, s.category);
      const qty = Number(s.quantity) || 0;
      e.recordedQty += qty;
      e.recordedRevenue += (Number(s.soldPrice) || 0) * qty;
    });
    orders.forEach(o => {
      (o.items || []).forEach(it => {
        const e = entryFor(it.productId || it.id, it.name || it.productName, it.category);
        const qty = Number(it.qty) || 0;
        const line = it.lineTotal != null ? Number(it.lineTotal) : (Number(it.price) || 0) * qty;
        e.orderQty += qty;
        e.orderRevenue += Number.isFinite(line) ? line : 0;
      });
    });
    return entries.map(e => ({
      ...e,
      totalQty: e.recordedQty + e.orderQty,
      totalRevenue: e.recordedRevenue + e.orderRevenue,
      stockValue: e.stockLeft * e.price
    }));
  }

  function stockStatus(r) {
    if (r.removed) return 'Removed from shop';
    if (!r.inStock || r.stockLeft <= 0) return 'Out of stock';
    if (r.stockLeft <= 5) return 'Low stock';
    return 'In stock';
  }

  function localDateKey(value) {
    if (!value) return '';
    const str = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function getDailySalesReport() {
    const days = new Map();
    const dayFor = (date) => {
      let day = days.get(date);
      if (!day) {
        day = {
          date,
          recordedEntries: 0,
          orderEntries: 0,
          recordedQty: 0,
          orderQty: 0,
          totalQty: 0,
          revenue: 0,
          products: new Map()
        };
        days.set(date, day);
      }
      return day;
    };
    const addProduct = (day, name, qty, revenue, source) => {
      const key = String(name || 'Product');
      let p = day.products.get(key);
      if (!p) {
        p = { name: key, qty: 0, revenue: 0, recordedQty: 0, orderQty: 0 };
        day.products.set(key, p);
      }
      p.qty += qty;
      p.revenue += revenue;
      if (source === 'recorded') p.recordedQty += qty;
      else p.orderQty += qty;
    };

    loadSales().forEach(sale => {
      const date = localDateKey(sale.date) || localDateKey(sale.createdAt);
      if (!date) return;
      const day = dayFor(date);
      const qty = Number(sale.quantity) || 0;
      const revenue = (Number(sale.soldPrice) || 0) * qty;
      day.recordedEntries += 1;
      day.recordedQty += qty;
      day.totalQty += qty;
      day.revenue += revenue;
      addProduct(day, sale.productName, qty, revenue, 'recorded');
    });

    (store().getOrders ? store().getOrders() : []).forEach(order => {
      const date = localDateKey(order.createdAt) || localDateKey(order.date);
      if (!date) return;
      const day = dayFor(date);
      day.orderEntries += 1;
      (order.items || []).forEach(it => {
        const qty = Number(it.qty) || 0;
        const line = it.lineTotal != null ? Number(it.lineTotal) : (Number(it.price) || 0) * qty;
        const revenue = Number.isFinite(line) ? line : 0;
        day.orderQty += qty;
        day.totalQty += qty;
        day.revenue += revenue;
        addProduct(day, it.name || it.productName, qty, revenue, 'order');
      });
    });

    return [...days.values()]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(day => ({
        ...day,
        entries: day.recordedEntries + day.orderEntries,
        products: [...day.products.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name))
      }));
  }

  function formatDayLabel(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }

  function buildDailyRows(daily) {
    return daily.map((d, index) => ({
      '#': index + 1,
      'Date': d.date,
      'Day': formatDayLabel(d.date),
      'Recorded Sales Entries': d.recordedEntries,
      'Online Orders': d.orderEntries,
      'Recorded Qty': d.recordedQty,
      'Online Order Qty': d.orderQty,
      'Total Qty Sold': d.totalQty,
      'Sales Value (TSh)': d.revenue,
      'Products Sold': d.products.map(p => `${p.name} × ${p.qty}`).join(', ')
    }));
  }

  function buildDailyProductRows(daily) {
    const rows = [];
    daily.forEach(d => d.products.forEach(p => {
      rows.push({
        '#': rows.length + 1,
        'Date': d.date,
        'Product': p.name,
        'Recorded Qty': p.recordedQty,
        'Online Orders Qty': p.orderQty,
        'Total Qty Sold': p.qty,
        'Sales Value (TSh)': p.revenue
      });
    }));
    return rows;
  }

  function buildDailyExportPack(daily, name, date) {
    const rows = buildDailyRows(daily);
    const last = rows.length + 1;
    const prodRows = buildDailyProductRows(daily);
    const prodLast = prodRows.length + 1;
    const head = [
      ['Export date', date.toLocaleString()],
      ['Export name', name]
    ];
    const sum = (list, key) => list.reduce((s, r) => s + (Number(r[key]) || 0), 0);
    const dailyTotals = {
      entries: sum(rows, 'Recorded Sales Entries'), orders: sum(rows, 'Online Orders'),
      recorded: sum(rows, 'Recorded Qty'), online: sum(rows, 'Online Order Qty'),
      qty: sum(rows, 'Total Qty Sold'), value: sum(rows, 'Sales Value (TSh)')
    };
    const prodTotals = {
      recorded: sum(prodRows, 'Recorded Qty'), online: sum(prodRows, 'Online Orders Qty'),
      qty: sum(prodRows, 'Total Qty Sold'), value: sum(prodRows, 'Sales Value (TSh)')
    };
    const dailyTotalsAoa = ['TOTAL', '', '',
      { t: 'n', f: `SUM(D2:D${last})`, v: dailyTotals.entries }, { t: 'n', f: `SUM(E2:E${last})`, v: dailyTotals.orders },
      { t: 'n', f: `SUM(F2:F${last})`, v: dailyTotals.recorded }, { t: 'n', f: `SUM(G2:G${last})`, v: dailyTotals.online },
      { t: 'n', f: `SUM(H2:H${last})`, v: dailyTotals.qty }, { t: 'n', f: `SUM(I2:I${last})`, v: dailyTotals.value }, ''];
    const dailyTotalsCsv = ['TOTAL', '', '',
      dailyTotals.entries, dailyTotals.orders, dailyTotals.recorded, dailyTotals.online, dailyTotals.qty, dailyTotals.value, ''];
    const prodTotalsAoa = ['TOTAL', '', '',
      { t: 'n', f: `SUM(D2:D${prodLast})`, v: prodTotals.recorded }, { t: 'n', f: `SUM(E2:E${prodLast})`, v: prodTotals.online },
      { t: 'n', f: `SUM(F2:F${prodLast})`, v: prodTotals.qty }, { t: 'n', f: `SUM(G2:G${prodLast})`, v: prodTotals.value }];
    const prodTotalsCsv = ['TOTAL', '', '',
      prodTotals.recorded, prodTotals.online, prodTotals.qty, prodTotals.value];
    return {
      dailyRows: rows,
      dailyCsvFooter: [dailyTotalsCsv, []].concat(head, [['Records', rows.length]]),
      productRows: prodRows,
      sheets: [{
        name: 'Daily sales',
        title: 'DAILY SALES SUMMARY',
        subtitle: 'B-Tech Electronics  ·  Daily performance and order activity',
        rows,
        footerAoa: [dailyTotalsAoa, []].concat(head, [['Records', rows.length]]),
        cols: [{ wch: 6 }, { wch: 12 }, { wch: 26 }, { wch: 20 }, { wch: 14 }, { wch: 13 }, { wch: 15 }, { wch: 14 }, { wch: 18 }, { wch: 55 }]
      }].concat(prodRows.length ? [{
        name: 'Daily product sales',
        title: 'DAILY PRODUCT BREAKDOWN',
        subtitle: 'B-Tech Electronics  ·  Product movement by day',
        rows: prodRows,
        footerAoa: [prodTotalsAoa, []].concat(head, [['Records', prodRows.length]]),
        cols: [{ wch: 6 }, { wch: 12 }, { wch: 28 }, { wch: 14 }, { wch: 16 }, { wch: 15 }, { wch: 18 }]
      }] : [])
    };
  }

  function exportDailySales() {
    if (!getDailySalesReport().length) {
      const meta = EXPORT_META.daily;
      toast(meta.emptyTitle, meta.emptyMsg);
      return;
    }
    openExportModal('daily');
  }

  function createDailyExport(name) {
    const daily = getDailySalesReport();
    if (!daily.length) { closeExportModal(); toast('Nothing to export', 'No sales recorded yet. Record a sale or place an order first.'); return null; }
    const date = new Date();
    const filename = `mauzo-ya-siku-${name}_${todayInput()}`;
    const pack = buildDailyExportPack(daily, name, date);
    const workbook = tryWriteWorkbook(filename, pack.sheets, { name, date: date.toLocaleString() });
    const blob = workbook || downloadCsv(filename, pack.dailyRows, pack.dailyCsvFooter);
    const extension = workbook ? 'xlsx' : 'csv';
    if (workbook) downloadBlob(`${filename}.xlsx`, workbook);
    return { filename: `${filename}.${extension}`, records: pack.dailyRows.length, label: 'Daily sales', snapshot: { type: 'file', blob } };
  }

  function exportShopReport() {
    if (!getInventoryReport().length) {
      const meta = EXPORT_META.report;
      toast(meta.emptyTitle, meta.emptyMsg);
      return;
    }
    openExportModal('report');
  }

  function exportSalesSummaryPdf() {
    const sales = getFilteredSales();
    if (!sales.length) { toast('Nothing to export', 'Record a sale first.'); return; }
    openExportModal('pdf');
  }

  function createSalesSummaryPdf(name) {
    const sales = getFilteredSales();
    if (!sales.length) { closeExportModal(); toast('Nothing to export', 'Record a sale first.'); return null; }

    const now = new Date();
    const docDate = now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const docTime = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    const docDateIso = todayInput();
    const filterLabel = admin.salesFilter === 'product' ? 'Product name' : (admin.salesFilter === 'date' ? 'Date' : 'All fields');
    const searchLabel = admin.salesSearch.trim() ? `"${admin.salesSearch.trim()}" (${filterLabel})` : 'All sales records';

    const catalog = store().getCatalog();
    const byId = new Map(catalog.map(p => [String(p.id), p]));
    const byName = new Map(catalog.map(p => [String(p.name || '').trim().toLowerCase(), p]));
    const stockLeftFor = (s) => {
      const p = (s.productId && byId.get(String(s.productId))) ||
        (s.productName && byName.get(String(s.productName).trim().toLowerCase()));
      return p ? String(stockCount(p)) : '—';
    };

    const totalValue = sales.reduce((sum, s) => sum + (Number(s.soldPrice) || 0) * (Number(s.quantity) || 0), 0);
    const totalQty = sales.reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);

    const escHtml = (v) => String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    const money = (n) => `TSh ${Number(n || 0).toLocaleString('en-US')}`;

    const detailRows = sales.map((s, i) => {
      const qty = Number(s.quantity) || 0;
      const lineTotal = (Number(s.soldPrice) || 0) * qty;
      return `
      <tr>
        <td>${i + 1}</td>
        <td>${escHtml(s.date || '')}</td>
        <td><strong>${escHtml(s.productName || 'Product')}</strong><div class="muted">${escHtml(categoryName(s.category || ''))}</div></td>
        <td class="num">${qty}</td>
        <td class="num">${escHtml(stockLeftFor(s))}</td>
        <td class="num">${escHtml(money(s.soldPrice))}</td>
        <td class="num"><strong>${escHtml(money(lineTotal))}</strong></td>
      </tr>`;
    }).join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>B-Tech Sales Report ${escHtml(name)} ${escHtml(docDateIso)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #182321; font-size: 11px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; border-bottom: 2px solid #c45444; padding-bottom: 10px; margin-bottom: 14px; }
    .brand { font-size: 20px; font-weight: 700; color: #c45444; margin: 0 0 2px; }
    .subtitle { margin: 0; color: #5a6a67; font-size: 11px; }
    .doc-title { margin: 10px 0 4px; font-size: 18px; font-weight: 700; color: #182321; }
    .doc-meta { text-align: right; font-size: 10.5px; color: #42524f; }
    .doc-meta strong { color: #182321; }
    .meta-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 14px 0; }
    .meta-card { border: 1px solid #d7e3e0; border-radius: 8px; padding: 10px; background: #f7fbfa; }
    .meta-card span { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #5a6a67; margin-bottom: 4px; }
    .meta-card strong { display: block; font-size: 15px; color: #182321; }
    .section-title { margin: 18px 0 8px; font-size: 13px; font-weight: 700; color: #182321; }
    .muted { color: #5a6a67; font-size: 9.5px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #d7e3e0; padding: 7px 6px; vertical-align: top; text-align: left; }
    th { background: #eef6f4; color: #29403c; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
    tfoot th { background: #f7fbfa; color: #182321; font-size: 10px; }
    .num { text-align: right; white-space: nowrap; }
    .footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid #d7e3e0; display: flex; justify-content: space-between; gap: 12px; font-size: 9.5px; color: #5a6a67; }
    .note { margin-top: 10px; font-size: 9.5px; color: #5a6a67; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="brand">B-Tech Electronics</p>
      <p class="subtitle">Sales report</p>
      <h1 class="doc-title">Sales Report</h1>
      <p class="subtitle">Filter: ${escHtml(searchLabel)}</p>
    </div>
    <div class="doc-meta">
      <div><strong>Document date:</strong> ${escHtml(docDate)}</div>
      <div><strong>Generated at:</strong> ${escHtml(docTime)}</div>
      <div><strong>Report ID:</strong> BTECH-SALES-${escHtml(name)}-${escHtml(docDateIso)}</div>
    </div>
  </div>

  <div class="meta-grid">
    <div class="meta-card"><span>Total sales</span><strong>${escHtml(money(totalValue))}</strong></div>
    <div class="meta-card"><span>Total qty sold</span><strong>${totalQty}</strong></div>
    <div class="meta-card"><span>Sales records</span><strong>${sales.length}</strong></div>
  </div>

  <h2 class="section-title">Sales records included</h2>
  <table>
    <thead>
      <tr>
        <th style="width:30px">#</th>
        <th style="width:82px">Date</th>
        <th>Product</th>
        <th class="num" style="width:74px">Qty sold</th>
        <th class="num" style="width:74px">Qty left</th>
        <th class="num" style="width:98px">Sold price</th>
        <th class="num" style="width:110px">Total sales</th>
      </tr>
    </thead>
    <tbody>${detailRows}</tbody>
    <tfoot>
      <tr>
        <th colspan="3">TOTAL</th>
        <th class="num">${totalQty}</th>
        <th class="num">&mdash;</th>
        <th class="num">&mdash;</th>
        <th class="num">${escHtml(money(totalValue))}</th>
      </tr>
    </tfoot>
  </table>

  <p class="note"><strong>Qty sold</strong> is the quantity sold on that date. <strong>Qty left</strong> is the current stock remaining in the shop at the time of export.</p>
  <div class="footer">
    <div>B-Tech Electronics · Sales Report</div>
    <div>Document date: ${escHtml(docDate)}</div>
  </div>
</body>
</html>`;

    if (!printReportHtml(html)) return null;
    const filename = `mauzo-ya-${name}_${docDateIso}.pdf`;
    return { filename, records: sales.length, label: 'Sales PDF', snapshot: { type: 'pdf', html } };
  }

  function printReportHtml(html) {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow && iframe.contentWindow.document;
    if (!doc) {
      iframe.remove();
      toast('Export failed', 'Could not open the PDF document.');
      return false;
    }
    doc.open();
    doc.write(html);
    doc.close();

    let printed = false;
    const cleanup = () => { setTimeout(() => { iframe.remove(); }, 1000); };
    const doPrint = () => {
      if (printed) return;
      printed = true;
      try {
        const win = iframe.contentWindow;
        if (!win) throw new Error('No print window');
        win.focus();
        win.print();
        toast('PDF ready', 'Use "Save as PDF" in the print dialog to save the document.');
      } catch (err) {
        toast('Export failed', 'Could not open the print dialog.');
      }
      cleanup();
    };
    // Give the browser a moment to lay out the document before printing.
    iframe.onload = () => setTimeout(doPrint, 250);
    setTimeout(doPrint, 800);
    return true;
  }

  function createShopReport(name) {
    const report = getInventoryReport();
    if (!report.length) { closeExportModal(); toast('Nothing to export', 'Add products to the shop first.'); return null; }
    const date = new Date();
    const filename = `ripoti-ya-duka-${name}_${todayInput()}`;
    const rows = report.map((r, index) => ({
      '#': index + 1,
      'Product ID': r.removed ? '' : r.id,
      'Product Name': r.name,
      'Category': r.categoryLabel,
      'Unit Price (TSh)': r.price,
      'Recorded Sales Qty': r.recordedQty,
      'Online Orders Qty': r.orderQty,
      'Total Sold Qty': r.totalQty,
      'Sales Revenue (TSh)': r.totalRevenue,
      'Quantity Left': r.stockLeft,
      'Stock Value (TSh)': r.stockValue,
      'Stock Status': stockStatus(r)
    }));
    const last = rows.length + 1;
    const sum = (key) => report.reduce((s, r) => s + (Number(r[key]) || 0), 0);
    const totals = {
      recordedQty: sum('recordedQty'),
      orderQty: sum('orderQty'),
      totalQty: sum('totalQty'),
      revenue: sum('totalRevenue'),
      stockLeft: sum('stockLeft'),
      stockValue: sum('stockValue')
    };
    const lowCount = report.filter(r => !r.removed && r.inStock && r.stockLeft <= 5).length;
    const outCount = report.filter(r => !r.removed && (!r.inStock || r.stockLeft <= 0)).length;
    const footerHead = [
      [],
      ['Export date', date.toLocaleString()],
      ['Export name', name],
      ['Products', report.length],
      ['Low stock products', lowCount],
      ['Out of stock products', outCount]
    ];
    const totalsAoa = ['TOTAL', '', '', '', '',
      { t: 'n', f: `SUM(F2:F${last})`, v: totals.recordedQty },
      { t: 'n', f: `SUM(G2:G${last})`, v: totals.orderQty },
      { t: 'n', f: `SUM(H2:H${last})`, v: totals.totalQty },
      { t: 'n', f: `SUM(I2:I${last})`, v: totals.revenue },
      { t: 'n', f: `SUM(J2:J${last})`, v: totals.stockLeft },
      { t: 'n', f: `SUM(K2:K${last})`, v: totals.stockValue }, ''];
    const totalsCsv = ['TOTAL', '', '', '', '',
      totals.recordedQty, totals.orderQty, totals.totalQty,
      totals.revenue, totals.stockLeft, totals.stockValue, ''];
    const reportSheet = {
      name: 'Shop report',
      title: 'INVENTORY & SALES REPORT',
      subtitle: 'B-Tech Electronics  ·  Stock position and sales performance',
      rows,
      footerAoa: [totalsAoa].concat(footerHead),
      cols: [{ wch: 6 }, { wch: 16 }, { wch: 28 }, { wch: 20 }, { wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 13 }, { wch: 17 }, { wch: 16 }]
    };
    const daily = getDailySalesReport();
    const dailyPack = daily.length ? buildDailyExportPack(daily, name, date) : null;
    const summaryRows = [
      { 'Report': 'Export date', 'Value': date.toLocaleString() },
      { 'Report': 'Export name', 'Value': name },
      { 'Report': 'Report date', 'Value': todayInput() },
      { 'Report': 'Products', 'Value': report.length },
      { 'Report': 'Total sold qty', 'Value': totals.totalQty },
      { 'Report': 'Recorded sales qty', 'Value': totals.recordedQty },
      { 'Report': 'Online orders qty', 'Value': totals.orderQty },
      { 'Report': 'Total sales revenue (TSh)', 'Value': totals.revenue },
      { 'Report': 'Quantity left', 'Value': totals.stockLeft },
      { 'Report': 'Stock value (TSh)', 'Value': totals.stockValue },
      { 'Report': 'Low stock products', 'Value': lowCount },
      { 'Report': 'Out of stock products', 'Value': outCount }
    ];
    const sheets = [reportSheet]
      .concat(dailyPack ? dailyPack.sheets : [])
      .concat([{ name: 'Summary', title: 'EXECUTIVE SUMMARY', subtitle: 'B-Tech Electronics  ·  Management overview', rows: summaryRows, cols: [{ wch: 28 }, { wch: 24 }] }]);
    const workbook = tryWriteWorkbook(filename, sheets, { name, date: date.toLocaleString() });
    const blob = workbook || downloadCsv(filename, rows, [totalsCsv].concat(footerHead));
    const extension = workbook ? 'xlsx' : 'csv';
    if (workbook) downloadBlob(`${filename}.xlsx`, workbook);
    return { filename: `${filename}.${extension}`, records: rows.length, label: 'Shop report', snapshot: { type: 'file', blob } };
  }

  function renderInventory() {
    const report = getInventoryReport();
    const totalStock = report.reduce((s, r) => s + r.stockLeft, 0);
    const stockValue = report.reduce((s, r) => s + r.stockValue, 0);
    const totalSold = report.reduce((s, r) => s + r.totalQty, 0);
    const totalRevenue = report.reduce((s, r) => s + r.totalRevenue, 0);
    const outCount = report.filter(r => !r.removed && (!r.inStock || r.stockLeft <= 0)).length;
    const lowCount = report.filter(r => !r.removed && r.inStock && r.stockLeft <= 5).length;
    const q = admin.invSearch.trim().toLowerCase();
    const filtered = q
      ? report.filter(r => `${r.name} ${r.categoryLabel}`.toLowerCase().includes(q))
      : report;
    const rank = r => r.removed ? 3 : ((!r.inStock || r.stockLeft <= 0) ? 0 : (r.stockLeft <= 5 ? 1 : 2));
    const sorted = filtered.slice().sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    const invPageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
    if (admin.invPage > invPageCount) admin.invPage = invPageCount;
    const shownInventory = sorted.slice((admin.invPage - 1) * PAGE_SIZE, admin.invPage * PAGE_SIZE);
    const alerts = report
      .filter(r => !r.removed && (!r.inStock || r.stockLeft <= 5))
      .sort((a, b) => a.stockLeft - b.stockLeft);
    const daily = getDailySalesReport();
    const dailyQty = daily.reduce((s, d) => s + d.totalQty, 0);
    const dailyValue = daily.reduce((s, d) => s + d.revenue, 0);
    const dailyRecorded = daily.reduce((s, d) => s + d.recordedQty, 0);
    const dailyOnline = daily.reduce((s, d) => s + d.orderQty, 0);
    const dailyPageSize = 25;
    const dailyPageCount = Math.max(1, Math.ceil(daily.length / dailyPageSize));
    if (admin.dailyPage > dailyPageCount) admin.dailyPage = dailyPageCount;
    const shownDaily = daily.slice((admin.dailyPage - 1) * dailyPageSize, admin.dailyPage * dailyPageSize);
    const dailyRowsHtml = shownDaily.map(d => `
      <tr>
        <td data-label="Date"><strong>${esc(formatDayLabel(d.date))}</strong><span class="admin-subline">${esc(d.date)}</span></td>
        <td data-label="Products sold"><div class="daily-products">${d.products.length ? d.products.map(p => `${esc(p.name)} × ${p.qty}`).join('<br>') : '&mdash;'}</div></td>
        <td data-label="Recorded qty">${d.recordedQty}</td>
        <td data-label="Online qty">${d.orderQty}</td>
        <td data-label="Total qty sold"><strong>${d.totalQty}</strong></td>
        <td data-label="Entries">${d.entries}</td>
        <td data-label="Sales value"><strong>${cash(d.revenue)}</strong></td>
      </tr>
    `).join('');
    const rows = shownInventory.map(r => {
      const status = stockStatus(r);
      const pillClass = status === 'In stock' ? 'ok' : (status === 'Low stock' ? 'low' : 'out');
      return `
        <tr>
          <td><strong>${esc(r.name)}</strong><span class="admin-subline">${r.removed ? 'Removed from shop' : esc(r.id)}</span></td>
          <td>${esc(r.categoryLabel)}</td>
          <td>${cash(r.price)}</td>
          <td>${r.recordedQty}</td>
          <td>${r.orderQty}</td>
          <td><strong>${r.totalQty}</strong></td>
          <td>${cash(r.totalRevenue)}</td>
          <td><span class="admin-stock ${r.inStock && r.stockLeft > 5 ? '' : 'low'}">${r.stockLeft}</span></td>
          <td><span class="inv-pill ${pillClass}">${esc(status)}</span></td>
        </tr>
      `;
    }).join('');

    $('admin-panel-content').innerHTML = `
      <div class="inventory-dashboard">
      <div class="admin-card mkeka-card">
        <div class="admin-card-head">
          <div>
            <h2>Daily sales record <span class="admin-count">${daily.length} ${daily.length === 1 ? 'day' : 'days'}</span></h2>
            <p class="admin-muted">Each day's quantity sold and sales value, combined from recorded sales and online orders saved on this device.</p>
          </div>
          <button class="btn btn-secondary btn-sm" id="admin-inv-daily-export" type="button">Export Excel</button>
        </div>
        <div class="admin-tablewrap">
          <table class="admin-table inv-daily-table">
            <thead><tr><th>Date</th><th>Products sold</th><th>Recorded qty</th><th>Online qty</th><th>Total qty sold</th><th>Entries</th><th>Sales value</th></tr></thead>
            <tbody>${dailyRowsHtml || '<tr><td colspan="7" class="admin-empty">No sales yet. Record a sale or place an order and each day will appear here.</td></tr>'}</tbody>
          </table>
        </div>
        ${daily.length > dailyPageSize ? `<div class="admin-pager inv-daily-pager"><button class="btn btn-secondary btn-sm" id="admin-daily-prev" ${admin.dailyPage <= 1 ? 'disabled' : ''} type="button">Previous</button><span class="admin-muted">Page ${admin.dailyPage} of ${dailyPageCount} · ${daily.length} days</span><button class="btn btn-secondary btn-sm" id="admin-daily-next" ${admin.dailyPage >= dailyPageCount ? 'disabled' : ''} type="button">Next</button></div>` : ''}
        <div class="admin-total-band">
          <div><span>Days with sales</span><strong>${daily.length}</strong></div>
          <div><span>Total qty sold</span><strong>${dailyQty}</strong></div>
          <div><span>Recorded / online</span><strong>${dailyRecorded} / ${dailyOnline}</strong></div>
          <div><span>Total sales value</span><strong>${cash(dailyValue)}</strong></div>
        </div>
      </div>
      <div class="admin-card">
        <div class="admin-card-head">
          <div>
            <h2>Inventory & shop report <span class="admin-count">${report.length} products</span></h2>
            <p class="admin-muted">Live stock left for every product, plus quantities sold from recorded sales and online orders. Stock updates automatically when orders or sales are saved.</p>
          </div>
          <button class="btn btn-primary btn-sm" id="admin-inv-export" type="button">Export shop report</button>
        </div>
        <div class="admin-stats inv-stats">
          <div class="admin-stat"><span>Stock left</span><strong>${totalStock}</strong></div>
          <div class="admin-stat"><span>Stock value</span><strong title="${esc(cash(stockValue))}">${esc(compactCash(stockValue))}</strong></div>
          <div class="admin-stat"><span>Sold</span><strong>${totalSold}</strong></div>
          <div class="admin-stat"><span>Sales value</span><strong title="${esc(cash(totalRevenue))}">${esc(compactCash(totalRevenue))}</strong></div>
          <div class="admin-stat"><span>Low / out</span><strong>${lowCount} / ${outCount}</strong></div>
        </div>
        <div class="admin-tools">
          <input class="field-input inv-search-input" id="admin-inv-search" type="search" placeholder="Search inventory by product or category" value="${esc(admin.invSearch)}">
          <span class="admin-muted">${filtered.length} products · page ${admin.invPage} of ${invPageCount}</span>
        </div>
        ${invPageCount > 1 ? `<div class="admin-pager inv-list-pager"><button class="btn btn-secondary btn-sm" id="admin-inv-prev" ${admin.invPage <= 1 ? 'disabled' : ''} type="button">Previous</button><span class="admin-muted">Showing ${(admin.invPage - 1) * PAGE_SIZE + 1}–${Math.min(admin.invPage * PAGE_SIZE, sorted.length)} of ${sorted.length}</span><button class="btn btn-secondary btn-sm" id="admin-inv-next" ${admin.invPage >= invPageCount ? 'disabled' : ''} type="button">Next</button></div>` : ''}
        <div class="admin-tablewrap">
          <table class="admin-table">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Recorded sales</th><th>Online orders</th><th>Total sold</th><th>Sales value</th><th>Qty left</th><th>Status</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="9" class="admin-empty">No products match your search.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
      <div class="admin-card">
        <div class="admin-card-head"><h2>Stock alerts <span class="admin-count">${alerts.length}</span></h2></div>
        ${alerts.length ? `<div class="admin-summary-list">${alerts.map(r => `
          <div class="admin-summary-row">
            <strong>${esc(r.name)}</strong>
            <span>${r.stockLeft} left · <span class="inv-pill ${r.inStock && r.stockLeft > 0 ? 'low' : 'out'}">${esc(stockStatus(r))}</span></span>
          </div>
        `).join('')}</div>` : '<p class="admin-muted">All products have healthy stock levels.</p>'}
      </div>
      </div>
    `;

    $('admin-inv-export').addEventListener('click', exportShopReport);
    const dailyExport = $('admin-inv-daily-export');
    if (dailyExport) dailyExport.addEventListener('click', exportDailySales);
    $('admin-daily-prev')?.addEventListener('click', () => { admin.dailyPage = Math.max(1, admin.dailyPage - 1); renderInventory(); });
    $('admin-daily-next')?.addEventListener('click', () => { admin.dailyPage += 1; renderInventory(); });
    $('admin-inv-prev')?.addEventListener('click', () => { admin.invPage = Math.max(1, admin.invPage - 1); renderInventory(); });
    $('admin-inv-next')?.addEventListener('click', () => { admin.invPage += 1; renderInventory(); });
    $('admin-inv-search').addEventListener('input', (e) => {
      admin.invSearch = e.target.value;
      admin.invPage = 1;
      const pos = e.target.selectionStart;
      renderInventory();
      const input = $('admin-inv-search');
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    });
  }

  function categoryName(id) {
    const c = store().getCategories().find(x => x.id === id);
    return c ? c.name : id;
  }

  /* ---------------- Product editor ---------------- */
  function fillCategorySelects() {
    const cats = store().getCategories().filter(c => c.id !== 'all');
    $('ap-category').innerHTML = cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    syncSubcategories();
  }
  function syncSubcategories(selected) {
    const cat = store().getCategories().find(c => c.id === $('ap-category').value);
    const needs = cat ? cat.needs : [];
    $('ap-subcategory').innerHTML = `<option value="all">All options in this category</option>` +
      needs.filter(n => n.id !== 'all').map(n => `<option value="${esc(n.id)}">${esc(n.label)}</option>`).join('');
    if (selected) $('ap-subcategory').value = selected;
  }

  function setProductTab(tab) {
    const details = tab === 'details';
    admin.productTab = details ? 'details' : 'basics';
    $('ap-tab-basics').classList.toggle('active', !details);
    $('ap-tab-details').classList.toggle('active', details);
    $('ap-tab-basics').setAttribute('aria-selected', String(!details));
    $('ap-tab-details').setAttribute('aria-selected', String(details));
    $('ap-panel-basics').hidden = details;
    $('ap-panel-details').hidden = !details;
    $('admin-product-cancel').hidden = details;
    $('admin-product-next').hidden = details;
    $('admin-product-back').hidden = !details;
    $('admin-product-submit').hidden = !details;
    $('admin-product-error').textContent = '';
  }

  function validateProductBasics() {
    const err = $('admin-product-error');
    const name = $('ap-name').value.trim();
    const price = Number($('ap-price').value);
    const stock = Number($('ap-stock').value);
    if (!name) {
      setProductTab('basics');
      err.textContent = 'Please enter a product name.';
      $('ap-name').focus();
      return false;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setProductTab('basics');
      err.textContent = 'Please enter a price greater than 0.';
      $('ap-price').focus();
      return false;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setProductTab('basics');
      err.textContent = 'Stock must be a whole number (0 or more).';
      $('ap-stock').focus();
      return false;
    }
    err.textContent = '';
    return true;
  }

  function openProductEditor(id) {
    const item = id ? store().getCatalog().find(p => String(p.id) === String(id)) : null;
    revokePreviewUrl();
    setProductTab('basics');
    $('admin-product-error').textContent = '';
    $('admin-product-modal-title').textContent = item ? 'Edit product' : 'Add product';
    $('admin-product-modal-sub').textContent = item ? `Updating "${item.name}".` : 'Fill in the basics — you can add a photo too.';
    fillCategorySelects();

    const currentImage = item ? (item.image || getImageFromCache(item.id) || '') : '';
    admin.editingImage = currentImage;
    $('ap-id').value = item ? item.id : '';
    $('ap-name').value = item ? item.name : '';
    $('ap-category').value = item && item.category ? item.category : 'phones';
    syncSubcategories(item ? item.subcategory : 'all');
    $('ap-brand').value = item ? (item.brand || '') : '';
    $('ap-price').value = item ? item.price : '';
    $('ap-stock').value = item ? stockCount(item) : 10;
    $('ap-badge').value = item ? (item.badge || '') : '';
    $('ap-note').value = item ? (item.note || '') : '';
    $('ap-description').value = item ? (item.description || '') : '';
    $('ap-features').value = item && Array.isArray(item.features) ? item.features.join('\n') : '';
    $('ap-image').value = /^data:/i.test(currentImage) ? '' : currentImage;
    $('ap-instock').checked = item ? item.inStock !== false : true;
    const preview = $('ap-preview');
    if (currentImage) { preview.src = currentImage; preview.hidden = false; }
    else { preview.removeAttribute('src'); preview.hidden = true; }
    $('ap-image-file').value = '';

    $('admin-product-modal').classList.add('open');
    $('admin-product-modal').setAttribute('aria-hidden', 'false');
    syncBodyScroll();
    setTimeout(() => $('ap-name').focus(), 50);
  }
  function closeProductEditor() {
    revokePreviewUrl();
    admin.editingImage = '';
    $('admin-product-modal').classList.remove('open');
    $('admin-product-modal').setAttribute('aria-hidden', 'true');
    syncBodyScroll();
  }

  function loadImageCache() {
    try {
      const cache = JSON.parse(localStorage.getItem(IMAGE_CACHE_KEY) || '{}');
      return cache && typeof cache === 'object' ? cache : {};
    } catch { return {}; }
  }
  function getImageFromCache(id) {
    if (!id) return null;
    const cache = loadImageCache();
    return cache[String(id)] || null;
  }
  function saveImageToCache(id, dataUrl) {
    if (!id || !dataUrl) return;
    try {
      const cache = loadImageCache();
      cache[String(id)] = dataUrl;
      localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cache));
    } catch { /* catalog still holds the image when space allows */ }
  }
  function removeImageFromCache(id) {
    if (!id) return;
    try {
      const cache = loadImageCache();
      if (!(String(id) in cache)) return;
      delete cache[String(id)];
      localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(cache));
    } catch { /* ignore */ }
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read the selected image.'));
      reader.readAsDataURL(file);
    });
  }

  async function processImageFile(file) {
    if (!file) return null;
    if (!file.type || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      throw new Error('Choose an image (JPG, PNG, or WebP) smaller than 5 MB.');
    }
    const rawDataUrl = await readFileAsDataUrl(file);
    // Keep already-small images untouched; resize/compress larger uploads so localStorage persists reliably.
    if (rawDataUrl.length <= 180000) return rawDataUrl;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 800;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
          canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(rawDataUrl);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    });
  }

  async function saveProduct(e) {
    e.preventDefault();
    const err = $('admin-product-error');
    const btn = $('admin-product-submit');
    err.textContent = '';

    const id = $('ap-id').value;
    const productId = id || ('local-' + Date.now().toString(36));
    const name = $('ap-name').value.trim();
    const category = $('ap-category').value;
    const subcategory = $('ap-subcategory').value || 'all';
    const brand = $('ap-brand').value.trim() || 'B-Tech';
    const price = Number($('ap-price').value);
    const stock = Number($('ap-stock').value);
    const badge = $('ap-badge').value.trim();
    const note = $('ap-note').value.trim();
    const description = $('ap-description').value.trim();
    const features = $('ap-features').value.split('\n').map(s => s.trim()).filter(Boolean);
    const url = $('ap-image').value.trim();
    const file = $('ap-image-file').files[0];

    if (!validateProductBasics()) return;
    if (admin.productTab === 'basics') {
      setProductTab('details');
      setTimeout(() => { const note = $('ap-note'); if (note) note.focus({ preventScroll: true }); }, 30);
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
      const existing = id ? store().getCatalog().find(p => String(p.id) === String(id)) : null;
      let image = '';
      if (file) {
        image = await processImageFile(file);
        saveImageToCache(productId, image);
      } else if (url) {
        image = url;
        removeImageFromCache(productId);
      } else {
        image = admin.editingImage || (existing && existing.image) || getImageFromCache(productId) || FALLBACK_IMAGE;
      }

      const product = {
        id: productId,
        name,
        category,
        subcategory,
        brand,
        price,
        image,
        badge,
        badgeClass: badge ? 'badge-teal' : '',
        note: note || 'Quality checked and ready to use.',
        description: description || 'A reliable choice from B-Tech Electronics, checked for quality and backed by our support team.',
        features: features.length ? features : ['Genuine product', 'Checked before delivery', 'Warranty & support included'],
        bestFor: [],
        stock,
        inStock: $('ap-instock').checked && stock > 0
      };

      const catalog = store().getCatalog().slice();
      const idx = catalog.findIndex(p => String(p.id) === String(product.id));
      if (idx >= 0) catalog[idx] = product;
      else catalog.unshift(product);
      const persisted = store().setCatalog(catalog, true);
      if (persisted === false) {
        throw new Error('Browser storage is full. Try a smaller photo or an image URL.');
      }

      closeProductEditor();
      renderPanel();
      toast('Product saved', `${name} is now live in the shop.`);
    } catch (saveErr) {
      err.textContent = saveErr.message || 'Could not save the product.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save product';
    }
  }

  function deleteProduct(id) {
    const product = store().getCatalog().find(p => String(p.id) === String(id));
    if (!product) return;
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    removeImageFromCache(id);
    const catalog = store().getCatalog().filter(p => String(p.id) !== String(id));
    store().setCatalog(catalog, true);
    renderPanel();
    toast('Product deleted', `${product.name} was removed.`);
  }

  /* ---------------- Wiring ---------------- */
  function init() {
    if (!store()) return;
    const openBtn = $('admin-open-btn');
    if (openBtn) openBtn.addEventListener('click', openAdminEntry);
    const footerBtn = $('footer-admin-btn');
    if (footerBtn) footerBtn.addEventListener('click', openAdminEntry);
    $('admin-view-shop').addEventListener('click', () => store().showView('home'));
    $('admin-logout').addEventListener('click', logout);
    $('admin-login-close').addEventListener('click', closeLogin);
    $('admin-login-overlay').addEventListener('click', closeLogin);
    $('admin-login-form').addEventListener('submit', submitLogin);
    $('admin-product-close').addEventListener('click', closeProductEditor);
    $('admin-product-cancel').addEventListener('click', closeProductEditor);
    $('admin-product-overlay').addEventListener('click', closeProductEditor);
    $('admin-product-back').addEventListener('click', () => {
      setProductTab('basics');
      setTimeout(() => { const name = $('ap-name'); if (name) name.focus({ preventScroll: true }); }, 30);
    });
    $('admin-product-next').addEventListener('click', () => {
      if (!validateProductBasics()) return;
      setProductTab('details');
      setTimeout(() => { const note = $('ap-note'); if (note) note.focus({ preventScroll: true }); }, 30);
    });
    document.querySelectorAll('[data-product-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.productTab;
        if (tab === 'details' && !validateProductBasics()) return;
        setProductTab(tab);
        const focusEl = tab === 'details' ? $('ap-note') : $('ap-name');
        if (focusEl) setTimeout(() => focusEl.focus({ preventScroll: true }), 30);
      });
    });
    $('admin-product-form').addEventListener('submit', saveProduct);
    $('admin-sale-close').addEventListener('click', closeSaleEditor);
    $('admin-sale-cancel').addEventListener('click', closeSaleEditor);
    $('admin-sale-overlay').addEventListener('click', closeSaleEditor);
    $('admin-sale-form').addEventListener('submit', saveSale);
    $('admin-export-close').addEventListener('click', closeExportModal);
    $('admin-export-cancel').addEventListener('click', closeExportModal);
    $('admin-export-overlay').addEventListener('click', closeExportModal);
    $('admin-export-form').addEventListener('submit', confirmExport);
    $('admin-export-name').addEventListener('input', () => {
      $('admin-export-error').textContent = '';
      $('admin-export-name').classList.remove('invalid');
    });
    $('as-product-search').addEventListener('input', (e) => {
      admin.saleProductSearch = e.target.value;
      renderSaleProductList();
    });
    $('as-category-filter').addEventListener('change', (e) => {
      admin.saleCategoryFilter = e.target.value;
      renderSaleProductList();
    });
    document.querySelectorAll('[data-sale-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.saleTab;
        if (tab === 'details' && btn.disabled) return;
        setSaleTab(tab);
        if (tab === 'details') {
          const qty = $('as-qty');
          if (qty) setTimeout(() => qty.focus({ preventScroll: true }), 30);
        } else {
          const search = $('as-product-search');
          if (search) search.focus();
        }
      });
    });
    $('ap-category').addEventListener('change', () => syncSubcategories());
    $('ap-image').addEventListener('input', (e) => {
      if ($('ap-image-file').files[0]) return;
      const preview = $('ap-preview');
      const nextUrl = e.target.value.trim() || admin.editingImage;
      if (nextUrl) { preview.src = nextUrl; preview.hidden = false; }
      else { preview.removeAttribute('src'); preview.hidden = true; }
    });
    $('ap-image-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
        $('admin-product-error').textContent = 'Choose an image (JPG, PNG, or WebP) smaller than 5 MB.';
        e.target.value = '';
        return;
      }
      revokePreviewUrl();
      admin.previewObjectUrl = URL.createObjectURL(file);
      const preview = $('ap-preview');
      preview.src = admin.previewObjectUrl;
      preview.hidden = false;
      $('admin-product-error').textContent = '';
    });
    document.querySelectorAll('.admin-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        admin.tab = btn.dataset.adminTab;
        document.querySelectorAll('.admin-tab').forEach(b => b.classList.toggle('active', b === btn));
        renderPanel();
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('admin-export-modal').classList.contains('open')) closeExportModal();
        else if ($('admin-sale-modal').classList.contains('open')) closeSaleEditor();
        else if ($('admin-product-modal').classList.contains('open')) closeProductEditor();
        else if ($('admin-login-modal').classList.contains('open')) closeLogin();
      }
    });
  }

  window.BTechAdmin = { init, openLogin: openAdminEntry, refreshOrders };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
