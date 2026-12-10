import { execFileSync } from "node:child_process";

const ARQUIVO =
  /^((src|test-support|e2e)\/.+\.tsx?|(\.claude\/)?scripts\/.+\.(mjs|tsx?)|\.dependency-cruiser\.cjs)$/;
const MIGRATION = /^supabase\/migrations\/.+\.sql$/;
const PASTAS = [
  "src",
  "test-support",
  "e2e",
  "scripts",
  ".claude/scripts",
  "supabase/migrations",
  ".dependency-cruiser.cjs",
];
const COMENTARIO = /^\s*(\/\/|\/\*)/;
const COMENTARIO_SQL = /^\s*(--|\/\*)/;
const DE_FERRAMENTA =
  /eslint-disable|eslint-enable|@ts-|istanbul|prettier-ignore|@jest-environment|TODO\(#\d+\)|\/\/\/ <reference/;

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
const existe = (ref) => {
  try {
    git("rev-parse", "--verify", "--quiet", ref);
    return true;
  } catch {
    return false;
  }
};

const pedida = process.argv[2] ?? process.env.DESIGN_BASE;
const base = [pedida, pedida && `origin/${pedida}`, "origin/develop", "develop"]
  .filter(Boolean)
  .find(existe);
if (!base) {
  console.error("base do diff não encontrada: passe `yarn check:comentarios <base>`");
  process.exit(1);
}

const achados = [];
let arquivo = null;
let numero = 0;
for (const linha of git("diff", "-U0", `${base}...HEAD`, "--", ...PASTAS).split(/\r?\n/)) {
  if (linha.startsWith("+++ ")) {
    arquivo = linha.startsWith("+++ b/") ? linha.slice(6) : null;
    continue;
  }
  const hunk = /^@@ -\S+ \+(\d+)/.exec(linha);
  if (hunk) {
    numero = Number(hunk[1]);
    continue;
  }
  if (!linha.startsWith("+")) continue;
  const texto = linha.slice(1);
  const padrao =
    arquivo && MIGRATION.test(arquivo)
      ? COMENTARIO_SQL
      : arquivo && ARQUIVO.test(arquivo)
        ? COMENTARIO
        : null;
  if (padrao?.test(texto) && !DE_FERRAMENTA.test(texto))
    achados.push(`${arquivo}:${numero}: ${texto.trim()}`);
  numero += 1;
}

for (const achado of achados) console.error(achado);
if (achados.length > 0) {
  console.error(
    `\n${achados.length} comentário(s) novo(s): renomeie ou extraia até o código se explicar (docs/arquitetura.md, seção 2).`,
  );
  process.exit(1);
}
console.log("nenhum comentário novo no diff");
