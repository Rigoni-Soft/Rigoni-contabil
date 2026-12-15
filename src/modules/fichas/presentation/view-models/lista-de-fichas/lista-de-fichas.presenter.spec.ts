import { fichasDaLista, hrefDaFicha } from "./lista-de-fichas.presenter";

describe("fichasDaLista", () => {
  it("monta a linha: rótulos, link e data", () => {
    const [linha] = fichasDaLista([
      {
        id: "f1",
        tipo: "abertura",
        estado: "rascunho",
        nome: "Padaria Ltda",
        criadaEm: "2026-12-10T13:00:00Z",
        atualizadaEm: "2026-12-10T13:00:00Z",
      },
    ]);

    expect(linha).toMatchObject({
      href: hrefDaFicha("f1"),
      nome: "Padaria Ltda",
      tipo: "Abertura",
      estado: "Rascunho",
    });
  });

  it("Formulário sem nome ainda aparece com texto de apoio", () => {
    const [linha] = fichasDaLista([
      {
        id: "f2",
        tipo: "abertura",
        estado: "rascunho",
        nome: null,
        criadaEm: "2026-12-10T13:00:00Z",
        atualizadaEm: "2026-12-10T13:00:00Z",
      },
    ]);

    expect(linha.nome).toBe("Sem nome ainda");
  });
});
