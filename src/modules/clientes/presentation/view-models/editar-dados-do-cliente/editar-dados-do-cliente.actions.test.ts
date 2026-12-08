import type { Cliente } from "@/modules/clientes/domain/entities/cliente.entity";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { editarDadosDoClienteAction } from "./editar-dados-do-cliente.actions";

type Ator = { id: string; papel: string; setor: string } | null;

const ADM: Ator = { id: "u1", papel: "funcionario", setor: "administrativo" };

let ator: Ator = ADM;
let resposta: Result<void, ValidationError> = ok(undefined);
const editar = jest.fn();

const LIDO = { empresa: "Padaria Ltda", cnpj: "11222333000181", email: null };

const consulta = {
  buscarDadosDoCliente: async (id: string) =>
    ok({ id, ...LIDO, regime: "simples_nacional", contatos: [] }),
};
const clientes = {
  atualizarDados: async (cliente: Cliente, lido: unknown) => {
    editar(
      cliente.id,
      { empresa: cliente.empresa, cnpj: cliente.cnpj.valor, email: cliente.email?.valor ?? null },
      lido,
    );
    return resposta;
  },
};

jest.mock("@/main/clientes.factory", () => {
  const { EditarDadosDoCliente } = jest.requireActual(
    "@/modules/clientes/application/use-cases/editar-dados-do-cliente.use-case",
  );
  return {
    makeEditarDadosDoCliente: async () =>
      new EditarDadosDoCliente({ usuarioAtual: async () => ator }, consulta, clientes, {
        registrar: async () => undefined,
      }),
  };
});

const ENTRADA = {
  lido: LIDO,
  clienteId: "c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1",
  empresa: "Padaria Nova Ltda",
  cnpj: "11.222.333/0001-81",
  email: "",
};

describe("editarDadosDoClienteAction (integração)", () => {
  beforeEach(() => {
    ator = ADM;
    resposta = ok(undefined);
    editar.mockReset();
  });

  it.each([
    [{ empresa: "  " }, "empresa"],
    [{ cnpj: "11.222.333/0001-00" }, "cnpj"],
    [{ email: "sem-arroba" }, "email"],
    [{ clienteId: "1" }, "clienteId"],
  ])("%j: VALIDATION_ERROR no campo, sem gravar", async (invalido, campo) => {
    const r = await editarDadosDoClienteAction({ ...ENTRADA, ...invalido });

    expect(!r.ok && r.error.code).toBe("VALIDATION_ERROR");
    expect(!r.ok && Object.keys(r.error.fields ?? {})).toContain(campo);
    expect(editar).not.toHaveBeenCalled();
  });

  it("grava a entrada válida e devolve sucesso", async () => {
    expect((await editarDadosDoClienteAction(ENTRADA)).ok).toBe(true);
    expect(editar).toHaveBeenCalledWith(
      ENTRADA.clienteId,
      { empresa: "Padaria Nova Ltda", cnpj: "11222333000181", email: null },
      LIDO,
    );
  });

  it("sem sessão devolve FORBIDDEN, sem gravar", async () => {
    ator = null;

    const r = await editarDadosDoClienteAction(ENTRADA);

    expect(!r.ok && r.error.code).toBe("FORBIDDEN");
    expect(editar).not.toHaveBeenCalled();
  });

  it("devolve o motivo no campo quando o CNPJ já é de outro Cliente", async () => {
    resposta = err(
      new ValidationError("CNPJ já cadastrado para outro Cliente.", { cnpj: ["já cadastrado"] }),
    );

    const r = await editarDadosDoClienteAction(ENTRADA);

    expect(r).toMatchObject({ ok: false, error: { fields: { cnpj: ["já cadastrado"] } } });
  });
});
