const photoPath = "/assets/modelos";
const models = [
  { slug: "hirael", name: "Hirael Creative Studio", description: "Moldura cinematográfica, tons escuros e um letreiro em destaque." },
  { slug: "studiova", name: "Studiova", description: "Foto em tela cheia, ações em verde-lima e seções claras para leitura." },
];

const jobs = [
  { category: "eventos", label: "Eventos", title: "Garçom para evento", time: "Vila Galvão · Sábado, 16h–23h", requirements: "3 vagas · Experiência exigida", rate: 160 },
  { category: "restaurantes", label: "Restaurantes", title: "Auxiliar de cozinha", time: "Centro · Domingo, 10h–17h", requirements: "2 vagas · Experiência desejável", rate: 140 },
  { category: "limpeza", label: "Limpeza", title: "Diarista para escritório", time: "Macêdo · Sexta, 8h–15h", requirements: "1 vaga · Experiência exigida", rate: 150 },
];

const steps = [
  ["A empresa publica", "Informa data, horário, região, valor da diária, número de vagas e se exige experiência."],
  ["Vocês fecham o combinado", "O freelancer pode propor outro valor. Quando ambos aceitam, a plataforma reserva o valor no saldo da empresa e libera o endereço exato."],
  ["Os dois confirmam o serviço", "Depois da confirmação de ambos, a plataforma repassa o pagamento ao freelancer com desconto da comissão de 5%."],
];

const questions = [
  ["quem-anuncia", "Quem pode anunciar uma vaga?", "Apenas empresas poderão publicar vagas. O piloto será exclusivo para trabalhos em Guarulhos."],
  ["contraproposta", "Posso sugerir outro valor para a diária?", "Sim. O freelancer poderá enviar uma contraproposta. A contratação avança quando a empresa e o freelancer aceitam as condições."],
  ["endereco", "Quando vou ver o endereço exato?", "O anúncio informa a região. O endereço completo aparece quando os dois lados fecham o combinado."],
  ["diaria", "Quanto vou receber pela diária?", "A plataforma desconta 5% do valor combinado. Em uma diária de R$ 150, o freelancer recebe R$ 142,50 após a confirmação do serviço pelos dois lados."],
  ["cancelamentos", "O que acontece se alguém cancelar?", "A conta pode ter até dois cancelamentos sem justificativa. Ao ultrapassar o limite, a conta é bloqueada. Se a empresa cancelar a vaga, o freelancer não é penalizado. Justificativas de saúde são avaliadas."],
];

const homeLinks = `
  <a href="#como-funciona">Como funciona</a>
  <a href="#vagas">Vagas</a>
  <a href="#duvidas">Dúvidas</a>
`;
const navLinks = `${homeLinks}<a href="/modelos">Comparar modelos</a>`;
const productionNav = `${homeLinks}<a class="hirael-account-link" href="/entrar">Entrar <span aria-hidden="true">↗</span></a>`;

const createAccountLinks = `
  <a class="model-button model-primary" href="/criar-conta?perfil=freelancer">Quero trabalhar <span aria-hidden="true">↗</span></a>
  <a class="model-button model-secondary" href="/criar-conta?perfil=empresa">Quero contratar <span aria-hidden="true">↗</span></a>
`;

const interestLinks = `
  <a class="model-button model-primary" href="#interesse" data-interest="freelancer">Quero trabalhar <span aria-hidden="true">↗</span></a>
  <a class="model-button model-secondary" href="#interesse" data-interest="empresa">Quero contratar <span aria-hidden="true">↗</span></a>
`;

const location = "Piloto em Guarulhos, SP";
const summary = "Diárias em eventos, restaurantes e limpeza. Combine o valor com a empresa e receba pela plataforma depois do serviço.";

const uiAssets = `
  <link rel="stylesheet" href="/ui/trampo-ui.css">
  <script type="module" src="/ui/trampo-ui.js"></script>
`;

function document(title, bodyClass, body, { interactive = true, ui = false } = {}) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Trampo Já conecta freelancers e empresas para diárias em Guarulhos.">
  <title>${title}</title>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/modelos/styles.css">
  ${interactive ? '<script src="/app.js" defer></script>' : ""}
  ${ui ? uiAssets : ""}
</head>
<body class="${bodyClass}">
  <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
