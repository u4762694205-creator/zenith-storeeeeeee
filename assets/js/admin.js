/* ==========================================================================
   L'OMBRE — ADMINISTRATION
   Connexion admin, tableau de bord, produits, avis, apparence, réglages,
   sécurité et données. Fonctionne en mode démo local et en mode Supabase.
   ========================================================================== */

const Admin = (() => {
  'use strict';

  const VIEW_TITLES = {
    overview: "Vue d'ensemble",
    products: 'Produits',
    reviews: 'Avis clients',
    appearance: 'Apparence',
    general: 'Réglages généraux',
    security: 'Sécurité & données'
  };
  const CAT_LABELS = { streaming: 'Streaming', vpn: 'VPN', software: 'Logiciels', accounts: 'Comptes' };
  const CAT_COLORS = { streaming: 'var(--pink)', vpn: '#63a6b3', software: 'var(--violet)', accounts: 'var(--amber)' };
  const THEME_PRESETS = [
    { name: 'Ombre', theme: { violet: '#7fa2c4', pink: '#c3d4e1', amber: '#d2a979', bg: '#070a0f' } },
    { name: 'Givre', theme: { violet: '#7cc0d6', pink: '#c0e4ec', amber: '#d9c08a', bg: '#050b11' } },
    { name: 'Braise', theme: { violet: '#d6905f', pink: '#f0bfa0', amber: '#e6c37c', bg: '#0c0807' } },
    { name: 'Aurore', theme: { violet: '#a98fe0', pink: '#e3a8c6', amber: '#f0c48a', bg: '#0a0812' } }
  ];

  const state = {
    ready: false,
    open: false,
    view: 'overview',
    adminEmail: null,
    products: [],
    reviews: [],
    settings: null,
    productFilter: { q: '', cat: 'all' },
    editingImage: null,
    editingIcon: 'box',
    editingRating: 5,
    saveTimer: null,
    saveStateTimer: null,
    changeTimer: null,
    confirmResolver: null,
    storeUnsubscribe: null
  };

  /* ------------------------------------------------------------------ */
  /* Utilitaires DOM                                                     */
  /* ------------------------------------------------------------------ */

  function el(id) { return document.getElementById(id); }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function money(value) {
    return (Number(value) || 0).toFixed(2).replace('.', ',') + ' €';
  }

  function cssCat(cat) {
    return Store.CATEGORIES.indexOf(cat) !== -1 ? cat : 'software';
  }

  function dateFr(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    try { return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(d); }
    catch (_) { return d.toLocaleDateString(); }
  }

  function isValidHttpUrl(value) {
    try {
      const u = new URL(String(value || ''));
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch (_) { return false; }
  }

  function initialOf(text) {
    return (Array.from(String(text || '?').trim())[0] || '?').toUpperCase();
  }

  function syncBodyLock() {
    const anyOpen = !!document.querySelector('.modal.open, .drawer.open, .admin.open');
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function notify(message, type) {
    if (typeof window.toast === 'function') window.toast(message, type || 'success');
  }

  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(null, args), delay);
    };
  }

  /* ------------------------------------------------------------------ */
  /* Données                                                             */
  /* ------------------------------------------------------------------ */

  async function loadAll() {
    const results = await Promise.all([Store.getProducts(), Store.getReviews(), Store.getSettings()]);
    state.products = Array.isArray(results[0]) ? results[0] : [];
    state.reviews = Array.isArray(results[1]) ? results[1] : [];
    state.settings = results[2] || Store.getDefaults().settings;
    updateCounts();
  }

  function updateCounts() {
    const np = el('navProductsCount'); if (np) np.textContent = String(state.products.length);
    const nr = el('navReviewsCount'); if (nr) nr.textContent = String(state.reviews.length);
  }

  function badgePill(badge) {
    if (badge === 'new') return '<span class="badge badge-new">Nouveau</span>';
    if (badge === 'promo') return '<span class="badge badge-promo">Promo</span>';
    return '<span class="a-muted">—</span>';
  }

  /* ------------------------------------------------------------------ */
  /* Ouverture / fermeture                                               */
  /* ------------------------------------------------------------------ */

  async function open() {
    if (state.open) return;
    state.open = true;
    let session = null;
    try { session = await Store.getAdminSession(); } catch (err) { console.warn(err); }
    if (!session || !session.email) {
      // Accès réservé au propriétaire connecté en haut à droite avec ses identifiants.
      state.open = false;
      state.adminEmail = null;
      if (location.hash === '#admin') {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { location.hash = ''; }
      }
      const msg = (typeof I18n !== 'undefined' && I18n.t) ? I18n.t('admin_login_required') : "Connecte-toi avec ton compte administrateur pour ouvrir le panneau.";
      if (typeof window.toast === 'function') window.toast(msg, 'info');
      return;
    }
    state.adminEmail = session.email;
    await enterPanel();
  }

  function close() {
    resolveConfirm(false);
    closeDrawer('productDrawer');
    closeDrawer('reviewDrawer');
    const panel = el('adminPanel');
    if (panel) { panel.classList.remove('open', 'sidebar-open'); panel.setAttribute('aria-hidden', 'true'); }
    state.open = false;
    syncBodyLock();
    if (location.hash === '#admin') {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { location.hash = ''; }
    }
  }

  function isOpen() { return state.open; }

  async function enterPanel() {
    const panel = el('adminPanel');
    if (panel) { panel.classList.add('open'); panel.classList.remove('sidebar-open'); panel.setAttribute('aria-hidden', 'false'); }
    syncBodyLock();
    if (location.hash !== '#admin') {
      try { history.replaceState(null, '', location.pathname + location.search + '#admin'); } catch (_) { /* ignore */ }
    }
    const email = state.adminEmail || '';
    const emailEl = el('adminUserEmail'); if (emailEl) emailEl.textContent = email;
    const initEl = el('adminUserInitial'); if (initEl) initEl.textContent = initialOf(email);

    // Badge et bandeau de mode
    const badge = el('adminModeBadge'), modeText = el('adminModeText');
    if (badge) {
      badge.classList.toggle('cloud', Store.isCloud);
      badge.title = Store.isCloud
        ? 'Connecté à Supabase : les modifications sont visibles par tous les visiteurs.'
        : 'Mode local : les modifications restent dans ce navigateur.';
    }
    if (modeText) modeText.textContent = Store.isCloud ? 'En ligne · partagé' : 'Local · ce navigateur';
    const modeNote = el('adminModeNote'), modeNoteDetail = el('adminModeNoteDetail');
    if (modeNote) {
      modeNote.hidden = Store.isCloud;
      modeNote.title = Store.cloudError || '';
    }
    if (modeNoteDetail && !Store.isCloud) {
      modeNoteDetail.textContent = Store.cloudError
        ? 'Supabase est configuré mais la base n’est pas encore prête. Exécute supabase/setup.sql dans le projet Supabase, puis recharge la page.'
        : 'Pour que tes modifications soient visibles par tous les visiteurs, active Supabase (guide : SUPABASE.md).';
    }
    const localDataNote = el('adminLocalDataNote');
    if (localDataNote) localDataNote.hidden = !(Store.isCloud && Store.hasLocalData());

    try {
      await loadAll();
    } catch (err) {
      console.error(err);
      notify(err.message || 'Impossible de charger les données.', 'error');
    }
    updateSecurityView();
    const crumb = el('adminCrumbSite');
    if (crumb && state.settings) crumb.textContent = state.settings.siteName || "L'Ombre";
    showView(state.view || 'overview', true);
  }

  async function handleLogout() {
    try { await Store.adminLogout(); } catch (err) { console.warn(err); }
    state.adminEmail = null;
    close();
    notify('Tu es déconnecté de l’administration.');
  }

  /* ------------------------------------------------------------------ */
  /* Navigation entre vues                                               */
  /* ------------------------------------------------------------------ */

  function showView(view, force) {
    if (!VIEW_TITLES[view]) view = 'overview';
    state.view = view;
    document.querySelectorAll('.admin-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    document.querySelectorAll('.av-view').forEach(section => {
      section.classList.toggle('active', section.id === 'av-' + view);
    });
    const title = el('adminViewTitle'); if (title) title.textContent = VIEW_TITLES[view];
    const panel = el('adminPanel'); if (panel) panel.classList.remove('sidebar-open');
    const main = document.querySelector('.admin-main'); if (main) main.scrollTop = 0;

    if (view === 'overview') renderOverview();
    else if (view === 'products') renderProductsTable();
    else if (view === 'reviews') renderReviewsList();
    else if (view === 'appearance') syncAppearanceInputs();
    else if (view === 'general') { if (force || !el('generalForm') || !el('generalForm').contains(document.activeElement)) fillGeneralForm(); }
    else if (view === 'security') updateSecurityView();
  }

  /* ------------------------------------------------------------------ */
  /* Vue d'ensemble                                                      */
  /* ------------------------------------------------------------------ */

  function renderOverview() {
    const products = state.products || [];
    const reviews = state.reviews || [];
    const total = products.length;
    const inStock = products.filter(p => p.inStock !== false).length;
    const out = total - inStock;
    const published = reviews.filter(r => r.published !== false);
    const catsUsed = Store.CATEGORIES.filter(c => products.some(p => p.category === c)).length;

    const set = (id, text) => { const node = el(id); if (node) node.textContent = text; };
    set('kpiProducts', String(total));
    set('kpiProductsSub', total ? (catsUsed + ' catégorie' + (catsUsed > 1 ? 's' : '') + ' active' + (catsUsed > 1 ? 's' : '')) : 'Catalogue vide');
    set('kpiStock', String(inStock));
    set('kpiStockSub', total ? Math.round((inStock / total) * 100) + ' % du catalogue' : '—');
    set('kpiOut', String(out));
    set('kpiOutSub', out ? 'À réapprovisionner rapidement' : 'Aucune rupture en cours');
    set('kpiReviews', String(published.length));
    if (published.length) {
      const avg = published.reduce((s, r) => s + (Number(r.rating) || 0), 0) / published.length;
      set('kpiReviewsSub', 'Note moyenne ' + (Math.round(avg * 10) / 10).toFixed(1).replace('.', ',') + ' / 5');
    } else {
      set('kpiReviewsSub', reviews.length ? 'Tous les avis sont masqués' : 'Aucun avis pour le moment');
    }

    // Répartition par catégorie
    const bars = el('catBars');
    if (bars) {
      if (!total) {
        bars.innerHTML = '<p class="a-muted">Ajoute des produits pour voir la répartition par catégorie.</p>';
      } else {
        const max = Math.max.apply(null, Store.CATEGORIES.map(c => products.filter(p => p.category === c).length)) || 1;
        bars.innerHTML = Store.CATEGORIES.map(cat => {
          const count = products.filter(p => p.category === cat).length;
          const pct = Math.max(4, Math.round((count / max) * 100));
          return '<div class="cat-row">'
            + '<span class="cat-name"><span class="cat-dot" style="background:' + CAT_COLORS[cat] + '"></span>' + CAT_LABELS[cat] + '</span>'
            + '<span class="cat-track"><span class="cat-fill" style="width:' + (count ? pct : 0) + '%;background:' + CAT_COLORS[cat] + '"></span></span>'
            + '<span class="cat-val">' + count + '</span>'
            + '</div>';
        }).join('');
      }
    }

    // Derniers produits ajoutés
    const recent = el('overviewRecent');
    if (recent) {
      const latest = products.slice().sort((a, b) => {
        const da = new Date(a.createdAt || 0).getTime() || 0;
        const db = new Date(b.createdAt || 0).getTime() || 0;
        if (db !== da) return db - da;
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      }).slice(0, 5);
      if (!latest.length) {
        recent.innerHTML = '<div class="a-empty"><span class="empty-ico">' + Icons.svg('box') + '</span><h3>Aucun produit pour le moment</h3><p>Ajoute ton premier produit pour le voir apparaître ici.</p></div>';
      } else {
        recent.innerHTML = latest.map(p => {
          const cat = cssCat(p.category);
          const inStock = p.inStock !== false;
          const thumb = p.image
            ? '<span class="a-thumb cover--' + cat + '"><img src="' + esc(p.image) + '" alt=""></span>'
            : '<span class="a-thumb cover--' + cat + '">' + Icons.svg(p.icon || 'box') + '</span>';
          return '<div class="recent-row">' + thumb
            + '<div class="recent-info"><strong>' + esc(p.name) + '</strong><span>' + esc(CAT_LABELS[p.category] || p.category) + ' · ' + esc(dateFr(p.createdAt)) + '</span></div>'
            + '<span class="recent-stock' + (inStock ? '' : ' out') + '" title="' + (inStock ? 'En stock' : 'Rupture') + '"></span>'
            + '<span class="recent-price">' + money(p.price) + '</span>'
            + '</div>';
        }).join('');
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Vue produits                                                        */
  /* ------------------------------------------------------------------ */

  function renderProductsTable() {
    const body = el('adminProductsBody');
    if (!body) return;
    const q = state.productFilter.q;
    const cat = state.productFilter.cat;
    const list = (state.products || []).filter(p => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (!q) return true;
      return (p.name + ' ' + p.description + ' ' + (CAT_LABELS[p.category] || '')).toLowerCase().indexOf(q) !== -1;
    });

    body.innerHTML = list.map(p => {
      const c = cssCat(p.category);
      const inStock = p.inStock !== false;
      const thumb = p.image
        ? '<span class="a-thumb cover--' + c + '"><img src="' + esc(p.image) + '" alt=""></span>'
        : '<span class="a-thumb cover--' + c + '">' + Icons.svg(p.icon || 'box') + '</span>';
      return '<tr data-id="' + esc(p.id) + '">'
        + '<td><div class="p-cell">' + thumb + '<div class="p-info"><span class="a-prod-name">' + esc(p.name) + '</span><span class="a-prod-desc">' + esc(p.description) + '</span></div></div></td>'
        + '<td><span class="a-pill">' + esc(CAT_LABELS[p.category] || p.category) + '</span></td>'
        + '<td><span class="price-cell">' + money(p.price) + '</span></td>'
        + '<td><button type="button" class="stock-toggle ' + (inStock ? 'in' : 'out') + '" data-stock="' + esc(p.id) + '" title="Cliquer pour basculer la disponibilité"><i></i>' + (inStock ? 'En stock' : 'Rupture') + '</button></td>'
        + '<td>' + badgePill(p.badge) + '</td>'
        + '<td class="ta-right"><div class="row-actions">'
        + '<button type="button" class="row-btn" data-edit="' + esc(p.id) + '" title="Modifier" aria-label="Modifier ' + esc(p.name) + '">' + Icons.svg('pen') + '</button>'
        + '<button type="button" class="row-btn danger" data-del="' + esc(p.id) + '" title="Supprimer" aria-label="Supprimer ' + esc(p.name) + '">' + Icons.svg('trash') + '</button>'
        + '</div></td></tr>';
    }).join('');

    const empty = el('adminProductsEmpty');
    const wrap = document.querySelector('#av-products .table-wrap');
    if (empty) empty.hidden = list.length > 0;
    if (wrap) wrap.hidden = list.length === 0;
  }

  async function toggleProductStock(id) {
    const product = state.products.find(p => String(p.id) === String(id));
    if (!product) return;
    try {
      await Store.saveProduct(Object.assign({}, product, { inStock: product.inStock === false }));
      notify(product.inStock === false ? 'Produit remis en stock.' : 'Produit marqué en rupture.');
    } catch (err) {
      notify(err.message || 'Impossible de modifier le stock.', 'error');
    }
  }

  async function deleteProduct(id) {
    const product = state.products.find(p => String(p.id) === String(id));
    if (!product) return;
    const ok = await askConfirm({
      title: 'Supprimer ce produit ?',
      message: '« ' + product.name + ' » sera définitivement retiré du catalogue public.',
      okText: 'Supprimer'
    });
    if (!ok) return;
    try {
      await Store.deleteProduct(product.id);
      notify('Produit supprimé.');
      await refreshAll();
    } catch (err) {
      notify(err.message || 'Suppression impossible.', 'error');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Vue avis                                                            */
  /* ------------------------------------------------------------------ */

  function starsHtml(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) html += '<svg class="ic ic-star' + (i <= rating ? '' : ' off') + '" aria-hidden="true"><use href="#i-star"/></svg>';
    return html;
  }

  function renderReviewsList() {
    const list = el('adminReviewsList');
    if (!list) return;
    const reviews = (state.reviews || []).slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    list.innerHTML = reviews.map(r => {
      const published = r.published !== false;
      const rating = Math.min(5, Math.max(1, Number(r.rating) || 5));
      return '<div class="review-admin" data-id="' + esc(r.id) + '">'
        + '<span class="ra-avatar" aria-hidden="true">' + esc(initialOf(r.author)) + '</span>'
        + '<div class="ra-main">'
        + '<div class="ra-head"><strong>' + esc(r.author) + '</strong>'
        + (r.role ? '<span class="ra-role">· ' + esc(r.role) + '</span>' : '')
        + '<span class="ra-stars" aria-label="' + rating + '/5">' + starsHtml(rating) + '</span>'
        + '<span class="status-pill ' + (published ? 'on' : 'off') + '">' + (published ? 'Publié' : 'Masqué') + '</span></div>'
        + '<p class="ra-text">' + esc(r.text) + '</p>'
        + '<div class="ra-foot"><span>' + esc(dateFr(r.createdAt)) + '</span></div>'
        + '</div>'
        + '<div class="ra-actions">'
        + '<button type="button" class="row-btn" data-toggle-review="' + esc(r.id) + '" title="' + (published ? 'Masquer du site' : 'Publier sur le site') + '">' + Icons.svg(published ? 'eye' : 'eye-off') + '</button>'
        + '<button type="button" class="row-btn" data-edit-review="' + esc(r.id) + '" title="Modifier">' + Icons.svg('pen') + '</button>'
        + '<button type="button" class="row-btn danger" data-del-review="' + esc(r.id) + '" title="Supprimer">' + Icons.svg('trash') + '</button>'
        + '</div></div>';
    }).join('');

    const empty = el('adminReviewsEmpty');
    if (empty) empty.hidden = reviews.length > 0;
    list.hidden = reviews.length === 0;
  }

  async function toggleReviewPublished(id) {
    const review = state.reviews.find(r => String(r.id) === String(id));
    if (!review) return;
    try {
      const next = Object.assign({}, review, { published: review.published === false });
      await Store.saveReview(next);
      notify(next.published ? 'Avis publié sur le site.' : 'Avis masqué du site.');
      await refreshAll();
    } catch (err) {
      notify(err.message || 'Modification impossible.', 'error');
    }
  }

  async function deleteReview(id) {
    const review = state.reviews.find(r => String(r.id) === String(id));
    if (!review) return;
    const ok = await askConfirm({
      title: 'Supprimer cet avis ?',
      message: 'L’avis de ' + review.author + ' sera définitivement supprimé.',
      okText: 'Supprimer'
    });
    if (!ok) return;
    try {
      await Store.deleteReview(review.id);
      notify('Avis supprimé.');
      await refreshAll();
    } catch (err) {
      notify(err.message || 'Suppression impossible.', 'error');
    }
  }


  /* ------------------------------------------------------------------ */
  /* Vue apparence                                                       */
  /* ------------------------------------------------------------------ */

  const COLOR_FIELDS = [
    { key: 'violet', picker: 'apViolet', hex: 'apVioletHex' },
    { key: 'pink', picker: 'apPink', hex: 'apPinkHex' },
    { key: 'amber', picker: 'apAmber', hex: 'apAmberHex' },
    { key: 'bg', picker: 'apBg', hex: 'apBgHex' }
  ];

  function currentTheme() {
    const s = state.settings || {};
    return Object.assign({}, Store.DEFAULT_THEME, s.theme || {});
  }

  function renderPresets() {
    const wrap = el('themePresets');
    if (!wrap) return;
    wrap.innerHTML = THEME_PRESETS.map(p =>
      '<button type="button" class="preset" data-preset="' + esc(p.name) + '" title="Appliquer la palette ' + esc(p.name) + '">'
      + '<span class="preset-swatch" style="background:linear-gradient(135deg,' + p.theme.bg + ',' + p.theme.violet + ' 45%,' + p.theme.pink + ' 78%,' + p.theme.amber + ')"></span>'
      + '<span>' + esc(p.name) + '</span></button>'
    ).join('');
    updatePresetStates();
  }

  function updatePresetStates() {
    const theme = currentTheme();
    document.querySelectorAll('#themePresets .preset').forEach(btn => {
      const preset = THEME_PRESETS.find(p => p.name === btn.dataset.preset);
      const active = !!preset && ['violet', 'pink', 'amber', 'bg'].every(k => String(theme[k]).toLowerCase() === preset.theme[k].toLowerCase());
      btn.classList.toggle('active', active);
    });
  }

  function syncAppearanceInputs() {
    renderPresets();
    const theme = currentTheme();
    COLOR_FIELDS.forEach(f => {
      const picker = el(f.picker), hex = el(f.hex);
      if (picker) picker.value = theme[f.key];
      if (hex && document.activeElement !== hex) hex.value = String(theme[f.key]).toUpperCase();
    });
    setSaveState('idle');
  }

  function setSaveState(kind) {
    const node = el('apSaveState');
    if (!node) return;
    clearTimeout(state.saveStateTimer);
    node.classList.remove('ok', 'err');
    if (kind === 'saving') { node.innerHTML = '<span>Enregistrement…</span>'; return; }
    if (kind === 'saved') {
      node.classList.add('ok');
      node.innerHTML = Icons.svg('check-circle') + '<span>Enregistré automatiquement</span>';
      state.saveStateTimer = setTimeout(() => {
        const n = el('apSaveState');
        if (n && n.classList.contains('ok')) {
          n.classList.remove('ok');
          n.innerHTML = '<span>Les modifications sont enregistrées en direct.</span>';
        }
      }, 3200);
      return;
    }
    if (kind === 'error') { node.classList.add('err'); node.innerHTML = '<span>Échec de l’enregistrement</span>'; return; }
    node.innerHTML = '<span>Les modifications sont enregistrées en direct.</span>';
  }

  function onThemeEdited(theme) {
    theme = Object.assign({}, Store.DEFAULT_THEME, theme || {});
    state.settings = Object.assign({}, state.settings || {}, { theme });
    if (typeof applyTheme === 'function') applyTheme(theme);
    updatePresetStates();
    setSaveState('saving');
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(async () => {
      try {
        await Store.saveSettings({ theme });
        setSaveState('saved');
      } catch (err) {
        setSaveState('error');
        notify(err.message || 'Impossible d’enregistrer le thème.', 'error');
      }
    }, 550);
  }

  function applyPreset(name) {
    const preset = THEME_PRESETS.find(p => p.name === name);
    if (!preset) return;
    const theme = Object.assign({}, preset.theme);
    COLOR_FIELDS.forEach(f => {
      const picker = el(f.picker), hex = el(f.hex);
      if (picker) picker.value = theme[f.key];
      if (hex) hex.value = theme[f.key].toUpperCase();
    });
    onThemeEdited(theme);
  }

  function bindAppearance() {
    COLOR_FIELDS.forEach(f => {
      const picker = el(f.picker), hex = el(f.hex);
      if (picker) picker.addEventListener('input', () => {
        const theme = Object.assign({}, currentTheme());
        theme[f.key] = picker.value.toLowerCase();
        if (hex) hex.value = picker.value.toUpperCase();
        onThemeEdited(theme);
      });
      if (hex) {
        hex.addEventListener('input', () => {
          let v = hex.value.trim();
          if (v && v.charAt(0) !== '#') v = '#' + v;
          if (/^#[0-9a-fA-F]{6}$/.test(v)) {
            const theme = Object.assign({}, currentTheme());
            theme[f.key] = v.toLowerCase();
            if (picker) picker.value = v.toLowerCase();
            onThemeEdited(theme);
          }
        });
        hex.addEventListener('blur', () => { hex.value = String(currentTheme()[f.key]).toUpperCase(); });
      }
    });
    const presets = el('themePresets');
    if (presets) presets.addEventListener('click', e => {
      const btn = e.target.closest('.preset');
      if (btn) applyPreset(btn.dataset.preset);
    });
    const reset = el('apReset');
    if (reset) reset.addEventListener('click', () => {
      const theme = Object.assign({}, Store.DEFAULT_THEME);
      COLOR_FIELDS.forEach(f => {
        const picker = el(f.picker), hex = el(f.hex);
        if (picker) picker.value = theme[f.key];
        if (hex) hex.value = theme[f.key].toUpperCase();
      });
      onThemeEdited(theme);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Vue réglages généraux                                               */
  /* ------------------------------------------------------------------ */

  function fillGeneralForm() {
    const s = state.settings || Store.getDefaults().settings;
    const set = (id, value) => { const node = el(id); if (node && document.activeElement !== node) node.value = value; };
    set('gSiteName', s.siteName || '');
    set('gDiscordLink', s.discordLink || '');
    set('gHeroEyebrow', s.heroEyebrow || '');
    set('gHeroSubtitle', s.heroSubtitle || '');
    set('gStatSold', s.statSold != null ? String(s.statSold) : '0');
    set('gStatClients', s.statClients != null ? String(s.statClients) : '0');
    set('gStatDelivery', s.statDelivery != null ? String(s.statDelivery) : '24');
    set('gStatUptime', s.statUptime != null ? String(s.statUptime) : '99.9');
  }

  async function handleGeneralSubmit(event) {
    event.preventDefault();
    const siteName = (el('gSiteName').value || '').trim();
    if (!siteName) { notify('Le nom du site est obligatoire.', 'error'); el('gSiteName').focus(); return; }
    const discordLink = (el('gDiscordLink').value || '').trim();
    if (discordLink && !isValidHttpUrl(discordLink)) {
      notify('Le lien Discord doit être une URL valide (https://…).', 'error');
      el('gDiscordLink').focus();
      return;
    }
    const num = (id, fallback, min, max) => {
      const node = el(id);
      const raw = node ? String(node.value).trim() : '';
      if (raw === '') return fallback;
      const v = Number(raw);
      if (!isFinite(v)) return fallback;
      return Math.min(max, Math.max(min, v));
    };
    const payload = {
      siteName: siteName.slice(0, 40),
      discordLink,
      heroEyebrow: (el('gHeroEyebrow').value || '').trim().slice(0, 90),
      heroSubtitle: (el('gHeroSubtitle').value || '').trim().slice(0, 240),
      statSold: Math.round(num('gStatSold', 0, 0, 1e9)),
      statClients: Math.round(num('gStatClients', 0, 0, 1e9)),
      statDelivery: Math.round(num('gStatDelivery', 24, 0, 9999)),
      statUptime: Math.round(num('gStatUptime', 99.9, 0, 100) * 10) / 10
    };
    const btn = el('gSave');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = 'Enregistrement…'; }
    try {
      await Store.saveSettings(payload);
      await refreshAll();
      fillGeneralForm();
      notify('Réglages enregistrés.');
    } catch (err) {
      notify(err.message || 'Enregistrement impossible.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Vue sécurité & données                                              */
  /* ------------------------------------------------------------------ */

  function setSecError(message) {
    const box = el('secPasswordError');
    if (!box) return;
    if (message) { box.textContent = message; box.hidden = false; }
    else { box.textContent = ''; box.hidden = true; }
  }

  function updateSecurityView() {
    const cloud = Store.isCloud;
    const currentWrap = el('secCurrentWrap');
    if (currentWrap) currentWrap.hidden = cloud;
    const note = el('secPasswordNote');
    if (note) note.textContent = cloud
      ? 'En production, le mot de passe est géré par Supabase Auth (session sécurisée, jamais stockée dans le site).'
      : 'Mode démo : le mot de passe est haché (SHA-256 + sel) et conservé uniquement dans ce navigateur.';
    const hint = el('secModeHint');
    if (hint) hint.textContent = cloud
      ? 'Mode production actif : Supabase Auth identifie l’administrateur et les règles RLS limitent les écritures aux membres listés dans staff_members.'
      : 'Mode démo local : les données restent dans ce navigateur. Pour une vraie protection multi-utilisateurs, configure Supabase (voir README.md).';
    const resetBtn = el('secReset');
    if (resetBtn) {
      resetBtn.disabled = cloud;
      resetBtn.title = cloud ? 'Désactivé en mode production' : '';
    }
    const publishBtn = el('secPublishLocal');
    if (publishBtn) publishBtn.hidden = !(cloud && Store.hasLocalData());
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    const cloud = Store.isCloud;
    const current = el('secCurrent') ? el('secCurrent').value : '';
    const next = el('secNew') ? el('secNew').value : '';
    const confirm = el('secConfirm') ? el('secConfirm').value : '';
    setSecError('');
    if (!cloud && !current) { setSecError('Renseigne ton mot de passe actuel.'); return; }
    if (next.length < 8) { setSecError('Le nouveau mot de passe doit contenir au moins 8 caractères.'); return; }
    if (next !== confirm) { setSecError('Les deux mots de passe ne correspondent pas.'); return; }
    if (!cloud && next === current) { setSecError('Le nouveau mot de passe doit être différent de l’actuel.'); return; }
    const btn = el('secPasswordBtn');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = 'Mise à jour…'; }
    try {
      await Store.changeAdminPassword(current, next);
      const form = el('passwordForm');
      if (form) form.reset();
      notify('Mot de passe administrateur mis à jour.');
    } catch (err) {
      let msg = (err && err.message) || 'Mise à jour impossible.';
      if (err && err.code === 'bad_current') msg = 'Mot de passe actuel incorrect.';
      if (err && err.code === 'password_short') msg = 'Le nouveau mot de passe doit contenir au moins 8 caractères.';
      setSecError(msg);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
    }
  }

  async function handleExport() {
    try {
      const data = await Store.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = 'lombre-sauvegarde-' + stamp + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify('Sauvegarde exportée.');
    } catch (err) {
      notify(err.message || 'Export impossible.', 'error');
    }
  }

  async function handleImportFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      notify('Fichier trop volumineux (3 Mo maximum).', 'error');
      input.value = '';
      return;
    }
    try {
      const text = await file.text();
      let payload;
      try { payload = JSON.parse(text); }
      catch (_) { throw new Error('Ce fichier n’est pas un JSON valide.'); }
      const ok = await askConfirm({
        title: 'Importer cette sauvegarde ?',
        message: Store.isCloud
          ? 'Les produits et avis du fichier seront ajoutés à la base et les réglages seront mis à jour.'
          : 'Les produits, avis et réglages du fichier remplaceront les données actuelles de ce navigateur.',
        okText: 'Importer',
        danger: false
      });
      if (!ok) return;
      await Store.importData(payload);
      await refreshAll();
      notify('Sauvegarde importée.');
    } catch (err) {
      notify(err.message || 'Import impossible.', 'error');
    } finally {
      input.value = '';
    }
  }

  async function handlePublishLocal() {
    if (!Store.isCloud) { notify('Le mode partagé Supabase doit être actif.', 'error'); return; }
    const ok = await askConfirm({
      title: 'Publier les données de ce navigateur ?',
      message: 'Les produits et avis enregistrés localement sur cet appareil seront ajoutés à Supabase (les doublons sont ignorés). Les réglages du site seront remplacés par ceux de ce navigateur.',
      okText: 'Publier',
      danger: false
    });
    if (!ok) return;
    const btn = el('secPublishLocal');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Publication…'; }
    try {
      const result = await Store.publishLocalData();
      const localDataNote = el('adminLocalDataNote');
      if (localDataNote) localDataNote.hidden = true;
      await refreshAll();
      updateSecurityView();
      notify(`${result.products} produit(s) et ${result.reviews} avis publiés dans le cloud.`);
    } catch (err) {
      notify(err.message || 'Publication impossible.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
    }
  }

  async function handleReset() {
    const ok = await askConfirm({
      title: 'Réinitialiser les données de démo ?',
      message: 'Les produits, avis et réglages reviendront à leur contenu d’origine. Ton mot de passe admin et tes comptes clients sont conservés.',
      okText: 'Réinitialiser'
    });
    if (!ok) return;
    try {
      await Store.resetData();
      await refreshAll();
      notify('Données de démonstration réinitialisées.');
    } catch (err) {
      notify(err.message || 'Réinitialisation impossible.', 'error');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Tiroirs                                                             */
  /* ------------------------------------------------------------------ */

  function openDrawer(id) {
    const drawer = el(id);
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    syncBodyLock();
  }

  function closeDrawer(id) {
    const drawer = el(id);
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    syncBodyLock();
  }

  /* ---------- Tiroir produit ---------- */

  function setPeError(message) {
    const box = el('peError');
    if (!box) return;
    if (message) { box.textContent = message; box.hidden = false; }
    else { box.textContent = ''; box.hidden = true; }
  }

  function renderIconPicker() {
    const grid = el('peIconGrid');
    if (!grid) return;
    grid.innerHTML = Icons.PRODUCT_ICONS.map(name =>
      '<button type="button" class="icon-opt" data-icon="' + name + '" title="' + name + '" aria-label="Icône ' + name + '">' + Icons.svg(name) + '</button>'
    ).join('');
  }

  function updateIconPickerActive() {
    document.querySelectorAll('#peIconGrid .icon-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.icon === state.editingIcon);
    });
  }

  function updateProductPreview() {
    const preview = el('pePreview');
    if (!preview) return;
    const catEl = el('peCategory');
    const cat = cssCat(catEl ? catEl.value : 'streaming');
    preview.className = 'img-preview cover--' + cat;
    preview.innerHTML = state.editingImage
      ? '<img src="' + esc(state.editingImage) + '" alt="Aperçu du produit">'
      : Icons.svg(state.editingIcon || 'box', 'ic');
    const clearBtn = el('peClearImage');
    if (clearBtn) clearBtn.disabled = !state.editingImage;
  }

  function openProductDrawer(product) {
    const editing = !!product;
    setPeError('');
    el('peId').value = editing ? String(product.id) : '';
    el('peTitle').textContent = editing ? 'Modifier le produit' : 'Ajouter un produit';
    el('peSubtitle').textContent = editing ? 'Mets à jour les informations affichées sur la boutique.' : 'Renseigne les informations affichées sur la boutique.';
    el('peName').value = editing ? product.name : '';
    el('peDescription').value = editing ? product.description : '';
    el('pePrice').value = editing ? String(product.price) : '';
    el('peCategory').value = editing && Store.CATEGORIES.indexOf(product.category) !== -1 ? product.category : 'streaming';
    el('peBadge').value = editing && product.badge ? product.badge : '';
    el('peStock').checked = editing ? product.inStock !== false : true;
    el('peStockText').textContent = el('peStock').checked ? 'En stock' : 'En rupture';
    state.editingImage = editing && product.image ? product.image : null;
    state.editingIcon = editing ? Icons.normalize(product.icon) : 'box';
    el('peIcon').value = state.editingIcon;
    el('peImageUrl').value = state.editingImage && /^https?:\/\//i.test(state.editingImage) ? state.editingImage : '';
    const fileInput = el('peImageFile');
    if (fileInput) fileInput.value = '';
    updateIconPickerActive();
    updateProductPreview();
    openDrawer('productDrawer');
    setTimeout(() => { const f = el('peName'); if (f) f.focus(); }, 170);
  }

  async function handleProductSubmit(event) {
    event.preventDefault();
    setPeError('');
    const id = el('peId').value;
    const name = (el('peName').value || '').trim();
    const description = (el('peDescription').value || '').trim();
    const priceRaw = (el('pePrice').value || '').trim();
    const price = Number(priceRaw.replace(',', '.'));
    const category = el('peCategory').value;
    const badge = el('peBadge').value || null;
    const inStock = !!el('peStock').checked;
    const urlValue = (el('peImageUrl').value || '').trim();
    if (!name) { setPeError('Le nom du produit est obligatoire.'); el('peName').focus(); return; }
    if (!description) { setPeError('La description est obligatoire.'); el('peDescription').focus(); return; }
    if (priceRaw === '' || !isFinite(price) || price < 0) { setPeError('Le prix doit être un nombre positif (ex : 9.99).'); el('pePrice').focus(); return; }
    if (urlValue && !isValidHttpUrl(urlValue)) { setPeError('L’URL de l’image doit commencer par http:// ou https://.'); el('peImageUrl').focus(); return; }
    let image = state.editingImage;
    if (urlValue) image = urlValue;
    else if (image && !/^data:image\//i.test(image)) image = null;

    const payload = {
      name: name.slice(0, 60),
      description: description.slice(0, 260),
      price: Math.round(price * 100) / 100,
      category,
      badge,
      inStock,
      icon: state.editingIcon,
      image
    };
    if (id) payload.id = Number(id);

    const btn = el('peSubmit');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Enregistrement…'; }
    try {
      await Store.saveProduct(payload);
      closeDrawer('productDrawer');
      notify(id ? 'Produit mis à jour.' : 'Produit ajouté au catalogue.');
      await refreshAll();
    } catch (err) {
      setPeError(err.message || 'Enregistrement impossible.');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
    }
  }

  async function handleProductImageFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;
    setPeError('');
    const label = document.querySelector('label[for="peImageFile"]');
    const original = label ? label.innerHTML : '';
    if (label) { label.style.pointerEvents = 'none'; label.style.opacity = '.6'; label.innerHTML = Icons.svg('upload') + ' Envoi en cours…'; }
    try {
      const url = await Store.uploadImage(file);
      state.editingImage = url;
      const urlInput = el('peImageUrl');
      if (urlInput) urlInput.value = /^https?:\/\//i.test(url) ? url : '';
      updateProductPreview();
    } catch (err) {
      setPeError(err.message || 'Import de l’image impossible.');
    } finally {
      if (label) { label.style.pointerEvents = ''; label.style.opacity = ''; label.innerHTML = original; }
      input.value = '';
    }
  }

  /* ---------- Tiroir avis ---------- */

  function setReError(message) {
    const box = el('reError');
    if (!box) return;
    if (message) { box.textContent = message; box.hidden = false; }
    else { box.textContent = ''; box.hidden = true; }
  }

  function renderStarPicker() {
    const wrap = el('reStars');
    if (!wrap) return;
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += '<button type="button" class="star-pick" data-star="' + i + '" role="radio" aria-label="' + i + ' étoile' + (i > 1 ? 's' : '') + '">' + Icons.svg('star', 'ic ic-star') + '</button>';
    }
    wrap.innerHTML = html;
    updateStarPicker();
  }

  function updateStarPicker() {
    document.querySelectorAll('#reStars .star-pick').forEach(btn => {
      const n = Number(btn.dataset.star);
      btn.classList.toggle('on', n <= state.editingRating);
      btn.setAttribute('aria-checked', n === state.editingRating ? 'true' : 'false');
    });
    const input = el('reRating');
    if (input) input.value = String(state.editingRating);
  }

  function openReviewDrawer(review) {
    const editing = !!review;
    setReError('');
    el('reId').value = editing ? String(review.id) : '';
    el('reTitle').textContent = editing ? 'Modifier l’avis' : 'Ajouter un avis';
    el('reAuthor').value = editing ? review.author : '';
    el('reRole').value = editing ? (review.role || '') : '';
    state.editingRating = editing ? Math.min(5, Math.max(1, Number(review.rating) || 5)) : 5;
    updateStarPicker();
    el('reText').value = editing ? review.text : '';
    el('rePublished').checked = editing ? review.published !== false : true;
    el('rePublishedText').textContent = el('rePublished').checked ? 'Publié sur le site' : 'Masqué du site';
    openDrawer('reviewDrawer');
    setTimeout(() => { const f = el('reAuthor'); if (f) f.focus(); }, 170);
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    setReError('');
    const id = el('reId').value;
    const author = (el('reAuthor').value || '').trim();
    const role = (el('reRole').value || '').trim();
    const text = (el('reText').value || '').trim();
    const rating = Math.min(5, Math.max(1, Number(state.editingRating) || 5));
    const published = !!el('rePublished').checked;
    if (!author) { setReError('Le nom du client est obligatoire.'); el('reAuthor').focus(); return; }
    if (!text) { setReError('Le témoignage est obligatoire.'); el('reText').focus(); return; }
    const payload = { author: author.slice(0, 40), role: role.slice(0, 40), rating, text: text.slice(0, 400), published };
    if (id) payload.id = Number(id);
    const btn = el('reSubmit');
    const original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Enregistrement…'; }
    try {
      await Store.saveReview(payload);
      closeDrawer('reviewDrawer');
      notify(id ? 'Avis mis à jour.' : 'Avis ajouté.');
      await refreshAll();
    } catch (err) {
      setReError(err.message || 'Enregistrement impossible.');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Confirmation                                                        */
  /* ------------------------------------------------------------------ */

  function askConfirm(opts) {
    opts = opts || {};
    return new Promise(resolve => {
      if (state.confirmResolver) {
        const previous = state.confirmResolver;
        state.confirmResolver = null;
        previous(false);
      }
      state.confirmResolver = resolve;
      el('confirmTitle').textContent = opts.title || 'Confirmer';
      el('confirmMessage').textContent = opts.message || '';
      el('confirmOk').textContent = opts.okText || 'Confirmer';
      el('confirmOk').className = 'btn ' + (opts.danger === false ? 'btn-primary' : 'btn-danger');
      el('confirmModal').classList.add('open');
      el('confirmModal').setAttribute('aria-hidden', 'false');
      setTimeout(() => { const c = el('confirmCancel'); if (c) c.focus(); }, 60);
    });
  }

  function resolveConfirm(value) {
    const modal = el('confirmModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    const resolver = state.confirmResolver;
    state.confirmResolver = null;
    if (resolver) resolver(!!value);
  }

  /* ------------------------------------------------------------------ */
  /* Rafraîchissement                                                    */
  /* ------------------------------------------------------------------ */

  async function refreshAll() {
    try { await loadAll(); } catch (err) { console.error(err); }
    const crumb = el('adminCrumbSite');
    if (crumb && state.settings) crumb.textContent = state.settings.siteName || "L'Ombre";
    if (!state.open) return;
    if (state.view === 'overview') renderOverview();
    else if (state.view === 'products') renderProductsTable();
    else if (state.view === 'reviews') renderReviewsList();
    else if (state.view === 'appearance') updatePresetStates();
    else if (state.view === 'general') fillGeneralForm();
    else if (state.view === 'security') updateSecurityView();
  }

  function handleStoreChange() {
    if (!state.open || !state.adminEmail) return;
    clearTimeout(state.changeTimer);
    state.changeTimer = setTimeout(async () => {
      try {
        await loadAll();
        if (!state.open) return;
        const crumb = el('adminCrumbSite');
        if (crumb && state.settings) crumb.textContent = state.settings.siteName || "L'Ombre";
        if (state.view === 'overview') renderOverview();
        else if (state.view === 'products') renderProductsTable();
        else if (state.view === 'reviews') renderReviewsList();
        else if (state.view === 'appearance') updatePresetStates();
        else if (state.view === 'general') {
          const form = el('generalForm');
          if (form && !form.contains(document.activeElement)) fillGeneralForm();
        } else if (state.view === 'security') updateSecurityView();
      } catch (err) { console.error(err); }
    }, 90);
  }

  /* ------------------------------------------------------------------ */
  /* Écouteurs                                                           */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    // --- Panneau ---
    document.querySelectorAll('.admin-nav-item').forEach(btn => {
      btn.addEventListener('click', () => showView(btn.dataset.view));
    });
    const menuBtn = el('adminMenuBtn'), panel = el('adminPanel'), sideBackdrop = el('adminSidebarBackdrop');
    if (menuBtn && panel) menuBtn.addEventListener('click', () => panel.classList.toggle('sidebar-open'));
    if (sideBackdrop && panel) sideBackdrop.addEventListener('click', () => panel.classList.remove('sidebar-open'));
    const openSite = el('adminOpenSite');
    if (openSite) openSite.addEventListener('click', close);
    const logoutBtn = el('adminLogout');
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    // --- Vue d'ensemble : actions rapides ---
    const ovAdd = el('ovAddProduct');
    if (ovAdd) ovAdd.addEventListener('click', () => { showView('products'); openProductDrawer(null); });
    const ovAppearance = el('ovAppearance');
    if (ovAppearance) ovAppearance.addEventListener('click', () => showView('appearance'));
    const ovReviews = el('ovReviews');
    if (ovReviews) ovReviews.addEventListener('click', () => showView('reviews'));
    const ovAll = el('ovAllProducts');
    if (ovAll) ovAll.addEventListener('click', () => showView('products'));

    // --- Vue produits ---
    const addProduct = el('adminAddProduct');
    if (addProduct) addProduct.addEventListener('click', () => openProductDrawer(null));
    const prodSearch = el('adminProductsSearch');
    if (prodSearch) prodSearch.addEventListener('input', () => {
      state.productFilter.q = prodSearch.value.trim().toLowerCase();
      renderProductsTable();
    });
    const prodCat = el('adminProductsCat');
    if (prodCat) prodCat.addEventListener('change', () => {
      state.productFilter.cat = prodCat.value || 'all';
      renderProductsTable();
    });
    const prodBody = el('adminProductsBody');
    if (prodBody) prodBody.addEventListener('click', e => {
      const stockBtn = e.target.closest('[data-stock]');
      if (stockBtn) { toggleProductStock(stockBtn.getAttribute('data-stock')); return; }
      const editBtn = e.target.closest('[data-edit]');
      if (editBtn) {
        const product = state.products.find(p => String(p.id) === String(editBtn.getAttribute('data-edit')));
        if (product) openProductDrawer(product);
        return;
      }
      const delBtn = e.target.closest('[data-del]');
      if (delBtn) deleteProduct(delBtn.getAttribute('data-del'));
    });

    // --- Vue avis ---
    const addReview = el('adminAddReview');
    if (addReview) addReview.addEventListener('click', () => openReviewDrawer(null));
    const reviewsList = el('adminReviewsList');
    if (reviewsList) reviewsList.addEventListener('click', e => {
      const toggleBtn = e.target.closest('[data-toggle-review]');
      if (toggleBtn) { togglePublishedFromButton(toggleBtn); return; }
      const editBtn = e.target.closest('[data-edit-review]');
      if (editBtn) {
        const review = state.reviews.find(r => String(r.id) === String(editBtn.getAttribute('data-edit-review')));
        if (review) openReviewDrawer(review);
        return;
      }
      const delBtn = e.target.closest('[data-del-review]');
      if (delBtn) deleteReview(delBtn.getAttribute('data-del-review'));
    });

    // --- Apparence ---
    bindAppearance();

    // --- Général ---
    const generalForm = el('generalForm');
    if (generalForm) generalForm.addEventListener('submit', handleGeneralSubmit);

    // --- Sécurité ---
    const passwordForm = el('passwordForm');
    if (passwordForm) passwordForm.addEventListener('submit', handlePasswordSubmit);
    ['secCurrent', 'secNew', 'secConfirm'].forEach(id => {
      const node = el(id);
      if (node) node.addEventListener('input', () => setSecError(''));
    });
    const exportBtn = el('secExport');
    if (exportBtn) exportBtn.addEventListener('click', handleExport);
    const importInput = el('secImportFile');
    if (importInput) importInput.addEventListener('change', handleImportFile);
    const resetBtn = el('secReset');
    if (resetBtn) resetBtn.addEventListener('click', handleReset);
    const publishLocalBtn = el('secPublishLocal');
    if (publishLocalBtn) publishLocalBtn.addEventListener('click', handlePublishLocal);
    const adminPublishBtn = el('adminPublishLocalBtn');
    if (adminPublishBtn) adminPublishBtn.addEventListener('click', handlePublishLocal);

    // --- Tiroir produit ---
    const peForm = el('peForm');
    if (peForm) peForm.addEventListener('submit', handleProductSubmit);
    const peClose = el('peClose'), peCancel = el('peCancel');
    if (peClose) peClose.addEventListener('click', () => closeDrawer('productDrawer'));
    if (peCancel) peCancel.addEventListener('click', () => closeDrawer('productDrawer'));
    const peStock = el('peStock');
    if (peStock) peStock.addEventListener('change', () => {
      const label = el('peStockText');
      if (label) label.textContent = peStock.checked ? 'En stock' : 'En rupture';
    });
    const peCategory = el('peCategory');
    if (peCategory) peCategory.addEventListener('change', updateProductPreview);
    const iconGrid = el('peIconGrid');
    if (iconGrid) iconGrid.addEventListener('click', e => {
      const btn = e.target.closest('.icon-opt');
      if (!btn) return;
      state.editingIcon = Icons.normalize(btn.dataset.icon);
      const input = el('peIcon');
      if (input) input.value = state.editingIcon;
      updateIconPickerActive();
      updateProductPreview();
    });
    const imageFile = el('peImageFile');
    if (imageFile) imageFile.addEventListener('change', handleProductImageFile);
    const clearImage = el('peClearImage');
    if (clearImage) clearImage.addEventListener('click', () => {
      state.editingImage = null;
      const urlInput = el('peImageUrl'); if (urlInput) urlInput.value = '';
      const fileInput = el('peImageFile'); if (fileInput) fileInput.value = '';
      updateProductPreview();
    });
    const imageUrl = el('peImageUrl');
    if (imageUrl) imageUrl.addEventListener('input', () => {
      const value = imageUrl.value.trim();
      if (!value) {
        if (!/^data:image\//i.test(state.editingImage || '')) state.editingImage = null;
      } else if (isValidHttpUrl(value)) {
        state.editingImage = value;
      }
      updateProductPreview();
    });
    const peFields = ['peName', 'peDescription', 'pePrice'];
    peFields.forEach(id => {
      const node = el(id);
      if (node) node.addEventListener('input', () => { const box = el('peError'); if (box) box.hidden = true; });
    });

    // --- Tiroir avis ---
    const reForm = el('reForm');
    if (reForm) reForm.addEventListener('submit', handleReviewSubmit);
    const reClose = el('reClose'), reCancel = el('reCancel');
    if (reClose) reClose.addEventListener('click', () => closeDrawer('reviewDrawer'));
    if (reCancel) reCancel.addEventListener('click', () => closeDrawer('reviewDrawer'));
    const rePublished = el('rePublished');
    if (rePublished) rePublished.addEventListener('change', () => {
      const label = el('rePublishedText');
      if (label) label.textContent = rePublished.checked ? 'Publié sur le site' : 'Masqué du site';
    });
    const reStars = el('reStars');
    if (reStars) reStars.addEventListener('click', e => {
      const btn = e.target.closest('.star-pick');
      if (!btn) return;
      state.editingRating = Math.min(5, Math.max(1, Number(btn.dataset.star) || 5));
      updateStarPicker();
    });
    ['reAuthor', 'reText'].forEach(id => {
      const node = el(id);
      if (node) node.addEventListener('input', () => { const box = el('reError'); if (box) box.hidden = true; });
    });

    // --- Fond des tiroirs ---
    document.querySelectorAll('[data-drawer-close]').forEach(node => {
      node.addEventListener('click', () => closeDrawer(node.getAttribute('data-drawer-close')));
    });

    // --- Confirmation ---
    const confirmOk = el('confirmOk'), confirmCancel = el('confirmCancel');
    if (confirmOk) confirmOk.addEventListener('click', () => resolveConfirm(true));
    if (confirmCancel) confirmCancel.addEventListener('click', () => resolveConfirm(false));
    const confirmModal = el('confirmModal');
    if (confirmModal) confirmModal.addEventListener('click', e => {
      if (e.target.closest('[data-close="confirmModal"]')) resolveConfirm(false);
    });

    // --- Clavier : Échap ---
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const confirm = el('confirmModal');
      if (confirm && confirm.classList.contains('open')) { resolveConfirm(false); return; }
      const pDrawer = el('productDrawer');
      if (pDrawer && pDrawer.classList.contains('open')) { closeDrawer('productDrawer'); return; }
      const rDrawer = el('reviewDrawer');
      if (rDrawer && rDrawer.classList.contains('open')) { closeDrawer('reviewDrawer'); return; }
      const pnl = el('adminPanel');
      if (pnl && pnl.classList.contains('sidebar-open')) { pnl.classList.remove('sidebar-open'); return; }
    });
  }

  function togglePublishedFromButton(btn) {
    const id = btn.getAttribute('data-toggle-review');
    toggleReviewPublished(id);
  }

  /* ------------------------------------------------------------------ */
  /* Démarrage                                                           */
  /* ------------------------------------------------------------------ */

  async function init() {
    if (state.ready) return;
    state.ready = true;
    bindEvents();
    renderIconPicker();
    renderStarPicker();
    renderPresets();
    if (state.storeUnsubscribe) state.storeUnsubscribe();
    state.storeUnsubscribe = Store.onChange(handleStoreChange);
    if (location.hash === '#admin') open();
  }

  return { init, open, close, isOpen };
})();

window.Admin = Admin;

if (window.OmbreReady && typeof window.OmbreReady.then === 'function') {
  window.OmbreReady.then(() => Admin.init(), () => Admin.init());
} else if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Admin.init());
} else {
  Admin.init();
}
