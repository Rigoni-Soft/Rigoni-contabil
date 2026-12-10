/** @jest-environment node */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const SCRIPT = resolve("scripts/check-comentarios.mjs");
const COMENTARIO = `${"/".repeat(2)} explica o obvio\n`;

const EXAMINADOS = [
  ".claude/scripts/a.mjs",
  ".dependency-cruiser.cjs",
  "e2e/a.e2e.ts",
  "scripts/a.mjs",
  "scripts/a.spec.ts",
  "src/a.ts",
  "src/a.tsx",
  "test-support/a.ts",
];
const IGNORADOS = ["docs/a.ts", "jest.config.mjs", "scripts/a.txt", "src/a.css"];

const git = (cwd: string, ...args: string[]) =>
  execFileSync(
    "git",
    [
      ...["-c", "user.name=t", "-c", "user.email=t@t"],
      ...["-c", "commit.gpgsign=false", "-c", "core.autocrlf=false"],
      ...args,
    ],
    { cwd, encoding: "utf8" },
  );

const rodarCheck = (arquivos: string[], conteudo: string) => {
  const dir = mkdtempSync(join(tmpdir(), "check-comentarios-"));
  try {
    git(dir, "init", "-q", "-b", "main");
    git(dir, "commit", "-q", "--allow-empty", "-m", "base");
    for (const arquivo of arquivos) {
      mkdirSync(join(dir, dirname(arquivo)), { recursive: true });
      writeFileSync(join(dir, arquivo), conteudo);
    }
    git(dir, "add", ".");
    git(dir, "commit", "-q", "-m", "caso");
    return spawnSync("node", [SCRIPT, "HEAD~1"], { cwd: dir, encoding: "utf8" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const acusados = (stderr: string) =>
  stderr
    .split("\n")
    .flatMap((linha) => /^(.+):\d+: /.exec(linha)?.[1] ?? [])
    .sort();

describe("check-comentarios", () => {
  it("acusa comentário novo só nos caminhos de código que o check examina", () => {
    const r = rodarCheck([...EXAMINADOS, ...IGNORADOS], COMENTARIO);

    expect(r.status).toBe(1);
    expect(acusados(r.stderr)).toEqual(EXAMINADOS);
  });

  it("acusa comentário novo em migration SQL", () => {
    const r = rodarCheck(["supabase/migrations/a.sql"], "-- explica o obvio\n");

    expect(r.status).toBe(1);
    expect(acusados(r.stderr)).toEqual(["supabase/migrations/a.sql"]);
  });

  it("aceita comentário de ferramenta", () => {
    const r = rodarCheck(["src/a.ts"], `${"/".repeat(2)} eslint-disable-next-line\n`);

    expect(r.status).toBe(0);
  });
});
