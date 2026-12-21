/* ==========================================================================
   L'OMBRE — COUCHE DE DONNÉES
   --------------------------------------------------------------------------
   Un seul mode pour le vrai site : Supabase (Postgres + Auth + Storage + Realtime).
   Toutes les modifications de l'admin sont enregistrées côté serveur et visibles
   par tous les visiteurs. La sécurité réelle est appliquée par les règles RLS.
   Seul demo.html (démo autonome hors ligne, window.LOMBRE_DEMO_MODE) utilise le
   stockage local du navigateur.
   ========================================================================== */

const Store = (() => {
  'use strict';

  const CONFIG = window.LOMBRE_CONFIG || {};
  const DB_KEY = 'lombre.db.v1';
  const ADMIN_SESSION_KEY = 'lombre.admin.session';
  const CUSTOMER_SESSION_KEY = 'lombre.customer.session';
  const LOCAL_PUBLISHED_KEY = 'lombre.local.published';
  const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
  const CATEGORIES = ['streaming', 'vpn', 'software', 'accounts'];
  const DEFAULT_THEME = { violet: '#7fa2c4', pink: '#c3d4e1', amber: '#d2a979', bg: '#070a0f' };

  let mode = 'init';
  let cloudError = null;
  let sb = null;
  let db = null;
  let memoryDb = null;
  let realtimeChannel = null;
  const changeListeners = new Set();
  const authListeners = new Set();
  const adminListeners = new Set();

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                         */
  /* ------------------------------------------------------------------ */

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function fail(code, message) {
    const err = new Error(message || code);
    err.code = code;
    return err;
  }

  function unavailable() {
    return fail('cloud_unavailable', 'La base en ligne est indisponible. Vérifie ta connexion puis recharge la page.');
  }

  // Mode cloud pour le site réel, mode local uniquement pour demo.html.
  // En cas de panne Supabase, on refuse toute écriture locale : l'admin ne
  // doit jamais enregistrer dans le navigateur seulement.
  function choose(cloudFn, localFn) {
    if (mode === 'cloud') return cloudFn();
    if (mode === 'local') return localFn();
    return Promise.reject(unavailable());
  }

  function cloudConfigured() {
    return typeof CONFIG.supabaseUrl === 'string' && CONFIG.supabaseUrl.indexOf('https://') === 0
      && typeof CONFIG.supabaseAnonKey === 'string' && CONFIG.supabaseAnonKey.length > 20;
  }

  function readStorage(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  }
  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }
  function removeStorage(key) {
    try { window.localStorage.removeItem(key); } catch (_) { /* ignore */ }
  }

  // Signature légère des données locales : permet de savoir si elles ont déjà
  // été publiées vers Supabase, ou si elles ont changé depuis.
  function localDataSignature() {
    const raw = readStorage(DB_KEY);
    if (!raw) return '';
    return raw.length + ':' + raw.slice(0, 48) + ':' + raw.slice(-48);
  }
  function hasUnpublishedLocalData() {
    if (!readStorage(DB_KEY)) return false;
    return readStorage(LOCAL_PUBLISHED_KEY) !== localDataSignature();
  }

  function emitChange() {
    changeListeners.forEach(cb => { try { cb(); } catch (err) { console.error(err); } });
  }
  function emitAuth(session) {
    authListeners.forEach(cb => { try { cb(session); } catch (err) { console.error(err); } });
  }
  function emitAdmin(session) {
    adminListeners.forEach(cb => { try { cb(session); } catch (err) { console.error(err); } });
  }

  /* Hachage SHA-256 (Web Crypto) avec repli pour contextes non sécurisés.
     Rappel : en mode démo le stockage est local au navigateur ; ce hachage
     évite simplement de conserver le mot de passe en clair. */
  async function hashPassword(password, salt) {
    const input = salt + ':' + password;
    if (window.crypto && window.crypto.subtle) {
      try {
        const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (_) { /* repli ci-dessous */ }
    }
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function randomSalt() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || '').trim());
  }

  function sanitizeImageUrl(url) {
    if (!url) return null;
    const s = String(url).trim();
    if (!s) return null;
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(s)) return s;
    try {
      const u = new URL(s, window.location.href);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch (_) { /* URL invalide */ }
    return null;
  }

  function sanitizeHex(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value).toLowerCase() : fallback;
  }

  function sanitizeLink(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch (_) { /* ignore */ }
    return '';
  }

  function sanitizeProduct(data) {
    data = data || {};
    const category = CATEGORIES.includes(data.category) ? data.category : 'software';
    return {
      name: String(data.name || '').trim().slice(0, 80),
      description: String(data.description || '').trim().slice(0, 400),
      price: Math.max(0, Math.round((Number(data.price) || 0) * 100) / 100),
      category,
      inStock: data.inStock !== false && data.in_stock !== false,
      badge: ['new', 'promo'].includes(data.badge) ? data.badge : null,
      icon: (window.Icons ? Icons.normalize(data.icon) : 'box'),
      image: sanitizeImageUrl(data.image)
    };
  }

  function sanitizeReview(data) {
    data = data || {};
    let rating = Math.round(Number(data.rating) || 5);
    rating = Math.min(5, Math.max(1, rating));
    return {
      author: String(data.author || '').trim().slice(0, 50),
      role: String(data.role || '').trim().slice(0, 50),
      rating,
      text: String(data.text || '').trim().slice(0, 600),
      published: data.published !== false
    };
  }

  function sanitizeSettings(data) {
    data = data || {};
    const theme = data.theme || {};
    const num = (v, fallback, min, max) => {
      const n = Number(v);
      if (!isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, n));
    };
    return {
      siteName: String(data.siteName || "L'Ombre").trim().slice(0, 40) || "L'Ombre",
      heroEyebrow: String(data.heroEyebrow || '').trim().slice(0, 90),
      heroSubtitle: String(data.heroSubtitle || '').trim().slice(0, 240),
      discordLink: sanitizeLink(data.discordLink),
      theme: {
        violet: sanitizeHex(theme.violet, DEFAULT_THEME.violet),
        pink: sanitizeHex(theme.pink, DEFAULT_THEME.pink),
        amber: sanitizeHex(theme.amber, DEFAULT_THEME.amber),
        bg: sanitizeHex(theme.bg, DEFAULT_THEME.bg)
      },
      statSold: Math.round(num(data.statSold, 0, 0, 1e9)),
      statClients: Math.round(num(data.statClients, 0, 0, 1e9)),
      statDelivery: Math.round(num(data.statDelivery, 24, 0, 9999)),
      statUptime: Math.round(num(data.statUptime, 99.9, 0, 100) * 10) / 10
    };
  }

  /* ------------------------------------------------------------------ */
  /* Données de démonstration                                            */
  /* ------------------------------------------------------------------ */

  function seedProducts() {
    const now = Date.now();
    const day = 86400000;
    return [
      { id: 1, name: 'Netflix Premium 4K', description: 'Accès UHD 4 écrans simultanés, sans publicité, avec ton propre profil et un code PIN privé.', price: 5.99, category: 'streaming', inStock: true, badge: 'new', icon: 'play', image: null, createdAt: new Date(now - day * 1).toISOString() },
      { id: 2, name: 'Spotify Premium (1 mois)', description: 'Musique sans publicité, écoute hors connexion et qualité audio très haute sur tous tes appareils.', price: 3.49, category: 'streaming', inStock: true, badge: 'promo', icon: 'music', image: null, createdAt: new Date(now - day * 2).toISOString() },
      { id: 3, name: 'YouTube Premium', description: 'Vidéos sans publicité, lecture en arrière-plan et accès complet à YouTube Music.', price: 4.99, category: 'streaming', inStock: true, badge: null, icon: 'tv', image: null, createdAt: new Date(now - day * 3).toISOString() },
      { id: 4, name: 'VPN Secure+ (1 an)', description: 'Navigation chiffrée sur 5 appareils, serveurs rapides dans plus de 60 pays, sans journalisation.', price: 24.99, category: 'vpn', inStock: true, badge: 'promo', icon: 'shield', image: null, createdAt: new Date(now - day * 4).toISOString() },
      { id: 5, name: 'Template Dashboard Pro', description: 'Pack de composants UI premium pour créer des tableaux de bord modernes et responsives.', price: 12.99, category: 'software', inStock: true, badge: 'new', icon: 'chart', image: null, createdAt: new Date(now - day * 5).toISOString() },
      { id: 6, name: 'Pack Presets Lightroom', description: '40 presets professionnels pour sublimer tes photos en un clic, compatibles mobile et desktop.', price: 6.50, category: 'software', inStock: true, badge: null, icon: 'camera', image: null, createdAt: new Date(now - day * 6).toISOString() },
      { id: 7, name: 'Formation Motion Design', description: 'Cours vidéo complet, de débutant à avancé, avec fichiers sources et projets guidés.', price: 34.99, category: 'software', inStock: true, badge: 'new', icon: 'graduation', image: null, createdAt: new Date(now - day * 7).toISOString() },
      { id: 8, name: 'Espace Cloud Pro 500 Go', description: 'Compte de stockage cloud sécurisé avec synchronisation multi-appareils et partage de fichiers.', price: 15.00, category: 'accounts', inStock: true, badge: null, icon: 'cloud', image: null, createdAt: new Date(now - day * 8).toISOString() },
      { id: 9, name: 'Canva Pro (1 an)', description: 'Tous les templates premium, le retrait de fond magique et 1 To de stockage en ligne.', price: 19.99, category: 'accounts', inStock: true, badge: 'promo', icon: 'sparkles', image: null, createdAt: new Date(now - day * 9).toISOString() },
      { id: 10, name: 'ChatGPT Plus', description: 'Accès au modèle le plus avancé, réponses prioritaires et génération d’images incluse.', price: 17.99, category: 'accounts', inStock: true, badge: 'new', icon: 'rocket', image: null, createdAt: new Date(now - day * 10).toISOString() },
      { id: 11, name: 'Kit Icônes Vectorielles', description: 'Plus de 2000 icônes SVG modifiables, prêtes à l’emploi pour tes projets web et applications.', price: 9.00, category: 'software', inStock: false, badge: null, icon: 'shapes', image: null, createdAt: new Date(now - day * 11).toISOString() },
      { id: 12, name: 'Abonnement IPTV 4K', description: 'Plus de 12 000 chaînes en direct et un large catalogue de films et séries à la demande.', price: 8.99, category: 'streaming', inStock: true, badge: null, icon: 'monitor', image: null, createdAt: new Date(now - day * 12).toISOString() }
    ];
  }

  function seedReviews() {
    const now = Date.now();
    const day = 86400000;
    return [
      { id: 1, author: 'Lucas M.', role: 'Client fidèle', rating: 5, text: 'Commande passée à 22h, accès Netflix reçu en moins de 10 minutes. Sérieux et rapide, je recommande !', published: true, createdAt: new Date(now - day * 2).toISOString() },
      { id: 2, author: 'Emma R.', role: 'Cliente depuis 1 an', rating: 5, text: 'Toujours au top : des prix imbattables et un support très réactif sur Discord dès qu’on a une question.', published: true, createdAt: new Date(now - day * 5).toISOString() },
      { id: 3, author: 'Yanis B.', role: 'Gamer', rating: 4, text: 'Très bon service. La livraison a pris un peu plus de temps que prévu mais l’équipe m’a tenu informé à chaque étape.', published: true, createdAt: new Date(now - day * 8).toISOString() },
      { id: 4, author: 'Chloé D.', role: 'Étudiante', rating: 5, text: 'J’ai pris la licence VPN et Canva Pro : tout fonctionne parfaitement, pour bien moins cher qu’ailleurs.', published: true, createdAt: new Date(now - day * 12).toISOString() },
      { id: 5, author: 'Mehdi K.', role: 'Client vérifié', rating: 5, text: 'Explications claires, paiement simple via ticket, aucun souci. Je repasserai commande les yeux fermés.', published: true, createdAt: new Date(now - day * 16).toISOString() },
      { id: 6, author: 'Sarah L.', role: 'Photographe', rating: 5, text: 'Les presets Lightroom sont superbes et le pack a été livré instantanément. Merci pour le sérieux !', published: true, createdAt: new Date(now - day * 21).toISOString() }
    ];
  }

  function seedSettings() {
    return {
      siteName: "L'Ombre",
      heroEyebrow: 'Livraison rapide · 24/7',
      heroSubtitle: 'Des comptes premium et services numériques à prix avantageux, livrés rapidement via Discord.',
      discordLink: 'https://discord.gg/dM6uXnTu3B',
      theme: { violet: '#7fa2c4', pink: '#c3d4e1', amber: '#d2a979', bg: '#070a0f' },
      statSold: 14382,
      statClients: 3927,
      statDelivery: 24,
      statUptime: 99.9
    };
  }

  /* ------------------------------------------------------------------ */
  /* Adaptateur local (localStorage)                                     */
  /* ------------------------------------------------------------------ */

  function freshDb() {
    return {
      version: 1,
      nextProductId: 13,
      nextReviewId: 7,
      products: seedProducts(),
      reviews: seedReviews(),
      settings: seedSettings(),
      admin: null,
      users: []
    };
  }

  function getDb() {
    if (memoryDb) return memoryDb;
    if (db) return db;
    const raw = readStorage(DB_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.products) && Array.isArray(parsed.reviews) && parsed.settings && typeof parsed.settings === 'object') {
          parsed.users = Array.isArray(parsed.users) ? parsed.users : [];
          if (!Array.isArray(parsed.products) || !parsed.products.length) parsed.nextProductId = Math.max(parsed.nextProductId || 1, 1);
          db = parsed;
          return db;
        }
      } catch (_) { /* données corrompues → réinitialisation */ }
    }
    db = freshDb();
    writeStorage(DB_KEY, JSON.stringify(db));
    return db;
  }

  function persist() {
    const d = getDb();
    const ok = writeStorage(DB_KEY, JSON.stringify(d));
    if (!ok) {
      memoryDb = d;
      throw fail('storage_full', 'Stockage local plein ou indisponible. Retire une image produit ou réduis sa taille.');
    }
  }

  async function ensureLocalAdmin() {
    const d = getDb();
    const demo = CONFIG.demoAdmin || {};
    const email = String(demo.email || '').trim().toLowerCase();
    const password = String(demo.password || '');
    // Compte de démonstration injecté uniquement dans demo.html par
    // tools/build_demo.py (le site réel n'utilise jamais ce compte local).
    if (!email || !password) throw fail('demo_admin_missing', 'Compte de démonstration non configuré.');
    // Premier lancement, ou e-mail admin modifié : on (re)initialise
    // le compte admin local sans toucher aux produits, avis et réglages enregistrés.
    // Un mot de passe changé depuis le panneau admin reste, lui, conservé.
    if (d.admin && d.admin.email && d.admin.hash && d.admin.email === email) return d.admin;
    const salt = randomSalt();
    d.admin = { email, salt, hash: await hashPassword(password, salt) };
    writeStorage(DB_KEY, JSON.stringify(d));
    return d.admin;
  }

  async function localGetProducts() {
    return getDb().products.slice().sort((a, b) => a.id - b.id).map(clone);
  }

  async function localSaveProduct(data) {
    const d = getDb();
    const clean = sanitizeProduct(data);
    if (!clean.name) throw fail('name_required', 'Le nom du produit est obligatoire.');
    if (!clean.description) throw fail('description_required', 'La description est obligatoire.');
    const snapshot = clone(d.products);
    const snapshotNext = d.nextProductId;
    try {
      if (data.id) {
        const idx = d.products.findIndex(p => String(p.id) === String(data.id));
        if (idx === -1) throw fail('not_found', 'Produit introuvable.');
        d.products[idx] = Object.assign({}, d.products[idx], clean, { id: d.products[idx].id, createdAt: d.products[idx].createdAt || new Date().toISOString() });
        persist();
        emitChange();
        return clone(d.products[idx]);
      }
      const product = Object.assign({ id: d.nextProductId++, createdAt: new Date().toISOString() }, clean);
      d.products.push(product);
      persist();
      emitChange();
      return clone(product);
    } catch (err) {
      if (err && err.code === 'storage_full') {
        d.products = snapshot;
        d.nextProductId = snapshotNext;
      }
      throw err;
    }
  }

  async function localDeleteProduct(id) {
    const d = getDb();
    const before = d.products.length;
    d.products = d.products.filter(p => String(p.id) !== String(id));
    if (d.products.length === before) return false;
    persist();
    emitChange();
    return true;
  }

  async function localGetReviews() {
    return getDb().reviews.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).map(clone);
  }

  async function localSaveReview(data) {
    const d = getDb();
    const clean = sanitizeReview(data);
    if (!clean.author) throw fail('author_required', 'Le nom du client est obligatoire.');
    if (!clean.text) throw fail('text_required', 'Le témoignage est obligatoire.');
    if (data.id) {
      const idx = d.reviews.findIndex(r => String(r.id) === String(data.id));
      if (idx === -1) throw fail('not_found', 'Avis introuvable.');
      d.reviews[idx] = Object.assign({}, d.reviews[idx], clean, { id: d.reviews[idx].id });
      persist();
      emitChange();
      return clone(d.reviews[idx]);
    }
    const review = Object.assign({ id: d.nextReviewId++, createdAt: new Date().toISOString() }, clean);
    d.reviews.unshift(review);
    persist();
    emitChange();
    return clone(review);
  }

  async function localDeleteReview(id) {
    const d = getDb();
    const before = d.reviews.length;
    d.reviews = d.reviews.filter(r => String(r.id) !== String(id));
    if (d.reviews.length === before) return false;
    persist();
    emitChange();
    return true;
  }

  async function localGetSettings() {
    const d = getDb();
    const merged = sanitizeSettings(d.settings);
    return clone(merged);
  }

  async function localSaveSettings(partial) {
    const d = getDb();
    partial = partial || {};
    const merged = Object.assign({}, d.settings, partial, {
      theme: Object.assign({}, (d.settings && d.settings.theme) || {}, partial.theme || {})
    });
    const clean = sanitizeSettings(merged);
    const prev = d.settings;
    d.settings = clean;
    try { persist(); } catch (err) { d.settings = prev; throw err; }
    emitChange();
    return clone(clean);
  }

  async function localAdminLogin(email, password) {
    const d = getDb();
    const admin = await ensureLocalAdmin();
    const mail = String(email || '').trim().toLowerCase();
    const okMail = mail === String(admin.email).toLowerCase();
    const hash = await hashPassword(String(password || ''), admin.salt);
    if (!okMail || hash !== admin.hash) throw fail('bad_credentials', 'E-mail ou mot de passe incorrect.');
    writeStorage(ADMIN_SESSION_KEY, JSON.stringify({ email: admin.email, at: Date.now() }));
    return { email: admin.email };
  }

  async function localAdminLogout() {
    removeStorage(ADMIN_SESSION_KEY);
  }

  async function localGetAdminSession() {
    const raw = readStorage(ADMIN_SESSION_KEY);
    if (!raw) return null;
    try {
      const session = JSON.parse(raw);
      const admin = await ensureLocalAdmin();
      if (session && session.email && String(session.email).toLowerCase() === String(admin.email).toLowerCase()) {
        return { email: admin.email };
      }
    } catch (_) { /* ignore */ }
    return null;
  }

  async function localChangeAdminPassword(current, next) {
    next = String(next || '');
    if (next.length < 8) throw fail('password_short', 'Le nouveau mot de passe doit contenir au moins 8 caractères.');
    const d = getDb();
    const admin = await ensureLocalAdmin();
    const currentHash = await hashPassword(String(current || ''), admin.salt);
    if (currentHash !== admin.hash) throw fail('bad_current', 'Mot de passe actuel incorrect.');
    const salt = randomSalt();
    d.admin = { email: admin.email, salt, hash: await hashPassword(next, salt) };
    persist();
    return true;
  }

  function localUserSession(user) {
    return { email: user.email, createdAt: user.createdAt || null };
  }

  async function localCustomerSignUp(email, password) {
    const mail = String(email || '').trim().toLowerCase();
    const pwd = String(password || '');
    if (!isEmail(mail)) throw fail('invalid_email', 'Adresse e-mail invalide.');
    if (pwd.length < 6) throw fail('password_short', 'Le mot de passe doit contenir au moins 6 caractères.');
    const d = getDb();
    if (d.users.some(u => u.email === mail)) throw fail('account_exists', 'Un compte existe déjà avec cet e-mail.');
    const salt = randomSalt();
    const user = { email: mail, salt, hash: await hashPassword(pwd, salt), createdAt: new Date().toISOString() };
    d.users.push(user);
    try { persist(); } catch (err) { d.users.pop(); throw err; }
    writeStorage(CUSTOMER_SESSION_KEY, JSON.stringify({ email: mail, at: Date.now() }));
    const session = localUserSession(user);
    emitAuth(session);
    return session;
  }

  async function localCustomerSignIn(email, password) {
    const mail = String(email || '').trim().toLowerCase();
    const pwd = String(password || '');
    if (!isEmail(mail)) throw fail('invalid_email', 'Adresse e-mail invalide.');
    const d = getDb();
    const user = d.users.find(u => u.email === mail);
    if (!user) throw fail('bad_credentials', 'E-mail ou mot de passe incorrect.');
    const hash = await hashPassword(pwd, user.salt);
    if (hash !== user.hash) throw fail('bad_credentials', 'E-mail ou mot de passe incorrect.');
    writeStorage(CUSTOMER_SESSION_KEY, JSON.stringify({ email: mail, at: Date.now() }));
    const session = localUserSession(user);
    emitAuth(session);
    return session;
  }

  async function localCustomerSignOut() {
    removeStorage(CUSTOMER_SESSION_KEY);
    emitAuth(null);
  }

  async function localGetCustomerSession() {
    const raw = readStorage(CUSTOMER_SESSION_KEY);
    if (!raw) return null;
    try {
      const session = JSON.parse(raw);
      if (!session || !session.email) return null;
      const user = getDb().users.find(u => u.email === String(session.email).toLowerCase());
      if (!user) return null;
      return localUserSession(user);
    } catch (_) { return null; }
  }

  /* ------------------------------------------------------------------ */
  /* Images                                                              */
  /* ------------------------------------------------------------------ */

  function readImageAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(fail('bad_file', 'Aucun fichier sélectionné.'));
      const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      if (allowed.indexOf(file.type) === -1) return reject(fail('bad_type', 'Format non supporté (JPG, PNG, WebP ou GIF).'));
      if (file.size > IMAGE_MAX_BYTES) return reject(fail('too_large', 'Image trop volumineuse (5 Mo maximum).'));
      const reader = new FileReader();
      reader.onerror = () => reject(fail('read_error', "Impossible de lire l'image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(fail('bad_image', "Le fichier n'est pas une image valide."));
        img.onload = () => {
          try {
            const maxDim = 1200;
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            const ratio = Math.min(1, maxDim / Math.max(w, h));
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            let out = canvas.toDataURL('image/webp', 0.82);
            if (out.indexOf('data:image/webp') !== 0) out = canvas.toDataURL('image/jpeg', 0.82);
            resolve(out);
          } catch (_) {
            reject(fail('process_error', "Impossible de traiter l'image."));
          }
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }


  /* ------------------------------------------------------------------ */
  /* Adaptateur cloud (Supabase)                                         */
  /* ------------------------------------------------------------------ */

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-lombre="supabase"]');
      if (existing) {
        if (window.supabase && window.supabase.createClient) return resolve();
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error('Supabase introuvable.')));
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.setAttribute('data-lombre', 'supabase');
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Impossible de charger la librairie Supabase.'));
      document.head.appendChild(s);
    });
  }

  async function cloudInit() {
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    if (!window.supabase || !window.supabase.createClient) throw new Error('Librairie Supabase indisponible.');
    sb = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    // Contrôle du schéma AVANT d'activer le temps réel et l'écoute Auth :
    // en cas de base incomplète, l'application affiche un écran d'erreur clair
    // (aucune donnée n'est enregistrée dans le navigateur).
    await cloudHealthCheck();
    try {
      realtimeChannel = sb.channel('lombre-realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => emitChange())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => emitChange())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => emitChange())
        .subscribe();
    } catch (err) { console.warn('[L\'Ombre] Temps réel indisponible :', err); }
    sb.auth.onAuthStateChange((_event, session) => {
      emitAuth(session && session.user ? cloudMapUser(session.user) : null);
    });
  }

  // Vérifie que le schéma attendu est bien installé avant de basculer en cloud.
  // Sans ce contrôle, une table manquante ferait échouer chaque chargement du
  // site et donnerait l'impression que « plus rien ne fonctionne ».
  async function cloudHealthCheck() {
    const tables = ['products', 'reviews', 'site_settings'];
    for (const table of tables) {
      const { error } = await sb.from(table).select('id').limit(1);
      if (error) throw new Error(`Table « ${table} » indisponible : ${error.message}`);
    }
  }

  function friendly(message) {
    const msg = String(message || '');
    if (/invalid login credentials/i.test(msg)) return 'E-mail ou mot de passe incorrect.';
    if (/user already registered|already been registered/i.test(msg)) return 'Un compte existe déjà avec cet e-mail.';
    if (/email not confirmed/i.test(msg)) return 'Confirme ton adresse e-mail avant de te connecter.';
    if (/failed to fetch|networkerror|load failed/i.test(msg)) return 'Connexion au serveur impossible. Vérifie ta connexion.';
    if (/row-level security/i.test(msg)) return "Action refusée : ce compte n'a pas les droits nécessaires (RLS).";
    if (/does not exist|schema cache/i.test(msg)) return 'Table manquante : exécute supabase/setup.sql dans ton projet Supabase.';
    if (/payload too large|maximum allowed size|exceeded/i.test(msg)) return 'Image trop volumineuse (5 Mo maximum).';
    if (/password should be/i.test(msg)) return 'Le mot de passe doit contenir au moins 8 caractères.';
    return msg || 'Une erreur est survenue.';
  }

  function cloudMapUser(user) {
    return { email: user.email || '', createdAt: user.created_at || null, id: user.id || null };
  }

  function mapProductFromDb(row) {
    return {
      id: row.id,
      name: row.name || '',
      description: row.description || '',
      price: Number(row.price) || 0,
      category: CATEGORIES.includes(row.category) ? row.category : 'software',
      inStock: row.in_stock !== false,
      badge: ['new', 'promo'].includes(row.badge) ? row.badge : null,
      icon: (window.Icons ? Icons.normalize(row.icon) : 'box'),
      image: sanitizeImageUrl(row.image),
      createdAt: row.created_at || null
    };
  }

  function productToDb(product) {
    return {
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      in_stock: product.inStock,
      badge: product.badge || null,
      icon: product.icon || 'box',
      image: product.image || null
    };
  }

  function mapReviewFromDb(row) {
    return {
      id: row.id,
      author: row.author || '',
      role: row.role || '',
      rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
      text: row.text || '',
      published: row.published !== false,
      createdAt: row.created_at || null
    };
  }

  function reviewToDb(review) {
    return { author: review.author, role: review.role, rating: review.rating, text: review.text, published: review.published };
  }

  function mapSettingsFromDb(row) {
    if (!row) return null;
    return sanitizeSettings({
      siteName: row.site_name,
      heroEyebrow: row.hero_eyebrow,
      heroSubtitle: row.hero_subtitle,
      discordLink: row.discord_link,
      theme: { violet: row.violet, pink: row.pink, amber: row.amber, bg: row.bg },
      statSold: row.stat_sold,
      statClients: row.stat_clients,
      statDelivery: row.stat_delivery,
      statUptime: row.stat_uptime
    });
  }

  function settingsToDb(s) {
    return {
      site_name: s.siteName,
      hero_eyebrow: s.heroEyebrow,
      hero_subtitle: s.heroSubtitle,
      hero_title: 'Bienvenue sur ' + s.siteName,
      discord_link: s.discordLink || null,
      violet: s.theme.violet,
      pink: s.theme.pink,
      amber: s.theme.amber,
      bg: s.theme.bg,
      stat_sold: s.statSold,
      stat_clients: s.statClients,
      stat_delivery: s.statDelivery,
      stat_uptime: s.statUptime
    };
  }

  async function cloudGetProducts() {
    const { data, error } = await sb.from('products').select('*').order('id', { ascending: true });
    if (error) { console.warn('[L\'Ombre] Lecture produits :', error.message); return []; }
    return (data || []).map(mapProductFromDb);
  }

  async function cloudSaveProduct(data) {
    const clean = sanitizeProduct(data);
    if (!clean.name) throw fail('name_required', 'Le nom du produit est obligatoire.');
    if (!clean.description) throw fail('description_required', 'La description est obligatoire.');
    const row = productToDb(clean);
    let res;
    if (data.id) res = await sb.from('products').update(row).eq('id', data.id).select().single();
    else res = await sb.from('products').insert(row).select().single();
    if (res.error) throw new Error(friendly(res.error.message));
    return mapProductFromDb(res.data);
  }

  async function cloudDeleteProduct(id) {
    const { error } = await sb.from('products').delete().eq('id', id);
    if (error) throw new Error(friendly(error.message));
    return true;
  }

  async function cloudGetReviews() {
    const { data, error } = await sb.from('reviews').select('*').order('created_at', { ascending: false });
    if (error) { console.warn('[L\'Ombre] Lecture avis :', error.message); return []; }
    return (data || []).map(mapReviewFromDb);
  }

  async function cloudSaveReview(data) {
    const clean = sanitizeReview(data);
    if (!clean.author) throw fail('author_required', 'Le nom du client est obligatoire.');
    if (!clean.text) throw fail('text_required', 'Le témoignage est obligatoire.');
    const row = reviewToDb(clean);
    let res;
    if (data.id) res = await sb.from('reviews').update(row).eq('id', data.id).select().single();
    else res = await sb.from('reviews').insert(row).select().single();
    if (res.error) throw new Error(friendly(res.error.message));
    return mapReviewFromDb(res.data);
  }

  async function cloudDeleteReview(id) {
    const { error } = await sb.from('reviews').delete().eq('id', id);
    if (error) throw new Error(friendly(error.message));
    return true;
  }

  async function cloudGetSettings() {
    const { data, error } = await sb.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (error) { console.warn('[L\'Ombre] Lecture réglages :', error.message); return null; }
    return mapSettingsFromDb(data);
  }

  async function cloudSaveSettings(partial) {
    const current = (await cloudGetSettings()) || sanitizeSettings({});
    partial = partial || {};
    const merged = sanitizeSettings(Object.assign({}, current, partial, {
      theme: Object.assign({}, current.theme, partial.theme || {})
    }));
    const { data, error } = await sb.from('site_settings').upsert(Object.assign({ id: 1 }, settingsToDb(merged)), { onConflict: 'id' }).select().single();
    if (error) throw new Error(friendly(error.message));
    emitChange();
    return mapSettingsFromDb(data) || merged;
  }

  async function cloudUploadImage(file) {
    if (!file) throw fail('bad_file', 'Aucun fichier sélectionné.');
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (allowed.indexOf(file.type) === -1) throw fail('bad_type', 'Format non supporté (JPG, PNG, WebP ou GIF).');
    if (file.size > IMAGE_MAX_BYTES) throw fail('too_large', 'Image trop volumineuse (5 Mo maximum).');
    const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = 'products/' + Date.now() + '-' + randomSalt().slice(0, 10) + '.' + rawExt;
    const { error } = await sb.storage.from('product-images').upload(path, file, { cacheControl: '31536000', upsert: false });
    if (error) throw new Error(friendly(error.message));
    const { data } = sb.storage.from('product-images').getPublicUrl(path);
    return data.publicUrl;
  }

  async function cloudAdminLogin(email, password) {
    const mail = String(email || '').trim();
    const { data, error } = await sb.auth.signInWithPassword({ email: mail, password: String(password || '') });
    if (error) throw fail('bad_credentials', friendly(error.message));
    const user = data && data.user;
    if (!user) throw fail('bad_credentials', 'E-mail ou mot de passe incorrect.');
    const { data: staff, error: staffError } = await sb.from('staff_members').select('user_id').eq('user_id', user.id).maybeSingle();
    if (staffError) {
      await sb.auth.signOut();
      throw new Error(friendly(staffError.message));
    }
    if (!staff) {
      await sb.auth.signOut();
      throw fail('not_staff', "Ce compte n'a pas les droits d'administration.");
    }
    return { email: user.email || mail };
  }

  async function cloudAdminLogout() {
    await sb.auth.signOut();
  }

  async function cloudGetAdminSession() {
    try {
      const { data } = await sb.auth.getSession();
      const session = data && data.session;
      if (!session || !session.user) return null;
      const { data: staff, error } = await sb.from('staff_members').select('user_id').eq('user_id', session.user.id).maybeSingle();
      if (error) { console.warn('[L\'Ombre] Vérification staff :', error.message); return null; }
      if (!staff) return null;
      return { email: session.user.email || '' };
    } catch (_) { return null; }
  }

  async function cloudChangeAdminPassword(_current, next) {
    next = String(next || '');
    if (next.length < 8) throw fail('password_short', 'Le nouveau mot de passe doit contenir au moins 8 caractères.');
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) throw new Error(friendly(error.message));
    return true;
  }

  async function cloudGetCustomerSession() {
    try {
      const { data } = await sb.auth.getSession();
      const session = data && data.session;
      return session && session.user ? cloudMapUser(session.user) : null;
    } catch (_) { return null; }
  }

  async function cloudCustomerSignUp(email, password) {
    const mail = String(email || '').trim().toLowerCase();
    const pwd = String(password || '');
    if (!isEmail(mail)) throw fail('invalid_email', 'Adresse e-mail invalide.');
    if (pwd.length < 6) throw fail('password_short', 'Le mot de passe doit contenir au moins 6 caractères.');
    const { data, error } = await sb.auth.signUp({ email: mail, password: pwd, options: { emailRedirectTo: window.location.origin + window.location.pathname } });
    if (error) {
      if (/already registered/i.test(error.message)) throw fail('account_exists', friendly(error.message));
      throw new Error(friendly(error.message));
    }
    if (data && data.session && data.user) return cloudMapUser(data.user);
    if (data && data.user && !data.session) return { email: mail, createdAt: data.user.created_at || null, needsConfirmation: true };
    return null;
  }

  async function cloudCustomerSignIn(email, password) {
    const mail = String(email || '').trim().toLowerCase();
    const pwd = String(password || '');
    if (!isEmail(mail)) throw fail('invalid_email', 'Adresse e-mail invalide.');
    const { data, error } = await sb.auth.signInWithPassword({ email: mail, password: pwd });
    if (error) throw fail('bad_credentials', friendly(error.message));
    return data && data.user ? cloudMapUser(data.user) : null;
  }

  async function cloudCustomerSignOut() {
    await sb.auth.signOut();
  }

  async function cloudSignInWithProvider(provider) {
    const { error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
    if (error) throw new Error(friendly(error.message));
    return true;
  }

  // Copie d'anciennes données locales (stockées avant l'activation de Supabase)
  // vers la base en ligne. Les produits sont dédupliqués par nom et les avis
  // par auteur + texte, pour pouvoir cliquer plusieurs fois sans créer de doublons.
  async function cloudPublishLocalData() {
    const local = getDb();
    const [cloudProducts, cloudReviews] = await Promise.all([cloudGetProducts(), cloudGetReviews()]);

    const productKey = p => String((p && p.name) || '').trim().toLowerCase();
    const knownProducts = new Set(cloudProducts.map(productKey));
    const products = (local.products || [])
      .filter(p => p && p.name && p.description && !knownProducts.has(productKey(p)))
      .slice(0, 200)
      .map(p => productToDb(sanitizeProduct(p)));
    if (products.length) {
      const { error } = await sb.from('products').insert(products);
      if (error) throw new Error(friendly(error.message));
    }

    const reviewKey = r => String((r && r.author) || '').trim().toLowerCase()
      + '|' + String((r && r.text) || '').trim().toLowerCase();
    const knownReviews = new Set(cloudReviews.map(reviewKey));
    const reviews = (local.reviews || [])
      .filter(r => r && r.author && r.text && !knownReviews.has(reviewKey(r)))
      .slice(0, 300)
      .map(r => reviewToDb(sanitizeReview(r)));
    if (reviews.length) {
      const { error } = await sb.from('reviews').insert(reviews);
      if (error) throw new Error(friendly(error.message));
    }

    await cloudSaveSettings(local.settings || {});
    writeStorage(LOCAL_PUBLISHED_KEY, localDataSignature());
    emitChange();
    return { products: products.length, reviews: reviews.length };
  }

  /* ------------------------------------------------------------------ */
  /* Export / import / réinitialisation                                  */
  /* ------------------------------------------------------------------ */

  async function exportData() {
    if (mode === 'error') throw unavailable();
    if (mode === 'cloud') {
      const [products, reviews, settings] = await Promise.all([cloudGetProducts(), cloudGetReviews(), cloudGetSettings()]);
      return { app: 'lombre-store', version: 1, exportedAt: new Date().toISOString(), products, reviews, settings: settings || sanitizeSettings({}) };
    }
    const d = getDb();
    return { app: 'lombre-store', version: 1, exportedAt: new Date().toISOString(), products: clone(d.products), reviews: clone(d.reviews), settings: clone(sanitizeSettings(d.settings)) };
  }

  async function importData(payload) {
    if (mode === 'error') throw unavailable();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw fail('bad_file', 'Fichier de sauvegarde invalide.');
    const hasProducts = Array.isArray(payload.products);
    const hasReviews = Array.isArray(payload.reviews);
    const hasSettings = payload.settings && typeof payload.settings === 'object';
    if (!hasProducts && !hasReviews && !hasSettings) throw fail('bad_file', 'Fichier de sauvegarde invalide.');
    if (mode === 'cloud') {
      if (hasSettings) await cloudSaveSettings(payload.settings);
      if (hasProducts && payload.products.length) {
        const rows = payload.products.slice(0, 200).map(p => productToDb(sanitizeProduct(p))).filter(p => p.name && p.description);
        if (rows.length) {
          const { error } = await sb.from('products').insert(rows);
          if (error) throw new Error(friendly(error.message));
        }
      }
      if (hasReviews && payload.reviews.length) {
        const rows = payload.reviews.slice(0, 300).map(r => reviewToDb(sanitizeReview(r))).filter(r => r.author && r.text);
        if (rows.length) {
          const { error } = await sb.from('reviews').insert(rows);
          if (error) throw new Error(friendly(error.message));
        }
      }
      emitChange();
      return true;
    }
    const d = getDb();
    const snapshot = clone(d);
    try {
      if (hasProducts) {
        d.products = payload.products.slice(0, 200).map((p, i) => Object.assign({ id: i + 1, createdAt: p.createdAt || new Date().toISOString() }, sanitizeProduct(p))).filter(p => p.name && p.description);
        d.nextProductId = d.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
      }
      if (hasReviews) {
        d.reviews = payload.reviews.slice(0, 300).map((r, i) => Object.assign({ id: i + 1, createdAt: r.createdAt || new Date().toISOString() }, sanitizeReview(r))).filter(r => r.author && r.text);
        d.nextReviewId = d.reviews.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
      }
      if (hasSettings) {
        d.settings = sanitizeSettings(Object.assign({}, d.settings, payload.settings, {
          theme: Object.assign({}, (d.settings && d.settings.theme) || {}, payload.settings.theme || {})
        }));
      }
      persist();
    } catch (err) {
      Object.keys(snapshot).forEach(k => { d[k] = snapshot[k]; });
      throw err;
    }
    emitChange();
    return true;
  }

  async function resetData() {
    if (mode === 'error') throw unavailable();
    if (mode === 'cloud') throw fail('cloud_reset', 'La réinitialisation de démonstration est désactivée en mode production.');
    const d = getDb();
    const snapshot = clone(d);
    d.products = seedProducts();
    d.reviews = seedReviews();
    d.settings = seedSettings();
    d.nextProductId = 13;
    d.nextReviewId = 7;
    try { persist(); } catch (err) { Object.keys(snapshot).forEach(k => { d[k] = snapshot[k]; }); throw err; }
    emitChange();
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* API publique                                                        */
  /* ------------------------------------------------------------------ */

  const api = {
    mode: 'init',
    isCloud: false,
    cloudError: null,
    CATEGORIES: CATEGORIES.slice(),
    DEFAULT_THEME: Object.assign({}, DEFAULT_THEME),

    async init() {
      cloudError = null;
      api.cloudError = null;
      let demoMode = false;
      try { demoMode = window.LOMBRE_DEMO_MODE === true; } catch (_) { demoMode = false; }

      // Démo autonome uniquement (demo.html) : stockage local volontaire.
      if (demoMode) {
        mode = 'local';
        api.mode = 'local';
        api.isCloud = false;
        getDb();
        await ensureLocalAdmin();
        return api.mode;
      }

      // Site réel : Supabase obligatoire, aucun repli local.
      if (!cloudConfigured()) {
        cloudError = 'Supabase n\'est pas configuré (assets/js/config.js).';
        api.cloudError = cloudError;
        mode = 'error';
        api.mode = 'error';
        api.isCloud = false;
        console.error('[L\'Ombre] ' + cloudError);
        return api.mode;
      }

      try {
        await cloudInit();
        mode = 'cloud';
        api.mode = 'cloud';
        api.isCloud = true;
        return api.mode;
      } catch (err) {
        cloudError = err && err.message ? err.message : String(err);
        api.cloudError = cloudError;
        if (sb && sb.auth && typeof sb.auth.stopAutoRefresh === 'function') {
          try { sb.auth.stopAutoRefresh(); } catch (_) { /* ignore */ }
        }
        sb = null;
        mode = 'error';
        api.mode = 'error';
        api.isCloud = false;
        console.error('[L\'Ombre] Base en ligne indisponible :', err);
        return api.mode;
      }
    },

    getDefaults() {
      return { products: seedProducts(), reviews: seedReviews(), settings: seedSettings() };
    },

    // D'anciennes données locales (d'avant Supabase) existent-elles dans ce
    // navigateur ? Sert uniquement à proposer leur copie vers la base en ligne.
    hasLocalData() { return hasUnpublishedLocalData(); },

    onChange(cb) { changeListeners.add(cb); return () => changeListeners.delete(cb); },
    onAuthChange(cb) { authListeners.add(cb); return () => authListeners.delete(cb); },
    onAdminChange(cb) { adminListeners.add(cb); return () => adminListeners.delete(cb); },

    getProducts() { return choose(cloudGetProducts, localGetProducts); },
    saveProduct(data) { return choose(() => cloudSaveProduct(data), () => localSaveProduct(data)); },
    deleteProduct(id) { return choose(() => cloudDeleteProduct(id), () => localDeleteProduct(id)); },

    getReviews() { return choose(cloudGetReviews, localGetReviews); },
    saveReview(data) { return choose(() => cloudSaveReview(data), () => localSaveReview(data)); },
    deleteReview(id) { return choose(() => cloudDeleteReview(id), () => localDeleteReview(id)); },

    getSettings() {
      if (mode === 'error') return Promise.reject(unavailable());
      if (mode === 'cloud') return cloudGetSettings().then(s => s || sanitizeSettings({}));
      return localGetSettings();
    },
    saveSettings(partial) { return choose(() => cloudSaveSettings(partial), () => localSaveSettings(partial)); },

    uploadImage(file) { return choose(() => cloudUploadImage(file), () => readImageAsDataUrl(file)); },

    publishLocalData() {
      if (mode !== 'cloud') return Promise.reject(fail('not_cloud', 'Le mode partagé Supabase doit être actif pour publier les données locales.'));
      return cloudPublishLocalData();
    },

    adminLogin(email, password) {
      if (mode === 'error') return Promise.reject(unavailable());
      const run = mode === 'cloud' ? cloudAdminLogin(email, password) : localAdminLogin(email, password);
      return run.then(session => { emitAdmin(session); return session; });
    },
    adminLogout() {
      if (mode === 'error') return Promise.reject(unavailable());
      const run = mode === 'cloud' ? cloudAdminLogout() : localAdminLogout();
      return run.then(() => { emitAdmin(null); });
    },
    getAdminSession() { return choose(cloudGetAdminSession, localGetAdminSession); },
    changeAdminPassword(current, next) { return choose(() => cloudChangeAdminPassword(current, next), () => localChangeAdminPassword(current, next)); },

    customerSignUp(email, password) { return choose(() => cloudCustomerSignUp(email, password), () => localCustomerSignUp(email, password)); },
    customerSignIn(email, password) { return choose(() => cloudCustomerSignIn(email, password), () => localCustomerSignIn(email, password)); },
    customerSignOut() { return choose(cloudCustomerSignOut, localCustomerSignOut); },
    getCustomerSession() { return choose(cloudGetCustomerSession, localGetCustomerSession); },
    signInWithProvider(provider) {
      if (mode === 'cloud') return cloudSignInWithProvider(provider);
      if (mode === 'error') return Promise.reject(unavailable());
      return Promise.reject(fail('demo_provider', 'Disponible uniquement en production (Supabase).'));
    },

    exportData,
    importData,
    resetData
  };

  return api;
})();
