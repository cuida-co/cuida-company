// cuida: configuração da área de clientes. Aqui só entram valores PÚBLICOS.
// A Mozi cola SUPABASE_URL e SUPABASE_ANON_KEY (chave "anon"/"publishable", a pública) depois de criar o projeto. Passo a passo: clientes/LEIA-ME.md.
// NUNCA colar aqui a chave service_role (secreta). Ela dá acesso a tudo, ignora a RLS e não pode ir para o navegador nem para o repositório.
(function () {
  window.CUIDA_CLIENTES = {
    SUPABASE_URL: "COLE-AQUI",
    SUPABASE_ANON_KEY: "COLE-AQUI",

    // true força o modo local (dados só neste navegador, sem Supabase). Também liga com /clientes/?local=1.
    // Em localhost, enquanto as duas chaves acima forem "COLE-AQUI", o modo local liga sozinho.
    MODO_LOCAL: false,

    // e-mails que entram como admin no modo local (no Supabase o admin vem da tabela public.admins)
    ADMINS_LOCAIS: ["mozi@local.teste"],

    BUCKET: "artefatos",
    LINK_SEGUNDOS: 60        // vida do link assinado de um artefato
  };
})();
