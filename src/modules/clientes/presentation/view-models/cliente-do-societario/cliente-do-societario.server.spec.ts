import { ConsultaError } from "@/shared/errors/consulta.error";
import { err, ok } from "@/shared/kernel/result";

import { carregarClienteDoSocietario } from "./cliente-do-societario.server";

const executar = jest.fn();

jest.mock("@/main/clientes.factory", () => ({
  makeConsultarClienteDoSocietario: async () => ({ execute: executar }),
}));

describe("carregarClienteDoSocietario", () => {
  it("devolve o Cliente formatado para a tela", async () => {
    executar.mockResolvedValue(
      ok({ id: "c-1", empresa: "Padaria", cnpj: "11444777000161", regime: "simples_nacional" }),
    );

    const carga = await carregarClienteDoSocietario("c-1");

    expect(carga.falhou).toBe(false);
    expect(carga.cliente).toMatchObject({ empresa: "Padaria", cnpj: "11.444.777/0001-61" });
  });

  it("Cliente que não existe não é falha", async () => {
    executar.mockResolvedValue(ok(null));

    expect(await carregarClienteDoSocietario("c-1")).toEqual({ falhou: false, cliente: null });
  });

  it("a falha vira falhou e é registrada", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    const falha = new ConsultaError("falhou");
    executar.mockResolvedValue(err(falha));

    expect(await carregarClienteDoSocietario("c-1")).toEqual({ falhou: true, cliente: null });
    expect(registro).toHaveBeenCalledWith(falha);
    registro.mockRestore();
  });
});
