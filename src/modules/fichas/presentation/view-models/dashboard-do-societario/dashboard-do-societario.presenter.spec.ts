import {
  cardsDoDashboard,
  filtroDaUrl,
  hrefDasProvidencias,
  linhasDeProvidencias,
  paginacaoDaLista,
  paginaDaUrl,
} from "./dashboard-do-societario.presenter";

const CONTAGENS = {
  fichasParaConcluir: 4,
  providenciasVencidas: 2,
  vencemEm7Dias: 1,
  pedidosDeCancelamentoAAnuir: 3,
};

describe("cardsDoDashboard", () => {
  it("dá os três cards, cada um levando à sua lista", () => {
    expect(cardsDoDashboard(CONTAGENS, false)).toEqual([
      {
        id: "para-concluir",
        titulo: "Formulários para concluir",
        quantidade: 4,
        href: "/admin/formularios?fila=para-concluir",
      },
      {
        id: "vencidas",
        titulo: "Providências vencidas",
        quantidade: 2,
        href: "/societario/providencias?filtro=vencidas",
      },
      {
        id: "vencem-em-7-dias",
        titulo: "Vencem em 7 dias",
        quantidade: 1,
        href: "/societario/providencias?filtro=vencem_em_7_dias",
      },
    ]);
  });

  it("o Líder do Societário ganha o card dos pedidos de cancelamento a anuir", () => {
    const cards = cardsDoDashboard(CONTAGENS, true);

    expect(cards.at(-1)).toMatchObject({ id: "pedidos-a-anuir", quantidade: 3 });
  });
});

describe("filtro e página da URL", () => {
  it.each([
    ["vencidas", "vencidas"],
    ["vencem_em_7_dias", "vencem_em_7_dias"],
    ["qualquer", null],
    [undefined, null],
    [["vencidas"], null],
  ])("o filtro %j vira %j", (entrada, esperado) => {
    expect(filtroDaUrl(entrada)).toBe(esperado);
  });

  it.each([
    ["3", 3],
    ["0", 1],
    ["-2", 1],
    ["abc", 1],
    [undefined, 1],
  ])("a página %j vira %j", (entrada, esperada) => {
    expect(paginaDaUrl(entrada)).toBe(esperada);
  });

  it("monta o link guardando o filtro e a página", () => {
    expect(hrefDasProvidencias(null)).toBe("/societario/providencias");
    expect(hrefDasProvidencias("vencidas", 2)).toBe(
      "/societario/providencias?filtro=vencidas&pagina=2",
    );
  });
});

describe("lista", () => {
  const pagina = {
    total: 45,
    pagina: 2,
    itens: [
      {
        origem: "ficha" as const,
        fichaId: "f1",
        clienteId: null,
        tipo: "abertura",
        empresa: "Padaria Ltda",
        cnpj: null,
        vencidas: 1,
        providencias: [
          {
            chave: "codigo_do_simples",
            nome: "Código do Simples",
            obrigatoria: true,
            estado: "a_fazer",
            prazo: "2027-01-09",
            vencida: true,
          },
        ],
      },
      {
        origem: "cliente" as const,
        fichaId: null,
        clienteId: "c1",
        tipo: null,
        empresa: "Mercado Ltda",
        cnpj: "11222333000181",
        vencidas: 0,
        providencias: [
          {
            chave: "alvara",
            nome: "Alvará",
            obrigatoria: false,
            estado: "a_fazer",
            prazo: null,
            vencida: false,
          },
        ],
      },
    ],
  };

  it("leva a Ficha à tela de providenciar e o Cliente às providências dele", () => {
    const linhas = linhasDeProvidencias(pagina);

    expect(linhas[0]).toMatchObject({
      empresa: "Padaria Ltda",
      tipo: "Abertura",
      href: "/admin/formularios/f1/providencias",
      vencidas: 1,
    });
    expect(linhas[1]).toMatchObject({
      empresa: "Mercado Ltda",
      tipo: null,
      href: "/clientes/c1/providencias",
    });
  });

  it("entrega o prazo pronto: data, 'Venceu em' quando vencida e 'sem prazo' quando não há", () => {
    const linhas = linhasDeProvidencias(pagina);

    expect(linhas[0].providencias[0]).toMatchObject({
      prazoTexto: "Venceu em 09/01/2027",
      vencida: true,
    });
    expect(linhas[1].providencias[0]).toMatchObject({ prazoTexto: "sem prazo", vencida: false });
  });

  it("pagina com anterior e próxima, guardando o filtro", () => {
    expect(paginacaoDaLista(pagina, "vencidas")).toEqual({
      rotulo: "Página 2 de 5",
      anteriorHref: "/societario/providencias?filtro=vencidas",
      proximaHref: "/societario/providencias?filtro=vencidas&pagina=3",
    });
    expect(paginacaoDaLista({ ...pagina, total: 3, pagina: 1 }, null)).toEqual({
      rotulo: "Página 1 de 1",
      anteriorHref: undefined,
      proximaHref: undefined,
    });
  });
});
