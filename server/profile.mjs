import { HttpError, json, readJson, requireSameOrigin } from "./http.mjs";
import { categories } from "./marketplace.mjs";
import { inTransaction } from "./transaction.mjs";

function text(value, label, max, min = 0) {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (normalized.length < min || normalized.length > max) {
    throw new HttpError(400, `Confira o campo ${label}.`);
  }
  return normalized;
}

function phone(value) {
  if (!value) return "";
  const digits = value.replace(/\D/gu, "");
  const local = /^55\d{10,11}$/u.test(digits) ? digits.slice(2) : digits;
  if (!/^\+?[\d().\s-]+$/u.test(value) || !/^\d{10,11}$/u.test(local) ||
      (value.startsWith("+") && local === digits)) {
    throw new HttpError(400, "Informe um telefone brasileiro com DDD.");
  }
  return `(${local.slice(0, 2)}) ${local.slice(2, -4)}-${local.slice(-4)}`;
}

function website(value) {
  if (!value) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/iu.test(value) ? value : `https://${value}`);
    if (["http:", "https:"].includes(url.protocol) && url.hostname.includes(".") &&
        !url.username && !url.password && url.href.length <= 240) {
      return url.href;
    }
  } catch {
    // A malformed address gets the same field error below.
  }
  throw new HttpError(400, "Informe um site válido, como https://empresa.com.br.");
}

function workAreas(value) {
  if (!Array.isArray(value) || value.length > categories.length || value.some((area) => !categories.includes(area))) {
    throw new HttpError(400, "Selecione áreas de trabalho disponíveis no piloto.");
  }
  return categories.filter((area) => value.includes(area));
}

export function createProfile(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS perfis (
      conta_id INTEGER PRIMARY KEY REFERENCES contas(id) ON DELETE CASCADE,
      telefone TEXT NOT NULL,
      bairro TEXT NOT NULL,
      apresentacao TEXT NOT NULL,
      areas TEXT NOT NULL,
      experiencia TEXT NOT NULL,
      disponibilidade TEXT NOT NULL,
      segmento TEXT NOT NULL,
      site TEXT NOT NULL
    ) STRICT
  `);
  const getProfile = database.prepare(`
    SELECT telefone, bairro, apresentacao, areas, experiencia, disponibilidade, segmento, site
    FROM perfis WHERE conta_id = ?
  `);
  const updateAccount = database.prepare("UPDATE contas SET nome = ?, empresa = ? WHERE id = ?");
  const updateProfile = database.prepare(`
    INSERT INTO perfis (conta_id, telefone, bairro, apresentacao, areas, experiencia, disponibilidade, segmento, site)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (conta_id) DO UPDATE SET
      telefone = excluded.telefone, bairro = excluded.bairro, apresentacao = excluded.apresentacao,
      areas = excluded.areas, experiencia = excluded.experiencia, disponibilidade = excluded.disponibilidade,
      segmento = excluded.segmento, site = excluded.site
  `);

  function payload(account, details) {
    const { nome, email, perfil, empresa } = account;
    return {
      conta: { nome, email, perfil, empresa },
      detalhes: {
        telefone: details?.telefone ?? "",
        bairro: details?.bairro ?? "",
        apresentacao: details?.apresentacao ?? "",
        areas: details ? JSON.parse(details.areas) : [],
        experiencia: details?.experiencia ?? "",
        disponibilidade: details?.disponibilidade ?? "",
        segmento: details?.segmento ?? "",
        site: details?.site ?? "",
      },
    };
  }

  async function handle(request, response, account) {
    response.setHeader("Cache-Control", "no-store");
    if (!account) throw new HttpError(401, "Entre na sua conta para continuar.");
    if (request.method === "GET") {
      return json(response, 200, payload(account, getProfile.get(account.id)));
    }
    if (request.method !== "POST") {
      response.setHeader("Allow", "GET, POST");
      throw new HttpError(405, "Método não permitido.");
    }

    requireSameOrigin(request);
    const input = await readJson(request, 8192);
    const company = account.perfil === "empresa";
    const nome = text(input?.nome, "Nome", 100, 2);
    const empresa = company ? text(input?.empresa, "Nome da empresa", 120, 2) : null;
    const details = {
      telefone: phone(text(input.telefone, "Telefone", 32)),
      bairro: text(input.bairro, "Bairro", 80),
      apresentacao: text(input.apresentacao, "Apresentação", 500),
      areas: JSON.stringify(company ? [] : workAreas(input.areas)),
      experiencia: company ? "" : text(input.experiencia, "Experiência", 400),
      disponibilidade: company ? "" : text(input.disponibilidade, "Disponibilidade", 160),
      segmento: company ? text(input.segmento, "Segmento", 100) : "",
      site: company ? website(text(input.site, "Site", 240)) : "",
    };

    inTransaction(database, () => {
      updateAccount.run(nome, empresa, account.id);
      updateProfile.run(account.id, details.telefone, details.bairro, details.apresentacao, details.areas,
        details.experiencia, details.disponibilidade, details.segmento, details.site);
    });
    return json(response, 200, payload({ ...account, nome, empresa }, details));
  }

  return { handle };
}
