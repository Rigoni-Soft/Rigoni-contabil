import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const MIGRATION = /^supabase\/migrations\/.+\.sql$/;
const FUNCAO_NOVA = /^CREATE FUNCTION public\.(\w+)\(([^)]*)\)[^;]*?RETURNS\s+(\w+)/gim;

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
const existe = (ref) => {
  try {
    git("rev-parse", "--verify", "--quiet", ref);
    return true;
  } catch {
    return false;
  }
};

export function funcoesSemRevoke(sql) {
  const achadas = [];
  for (const [, nome, , retorno] of sql.matchAll(FUNCAO_NOVA)) {
    if (retorno.toLowerCase() === "trigger") continue;
    const revoga = new RegExp(`REVOKE\\s+ALL\\s+ON\\s+FUNCTION\\s+public\\.${nome}\\(`, "i");
    if (!revoga.test(sql)) achadas.push(nome);
  }
  return achadas;
}

if (process.argv[1]?.endsWith("check-grants.mjs")) {
  const pedida = process.argv[2] ?? process.env.DESIGN_BASE;
  const base = [pedida, pedida && `origin/${pedida}`, "origin/develop", "develop"]
    .filter(Boolean)
    .find(existe);
  if (!base) {
    console.error("base do diff não encontrada: passe `yarn check:grants <base>`");
    process.exit(1);
  }
  const arquivos = git("diff", "--name-only", "--diff-filter=AM", `${base}...HEAD`, "--")
    .split(/\r?\n/)
    .filter((arquivo) => MIGRATION.test(arquivo));
  const achados = arquivos.flatMap((arquivo) =>
    funcoesSemRevoke(readFileSync(arquivo, "utf8")).map((nome) => `${arquivo}: ${nome}`),
  );
  for (const achado of achados) console.error(achado);
  if (achados.length > 0) {
    console.error(
      `\n${achados.length} função(ões) nova(s) sem REVOKE ALL ... FROM PUBLIC, anon (docs/arquitetura.md, seção 3.14).`,
    );
    process.exit(1);
  }
  console.log("funções novas das migrations revogam o acesso público");
}
