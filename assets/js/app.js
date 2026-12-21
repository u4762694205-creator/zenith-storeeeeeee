/* ==========================================================================
   L'OMBRE — APPLICATION PUBLIQUE
   Rendu dynamique : thème, produits, avis, statistiques, i18n, modales, auth.
   ========================================================================== */

document.documentElement.classList.add('js');

const AppState = {
  products: [],
  reviews: [],
  settings: null,
  filter: 'all',
  query: '',
  customerSession: null,
  ownerSession: null,
  authMode: 'login',
  quickViewId: null,
  legalKind: null,
  lastFocus: null,
  statsAnimated: false
};

const PUBLIC_MODALS = ['authModal', 'accountModal', 'quickView', 'legalModal'];

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function locale() { return I18n.current === 'en' ? 'en-GB' : 'fr-FR'; }

function formatPrice(value) {
  const n = Number(value) || 0;
  try { return new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR' }).format(n); }
  catch (_) { return n.toFixed(2).replace('.', ',') + ' €'; }
}

function formatDecimal(value, decimals) {
  const n = Number(value) || 0;
  try { return new Intl.NumberFormat(locale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n); }
  catch (_) { return n.toFixed(decimals).replace('.', ','); }
}

function formatStat(value, decimals, suffix) {
  const n = Number(value) || 0;
  let str;
  try {
    str = new Intl.NumberFormat(locale(), { minimumFractionDigits: decimals || 0, maximumFractionDigits: decimals || 0 }).format(n);
  } catch (_) { str = String(Math.round(n)); }
  return str + (suffix || '');
}

function formatMonthYear(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return '';
  try { return new Intl.DateTimeFormat(locale(), { month: 'short', year: 'numeric' }).format(d); }
  catch (_) { return ''; }
}

function formatDateLong(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return '—';
  try { return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(d); }
  catch (_) { return d.toLocaleDateString(); }
}

function isValidLink(url) {
  try {
    const u = new URL(String(url || ''));
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch (_) { return false; }
}

function catLabel(cat) {
  const key = 'cat_' + cat;
  const label = I18n.t(key);
  return label === key ? String(cat || '') : label;
}

function cssCategory(cat) {
  return Store.CATEGORIES.indexOf(cat) !== -1 ? cat : 'software';
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

let toastTimer = null;
function toast(message, type) {
  const el = $('#toast');
  if (!el) return;
  const msg = $('#toastMsg');
  if (msg) msg.textContent = String(message || '');
  el.classList.remove('error', 'info', 'success');
  if (type === 'error') el.classList.add('error');
  else if (type === 'info') el.classList.add('info');
  else el.classList.add('success');
  const use = el.querySelector('use');
  if (use) use.setAttribute('href', type === 'error' ? '#i-alert' : type === 'info' ? '#i-info' : '#i-check-circle');
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}

/* ------------------------------------------------------------------ */
/* Thème                                                               */
/* ------------------------------------------------------------------ */

function applyTheme(theme) {
  const root = document.documentElement;
  const t = Object.assign({}, Store.DEFAULT_THEME, theme || {});
  const hex = v => /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : null;
  root.style.setProperty('--violet', hex(t.violet) || Store.DEFAULT_THEME.violet);
  root.style.setProperty('--pink', hex(t.pink) || Store.DEFAULT_THEME.pink);
  root.style.setProperty('--amber', hex(t.amber) || Store.DEFAULT_THEME.amber);
  root.style.setProperty('--bg', hex(t.bg) || Store.DEFAULT_THEME.bg);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', hex(t.bg) || Store.DEFAULT_THEME.bg);
}

/* ------------------------------------------------------------------ */
/* Modales publiques                                                   */
/* ------------------------------------------------------------------ */

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  AppState.lastFocus = document.activeElement;
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  setTimeout(() => {
    const target = el.querySelector('input:not([type="hidden"]):not([type="file"]), select, textarea, button:not([disabled])');
    if (target) { try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); } }
  }, 90);
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  const anyOpen = PUBLIC_MODALS.some(m => {
    const node = document.getElementById(m);
    return node && node.classList.contains('open');
  });
  if (!anyOpen) document.body.classList.remove('modal-open');
  const prev = AppState.lastFocus;
  if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
    try { prev.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
  }
  AppState.lastFocus = null;
  if (id === 'quickView') AppState.quickViewId = null;
}

/* ------------------------------------------------------------------ */
/* Paramètres du site                                                  */
/* ------------------------------------------------------------------ */

