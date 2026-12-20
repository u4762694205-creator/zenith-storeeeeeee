# L'Ombre — Boutique de comptes premium & services numériques

Refonte complète du site : identité visuelle « L'Ombre » (palette nuit d'obsidienne, brume
d'acier et éclats de sable inspirée du logo), design sombre moderne, site public bilingue
FR/EN, panneau d'administration complet, code assaini et durci. Le site fonctionne **immédiatement sans
hébergement** (mode démo local) et peut être branché sur **Supabase** pour la production.

---

## 1. Tester tout de suite (sans hébergement)

| Fichier | Usage |
| --- | --- |
| `demo.html` | **Version autonome** : un seul fichier, CSS + JS + images (logo) inclus. Double-clique dessus, il s'ouvre dans le navigateur et tout fonctionne. |
| `index.html` | Version « source » du site (utilise le dossier `assets/`). S'ouvre aussi par double-clic, ou via n'importe quel hébergement statique. |

Les deux versions sont identiques côté fonctionnalités. En mode démo, **toutes les données
(produits, avis, réglages, comptes) sont stockées dans le navigateur** (`localStorage`) :
les modifications sont persistantes sur cet appareil et ne partent vers aucun serveur.

### Accès administrateur (mode démo)

Aucun bouton ni écran d'administration n'est visible pour les visiteurs. L'accès se fait
uniquement depuis le bouton **Connexion** en haut à droite :

1. Clique sur **Connexion** (en haut à droite) et connecte-toi avec le compte propriétaire :
   - E-mail : `bilelderradjipellegrin@gmail.com`
   - Mot de passe : `Chi@2011_`
