// Reaplica no Supabase local funções e triggers de uma migration editada depois de aplicada.
// Uso: yarn db:reaplicar <migration.sql> <função ou trigger>...
// Não cobre mudança de assinatura, coluna, policy ou grant.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const [caminho, ...nomes] = process.argv.slice(2);
if (!caminho || !nomes.length) {
  console.error("Uso: yarn db:reaplicar <migration.sql> <função ou trigger>...");
  process.exit(1);
}

const sql = readFileSync(caminho, "utf8").replace(/\r\n/g, "\n");
const comandos = nomes.map((nome) => {
  if (!/^\w+$/.test(nome)) {
    console.error(`Nome inválido: ${nome}`);
    process.exit(1);
  }
  const funcao = sql.match(
    new RegExp(
      `CREATE (?:OR REPLACE )?FUNCTION public\\.${nome}\\s*\\([\\s\\S]*?AS \\$\\$[\\s\\S]*?\\$\\$;`,
      "i",
    ),
  );
  if (funcao) return funcao[0].replace(/^CREATE (?:OR REPLACE )?/i, "CREATE OR REPLACE ");
  const trigger = sql.match(new RegExp(`CREATE TRIGGER ${nome}\\s[\\s\\S]*?;`, "i"));
  const tabela = trigger?.[0].match(/\sON\s+([\w.]+)/i)?.[1];
  if (trigger && tabela) return `DROP TRIGGER IF EXISTS ${nome} ON ${tabela};\n${trigger[0]}`;
  console.error(`${nome}: não há função nem trigger com esse nome em ${caminho}`);
  process.exit(1);
});

try {
  execFileSync(
    "docker",
    [
      "exec", "-i", "supabase_db_Rigoni-contabil",
      "psql", "-v", "ON_ERROR_STOP=1", "--single-transaction", "-U", "postgres", "-d", "postgres",
    ],
    { input: comandos.join("\n"), stdio: ["pipe", "inherit", "inherit"] },
  );
} catch (erro) {
  console.error(`Nada foi reaplicado: ${erro.message}`);
  process.exit(1);
}