function renderLogoName(name) {
  const words = String(name || "L'Ombre").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "L'<span>Ombre</span>";
  if (words.length === 1) {
    // « L'Ombre » : on garde l'article en blanc et on dore « Ombre » en dégradé.
    const m = words[0].match(/^(L['\u2019])(.+)$/i);
    if (m) return esc(m[1]) + '<span>' + esc(m[2]) + '</span>';
    return '<span>' + esc(words[0]) + '</span>';
  }
  return esc(words[0]) + '<span>' + esc(words.slice(1).join(' ')) + '</span>';
}

function setStatTarget(selector, value, decimals, suffix) {
  const el = $(selector);
  if (!el) return;
  const num = Number(value);
  const safe = isFinite(num) ? num : 0;
  el.dataset.target = String(safe);
  el.dataset.decimals = String(decimals || 0);
  el.dataset.suffix = suffix || '';
  el.textContent = AppState.statsAnimated ? formatStat(safe, decimals, suffix) : formatStat(0, decimals, suffix);
}

function refreshStatsText() {
  $$('.stat-number').forEach(el => {
    const target = Number(el.dataset.target) || 0;
    const decimals = Number(el.dataset.decimals) || 0;
    el.textContent = formatStat(AppState.statsAnimated ? target : 0, decimals, el.dataset.suffix || '');
  });
}

function applySettings() {
  const s = Object.assign({}, Store.getDefaults().settings, AppState.settings || {});
  s.theme = Object.assign({}, Store.DEFAULT_THEME, (AppState.settings && AppState.settings.theme) || {});
  applyTheme(s.theme);

  const logoHtml = renderLogoName(s.siteName);
  const logoText = $('#logoText'); if (logoText) logoText.innerHTML = logoHtml;
  const logoFooter = $('#logoTextFooter'); if (logoFooter) logoFooter.innerHTML = logoHtml;
  const footerName = $('#footerSiteName'); if (footerName) footerName.textContent = s.siteName;
  const crumb = $('#adminCrumbSite'); if (crumb) crumb.textContent = s.siteName;
  const heroBrand = $('#heroBrand'); if (heroBrand) heroBrand.textContent = s.siteName;

  // Textes du hero : s'ils n'ont pas été personnalisés dans l'admin, on affiche
  // la version traduite de la langue active. Sinon on respecte la saisie admin.
  const defaults = Store.getDefaults().settings;
  let eyebrowText = s.heroEyebrow || '';
  let subtitleText = s.heroSubtitle || '';
  if (eyebrowText && eyebrowText === defaults.heroEyebrow) eyebrowText = I18n.t('hero_eyebrow');
  if (subtitleText && subtitleText === defaults.heroSubtitle) subtitleText = I18n.t('hero_subtitle');

  const eyebrow = $('#heroEyebrow');
  if (eyebrow) {
    eyebrow.textContent = eyebrowText;
    const wrap = eyebrow.closest('.hero-eyebrow');
    if (wrap) wrap.hidden = !eyebrowText;
  }
  const subtitle = $('#heroSubtitle');
  if (subtitle) {
    subtitle.textContent = subtitleText;
    subtitle.hidden = !subtitleText;
  }

  document.title = s.siteName + ' — ' + (I18n.current === 'en' ? 'Premium accounts & digital services' : 'Comptes premium & services numériques');

  const valid = isValidLink(s.discordLink);
  $$('.discord-link').forEach(a => {
    if (valid) {
      a.setAttribute('href', s.discordLink);
      a.removeAttribute('data-invalid');
    } else {
      a.setAttribute('href', '#');
      a.setAttribute('data-invalid', '1');
    }
  });

  setStatTarget('#statSold', s.statSold, 0, '');
  setStatTarget('#statClients', s.statClients, 0, '');
  setStatTarget('#statDelivery', s.statDelivery, 0, 'h');
  setStatTarget('#statUptime', s.statUptime, 1, '%');
}

/* ------------------------------------------------------------------ */
/* Rendu : produits                                                    */
/* ------------------------------------------------------------------ */

function productCardHtml(p, index, discordHref, invalidAttr) {
  const inStock = p.inStock !== false;
  const cat = cssCategory(p.category);
  const cover = p.image
    ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy">'
    : Icons.svg(p.icon || 'box', 'ic cover-ic');
  let badges = '';
  if (p.badge === 'new') badges += '<span class="badge badge-new">' + esc(I18n.t('badge_new')) + '</span>';
  if (p.badge === 'promo') badges += '<span class="badge badge-promo">' + esc(I18n.t('badge_promo')) + '</span>';
  const stock = '<span class="stock-pill ' + (inStock ? 'in' : 'out') + '"><i></i>' + esc(I18n.t(inStock ? 'stock_in' : 'stock_out')) + '</span>';
  const action = inStock
    ? '<a href="' + esc(discordHref) + '"' + invalidAttr + ' class="btn btn-primary discord-link" target="_blank" rel="noopener noreferrer">' + Icons.svg('discord', 'ic ic-brand') + '<span>' + esc(I18n.t('product_order_short')) + '</span></a>'
    : '<span class="btn btn-ghost" aria-disabled="true">' + Icons.svg('clock', 'ic') + '<span>' + esc(I18n.t('product_unavailable')) + '</span></span>';
  return '<article class="product-card' + (inStock ? '' : ' out-of-stock') + '" style="animation-delay:' + (Math.min(index, 8) * 45) + 'ms">'
    + '<div class="product-media cover--' + cat + '" data-quick="' + esc(p.id) + '" role="button" tabindex="0" aria-label="' + esc(I18n.t('product_view') + ' : ' + p.name) + '">'
    + cover
    + '<div class="product-badges">' + badges + '</div>'
    + stock
    + '<div class="product-media-overlay">' + Icons.svg('eye', 'ic') + '<span>' + esc(I18n.t('product_view')) + '</span></div>'
    + '</div>'
    + '<div class="product-body">'
    + '<span class="product-cat">' + esc(catLabel(p.category)) + '</span>'
    + '<h3 class="product-name">' + esc(p.name) + '</h3>'
    + '<p class="product-desc">' + esc(p.description) + '</p>'
    + '<div class="product-foot">'
    + '<span class="product-price">' + esc(formatPrice(p.price)) + '</span>'
    + action
    + '</div></div></article>';
}

function renderProducts() {
  const grid = $('#productsGrid');
  if (!grid) return;
  const products = AppState.products || [];
  const counts = { all: products.length, streaming: 0, vpn: 0, software: 0, accounts: 0 };
  products.forEach(p => { if (counts[p.category] != null) counts[p.category]++; });
  $$('#filters .chip-count').forEach(el => { el.textContent = String(counts[el.dataset.count] || 0); });

  const q = AppState.query;
  const cat = AppState.filter;
  const list = products.filter(p => {
    if (cat !== 'all' && p.category !== cat) return false;
    if (!q) return true;
    return (p.name + ' ' + p.description + ' ' + catLabel(p.category)).toLowerCase().indexOf(q) !== -1;
  });

  const valid = isValidLink(AppState.settings && AppState.settings.discordLink);
  const href = valid ? AppState.settings.discordLink : '#';
  const invalidAttr = valid ? '' : ' data-invalid="1"';
  grid.innerHTML = list.map((p, i) => productCardHtml(p, i, href, invalidAttr)).join('');
  grid.hidden = list.length === 0;

  const noRes = $('#noResults');
  if (noRes) {
    noRes.hidden = list.length > 0;
    const reset = $('#resetFilters');
    if (reset) reset.hidden = !(cat !== 'all' || q);
  }
}

function renderFeatured() {
  const el = $('#heroFeatured');
  if (!el) return;
  const list = AppState.products || [];
  if (!list.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const p = list.find(x => x.inStock !== false && (x.badge === 'new' || x.badge === 'promo'))
    || list.find(x => x.inStock !== false) || list[0];
  const inStock = p.inStock !== false;
  const cat = cssCategory(p.category);
  let badge = '';
  if (p.badge === 'new') badge = '<div class="hv-badge"><span class="badge badge-new">' + esc(I18n.t('badge_new')) + '</span></div>';
  else if (p.badge === 'promo') badge = '<div class="hv-badge"><span class="badge badge-promo">' + esc(I18n.t('badge_promo')) + '</span></div>';
  el.dataset.quick = String(p.id);
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', I18n.t('product_view') + ' : ' + p.name);
  el.innerHTML = '<div class="hv-media cover--' + cat + '">'
    + (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy">' : Icons.svg(p.icon || 'box', 'ic'))
    + badge
    + '</div>'
    + '<div class="hv-body">'
    + '<span class="hv-cat">' + esc(catLabel(p.category)) + '</span>'
    + '<strong class="hv-name">' + esc(p.name) + '</strong>'
    + '<div class="hv-row">'
    + '<span class="hv-price">' + esc(formatPrice(p.price)) + '</span>'
    + '<span class="hv-stock' + (inStock ? '' : ' out') + '"><i></i>' + esc(I18n.t(inStock ? 'stock_in' : 'stock_out')) + '</span>'
    + '</div></div>';
}

/* ------------------------------------------------------------------ */
/* Rendu : avis                                                        */
/* ------------------------------------------------------------------ */

function reviewCardHtml(r) {
  const author = String(r.author || '');
  const initial = (Array.from(author.trim())[0] || '?').toUpperCase();
  const rating = Math.min(5, Math.max(1, Number(r.rating) || 5));
  let stars = '';
  for (let i = 1; i <= 5; i++) stars += '<svg class="ic ic-star' + (i <= rating ? '' : ' off') + '" aria-hidden="true"><use href="#i-star"/></svg>';
  const date = formatMonthYear(r.createdAt);
  return '<article class="review-card">'
    + Icons.svg('quote', 'ic review-quote')
    + '<div class="review-top">'
    + '<span class="review-avatar" aria-hidden="true">' + esc(initial) + '</span>'
    + '<div class="review-who"><strong>' + esc(author) + '</strong><span>' + esc(r.role || I18n.t('review_verified')) + '</span></div>'
    + '</div>'
    + '<div class="stars" aria-label="' + rating + '/5">' + stars + '</div>'
    + '<p class="review-text">' + esc(r.text) + '</p>'
    + '<div class="review-foot">' + Icons.svg('check-circle', 'ic') + '<span>' + esc(I18n.t('review_verified')) + '</span>'
    + (date ? '<span class="dot">·</span><span>' + esc(date) + '</span>' : '')
    + '</div></article>';
}

function renderReviews() {
  const grid = $('#reviewsGrid'), empty = $('#reviewsEmpty'), summary = $('#reviewsSummary');
  if (!grid) return;
  const published = (AppState.reviews || []).filter(r => r.published !== false);
  const has = published.length > 0;
  const avg = has ? published.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / published.length : 0;
  const full = Math.round(avg);
  let starHtml = '';
  for (let i = 1; i <= 5; i++) starHtml += '<svg class="ic ic-star' + (i <= full ? '' : ' off') + '" aria-hidden="true"><use href="#i-star"/></svg>';

  if (empty) empty.hidden = has;
  if (summary) {
    summary.hidden = !has;
    if (has) {
      summary.innerHTML = '<span class="rs-score">' + esc(formatDecimal(Math.round(avg * 10) / 10, 1)) + '</span>'
        + '<span class="rs-stars" aria-hidden="true">' + starHtml + '</span>'
        + '<span class="rs-text">' + esc(I18n.t('reviews_based_on', { count: published.length })) + '</span>';
    }
  }

  // Carte flottante du hero : reflète la vraie note moyenne des avis publiés.
  const floatStars = $('#heroFloatStars');
  if (floatStars) floatStars.innerHTML = has ? starHtml : '';
  const floatRating = $('#heroFloatRating');
  if (floatRating) {
    if (has) {
      const score = formatDecimal(Math.round(avg * 10) / 10, 1);
      floatRating.textContent = I18n.current === 'en' ? ('Average rating ' + score + '/5') : ('Note moyenne ' + score + '/5');
    } else {
      floatRating.textContent = I18n.t('hero_float_2_title');
    }
  }
  grid.innerHTML = has ? published.map(reviewCardHtml).join('') : '';
  grid.hidden = !has;
}

/* ------------------------------------------------------------------ */
/* Aperçu produit (quick view)                                         */
/* ------------------------------------------------------------------ */

function fillQuickView(p) {
  const inStock = p.inStock !== false;
  const cat = cssCategory(p.category);
  const media = $('#qvMedia');
  if (media) {
    media.className = 'qv-media cover--' + cat;
    media.innerHTML = p.image
      ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '">'
      : Icons.svg(p.icon || 'box', 'ic cover-ic');
  }
  const tags = [];
  if (p.badge === 'new') tags.push('<span class="badge badge-new">' + esc(I18n.t('badge_new')) + '</span>');
  if (p.badge === 'promo') tags.push('<span class="badge badge-promo">' + esc(I18n.t('badge_promo')) + '</span>');
  tags.push('<span class="badge badge-cat">' + esc(catLabel(p.category)) + '</span>');
  const tagsEl = $('#qvTags'); if (tagsEl) tagsEl.innerHTML = tags.join('');
  const nameEl = $('#qvName'); if (nameEl) nameEl.textContent = p.name;
  const descEl = $('#qvDesc'); if (descEl) { descEl.className = 'qv-desc'; descEl.textContent = p.description; }
  const priceEl = $('#qvPrice'); if (priceEl) priceEl.textContent = formatPrice(p.price);
  const stockEl = $('#qvStock');
  if (stockEl) stockEl.innerHTML = '<span class="stock-pill ' + (inStock ? 'in' : 'out') + '"><i></i>' + esc(I18n.t(inStock ? 'stock_in' : 'stock_out')) + '</span>';
  const orderBtn = $('#qvOrder');
  const orderText = $('#qvOrderText');
  if (orderText) orderText.textContent = I18n.t(inStock ? 'product_order' : 'product_unavailable');
  if (orderBtn) {
    if (inStock) orderBtn.removeAttribute('aria-disabled');
    else orderBtn.setAttribute('aria-disabled', 'true');
  }
}

function openQuickView(id) {
  const p = (AppState.products || []).find(x => String(x.id) === String(id));
  if (!p) return;
  AppState.quickViewId = p.id;
  fillQuickView(p);
  openModal('quickView');
}

/* ------------------------------------------------------------------ */
/* Authentification client                                             */
/* ------------------------------------------------------------------ */

function authErrorText(err) {
  const map = {
    fields_required: 'auth_fields_required',
    invalid_email: 'auth_invalid_email',
    password_short: 'auth_password_short',
    account_exists: 'auth_account_exists',
    bad_credentials: 'auth_bad_credentials'
  };
  if (err && err.code && map[err.code]) return I18n.t(map[err.code]);
  return (err && err.message) ? err.message : 'Erreur inconnue.';
}

function showAuthMessage(kind, text) {
  const err = $('#authError'), ok = $('#authSuccess');
  if (err) err.hidden = true;
  if (ok) ok.hidden = true;
  if (!text) return;
  if (kind === 'error' && err) { err.textContent = text; err.hidden = false; }
  else if (kind === 'success' && ok) { ok.textContent = text; ok.hidden = false; }
}

function renderAuth() {
  const signup = AppState.authMode === 'signup';
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  set('#authTitle', I18n.t(signup ? 'auth_signup_title' : 'auth_login_title'));
  set('#authSubtitle', I18n.t(signup ? 'auth_signup_subtitle' : 'auth_login_subtitle'));
  set('#authSubmit', I18n.t(signup ? 'auth_submit_signup' : 'auth_submit_login'));
  set('#authSwitchText', I18n.t(signup ? 'auth_switch_to_login' : 'auth_switch_to_signup'));
  set('#authSwitchBtn', I18n.t(signup ? 'auth_switch_to_login_btn' : 'auth_switch_to_signup_btn'));
  const pwd = $('#authPassword');
  if (pwd) pwd.setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
  const note = $('#authNote');
  if (note) note.hidden = Store.isCloud;
}

function refreshAuthUI() {
  const owner = !!AppState.ownerSession;
  const logged = !!(AppState.customerSession || owner);
  $$('[data-role="auth-label"]').forEach(el => { el.textContent = I18n.t(logged ? 'nav_account' : 'nav_login'); });
  // Le bouton Admin n'existe dans l'interface que lorsque le propriétaire est connecté.
  $$('[data-role="admin-access"]').forEach(el => { el.hidden = !owner; });
}

function isOwnerLoginEmail(email) {
  const cfg = window.LOMBRE_CONFIG || {};
  const owner = String(cfg.ownerEmail || (cfg.demoAdmin && cfg.demoAdmin.email) || '').trim().toLowerCase();
  return !!owner && String(email || '').trim().toLowerCase() === owner;
}

function openAuth(mode) {
  if (AppState.customerSession || AppState.ownerSession) { openAccount(); return; }
  AppState.authMode = mode === 'signup' ? 'signup' : 'login';
  renderAuth();
  showAuthMessage(null, null);
  openModal('authModal');
}

function openAccount() {
  const owner = !!AppState.ownerSession;
  const session = AppState.customerSession || AppState.ownerSession;
  if (!session) { openAuth('login'); return; }
  const initial = (Array.from(String(session.email || 'L').trim())[0] || 'L').toUpperCase();
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  set('#accountInitial', initial);
  set('#accountEmail', session.email || '—');
  set('#accountSince', session.createdAt ? formatDateLong(session.createdAt) : '—');
  const role = $('#accountRole'); if (role) role.hidden = !owner;
  const sinceRow = $('#accountSinceRow'); if (sinceRow) sinceRow.hidden = owner;
  const adminBtn = $('#accountAdminBtn'); if (adminBtn) adminBtn.hidden = !owner;
  const contBtn = $('#accountContinue');
  if (contBtn) {
    contBtn.classList.toggle('btn-primary', !owner);
    contBtn.classList.toggle('btn-ghost', owner);
  }
  openModal('accountModal');
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const email = ($('#authEmail') && $('#authEmail').value || '').trim();
  const password = ($('#authPassword') && $('#authPassword').value) || '';
  const signup = AppState.authMode === 'signup';
  if (!email || !password) { showAuthMessage('error', I18n.t('auth_fields_required')); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { showAuthMessage('error', I18n.t('auth_invalid_email')); return; }
  if (signup && password.length < 6) { showAuthMessage('error', I18n.t('auth_password_short')); return; }
  if (signup && isOwnerLoginEmail(email)) { showAuthMessage('error', I18n.t('auth_admin_email_reserved')); return; }
  const btn = $('#authSubmit');
  if (btn) { btn.disabled = true; btn.textContent = '…'; }
  showAuthMessage(null, null);
  try {
    let session = null;
    let owner = false;
    if (signup) {
      session = await Store.customerSignUp(email, password);
    } else if (isOwnerLoginEmail(email)) {
      // Connexion du propriétaire : le bouton Admin apparaît une fois connecté.
      session = await Store.adminLogin(email, password);
      owner = true;
    } else {
      try {
        session = await Store.customerSignIn(email, password);
      } catch (err) {
        // En production, un compte staff Supabase (autre e-mail) peut aussi passer par ici.
        if (!Store.isCloud || !err || err.code !== 'bad_credentials') throw err;
        const adminSession = await Store.adminLogin(email, password).catch(() => null);
        if (!adminSession) throw err;
        session = adminSession;
        owner = true;
      }
      // En production, le compte client et le compte staff partagent la session Supabase :
      // on vérifie donc si l'utilisateur connecté figure dans staff_members.
      if (Store.isCloud && !owner && session) {
        const staffSession = await Store.getAdminSession().catch(() => null);
        if (staffSession && staffSession.email) { session = staffSession; owner = true; }
      }
    }
    if (session && session.needsConfirmation) {
      showAuthMessage('success', I18n.t('auth_confirm_email'));
      return;
    }
    if (owner) {
      // En local, client et admin ont des sessions distinctes : on ferme la session client.
      // En cloud, la session Supabase est partagée : il ne faut surtout pas la fermer ici.
      if (!Store.isCloud && AppState.customerSession) {
        try { await Store.customerSignOut(); } catch (_) { /* ignore */ }
      }
      AppState.customerSession = null;
      AppState.ownerSession = await Store.getAdminSession() || session;
    } else {
      if (!Store.isCloud && AppState.ownerSession) {
        try { await Store.adminLogout(); } catch (_) { /* ignore */ }
      }
      AppState.ownerSession = null;
      AppState.customerSession = session || await Store.getCustomerSession();
    }
    refreshAuthUI();
    closeModal('authModal');
    const form = $('#authForm'); if (form) form.reset();
    toast(I18n.t(owner ? 'auth_admin_logged_in' : (signup ? 'auth_account_created' : 'auth_logged_in')), 'success');
  } catch (err) {
    showAuthMessage('error', authErrorText(err));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = I18n.t(AppState.authMode === 'signup' ? 'auth_submit_signup' : 'auth_submit_login'); }
  }
}

/* ------------------------------------------------------------------ */
/* Documents légaux                                                    */
/* ------------------------------------------------------------------ */

function fillLegal() {
  const kind = AppState.legalKind === 'privacy' ? 'privacy' : 'terms';
  const title = $('#legalTitle'); if (title) title.textContent = I18n.t('legal_' + kind + '_title');
  const body = $('#legalBody');
  if (!body) return;
  body.innerHTML = '';
  for (let i = 1; i <= 3; i++) {
    const p = document.createElement('p');
    p.textContent = I18n.t('legal_' + kind + '_p' + i);
    body.appendChild(p);
  }
}

function openLegal(kind) {
  AppState.legalKind = kind === 'privacy' ? 'privacy' : 'terms';
  fillLegal();
  openModal('legalModal');
}

/* ------------------------------------------------------------------ */
/* Langue                                                              */
/* ------------------------------------------------------------------ */

function renderLangMenus() {
  const current = I18n.current;
  const html = LANGS.map(l =>
    '<button type="button" class="lang-option' + (l.code === current ? ' active' : '') + '" role="option" aria-selected="' + (l.code === current) + '" data-lang="' + l.code + '">'
    + '<span class="flag" aria-hidden="true">' + l.flag + '</span><span>' + esc(l.name) + '</span></button>'
  ).join('');
  const menu = $('#langMenu'); if (menu) menu.innerHTML = html;
  const mobile = $('#mobileLang'); if (mobile) mobile.innerHTML = html;
  const cur = LANGS.find(l => l.code === current) || LANGS[0];
  const label = $('#langCurrent'); if (label) label.textContent = cur.label;
}

function closeLangMenu() {
  const btn = $('#langToggle'), menu = $('#langMenu');
  if (menu) menu.classList.remove('open');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function setLang(code) {
  closeLangMenu();
  if (!translations[code] || code === I18n.current) return;
  I18n.set(code);
}

/* ------------------------------------------------------------------ */
/* Menu mobile / navigation                                            */
/* ------------------------------------------------------------------ */

function setMobileMenu(open) {
  const burger = $('#burger'), menu = $('#mobileMenu');
  if (!burger || !menu) return;
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  menu.classList.toggle('open', open);
  menu.setAttribute('aria-hidden', open ? 'false' : 'true');
  menu.style.visibility = open ? 'visible' : '';
  document.body.classList.toggle('modal-open', open);
}

/* ------------------------------------------------------------------ */
/* Statistiques animées                                                */
/* ------------------------------------------------------------------ */

function animateStats() {
  const els = $$('.stat-number');
  if (!els.length) { AppState.statsAnimated = true; return; }
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { AppState.statsAnimated = true; refreshStatsText(); return; }
  const duration = 1500;
  const start = performance.now();
  const tick = now => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    els.forEach(el => {
      const target = Number(el.dataset.target) || 0;
      const decimals = Number(el.dataset.decimals) || 0;
      el.textContent = formatStat(target * eased, decimals, el.dataset.suffix || '');
    });
    if (p < 1) requestAnimationFrame(tick);
    else { AppState.statsAnimated = true; refreshStatsText(); }
  };
  requestAnimationFrame(tick);
}

function initStatsObserver() {
  const bar = $('.stats-bar');
  if (!bar) return;
  if (!('IntersectionObserver' in window)) { AppState.statsAnimated = true; refreshStatsText(); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { io.disconnect(); animateStats(); }
    });
  }, { threshold: 0.25 });
  io.observe(bar);
}

/* ------------------------------------------------------------------ */
/* Reveal au défilement                                                */
/* ------------------------------------------------------------------ */

function initReveal() {
  const items = $$('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('visible')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
  items.forEach(el => io.observe(el));
}

/* ------------------------------------------------------------------ */
/* Données                                                             */
/* ------------------------------------------------------------------ */

async function loadData() {
  const results = await Promise.all([Store.getProducts(), Store.getReviews(), Store.getSettings()]);
  AppState.products = Array.isArray(results[0]) ? results[0] : [];
  AppState.reviews = Array.isArray(results[1]) ? results[1] : [];
  AppState.settings = results[2] || Store.getDefaults().settings;
}

async function refreshData() {
  await loadData();
  applySettings();
  renderFeatured();
  renderProducts();
  renderReviews();
}

let refreshTimer = null;
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refreshData().catch(err => console.error('[L\'Ombre] Rafraîchissement :', err));
  }, 50);
}

