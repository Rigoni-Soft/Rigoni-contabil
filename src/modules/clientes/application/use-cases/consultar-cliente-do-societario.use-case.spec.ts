import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ok } from "@/shared/kernel/result";

import { ConsultarClienteDoSocietario } from "./consultar-cliente-do-societario.use-case";

const CLIENTE = {
  id: "c1",
  empresa: "Padaria Ltda",
  cnpj: "11222333000181",
  regime: "simples_nacional",
};

const consultarCom = (ator: { id: string; papel: string; setor: string } | null) => {
  const buscar = jest.fn(async () => ok(CLIENTE));
  const caso = new ConsultarClienteDoSocietario({ usuarioAtual: async () => ator }, {
    buscarClienteDoSocietario: buscar,
  } as unknown as ClienteQueryPort);
  return { caso, buscar };
};

describe("ConsultarClienteDoSocietario", () => {
  it.each(["lider_setor", "funcionario"])("%s do Societário lê o Cliente", async (papel) => {
    const r = await consultarCom({ id: "u1", papel, setor: "societario" }).caso.execute("c1");

    expect(r.ok && r.value).toEqual(CLIENTE);
  });

  it.each([
    ["outro Setor", { id: "u1", papel: "funcionario", setor: "rh" }],
    ["sem sessão", null],
  ])("recusa %s sem ler", async (_caso, ator) => {
    const { caso, buscar } = consultarCom(ator);

    const r = await caso.execute("c1");

    expect(r).toMatchObject({ ok: false, error: expect.any(ForbiddenError) });
    expect(buscar).not.toHaveBeenCalled();
  });
});
