/* ==========================================================================
   L'OMBRE — CONFIGURATION
   --------------------------------------------------------------------------
   MODE DÉMO (par défaut) : aucune configuration nécessaire. Le site et
   l'administration fonctionnent directement dans le navigateur (localStorage),
   idéal pour tester sans héberger le site.

   MODE PRODUCTION (Supabase) : renseigne supabaseUrl + supabaseAnonKey
   ci-dessous, puis exécute supabase/setup.sql dans ton projet Supabase.
   La clé « publishable / anon » est publique par conception : la sécurité
   réelle est assurée côté serveur par les règles RLS + Supabase Auth.
   ========================================================================== */

window.LOMBRE_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",

  // Compte administrateur du MODE DÉMO uniquement (le mot de passe est haché
  // dans le stockage local du navigateur, jamais conservé en clair).
  demoAdmin: {
    email: "bilelderradjipellegrin@gmail.com",
    password: "Chi@2011_"
  }

  // Ancien projet Supabase (à recopier ci-dessus pour repasser en production) :
  // supabaseUrl: "https://fyugbxlhqvdusfdptzvf.supabase.co",
  // supabaseAnonKey: "sb_publishable_HzNCjCsb6B6pClNa_yENtA_fUJrc9NK"
};
