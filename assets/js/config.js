/* ==========================================================================
   L'OMBRE — CONFIGURATION
   --------------------------------------------------------------------------
   MODE PARTAGÉ (Supabase) : le projet est renseigné ci-dessous. Les produits,
   les avis et les réglages sont alors stockés dans la base Supabase : une
   modification faite depuis l'admin est visible par TOUS les visiteurs, sur
   tous les navigateurs et tous les appareils.

   Avant la première utilisation, exécute supabase/setup.sql dans le SQL Editor
   du projet, puis crée le compte administrateur (voir SUPABASE.md).

   MODE DÉMO LOCAL : quand le site est ouvert directement en file:// (double-clic
   sur index.html ou demo.html), il reste volontairement en local pour fonctionner
   hors ligne. Les données sont alors stockées dans le navigateur (localStorage)
   et ne sont PAS partagées : c'est normal, et un bandeau le rappelle dans l'admin.

   La clé « publishable / anon » est publique par conception : la sécurité réelle
   est assurée côté serveur par les règles RLS + Supabase Auth.
   ========================================================================== */

window.LOMBRE_CONFIG = {
  supabaseUrl: "https://fyugbxlhqvdusfdptzvf.supabase.co",
  supabaseAnonKey: "sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK",

  // Compte administrateur du MODE DÉMO LOCAL uniquement (le mot de passe est
  // haché dans le stockage local du navigateur, jamais conservé en clair).
  // En mode Supabase, c'est le compte créé dans Authentication > Users qui
  // fait foi, et son UID doit figurer dans la table staff_members.
  demoAdmin: {
    email: "bilelderradjipellegrin@gmail.com",
    password: "Chi@2011_"
  }
};
