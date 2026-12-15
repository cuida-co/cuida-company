// cuida: configuração da área de clientes. Aqui só entram valores PÚBLICOS.
// Projeto: o mesmo do Akasa/Ether (URL e chave anon públicas, as mesmas que o app do Akasa já entrega no navegador). Passo a passo: clientes/LEIA-ME.md.
// NUNCA colar aqui a chave service_role (secreta). Ela dá acesso a tudo, ignora a RLS e não pode ir para o navegador nem para o repositório.
(function () {
  window.CUIDA_CLIENTES = {
    SUPABASE_URL: "https://hefmrbfnkaeivltcujqc.supabase.co",
    SUPABASE_ANON_KEY: "sb_publishable_mlYdXS8agBB4wpq9A4pSIA_Gijm7oo0",

    // true força o modo local (dados só neste navegador, sem Supabase). Também liga com /clientes/?local=1.
    // Em localhost, enquanto as duas chaves acima forem "COLE-AQUI", o modo local liga sozinho.
    MODO_LOCAL: false,

    // e-mails que entram como admin no modo local (no Supabase o admin vem da tabela public.admins)
    ADMINS_LOCAIS: ["mozi@local.teste"],

    SCHEMA: "cuida",         // schema próprio: o projeto é compartilhado com o Akasa/Ether, as tabelas da Cuida não ficam em public
    BUCKET: "cuida-clientes",
    LINK_SEGUNDOS: 60        // vida do link assinado de um artefato
  };
})();
