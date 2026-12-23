import { FonteDeNotificacaoDeAtendimento } from "./fonte-de-notificacao-de-atendimento.gateway";

const nota = {
  tipo: "sem_meio_de_envio",
  clienteId: "c1",
  fichaId: null,
  alteracaoNumero: null,
  regime: null,
  setor: null,
  dados: null,
};

describe("FonteDeNotificacaoDeAtendimento", () => {
  const fonte = new FonteDeNotificacaoDeAtendimento();

  it("é dona do Cliente sem meio de envio", () => {
    expect(fonte.tipos).toEqual(["sem_meio_de_envio"]);
  });

  it("usa a mensagem do alerta como título e leva ao Cliente", () => {
    expect(fonte.apresentar({ ...nota, mensagem: "Cliente sem contato no RH" })).toEqual({
      titulo: "Cliente sem contato no RH",
      href: "/clientes/c1",
    });
  });

  it("sem mensagem, usa o título fixo", () => {
    expect(fonte.apresentar({ ...nota, mensagem: null }).titulo).toBe("Cliente sem meio de envio");
  });
});
