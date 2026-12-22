import { execFileSync } from "node:child_process";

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

const TELA_NOVA =
  /^src\/(app\/.+\/page|presentation\/components\/(organisms|pages)\/.+\.component)\.tsx$/;

const telasDeComportamento = new Set();
const telasNovas = new Set();
for (const linha of linhas(git("log", "--format=%H %s", `${base}..HEAD`))) {
  const [hash, ...assunto] = linha.split(" ");
  if (!COMMIT_DE_COMPORTAMENTO.test(assunto.join(" "))) continue;
  const arquivos = linhas(git("diff-tree", "--no-commit-id", "--name-status", "-r", hash));
  for (const entrada of arquivos) {
    const [status, arquivo] = entrada.split("\t");
    if (!TELA.test(arquivo) || SPEC.test(arquivo)) continue;
    telasDeComportamento.add(arquivo);
    if (status === "A" && TELA_NOVA.test(arquivo)) telasNovas.add(arquivo);
  }
}

const alterados = linhas(git("diff", "--name-only", `${base}...HEAD`));
const e2eNovos = linhas(git("diff", "--name-only", "--diff-filter=A", `${base}...HEAD`));
const semE2e = telasDeComportamento.size > 0 && !alterados.some((arquivo) => E2E.test(arquivo));
const semE2eNovo = telasNovas.size > 0 && !e2eNovos.some((arquivo) => E2E.test(arquivo));
if (!semE2e && !semE2eNovo) {
  console.log("e2e no diff ok");
  process.exit(0);
}

if (semE2e) {
  for (const arquivo of telasDeComportamento) console.error(arquivo);
  console.error(
    `\n${telasDeComportamento.size} tela(s) mudada(s) em commit feat/fix e nenhum *.e2e.ts no diff: crie ou atualize o e2e do cenário principal (docs/testes.md §1.2 e §4.3).`,
  );
} else {
  for (const arquivo of telasNovas) console.error(arquivo);
  console.error(
    `\n${telasNovas.size} página(s) ou organismo(s) novo(s) em commit feat/fix e nenhum *.e2e.ts novo no diff: crie o e2e da jornada nova (docs/testes.md §1.2 e §4.3).`,
  );
}
process.exit(1);