/* ------------------------------------------------------------------ */
/* Écouteurs statiques                                                 */
/* ------------------------------------------------------------------ */

function setupStaticUI() {
  // Navbar au défilement + bouton retour en haut
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || window.pageYOffset || 0;
      const nav = $('#navbar'); if (nav) nav.classList.toggle('scrolled', y > 12);
      const top = $('#backToTop'); if (top) top.classList.toggle('visible', y > 520);
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const backTop = $('#backToTop');
  if (backTop) backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Menu mobile
  const burger = $('#burger');
  if (burger) burger.addEventListener('click', () => setMobileMenu(!burger.classList.contains('open')));
  $$('#mobileMenu a, #mobileMenu .mobile-link').forEach(a => a.addEventListener('click', () => setMobileMenu(false)));

  // Lien actif dans la navigation
  if ('IntersectionObserver' in window) {
    const links = $$('.nav-links .nav-link');
    const map = {};
    links.forEach(a => { const id = (a.getAttribute('href') || '').replace('#', ''); if (id) map[id] = a; });
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && map[entry.target.id]) {
          links.forEach(a => a.classList.toggle('active', a === map[entry.target.id]));
        }
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    ['hero', 'produits', 'avis', 'faq'].forEach(id => { const section = document.getElementById(id); if (section) spy.observe(section); });
  }

  // FAQ (accordéon : un seul volet ouvert)
  $$('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const willOpen = !item.classList.contains('open');
      $$('.faq-item').forEach(other => {
        other.classList.remove('open');
        const q = other.querySelector('.faq-question');
        if (q) q.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Filtres produits
  $$('#filters .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      AppState.filter = btn.dataset.filter || 'all';
      $$('#filters .filter-btn').forEach(b => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderProducts();
    });
  });
  const search = $('#searchInput');
  if (search) search.addEventListener('input', () => { AppState.query = search.value.trim().toLowerCase(); renderProducts(); });
  const reset = $('#resetFilters');
  if (reset) reset.addEventListener('click', () => {
    AppState.filter = 'all';
    AppState.query = '';
    if (search) search.value = '';
    $$('#filters .filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
    renderProducts();
  });

  // Aperçu produit depuis la grille
  const grid = $('#productsGrid');
  if (grid) {
    grid.addEventListener('click', e => {
      const media = e.target.closest('[data-quick]');
      if (media && !e.target.closest('a')) openQuickView(media.getAttribute('data-quick'));
    });
    grid.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const media = e.target.closest('[data-quick]');
      if (media) { e.preventDefault(); openQuickView(media.getAttribute('data-quick')); }
    });
  }
  const featured = $('#heroFeatured');
  if (featured) {
    featured.addEventListener('click', () => { if (featured.dataset.quick) openQuickView(featured.dataset.quick); });
    featured.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (featured.dataset.quick) openQuickView(featured.dataset.quick); }
    });
  }

  // Langue
  const langToggle = $('#langToggle'), langMenu = $('#langMenu');
  if (langToggle && langMenu) {
    langToggle.addEventListener('click', e => {
      e.stopPropagation();
      const open = !langMenu.classList.contains('open');
      langMenu.classList.toggle('open', open);
      langToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  document.addEventListener('click', e => {
    if (e.target.closest('#lang')) return;
    closeLangMenu();
  });
  document.addEventListener('click', e => {
    const opt = e.target.closest('[data-lang]');
    if (!opt) return;
    setLang(opt.getAttribute('data-lang'));
    if (opt.closest('#mobileLang')) setMobileMenu(false);
  });

  // Fermeture des modales publiques (fond, croix, boutons data-close)
  document.addEventListener('click', e => {
    const closer = e.target.closest('[data-close]');
    if (!closer) return;
    const id = closer.getAttribute('data-close');
    if (PUBLIC_MODALS.indexOf(id) !== -1) closeModal(id);
  });

  // Liens Discord invalides → message clair au lieu d'un onglet vide
  document.addEventListener('click', e => {
    const link = e.target.closest('a.discord-link');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#' || link.getAttribute('data-invalid') === '1') {
      e.preventDefault();
      toast(I18n.t('link_invalid'), 'error');
    }
  });

  // Clavier : Échap ferme la couche supérieure
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('#quickView') && $('#quickView').classList.contains('open')) { closeModal('quickView'); return; }
    if ($('#legalModal') && $('#legalModal').classList.contains('open')) { closeModal('legalModal'); return; }
    if ($('#accountModal') && $('#accountModal').classList.contains('open')) { closeModal('accountModal'); return; }
    if ($('#authModal') && $('#authModal').classList.contains('open')) { closeModal('authModal'); return; }
    if ($('#mobileMenu') && $('#mobileMenu').classList.contains('open')) { setMobileMenu(false); return; }
    closeLangMenu();
  });
}

