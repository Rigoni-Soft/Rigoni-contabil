import { ok } from "@/shared/kernel/result";

import { carregarPessoas } from "./listar-pessoas.server";

const execute = jest.fn();

jest.mock("server-only", () => ({}));
jest.mock("@/main/usuarios.factory", () => ({
  makeListarPessoas: async () => ({ execute }),
}));

describe("carregarPessoas", () => {
  beforeEach(() => execute.mockReset());

  it("lista sem filtro e devolve o resultado do caso de uso", async () => {
    const resultado = ok([{ id: "u1" }]);
    execute.mockResolvedValue(resultado);

    expect(await carregarPessoas()).toBe(resultado);
    expect(execute).toHaveBeenCalledWith({});
  });
});
