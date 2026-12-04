export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function send(response, status, body, contentType = "application/json; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
  });
  response.end(body);
}

export function json(response, status, data) {
  send(response, status, JSON.stringify(data));
}

export function requireMethod(request, response, method) {
  if (request.method === method) return;
  response.setHeader("Allow", method);
  throw new HttpError(405, "Método não permitido.");
}

export function requireSameOrigin(request) {
  const protocol = process.env.TRAMPO_SECURE_COOKIES === "1" ? "https" : "http";
  const expected = request.expectedOrigin ?? (process.env.TRAMPO_ORIGIN || `${protocol}://${request.headers.host}`);
  if ((request.headers.origin && request.headers.origin !== expected) ||
      request.headers["sec-fetch-site"] === "cross-site") {
    throw new HttpError(403, "Origem da solicitação não permitida.");
  }
}

export async function readJson(request, maximumBytes = 4096) {
  const contentType = request.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new HttpError(415, "Envie os dados em JSON.");
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maximumBytes) {
      request.resume();
      throw new HttpError(413, "Envio muito grande.");
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Dados inválidos.");
  }
}

export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email);
}
