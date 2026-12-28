/* ============================================================================
   B-TECH ELECTRONICS — Admin sign in & product control
   Supabase-backed when online, with a working local admin fallback so staff can
   always sign in and manage the catalog from this static storefront.
   ============================================================================ */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://oipejlnqmfcelghmhldi.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pcGVqbG5xbWZjZWxnaG1obGRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMjk2NTEsImV4cCI6MjEwMjcwNTY1MX0.1V1Wd9sU3fD--vu5yeIK_WL_dMXsLw0gEnvLvYsa8o4';
// Cloudinary configuration removed - using localStorage only
  const LOCAL_ADMIN = { email: 'admin@btech.co.tz', password: 'Admin@2026' };
  const SESSION_KEY = 'btech_admin_session';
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
    exportKind: null,
    exportHistory: loadExportHistory(),
    salePickerCatalog: [],
    saleSelectedId: null,
    saleTab: 'picker',
    saleProductSearch: '',
    saleCategoryFilter: 'all',
    catalogMode: 'local',
    categoryMap: {}
  };
  const SALES_KEY = 'btech_sales';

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
    try { localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(admin.exportHistory.slice(-50))); } catch { /* ignore */ }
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

  function syncStockToSupabase(ids) {
    if (!(admin.session && admin.session.mode === 'supabase' && admin.catalogMode === 'supabase')) return;
    const db = client();
    if (!db) return;
    (ids || []).forEach(id => {
      const p = store().getCatalog().find(x => String(x.id) === String(id));
      if (!p) return;
      try {
        db.from('products')
          .update({ stock_quantity: stockCount(p), is_active: p.inStock !== false && stockCount(p) > 0 })
          .eq('id', p.id)
          .then(() => {})
          .catch(() => {});
      } catch (err) { /* inventory saved locally */ }
    });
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
  function client() {
    return window.supabase && window.supabase.createClient
      ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;
  }
  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Connection timed out')), ms))
    ]);
  }

  /* ---------------- Login / logout ---------------- */
  function openLogin() {
    $('admin-login-error').textContent = '';
    $('admin-login-form').reset();
    $('admin-login-modal').classList.add('open');
    $('admin-login-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    setTimeout(() => $('admin-email').focus(), 50);
  }
  function closeLogin() {
    $('admin-login-modal').classList.remove('open');
    $('admin-login-modal').setAttribute('aria-hidden', 'true');
    if (!$('admin-product-modal').classList.contains('open')) document.body.classList.remove('no-scroll');
  }
  function openAdminEntry() {
    if (admin.session) openPanel('products');
    else openLogin();
  }
  function logout() {
    const db = client();
    if (admin.session && admin.session.mode === 'supabase' && db) {
      db.auth.signOut().catch(() => {});
    }
    saveSession(null);
    admin.catalogMode = 'local';
    toast('Logged out', 'Admin access closed.');
    store().showView('home');
  }

  async function submitLogin(e) {
    e.preventDefault();
    const email = $('admin-email').value.trim().toLowerCase();
    const password = $('admin-password').value;
    const err = $('admin-login-error');
    const btn = $('admin-login-submit');
    err.textContent = '';

    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Please enter a valid email address.'; return; }
    if (!password) { err.textContent = 'Please enter your password.'; return; }

    btn.disabled = true;
    btn.textContent = 'Signing in…';

    // Local demo account signs in immediately (no network round-trip).
    if (email === LOCAL_ADMIN.email && password === LOCAL_ADMIN.password) {
      saveSession({ mode: 'local', email, name: 'Store Admin' });
      admin.catalogMode = 'local';
      closeLogin();
      openPanel('products');
      toast('Welcome back', 'Signed in to local admin mode.');
      btn.disabled = false;
      btn.textContent = 'Sign in';
      return;
    }

    const db = client();
    let supabaseError = '';
    if (db) {
      try {
        const result = await withTimeout(db.auth.signInWithPassword({ email, password }), 7000);
        if (!result.error && result.data && result.data.user) {
          const user = result.data.user;
          let role = (user.user_metadata && user.user_metadata.role) || '';
          let fullName = (user.user_metadata && user.user_metadata.full_name) || email;
          const profile = await withTimeout(
            db.from('profiles').select('role, full_name').eq('id', user.id).maybeSingle(),
            6000
          );
          if (profile.data) {
            role = profile.data.role || role;
            fullName = profile.data.full_name || fullName;
          }
          if (String(role).toLowerCase() !== 'admin') {
            err.textContent = 'This account is not an admin. Ask the owner to set role = admin for this account.';
            btn.disabled = false;
            btn.textContent = 'Sign in';
            return;
          }
          saveSession({ mode: 'supabase', email, name: fullName });
          await loadLiveCatalog();
          closeLogin();
          openPanel('products');
          toast('Welcome back', 'Signed in with Supabase admin access.');
          btn.disabled = false;
          btn.textContent = 'Sign in';
          return;
        }
        if (result.error && result.error.message && !/failed to fetch|network|timeout/i.test(result.error.message)) {
          supabaseError = result.error.message;
        }
      } catch (networkErr) {
        // Backend unreachable — try local admin account below.
      }
    }

    if (email === LOCAL_ADMIN.email && password === LOCAL_ADMIN.password) {
      saveSession({ mode: 'local', email, name: 'Store Admin' });
      admin.catalogMode = 'local';
      closeLogin();
      openPanel('products');
      toast('Welcome back', 'Signed in to local admin mode.');
    } else {
      err.textContent = supabaseError || 'Invalid email or password. Use your admin account or the local demo account shown below.';
    }
    btn.disabled = false;
    btn.textContent = 'Sign in';
  }

  /* ---------------- Supabase catalog bridge ---------------- */
  function mapCategory(name, id) {
    const cats = store().getCategories();
    const text = String(name || '').toLowerCase();
    const found = cats.find(c => c.id === text || text.includes(c.id)) ||
      cats.find(c => {
        const label = c.name.toLowerCase();
        return text && (label.includes(text.split(' ')[0]) || text.includes(label.split(' ')[0]));
      });
    if (found) return found.id;
    const byId = admin.categoryMap[String(id)];
    return byId && cats.some(c => c.id === byId) ? byId : 'accessories';
  }

  function rowToProduct(row, catName) {
    const category = mapCategory(catName || (row.categories && row.categories.name), row.category_id);
    const stock = Number(row.stock_quantity != null ? row.stock_quantity : 10);
    return {
      id: String(row.id),
      name: row.name || 'Untitled product',
      category,
      subcategory: 'all',
      brand: row.brand || 'B-Tech',
      price: Number(row.price) || 0,
      image: row.image_url || FALLBACK_IMAGE,
      badge: row.badge || (row.is_featured ? 'Featured' : ''),
      badgeClass: row.is_featured ? 'badge-teal' : '',
      note: row.short_description || 'Quality checked and ready to use.',
      description: row.description || 'A reliable choice from B-Tech Electronics, checked for quality and backed by our support team.',
      features: Array.isArray(row.features) ? row.features : ['Genuine product', 'Checked before delivery', 'Warranty & support included'],
      bestFor: [],
      stock,
      inStock: stock > 0
    };
  }

  async function loadLiveCatalog() {
    const db = client();
    if (!db) { admin.catalogMode = 'local'; return; }
    try {
      const [catsRes, prodRes] = await Promise.all([
        withTimeout(db.from('categories').select('id, name'), 7000),
        withTimeout(db.from('products').select('id,name,price,stock_quantity,image_url,category_id,description,short_description,brand,badge,is_featured,is_active,categories(name)').order('created_at', { ascending: false }), 7000)
      ]);
      if (catsRes.error || prodRes.error || !prodRes.data || !prodRes.data.length) {
        admin.catalogMode = 'local';
        return;
      }
      admin.categoryMap = {};
      (catsRes.data || []).forEach(c => {
        const cats = store().getCategories();
        const match = cats.find(x => String(c.name).toLowerCase().includes(x.id) || x.name.toLowerCase().includes(String(c.name).toLowerCase().split(' ')[0]));
        if (match) admin.categoryMap[String(c.id)] = match.id;
      });
      const items = prodRes.data
        .filter(r => r.is_active !== false)
        .map(r => rowToProduct(r, r.categories && r.categories.name));
      if (items.length) {
        store().setCatalog(items, false);
        admin.catalogMode = 'supabase';
      }
    } catch {
      admin.catalogMode = 'local';
    }
  }

  /* ---------------- Admin panel ---------------- */
  function openPanel(tab) {
    if (!admin.session) return openLogin();
    admin.tab = tab || admin.tab;
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.toggle('active', b.dataset.adminTab === admin.tab));
    const label = $('admin-session-label');
    if (label) {
      const mode = admin.session.mode === 'supabase'
        ? (admin.catalogMode === 'supabase' ? 'Live Supabase catalog' : 'Supabase account · local catalog')
        : 'Local admin mode · changes saved in this browser';
      label.textContent = `${admin.session.name || admin.session.email} · ${mode}`;
    }
    store().showView('admin');
    renderPanel();
    const activeTab = document.querySelector('.admin-tab.active');
    if (activeTab && activeTab.scrollIntoView) activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refreshOrders() {
    if (admin.session && admin.tab === 'orders' && store().getOrders) renderPanel();
  }

  function renderPanel() {
    if (!admin.session) return;
    if (admin.tab === 'overview') renderOverview();
    else if (admin.tab === 'products') renderProducts();
    else if (admin.tab === 'sales') renderSales();
    else if (admin.tab === 'inventory') renderInventory();
    else renderOrders();
  }

  function renderOverview() {
    const items = store().getCatalog();
    const orders = store().getOrders ? store().getOrders() : [];
    const totalSales = orders.reduce((s, o) => s + Number(o.total || 0), 0);
    const lowStock = items.filter(p => stockCount(p) <= 5).length;
    $('admin-panel-content').innerHTML = `
      <div class="admin-stats">
        <div class="admin-stat"><span>Products</span><strong>${items.length}</strong></div>
        <div class="admin-stat"><span>Orders (this browser)</span><strong>${orders.length}</strong></div>
        <div class="admin-stat"><span>Sales recorded</span><strong>${cash(totalSales)}</strong></div>
        <div class="admin-stat"><span>Sales record entries</span><strong>${loadSales().length}</strong></div>
        <div class="admin-stat"><span>Low stock (≤5)</span><strong>${lowStock}</strong></div>
      </div>
      <div class="admin-card">
        <div class="admin-card-head">
          <h2>Quick actions</h2>
          <button class="btn btn-primary btn-sm" id="admin-quick-add" type="button">+ Add product</button>
        </div>
        <p class="admin-muted">Add a new product, update prices, or change stock. Every change shows up in the shop immediately.</p>
        <div class="admin-quick-links">
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="products" type="button">Manage products</button>
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="orders" type="button">View orders</button>
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="sales" type="button">Sales record</button>
          <button class="btn btn-secondary btn-sm" data-admin-tab-go="inventory" type="button">Inventory & shop report</button>
        </div>
      </div>
    `;
    $('admin-quick-add').addEventListener('click', () => openProductEditor(null));
    $('admin-panel-content').querySelectorAll('[data-admin-tab-go]').forEach(b => {
      b.addEventListener('click', () => openPanel(b.dataset.adminTabGo));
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
                  <td><img class="admin-thumb" src="${esc(p.image)}" alt="" loading="lazy"></td>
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
    return filtered.sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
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
      if (!grouped[key]) grouped[key] = { qty: 0, count: 0 };
      grouped[key].qty += Number(s.quantity) || 0;
      grouped[key].count += 1;
    });
    const summary = Object.entries(grouped).sort((a, b) => b[1].qty - a[1].qty);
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
            <thead><tr><th>Product ID</th><th>Product name</th><th>Category</th><th>Selling price</th><th>Sold price</th><th>Quantity sold</th><th>Sale total</th><th>Sold by</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              ${shown.length ? shown.map(s => `
                <tr>
                  <td class="admin-id-cell">${esc(s.productId || '—')}</td>
                  <td><strong>${esc(s.productName || 'Product')}</strong></td>
                  <td>${esc(categoryName(s.category || ''))}</td>
                  <td>${cash(s.normalPrice)}</td>
                  <td>${cash(s.soldPrice)}</td>
                  <td>${Number(s.quantity) || 0}</td>
                  <td><strong>${cash((Number(s.soldPrice) || 0) * (Number(s.quantity) || 0))}</strong></td>
                  <td>${esc(s.soldBy || 'Admin')}</td>
                  <td>${esc(s.date || '')}${s.createdAt ? `<span class="admin-subline">${esc(new Date(s.createdAt).toLocaleTimeString())}</span>` : ''}</td>
                  <td class="admin-actions">
                    <button class="admin-link" data-edit-sale="${esc(s.id)}" type="button">Edit</button>
                    <button class="admin-link danger" data-delete-sale="${esc(s.id)}" type="button">Delete</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="10" class="admin-empty">${hasFilter ? 'No sales match your filter.' : 'No sales recorded yet. Tap "Record sale" after you sell a product.'}</td></tr>`}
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
            <div class="admin-card-title-row"><h2>Product sale summary</h2><span class="admin-count">${summary.length}</span></div>
            <button class="btn btn-secondary btn-sm" id="admin-sales-summary-pdf" type="button">Export PDF</button>
          </div>
          ${summary.length ? `<div class="admin-summary-list">${summary.map(([name, info]) => `
            <div class="admin-summary-row"><strong>${esc(name)}</strong><span>${info.qty} sold · ${info.count} ${info.count === 1 ? 'time' : 'times'}</span></div>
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
          <span class="sale-product-thumb"><img src="${esc(p.image || FALLBACK_IMAGE)}" alt="" loading="lazy"></span>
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
    if (!$('admin-login-modal').classList.contains('open') &&
        !$('admin-product-modal').classList.contains('open')) document.body.classList.remove('no-scroll');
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
    }
  };

  function exportHistoryList() {
    return admin.exportHistory.slice().reverse();
  }

  function renderExportHistory() {
    const box = $('admin-export-history');
    if (!box) return;
    const list = exportHistoryList();
    if (!list.length) {
      box.innerHTML = '<div class="export-history-empty">No previous exports yet.</div>';
      return;
    }
    box.innerHTML = list.map(item => `
      <div class="export-history-item">
        <span>
          <strong>${esc(item.name)}</strong>
          <small>${esc(item.kindLabel || 'Export')}${item.records != null ? ` · ${item.records} ${item.records === 1 ? 'record' : 'records'}` : ''}</small>
        </span>
        <small>${esc(new Date(item.createdAt).toLocaleString())}</small>
      </div>
    `).join('');
  }

  function openExportModal(kind) {
    const meta = EXPORT_META[kind];
    if (!meta) return;
    admin.exportKind = kind;
    $('admin-export-title').textContent = meta.title;
    $('admin-export-desc').innerHTML = meta.desc;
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
    if (!$('admin-sale-modal').classList.contains('open') && !$('admin-product-modal').classList.contains('open')) {
      document.body.classList.remove('no-scroll');
    }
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
    let result = null;
    if (kind === 'sales') result = createSalesExport(name);
    else if (kind === 'daily') result = createDailyExport(name);
    else if (kind === 'report') result = createShopReport(name);
    if (!result) return;
    admin.exportHistory.push({
      name,
      kind,
      kindLabel: result.label,
      filename: result.filename,
      records: result.records,
      createdAt: new Date().toISOString()
    });
    saveExportHistory();
    closeExportModal();
    toast('Exported', `${result.records} ${result.records === 1 ? 'record' : 'records'} exported to ${result.filename}`);
  }

  function downloadCsv(filename, rows, footerRows) {
    const headers = Object.keys(rows[0]);
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [headers.map(cell).join(',')];
    rows.forEach(r => lines.push(headers.map(h => cell(r[h])).join(',')));
    (footerRows || []).forEach(fr => lines.push(fr.map(c => (c && typeof c === 'object' ? '' : cell(c))).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function tryWriteWorkbook(filename, sheetDefs) {
    if (!(window.XLSX && window.XLSX.utils)) return false;
    try {
      const wb = window.XLSX.utils.book_new();
      sheetDefs.forEach(def => {
        const sheet = window.XLSX.utils.json_to_sheet(def.rows);
        if (def.footerAoa && def.footerAoa.length) {
          window.XLSX.utils.sheet_add_aoa(sheet, def.footerAoa, { origin: -1 });
        }
        if (def.cols) sheet['!cols'] = def.cols;
        window.XLSX.utils.book_append_sheet(wb, sheet, def.name);
      });
      window.XLSX.writeFile(wb, filename + '.xlsx');
      return true;
    } catch (err) { return false; }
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
    const wrote = tryWriteWorkbook(filename, [{ name: 'Sales', rows, footerAoa, cols }]);
    if (!wrote) downloadCsv(filename, rows, footerCsv);
    return { filename: `${filename}.${wrote ? 'xlsx' : 'csv'}`, records: rows.length, label: 'Sales record' };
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
        rows,
        footerAoa: [dailyTotalsAoa, []].concat(head, [['Records', rows.length]]),
        cols: [{ wch: 6 }, { wch: 12 }, { wch: 26 }, { wch: 20 }, { wch: 14 }, { wch: 13 }, { wch: 15 }, { wch: 14 }, { wch: 18 }, { wch: 55 }]
      }].concat(prodRows.length ? [{
        name: 'Daily product sales',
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
    const wrote = tryWriteWorkbook(filename, pack.sheets);
    if (!wrote) downloadCsv(filename, pack.dailyRows, pack.dailyCsvFooter);
    return { filename: `${filename}.${wrote ? 'xlsx' : 'csv'}`, records: pack.dailyRows.length, label: 'Daily sales' };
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

    const now = new Date();
    const docDate = now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const docTime = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    const docDateIso = todayInput();
    const filterLabel = admin.salesFilter === 'product' ? 'Product name' : (admin.salesFilter === 'date' ? 'Date' : 'All fields');
    const searchLabel = admin.salesSearch.trim() ? `"${admin.salesSearch.trim()}" (${filterLabel})` : 'All sales records';

    const totalValue = sales.reduce((sum, s) => sum + (Number(s.soldPrice) || 0) * (Number(s.quantity) || 0), 0);
    const totalQty = sales.reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);

    const grouped = {};
    sales.forEach(s => {
      const key = s.productName || s.productId || 'Product';
      if (!grouped[key]) grouped[key] = { qty: 0, count: 0, revenue: 0, category: s.category || '' };
      grouped[key].qty += Number(s.quantity) || 0;
      grouped[key].count += 1;
      grouped[key].revenue += (Number(s.soldPrice) || 0) * (Number(s.quantity) || 0);
    });
    const summary = Object.entries(grouped).sort((a, b) => b[1].qty - a[1].qty || b[1].revenue - a[1].revenue);

    const escHtml = (v) => String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    const money = (n) => `TSh ${Number(n || 0).toLocaleString('en-US')}`;

    const summaryRows = summary.map(([name, info], i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escHtml(name)}</strong><div class="muted">${escHtml(categoryName(info.category || ''))}</div></td>
        <td class="num">${info.qty}</td>
        <td class="num">${info.count}</td>
        <td class="num"><strong>${escHtml(money(info.revenue))}</strong></td>
      </tr>`).join('');

    const detailRows = sales.map((s, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escHtml(s.date || '')}</td>
        <td><strong>${escHtml(s.productName || 'Product')}</strong></td>
        <td>${escHtml(categoryName(s.category || ''))}</td>
        <td class="num">${Number(s.quantity) || 0}</td>
        <td class="num">${escHtml(money(s.normalPrice))}</td>
        <td class="num">${escHtml(money(s.soldPrice))}</td>
        <td class="num"><strong>${escHtml(money((Number(s.soldPrice) || 0) * (Number(s.quantity) || 0)))}</strong></td>
        <td>${escHtml(s.soldBy || 'Admin')}</td>
      </tr>`).join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>B-Tech Product Sale Summary ${escHtml(docDateIso)}</title>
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
    .meta-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 14px 0; }
    .meta-card { border: 1px solid #d7e3e0; border-radius: 8px; padding: 10px; background: #f7fbfa; }
    .meta-card span { display: block; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #5a6a67; margin-bottom: 4px; }
    .meta-card strong { display: block; font-size: 15px; color: #182321; }
    .section-title { margin: 18px 0 8px; font-size: 13px; font-weight: 700; color: #182321; }
    .muted { color: #5a6a67; font-size: 9.5px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #d7e3e0; padding: 7px 6px; vertical-align: top; text-align: left; }
    th { background: #eef6f4; color: #29403c; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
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
      <p class="subtitle">Sales record / product sale summary</p>
      <h1 class="doc-title">Product Sale Summary Report</h1>
      <p class="subtitle">Filter: ${escHtml(searchLabel)}</p>
    </div>
    <div class="doc-meta">
      <div><strong>Document date:</strong> ${escHtml(docDate)}</div>
      <div><strong>Generated at:</strong> ${escHtml(docTime)}</div>
      <div><strong>Report ID:</strong> BTECH-SALES-${escHtml(docDateIso)}</div>
    </div>
  </div>

  <div class="meta-grid">
    <div class="meta-card"><span>Total sales value</span><strong>${escHtml(money(totalValue))}</strong></div>
    <div class="meta-card"><span>Products sold</span><strong>${totalQty}</strong></div>
    <div class="meta-card"><span>Sale entries</span><strong>${sales.length}</strong></div>
    <div class="meta-card"><span>Products in summary</span><strong>${summary.length}</strong></div>
  </div>

  <h2 class="section-title">Product sale summary</h2>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Product</th><th class="num" style="width:90px">Qty sold</th><th class="num" style="width:90px">Times sold</th><th class="num" style="width:130px">Sales value</th></tr></thead>
    <tbody>${summaryRows || '<tr><td colspan="5">No records.</td></tr>'}</tbody>
    <tfoot><tr><th colspan="2">TOTAL</th><th class="num">${totalQty}</th><th class="num">${sales.length}</th><th class="num">${escHtml(money(totalValue))}</th></tr></tfoot>
  </table>

  <h2 class="section-title">Sales records included</h2>
  <table>
    <thead><tr><th style="width:30px">#</th><th style="width:78px">Date</th><th>Product</th><th>Category</th><th class="num" style="width:40px">Qty</th><th class="num" style="width:90px">Normal price</th><th class="num" style="width:90px">Sold price</th><th class="num" style="width:95px">Total</th><th style="width:80px">Sold by</th></tr></thead>
    <tbody>${detailRows}</tbody>
  </table>

  <p class="note">This document was generated from B-Tech Electronics admin sales records on this device. Quantities shown reflect the selected sales records at the time of export.</p>
  <div class="footer">
    <div>B-Tech Electronics · Product Sale Summary</div>
    <div>Document date: ${escHtml(docDate)}</div>
  </div>
</body>
</html>`;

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
      return;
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
      .concat([{ name: 'Summary', rows: summaryRows, cols: [{ wch: 28 }, { wch: 24 }] }]);
    const wrote = tryWriteWorkbook(filename, sheets);
    if (!wrote) downloadCsv(filename, rows, [totalsCsv].concat(footerHead));
    return { filename: `${filename}.${wrote ? 'xlsx' : 'csv'}`, records: rows.length, label: 'Shop report' };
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
    const alerts = report
      .filter(r => !r.removed && (!r.inStock || r.stockLeft <= 5))
      .sort((a, b) => a.stockLeft - b.stockLeft);
    const daily = getDailySalesReport();
    const dailyQty = daily.reduce((s, d) => s + d.totalQty, 0);
    const dailyValue = daily.reduce((s, d) => s + d.revenue, 0);
    const dailyRecorded = daily.reduce((s, d) => s + d.recordedQty, 0);
    const dailyOnline = daily.reduce((s, d) => s + d.orderQty, 0);
    const dailyRowsHtml = daily.map(d => `
      <tr>
        <td><strong>${esc(formatDayLabel(d.date))}</strong><span class="admin-subline">${esc(d.date)}</span></td>
        <td><div class="daily-products">${d.products.length ? d.products.map(p => `${esc(p.name)} × ${p.qty}`).join('<br>') : '&mdash;'}</div></td>
        <td>${d.recordedQty}</td>
        <td>${d.orderQty}</td>
        <td><strong>${d.totalQty}</strong></td>
        <td>${d.entries}</td>
        <td><strong>${cash(d.revenue)}</strong></td>
      </tr>
    `).join('');
    const rows = sorted.map(r => {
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
      <div class="admin-card mkeka-card">
        <div class="admin-card-head">
          <div>
            <h2>Daily sales record <span class="admin-count">${daily.length} ${daily.length === 1 ? 'day' : 'days'}</span></h2>
            <p class="admin-muted">Each day's quantity sold and sales value, combined from recorded sales and online orders saved on this device.</p>
          </div>
          <button class="btn btn-secondary btn-sm" id="admin-inv-daily-export" type="button">Export Excel</button>
        </div>
        <div class="admin-tablewrap">
          <table class="admin-table">
            <thead><tr><th>Date</th><th>Products sold</th><th>Recorded qty</th><th>Online qty</th><th>Total qty sold</th><th>Entries</th><th>Sales value</th></tr></thead>
            <tbody>${dailyRowsHtml || '<tr><td colspan="7" class="admin-empty">No sales yet. Record a sale or place an order and each day will appear here.</td></tr>'}</tbody>
          </table>
        </div>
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
          <div class="admin-stat"><span>Quantity left</span><strong>${totalStock}</strong></div>
          <div class="admin-stat"><span>Stock value</span><strong>${cash(stockValue)}</strong></div>
          <div class="admin-stat"><span>Total sold</span><strong>${totalSold}</strong></div>
          <div class="admin-stat"><span>Sales value</span><strong>${cash(totalRevenue)}</strong></div>
          <div class="admin-stat"><span>Low / out of stock</span><strong>${lowCount} / ${outCount}</strong></div>
        </div>
        <div class="admin-tools">
          <input class="field-input" id="admin-inv-search" type="search" placeholder="Search inventory by product or category" value="${esc(admin.invSearch)}">
          <span class="admin-muted">${filtered.length} shown</span>
        </div>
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
    `;

    $('admin-inv-export').addEventListener('click', exportShopReport);
    const dailyExport = $('admin-inv-daily-export');
    if (dailyExport) dailyExport.addEventListener('click', exportDailySales);
    $('admin-inv-search').addEventListener('input', (e) => {
      admin.invSearch = e.target.value;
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

  function openProductEditor(id) {
    const item = id ? store().getCatalog().find(p => String(p.id) === String(id)) : null;
    $('admin-product-error').textContent = '';
    $('admin-product-modal-title').textContent = item ? 'Edit product' : 'Add product';
    $('admin-product-modal-sub').textContent = item ? `Updating "${item.name}".` : 'Fill in the basics — you can add a photo too.';
    fillCategorySelects();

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
    $('ap-image').value = item ? (item.image || '') : '';
    $('ap-instock').checked = item ? item.inStock !== false : true;
    const preview = $('ap-preview');
    if (item && item.image) { preview.src = item.image; preview.hidden = false; }
    else { preview.removeAttribute('src'); preview.hidden = true; }
    $('ap-image-file').value = '';

    $('admin-product-modal').classList.add('open');
    $('admin-product-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    setTimeout(() => $('ap-name').focus(), 50);
  }
  function closeProductEditor() {
    $('admin-product-modal').classList.remove('open');
    $('admin-product-modal').setAttribute('aria-hidden', 'true');
    if (!$('admin-login-modal').classList.contains('open')) document.body.classList.remove('no-scroll');
  }

  async function uploadImage(file) {
    if (!file) return null;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      throw new Error('Choose an image (JPG or PNG) smaller than 5 MB.');
    }
    // Read file as data URL and save to localStorage
    const reader = new FileReader();
    reader.onload = function(e) {
      const dataUrl = e.target.result;
      // Save to localStorage image cache keyed by a temporary id
      try {
        const cache = JSON.parse(localStorage.getItem('btech_image_cache') || '{}');
        // Generate a temp id based on timestamp and file name
        const tempId = 'temp-' + Date.now() + '-' + file.name.replace(/[^a-z0-9]/g, '').substring(0, 10).toLowerCase();
        cache[tempId] = dataUrl;
        localStorage.setItem('btech_image_cache', JSON.stringify(cache));
      } catch { /* ignore */ }
    };
    reader.onerror = function() {
      throw new Error('Could not read the file.');
    };
    reader.readAsDataURL(file);
    // Return a placeholder - the actual image will be retrieved from localStorage when product is saved
    return null;
  }

  function getImageFromCache(id) {
    try {
      const cache = JSON.parse(localStorage.getItem('btech_image_cache') || '{}');
      return cache[id];
    } catch { return null; }
  }

  function makeSlug(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  async function saveProduct(e) {
    e.preventDefault();
    const err = $('admin-product-error');
    const btn = $('admin-product-submit');
    err.textContent = '';

    const id = $('ap-id').value;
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

    if (!name) { err.textContent = 'Please enter a product name.'; return; }
    if (!Number.isFinite(price) || price <= 0) { err.textContent = 'Please enter a price greater than 0.'; return; }
    if (!Number.isInteger(stock) || stock < 0) { err.textContent = 'Stock must be a whole number (0 or more).'; return; }

    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
      // Check localStorage image cache first
      let cachedImage = null;
      try { cachedImage = JSON.parse(localStorage.getItem('btech_image_cache') || '{}')[id] || null; } catch { cachedImage = null; }
      let image = cachedImage || url;
      if (file) { const reader = new FileReader(); reader.onload = function(e) { const dataUrl = e.target.result; try { const cache = JSON.parse(localStorage.getItem('btech_image_cache') || '{}'); cache[id] = dataUrl; localStorage.setItem('btech_image_cache', JSON.stringify(cache)); } catch { /* ignore */ } }; reader.onerror = function() { /* ignore */ }; reader.readAsDataURL(file); }
      // if (file) image = await uploadImage(file) || image;

      const product = {
        id: id || ('local-' + Date.now().toString(36)),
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

      const db = client();
      let savedToSupabase = false;
      if (admin.session && admin.session.mode === 'supabase' && admin.catalogMode === 'supabase' && db) {
        try {
          const catRes = await withTimeout(db.from('categories').select('id').ilike('name', `%${category}%`).maybeSingle(), 6000);
          const row = {
            name,
            price,
            stock_quantity: stock,
            image_url: image,
            is_active: product.inStock
          };
          if (catRes.data && catRes.data.id) row.category_id = catRes.data.id;
          if (description) row.description = description;
          if (note) row.short_description = note;
          if (brand) row.brand = brand;
          if (badge) row.badge = badge;
          if (!id) {
            row.sku = 'BT-' + Date.now();
            row.slug = makeSlug(name) + '-' + Date.now().toString(36);
          }
          const res = id
            ? await withTimeout(db.from('products').update(row).eq('id', id), 7000)
            : await withTimeout(db.from('products').insert(row).select().single(), 7000);
          if (res.error) throw res.error;
          if (!id && res.data && res.data.id) product.id = String(res.data.id);
          savedToSupabase = true;
        } catch (dbErr) {
          toast('Saved locally', 'Supabase did not accept the change (' + (dbErr.message || 'permission') + '), so it was saved in this browser.');
        }
      }

      const catalog = store().getCatalog().slice();
      const idx = catalog.findIndex(p => String(p.id) === String(product.id));
      if (idx >= 0) catalog[idx] = product;
      else catalog.unshift(product);
      store().setCatalog(catalog, !savedToSupabase);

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

  async function deleteProduct(id) {
    const product = store().getCatalog().find(p => String(p.id) === String(id));
    if (!product) return;
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    const db = client();
    let removedOnline = false;
    if (admin.session && admin.session.mode === 'supabase' && admin.catalogMode === 'supabase' && db) {
      try {
        const res = await withTimeout(db.from('products').delete().eq('id', id), 7000);
        if (res.error) throw res.error;
        removedOnline = true;
      } catch (dbErr) {
        toast('Removed locally', 'Supabase did not allow the delete (' + (dbErr.message || 'permission') + '); removed in this browser only.');
      }
    }
    const catalog = store().getCatalog().filter(p => String(p.id) !== String(id));
    store().setCatalog(catalog, !removedOnline);
    renderPanel();
    toast('Product deleted', `${product.name} was removed.`);
  }

  /* ---------------- Wiring ---------------- */
  function init() {
    if (!store()) return;
    if (admin.session && admin.session.mode === 'supabase') loadLiveCatalog();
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
    $('ap-image-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
        $('admin-product-error').textContent = 'Choose an image smaller than 5 MB.';
        e.target.value = '';
        return;
      }
      const preview = $('ap-preview');
      preview.src = URL.createObjectURL(file);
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

  window.BTechAdmin = { init, openLogin: openAdminEntry, refreshOrders, syncStock: syncStockToSupabase };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
