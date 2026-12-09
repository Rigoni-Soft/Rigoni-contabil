// Sonda das migrations: as de supabase/migrations que o banco local ainda não aplicou.
// Banco atrasado faz o e2e e a integração falharem com "Could not find the function ..." sem apontar a causa.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const CONTAINER_DO_BANCO = "supabase_db_Rigoni-contabil";
const PASTA = "supabase/migrations";

export function migracoesPendentes() {
  const consulta = spawnSync(
    "docker",
    [
      "exec",
      "-i",
      CONTAINER_DO_BANCO,
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-Atc",
      "select version from supabase_migrations.schema_migrations",
    ],
    { encoding: "utf8" },
  );
  if (consulta.status !== 0) return undefined;
  const aplicadas = new Set(consulta.stdout.split(/\r?\n/).filter(Boolean));
  return readdirSync(PASTA)
    .filter((arquivo) => arquivo.endsWith(".sql"))
    .filter((arquivo) => !aplicadas.has(arquivo.split("_")[0]));
}

export function avisoDeMigracoes(pendentes) {
  if (!pendentes || pendentes.length === 0) return undefined;
  return `o banco local não aplicou ${pendentes.length} migration(s): ${pendentes.join(", ")}. Rode \`npx supabase migration up --local --include-all\`.`;
}
