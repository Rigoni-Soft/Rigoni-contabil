import { FonteDeNotificacaoDeFicha } from "./fonte-de-notificacao-de-ficha.gateway";

const BASE = {
  tipo: "formulario_devolvido",
  clienteId: null,
  fichaId: "f1",
  alteracaoNumero: null,
  mensagem: "Falta o telefone",
  regime: null,
  setor: null,
};

describe("FonteDeNotificacaoDeFicha", () => {
  it("o aviso diz o motivo e leva ao formulário devolvido", () => {
    expect(new FonteDeNotificacaoDeFicha().apresentar(BASE)).toEqual({
      titulo: "Formulário devolvido: Falta o telefone",
      href: "/admin/formularios/f1",
    });
  });

  it.each([
    ["Abertura de empresa: Padaria", "Para verificar. Abertura de empresa: Padaria"],
    [null, "Formulário para verificar"],
  ])("o confirmado avisa o Societário (%p)", (mensagem, titulo) => {
    expect(
      new FonteDeNotificacaoDeFicha().apresentar({
        ...BASE,
        tipo: "formulario_confirmado",
        mensagem,
      }),
    ).toEqual({ titulo, href: "/admin/formularios/f1" });
  });

  it("sem motivo gravado, diz só que foi devolvido", () => {
    const { titulo } = new FonteDeNotificacaoDeFicha().apresentar({ ...BASE, mensagem: null });

    expect(titulo).toBe("Formulário devolvido");
  });
});
