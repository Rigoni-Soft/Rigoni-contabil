import { ok } from "@/shared/kernel/result";

import {
  carregarProvidenciasDaFicha,
  carregarProvidenciasDoCliente,
} from "./providencias.server";

const daFicha = jest.fn();
const doCliente = jest.fn();

jest.mock("@/main/fichas.factory", () => ({
  makeListarProvidenciasDaFicha: async () => ({ execute: daFicha }),
  makeListarProvidenciasDoCliente: async () => ({ execute: doCliente }),
}));

describe("loaders das providências", () => {
  it("a da Ficha lista pelo id da Ficha", async () => {
    daFicha.mockResolvedValue(ok({ providencias: [] }));

    expect(await carregarProvidenciasDaFicha("f-1")).toEqual(ok({ providencias: [] }));
    expect(daFicha).toHaveBeenCalledWith("f-1");
  });

  it("a do Cliente lista pelo id do Cliente", async () => {
    doCliente.mockResolvedValue(ok([]));

    expect(await carregarProvidenciasDoCliente("c-1")).toEqual(ok([]));
    expect(doCliente).toHaveBeenCalledWith("c-1");
  });
});
