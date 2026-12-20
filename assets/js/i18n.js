/* ==========================================================================
   L'OMBRE — TRADUCTIONS (FR / EN)
   --------------------------------------------------------------------------
   Chaque élément traduisible porte data-i18n="cle" (texte) ou
   data-i18n-placeholder="cle" (attribut placeholder).
   Pour ajouter une langue : dupliquer le bloc "fr", traduire, puis ajouter
   le code dans LANGS avec son libellé et son drapeau.
   ========================================================================== */

const translations = {
  fr: {
    skip: "Aller au contenu",
    nav_home: "Accueil",
    nav_products: "Produits",
    nav_reviews: "Avis",
    nav_faq: "FAQ",
    nav_discord: "Discord",
    nav_login: "Connexion",
    nav_account: "Mon compte",
    nav_admin: "Admin",

    hero_title_prefix: "Bienvenue sur",
    hero_eyebrow: "Livraison rapide · 24/7",
    hero_subtitle: "Des comptes premium et services numériques à prix avantageux, livrés rapidement via Discord.",
    hero_cta_products: "Voir les produits",
    hero_cta_discord: "Rejoindre le Discord",
    hero_trust_1: "Livraison rapide",
    hero_trust_2: "Support 7j/7",
    hero_trust_3: "Prix imbattables",
    hero_float_1_title: "Livraison rapide",
    hero_float_1_text: "Commande traitée en quelques minutes",
    hero_float_2_title: "Note moyenne 4,9/5",
    hero_float_2_text: "Par nos clients sur Discord",

    stat_sold: "Produits vendus",
    stat_clients: "Clients satisfaits",
    stat_delivery: "Délai de livraison",
    stat_uptime: "Disponibilité",

    why_eyebrow: "Nos engagements",
    why_title: "Pourquoi nous choisir ?",
    why_subtitle: "Une boutique simple, rapide et transparente, pensée pour te faire gagner du temps.",
    why_1_title: "Livraison rapide",
    why_1_text: "Ton accès est préparé et transmis rapidement après ta commande sur Discord.",
    why_2_title: "Support disponible",
    why_2_text: "Une équipe réactive sur Discord pour répondre à toutes tes questions.",
    why_3_title: "Prix avantageux",
    why_3_text: "Des tarifs pensés pour rester accessibles, sans sacrifier la qualité.",
    why_4_title: "Commande simple",
    why_4_text: "Un ticket Discord suffit : pas de compte bancaire à saisir sur le site.",

    products_eyebrow: "Catalogue",
    products_title: "Nos produits",
    products_subtitle: "Parcours la sélection, puis rejoins le Discord pour commander.",
    ticket_banner: "Ce site présente nos produits — la commande et le paiement se font uniquement sur Discord, via un ticket.",
    ticket_banner_cta: "Ouvrir un ticket",
    search_placeholder: "Rechercher un produit...",
    filter_all: "Tous",
    filter_streaming: "Streaming",
    filter_vpn: "VPN",
    filter_software: "Logiciels",
    filter_accounts: "Comptes",
    no_results_title: "Aucun produit trouvé",
    no_results: "Aucun produit ne correspond à ta recherche.",
    reset_filters: "Réinitialiser les filtres",
    cat_streaming: "Streaming",
    cat_vpn: "VPN",
    cat_software: "Logiciels",
    cat_accounts: "Comptes",
    stock_in: "En stock",
    stock_out: "Rupture",
    badge_new: "Nouveau",
    badge_promo: "Promo",
    product_order: "Commander sur Discord",
    product_order_short: "Commander",
    product_unavailable: "Indisponible",
    product_ticket_hint: "Commande et paiement via un ticket Discord.",
    product_view: "Aperçu rapide",

    reviews_eyebrow: "Témoignages",
    reviews_title: "Ce que disent nos clients",
    reviews_subtitle: "Des retours réels de clients satisfaits de leur expérience L'Ombre.",
    reviews_empty_title: "Pas encore d'avis",
    reviews_empty_text: "Les premiers avis de vrais clients s'afficheront ici dès qu'ils seront disponibles.",
    reviews_empty_cta: "Laisser un avis sur Discord",
    reviews_based_on: "Basé sur {count} avis vérifiés",
    review_verified: "Achat vérifié",

    faq_eyebrow: "Questions fréquentes",
    faq_title: "FAQ",
    faq_subtitle: "Tout ce qu'il faut savoir avant de passer commande.",
    faq_cta_title: "Une autre question ?",
    faq_cta_text: "Notre équipe te répond avec plaisir sur Discord, tous les jours.",
    faq_cta_btn: "Ouvrir un ticket",
    faq_q1: "Comment recevoir mon produit ?",
    faq_a1: "Rejoins notre Discord et ouvre un ticket dans la catégorie commande : notre équipe s'occupe du reste après validation du paiement.",
    faq_q2: "Quels moyens de paiement acceptez-vous ?",
    faq_a2: "Les moyens de paiement sont indiqués directement dans le ticket Discord au moment de la commande.",
    faq_q3: "Le support est-il disponible ?",
    faq_a3: "Oui, notre équipe est disponible sur Discord tous les jours pour répondre à tes questions.",
    faq_q4: "Puis-je payer directement sur le site ?",
    faq_a4: "Non, ce site sert uniquement à présenter le catalogue. Toute commande et tout paiement se font via un ticket sur notre Discord.",

    cta_eyebrow: "Prêt à commander ?",
    cta_title: "Rejoins la communauté L'Ombre",
    cta_text: "Ouvre un ticket sur notre Discord, notre équipe te répond en quelques minutes et te livre ton accès rapidement.",
    cta_btn: "Rejoindre le Discord",
    cta_btn_2: "Parcourir le catalogue",

    footer_tagline: "Produits et services numériques, présentés ici, commandés sur Discord.",
    footer_discord: "Rejoindre le Discord",
    footer_nav_title: "Navigation",
    footer_info_title: "Informations",
    footer_contact: "Contact",
    footer_terms: "Conditions d'utilisation",
    footer_privacy: "Politique de confidentialité",
    footer_rights: "Tous droits réservés.",

    auth_login_title: "Connexion",
    auth_login_subtitle: "Accède à ton compte L'Ombre.",
    auth_signup_title: "Créer un compte",
    auth_signup_subtitle: "Rejoins L'Ombre en quelques secondes.",
    auth_google: "Continuer avec Google",
    auth_discord: "Continuer avec Discord",
    auth_or: "ou",
    auth_email: "Adresse e-mail",
    auth_password: "Mot de passe",
    auth_submit_login: "Se connecter",
    auth_submit_signup: "Créer mon compte",
    auth_switch_to_signup: "Pas encore de compte ?",
    auth_switch_to_signup_btn: "Créer un compte",
    auth_switch_to_login: "Déjà un compte ?",
    auth_switch_to_login_btn: "Se connecter",
    auth_demo_note: "Mode démo : les comptes sont stockés localement dans ton navigateur.",
    auth_account_title: "Mon compte",
    auth_since: "Membre depuis",
    auth_logout: "Se déconnecter",
    account_continue: "Continuer mes achats",
    account_role_admin: "Administrateur",
    account_admin_open: "Panneau d'administration",
    auth_fields_required: "Merci de remplir tous les champs.",
    auth_invalid_email: "Adresse e-mail invalide.",
    auth_password_short: "Le mot de passe doit contenir au moins 6 caractères.",
    auth_account_exists: "Un compte existe déjà avec cet e-mail.",
    auth_bad_credentials: "E-mail ou mot de passe incorrect.",
    auth_account_created: "Compte créé. Bienvenue chez L'Ombre !",
    auth_confirm_email: "Compte créé. Vérifie ta boîte mail pour confirmer ton adresse.",
    auth_logged_in: "Connexion réussie. Content de te revoir !",
    auth_admin_logged_in: "Connexion administrateur réussie.",
    auth_admin_email_reserved: "Cet e-mail est réservé à l'administrateur.",
    admin_login_required: "Connecte-toi avec ton compte administrateur pour ouvrir le panneau.",
    auth_logged_out: "Tu es déconnecté.",
    auth_google_soon: "La connexion Google sera disponible en production (Supabase).",
    auth_discord_soon: "La connexion Discord sera disponible en production (Supabase).",
    link_invalid: "Le lien Discord n'est pas encore configuré.",

    legal_terms_title: "Conditions d'utilisation",
    legal_terms_p1: "L'Ombre est une vitrine de présentation de produits et services numériques. Aucun paiement n'est effectué sur ce site : toute commande est passée via un ticket sur notre serveur Discord.",
    legal_terms_p2: "Les prix affichés sont donnés à titre indicatif et peuvent évoluer. La disponibilité des produits est mise à jour régulièrement mais peut varier entre deux actualisations.",
    legal_terms_p3: "Toute utilisation frauduleuse du site, des produits ou des services entraîne le refus de la commande et peut conduire à un bannissement du serveur Discord.",
    legal_privacy_title: "Politique de confidentialité",
    legal_privacy_p1: "Ce site ne collecte aucune donnée personnelle à des fins publicitaires et n'utilise aucun cookie de suivi. La langue choisie et, en mode démo, ton compte et tes préférences sont stockés uniquement dans le stockage local de ton navigateur.",
    legal_privacy_p2: "En production, la connexion client et les données de la boutique sont hébergées par Supabase. Seules les informations strictement nécessaires au fonctionnement du service (adresse e-mail, session) sont traitées.",
    legal_privacy_p3: "Pour toute demande relative à tes données (accès, suppression), contacte-nous via un ticket sur notre Discord."
  },

  en: {
    skip: "Skip to content",
    nav_home: "Home",
    nav_products: "Products",
    nav_reviews: "Reviews",
    nav_faq: "FAQ",
    nav_discord: "Discord",
    nav_login: "Log in",
    nav_account: "My account",
    nav_admin: "Admin",

    hero_title_prefix: "Welcome to",
    hero_eyebrow: "Fast delivery · 24/7",
    hero_subtitle: "Premium accounts and digital services at great prices, delivered quickly via Discord.",
    hero_cta_products: "View products",
    hero_cta_discord: "Join Discord",
    hero_trust_1: "Fast delivery",
    hero_trust_2: "7 days a week support",
    hero_trust_3: "Unbeatable prices",
    hero_float_1_title: "Fast delivery",
    hero_float_1_text: "Order processed in minutes",
    hero_float_2_title: "Average rating 4.9/5",
    hero_float_2_text: "From our customers on Discord",

    stat_sold: "Products sold",
    stat_clients: "Happy customers",
    stat_delivery: "Delivery time",
    stat_uptime: "Uptime",

    why_eyebrow: "Our commitments",
    why_title: "Why choose us?",
    why_subtitle: "A simple, fast and transparent store, designed to save you time.",
    why_1_title: "Fast delivery",
    why_1_text: "Your access is prepared and sent quickly after your order on Discord.",
    why_2_title: "Support available",
    why_2_text: "A responsive team on Discord to answer all your questions.",
    why_3_title: "Fair prices",
    why_3_text: "Rates designed to stay affordable, without cutting corners on quality.",
    why_4_title: "Simple ordering",
    why_4_text: "Just one Discord ticket — no card details entered on this site.",

    products_eyebrow: "Catalog",
    products_title: "Our products",
    products_subtitle: "Browse the selection, then join Discord to place an order.",
    ticket_banner: "This site showcases our products — ordering and payment happen only on Discord, via a ticket.",
    ticket_banner_cta: "Open a ticket",
    search_placeholder: "Search a product...",
    filter_all: "All",
    filter_streaming: "Streaming",
    filter_vpn: "VPN",
    filter_software: "Software",
    filter_accounts: "Accounts",
    no_results_title: "No product found",
    no_results: "No product matches your search.",
    reset_filters: "Reset filters",
    cat_streaming: "Streaming",
    cat_vpn: "VPN",
    cat_software: "Software",
    cat_accounts: "Accounts",
    stock_in: "In stock",
    stock_out: "Out of stock",
    badge_new: "New",
    badge_promo: "Deal",
    product_order: "Order on Discord",
    product_order_short: "Order",
    product_unavailable: "Unavailable",
    product_ticket_hint: "Ordering and payment via a Discord ticket.",
    product_view: "Quick view",

    reviews_eyebrow: "Testimonials",
    reviews_title: "What our customers say",
    reviews_subtitle: "Genuine feedback from customers happy with their L'Ombre experience.",
    reviews_empty_title: "No reviews yet",
    reviews_empty_text: "Real customer reviews will show up here as soon as they come in.",
    reviews_empty_cta: "Leave a review on Discord",
    reviews_based_on: "Based on {count} verified reviews",
    review_verified: "Verified purchase",

    faq_eyebrow: "Frequently asked questions",
    faq_title: "FAQ",
    faq_subtitle: "Everything you need to know before ordering.",
    faq_cta_title: "Another question?",
    faq_cta_text: "Our team is happy to help on Discord, every day.",
    faq_cta_btn: "Open a ticket",
    faq_q1: "How do I receive my product?",
    faq_a1: "Join our Discord and open a ticket in the order category: our team takes care of the rest once payment is confirmed.",
    faq_q2: "What payment methods do you accept?",
    faq_a2: "Payment methods are shared directly in the Discord ticket when you order.",
    faq_q3: "Is support available?",
    faq_a3: "Yes, our team is available on Discord every day to answer your questions.",
    faq_q4: "Can I pay directly on the site?",
    faq_a4: "No, this site only showcases the catalog. All ordering and payment happens through a ticket on our Discord.",

    cta_eyebrow: "Ready to order?",
    cta_title: "Join the L'Ombre community",
    cta_text: "Open a ticket on our Discord, our team replies within minutes and delivers your access quickly.",
    cta_btn: "Join Discord",
    cta_btn_2: "Browse the catalog",

    footer_tagline: "Digital products and services, showcased here, ordered on Discord.",
    footer_discord: "Join Discord",
    footer_nav_title: "Navigation",
    footer_info_title: "Information",
    footer_contact: "Contact",
    footer_terms: "Terms of service",
    footer_privacy: "Privacy policy",
    footer_rights: "All rights reserved.",

    auth_login_title: "Log in",
    auth_login_subtitle: "Access your L'Ombre account.",
    auth_signup_title: "Create an account",
    auth_signup_subtitle: "Join L'Ombre in a few seconds.",
    auth_google: "Continue with Google",
    auth_discord: "Continue with Discord",
    auth_or: "or",
    auth_email: "Email address",
    auth_password: "Password",
    auth_submit_login: "Log in",
    auth_submit_signup: "Create my account",
    auth_switch_to_signup: "Don't have an account?",
    auth_switch_to_signup_btn: "Create an account",
    auth_switch_to_login: "Already have an account?",
    auth_switch_to_login_btn: "Log in",
    auth_demo_note: "Demo mode: accounts are stored locally in your browser.",
    auth_account_title: "My account",
    auth_since: "Member since",
    auth_logout: "Log out",
    account_continue: "Continue shopping",
    account_role_admin: "Administrator",
    account_admin_open: "Admin panel",
    auth_fields_required: "Please fill in all fields.",
    auth_invalid_email: "Invalid email address.",
    auth_password_short: "Password must be at least 6 characters long.",
    auth_account_exists: "An account already exists with this email.",
    auth_bad_credentials: "Incorrect email or password.",
    auth_account_created: "Account created. Welcome to L'Ombre!",
    auth_confirm_email: "Account created. Check your inbox to confirm your email address.",
    auth_logged_in: "Logged in successfully. Welcome back!",
    auth_admin_logged_in: "Administrator logged in successfully.",
    auth_admin_email_reserved: "This email is reserved for the administrator.",
    admin_login_required: "Log in with your administrator account to open the panel.",
    auth_logged_out: "You have been logged out.",
    auth_google_soon: "Google sign-in will be available in production (Supabase).",
    auth_discord_soon: "Discord sign-in will be available in production (Supabase).",
    link_invalid: "The Discord link is not configured yet.",

    legal_terms_title: "Terms of service",
    legal_terms_p1: "L'Ombre is a showcase for digital products and services. No payment is made on this site: all orders are placed through a ticket on our Discord server.",
    legal_terms_p2: "Displayed prices are indicative and may change. Product availability is updated regularly but may vary between refreshes.",
    legal_terms_p3: "Any fraudulent use of the site, products or services will result in the order being refused and may lead to a ban from the Discord server.",
    legal_privacy_title: "Privacy policy",
    legal_privacy_p1: "This site collects no personal data for advertising purposes and uses no tracking cookies. Your chosen language and, in demo mode, your account and preferences are stored only in your browser's local storage.",
    legal_privacy_p2: "In production, customer login and store data are hosted by Supabase. Only the information strictly required to operate the service (email address, session) is processed.",
    legal_privacy_p3: "For any request regarding your data (access, deletion), contact us via a ticket on our Discord."
  }
};

