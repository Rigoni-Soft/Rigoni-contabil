import { execFileSync } from "node:child_process";

// docs/testes.md §1.2 e §4.3: mudança de comportamento visível pede um *.e2e.ts no mesmo diff,
// porque o --only-changed seleciona arquivo de teste alterado, não código alterado.
// Vale para commit feat/fix que mexe em tela (.tsx de src, fora de spec); refactor, style e test ficam de fora.
const COMMIT_DE_COMPORTAMENTO = /^(feat|fix)(\([^)]*\))?!?:/;
const TELA = /^src\/.+\.tsx$/;
const SPEC = /\.spec\.tsx$/;
const E2E = /^e2e\/.+\.e2e\.ts$/;

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });
const linhas = (saida) => saida.split(/\r?\n/).filter(Boolean);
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
  console.error("base do diff não encontrada: passe `yarn check:e2e-diff <base>`");
  process.exit(1);
}

const telasDeComportamento = new Set();
for (const linha of linhas(git("log", "--format=%H %s", `${base}..HEAD`))) {
  const [hash, ...assunto] = linha.split(" ");
  if (!COMMIT_DE_COMPORTAMENTO.test(assunto.join(" "))) continue;
  const arquivos = linhas(git("diff-tree", "--no-commit-id", "--name-only", "-r", hash));
  for (const arquivo of arquivos) {
    if (TELA.test(arquivo) && !SPEC.test(arquivo)) telasDeComportamento.add(arquivo);
  }
}

const alterados = linhas(git("diff", "--name-only", `${base}...HEAD`));
if (telasDeComportamento.size === 0 || alterados.some((arquivo) => E2E.test(arquivo))) {
  console.log("e2e no diff ok");
  process.exit(0);
}

for (const arquivo of telasDeComportamento) console.error(arquivo);
console.error(
  `\n${telasDeComportamento.size} tela(s) mudada(s) em commit feat/fix e nenhum *.e2e.ts no diff: crie ou atualize o e2e do cenário principal (docs/testes.md §1.2 e §4.3).`,
);
process.exit(1);
