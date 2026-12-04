import { HttpError, json, readJson, requireMethod, requireSameOrigin } from "./http.mjs";
import { inTransaction } from "./transaction.mjs";

export const categories = ["eventos", "restaurantes", "limpeza"];
const demoCreditOptions = [20_000, 50_000, 100_000];
const defaultDemoCredit = 50_000;
const demoCreditLimit = 100_000_000;
const saoPaulo = new Intl.DateTimeFormat("en", {
  timeZone: "America/Sao_Paulo",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function localClock() {
  const clock = Object.fromEntries(saoPaulo.formatToParts().map(({ type, value }) => [type, value]));
  return `${clock.year}-${clock.month}-${clock.day} ${clock.hour}:${clock.minute}`;
}

function userText(value, max, min = 0) {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < min || text.length > max) throw new HttpError(400, "Confira os campos do formulário.");
  return text;
}

function cents(value) {
  if (typeof value !== "string" || !/^\d{1,6}(?:[.,]\d{1,2})?$/u.test(value.trim())) {
    throw new HttpError(400, "Informe um valor válido, como 150,00.");
  }
  const [whole, fraction = ""] = value.trim().split(/[.,]/);
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (amount < 1 || amount > 10_000_000) throw new HttpError(400, "Informe um valor entre R$ 0,01 e R$ 100.000,00.");
  return amount;
}

function jobFields(data) {
  const titulo = userText(data?.titulo, 100, 3);
  const bairro = userText(data?.bairro, 80, 2);
  const endereco = userText(data?.endereco, 250, 5);
  const descricao = userText(data?.descricao, 1200, 6);
  const { categoria, data: dia, inicio, fim, experiencia } = data;
  const vagas = typeof data.vagas === "string" && /^\d{1,2}$/u.test(data.vagas) ? Number(data.vagas) : data.vagas;
  const validTime = (value) => typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(value);
  const date = typeof dia === "string" && /^20\d\d-\d\d-\d\d$/u.test(dia) ? Date.parse(dia) : NaN;
  if (!categories.includes(categoria) || !Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== dia ||
      !validTime(inicio) || !validTime(fim) || inicio === fim || typeof experiencia !== "boolean" ||
      !Number.isInteger(vagas) || vagas < 1 || vagas > 50) {
    throw new HttpError(400, "Confira a categoria, a data, os horários e o número de vagas.");
  }
  if (`${dia} ${inicio}` <= localClock()) throw new HttpError(400, "Escolha uma data e um horário futuros.");
  const endDate = fim < inicio ? new Date(date + 86_400_000).toISOString().slice(0, 10) : dia;
  return [titulo, categoria, bairro, endereco, descricao, dia, inicio, fim, `${endDate} ${fim}`, cents(data.valor), vagas, Number(experiencia)];
}

export function createMarketplace(database) {
  const transaction = (operation) => inTransaction(database, operation);
  database.exec(`
    CREATE TABLE IF NOT EXISTS vagas (
      id INTEGER PRIMARY KEY,
      empresa_id INTEGER NOT NULL REFERENCES contas(id),
      titulo TEXT NOT NULL,
      categoria TEXT NOT NULL CHECK (categoria IN ('eventos', 'restaurantes', 'limpeza')),
      bairro TEXT NOT NULL,
      endereco TEXT NOT NULL,
      descricao TEXT NOT NULL,
      data TEXT NOT NULL,
      inicio TEXT NOT NULL,
      fim TEXT NOT NULL,
      termina_em TEXT NOT NULL,
      valor INTEGER NOT NULL CHECK (valor > 0),
      vagas INTEGER NOT NULL CHECK (vagas BETWEEN 1 AND 50),
      experiencia INTEGER NOT NULL CHECK (experiencia IN (0, 1)),
      imagem TEXT
    ) STRICT;
    CREATE TABLE IF NOT EXISTS candidaturas (
      id INTEGER PRIMARY KEY,
      vaga_id INTEGER NOT NULL REFERENCES vagas(id),
      freelancer_id INTEGER NOT NULL REFERENCES contas(id),
      valor INTEGER NOT NULL CHECK (valor > 0),
      situacao TEXT NOT NULL CHECK (situacao IN ('pendente', 'selecionada', 'contratada', 'concluida', 'recusada', 'retirada')),
      confirmou_empresa INTEGER NOT NULL DEFAULT 0 CHECK (confirmou_empresa IN (0, 1)),
      confirmou_freelancer INTEGER NOT NULL DEFAULT 0 CHECK (confirmou_freelancer IN (0, 1)),
      UNIQUE (vaga_id, freelancer_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS creditos_de_teste (
      empresa_id INTEGER PRIMARY KEY REFERENCES contas(id),
      total INTEGER NOT NULL CHECK (total >= 0)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS recargas_de_teste (
      empresa_id INTEGER NOT NULL REFERENCES contas(id),
      operacao TEXT NOT NULL,
      valor INTEGER NOT NULL CHECK (valor > 0),
      PRIMARY KEY (empresa_id, operacao)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS vagas_empresa ON vagas (empresa_id);
    CREATE INDEX IF NOT EXISTS candidaturas_freelancer ON candidaturas (freelancer_id);
  `);

  transaction(() => {
    if (!database.prepare("PRAGMA table_info(vagas)").all().some(({ name }) => name === "imagem")) {
      database.exec("ALTER TABLE vagas ADD COLUMN imagem TEXT");
    }
  });

  const occupied = `(
    SELECT COUNT(*) FROM candidaturas AS ocupada WHERE ocupada.vaga_id = v.id
    AND ocupada.situacao IN ('selecionada', 'contratada', 'concluida')
  )`;
  const cards = `SELECT v.id, v.titulo, v.categoria, v.bairro, v.descricao, v.data, v.inicio, v.fim, v.valor,
    v.vagas, v.experiencia, v.imagem, empresa.empresa, v.vagas - ${occupied} AS disponiveis`;
  const fromJobs = "FROM vagas v JOIN contas empresa ON empresa.id = v.empresa_id";
  const companyJobs = database.prepare(`${cards}, v.endereco ${fromJobs} WHERE v.empresa_id = ? ORDER BY v.id DESC`);
  const openJobs = database.prepare(`${cards} ${fromJobs}
    WHERE v.data || ' ' || v.inicio > ? AND ${occupied} < v.vagas
    AND NOT EXISTS (SELECT 1 FROM candidaturas c WHERE c.vaga_id = v.id AND c.freelancer_id = ?)
    ORDER BY v.data, v.inicio, v.id`);
  const applications = `SELECT c.id, c.vaga_id, c.valor, c.situacao, c.confirmou_empresa, c.confirmou_freelancer,
    v.valor AS valor_anunciado, v.titulo, v.bairro, v.data, v.inicio, v.fim, v.termina_em,
    freelancer.nome AS freelancer, empresa.empresa, (c.valor * 5 + 50) / 100 AS comissao`;
  const fromApplications = `FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id
    JOIN contas freelancer ON freelancer.id = c.freelancer_id JOIN contas empresa ON empresa.id = v.empresa_id`;
  const companyApplications = database.prepare(`${applications}, v.endereco ${fromApplications}
    WHERE v.empresa_id = ? ORDER BY c.id DESC`);
  const freelancerApplications = `${applications},
    CASE WHEN c.situacao IN ('contratada', 'concluida') THEN v.endereco END AS endereco
    ${fromApplications} WHERE c.freelancer_id = ?`;
  const ownApplications = database.prepare(`${freelancerApplications} ORDER BY c.id DESC`);
  const ownApplicationForJob = database.prepare(`${freelancerApplications} AND c.vaga_id = ?`);
  const insertJob = database.prepare(`INSERT INTO vagas (empresa_id, titulo, categoria, bairro, endereco, descricao,
    data, inicio, fim, termina_em, valor, vagas, experiencia) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`);
  const job = database.prepare(`SELECT v.*, ${occupied} AS ocupadas FROM vagas v WHERE v.id = ?`);
  const insertApplication = database.prepare(`INSERT INTO candidaturas (vaga_id, freelancer_id, valor, situacao)
    VALUES (?, ?, ?, 'pendente')`);
  const application = database.prepare(`SELECT c.*, v.empresa_id, v.data, v.inicio, v.termina_em
    FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id WHERE c.id = ?`);
  const setStatus = database.prepare("UPDATE candidaturas SET situacao = ? WHERE id = ?");
  const markCompany = database.prepare("UPDATE candidaturas SET confirmou_empresa = 1 WHERE id = ?");
  const markFreelancer = database.prepare("UPDATE candidaturas SET confirmou_freelancer = 1 WHERE id = ?");
  const creditWallet = database.prepare(`INSERT INTO creditos_de_teste (empresa_id, total) VALUES (?, ?)
    ON CONFLICT (empresa_id) DO UPDATE SET total = total + excluded.total WHERE total + excluded.total <= ${demoCreditLimit}`);
  const recordCredit = database.prepare(`INSERT INTO recargas_de_teste (empresa_id, operacao, valor)
    VALUES (?, ?, ?) ON CONFLICT (empresa_id, operacao) DO NOTHING`);
  const existingCredit = database.prepare("SELECT valor FROM recargas_de_teste WHERE empresa_id = ? AND operacao = ?");
  const wallet = database.prepare(`SELECT
    COALESCE((SELECT total FROM creditos_de_teste WHERE empresa_id = ?), 0) AS creditos,
    COALESCE(SUM(CASE WHEN c.situacao = 'contratada' THEN c.valor ELSE 0 END), 0) AS reservado,
    COALESCE(SUM(CASE WHEN c.situacao = 'concluida' THEN c.valor ELSE 0 END), 0) AS repassado
    FROM candidaturas c JOIN vagas v ON v.id = c.vaga_id WHERE v.empresa_id = ?
  `);

  function publishJob(companyId, input) {
    return insertJob.get(companyId, ...jobFields(input)).id;
  }

  function saldo(id) {
    const { creditos, reservado, repassado } = wallet.get(id, id);
    return { disponivel: creditos - reservado - repassado, reservado, repassado };
  }

  function addDemoCredit(id, input) {
    const amount = input?.valor === undefined ? defaultDemoCredit : input.valor;
    const operation = input?.operacao;
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > demoCreditLimit) {
      throw new HttpError(400, "Informe uma recarga entre R$ 0,01 e R$ 1.000.000,00.");
    }
    if (operation !== undefined && (typeof operation !== "string" || !/^[a-z0-9-]{1,80}$/iu.test(operation))) {
      throw new HttpError(400, "Identificador de recarga inválido.");
    }
    return transaction(() => {
      if (operation && !recordCredit.run(id, operation, amount).changes) {
        if (existingCredit.get(id, operation).valor !== amount) {
          throw new HttpError(409, "Essa recarga já foi registrada com outro valor.");
        }
        return saldo(id);
      }
      if (!creditWallet.run(id, amount).changes) throw new HttpError(409, "Limite do saldo de teste atingido.");
      return saldo(id);
    });
  }

  function profile(account, expected) {
    if (account.perfil !== expected) throw new HttpError(403, "Esta ação não está disponível para seu perfil.");
  }

  function applyForJob(account, input, now) {
    const id = input?.id;
    if (!Number.isSafeInteger(id)) throw new HttpError(400, "Vaga inválida.");
    const proposed = input.valor === "" ? null : cents(input.valor);

    return transaction(() => {
      const target = job.get(id);
      if (!target) throw new HttpError(409, "Esta vaga não está mais disponível.");
      const rate = proposed ?? target.valor;
      const existing = ownApplicationForJob.get(account.id, target.id);
      if (existing) {
        if (existing.valor === rate) return existing;
        throw new HttpError(409, "Você já enviou uma candidatura para esta vaga. Confira em Candidaturas.");
      }
      if (`${target.data} ${target.inicio}` <= now || target.ocupadas >= target.vagas) {
        throw new HttpError(409, "Esta vaga não está mais disponível.");
      }
      insertApplication.run(target.id, account.id, rate);
      return ownApplicationForJob.get(account.id, target.id);
    });
  }

  function act(account, input, now) {
    const current = application.get(input?.id ?? null);
    const company = account.perfil === "empresa";
    if (!current || (company ? current.empresa_id : current.freelancer_id) !== account.id) {
      throw new HttpError(404, "Candidatura não encontrada.");
    }

    const { acao } = input;
    if (acao === "selecionar" && company && current.situacao === "pendente") {
      const selectedJob = job.get(current.vaga_id);
      if (`${current.data} ${current.inicio}` <= now || selectedJob.ocupadas >= selectedJob.vagas) {
        throw new HttpError(409, "Esta vaga já começou ou está com todas as posições ocupadas.");
      }
      setStatus.run("selecionada", current.id);
    } else if (acao === "aceitar" && !company && current.situacao === "selecionada") {
      if (`${current.data} ${current.inicio}` <= now) throw new HttpError(409, "Este turno já começou.");
      if (saldo(current.empresa_id).disponivel < current.valor) {
        throw new HttpError(409, "A empresa precisa adicionar saldo de teste para reservar a diária.");
      }
      setStatus.run("contratada", current.id);
    } else if (acao === "recusar" && company && ["pendente", "selecionada"].includes(current.situacao)) {
      setStatus.run("recusada", current.id);
    } else if (acao === "retirar" && !company && ["pendente", "selecionada"].includes(current.situacao)) {
      setStatus.run("retirada", current.id);
    } else if (acao === "confirmar" && ["contratada", "concluida"].includes(current.situacao)) {
      if (current.termina_em > now) throw new HttpError(409, "Confirme o serviço após o fim do turno.");
      (company ? markCompany : markFreelancer).run(current.id);
      if (company ? current.confirmou_freelancer : current.confirmou_empresa) setStatus.run("concluida", current.id);
    } else {
      throw new HttpError(409, "Esta ação não está mais disponível. Atualize o painel.");
    }
  }

  async function handle(request, response, path, account) {
    response.setHeader("Cache-Control", "no-store");
    if (!account) throw new HttpError(401, "Entre na sua conta para continuar.");
    if (path === "/api/painel") {
      requireMethod(request, response, "GET");
      const { nome, email, perfil: tipo, empresa } = account;
      const now = localClock();
      const company = tipo === "empresa";
      return json(response, 200, {
        conta: { nome, email, perfil: tipo, empresa },
        agora: now,
        vagas: company ? companyJobs.all(account.id) : openJobs.all(now, account.id),
        candidaturas: company ? companyApplications.all(account.id) : ownApplications.all(account.id),
        saldo: company ? saldo(account.id) : null,
        ...(company && { opcoesRecarga: demoCreditOptions }),
      });
    }

    requireMethod(request, response, "POST");
    requireSameOrigin(request);
    const input = await readJson(request, 8192);
    const now = localClock();
    if (path === "/api/painel/vagas") {
      profile(account, "empresa");
      publishJob(account.id, input);
    } else if (path === "/api/painel/candidatar") {
      profile(account, "freelancer");
      return json(response, 200, { ok: true, candidatura: applyForJob(account, input, now) });
    } else if (path === "/api/painel/candidatura") {
      if (!Number.isSafeInteger(input?.id)) throw new HttpError(400, "Candidatura inválida.");
      transaction(() => act(account, input, now));
    } else if (path === "/api/painel/saldo-teste") {
      profile(account, "empresa");
      return json(response, 200, { ok: true, saldo: addDemoCredit(account.id, input) });
    } else {
      throw new HttpError(404, "Página não encontrada.");
    }
    return json(response, 200, { ok: true });
  }

  return { handle, publishJob };
}