const LANGS = [
  { code: "fr", label: "FR", flag: "🇫🇷", name: "Français" },
  { code: "en", label: "EN", flag: "🇬🇧", name: "English" }
];

const I18N_STORAGE_KEY = "lombreLang";

const I18n = {
  current: "fr",

  init(preferred) {
    let saved = null;
    try { saved = localStorage.getItem(I18N_STORAGE_KEY); } catch (_) { /* stockage indisponible */ }
    const browserLang = (navigator.language || "fr").slice(0, 2).toLowerCase();
    const candidate = preferred || saved || browserLang;
    this.current = translations[candidate] ? candidate : "fr";
    this.apply();
  },

  set(lang) {
    if (!translations[lang]) return;
    this.current = lang;
    try { localStorage.setItem(I18N_STORAGE_KEY, lang); } catch (_) { /* ignore */ }
    this.apply();
  },

  t(key, vars) {
    const pack = translations[this.current] || translations.fr;
    let text = Object.prototype.hasOwnProperty.call(pack, key) ? pack[key] : (translations.fr[key] || key);
    if (vars) {
      for (const k in vars) text = text.replace(new RegExp("\\{" + k + "\\}", "g"), String(vars[k]));
    }
    return text;
  },

  apply() {
    document.documentElement.setAttribute("lang", this.current);
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      const val = this.t(key);
      if (val !== key) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.getAttribute("data-i18n-placeholder");
      el.setAttribute("placeholder", this.t(key));
    });
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: this.current } }));
  }
};
