import { existsSync, readFileSync } from "node:fs";

const ARQUIVO = ".env.local";
const LINHA = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/;

if (existsSync(ARQUIVO)) {
  for (const linha of readFileSync(ARQUIVO, "utf8").split(/\r?\n/)) {
    const par = LINHA.exec(linha);
    if (!par || par[1] in process.env) continue;
    process.env[par[1]] = par[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}
