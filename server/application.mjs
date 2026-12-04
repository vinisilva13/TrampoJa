import { accountPages, homePage, modelPages } from "../modelos/pages.mjs";
import { createAuth } from "./auth.mjs";
import { seedDemoJobs } from "./demo-jobs.mjs";
import { HttpError, isEmail, json, normalizeEmail, readJson, requireMethod, requireSameOrigin, send } from "./http.mjs";
import { createMarketplace } from "./marketplace.mjs";
import { createProfile } from "./profile.mjs";

export function createApplication(database, { files = new Map(), readAsset, secureCookie, seed = false } = {}) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS interesses (
      perfil TEXT NOT NULL CHECK (perfil IN ('empresa', 'freelancer')),
      email TEXT NOT NULL,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (perfil, email)
    ) STRICT
  `);
  const insertInterest = database.prepare(`
    INSERT INTO interesses (perfil, email)
    VALUES (?, ?)
    ON CONFLICT (perfil, email) DO NOTHING
  `);
  const auth = createAuth(database, { secureCookie });
  const marketplace = createMarketplace(database);
  const profiles = createProfile(database);
  if (seed) seedDemoJobs(database, marketplace.publishJob);

  const pages = new Map([["/", homePage], ["/index.html", homePage], ...modelPages, ...accountPages]);

  async function registerInterest(request, response) {
    requireMethod(request, response, "POST");
    requireSameOrigin(request);
    const data = await readJson(request);
    const perfil = data?.perfil;
    const email = normalizeEmail(data?.email);
    if ((perfil !== "empresa" && perfil !== "freelancer") || !isEmail(email)) {
      throw new HttpError(400, "Informe um perfil e um e-mail válidos.");
    }

    insertInterest.run(perfil, email);
    json(response, 200, { ok: true });
  }

  return async function handle(request, response) {
    try {
      const path = request.url.split("?")[0].replace(/\/$/, "") || "/";
      if (path === "/api/interesses") {
        return await registerInterest(request, response);
      }
      if (path === "/api/conta" || path.startsWith("/api/auth/")) {
        return await auth.handle(request, response, path);
      }
      if (path === "/api/perfil") {
        return await profiles.handle(request, response, auth.currentAccount(request));
      }
      if (path === "/api/painel" || path.startsWith("/api/painel/")) {
        return await marketplace.handle(request, response, path, auth.currentAccount(request));
      }
      const file = files.get(path);
      const page = pages.get(path);
      if (!file && !page) return send(response, 404, "Página não encontrada.", "text/plain; charset=utf-8");
      if (request.method !== "GET" && request.method !== "HEAD") {
        response.setHeader("Allow", "GET, HEAD");
        return send(response, 405, "Método não permitido.", "text/plain; charset=utf-8");
      }

      if (accountPages.has(path)) {
        response.setHeader("Cache-Control", "no-store");
        if (path === "/minha-conta" && !auth.currentAccount(request)) {
          response.writeHead(302, { Location: "/entrar" });
          return response.end();
        }
        if ((path === "/entrar" || path === "/criar-conta") && auth.currentAccount(request)) {
          response.writeHead(302, { Location: "/minha-conta" });
          return response.end();
        }
      }
      const [source, contentType] = file ?? [null, "text/html; charset=utf-8"];
      const body = page ? Buffer.from(page) : await readAsset(source);
      response.setHeader("Content-Length", body.length);
      return send(response, 200, request.method === "HEAD" ? undefined : body, contentType);
    } catch (error) {
      if (error instanceof HttpError) return json(response, error.status, { erro: error.message });
      console.error(error.message);
      if (!response.headersSent) send(response, 500, '{"erro":"Falha ao atender a solicitação."}');
    }
  };
}
