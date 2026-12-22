import type { OrigemDoClienteRepository } from "@/modules/clientes/application/ports/out/origem-do-cliente.repository";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ok } from "@/shared/kernel/result";

import { ObterOrigemDoCliente } from "./obter-origem-do-cliente.use-case";

const ORIGEM = {
  origem: "transferencia" as const,
  escritorioAntigo: "Contábil Antiga",
  dataInicioResponsabilidade: "2027-01-10",
  dataFimResponsabilidade: null,
};

function montar(logado: boolean, achada: typeof ORIGEM | null = ORIGEM) {
  const obter = jest.fn(async () => ok(achada));
  const caso = new ObterOrigemDoCliente(
    { usuarioAtual: async () => (logado ? { id: "u1", papel: "funcionario", setor: "rh" } : null) },
    { obter } as OrigemDoClienteRepository,
  );
  return { caso, obter };
}

describe("ObterOrigemDoCliente", () => {
  it("devolve a origem do Cliente a quem está logado, para o repositório filtrar pelo acesso", async () => {
    const { caso, obter } = montar(true);

    const resultado = await caso.execute("c1");

    expect(resultado.ok && resultado.value).toEqual(ORIGEM);
    expect(obter).toHaveBeenCalledWith("c1");
  });

  it("Cliente sem origem registrada devolve nulo", async () => {
    const resultado = await montar(true, null).caso.execute("c1");

    expect(resultado.ok && resultado.value).toBeNull();
  });

  it("recusa sem sessão e não consulta", async () => {
    const { caso, obter } = montar(false);

    const resultado = await caso.execute("c1");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
    expect(obter).not.toHaveBeenCalled();
  });
});
