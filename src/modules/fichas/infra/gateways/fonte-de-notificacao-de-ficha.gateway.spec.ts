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
const HREF = "/admin/formularios/f1";
const DESCRICAO = "Abertura de empresa: Padaria";

const ADM = { papel: "funcionario", setor: "administrativo" };
const SOCIETARIO = { papel: "lider_setor", setor: "societario" };

const apresentar = (tipo: string, mensagem: string | null, ator = ADM) =>
  new FonteDeNotificacaoDeFicha().apresentar({ ...BASE, tipo, mensagem }, ator);

describe("FonteDeNotificacaoDeFicha", () => {
  it.each([
    ["formulario_link_gerado", "Link do prospect gerado"],
    ["formulario_enviado_pelo_prospect", "Enviado pelo prospect"],
    ["formulario_enviado_ao_adm", "Para completar"],
    ["formulario_para_confirmar", "Aguardando confirmação"],
    ["formulario_confirmado", "Formulário confirmado"],
    ["formulario_cancelamento_pedido", "Pedido de cancelamento"],
    ["formulario_cancelamento_anuido", "Cancelamento anuído"],
    ["formulario_cancelamento_negado", "Cancelamento negado"],
  ])("%s diz o que aconteceu e leva ao formulário", (tipo, titulo) => {
    expect(apresentar(tipo, DESCRICAO)).toEqual({
      titulo: `${titulo}. ${DESCRICAO}`,
      href: HREF,
    });
    expect(apresentar(tipo, null).titulo).toBe(titulo);
  });

  it("o confirmado pede a verificação ao Societário", () => {
    expect(apresentar("formulario_confirmado", DESCRICAO, SOCIETARIO).titulo).toBe(
      `Para verificar. ${DESCRICAO}`,
    );
  });

  it("o devolvido diz o motivo", () => {
    expect(apresentar("formulario_devolvido", "Falta o telefone")).toEqual({
      titulo: "Formulário devolvido: Falta o telefone",
      href: HREF,
    });
    expect(apresentar("formulario_devolvido", null).titulo).toBe("Formulário devolvido");
  });

  it("é a fonte de todos os tipos de formulário do #490", () => {
    expect(new FonteDeNotificacaoDeFicha().tipos).toHaveLength(9);
  });
});
