import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ok } from "@/shared/kernel/result";

import { ConsultarDadosDoCliente } from "./consultar-dados-do-cliente.use-case";

const DADOS = {
  id: "c1",
  empresa: "Padaria Ltda",
  cnpj: "11222333000181",
  regime: "simples_nacional",
  email: null,
  contatos: [],
};

const consultarCom = (papel: string, setor: string) => {
  const buscar = jest.fn(async () => ok(DADOS));
  const caso = new ConsultarDadosDoCliente(
    { usuarioAtual: async () => ({ id: "u1", papel, setor }) },
    { buscarDadosDoCliente: buscar } as unknown as ClienteQueryPort,
  );
  return { caso, buscar };
};

describe("ConsultarDadosDoCliente", () => {
  it.each([
    ["admin", "administrativo"],
    ["lider_setor", "administrativo"],
    ["funcionario", "administrativo"],
  ])("%s de %s lê os dados", async (papel, setor) => {
    const r = await consultarCom(papel, setor).caso.execute("c1");

    expect(r.ok && r.value).toEqual(DADOS);
  });

  it.each([
    ["lider_setor", "simples_nacional"],
    ["funcionario", "rh"],
  ])("recusa %s de %s sem ler", async (papel, setor) => {
    const { caso, buscar } = consultarCom(papel, setor);

    const r = await caso.execute("c1");

    expect(r).toMatchObject({ ok: false, error: expect.any(ForbiddenError) });
    expect(buscar).not.toHaveBeenCalled();
  });
});
