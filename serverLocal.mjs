import { mkdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { createApplication } from "./server/application.mjs";
import { publicFiles } from "./server/assets.mjs";

const host = "127.0.0.1";
const workspace = new URL("./", import.meta.url);
const folder = new URL("ensaio/", workspace);
mkdirSync(folder, { recursive: true });
const filename = new URL("cena-7.sqlite", folder);
const database = new DatabaseSync(filename, { enableForeignKeyConstraints: true });
const app = createApplication(database, { files: await publicFiles(), readAsset: (file) => readFile(new URL(file, workspace)), secureCookie: false, seed: true });
const proof = new DatabaseSync(filename, { readOnly: true });
const defaultTitle = "Auxiliar de eventos - Cena 7";
const source = readFileSync(new URL("cena-7.sql", workspace), "utf8");
const sql = source.replace("'Auxiliar de eventos - Cena 7'", "?");
const query = proof.prepare(sql);
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const company = { nome: "Equipe Cena Sete", email: "equipe-cena7@trampoja.invalid", perfil: "empresa", empresa: "Empresa Cena 7", senha: "Somente-Ensaio-Cena7!2026" };

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
function studio(title) {
  const rows = query.all(title);
  const headers = ["ID", "Título", "Categoria", "Bairro", "Data", "Diária", "Vagas", "Empresa"];
  const cells = rows.map((row) => [row.id, row.titulo, row.categoria, row.bairro, row.data, money.format(row.diaria_reais), row.vagas, row.empresa]);
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trampo Já · Consulta SQLite</title><style>
    *{box-sizing:border-box} body{margin:0;background:#f4efe5;color:#231e17;font:16px/1.5 system-ui,sans-serif} main{width:min(1200px,100% - 36px);margin:48px auto} h1{font-size:clamp(2rem,5vw,3.1rem);line-height:1.15;margin:0 0 8px} p{margin:0 0 20px} form{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:24px 0 15px} label{display:grid;gap:5px;flex:1;min-width:210px} input,button{font:inherit;padding:10px 14px;border:1px solid #c6b9a6;border-radius:8px} button{background:#443223;color:white;cursor:pointer} pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:18px;border-radius:10px;background:#25201a;color:#f7ead3} .results{overflow:auto;background:white;padding:16px;border-radius:10px} table{border-collapse:collapse;width:100%;text-align:left} th,td{padding:10px;border-bottom:1px solid #ded7ce} a{color:#563c24}
    </style></head><body><main><h1>Consulta do banco SQLite</h1><p>Trampo Já · tabela <code>vagas</code> · banco de ensaio</p>
    <a href="/minha-conta" target="_blank" rel="noopener">Abrir painel da empresa</a>
    <form method="get"><label>Título exato da vaga<input name="titulo" maxlength="100" value="${escape(title)}" required></label><button>Executar consulta</button></form>
    <pre>${escape(sql.trim())}</pre>
    <section class="results"><p><strong>${rows.length === 1 ? "1 registro encontrado" : rows.length + " registros encontrados"}</strong></p>
    <table><thead><tr>${headers.map((head) => `<th scope="col">${head}</th>`).join("")}</tr></thead><tbody>
    ${cells.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></section></main></body></html>`;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  if (url.pathname === "/cena-7/entrar" && request.method === "GET") {
    const page = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Trampo Já · Cena 7</title><p id="status">Abrindo a conta de ensaio...</p><script>
      fetch("/api/auth/entrar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(${JSON.stringify({ email: company.email, senha: company.senha })})})
        .then(response=>{if(!response.ok)throw Error();location.replace("/minha-conta")})
        .catch(()=>document.getElementById("status").textContent="Não foi possível abrir a conta. Reinicie o ensaio.");
      </script></html>`;
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return response.end(page);
  }
  if (url.pathname === "/cena-7/banco" && request.method === "GET") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return response.end(studio(url.searchParams.get("titulo")?.trim().slice(0, 100) || defaultTitle));
  }
  return app(request, response);
});
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, host, resolve);
});
const base = `http://${host}:${server.address().port}`;
try {
  const registered = await fetch(base + "/api/auth/cadastro", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(company),
  });
  if (![201, 409].includes(registered.status)) throw new Error("Não foi possível preparar a conta de ensaio.");
} catch (error) {
  server.close();
  throw error;
}
const panelUrl = base + "/cena-7/entrar";
const proofUrl = base + "/cena-7/banco";
console.log(`\nPainel da empresa: ${panelUrl}\nConsulta SQLite:  ${proofUrl}\n\nMantenha esta janela aberta durante a gravação. Ctrl+C encerra o ensaio.\n`);
if (process.platform === "win32" && !process.argv.includes("--sem-navegador")) {
  for (const url of [panelUrl, proofUrl]) {
    const browser = spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], { stdio: "ignore", windowsHide: true });
    browser.on("error", () => {});
  }
}
