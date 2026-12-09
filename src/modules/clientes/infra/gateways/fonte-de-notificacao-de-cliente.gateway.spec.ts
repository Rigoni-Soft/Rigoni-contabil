import { FonteDeNotificacaoDeCliente } from "./fonte-de-notificacao-de-cliente.gateway";

const base = { clienteId: "c1", alteracaoNumero: null, mensagem: null };

describe("FonteDeNotificacaoDeCliente", () => {
  const fonte = new FonteDeNotificacaoDeCliente();

  it("é dona do novo cliente e da nova alteração contratual", () => {
    expect(fonte.tipos).toEqual(["novo_cliente", "nova_alteracao"]);
  });

  it("novo cliente: título do Cadastro operacional e link do Cliente", () => {
    expect(fonte.apresentar({ ...base, tipo: "novo_cliente" })).toEqual({
      titulo: "Novo Cliente no Cadastro operacional",
      href: "/clientes/c1",
    });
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
