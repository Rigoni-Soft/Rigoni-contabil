/** @jest-environment node */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("check-naming: adaptador declara a porta", () => {
  let raiz: string;

  const rodar = (arquivo: string, fonte: string) => {
    const caminho = join(raiz, "modules/x/infra/gateways", arquivo);
    mkdirSync(join(caminho, ".."), { recursive: true });
    writeFileSync(caminho, fonte);
    return spawnSync("node", ["scripts/check-naming.mjs", raiz], { encoding: "utf8" });
  };

  beforeEach(() => {
    raiz = mkdtempSync(join(tmpdir(), "nomes-"));
  });

  afterEach(() => rmSync(raiz, { recursive: true, force: true }));

  it("acusa gateway sem implements", () => {
    const saida = rodar("a.gateway.ts", "export class A {\n  b() {}\n}\n");

    expect(saida.status).toBe(1);
    expect(saida.stderr).toContain("classe A sem implements");
  });

  it("aceita gateway com a porta, mesmo com a declaração em várias linhas", () => {
    const saida = rodar("a.gateway.ts", "export class A\n  implements APort\n{}\n");

    expect(saida.status).toBe(0);
  });
});
