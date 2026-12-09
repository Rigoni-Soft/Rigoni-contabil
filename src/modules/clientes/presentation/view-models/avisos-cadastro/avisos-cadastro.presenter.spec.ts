import type { NotificacaoDto } from "@/modules/notificacoes/application/dtos/notificacao.dto";

import { anuncioDeAvisos, avisoCadastroParaView } from "./avisos-cadastro.presenter";

const BASE: NotificacaoDto = {
  id: "a1",
  tipo: "novo_cliente",
  clienteId: "c1",
  alteracaoId: null,
  alteracaoNumero: null,
  mensagem: null,
  criadoEm: "2026-10-22T15:30:00.000Z",
  vistoEm: null,
  titulo: "Notificação",
  href: "/",
};

describe("avisoCadastroParaView: cliente sem meio de envio (#295)", () => {
  it("o título é o texto do alerta e leva ao Cliente", () => {
    const view = avisoCadastroParaView({
      ...BASE,
      tipo: "sem_meio_de_envio",
      mensagem: "Cliente Exemplo Ltda: sem meio de envio para o DAS (Simples Nacional)",
    });
    expect(view.titulo).toBe(
      "Cliente Exemplo Ltda: sem meio de envio para o DAS (Simples Nacional)",
    );
    expect(view.href).toBe("/clientes/c1");
  });

  it("o nº da alteração só vale para a nova alteração, não para o texto livre do alerta", () => {
    const view = avisoCadastroParaView({
      ...BASE,
      tipo: "sem_meio_de_envio",
      mensagem: "Cliente Exemplo Ltda: sem meio de envio para o DAS (Simples Nacional)",
      alteracaoNumero: 4,
    });
    expect(view.titulo).toBe(
      "Cliente Exemplo Ltda: sem meio de envio para o DAS (Simples Nacional)",
    );
    expect(view.href).toBe("/clientes/c1");
  });
});

describe("avisoCadastroParaView", () => {
  it("novo cliente não visto: título do fato, data de São Paulo e destino no Cliente", () => {
    expect(avisoCadastroParaView(BASE)).toEqual({
      id: "a1",
      titulo: "Novo Cliente no Cadastro operacional",
      quando: "22/10/2026, 12:30",
      visto: false,
      href: "/clientes/c1",
    });
  });

  it("nova alteração vista: título da alteração e visto verdadeiro", () => {
    const view = avisoCadastroParaView({
      ...BASE,
      tipo: "nova_alteracao",
      alteracaoId: "alt1",
      alteracaoNumero: 2,
      vistoEm: "2026-10-22T16:00:00.000Z",
    });

    expect(view.titulo).toBe("Nova Alteração contratual nº 2");
    expect(view.visto).toBe(true);
  });
});

describe("avisoCadastroParaView: título da alteração (#144)", () => {
  const ALTERACAO: NotificacaoDto = {
    ...BASE,
    tipo: "nova_alteracao",
    alteracaoId: "alt1",
    alteracaoNumero: 3,
  };

  it("diz o nº da alteração, para duas do mesmo Cliente não parecerem a mesma", () => {
    expect(avisoCadastroParaView(ALTERACAO).titulo).toBe("Nova Alteração contratual nº 3");
  });

  it("sem nº (aviso antigo ou alteração removida) mantém o título sem nº", () => {
    expect(avisoCadastroParaView({ ...ALTERACAO, alteracaoNumero: null }).titulo).toBe(
      "Nova Alteração contratual",
    );
  });
});

describe("avisoCadastroParaView: destino (#144)", () => {
  const ALTERACAO: NotificacaoDto = {
    ...BASE,
    tipo: "nova_alteracao",
    alteracaoId: "alt1",
    alteracaoNumero: 2,
  };

  it("nova alteração leva ao Cliente com o nº da alteração do aviso", () => {
    expect(avisoCadastroParaView(ALTERACAO).href).toBe("/clientes/c1?alteracao=2");
  });

  it("nova alteração sem nº (aviso antigo ou alteração removida) cai no Cliente sem destaque", () => {
    expect(avisoCadastroParaView({ ...ALTERACAO, alteracaoNumero: null }).href).toBe(
      "/clientes/c1",
    );
  });
});

describe("anuncioDeAvisos", () => {
  it("singular e plural", () => {
    expect(anuncioDeAvisos(1)).toBe("1 aviso de cadastro não visto");
    expect(anuncioDeAvisos(3)).toBe("3 avisos de cadastro não vistos");
  });
});
