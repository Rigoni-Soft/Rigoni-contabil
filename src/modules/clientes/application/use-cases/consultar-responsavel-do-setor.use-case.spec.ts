import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { ok } from "@/shared/kernel/result";

import { ConsultarResponsavelDoSetor } from "./consultar-responsavel-do-setor.use-case";

const ATUAL = { id: "f1", nome: "Funcionária Contábil" };
const consultados: unknown[][] = [];
const query = {
  buscarResponsavelDoSetor: async (...args: unknown[]) => {
    consultados.push(args);
    return ok(ATUAL);
  },
} as unknown as ClienteQueryPort;
const comoAtor = (papel: string, setor: string): SessaoPort => ({
  usuarioAtual: async () => ({ id: "u1", papel, setor, setorEhRecepcao: setor === "recepcao" }),
});

describe("ConsultarResponsavelDoSetor", () => {
  it("o Líder lê o Responsável do Cliente no próprio Setor", async () => {
    const caso = new ConsultarResponsavelDoSetor(comoAtor("lider_setor", "contabil"), query);

    const r = await caso.execute("c1");

    expect(r.ok && r.value).toEqual(ATUAL);
    expect(consultados.at(-1)).toEqual(["c1", "contabil"]);
  });

  it.each([
    ["funcionario", "contabil"],
    ["lider_setor", "recepcao"],
    ["admin", "administrativo"],
  ])("recusa %s do setor %s", async (papel, setor) => {
    const r = await new ConsultarResponsavelDoSetor(comoAtor(papel, setor), query).execute("c1");

    expect(!r.ok && r.error.code).toBe("FORBIDDEN");
  });

  it("a recepção é o Setor designado, não o slug 'recepcao': recusa o Líder da designada e aceita o do antigo", async () => {
    const designada: SessaoPort = {
      usuarioAtual: async () => ({
        id: "u1",
        papel: "lider_setor",
        setor: "portaria",
        setorEhRecepcao: true,
      }),
    };
    const antiga: SessaoPort = {
      usuarioAtual: async () => ({
        id: "u1",
        papel: "lider_setor",
        setor: "recepcao",
        setorEhRecepcao: false,
      }),
    };

    const daDesignada = await new ConsultarResponsavelDoSetor(designada, query).execute("c1");
    const daAntiga = await new ConsultarResponsavelDoSetor(antiga, query).execute("c1");

    expect(!daDesignada.ok && daDesignada.error.code).toBe("FORBIDDEN");
    expect(daAntiga.ok).toBe(true);
  });

  it("sem a marca da recepção na sessão, recusa por segurança", async () => {
    const semMarca: SessaoPort = {
      usuarioAtual: async () => ({ id: "u1", papel: "lider_setor", setor: "contabil" }),
    };

    const r = await new ConsultarResponsavelDoSetor(semMarca, query).execute("c1");

    expect(!r.ok && r.error.code).toBe("FORBIDDEN");
  });

  it("recusa sem sessão", async () => {
    const sessao: SessaoPort = { usuarioAtual: async () => null };

    const r = await new ConsultarResponsavelDoSetor(sessao, query).execute("c1");

    expect(r.ok).toBe(false);
  });
});
