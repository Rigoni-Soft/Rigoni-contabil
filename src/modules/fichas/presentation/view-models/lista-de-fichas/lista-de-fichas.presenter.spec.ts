import {
  fichasDaBusca,
  fichasDaLista,
  filasDeAtalho,
  hrefDaFicha,
} from "./lista-de-fichas.presenter";

describe("filasDeAtalho", () => {
  it("o Líder do Societário ganha Para concluir e os pedidos a anuir", () => {
    const filas = filasDeAtalho({ papel: "lider_setor", setor: "societario" });

    expect(filas.map(({ id }) => id)).toEqual(["para-concluir", "pedidos-a-anuir"]);
    expect(filas[1].comPedidoDeCancelamento).toBe(true);
  });

  it("o Funcionário do Societário só ganha Para concluir", () => {
    const filas = filasDeAtalho({ papel: "funcionario", setor: "societario" });

    expect(filas.map(({ id }) => id)).toEqual(["para-concluir"]);
  });

  it("o Admin, que lê o dashboard do Societário, ganha Para concluir sem os pedidos a anuir", () => {
    const filas = filasDeAtalho({ papel: "admin", setor: "administrativo" });

    expect(filas.map(({ id }) => id)).toEqual(["para-concluir"]);
  });

  it("quem não conclui Ficha não ganha atalho", () => {
    expect(filasDeAtalho({ papel: "lider_setor", setor: "sn" })).toEqual([]);
  });
});

describe("fichasDaLista para o Societário", () => {
  const confirmada = (verificada: boolean) => ({
    id: "f1",
    tipo: "abertura",
    estado: "confirmada",
    nome: "Padaria Ltda",
    verificada,
    criadaEm: "2026-12-10T13:00:00Z",
    atualizadaEm: "2026-12-10T13:00:00Z",
  });

  it("sem verificação só oferece Verificar", () => {
    const [linha] = fichasDaLista([confirmada(false)], true);

    expect(linha.acoes).toEqual({
      hrefDeVerificar: hrefDaFicha("f1"),
      hrefDeProvidenciar: undefined,
    });
  });

  it("verificada libera Providenciar", () => {
    const [linha] = fichasDaLista([confirmada(true)], true);

    expect(linha.acoes?.hrefDeProvidenciar).toBe(`${hrefDaFicha("f1")}/providencias`);
  });

  it("para quem não é do Societário a linha não tem ações", () => {
    expect(fichasDaLista([confirmada(true)])[0].acoes).toBeUndefined();
  });

  it("fora de confirmada a linha não tem ações", () => {
    const [linha] = fichasDaLista([{ ...confirmada(false), estado: "devolvida" }], true);

    expect(linha.acoes).toBeUndefined();
  });
});

describe("fichasDaLista", () => {
  it("monta a linha: rótulos, link e data", () => {
    const [linha] = fichasDaLista([
      {
        id: "f1",
        tipo: "abertura",
        estado: "rascunho",
        nome: "Padaria Ltda",
        verificada: false,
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
        verificada: false,
        criadaEm: "2026-12-10T13:00:00Z",
        atualizadaEm: "2026-12-10T13:00:00Z",
      },
    ]);

    expect(linha.nome).toBe("Sem nome ainda");
  });
});

describe("fichasDaBusca para o Societário", () => {
  const item = (verificada: string) => ({
    id: "f1",
    titulo: "Padaria",
    dados: { tipo: "abertura", estado: "confirmada", verificada },
  });

  it.each([
    ["", undefined],
    ["sim", "/admin/formularios/f1/providencias"],
  ])("verificada %p leva as ações da fila", (verificada, hrefDeProvidenciar) => {
    expect(fichasDaBusca([item(verificada)], true)[0].acoes).toEqual({
      hrefDeVerificar: "/admin/formularios/f1",
      hrefDeProvidenciar,
    });
  });

  it("quem não trabalha as pendentes não recebe ações", () => {
    expect(fichasDaBusca([item("sim")])[0].acoes).toBeUndefined();
  });
});
