/* ============================================================================
   B-TECH ELECTRONICS — Admin sign in & product control
   Supabase-backed when online, with a working local admin fallback so staff can
   always sign in and manage the catalog from this static storefront.
   ============================================================================ */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://oipejlnqmfcelghmhldi.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pcGVqbG5xbWZjZWxnaG1obGRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMjk2NTEsImV4cCI6MjEwMjcwNTY1MX0.1V1Wd9sU3fD--vu5yeIK_WL_dMXsLw0gEnvLvYsa8o4';
  const CLOUDINARY_CLOUD_NAME = 'slsavbweslsavbwe';
  const CLOUDINARY_UPLOAD_PRESET = 'voltmart_products';
  const LOCAL_ADMIN = { email: 'admin@btech.co.tz', password: 'Admin@2026' };
  const SESSION_KEY = 'btech_admin_session';
  const PAGE_SIZE = 12;
  const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1550985543-49bee3167284?auto=format&fit=crop&w=650&q=80';

  const admin = {
    session: loadSession(),
    tab: 'overview',
    search: '',
    page: 1,
    catalogMode: 'local',
    categoryMap: {}
  };

  const $ = (id) => document.getElementById(id);
  const store = () => window.BTechStore;
  const esc = (s) => store().escapeHtml(String(s == null ? '' : s));
  const cash = (n) => store().formatPrice(Number(n) || 0);
  const toast = (title, msg) => store().showToast(title, msg);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refreshOrders() {
    if (admin.session && admin.tab === 'orders' && store().getOrders) renderPanel();
  }

  function renderPanel() {
    if (!admin.session) return;
    if (admin.tab === 'overview') renderOverview();
    else if (admin.tab === 'products') renderProducts();
    else renderOrders();
  }

  function renderOverview() {
    const items = store().getCatalog();
    const orders = store().getOrders ? store().getOrders() : [];
    const totalSales = orders.reduce((s, o) => s + Number(o.total || 0), 0);
    const lowStock = items.filter(p => Number(p.stock) <= 5).length;
    $('admin-panel-content').innerHTML = `
      <div class="admin-stats">
        <div class="admin-stat"><span>Products</span><strong>${items.length}</strong></div>
        <div class="admin-stat"><span>Orders (this browser)</span><strong>${orders.length}</strong></div>
        <div class="admin-stat"><span>Sales recorded</span><strong>${cash(totalSales)}</strong></div>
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
                  <td><span class="admin-stock ${Number(p.stock) <= 5 ? 'low' : ''}">${Number(p.stock != null ? p.stock : (p.inStock === false ? 0 : 10))}</span></td>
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
    $('ap-stock').value = item ? (item.stock != null ? item.stock : (item.inStock === false ? 0 : 10)) : 10;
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
    const payload = new FormData();
    payload.append('file', file);
    payload.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    payload.append('folder', 'btech/products');
    const res = await withTimeout(fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
      method: 'POST', body: payload
    }), 15000);
    const data = await res.json();
    if (!res.ok || !data.secure_url) throw new Error(data.error && data.error.message || 'Photo upload failed. You can paste an image URL instead.');
    return data.secure_url;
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
      let image = url || (id ? (store().getCatalog().find(p => String(p.id) === String(id)) || {}).image : '') || FALLBACK_IMAGE;
      if (file) image = await uploadImage(file) || image;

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
    $('admin-open-btn').addEventListener('click', openAdminEntry);
    $('mobile-admin-btn').addEventListener('click', () => {
      document.getElementById('mobile-menu').classList.remove('open');
      document.getElementById('mobile-menu').setAttribute('aria-hidden', 'true');
      openAdminEntry();
    });
    $('footer-admin-btn').addEventListener('click', openAdminEntry);
    $('admin-view-shop').addEventListener('click', () => store().showView('home'));
    $('admin-logout').addEventListener('click', logout);
    $('admin-login-close').addEventListener('click', closeLogin);
    $('admin-login-overlay').addEventListener('click', closeLogin);
    $('admin-login-form').addEventListener('submit', submitLogin);
    $('admin-product-close').addEventListener('click', closeProductEditor);
    $('admin-product-cancel').addEventListener('click', closeProductEditor);
    $('admin-product-overlay').addEventListener('click', closeProductEditor);
    $('admin-product-form').addEventListener('submit', saveProduct);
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
        if ($('admin-product-modal').classList.contains('open')) closeProductEditor();
        else if ($('admin-login-modal').classList.contains('open')) closeLogin();
      }
    });
  }

  window.BTechAdmin = { init, openLogin: openAdminEntry, refreshOrders };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
