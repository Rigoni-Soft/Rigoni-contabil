import { FonteDeNotificacaoDeCliente } from "./fonte-de-notificacao-de-cliente.gateway";

const base = {
  clienteId: "c1",
  fichaId: null,
  alteracaoNumero: null,
  mensagem: null,
  regime: null,
  setor: null,
};

describe("FonteDeNotificacaoDeCliente", () => {
  const fonte = new FonteDeNotificacaoDeCliente();

  it("é dona do novo cliente e da nova alteração contratual", () => {
    expect(fonte.tipos).toEqual(["novo_cliente", "nova_alteracao"]);
  });

  it.each([
    ["simples_nacional", "Novo cliente · Simples Nacional"],
    ["mei", "Novo cliente · MEI"],
    ["lucro_presumido", "Novo cliente · Lucro Presumido"],
    ["lucro_real", "Novo cliente · Lucro Real"],
  ])("novo cliente %s: título com o Regime", (regime, titulo) => {
    expect(fonte.apresentar({ ...base, tipo: "novo_cliente", regime }).titulo).toBe(titulo);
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
