import { ConsultaError } from "@/shared/errors/consulta.error";
import { err, ok } from "@/shared/kernel/result";

import {
  carregarFimDaResponsabilidade,
  carregarOrigemDoCliente,
} from "./origem-do-cliente.server";

const executar = jest.fn();

jest.mock("@/main/clientes.factory", () => ({
  makeObterOrigemDoCliente: async () => ({ execute: executar }),
}));

describe("carregarOrigemDoCliente", () => {
  it("devolve as linhas da origem do Cliente", async () => {
    executar.mockResolvedValue(
      ok({
        origem: "abertura",
        escritorioAntigo: null,
        dataInicioResponsabilidade: null,
        dataFimResponsabilidade: null,
      }),
    );

    const carga = await carregarOrigemDoCliente("c-1");

    expect(carga.falhou).toBe(false);
    expect(carga.linhas?.[0]).toEqual({ rotulo: "Origem", valor: "Abertura pelo escritório" });
  });

  it("Cliente sem origem registrada não mostra a seção", async () => {
    executar.mockResolvedValue(ok(null));

    expect(await carregarOrigemDoCliente("c-1")).toEqual({ falhou: false, linhas: null });
  });

  it("a falha vira falhou, para a page mostrar a falha da seção", async () => {
    executar.mockResolvedValue(err(new ConsultaError("falhou")));

    expect(await carregarOrigemDoCliente("c-1")).toEqual({ falhou: true, linhas: null });
  });
});

describe("carregarFimDaResponsabilidade", () => {
  const origem = (fim: string | null) =>
    ok({
      origem: "abertura",
      escritorioAntigo: null,
      dataInicioResponsabilidade: null,
      dataFimResponsabilidade: fim,
    });

  it("devolve o fim da responsabilidade do Cliente", async () => {
    executar.mockResolvedValue(origem("2027-01-31"));

    expect(await carregarFimDaResponsabilidade("c-1")).toEqual({ fim: "2027-01-31" });
  });

  it("Cliente sem baixa devolve fim nulo", async () => {
    executar.mockResolvedValue(origem(null));

    expect(await carregarFimDaResponsabilidade("c-1")).toEqual({ fim: null });
  });

  it.each([ok(null), err(new ConsultaError("falhou"))])(
    "sem origem lida (caso %#) não oferece a baixa",
    async (lida) => {
      executar.mockResolvedValue(lida);

      expect(await carregarFimDaResponsabilidade("c-1")).toBeNull();
    },
  );
});