function initAuthUI() {
  // Les libellés « Connexion / Mon compte » sont pilotés par l'état de session
  $$('#openAuthBtn .btn-label, #openAuthBtnMobile .btn-label').forEach(el => {
    el.removeAttribute('data-i18n');
    el.setAttribute('data-role', 'auth-label');
  });
  refreshAuthUI();

  const openLogin = () => openAuth('login');
  const isLogged = () => !!(AppState.customerSession || AppState.ownerSession);
  const btn = $('#openAuthBtn'); if (btn) btn.addEventListener('click', () => { if (isLogged()) openAccount(); else openLogin(); });
  const btnMobile = $('#openAuthBtnMobile');
  if (btnMobile) btnMobile.addEventListener('click', () => { setMobileMenu(false); if (isLogged()) openAccount(); else openLogin(); });

  // Accès administrateur : uniquement visible quand le propriétaire est connecté.
  const openAdminPanel = () => {
    if (!AppState.ownerSession) return;
    setMobileMenu(false);
    if (window.Admin && typeof Admin.open === 'function') Admin.open();
  };
  const adminBtn = $('#adminNavBtn'); if (adminBtn) adminBtn.addEventListener('click', openAdminPanel);
  const adminBtnMobile = $('#adminNavBtnMobile'); if (adminBtnMobile) adminBtnMobile.addEventListener('click', openAdminPanel);
  const accountAdminBtn = $('#accountAdminBtn');
  if (accountAdminBtn) accountAdminBtn.addEventListener('click', () => { closeModal('accountModal'); openAdminPanel(); });

  const form = $('#authForm');
  if (form) form.addEventListener('submit', handleAuthSubmit);
  const switchBtn = $('#authSwitchBtn');
  if (switchBtn) switchBtn.addEventListener('click', () => {
    AppState.authMode = AppState.authMode === 'signup' ? 'login' : 'signup';
    renderAuth();
    showAuthMessage(null, null);
  });

  // Afficher / masquer le mot de passe
  const toggle = $('#authTogglePass'), pwd = $('#authPassword');
  if (toggle && pwd) {
    toggle.addEventListener('click', () => {
      const show = pwd.type === 'password';
      pwd.type = show ? 'text' : 'password';
      const use = toggle.querySelector('use');
      if (use) use.setAttribute('href', show ? '#i-eye-off' : '#i-eye');
      toggle.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    });
  }

  // Fournisseurs OAuth
  const google = $('#authGoogle'), discord = $('#authDiscord');
  if (google) google.addEventListener('click', async () => {
    try { await Store.signInWithProvider('google'); }
    catch (err) { toast(err && err.code === 'demo_provider' ? I18n.t('auth_google_soon') : authErrorText(err), err && err.code === 'demo_provider' ? 'info' : 'error'); }
  });
  if (discord) discord.addEventListener('click', async () => {
    try { await Store.signInWithProvider('discord'); }
    catch (err) { toast(err && err.code === 'demo_provider' ? I18n.t('auth_discord_soon') : authErrorText(err), err && err.code === 'demo_provider' ? 'info' : 'error'); }
  });

  // Mon compte : déconnexion
  const logout = $('#accountLogout');
  if (logout) logout.addEventListener('click', async () => {
    try {
      if (AppState.customerSession) await Store.customerSignOut();
      if (AppState.ownerSession) await Store.adminLogout();
    } catch (err) { console.warn(err); }
    AppState.customerSession = null;
    AppState.ownerSession = null;
    refreshAuthUI();
    closeModal('accountModal');
    toast(I18n.t('auth_logged_out'), 'success');
  });

  // Documents légaux
  $$('[data-legal]').forEach(btnEl => btnEl.addEventListener('click', () => openLegal(btnEl.getAttribute('data-legal'))));

  // Synchronisation de l'état de session
  Store.onAuthChange(session => {
    AppState.customerSession = session || null;
    refreshAuthUI();
  });
  Store.onAdminChange(session => {
    AppState.ownerSession = session || null;
    refreshAuthUI();
  });
  Promise.all([
    Store.getCustomerSession().catch(() => null),
    Store.getAdminSession().catch(() => null)
  ]).then(async ([customer, owner]) => {
    if (owner) {
      // Session propriétaire prioritaire : en local, on ferme la session client restante.
      if (customer && !Store.isCloud) {
        try { await Store.customerSignOut(); } catch (_) { /* ignore */ }
      }
      customer = null;
    }
    AppState.customerSession = customer || null;
    AppState.ownerSession = owner || null;
    refreshAuthUI();
  }).catch(() => {});
}

