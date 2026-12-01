import { SETORES_DE_TESTE } from "../../../../../test-support/setores-de-teste";
import { listaDeSetores, setoresDaUra } from "./setores-da-ura.service";

const slugs = (regime: string | null) => setoresDaUra(SETORES_DE_TESTE, regime).map((s) => s.slug);

describe("setoresDaUra", () => {
  it("nunca oferece a Recepção (ela é a saída de quem não escolhe)", () => {
    expect(slugs("simples_nacional")).not.toContain("recepcao");
    expect(slugs(null)).not.toContain("recepcao");
  });

  it("a recepção é a marcada como tal, não um slug fixo", () => {
    const outra = [
      { slug: "recepcao", nome: "Recepção", recepcao: false },
      { slug: "portaria", nome: "Portaria", recepcao: true },
    ];

    expect(setoresDaUra(outra, null).map((s) => s.slug)).toEqual(["recepcao"]);
  });

  it.each(["simples_nacional", "mei"])("Cliente %s vê o Simples Nacional", (regime) => {
    expect(slugs(regime)).toContain("simples_nacional");
  });

  it.each(["lucro_presumido", "lucro_real", null])(
    "Cliente %p não vê o Simples Nacional",
    (regime) => {
      expect(slugs(regime)).not.toContain("simples_nacional");
    },
  );

  it("oferece os demais setores na ordem em que o módulo os entrega (alfabética)", () => {
    expect(slugs("mei")).toEqual([
      "administrativo",
      "condominios",
      "contabil",
      "financeiro",
      "rh",
      "simples_nacional",
      "societario",
      "tributario",
    ]);
  });
});

describe("listaDeSetores", () => {
  const oito = setoresDaUra(SETORES_DE_TESTE, "mei");

  it("primeira página: numera de 1, convida a ver mais e oferece a recepção e o menu", () => {
    expect(listaDeSetores(oito, 1)).toBe(
      [
        "Com qual setor você quer falar? (página 1 de 2)",
        "1 - Administrativo",
        "2 - Condomínios",
        "3 - Contábil",
        "4 - Financeiro",
        "5 - RH",
        "Digite *mais* para ver as próximas.",
        "Digite *0* se não souber o setor, para falar com a recepção.",
        "Digite *menu* para voltar.",
      ].join("\n"),
    );
  });

  it("última página: numeração recomeça em 1 e não convida a ver mais", () => {
    const texto = listaDeSetores(oito, 2);

    expect(texto).toContain(
      "(página 2 de 2)\n1 - Simples Nacional\n2 - Societário\n3 - Tributário\n",
    );
    expect(texto).not.toContain("*mais*");
  });

  it("mostra o nome que o ADM deu ao Setor", () => {
    const renomeado = [{ slug: "rh", nome: "Pessoas e Cultura", recepcao: false }];

    expect(listaDeSetores(renomeado, 1)).toContain("1 - Pessoas e Cultura");
  });
});
