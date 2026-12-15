import { CASOS_DA_FICHA } from "../../../test-support/casos-de-acesso-da-ficha";
import { acessosDaFicha, pode } from "./acesso-ao-cliente";

describe("matriz de acesso à Ficha", () => {
  it.each(CASOS_DA_FICHA)("$nome", (caso) => {
    const acessos = acessosDaFicha(caso.ator, {
      delegadoDaFicha: caso.delegado,
      setoresEmQueSouResponsavel: caso.responsavel ? [caso.ator.setor] : [],
    });

    const permitidos = Object.keys(acessos).filter((acao) => acessos[acao as keyof typeof acessos]);
    expect(permitidos.sort()).toEqual([...caso.pode].sort());
  });

  it("sem ser delegado, o Líder do ADM e o do Societário não confirmam a Ficha", () => {
    expect(pode({ papel: "lider_setor", setor: "administrativo" }, "confirmar_ficha")).toBe(false);
    expect(
      pode({ papel: "lider_setor", setor: "societario" }, "confirmar_ficha", {
        delegadoDaFicha: false,
      }),
    ).toBe(false);
  });

  it("o delegado de outro Setor ou de outro papel não confirma", () => {
    const delegado = { delegadoDaFicha: true };

    expect(pode({ papel: "lider_setor", setor: "rh" }, "confirmar_ficha", delegado)).toBe(false);
    expect(pode({ papel: "funcionario", setor: "societario" }, "confirmar_ficha", delegado)).toBe(
      false,
    );
  });

  it("o delegado não delega de novo", () => {
    const delegado = { delegadoDaFicha: true };

    expect(pode({ papel: "lider_setor", setor: "administrativo" }, "delegar_ficha", delegado)).toBe(
      false,
    );
  });

  it("a Recepção fica de fora de tudo da Ficha", () => {
    const recepcao = { papel: "lider_setor", setor: "recepcao", setorEhRecepcao: true };

    expect(Object.values(acessosDaFicha(recepcao, { delegadoDaFicha: true })).some(Boolean)).toBe(
      false,
    );
  });

  it("só o Societário cria Cliente, e pela Ficha", () => {
    expect(pode({ papel: "admin", setor: "administrativo" }, "criar_cliente_pela_ficha")).toBe(
      false,
    );
    expect(pode({ papel: "lider_setor", setor: "societario" }, "criar_cliente_pela_ficha")).toBe(
      true,
    );
  });
});