${body}
</body>
</html>`;
}

const heroImage = `<img class="model-hero-image" src="${photoPath}/guarulhos.jpg" alt="" width="1600" height="900" fetchpriority="high">`;

const hiraelHero = (navigation = navLinks, actions = interestLinks) => `
  <header class="model-hero hirael-hero" id="inicio">
    ${heroImage}
    <nav class="hirael-nav" aria-label="Navegação principal">${navigation}</nav>
    <div class="hirael-hero-content">
      <div>
        <p class="model-kicker">${location}</p>
        <h1>Trampo Já<span aria-hidden="true">*</span></h1>
      </div>
      <div class="hirael-hero-aside">
        <p>${summary}</p>
        <div class="model-actions">${actions}</div>
      </div>
    </div>
  </header>
`;

const studiovaHero = `
  <header class="model-hero studiova-hero" id="inicio">
    ${heroImage}
    <div class="shell studiova-top">
      <a href="#inicio" class="studiova-brand" aria-label="Trampo Já, início">
        <span aria-hidden="true">✳</span> trampo já
      </a>
      <details class="preview-menu">
        <summary aria-label="Abrir ou fechar menu"><span aria-hidden="true"></span></summary>
        <nav aria-label="Navegação principal">${navLinks}</nav>
      </details>
    </div>
    <div class="shell studiova-hero-content">
      <div class="studiova-intro">
        <span aria-hidden="true">✳</span>
        <div><p class="model-kicker">${location}</p><p>${summary}</p></div>
      </div>
      <div class="studiova-title">
        <h1>Trampo Já</h1>
        <div class="model-actions">${interestLinks}</div>
      </div>
    </div>
  </header>
`;

const overview = `
  <section class="model-section model-overview" id="sobre" aria-labelledby="overview-title">
    <div class="shell overview-inner">
      <p class="model-kicker">Trabalhe perto de casa</p>
      <div>
        <h2 id="overview-title">Trampo perto. <em>Pagamento seguro.</em></h2>
        <p>O Trampo Já conecta quem procura uma diária a empresas de Guarulhos que precisam preencher um turno.</p>
      </div>
    </div>
  </section>
`;

const jobSection = `
  <section class="model-section model-jobs" id="vagas" aria-labelledby="jobs-title">
    <div class="shell">
      <div class="model-section-header">
        <h2 id="jobs-title">Exemplos de vagas</h2>
        <p>Diárias fictícias em Guarulhos.</p>
      </div>
      <div class="filters" role="group" aria-label="Filtrar exemplos de vagas">
        <button type="button" data-filter="todas" aria-pressed="true">Todas</button>
        ${jobs.map(({ category, label }) => `<button type="button" data-filter="${category}" aria-pressed="false">${label}</button>`).join("\n")}
      </div>
      <p class="visually-hidden" id="filter-status" role="status"></p>
      <div class="model-jobs-grid">
        ${jobs.map(({ category, label, title, time, requirements, rate }) => `
          <article class="model-job" data-category="${category}">
            <img src="${photoPath}/${category}.jpg" alt="" width="520" height="791" loading="lazy">
            <div class="model-job-copy">
              <p class="model-job-category">${label}</p>
              <h3>${title}</h3>
              <p>${time}</p>
              <p>${requirements}</p>
              <p class="model-rate"><strong>R$ ${rate}</strong> / diária</p>
            </div>
          </article>
        `).join("")}
      </div>
    </div>
  </section>
`;

function processSection(model) {
  const visual = model === "hirael" ? `
    <div class="hirael-process-visual" aria-hidden="true">
      <img src="/assets/trampo-ja-garcom.jpg" alt="" width="1000" height="1250" loading="lazy">
    </div>` : "";

  return `
    <section class="model-section model-process" id="como-funciona" aria-labelledby="process-title">
      <div class="shell">
        <div class="model-section-header">
          <h2 id="process-title">Do anúncio ao pagamento.</h2>
        </div>
        <div class="model-process-inner">
          ${visual}
          <ol class="model-steps">
            ${steps.map(([heading, copy]) => `<li><h3>${heading}</h3><p>${copy}</p></li>`).join("\n")}
          </ol>
        </div>
      </div>
    </section>`;
}

const faq = `
  <section class="shell model-section faq" id="duvidas" aria-labelledby="faq-title">
    <h2 id="faq-title">Dúvidas frequentes.</h2>
    <div class="faq-items">
      ${questions.map(([id, question, answer]) => `<details id="${id}"><summary>${question}</summary><p>${answer}</p></details>`).join("\n")}
    </div>
  </section>
