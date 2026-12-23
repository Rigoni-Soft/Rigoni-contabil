import type { NotificacaoDto } from "@/modules/notificacoes/application/dtos/notificacao.dto";

import { anuncioDeNotificacoes, notificacaoParaView } from "./notificacoes.presenter";

const BASE: NotificacaoDto = {
  id: "a1",
  tipo: "novo_cliente",
  clienteId: "c1",
  fichaId: null,
  alteracaoId: null,
  alteracaoNumero: null,
  mensagem: null,
  regime: "simples_nacional",
  setor: "simples_nacional",
  dados: null,
  criadoEm: "2026-10-22T15:30:00.000Z",
  vistoEm: null,
  titulo: "Novo Cliente no Cadastro operacional",
  href: "/clientes/c1",
};

describe("notificacaoParaView", () => {
  it("leva o título e o link que a fonte do tipo escolheu", () => {
    const view = notificacaoParaView(BASE);

    expect(view).toMatchObject({
      id: "a1",
      titulo: "Novo Cliente no Cadastro operacional",
      href: "/clientes/c1",
      visto: false,
    });
  });

  it("formata o quando no fuso de São Paulo", () => {
    expect(notificacaoParaView(BASE).quando).toBe("22/10/2026, 12:30");
  });

  it("vista é a que tem data de visualização", () => {
    expect(notificacaoParaView({ ...BASE, vistoEm: "2026-10-23T10:00:00.000Z" }).visto).toBe(true);
  });
});

describe("anuncioDeNotificacoes", () => {
  it("usa o singular e o plural", () => {
    expect(anuncioDeNotificacoes(1)).toBe("1 notificação não vista");
    expect(anuncioDeNotificacoes(3)).toBe("3 notificações não vistas");
  });
});
