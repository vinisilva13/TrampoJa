import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { HttpError, isEmail, json, normalizeEmail, readJson, requireMethod, requireSameOrigin } from "./http.mjs";
import { inTransaction } from "./transaction.mjs";

const deriveKey = promisify(scrypt);
const sessionLifetime = 7 * 24 * 60 * 60;
const attemptWindow = 15 * 60 * 1000;
const placeholderKey = Buffer.alloc(64);

function passwordKey(password, salt) {
  return deriveKey(password, Buffer.from(salt), 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
}

function sessionHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

function readToken(request, cookieName) {
  const cookie = request.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  const token = cookie?.slice(cookieName.length + 1);
  return token && /^[A-Za-z0-9_-]{43}$/u.test(token) ? token : null;
}

function publicAccount({ nome, email, perfil, empresa }) {
  return { nome, email, perfil, empresa };
}

export function createAuth(database, { secureCookie = process.env.TRAMPO_SECURE_COOKIES === "1" } = {}) {
  const placeholderSalt = randomBytes(16);
  const cookieName = secureCookie ? "__Host-trampo_session" : "trampo_session";
  const cookieAttributes = `Path=/; HttpOnly; SameSite=Lax${secureCookie ? "; Secure" : ""}`;
  database.exec(`
    CREATE TABLE IF NOT EXISTS contas (
      id INTEGER PRIMARY KEY,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      perfil TEXT NOT NULL CHECK (perfil IN ('empresa', 'freelancer')),
      empresa TEXT,
      senha_salt BLOB NOT NULL,
      senha_chave BLOB NOT NULL,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CHECK ((perfil = 'empresa' AND empresa IS NOT NULL) OR (perfil = 'freelancer' AND empresa IS NULL))
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessoes (
      token_hash TEXT PRIMARY KEY,
      conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
      expira_em INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS sessoes_expiracao ON sessoes (expira_em);
  `);

  const insertAccount = database.prepare(`
    INSERT INTO contas (nome, email, perfil, empresa, senha_salt, senha_chave)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING
    RETURNING id, nome, email, perfil, empresa
  `);
  const accountByEmail = database.prepare(`
    SELECT id, nome, email, perfil, empresa, senha_salt, senha_chave FROM contas WHERE email = ?
  `);
  const createSession = database.prepare("INSERT INTO sessoes (token_hash, conta_id, expira_em) VALUES (?, ?, ?)");
  const deleteSession = database.prepare("DELETE FROM sessoes WHERE token_hash = ?");
  const deleteExpired = database.prepare("DELETE FROM sessoes WHERE expira_em <= ?");
  const sessionAccount = database.prepare(`
    SELECT contas.id, contas.nome, contas.email, contas.perfil, contas.empresa
    FROM sessoes JOIN contas ON contas.id = sessoes.conta_id
    WHERE sessoes.token_hash = ? AND sessoes.expira_em > ?
  `);
  const attempts = new Map();
  let nextCleanup = 0;

  function limitAttempts(request) {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [key, value] of attempts) {
        if (value.until <= now) attempts.delete(key);
      }
      nextCleanup = now + attemptWindow;
    }
    const key = request.socket.remoteAddress;
    const window = attempts.get(key);
    if (!window || window.until <= now) {
      attempts.set(key, { count: 1, until: now + attemptWindow });
      return;
    }
    if (window.count >= 25) {
      throw new HttpError(429, "Muitas tentativas. Aguarde alguns minutos e tente novamente.");
    }
    window.count += 1;
  }

  function currentAccount(request) {
    const token = readToken(request, cookieName);
    return token ? sessionAccount.get(sessionHash(token), Date.now()) : undefined;
  }

  function startSession(request, response, getAccount, status) {
    const now = Date.now();
    const token = randomBytes(32).toString("base64url");
    const previous = readToken(request, cookieName);
    const account = inTransaction(database, () => {
      const account = getAccount();
      deleteExpired.run(now);
      if (previous) deleteSession.run(sessionHash(previous));
      createSession.run(sessionHash(token), account.id, now + sessionLifetime * 1000);
      return account;
    });
    response.setHeader("Set-Cookie", `${cookieName}=${token}; ${cookieAttributes}; Max-Age=${sessionLifetime}`);
    json(response, status, { conta: publicAccount(account) });
  }

  async function register(request, response) {
    const data = await readJson(request);
    const nome = typeof data?.nome === "string" ? data.nome.trim() : "";
    const email = normalizeEmail(data?.email);
    const perfil = data?.perfil;
    const empresa = typeof data?.empresa === "string" ? data.empresa.trim() : "";
    const senha = data?.senha;
    if (nome.length < 2 || nome.length > 100 || !isEmail(email)) {
      throw new HttpError(400, "Informe um nome e um e-mail válidos.");
    }
    if (perfil !== "empresa" && perfil !== "freelancer") {
      throw new HttpError(400, "Escolha um perfil para a conta.");
    }
    if (perfil === "empresa" && (empresa.length < 2 || empresa.length > 120)) {
      throw new HttpError(400, "Informe o nome da empresa.");
    }
    if (typeof senha !== "string" || senha.length < 12 || senha.length > 128) {
      throw new HttpError(400, "Escolha uma senha de 12 a 128 caracteres.");
    }

    const salt = randomBytes(16);
    const hash = await passwordKey(senha, salt);
    startSession(request, response, () => {
      const account = insertAccount.get(nome, email, perfil, perfil === "empresa" ? empresa : null, salt, hash);
      if (!account) throw new HttpError(409, "Já existe uma conta com esse e-mail. Entre para continuar.");
      return account;
    }, 201);
  }

  async function login(request, response) {
    const data = await readJson(request);
    const email = normalizeEmail(data?.email);
    const senha = data?.senha;
    if (!isEmail(email) || typeof senha !== "string" || !senha.length || senha.length > 128) {
      throw new HttpError(401, "E-mail ou senha incorretos.");
    }
    const account = accountByEmail.get(email);
    const key = await passwordKey(senha, account?.senha_salt ?? placeholderSalt);
    const matches = timingSafeEqual(key, account ? Buffer.from(account.senha_chave) : placeholderKey);
    if (!account || !matches) throw new HttpError(401, "E-mail ou senha incorretos.");
    startSession(request, response, () => account, 200);
  }

  async function handle(request, response, path) {
    response.setHeader("Cache-Control", "no-store");
    if (path === "/api/conta") {
      requireMethod(request, response, "GET");
      const account = currentAccount(request);
      if (!account) throw new HttpError(401, "Entre na sua conta para continuar.");
      return json(response, 200, { conta: publicAccount(account) });
    }
    if (!["/api/auth/cadastro", "/api/auth/entrar", "/api/auth/sair"].includes(path)) {
      throw new HttpError(404, "Página não encontrada.");
    }

    requireMethod(request, response, "POST");
    requireSameOrigin(request);
    if (path === "/api/auth/sair") {
      const token = readToken(request, cookieName);
      if (token) deleteSession.run(sessionHash(token));
      response.setHeader("Set-Cookie", `${cookieName}=; ${cookieAttributes}; Max-Age=0`);
      return json(response, 200, { ok: true });
    }

    limitAttempts(request);
    return path === "/api/auth/cadastro" ? register(request, response) : login(request, response);
  }

  return { handle, currentAccount };
}
