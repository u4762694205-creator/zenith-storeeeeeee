/* ==========================================================================
   L'OMBRE — CONFIGURATION
   --------------------------------------------------------------------------
   BASE PARTAGÉE (Supabase) : le projet est renseigné ci-dessous. Les produits,
   les avis et les réglages sont stockés dans la base Supabase : une
   modification faite depuis l'admin est visible par TOUS les visiteurs, sur
   tous les navigateurs et tous les appareils.

   Le site réel (index.html, hébergé ou ouvert en double-clic) utilise
   TOUJOURS Supabase. Il n'existe aucun repli vers le stockage local du
   navigateur : si la base est injoignable, un écran d'erreur s'affiche et
   aucune modification n'est enregistrée localement.

   Seul demo.html (démo autonome hors ligne générée par tools/build_demo.py)
   fonctionne en stockage local, avec son propre compte de démonstration
   injecté uniquement dans ce fichier.

   La clé « publishable / anon » est publique par conception : la sécurité réelle
   est assurée côté serveur par les règles RLS + Supabase Auth.
   ========================================================================== */

window.LOMBRE_CONFIG = {
  supabaseUrl: "https://fyugbxlhqvdusfdptzvf.supabase.co",
  supabaseAnonKey: "sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK",

  // Compte administrateur (côté Supabase Auth) : sert uniquement à afficher
  // le bouton Admin et à router la connexion. Aucun mot de passe n'est stocké
  // ici : seul le mot de passe du compte Supabase Auth fait foi.
  ownerEmail: "bilelderradjipellegrin@gmail.com"
};
