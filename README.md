# L'Ombre — Boutique de comptes premium & services numériques

Refonte complète du site : identité visuelle « L'Ombre » (palette nuit d'obsidienne, brume
d'acier et éclats de sable inspirée du logo), design sombre luxe **V2 « Édition Or &
Obsidienne »** (scène 3D joaillière, constellation animée, cartes en verre inclinables,
reflets dorés), site public multilingue FR/EN/ES/DE, panneau d'administration complet, code
assaini et durci.

Le site réel fonctionne **uniquement sur la base partagée Supabase** :

- **Produits, avis et réglages** sont stockés dans la base Supabase du projet. Une
  modification faite dans l'admin est visible par **tous les visiteurs, sur tous les
  navigateurs et appareils**, sans rechargement manuel (temps réel).
- **Aucun repli local** : le site n'enregistre jamais les modifications de l'admin dans le
  `localStorage`. Si Supabase est injoignable (hors ligne, projet en pause, script SQL non
  exécuté), un écran « Boutique momentanément indisponible » s'affiche et rien n'est écrit
  dans le navigateur.
- Seul **`demo.html`** (démo autonome hors ligne, générée par `tools/build_demo.py`) utilise
  volontairement le stockage local du navigateur. Il n'est pas relié à la boutique en ligne.

Le projet Supabase est déjà renseigné dans `assets/js/config.js` et la base a été installée
avec `supabase/setup.sql` (guide : **[SUPABASE.md](SUPABASE.md)**).

> **Mes modifications ne sont pas visibles sur Firefox / sur un autre appareil ?**
> Vérifie que tu es bien sur la version déployée du site (celle qui contient le
> `supabaseUrl` dans `assets/js/config.js`) et que tu as rechargé la page. Le badge de
> l'admin doit afficher **« En ligne · partagé »**.

---

## 1. Fichiers et accès

| Fichier | Usage |
| --- | --- |
| `index.html` | **Site réel** (utilise le dossier `assets/`). Il utilise Supabase partout, qu'il soit hébergé en `https://` ou ouvert en double-clic. Aucun stockage local. |
| `demo.html` | **Démo autonome hors ligne** : un seul fichier, CSS + JS + images inclus. Double-clique dessus : il fonctionne sans serveur, avec des données stockées dans le navigateur (`localStorage`). |

### Accès administrateur

Aucun bouton ni écran d'administration n'est visible pour les visiteurs. L'accès se fait
uniquement depuis le bouton **Connexion** en haut à droite, avec le compte propriétaire
`bilelderradjipellegrin@gmail.com` :

- **Site réel (Supabase)** : adresse `bilelderradjipellegrin@gmail.com` et mot de passe
  `Chi@2011_` (compte Supabase Auth, voir [SUPABASE.md](SUPABASE.md)). Tu peux le changer
  à tout moment depuis **Admin > Sécurité & données**.
- **Démo autonome (`demo.html` uniquement)** : mêmes identifiants de démonstration
  (`Chi@2011_`, injecté uniquement dans `demo.html`, pas dans `assets/js/config.js`).