`;

const signup = `
  <section class="shell model-section model-interest" id="interesse" aria-labelledby="interest-title">
    <div class="model-interest-inner">
      <div>
        <h2 id="interest-title">Bora pro próximo trampo?</h2>
        <p>Cadastre seu interesse para receber o aviso de abertura do piloto em Guarulhos.</p>
      </div>
      <div class="model-actions">${interestLinks}</div>
    </div>
  </section>
`;

const dialog = `
  <dialog class="signup model-signup" aria-labelledby="signup-title" aria-describedby="signup-description">
    <button type="button" class="close-button" aria-label="Fechar formulário">×</button>
    <h2 id="signup-title">Cadastre seu interesse</h2>
    <p id="signup-description">Avisaremos por e-mail quando o piloto abrir em Guarulhos.</p>
    <form>
      <input type="hidden" name="perfil">
      <label for="signup-email">Seu e-mail</label>
      <input id="signup-email" type="email" name="email" autocomplete="email" maxlength="254" required autofocus>
      <button class="button button-primary model-primary" type="submit">Cadastrar interesse <span aria-hidden="true">↗</span></button>
    </form>
    <p class="signup-status" role="status" aria-live="polite"></p>
    <button class="button button-dark done-button" type="button" hidden>Concluir</button>
  </dialog>
`;

function modelPage({ slug, name }) {
  return document(`Trampo Já — ${name}`, `model-page ${slug}`, `
    ${slug === "hirael" ? hiraelHero() : studiovaHero}
    <main id="conteudo">
      ${overview}
      ${slug === "hirael" ? processSection(slug) + jobSection : jobSection + processSection(slug)}
      ${faq}
      ${signup}
    </main>
    <footer class="model-footer">
      <div class="shell">
        <a href="#inicio" class="model-footer-brand">Trampo Já <span aria-hidden="true">↗</span></a>
        <p>Guarulhos, São Paulo</p>
        <a href="/modelos">Comparar modelos</a>
      </div>
    </footer>
    ${dialog}
  `);
}

const comparison = document("Trampo Já — Comparar modelos", "comparison-page", `
  <header class="comparison-top">
    <div class="shell">
      <a class="brand" href="/" aria-label="Trampo Já, início">
        <span class="brand-mark" aria-hidden="true">↗</span><span>trampo<span class="brand-accent">já</span><span class="brand-period">.</span></span>
      </a>
      <a class="back-link" href="/">Página principal <span aria-hidden="true">↗</span></a>
    </div>
  </header>
  <main class="shell comparison" id="conteudo">
    <h1>Compare os dois modelos.</h1>
    <p>As duas versões apresentam o mesmo piloto em Guarulhos. Abra cada página para navegar e testar o cadastro.</p>
    <div class="comparison-grid">
      ${models.map(({ slug, name, description }) => `
        <a class="comparison-card" href="/modelos/${slug}">
          <img src="${photoPath}/previa-${slug}.jpg" alt="" width="1120" height="700">
          <div class="comparison-caption">
            <div><h2>${name}</h2><p>${description}</p></div>
            <span aria-hidden="true">↗</span>
          </div>
        </a>`).join("")}
    </div>
  </main>
`, { interactive: false });

export const homePage = document("Trampo Já — Diárias em Guarulhos", "model-page hirael", `
    ${hiraelHero(productionNav, createAccountLinks)}
    <main id="conteudo">
      ${overview}
      ${processSection("hirael")}
      ${jobSection}
      ${faq}
      ${signup}
    </main>
    <div id="trampo-footer">
      <footer class="model-footer"><div class="shell">
        <a href="/">Trampo Já</a>
        <p>Guarulhos, São Paulo</p>
        <a href="/entrar">Acessar minha conta</a>
      </div></footer>
    </div>
    ${dialog}
`, { ui: true });

export const accountPages = new Map([
  ["/entrar", ["entrar", "Entrar"]],
  ["/criar-conta", ["cadastro", "Criar conta"]],
  ["/minha-conta", ["conta", "Meu painel"]],
  ["/privacidade", ["privacidade", "Dados e privacidade"]],
].map(([path, [page, title]]) => [path, document(`Trampo Já — ${title}`, "application", `
  <noscript><p class="auth-noscript">Ative o JavaScript para usar esta página.</p></noscript>
  <div id="trampo-app" data-page="${page}"><p class="auth-initial" role="status">Carregando…</p></div>
`, { interactive: false, ui: true })]));

export const modelPages = new Map([
  ["/modelos", comparison],
  ...models.map((model) => [`/modelos/${model.slug}`, modelPage(model)]),
]);