function wireAdminRouting() {
  window.addEventListener('hashchange', () => {
    if (location.hash === '#admin') {
      if (window.Admin) Admin.open();
    } else if (window.Admin && typeof Admin.isOpen === 'function' && Admin.isOpen()) {
      Admin.close();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

function showStorageError() {
  const overlay = $('#storageError');
  const text = $('#storageErrorText');
  if (text) {
    const detail = Store.cloudError ? ` (${Store.cloudError})` : '';
    text.textContent = "Impossible de se connecter à la base en ligne. La boutique ne fonctionne pas hors ligne et rien n'est enregistré dans ce navigateur. Vérifie ta connexion puis réessaie." + detail;
  }
  if (overlay) overlay.hidden = false;
  document.body.classList.add('storage-error-open');
}

async function initApp() {
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  I18n.init();
  renderLangMenus();
  setupStaticUI();
  initAuthUI();
  wireAdminRouting();

  // Re-rendu dynamique au changement de langue
  document.addEventListener('langchange', () => {
    renderLangMenus();
    applySettings();
    renderFeatured();
    renderProducts();
    renderReviews();
    renderAuth();
    refreshAuthUI();
    if (AppState.quickViewId != null) {
      const p = (AppState.products || []).find(x => String(x.id) === String(AppState.quickViewId));
      if (p) fillQuickView(p);
    }
    if (AppState.legalKind) fillLegal();
    refreshStatsText();
  });

  const retryBtn = $('#storageRetryBtn');
  if (retryBtn) retryBtn.addEventListener('click', () => location.reload());

  try {
    await refreshData();
  } catch (err) {
    console.error('[L\'Ombre] Chargement initial :', err);
    // Base partagée (ou démo) : jamais de produits de démonstration à la place
    // des vraies données. Sans base en ligne, on affiche l'écran d'erreur.
    if (Store.mode !== 'local') {
      AppState.products = [];
      AppState.reviews = [];
      showStorageError();
      return;
    }
    AppState.products = Store.getDefaults().products;
    AppState.reviews = Store.getDefaults().reviews;
    AppState.settings = Store.getDefaults().settings;
    applySettings();
    renderFeatured();
    renderProducts();
    renderReviews();
  }

  Store.onChange(() => scheduleRefresh());
  initReveal();
  initStatsObserver();
}

window.App = { applyTheme, toast, refreshData, openQuickView, state: AppState };
window.OmbreReady = (async () => {
  try {
    await Store.init();
  } catch (err) {
    console.error('[L\'Ombre] Initialisation du stockage :', err);
  }
  await initApp();
})();