1. Connecte-toi via **Connexion** en haut à droite.
2. Une fois connecté, un bouton **Admin** apparaît dans la barre de navigation (et
   **Panneau d'administration** dans le menu mobile et dans « Mon compte »). Il ouvre
   directement le panneau d'administration.
3. En te déconnectant (panneau admin ou « Mon compte »), le bouton **Admin** disparaît.
   Sans cette session, `#admin` reste sans effet.

> Sur le site réel, Supabase Auth identifie le compte et la RLS n'autorise les écritures
> qu'aux membres de la table `staff_members`. Le code source du site ne contient aucun
> mot de passe administrateur.

---

## 2. Fonctionnalités

### Site public
- Hero V2 « Édition Or & Obsidienne » : scène 3D joaillière (médaillon, anneaux orbitaux,
  étincelles), constellation animée en canvas, parallaxe au pointeur, carte produit à la une
  et statistiques animées au défilement.
- Effets luxe : barre de progression de lecture, cartes produits / avantages / avis en verre
  fumé avec inclinaison 3D et reflet suivant le curseur, bandeau CTA à anneaux lumineux.
- Catalogue dynamique : filtres par catégorie (avec compteurs), recherche instantanée,
  état vide avec réinitialisation, badges « Nouveau / Promo », disponibilité en stock.
- Aperçu produit rapide (modale) avec bouton de commande Discord.
- Avis clients : moyenne calculée, étoiles, avis publiés uniquement (les avis masqués
  depuis l'admin disparaissent du site).
- FAQ en accordéon, bandeau CTA, footer, boutons flottants Discord et retour en haut.
- Multilingue **Français / Anglais / Espagnol / Allemand** (menus déroulants + menu mobile,
  choix mémorisé, formats de dates et de prix adaptés à chaque langue).
- Compte client : inscription, connexion, déconnexion, modale « Mon compte »
  (en production : Supabase Auth, e-mail de confirmation et fournisseurs Google / Discord).
- Documents légaux (mentions, confidentialité) dans une modale.
- Accessibilité : lien d'évitement, focus visibles, `aria-*`, fermeture par Échap,
  respect de `prefers-reduced-motion`.

### Panneau d'administration (`#admin`)
- **Accès** : réservé au compte propriétaire connecté via « Connexion » en haut à droite ;
  le bouton **Admin** n'apparaît que pour lui (navbar, menu mobile, « Mon compte »).
  Session persistante, déconnexion explicite.
- **Vue d'ensemble** : KPI (produits, stock, ruptures, avis publiés + note moyenne),
  répartition par catégorie, derniers produits, actions rapides.
- **Produits** : tableau, recherche, filtre par catégorie, bascule stock en un clic,
  ajout / modification / suppression (avec confirmation), tiroir d'édition :
  nom, description, prix, catégorie, badge, disponibilité, visuel (import d'image
  JPG/PNG/WebP/GIF 5 Mo max, recadrage/compression automatique ou URL) et choix parmi
  18 icônes vectorielles. Les images sont stockées dans le bucket Supabase
  `product-images`.
- **Avis clients** : ajout, modification, suppression, publication / masquage,
  note 1 à 5 étoiles.
- **Apparence** : 4 palettes prêtes à l'emploi (Ombre, Givre, Braise, Aurore), 4 couleurs
  personnalisables (sélecteur natif + code hexadécimal), aperçu en direct, enregistrement
  automatique. La palette par défaut « Ombre » reprend les teintes du logo : acier
  `#7fa2c4`, brume `#c3d4e1`, sable `#d2a979`, fond nuit `#070a0f`.
- **Réglages généraux** : nom du site, lien Discord (validé), textes du hero, statistiques.
- **Sécurité & données** : changement de mot de passe admin (via Supabase Auth), export
  JSON, import JSON (avec confirmation), copie des anciennes données locales vers la base
  en ligne, rappels de bonnes pratiques.
- Interface responsive (sidebar coulissante sur mobile et tablette).

---

## 3. Structure du projet

```
.
├── index.html              # Page unique (site + modales + admin)
├── demo.html               # Démo autonome hors ligne générée (CSS + JS intégrés)
├── assets/
│   ├── css/
│   │   ├── style.css       # Design du site public + modales
│   │   └── admin.css       # Design du panneau d'administration + tiroirs
│   ├── img/
│   │   ├── logo.webp       # Logo complet optimisé (fond du hero + bandeau CTA)
│   │   ├── logo-mark.webp  # Marque carrée (navbar, footer, admin, connexion)
│   │   └── favicon.png     # Favicon dérivé du logo
│   └── js/                 # Fichiers JS de production, obfusqués (générés par tools/build_prod.py)
│       ├── protect.js      # Protection anti-inspection (clic droit, raccourcis, DevTools)
│       ├── config.js       # Configuration Supabase + e-mail propriétaire (aucun mot de passe)
│       ├── icons.js        # Icônes SVG disponibles pour les produits
│       ├── i18n.js         # Traductions FR / EN / ES / DE + moteur de langue
│       ├── store.js        # Couche de données : Supabase (local uniquement pour demo.html)
│       ├── app.js          # Application publique
│       └── admin.js        # Panneau d'administration
├── src/js/                 # Sources JS lisibles (dossier local, non poussé sur GitHub)
├── supabase/
│   └── setup.sql           # Installation complète Supabase (tables, RLS, Storage, seeds)
├── logo/                   # Image source fournie (original conservé)
├── tools/
│   ├── build_prod.py       # Obfusque src/js/*.js vers assets/js/*.js
│   ├── build_demo.py       # Régénère demo.html depuis index.html + assets/
│   └── obfuscator.config.json # Options javascript-obfuscator
├── captures/               # Captures d'écran de contrôle (desktop, mobile, admin, démo)
├── SUPABASE.md             # Guide base partagée : état actuel, dépannage, sécurité
└── README.md
```

Aucun framework, aucune dépendance côté visiteur : le site déployé ne contient que des
fichiers statiques et des scripts classiques (pas de modules ES).

### Modifier le JavaScript et régénérer les fichiers

Les sources lisibles sont dans **`src/js/`**. Ne modifie pas directement `assets/js/*.js`
(fichiers obfusqués) : modifie `src/js/`, puis relance le build production (nécessite
Node.js et `javascript-obfuscator`, outils de build uniquement) :

```bash
python3 tools/build_prod.py   # src/js/*.js -> assets/js/*.js (obfusqués)
python3 tools/build_demo.py   # régénère demo.html avec les fichiers de production
```

Si seuls `index.html`, `assets/css/*` ou `assets/img/*` changent, seul
`python3 tools/build_demo.py` est nécessaire.

Après chaque déploiement, incrémente le paramètre `?v=...` des liens CSS/JS dans
`index.html` (ex. `?v=20261222`) puis relance `build_demo.py` : cela force les
navigateurs à recharger les nouveaux fichiers. GitHub Pages met en cache 10 minutes ;
en cas de test immédiat, faire un rechargement forcé (`Ctrl+Maj+R`).

`tools/build_demo.py` injecte le mode démo et le compte de démonstration **uniquement**
dans `demo.html` généré.

---

## 4. Base partagée (Supabase)

Le projet Supabase est déjà renseigné dans `assets/js/config.js` (URL + clé publishable)
et la base est déjà installée. Le guide complet et l'état actuel sont dans
**[SUPABASE.md](SUPABASE.md)**. En résumé :

### 4.1 Compte administrateur

Le compte `bilelderradjipellegrin@gmail.com` existe dans **Authentication > Users** et son
UID figure dans `staff_members`. Son mot de passe est géré par Supabase Auth : il se change
depuis l'admin (**Sécurité & données**) ou depuis le tableau de bord Supabase.

### 4.2 Script SQL

Le script `supabase/setup.sql` est **idempotent** et a déjà été exécuté. Il peut être
relancé sans casser les données. Il crée les tables `products`, `reviews`, `site_settings`,
`staff_members`, remet la RLS à plat (lecture publique, écriture réservée au staff), crée
le bucket public `product-images` (5 Mo max, images uniquement), active le temps réel,
insère les données de départ si les tables sont vides et migre les anciens réglages
« Zenith Store » vers « L'Ombre ».

### 4.3 Déployer et vérifier

Le site est hébergé sur GitHub Pages :
<https://u4762694205-creator.github.io/zenith-storeeeeeee/>

Pour mettre à jour le site, dépose `index.html`, `demo.html`, `assets/`, `SUPABASE.md`,
`README.md`, `supabase/setup.sql` et `tools/` sur l'hébergement (ou pousse-les sur GitHub
Pages). Vérifie ensuite :

1. Ouvre l'URL en `https://`.
2. Connecte-toi via **Connexion** avec le compte Supabase administrateur.
3. Ouvre **Admin** : le badge doit afficher **« En ligne · partagé »**.
4. Ajoute un produit, puis vérifie-le dans un autre navigateur ou en navigation privée.

> La clé « publishable / anon » est **conçue pour être publique**. Ce qui protège tes
> données, ce sont les règles RLS et Supabase Auth — jamais cette clé. La clé
> `service_role` (ou `sb_secret_...`), elle, ne doit **jamais** apparaître dans le code du site.

### 4.4 Réglages Supabase recommandés

- **Authentication > URL Configuration** : renseigne l'URL du site dans *Site URL* et
  *Redirect URLs*.
- **Authentication > Providers** : active Google et/ou Discord si tu veux les boutons
  correspondants (sinon ils renvoient une erreur explicite).
- **Authentication > Settings** : laisse « Confirm email » activé pour vérifier les
  adresses lors des inscriptions.

### Projet Supabase actuel

- URL : `https://fyugbxlhqvdusfdptzvf.supabase.co`
- Clé publishable : `sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK`
- Tableau de bord : <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf>
- SQL Editor : <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf/sql/new>
- Utilisateurs : <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf/auth/users>

---

## 5. Sécurité : ce qui est réellement protégé (et ce qui ne peut pas l'être)

**Un site statique a un code source public par nature.** HTML, CSS et JavaScript sont
téléchargés par le navigateur de chaque visiteur : une protection anti-inspection ne peut
que **dissuader** un curieux, jamais empêcher techniquement quelqu'un de récupérer les
fichiers (il peut toujours utiliser `view-source:`, les outils réseau ou `curl`). La
sécurité réelle ne repose donc jamais sur le secret du code.

Protections ajoutées côté navigateur (`src/js/protect.js`, inclus dans le site et la démo) :

- clic droit désactivé, raccourcis F12 / Ctrl+Maj+I,J,C,K / Ctrl+U / Ctrl+S / Ctrl+P bloqués ;
- détection de l'ouverture des outils de développement (outils ancrés ou console) : la
  page est vidée et remplacée par une page blanche (`about:blank`), sans `debugger` pour
  ne pas ouvrir l'onglet Sources ;
- JavaScript de production obfusqué et minifié (`assets/js/*.js` générés depuis `src/js/`).

Ces mesures n'empêchent ni la lecture du HTML, ni `view-source:`, ni un utilisateur
déterminé ; elles rendent l'inspection ordinaire inutilisable et le code JS illisible.
La sécurité réelle des données reste assurée par Supabase Auth + RLS ci-dessous.

Ce qui a été fait dans cette refonte :

- **Aucun secret serveur dans le code** : pas de clé `service_role`, aucun mot de passe
  administrateur dans les fichiers du site. `assets/js/config.js` ne contient que l'URL du
  projet, la clé `publishable` (publique par conception) et l'e-mail propriétaire.
  Le compte administrateur en ligne utilise actuellement le mot de passe `Chi@2011_`
  (celui demandé pour le panneau), qui figure aussi dans `demo.html` : comme il n'est pas
  secret, change-le depuis **Admin > Sécurité & données** si tu veux restreindre l'accès.
  Le mot de passe de `demo.html` n'est pas injecté dans `assets/js/config.js`.
- **Sécurité côté serveur (Supabase)** : toute écriture (produits, avis, réglages, images)
  est refusée par défaut par la RLS et n'est autorisée qu'aux utilisateurs connectés dont
  l'UID figure dans `staff_members`, via la fonction `public.is_staff()` (SECURITY DEFINER,
  `search_path` fixé). Le public ne peut lire que les avis publiés.
