# Activer le partage global (Supabase)

## Pourquoi mes modifications ne sont pas visibles partout ?

Quand le site est ouvert **en double-clic** (`file://`) ou quand Supabase n'est pas
encore installé, il fonctionne en **mode local** : les produits, les avis et les réglages
sont enregistrés dans le `localStorage` du navigateur.

Conséquence : ce que tu ajoutes dans Chrome n'existe que dans Chrome. Firefox, ton
téléphone ou un autre visiteur voient une autre copie des données (celle de leur propre
navigateur). C'est pour cela que « ça marche sur Google mais il n'y a plus rien sur
Firefox ».

Pour que **tout le monde voie la même boutique**, les données doivent être stockées dans
une base de données commune : c'est le rôle de **Supabase**. Le projet est déjà renseigné
dans `assets/js/config.js` ; il reste 2 opérations à faire une seule fois dans le tableau
de bord Supabase.

> Le bandeau dans l'admin indique en permanence le mode actif :
> - **« Local · ce navigateur »** = modifications visibles uniquement sur cet appareil.
> - **« En ligne · partagé »** = modifications visibles par tous les visiteurs.

---

## Étape 1 — Créer le compte administrateur

1. Ouvre le tableau de bord du projet :
   <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf/auth/users>
2. Clique sur **Add user** → **Create new user**.
3. Renseigne :
   - **Email** : `bilelderradjipellegrin@gmail.com`
   - **Password** : un mot de passe solide et unique (il sert à te connecter au site en
     mode partagé ; il est indépendant du mot de passe de démo `Chi@2011_`).
   - Coche **Auto Confirm User** (évite l'e-mail de confirmation).
4. Valide. L'utilisateur apparaît dans la liste.

## Étape 2 — Exécuter le script SQL

1. Ouvre le **SQL Editor** :
   <https://supabase.com/dashboard/project/fyugbxlhqvdusfdptzvf/sql/new>
2. Ouvre le fichier `supabase/setup.sql` de ce dossier, copie **tout** son contenu et
   colle-le dans l'éditeur.
3. Clique sur **Run**.
4. Lis le message affiché en bas :
   - `OK : bilelderradjipellegrin@gmail.com est administrateur (staff_members).` → parfait.
   - `ATTENTION : crée le compte ...` → l'étape 1 n'a pas été faite (ou avec un autre
     e-mail) : crée le compte puis relance le script.

Le script est **idempotent** : tu peux le relancer sans casser tes données. Il :

- crée la table `reviews` si elle manque (c'était le cas dans l'ancien projet) ;
- ajoute les colonnes manquantes ;
- remet les règles de sécurité **RLS** à plat (lecture publique, écriture réservée au
  staff) et supprime les anciennes règles trop permissives ;
- crée le bucket d'images `product-images` ;
- active le temps réel sur les produits, avis et réglages ;
- insère les produits/avis de départ **uniquement si les tables sont vides** ;
- migre les anciens réglages « Zenith Store » vers « L'Ombre » ;
- ajoute ton compte à `staff_members`.

## Étape 3 — Déployer le site

Le site doit être ouvert en `https://` (ou `http://`), **pas** en double-clic, pour
utiliser Supabase. Dépose les fichiers mis à jour sur ton hébergement (Netlify, Vercel,
GitHub Pages, etc.) :

- `index.html`
- `assets/js/config.js` (URL + clé publishable déjà remplies)
- `assets/js/store.js`
- `assets/js/admin.js`
- `assets/css/admin.css`
- `supabase/setup.sql` (pour référence)
- `SUPABASE.md`

`demo.html` reste volontairement en mode local (il fonctionne hors ligne en double-clic).

## Étape 4 — Vérifier

1. Ouvre le site **en ligne** dans Chrome, connecte-toi en haut à droite avec
   `bilelderradjipellegrin@gmail.com` et ton mot de passe Supabase.
2. Le bouton **Admin** apparaît. Ouvre-le : le badge doit afficher
   **« En ligne · partagé »** (et aucun bandeau d'avertissement).
3. Ajoute un produit, puis ouvre le site dans **Firefox** ou en **navigation privée** :
   le produit doit apparaître sans être connecté. C'est gagné.

### Récupérer les données déjà saisies dans ce navigateur

Si tu avais ajouté des produits en mode local (par exemple dans Chrome), ils ne sont pas
automatiquement copiés vers Supabase. Deux solutions :

- **Automatique** : dans **Admin > Sécurité & données**, clique sur
  **« Publier ce navigateur vers le cloud »** (bouton visible uniquement quand Supabase
  est actif et que des données locales existent). Les doublons sont ignorés.
- **Manuelle** : exporte le JSON depuis l'ancien mode local, puis importe-le en mode
  partagé.

---

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Badge **« Local · ce navigateur »** | Site ouvert en `file://`, ou Supabase injoignable / incomplet | Ouvre le site via son URL `https://`. Le bandeau sous la barre d'admin indique l'erreur exacte. |
| Bandeau « base incomplète (Table « reviews » indisponible…) » | Le script SQL n'a pas encore été exécuté | Fais l'étape 2 puis recharge la page. |
| « Ce compte n'a pas les droits d'administration. » | Le compte n'est pas dans `staff_members` | Vérifie l'orthographe de l'e-mail, puis relance `supabase/setup.sql` (étape 2). |
| « E-mail ou mot de passe incorrect. » | Compte absent ou mauvais mot de passe | Crée/réinitialise le compte dans **Authentication > Users**. |
| « Confirme ton adresse e-mail avant de te connecter. » | `Auto Confirm User` n'a pas été coché | Confirme via l'e-mail reçu, ou supprime/recrée l'utilisateur avec l'option cochée. |
| Les modifications n'apparaissent pas tout de suite | Temps réel désactivé ou cache | Recharge la page. Vérifie que Realtime est activé sur `products`, `reviews`, `site_settings` (le script SQL le fait). |
| Le site est vide / erreur réseau | Projet Supabase en pause (offre gratuite) | Réactive le projet dans le tableau de bord Supabase. |

## Sécurité

- La clé `sb_publishable_...` de `config.js` est **publique par conception** : ce n'est
  pas elle qui protège les données.
- La protection réelle est assurée par **Supabase Auth + RLS** : seul un utilisateur
  connecté dont l'UID figure dans `staff_members` peut écrire. Un visiteur ne peut pas
  ajouter de produit, même en lisant le code source.
- Ne mets **jamais** la clé `service_role` (ou `sb_secret_...`) dans le site, un fichier
  JS, `demo.html` ou un dépôt public.
- Le mot de passe `Chi@2011_` présent dans `assets/js/config.js` ne sert qu'au **mode
  démo local** (`demo.html` / double-clic). En mode partagé, seul le mot de passe
  Supabase fait foi.
- Laisse **Confirm email** activé dans Supabase pour éviter qu'un inconnu crée un compte
  avec ton adresse e-mail.
