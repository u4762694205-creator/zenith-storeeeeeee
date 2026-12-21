# Base partagée Supabase — guide et état actuel

## Comment fonctionne le site en ligne

Le site réel (`index.html`, hébergé ou ouvert en double-clic) utilise **uniquement**
Supabase pour les données :

- les produits, les avis et les réglages sont stockés dans la base Postgres du projet ;
- chaque modification faite dans l'admin est enregistrée côté serveur et devient visible
  par **tous les visiteurs**, sur tous les navigateurs et appareils (temps réel activé) ;
- **il n'existe plus de mode local ni de repli `localStorage`** : si Supabase est
  injoignable, la boutique affiche l'écran « Boutique momentanément indisponible » et
  aucune modification n'est écrite dans le navigateur.

Seul **`demo.html`** (démo autonome hors ligne) utilise volontairement le stockage local.
Ce fichier est séparé du site réel et n'est pas relié à la base en ligne.

> Badge dans l'admin : **« En ligne · partagé »** (base Supabase active).

---

## État actuel du projet (déjà configuré)

Projet Supabase : `fyugbxlhqvdusfdptzvf` (« zenith-storee »).

- URL : `https://fyugbxlhqvdusfdptzvf.supabase.co`
- Clé publishable (publique) : `sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK`
- Tableau de bord : <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf>
- SQL Editor : <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf/sql/new>
- Utilisateurs Auth : <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf/auth/users>

Déjà en place :

- compte administrateur `bilelderradjipellegrin@gmail.com` dans **Authentication > Users**
  (e-mail confirmé), UID `84e3106a-6288-498c-8542-9bd6b5878e32` ;
- UID présent dans `staff_members` (avec `email` et `created_at`) ;
- tables `products`, `reviews`, `site_settings` créées et règles **RLS** actives :
  lecture publique, écritures réservées au personnel (`public.is_staff()`) ;
- bucket Storage public `product-images` (images, 5 Mo max) ;
- temps réel activé sur `products`, `reviews`, `site_settings` ;
- réglages du site migrés vers « L'Ombre » (Discord `https://discord.gg/dM6uXnTu3B`).

Le script `supabase/setup.sql` est **idempotent** : il peut être relancé sans casser les
données. Il sert de référence pour recréer l'installation sur un projet vierge.

---

## Gérer le compte administrateur

- **Connexion au site** : bouton **Connexion** en haut à droite avec
  `bilelderradjipellegrin@gmail.com` et le mot de passe `Chi@2011_` (compte Supabase Auth,
  configuré à la demande). Tu peux le changer depuis **Admin > Sécurité & données**.
- **Changer le mot de passe** : une fois connecté, ouvre **Admin > Sécurité & données**,
  ou passe par Supabase : **Authentication > Users** → compte → **Reset password** /
  **Update password**.
- **Ajouter un autre administrateur** : crée le compte dans **Authentication > Users**,
  puis ajoute son UID dans la table `staff_members` (Table Editor ou SQL) :

  ```sql
  insert into public.staff_members (user_id, email)
  select id, email from auth.users
  where lower(email) = lower('autre@exemple.com')
  on conflict (user_id) do nothing;
  ```

---

## Vérifier que le partage fonctionne

1. Ouvre le site en ligne : <https://u4762694205-creator.github.io/zenith-storeeeeeee/>
2. Connecte-toi avec le compte administrateur, ouvre **Admin** : le badge affiche
   **« En ligne · partagé »**.
3. Ajoute ou modifie un produit, puis ouvre le site dans un autre navigateur (ou une
   fenêtre de navigation privée, sans être connecté) : la modification apparaît.
4. Tu peux aussi vérifier la base directement :

   ```bash
   curl "https://fyugbxlhqvdusfdptzvf.supabase.co/rest/v1/products?select=id,name,price" \
     -H "apikey: sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK"
   ```

---

## Récupérer d'anciennes données locales

