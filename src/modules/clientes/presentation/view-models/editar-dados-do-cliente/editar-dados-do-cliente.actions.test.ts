import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok } from "@/shared/kernel/result";

import { editarDadosDoClienteAction } from "./editar-dados-do-cliente.actions";

const executeMock = jest.fn();

jest.mock("@/main/clientes.factory", () => ({
  makeEditarDadosDoCliente: () => ({ execute: executeMock }),
}));

const ENTRADA = {
  clienteId: "c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1",
  empresa: "Padaria Nova Ltda",
  cnpj: "11.222.333/0001-81",
  email: "",
};

describe("editarDadosDoClienteAction (integração)", () => {
  beforeEach(() => executeMock.mockReset());

  it.each([
    [{ empresa: "  " }, "empresa"],
    [{ cnpj: "11.222.333/0001-00" }, "cnpj"],
    [{ email: "sem-arroba" }, "email"],
    [{ clienteId: "1" }, "clienteId"],
  ])("%j: VALIDATION_ERROR no campo, sem chamar o caso de uso", async (invalido, campo) => {
    const r = await editarDadosDoClienteAction({ ...ENTRADA, ...invalido });

    expect(!r.ok && r.error.code).toBe("VALIDATION_ERROR");
    expect(!r.ok && Object.keys(r.error.fields ?? {})).toContain(campo);
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("repassa a entrada válida e devolve sucesso", async () => {
    executeMock.mockResolvedValue(ok(undefined));

    expect((await editarDadosDoClienteAction(ENTRADA)).ok).toBe(true);
    expect(executeMock).toHaveBeenCalledWith(ENTRADA);
  });

  it("devolve o motivo no campo quando o CNPJ já é de outro Cliente", async () => {
    executeMock.mockResolvedValue(
      err(
        new ValidationError("CNPJ já cadastrado para outro Cliente.", { cnpj: ["já cadastrado"] }),
      ),
    );

    const r = await editarDadosDoClienteAction(ENTRADA);

    expect(r).toMatchObject({ ok: false, error: { fields: { cnpj: ["já cadastrado"] } } });
  });
});
