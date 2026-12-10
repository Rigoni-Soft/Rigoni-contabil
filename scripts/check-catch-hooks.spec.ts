/** @jest-environment node */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const SCRIPT = resolve("scripts/check-catch-hooks.mjs");
const SEM_BINDING = "try {\n  f();\n} catch {\n  g();\n}\n";
const COM_BINDING = "try {\n  f();\n} catch (falha) {\n  g(falha);\n}\n";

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

const rodarCheck = (arquivos: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), "check-catch-hooks-"));
  try {
    git(dir, "init", "-q", "-b", "main");
    git(dir, "commit", "-q", "--allow-empty", "-m", "base");
    for (const [arquivo, conteudo] of Object.entries(arquivos)) {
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

describe("check-catch-hooks", () => {
  it("acusa catch sem binding novo em hook, e só em hook", () => {
    const r = rodarCheck({
      "src/m/use-a.hook.ts": SEM_BINDING,
      "src/m/use-b.hook.tsx": SEM_BINDING,
      "src/m/outro.ts": SEM_BINDING,
      "src/m/use-a.hook.spec.ts": SEM_BINDING,
    });

    expect(r.status).toBe(1);
    expect(r.stderr).toContain("src/m/use-a.hook.ts:3:");
    expect(r.stderr).toContain("src/m/use-b.hook.tsx:3:");
    expect(r.stderr).not.toContain("outro.ts");
    expect(r.stderr).not.toContain("spec");
  });

  it("aceita catch com binding", () => {
    const r = rodarCheck({ "src/m/use-a.hook.ts": COM_BINDING });

    expect(r.status).toBe(0);
  });
});