- **Échappement systématique** : chaque donnée venant de la base ou d'un champ de
  formulaire est échappée (`esc()`) avant d'être injectée en HTML ; les contenus texte
  utilisent `textContent`. Les URL (Discord, images) sont validées en `http(s)` uniquement,
  les couleurs en `#rrggbb`, les catégories/badges/notes contre des listes blanches.
- **Contenu de sécurité navigateur** : balise CSP (`default-src 'self'`, `object-src 'none'`,
  `frame-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `referrer` restrictif,
  liens externes en `rel="noopener noreferrer"`.
- **Upload d'images contrôlé** : types MIME autorisés, 5 Mo maximum, redimensionnement
  côté navigateur, limites et politiques staff côté Storage en production.
- **Accès admin** : session vérifiée à chaque ouverture du panneau, aucun point d'entrée
  visible sans être connecté en administrateur, déconnexion explicite. En production,
  Supabase Auth applique ses propres limites de tentatives de connexion.

Ce qui reste hors de portée d'un site statique :

- Le code front-end reste lisible (c'est normal et inévitable).
- Dans la **démo autonome hors ligne** (`demo.html`), les données et le mot de passe de
  démonstration vivent dans le navigateur : quiconque utilise ce navigateur peut les lire
  ou les modifier. Cette démo ne doit pas être utilisée pour de vraies données clients.
- Les vrais secrets (clé `service_role`, accès à la base, sauvegardes) doivent rester dans
  Supabase et n'être manipulés que depuis le tableau de bord Supabase ou un serveur.

Pour aller plus loin en production : active la protection par mot de passe / 2FA sur ton
compte Supabase, limite les inscriptions si nécessaire, surveille les logs Auth, et
sauvegarde régulièrement ta base (ou utilise l'export JSON depuis l'admin).

---

## 6. Sauvegarde, import et réinitialisation

Dans **Admin > Sécurité & données** :

- **Exporter** télécharge un fichier `lombre-sauvegarde-AAAA-MM-JJ.json` contenant
  produits, avis et réglages (lus depuis Supabase).
- **Importer** relit un fichier de sauvegarde (3 Mo max) après confirmation : en production
  il ajoute les produits/avis et met à jour les réglages dans Supabase.
- **Copier les anciennes données locales** (visible quand Supabase est actif et que ce
  navigateur contient d'anciennes données d'avant la base partagée) : copie les produits,
  avis et réglages de ce navigateur vers Supabase, sans créer de doublons. Sert uniquement
  à récupérer une ancienne saisie locale.
- **Réinitialiser** est désactivé sur la base partagée (l'action n'existe qu'en mode démo
  hors ligne).

---

## 7. Personnalisation rapide

- **Couleurs, nom du site, textes du hero, lien Discord, statistiques** : tout se règle
  depuis le panneau admin (Apparence + Réglages généraux), en direct. Par défaut : nom
  `L'Ombre`, Discord `https://discord.gg/dM6uXnTu3B`.
- **Logo & identité visuelle** : l'image source est dans `logo/`. Les versions optimisées
  utilisées par le site sont dans `assets/img/` (`logo.webp` ≈ 39 Ko, `logo-mark.webp`
  ≈ 7 Ko, `favicon.png`). Le logo est intégré en base64 dans `demo.html` pour qu'il reste
  autonome.
- **Polices** : Inter + Space Grotesk via Google Fonts (repli système automatique).
- **Traductions** : `assets/js/i18n.js` (objet `translations`, clés `fr` et `en`).
- **Icônes produit** : `assets/js/icons.js` (`Icons.PRODUCT_ICONS`) et le sprite SVG en
  tête de `index.html`.
- **Design** : variables CSS dans `assets/css/style.css` (`:root`), styles admin dans
  `assets/css/admin.css`.

---

## 8. Compatibilité

- Navigateurs modernes (Chrome, Edge, Firefox, Safari récents).
- Le site réel (`index.html`) utilise **toujours** Supabase, y compris en double-clic :
  chargement de `@supabase/supabase-js@2` depuis jsDelivr, puis vérification que les tables
  `products`, `reviews` et `site_settings` sont accessibles. En cas d'échec (hors ligne,
  projet en pause, script SQL non exécuté), l'écran « Boutique momentanément indisponible »
  s'affiche et aucune modification n'est enregistrée dans le navigateur.
- `demo.html` fonctionne hors ligne en double-clic (stockage local uniquement).
