import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const SCRIPT = resolve("scripts/check-specs-views.mjs");
const CONTAINER = "src/modules/x/presentation/view-models/tela/tela.container.tsx";
const SPEC = CONTAINER.replace(".tsx", ".spec.tsx");

describe("check:specs: Container mocka o hook no spec", () => {
  let raiz: string;

  const criar = (relativo: string, conteudo = "") => {
    const caminho = join(raiz, relativo);
    mkdirSync(join(caminho, ".."), { recursive: true });
    writeFileSync(caminho, conteudo);
  };
  const rodar = () => spawnSync(process.execPath, [SCRIPT], { cwd: raiz, encoding: "utf8" });

  beforeEach(() => {
    raiz = mkdtempSync(join(tmpdir(), "specs-"));
    criar("scripts/specs-sem-teste.baseline.txt");
    criar("scripts/specs-sem-mock-do-hook.baseline.txt");
    criar(CONTAINER, 'import { useTela } from "./use-tela.hook";\n');
  });

  afterEach(() => rmSync(raiz, { recursive: true, force: true }));

  it("reprova spec que renderiza o Container sem mockar o hook", () => {
    criar(SPEC, 'jest.mock("./tela.actions", () => ({}));\n');

    const r = rodar();

    expect(r.status).toBe(1);
    expect(r.stderr).toContain(CONTAINER);
  });

  it("aceita o spec com jest.mock do hook", () => {
    criar(SPEC, 'jest.mock(\n  "./use-tela.hook",\n  () => ({}),\n);\n');

    expect(rodar().status).toBe(0);
  });

  it("reprova spec que só mocka um hook que o Container não importa", () => {
    criar(SPEC, 'jest.mock("./use-outro.hook");\n');

    const r = rodar();

    expect(r.status).toBe(1);
    expect(r.stderr).toContain(CONTAINER);
  });

  it("reprova page sem spec e aceita com spec", () => {
    const page = "src/presentation/components/pages/tela.page.tsx";
    criar(SPEC, 'jest.mock("./use-tela.hook");\n');
    criar(page);

    const r = rodar();

    expect(r.status).toBe(1);
    expect(r.stderr).toContain(page);

    criar(page.replace(".tsx", ".spec.tsx"));
    expect(rodar().status).toBe(0);
  });

  it("não exige mock de Container sem hook", () => {
    criar(CONTAINER, 'import { View } from "./view";\n');
    criar(SPEC);

    expect(rodar().status).toBe(0);
  });

  it("aceita o que está na baseline e cobra a saída de quem já mocka", () => {
    criar("scripts/specs-sem-mock-do-hook.baseline.txt", `${CONTAINER}\n`);
    criar(SPEC);
    expect(rodar().status).toBe(0);

    criar(SPEC, 'jest.mock("./use-tela.hook");\n');
    expect(rodar().status).toBe(1);
  });
});
