import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASELINE = "scripts/specs-sem-teste.baseline.txt";
const BASELINE_DO_MOCK = "scripts/specs-sem-mock-do-hook.baseline.txt";
const HOOKS_IMPORTADOS = /from\s+["'][^"']*\/(use-[^"'/]*\.hook)["']/g;
const HOOKS_MOCKADOS = /jest\.mock\(\s*["'][^"']*\/(use-[^"'/]*)["']/g;
const ALVO = /\.(container|component|page)\.tsx$/;
const PASTA_DE_VIEW = /src\/presentation\/components\/(molecules|organisms|pages)\//;

const nomes = (caminho, padrao) =>
  [...readFileSync(caminho, "utf8").matchAll(padrao)].map((achado) => achado[1]);

function arquivos(dir, acumulado = []) {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const caminho = join(dir, entrada.name).replaceAll("\\", "/");
    if (entrada.isDirectory()) arquivos(caminho, acumulado);
    else acumulado.push(caminho);
  }
  return acumulado;
}

const exigeSpec = (caminho) =>
  ALVO.test(caminho) && (caminho.endsWith(".container.tsx") || PASTA_DE_VIEW.test(caminho));

const semSpec = arquivos("src")
  .filter((caminho) => exigeSpec(caminho) && !existsSync(caminho.replace(/\.tsx$/, ".spec.tsx")))
  .sort();

const semMockDoHook = arquivos("src")
  .filter((caminho) => {
    const spec = caminho.replace(/\.tsx$/, ".spec.tsx");
    if (!caminho.endsWith(".container.tsx") || !existsSync(spec)) return false;
    const importados = nomes(caminho, HOOKS_IMPORTADOS);
    if (importados.length === 0) return false;
    const mockados = nomes(spec, HOOKS_MOCKADOS);
    return !importados.some((hook) => mockados.includes(hook));
  })
  .sort();

const REGRAS = [
  {
    baseline: BASELINE,
    atuais: semSpec,
    falta: "sem *.spec.tsx ao lado",
    resolvido: "já tem spec",
  },
  {
    baseline: BASELINE_DO_MOCK,
    atuais: semMockDoHook,
    falta: "o spec não substitui com jest.mock um hook que o Container importa",
    resolvido: "o spec já mocka o hook",
  },
];

if (process.argv.includes("--gerar-baseline")) {
  for (const { baseline, atuais } of REGRAS) {
    writeFileSync(baseline, `${atuais.join("\n")}\n`);
    console.log(`${baseline}: ${atuais.length} arquivos`);
  }
  process.exit(0);
}

let falhou = false;
for (const { baseline, atuais, falta, resolvido } of REGRAS) {
  const aceitos = new Set(readFileSync(baseline, "utf8").split(/\r?\n/).filter(Boolean));
  const novos = atuais.filter((caminho) => !aceitos.has(caminho));
  const resolvidos = [...aceitos].filter((caminho) => !atuais.includes(caminho));
  for (const caminho of novos) console.error(`${caminho}: ${falta} (docs/testes.md §4.1)`);
  for (const caminho of resolvidos) console.error(`${caminho}: ${resolvido}; tire do ${baseline}`);
  falhou ||= novos.length > 0 || resolvidos.length > 0;
}
if (falhou) process.exit(1);
console.log("specs de Container e Views ok");
