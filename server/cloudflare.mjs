import { DurableObject } from "cloudflare:workers";
import { Readable } from "node:stream";
import { createApplication } from "./application.mjs";

function storageDatabase(storage) {
  const sql = storage.sql;
  return {
    exec(statement) {
      sql.exec(statement).toArray();
    },
    prepare(statement) {
      const execute = (...values) => sql.exec(statement, ...values.map((value) =>
        ArrayBuffer.isView(value) ? value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) : value));
      return {
        all: (...values) => execute(...values).toArray(),
        get: (...values) => execute(...values).toArray()[0],
        run(...values) {
          const cursor = execute(...values);
          cursor.toArray();
          return { changes: cursor.rowsWritten };
        },
      };
    },
    transactionSync: (operation) => storage.transactionSync(operation),
  };
}

export class TrampoDatabase extends DurableObject {
  constructor(state, env) {
    super(state, env);
    const seed = !state.storage.kv.get("demo-jobs-installed");
    this.handle = createApplication(storageDatabase(state.storage), { secureCookie: true, seed });
    if (seed) state.storage.kv.put("demo-jobs-installed", true);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const stream = request.body ? Readable.fromWeb(request.body) : Readable.from([]);
    const input = Object.assign(stream, {
      method: request.method,
      url: url.pathname + url.search,
      expectedOrigin: url.origin,
      headers: Object.fromEntries(request.headers),
      socket: { remoteAddress: request.headers.get("CF-Connecting-IP") ?? "local" },
    });
    const headers = new Headers();
    let status = 200;
    let body;
    const output = {
      headersSent: false,
      setHeader(name, value) {
        headers.set(name, value);
      },
      writeHead(code, fields) {
        status = code;
        for (const [name, value] of Object.entries(fields)) headers.set(name, value);
        this.headersSent = true;
      },
      end(content) {
        body = content;
      },
    };
    await this.handle(input, output);
    return new Response(request.method === "HEAD" ? null : body, { status, headers });
  }
}

export default {
  fetch(request, env) {
    return env.MARKETPLACE.getByName("trampo-ja").fetch(request);
  },
};
