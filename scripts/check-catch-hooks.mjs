import { execFileSync } from "node:child_process";

const HOOK = /^src\/.+\/use-[^/]+\.hook\.tsx?$/;
const CATCH_SEM_BINDING = /\bcatch\s*\{/;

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
  console.error("base do diff não encontrada: passe `yarn check:catch-hooks <base>`");
  process.exit(1);
}

const achados = [];
let arquivo = null;
let numero = 0;
for (const linha of git("diff", "-U0", `${base}...HEAD`, "--", "src").split(/\r?\n/)) {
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
  if (arquivo && HOOK.test(arquivo) && CATCH_SEM_BINDING.test(linha))
    achados.push(`${arquivo}:${numero}: ${linha.slice(1).trim()}`);
  numero += 1;
}

for (const achado of achados) console.error(achado);
if (achados.length > 0) {
  console.error(
    `\n${achados.length} catch(es) sem binding em hook: use catch (falha), registre em console.error e diga a causa com mensagemDaFalha (docs/arquitetura.md, seção 3.8).`,
  );
  process.exit(1);
}
console.log("nenhum catch sem binding novo em hook");
