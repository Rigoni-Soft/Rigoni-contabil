import { ConsultaError } from "@/shared/errors/consulta.error";
import { err, ok } from "@/shared/kernel/result";

import { carregarDocumentosDoCliente } from "./documentos-do-cliente.server";

const executar = jest.fn();
const proximoNumeroDeAlteracao = jest.fn();
const ler = jest.fn();

jest.mock("@/main/fichas.factory", () => ({
  makeListarDocumentosDoCliente: async () => ({
    execute: executar,
    proximoNumeroDeAlteracao,
  }),
  makeLeitorDoCliente: async () => ({ ler }),
}));

const SOCIETARIO = { papel: "funcionario", setor: "societario" };
const SN = { papel: "lider_setor", setor: "simples_nacional" };

describe("carregarDocumentosDoCliente", () => {
  beforeEach(() => {
    executar.mockReset().mockResolvedValue(ok([]));
    proximoNumeroDeAlteracao.mockReset().mockResolvedValue(ok(4));
    ler
      .mockReset()
      .mockResolvedValue(
        ok({ dados: { socios: { socios: [{ id: "s1", nome: "Ana" }, { id: "s2" }] } } }),
      );
  });

  it("o Societário anexa tudo, vê o próximo número da alteração e os sócios com nome", async () => {
    const carga = await carregarDocumentosDoCliente("c-1", SOCIETARIO);

    expect(carga?.anexaveis).toContain("alvara");
    expect(carga?.proximoNumeroDeAlteracao).toBe(4);
    expect(carga?.socios).toEqual([{ ref: "s1", nome: "Ana" }]);
  });

  it("quem não anexa nada não consulta o próximo número", async () => {
    const carga = await carregarDocumentosDoCliente("c-1", SN);

    expect(carga?.anexaveis).toEqual([]);
    expect(carga?.proximoNumeroDeAlteracao).toBeNull();
    expect(proximoNumeroDeAlteracao).not.toHaveBeenCalled();
  });

  it("sem os dados do Cliente, segue sem sócios", async () => {
    ler.mockResolvedValue(err(new ConsultaError("falhou")));

    expect((await carregarDocumentosDoCliente("c-1", SOCIETARIO))?.socios).toEqual([]);
  });

  it("a falha ao listar vira null para a page mostrar a falha da seção", async () => {
    executar.mockResolvedValue(err(new ConsultaError("falhou")));

    expect(await carregarDocumentosDoCliente("c-1", SOCIETARIO)).toBeNull();
  });
});
