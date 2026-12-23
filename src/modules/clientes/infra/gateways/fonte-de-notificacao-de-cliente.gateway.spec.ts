import { FonteDeNotificacaoDeCliente } from "./fonte-de-notificacao-de-cliente.gateway";

const base = {
  clienteId: "c1",
  fichaId: null,
  alteracaoNumero: null,
  mensagem: null,
  regime: null,
  setor: null,
  dados: null,
};

describe("FonteDeNotificacaoDeCliente", () => {
  const fonte = new FonteDeNotificacaoDeCliente();

  it("é dona do novo cliente e da nova alteração contratual", () => {
    expect(fonte.tipos).toEqual([
      "novo_cliente",
      "nova_alteracao",
      "cliente_baixado",
      "regime_alterado",
    ]);
  });

  it.each([
    ["simples_nacional", "Novo cliente · Simples Nacional"],
    ["mei", "Novo cliente · MEI"],
    ["lucro_presumido", "Novo cliente · Lucro Presumido"],
    ["lucro_real", "Novo cliente · Lucro Real"],
  ])("novo cliente %s: título com o Regime", (regime, titulo) => {
    expect(fonte.apresentar({ ...base, tipo: "novo_cliente", regime }).titulo).toBe(titulo);
  });

  const empresa = { razaoSocial: "Padaria Ltda", cnpj: "11222333000181" };

  it("o novo cliente da conclusão traz os dados da empresa", () => {
    const { titulo, detalhes } = fonte.apresentar({
      ...base,
      tipo: "novo_cliente",
      regime: "mei",
      dados: {
        ...empresa,
        origem: "abertura",
        dataDeInicio: "2026-03-01",
        telefone: "4530000000",
        email: "contato@padaria.test",
      },
    });

    expect(titulo).toBe("Novo cliente · MEI");
    expect(detalhes).toBe(
      "Padaria Ltda · 11.222.333/0001-81 · início em 01/03/2026 · (45) 3000-0000 · contato@padaria.test",
    );
  });

  it("o transferido diz que veio de outro escritório, e de qual", () => {
    const { titulo, detalhes } = fonte.apresentar({
      ...base,
      tipo: "novo_cliente",
      regime: "lucro_real",
      dados: { ...empresa, origem: "transferencia", escritorioAntigo: "Contábil Antiga" },
    });

    expect(titulo).toBe("Novo cliente, transferido de outro escritório · Lucro Real");
    expect(detalhes).toBe("Padaria Ltda · 11.222.333/0001-81 · antes em Contábil Antiga");
  });

  it("o baixado diz a data de fim e leva ao Cliente", () => {
    expect(
      fonte.apresentar({
        ...base,
        tipo: "cliente_baixado",
        dados: { ...empresa, dataDeFim: "2026-12-31" },
      }),
    ).toEqual({
      titulo: "Cliente baixado: Padaria Ltda · 11.222.333/0001-81 · fim em 31/12/2026",
      href: "/clientes/c1",
    });
  });

  it("a mudança de Regime diz o anterior e o novo, e leva ao Cliente", () => {
    expect(
      fonte.apresentar({
        ...base,
        tipo: "regime_alterado",
        dados: { ...empresa, regimeAnterior: "simples_nacional", regimeNovo: "lucro_presumido" },
      }),
    ).toEqual({
      titulo: "Mudança de Regime: Padaria Ltda · Simples Nacional → Lucro Presumido",
      href: "/clientes/c1",
    });
  });

  it("novo cliente sem Regime conhecido: só 'Novo cliente'", () => {
    expect(fonte.apresentar({ ...base, tipo: "novo_cliente" }).titulo).toBe("Novo cliente");
    expect(fonte.apresentar({ ...base, tipo: "novo_cliente", regime: "inventado" }).titulo).toBe(
      "Novo cliente",
    );
  });

  it.each([
    ["simples_nacional", "/clientes/c1?voltarPara=%2Fsimples-nacional"],
    ["rh", "/clientes/c1?voltarPara=%2Frh"],
    ["administrativo", "/clientes/c1?voltarPara=%2Fadministrativo"],
    ["financeiro", "/clientes/c1"],
  ])("novo cliente no Setor %s: link do Cliente na tela do Setor", (setor, href) => {
    expect(fonte.apresentar({ ...base, tipo: "novo_cliente", setor }).href).toBe(href);
  });

  it("nova alteração: número no título e no link", () => {
    expect(fonte.apresentar({ ...base, tipo: "nova_alteracao", alteracaoNumero: 3 })).toEqual({
      titulo: "Nova Alteração contratual nº 3",
      href: "/clientes/c1?alteracao=3",
    });
  });

  it("a mensagem, quando há, vira o título", () => {
    expect(
      fonte.apresentar({ ...base, tipo: "novo_cliente", mensagem: "Texto do evento" }).titulo,
    ).toBe("Texto do evento");
  });
});
