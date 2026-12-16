// Hook SessionStart / UserPromptSubmit: avisa (nunca bloqueia) quando
// 1) CLAUDE.md/AGENTS.md passam do tamanho (ideal 100, média 150, máximo 200 linhas);
// 2) a janela de contexto se aproxima de 400k tokens (aviso em 300k, 350k e a cada prompt a partir de 400k).
// /compact e /clear são do usuário: o hook só avisa.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ARQUIVOS = ["CLAUDE.md", "AGENTS.md"];
const FAIXAS_DOC = { media: 150, maximo: 200 };
const FAIXAS_CTX = [300_000, 350_000, 400_000];

let entrada = "";
process.stdin.on("data", (c) => (entrada += c));
process.stdin.on("end", () => {
  let dados;
  try {
    dados = JSON.parse(entrada);
  } catch {
    return;
  }
  const evento = dados.hook_event_name;
  const avisos = evento === "SessionStart" ? avisosDocs() : avisosContexto(dados);
  if (!avisos.length) return;
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: evento, additionalContext: avisos.join("\n") },
    }),
  );
});

function avisosDocs() {
  const raiz = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const avisos = [];
  for (const nome of ARQUIVOS) {
    const caminho = join(raiz, nome);
    if (!existsSync(caminho)) continue;
    const linhas = readFileSync(caminho, "utf8").split(/\r?\n/).length;
    if (linhas > FAIXAS_DOC.maximo)
      avisos.push(`⚠️ ${nome} tem ${linhas} linhas (máximo ${FAIXAS_DOC.maximo}). Avise o usuário e proponha enxugar (mover detalhe para docs/ ou skills).`);
    else if (linhas > FAIXAS_DOC.media)
      avisos.push(`ℹ️ ${nome} tem ${linhas} linhas (acima da média de ${FAIXAS_DOC.media}; ideal 100, máximo ${FAIXAS_DOC.maximo}).`);
  }
  return avisos;
}

function tokensEmUso(transcriptPath) {
  if (!transcriptPath || !existsSync(transcriptPath)) return 0;
  const linhas = readFileSync(transcriptPath, "utf8").trimEnd().split("\n");
  for (let i = linhas.length - 1; i >= 0; i--) {
    try {
      const linha = JSON.parse(linhas[i]);
      if (linha.subtype === "compact_boundary") return linha.compactMetadata?.postTokens ?? 0;
      const u = linha.message?.usage;
      if (u) return (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
    } catch {}
  }
  return 0;
}

function avisosContexto(dados) {
  const tokens = tokensEmUso(dados.transcript_path);
  const faixa = FAIXAS_CTX.filter((f) => tokens >= f).length; // 0..3
  const marca = join(tmpdir(), `claude-ctx-${String(dados.session_id ?? "x").replace(/[^\w-]/g, "")}`);
  if (!faixa) {
    if (existsSync(marca)) writeFileSync(marca, "0"); // depois do /compact, 300k e 350k voltam a avisar
    return [];
  }
  let ultima = 0;
  try {
    ultima = Number(readFileSync(marca, "utf8")) || 0;
  } catch {}
  if (faixa <= ultima && faixa < 3) return []; // 300k/350k avisam uma vez; 400k+ avisa sempre
  try {
    writeFileSync(marca, String(faixa));
  } catch {}
  const k = Math.round(tokens / 1000);
  if (faixa === 3)
    return [`🛑 Contexto em ~${k}k tokens (limite 400k). Interrompa o trabalho e diga ao usuário para rodar /compact (ou /clear) agora, antes de continuar.`];
  return [`⚠️ Contexto em ~${k}k tokens, perto do limite de 400k. Avise o usuário e sugira /compact num ponto de parada natural.`];
}