2. Une fois connecté, un bouton **Admin** apparaît dans la barre de navigation (et
   **Panneau d'administration** dans le menu mobile et dans « Mon compte »). Il ouvre
   directement le panneau d'administration.
3. En te déconnectant (panneau admin ou « Mon compte »), le bouton **Admin** disparaît.
   Sans cette session, `#admin` reste sans effet.

> Ces identifiants n'existent qu'en mode démo et sont visibles dans `assets/js/config.js`.
> Masquer le bouton dans l'interface ne constitue **pas** une sécurité réelle : en mode
> local, toute personne qui lit le code source ou utilise le même navigateur peut retrouver
> les identifiants ou modifier les données. En production, l'administrateur est un
> utilisateur Supabase Auth dont l'UID figure dans la table `staff_members` (voir section 4),
> et la sécurité est appliquée côté serveur par la RLS.

Le mot de passe admin démo n'est jamais stocké en clair dans le `localStorage` : il est
haché (SHA-256 + sel) dans le navigateur.

---

## 2. Fonctionnalités

### Site public
- Hero animé avec carte produit à la une, statistiques animées au défilement.
- Catalogue dynamique : filtres par catégorie (avec compteurs), recherche instantanée,
  état vide avec réinitialisation, badges « Nouveau / Promo », disponibilité en stock.
- Aperçu produit rapide (modale) avec bouton de commande Discord.
- Avis clients : moyenne calculée, étoiles, avis publiés uniquement (les avis masqués
  depuis l'admin disparaissent du site).
- FAQ en accordéon, bandeau CTA, footer, boutons flottants Discord et retour en haut.
- Bilingue **Français / Anglais** (menus déroulants + menu mobile, choix mémorisé).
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
  18 icônes vectorielles.
- **Avis clients** : ajout, modification, suppression, publication / masquage,
  note 1 à 5 étoiles.
- **Apparence** : 4 palettes prêtes à l'emploi (Ombre, Givre, Braise, Aurore), 4 couleurs
  personnalisables (sélecteur natif + code hexadécimal), aperçu en direct, enregistrement
  automatique. La palette par défaut « Ombre » reprend les teintes du logo : acier
  `#7fa2c4`, brume `#c3d4e1`, sable `#d2a979`, fond nuit `#070a0f`.
- **Réglages généraux** : nom du site, lien Discord (validé), textes du hero, statistiques.
- **Sécurité & données** : changement de mot de passe admin, export JSON, import JSON
  (avec confirmation), réinitialisation des données de démo (désactivée en production),
  rappels de bonnes pratiques.
- Interface responsive (sidebar coulissante sur mobile et tablette).

---

## 3. Structure du projet

```
.
├── index.html              # Page unique (site + modales + admin)
├── demo.html               # Version autonome générée (CSS + JS intégrés)
├── assets/
│   ├── css/
│   │   ├── style.css       # Design du site public + modales
│   │   └── admin.css       # Design du panneau d'administration + tiroirs
│   ├── img/
│   │   ├── logo.webp       # Logo complet optimisé (fond du hero + bandeau CTA)
│   │   ├── logo-mark.webp  # Marque carrée (navbar, footer, admin, connexion)
│   │   └── favicon.png     # Favicon dérivé du logo
│   └── js/
│       ├── config.js       # Configuration Supabase + compte admin démo
│       ├── icons.js        # Icônes SVG disponibles pour les produits
│       ├── i18n.js         # Traductions FR / EN + moteur de langue
│       ├── store.js        # Couche de données : localStorage ou Supabase
│       ├── app.js          # Application publique
│       └── admin.js        # Panneau d'administration
├── supabase/
│   └── setup.sql           # Installation complète Supabase (tables, RLS, Storage, seeds)
├── logo/                   # Image source fournie (original conservé)
├── tools/
│   └── build_demo.py       # Régénère demo.html depuis index.html + assets/
├── captures/               # Captures d'écran de contrôle (desktop, mobile, admin, démo)
└── README.md
```

Aucune dépendance à installer, aucun framework, aucun build obligatoire. Les scripts sont
des scripts classiques (pas de modules ES) pour fonctionner aussi en `file://`.

### Régénérer `demo.html`

Après toute modification de `index.html`, `assets/css/*`, `assets/js/*` ou `assets/img/*` :

```bash
python3 tools/build_demo.py
```

---

## 4. Passer en production avec Supabase

Le mode démo est parfait pour tester. Pour un vrai site en ligne, avec des données
partagées entre tous les visiteurs et une administration protégée côté serveur :

### 4.1 Créer / préparer le projet Supabase

1. Crée un projet sur [supabase.com](https://supabase.com) (ou ouvre ton projet existant).
2. Ouvre **SQL Editor** et exécute tout le contenu de `supabase/setup.sql`.
   Le script est idempotent : il crée les tables `products`, `reviews`, `site_settings`,
   `staff_members`, active la RLS, crée le bucket public `product-images` (5 Mo max,
   images uniquement), active le temps réel et insère les données de départ si les tables
   sont vides.

### 4.2 Créer le compte administrateur

1. Dans **Authentication > Users**, crée un utilisateur avec ton e-mail et un mot de passe
   solide (ou invite-le). Confirme l'e-mail si nécessaire.
2. Copie son **UID** puis exécute dans SQL Editor :

   ```sql
   insert into public.staff_members (user_id, email)
   values ('<UID_DU_COMPTE>', '<email>')
   on conflict (user_id) do nothing;
   ```

   Sans cette ligne, la connexion admin est refusée avec le message
   « Ce compte n'a pas les droits d'administration. ».

### 4.3 Configurer le site

Dans `assets/js/config.js`, renseigne :

```js
supabaseUrl: "https://<ton-projet>.supabase.co",
supabaseAnonKey: "<clé publishable / anon>",
```

Puis régénère `demo.html` si tu utilises ce fichier (`python3 tools/build_demo.py`).

> La clé « publishable / anon » est **conçue pour être publique**. Ce qui protège tes
> données, ce sont les règles RLS et Supabase Auth — jamais cette clé. La clé
> `service_role`, elle, ne doit **jamais** apparaître dans le code du site.

### 4.4 Réglages Supabase recommandés

- **Authentication > URL Configuration** : ajoute l'URL de ton site (et
  `https://ton-domaine/**` pour les redirections) dans *Site URL* et *Redirect URLs*.
- **Authentication > Providers** : active Google et/ou Discord si tu veux les boutons
  correspondants (sinon ils renvoient une erreur explicite).
- **Authentication > Settings** : laisse « Confirm email » activé si tu veux vérifier les
  adresses lors des inscriptions.

### 4.5 Déployer

Le site est 100 % statique : dépose les fichiers sur Netlify, Vercel, Cloudflare Pages,
GitHub Pages, un hébergement mutualisé, etc. `index.html` + `assets/` suffisent
(`demo.html` et `tools/` ne sont pas nécessaires en ligne, mais peuvent rester).

### Reconnecter l'ancien projet Supabase

L'ancienne configuration est conservée en commentaire dans `assets/js/config.js` :

- URL : `https://fyugbxlhqvdusfdptzvf.supabase.co`
- Clé publishable : `sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK`
- Ancien UID staff (ajouté automatiquement par `setup.sql` s'il existe encore dans
  `auth.users`) : `84e3106a-6288-498c-8542-9bd6b5878e32`

Avant de repasser en production sur cet ancien projet, exécute bien `supabase/setup.sql`
pour appliquer les nouvelles règles RLS et créer la table `reviews` / le bucket Storage.
Le script met aussi à jour, **uniquement s'ils sont restés sur les anciennes valeurs par
défaut**, le nom du site (`L'Ombre`), le lien Discord (`https://discord.gg/dM6uXnTu3B`) et
l'ancienne palette violet/rose/ambre vers la palette « Ombre ».

---

## 5. Sécurité : ce qui est réellement protégé (et ce qui ne peut pas l'être)

**Un site statique a un code source public par nature.** HTML, CSS et JavaScript sont
téléchargés par le navigateur de chaque visiteur : n'importe qui peut lire le code, les
identifiants de démo, les URL d'API, etc. Il est donc inutile — et dangereux de croire —
de « cacher » le code ou de mettre un mot de passe dans le JavaScript.

Ce qui a été fait dans cette refonte :

- **Aucun secret serveur dans le code** : pas de clé `service_role`. Les identifiants
  présents dans `assets/js/config.js` sont ceux du mode démo local (publics par nature :
  masquer le bouton Admin dans l'interface cache l'accès aux visiteurs, mais ne protège
  pas le code). En production, la clé `publishable` est elle aussi publique par conception
  et seule la RLS protège les données.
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
  côté navigateur en mode démo, limites et politiques staff côté Storage en production.
- **Accès admin** : session vérifiée à chaque ouverture du panneau, aucun point d'entrée
  visible sans être connecté en administrateur, déconnexion explicite. En production,
  Supabase Auth applique ses propres limites de tentatives de connexion.

Ce qui reste hors de portée d'un site statique :

- Le code front-end reste lisible (c'est normal et inévitable).
- En **mode démo local**, les données et le mot de passe admin vivent dans le navigateur :
  quiconque utilise ce navigateur peut les lire ou les modifier. Ce mode sert à tester,
  pas à protéger un chiffre d'affaires.
- Les vrais secrets (clé `service_role`, accès à la base, sauvegardes) doivent rester dans
  Supabase et n'être manipulés que depuis le tableau de bord Supabase ou un serveur.

Pour aller plus loin en production : active la protection par mot de passe / 2FA sur ton
compte Supabase, limite les inscriptions si nécessaire, surveille les logs Auth, et
sauvegarde régulièrement ta base (ou utilise l'export JSON depuis l'admin).

---

## 6. Sauvegarde, import et réinitialisation

Dans **Admin > Sécurité & données** :

- **Exporter** télécharge un fichier `lombre-sauvegarde-AAAA-MM-JJ.json` contenant
  produits, avis et réglages.
- **Importer** relit un fichier de sauvegarde (3 Mo max) après confirmation : en mode démo
  il remplace les données locales, en production il ajoute les produits/avis et met à jour
  les réglages.
- **Réinitialiser** restaure les données de démonstration (mode démo uniquement).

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
- Fonctionne en `file://` (double-clic) comme en `https://`.
- Le mode production nécessite Internet (chargement de `@supabase/supabase-js@2` depuis
  jsDelivr) ; en cas d'échec de chargement, le site bascule automatiquement en mode démo
  local avec un message dans la console.
