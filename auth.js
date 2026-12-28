/* ============================================================================
   B-TECH ELECTRONICS — Customer Log in / Sign up
   Accounts are stored in this browser (localStorage), so sign in / sign up
   always works without any external service.
   ============================================================================ */
(function () {
  'use strict';

  const SESSION_KEY = 'btech_user';
  const USERS_KEY = 'btech_users';

  const $ = (id) => document.getElementById(id);
  let mode = 'signin';

  const esc = (s) => window.BTechStore.escapeHtml(String(s == null ? '' : s));
  const toast = (t, m) => window.BTechStore.showToast(t, m);

  function currentUser() {
    try {
      const u = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return u && u.email ? u : null;
    } catch { return null; }
  }
  function setUser(u) {
    try {
      if (u) localStorage.setItem(SESSION_KEY, JSON.stringify(u));
      else localStorage.removeItem(SESSION_KEY);
    } catch { /* ignore */ }
    renderFooter();
    // Account-specific bag: merge guest bag on login, restore saved bag on logout.
    if (window.BTechStore && typeof window.BTechStore.handleAuthChange === 'function') {
      window.BTechStore.handleAuthChange();
    }
  }
  function localUsers() {
    try {
      const u = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      return Array.isArray(u) ? u : [];
    } catch { return []; }
  }

  function renderFooter() {
    const el = $('nav-drawer-footer');
    if (!el) return;
    const user = currentUser();
    if (user) {
      const initial = (user.name || user.email || 'U').trim().charAt(0).toUpperCase();
      el.innerHTML = `
        <div class="drawer-user">
          <span class="drawer-avatar">${esc(initial)}</span>
          <span class="drawer-user-info"><strong>${esc(user.name || 'My account')}</strong><small>${esc(user.email)}</small></span>
        </div>
        <button class="btn btn-secondary btn-block" id="drawer-logout" type="button">Log out</button>
      `;
    } else {
      el.innerHTML = `
        <button class="btn btn-primary btn-block" id="drawer-login" type="button">Log in</button>
        <button class="btn btn-secondary btn-block" id="drawer-signup" type="button">Sign up</button>
      `;
    }
  }

  function openAuth(nextMode) {
    mode = nextMode === 'signup' ? 'signup' : 'signin';
    $('auth-error').textContent = '';
    $('auth-form').reset();
    syncMode();
    $('auth-modal').classList.add('open');
    $('auth-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    setTimeout(() => $('auth-email').focus(), 50);
  }
  function closeAuth() {
    $('auth-modal').classList.remove('open');
    $('auth-modal').setAttribute('aria-hidden', 'true');
    if (!$('admin-login-modal').classList.contains('open') &&
        !$('admin-product-modal').classList.contains('open') &&
        !$('nav-drawer').classList.contains('open')) {
      document.body.classList.remove('no-scroll');
    }
  }
  function syncMode() {
    const signup = mode === 'signup';
    $('auth-modal-title').textContent = signup ? 'Create account' : 'Log in';
    $('auth-submit').textContent = signup ? 'Sign up' : 'Log in';
    $('auth-name-field').hidden = !signup;
    $('auth-password').autocomplete = signup ? 'new-password' : 'current-password';
    $('auth-switch').innerHTML = signup
      ? 'Already have an account? <button class="admin-link" id="auth-toggle" type="button">Log in</button>'
      : 'New here? <button class="admin-link" id="auth-toggle" type="button">Sign up</button>';
    $('auth-toggle').addEventListener('click', () => openAuth(signup ? 'signin' : 'signup'));
  }

  async function submitAuth(e) {
    e.preventDefault();
    const email = $('auth-email').value.trim().toLowerCase();
    const password = $('auth-password').value;
    const name = $('auth-name').value.trim();
    const err = $('auth-error');
    const btn = $('auth-submit');
    err.textContent = '';

    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Enter a valid email.'; return; }
    if (password.length < 6) { err.textContent = 'Password needs 6+ characters.'; return; }
    if (mode === 'signup' && !name) { err.textContent = 'Enter your name.'; return; }

    const users = localUsers();
    if (mode === 'signup') {
      if (users.some(u => u.email === email)) {
        err.textContent = 'That email is already registered. Log in instead.';
      } else {
        users.push({ email, password, name });
        try { localStorage.setItem(USERS_KEY, JSON.stringify(users)); } catch {}
        setUser({ email, name });
        closeAuth();
        if (window.BTechStore.closeMobileMenu) window.BTechStore.closeMobileMenu();
        toast('Account ready', 'Welcome to B-Tech, ' + name + '!');
      }
    } else {
      const found = users.find(u => u.email === email && u.password === password);
      if (found) {
        setUser({ email, name: found.name || email.split('@')[0] });
        closeAuth();
        if (window.BTechStore.closeMobileMenu) window.BTechStore.closeMobileMenu();
        toast('Welcome back', 'Your saved bag is ready.');
      } else {
        err.textContent = 'Wrong email or password.';
      }
    }
    btn.disabled = false;
    btn.textContent = mode === 'signup' ? 'Sign up' : 'Log in';
  }

  function logout() {
    setUser(null);
    toast('Logged out', 'Come back soon.');
  }

  function init() {
    if (!window.BTechStore) return;
    renderFooter();
    $('nav-drawer-footer').addEventListener('click', (e) => {
      if (e.target.closest('#drawer-login')) openAuth('signin');
      else if (e.target.closest('#drawer-signup')) openAuth('signup');
      else if (e.target.closest('#drawer-logout')) logout();
    });
    $('auth-close').addEventListener('click', closeAuth);
    $('auth-overlay').addEventListener('click', closeAuth);
    $('auth-form').addEventListener('submit', submitAuth);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('auth-modal').classList.contains('open')) closeAuth();
    });
  }

  window.BTechAuth = { init, openAuth, currentUser };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