Avant Supabase, les modifications étaient enregistrées dans le navigateur
(`localStorage`). Elles ne sont **pas** utilisées automatiquement par le site en ligne.
Si un navigateur contient encore une ancienne saisie à récupérer :

1. Connecte-toi à l'admin sur le site en ligne dans ce navigateur.
2. Un bandeau **« Anciennes données locales détectées »** apparaît en haut du panneau,
   avec le bouton **« Copier vers la base en ligne »** (ou **Admin > Sécurité & données**
   → **« Copier les anciennes données locales »**).
3. Les produits sont dédupliqués par nom et les avis par auteur + texte : tu peux cliquer
   plusieurs fois sans créer de doublons. Les réglages du site sont remplacés par ceux de
   ce navigateur.

Les anciennes données ne sont jamais réinjectées automatiquement dans le site public :
seule la base Supabase fait foi.

---

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Écran **« Boutique momentanément indisponible »** | Supabase injoignable, librairie JS bloquée, projet en pause ou schéma incomplet | Vérifie la connexion réseau, puis l'état du projet dans le tableau de bord Supabase. Le détail de l'erreur est affiché entre parenthèses. |
| Le badge admin n'affiche pas **« En ligne · partagé »** | Le site déployé est une ancienne version sans `supabaseUrl` | Déploie la version à jour (voir ci-dessous) et recharge la page. |
| **« Ce compte n'a pas les droits d'administration. »** | Le compte n'est pas dans `staff_members` | Ajoute son UID dans `staff_members` (voir ci-dessus). |
| **« E-mail ou mot de passe incorrect. »** | Mauvais mot de passe ou compte absent | Vérifie le compte dans **Authentication > Users** et réinitialise le mot de passe si besoin. |
| **« Confirme ton adresse e-mail avant de te connecter. »** | `Auto Confirm User` n'a pas été coché | Confirme via l'e-mail reçu, ou confirme le compte dans **Authentication > Users**. |
| Les modifications n'apparaissent pas tout de suite | Temps réel désactivé ou cache | Recharge la page. Vérifie que Realtime est activé sur `products`, `reviews`, `site_settings` (le script SQL le fait). |
| Le site est vide / erreur réseau | Projet Supabase en pause (offre gratuite) | Réactive le projet dans le tableau de bord Supabase. |

---

## Déployer une mise à jour du site

Le site est hébergé sur **GitHub Pages** :

- Dépôt : <https://github.com/u4762694205-creator/zenith-storeeeeeee>
- Site : <https://u4762694205-creator.github.io/zenith-storeeeeeee/>

Fichiers à publier : `index.html`, `demo.html`, le dossier `assets/`, `SUPABASE.md`,
`README.md`, `supabase/setup.sql` et `tools/`. Après publication, recharge le site et
vérifie le badge **« En ligne · partagé »** dans l'admin.

---

## Sécurité

- La clé `sb_publishable_...` de `config.js` est **publique par conception** : ce n'est
  pas elle qui protège les données.
- La protection réelle est assurée par **Supabase Auth + RLS** : seul un utilisateur
  connecté dont l'UID figure dans `staff_members` peut écrire. Un visiteur ne peut pas
  ajouter de produit, même en lisant le code source.
- Ne mets **jamais** la clé `service_role` (ou `sb_secret_...`) dans le site, un fichier
  JS, `demo.html` ou un dépôt public.
- Le site réel ne contient **aucun mot de passe administrateur** dans son code
  (`config.js` n'a que l'URL, la clé publishable et l'e-mail propriétaire). Le compte
  Supabase Auth utilise actuellement `Chi@2011_` (demandé pour le panneau) ; ce mot de
  passe étant public, change-le depuis **Admin > Sécurité & données** pour restreindre
  l'accès. Le mot de passe de `demo.html` est injecté uniquement dans ce fichier hors ligne.
- Laisse **Confirm email** activé dans Supabase pour éviter qu'un inconnu crée un compte
  avec ton adresse e-mail.
