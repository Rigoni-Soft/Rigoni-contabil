import { montarMenu } from "./menu-da-ura.service";

const servicos = (quantidade: number) =>
  Array.from({ length: quantidade }, (_, i) => ({
    rotulo: `Serviço ${i + 1}`,
    acao: `s${i + 1}`,
  }));

describe("menu da URA", () => {
  it("numera pela posição, com o atendente sempre por último", () => {
    const menu = montarMenu(servicos(2));

    expect(menu.pagina(1)).toEqual({
      linhas: "1 - Serviço 1\n2 - Serviço 2\n3 - Falar com atendente",
      pagina: 1,
      total: 1,
    });
    expect(menu.numeroDe("s2")).toBe("2");
    expect(menu.numeroDe("atendente")).toBe("3");
    expect(montarMenu(servicos(4)).numeroDe("atendente")).toBe("5");
  });

  it("resolve o número digitado no item, e ignora o que não é número do menu", () => {
    const menu = montarMenu(servicos(2));

    expect(menu.acaoDe("1")).toBe("s1");
    expect(menu.acaoDe("3")).toBe("atendente");
    expect(["0", "4", "01", "1.0", "um", ""].map((t) => menu.acaoDe(t))).toEqual(
      Array(6).fill(undefined),
    );
  });

  it("cabe até 6 itens numa página", () => {
    expect(montarMenu(servicos(5)).pagina(1).total).toBe(1);
    expect(montarMenu(servicos(6)).pagina(1).total).toBe(2);
  });

  it("pagina de 6 em 6, repetindo o atendente no fim de cada página", () => {
    const menu = montarMenu(servicos(7));

    expect(menu.pagina(1).linhas).toBe(
      "1 - Serviço 1\n2 - Serviço 2\n3 - Serviço 3\n4 - Serviço 4\n5 - Serviço 5\n" +
        "8 - Falar com atendente\nDigite *mais* para ver mais opções.",
    );
    expect(menu.pagina(2)).toEqual({
      linhas: "6 - Serviço 6\n7 - Serviço 7\n8 - Falar com atendente",
      pagina: 2,
      total: 2,
    });
  });

  it("a última página não oferece 'mais', e 'mais' além dela reexibe a própria última", () => {
    const menu = montarMenu(servicos(7));

    expect(menu.pagina(2).linhas).not.toContain("mais");
    expect(menu.pagina(3)).toEqual(menu.pagina(2));
  });

  it("número de página abaixo de 1 vale a primeira", () => {
    expect(montarMenu(servicos(7)).pagina(0).pagina).toBe(1);
  });
});
