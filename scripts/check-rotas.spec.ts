import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { jobsSemCron, rotasFora } from "./check-rotas.mjs";

describe("rotasFora", () => {
  let raiz: string;

  const criar = (relativo: string) => {
    const caminho = join(raiz, relativo);
    mkdirSync(join(caminho, ".."), { recursive: true });
    writeFileSync(caminho, "export {};");
  };

  beforeEach(() => {
    raiz = mkdtempSync(join(tmpdir(), "rotas-"));
  });

  afterEach(() => rmSync(raiz, { recursive: true, force: true }));

  it("aceita webhook, job e avatar", () => {
    criar("api/webhooks/whatsapp/route.ts");
    criar("api/jobs/lembretes/route.ts");
    criar("api/avatar/route.ts");

    expect(rotasFora(raiz)).toEqual([]);
  });

  it("pega route.ts em qualquer outro lugar", () => {
    criar("api/clientes/route.ts");
    criar("perfil/route.tsx");
    criar("api/avatar-extra/route.ts");

    expect(rotasFora(raiz)).toHaveLength(3);
  });

  it("ignora page.tsx e outros arquivos", () => {
    criar("perfil/page.tsx");
    criar("api/clientes/handler.ts");

    expect(rotasFora(raiz)).toEqual([]);
  });
});

describe("jobsSemCron", () => {
  let raiz: string;

  beforeEach(() => {
    raiz = mkdtempSync(join(tmpdir(), "jobs-"));
  });

  afterEach(() => rmSync(raiz, { recursive: true, force: true }));

  it("aponta o job que não tem cron em vercel.json", () => {
    for (const job of ["fichas", "fichas-expurgo"]) {
      mkdirSync(join(raiz, "api/jobs", job), { recursive: true });
      writeFileSync(join(raiz, "api/jobs", job, "route.ts"), "export {};");
    }

    expect(jobsSemCron(raiz, [{ path: "/api/jobs/fichas" }])).toEqual(["/api/jobs/fichas-expurgo"]);
  });

  it("job com cron não é apontado", () => {
    mkdirSync(join(raiz, "api/jobs/fichas"), { recursive: true });
    writeFileSync(join(raiz, "api/jobs/fichas/route.ts"), "export {};");

    expect(jobsSemCron(raiz, [{ path: "/api/jobs/fichas" }])).toEqual([]);
  });
});
