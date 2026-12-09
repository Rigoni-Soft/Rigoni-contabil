import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { TIPO_PESSOA } from "@/shared/kernel/busca";
import { err, ok } from "@/shared/kernel/result";

import { BuscaDeAtoresViaBuscaGateway } from "./busca-de-atores-via-busca.gateway";

const executeMock = jest.fn();
const gateway = () => new BuscaDeAtoresViaBuscaGateway({ execute: executeMock });

describe("BuscaDeAtoresViaBuscaGateway", () => {
  beforeEach(() => executeMock.mockReset());

  it("devolve só o grupo de pessoas, com nome, Setor e papel, e o aviso de lista cortada", async () => {
    executeMock.mockResolvedValue(
      ok([
        { tipo: "cliente", itens: [{ id: "c1", titulo: "Empresa X" }], temMais: false },
        {
          tipo: TIPO_PESSOA,
          itens: [
            { id: "u1", titulo: "Ana", dados: { setor: "rh", papel: "lider_setor" } },
            { id: "u2", titulo: "Beto" },
          ],
          temMais: true,
        },
      ]),
    );

    const resultado = await gateway().buscar("an");

    expect(executeMock).toHaveBeenCalledWith("an");
    expect(resultado).toEqual({
      ok: true,
      value: {
        atores: [
          { id: "u1", nome: "Ana", setor: "rh", papel: "lider_setor" },
          { id: "u2", nome: "Beto", setor: undefined, papel: undefined },
        ],
        temMais: true,
      },
    });
  });

  it("sem grupo de pessoas, não há ator nem aviso de corte", async () => {
    executeMock.mockResolvedValue(ok([]));

    expect(await gateway().buscar("zz")).toEqual({
      ok: true,
      value: { atores: [], temMais: false },
    });
  });

  it("propaga a falha da busca", async () => {
    const falha = err(new PersistenciaError("Falha ao buscar."));
    executeMock.mockResolvedValue(falha);

    expect(await gateway().buscar("an")).toBe(falha);
  });
});
