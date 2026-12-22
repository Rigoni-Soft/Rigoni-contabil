import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  ADMIN,
  EMPRESA_DE_TRANSFERENCIA,
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  fichaDeTransferencia,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  LIDER_SN,
  LIDER_SOCIETARIO,
} from "../../../../../test-support/fichas-falsas";

const estadoDe = (resultado: { ok: boolean; value?: { estado: { valor: string } } }) =>
  resultado.ok ? resultado.value?.estado.valor : "erro";

describe("enviar", () => {
  it.each(["rascunho", "devolvida", "em_complemento_do_adm", "enviada"])(
    "o ADM envia da %s para a confirmação do Admin",
    (estado) => {
      const enviada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).enviar(LIDER_ADM);

      expect(estadoDe(enviada)).toBe("aguardando_confirmacao");
    },
  );

  it.each(["rascunho", "devolvida", "enviada"])(
    "o Admin envia da %s ao ADM para completar",
    (estado) => {
      const enviada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).enviar(ADMIN);

      expect(estadoDe(enviada)).toBe("em_complemento_do_adm");
    },
  );

  it.each([
    [ADMIN, "em_complemento_do_adm"],
    [LIDER_ADM, "aguardando_confirmacao"],
    [LIDER_ADM, "confirmada"],
    [LIDER_ADM, "concluida"],
    [LIDER_ADM, "cancelada"],
  ])("não envia: %o na %s", (ator, estado) => {
    const enviada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).enviar(ator);

    expect(!enviada.ok && enviada.error).toBeInstanceOf(ConflictError);
  });

  it("o Societário não preenche nem envia a abertura antes da confirmação", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL);

    const enviada = ficha.enviar(FUNCIONARIO_SOCIETARIO);

    expect(!enviada.ok && enviada.error).toBeInstanceOf(ForbiddenError);
    expect(ficha.acoesPara(FUNCIONARIO_SOCIETARIO).editar).toBe(false);
  });
});

describe("editar", () => {
  it.each([
    ["rascunho", true, false],
    ["devolvida", true, false],
    ["em_complemento_do_adm", true, false],
    ["enviada", true, false],
    ["aguardando_confirmacao", false, false],
    ["confirmada", false, true],
    ["concluida", false, false],
    ["cancelada", false, false],
  ])("na %s: ADM %s, Societário %s", (estado, adm, societario) => {
    const ficha = fichaDeAbertura({}, estado);

    expect(ficha.acoesPara(LIDER_ADM).editar).toBe(adm);
    expect(ficha.acoesPara(FUNCIONARIO_SOCIETARIO).editar).toBe(societario);
  });
});

describe("Ficha com o prospect", () => {
  const comOProspect = () =>
    fichaDeAbertura(FICHA_CONFIRMAVEL, "rascunho", { comOProspect: true, criadaPor: ADMIN.id });

  it.each([ADMIN, LIDER_ADM])("o escritório não altera, não envia e não confirma: %o", (ator) => {
    const acoes = comOProspect().acoesPara(ator);

    expect(acoes).toMatchObject({ editar: false, enviar: false, confirmar: false });
    expect(acoes.gerenciarLink).toBe(true);
  });

  it("recusa o envio e a confirmação dizendo para revogar o link", () => {
    const enviada = comOProspect().enviar(LIDER_ADM);
    const confirmada = comOProspect().confirmar(ADMIN);

    expect(!enviada.ok && enviada.error.message).toContain("revogue o link");
    expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ConflictError);
  });
});

describe("Ficha que aguarda a aprovação", () => {
  it("o Admin complementa antes de aprovar, e o ADM não", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "aguardando_confirmacao");

    expect(ficha.acoesPara(ADMIN)).toMatchObject({ editar: true, enviar: false, confirmar: true });
    expect(ficha.acoesPara(LIDER_ADM).editar).toBe(false);
  });

  it("o Líder do ADM que recebeu a delegação do formulário enviado só confirma ou devolve", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "enviada", { delegadoId: LIDER_ADM.id });

    expect(ficha.acoesPara(LIDER_ADM)).toMatchObject({
      editar: false,
      enviar: false,
      confirmar: true,
      devolver: true,
    });
  });
});

describe("confirmar", () => {
  it.each(["enviada", "aguardando_confirmacao"])("o Admin confirma a Ficha %s", (estado) => {
    const confirmada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).confirmar(ADMIN);

    expect(estadoDe(confirmada)).toBe("confirmada");
  });

  it("a Ficha que o próprio Admin preencheu nasce confirmada, sem passar pelo ADM", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "rascunho", { criadaPor: ADMIN.id });

    expect(estadoDe(ficha.confirmar(ADMIN))).toBe("confirmada");
  });

  it("o Admin não confirma o rascunho que outra pessoa está preenchendo", () => {
    const confirmada = fichaDeAbertura(FICHA_CONFIRMAVEL).confirmar(ADMIN);

    expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ConflictError);
  });

  it("recusa sem a atividade principal e sem sócio, dizendo o que falta", () => {
    const ficha = fichaDeAbertura({ empresa: FICHA_CONFIRMAVEL.empresa }, "aguardando_confirmacao");

    const confirmada = ficha.confirmar(ADMIN);

    expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ValidationError);
    expect(ficha.pendenciasParaConfirmar()).toEqual([
      "Informe a atividade principal.",
      "Informe ao menos um sócio.",
    ]);
  });

  it.each(["rascunho", "em_complemento_do_adm", "devolvida", "confirmada", "cancelada"])(
    "não confirma a Ficha %s que o Admin não criou",
    (estado) => {
      const confirmada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).confirmar(ADMIN);

      expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ConflictError);
    },
  );

  it("só o Admin e o delegado confirmam", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "aguardando_confirmacao");

    const semDelegacao = ficha.confirmar(LIDER_SOCIETARIO);

    expect(!semDelegacao.ok && semDelegacao.error).toBeInstanceOf(ForbiddenError);
  });
});

describe("delegação", () => {
  const aguardando = (extra = {}) =>
    fichaDeAbertura(FICHA_CONFIRMAVEL, "aguardando_confirmacao", extra);

  it("o Admin delega a um Líder do Societário, que confirma e não delega de novo", () => {
    const delegada = aguardando().delegar(ADMIN, LIDER_SOCIETARIO);
    if (!delegada.ok) throw delegada.error;
    const { value: ficha } = delegada;

    expect(ficha.delegadoId).toBe(LIDER_SOCIETARIO.id);
    expect(ficha.acoesPara(LIDER_SOCIETARIO)).toEqual({
      editar: false,
      enviar: false,
      confirmar: true,
      devolver: true,
      delegar: false,
      revogarDelegacao: false,
      verificar: false,
      concluir: false,
      gerenciarLink: false,
      cancelar: false,
      pedirCancelamento: false,
      anuirCancelamento: false,
      negarCancelamento: false,
    });
    expect(estadoDe(ficha.confirmar(LIDER_SOCIETARIO))).toBe("confirmada");
  });

  it.each([
    ["um Funcionário", FUNCIONARIO_SOCIETARIO],
    ["um Líder de outro Setor", LIDER_SN],
  ])("não delega a %s", (_nome, alvo) => {
    const delegada = aguardando().delegar(ADMIN, alvo);

    expect(!delegada.ok && delegada.error).toBeInstanceOf(ValidationError);
  });

  it("não delega a quem preencheu ou completou a Ficha", () => {
    const delegada = aguardando({ preenchidaPor: [LIDER_ADM.id] }).delegar(ADMIN, LIDER_ADM);

    expect(!delegada.ok && delegada.error).toBeInstanceOf(ValidationError);
  });

  it("o delegado que depois completou a Ficha não confirma", () => {
    const ficha = aguardando({ delegadoId: LIDER_ADM.id, preenchidaPor: [LIDER_ADM.id] });

    const confirmada = ficha.confirmar(LIDER_ADM);

    expect(!confirmada.ok && confirmada.error).toBeInstanceOf(ForbiddenError);
  });

  it("o Admin revoga até a confirmação", () => {
    const ficha = aguardando({ delegadoId: LIDER_SOCIETARIO.id });

    const revogada = ficha.revogarDelegacao(ADMIN);

    expect(revogada.ok && revogada.value.delegadoId).toBeNull();
  });

  it("depois da confirmação não há o que revogar nem delegar", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada", {
      delegadoId: LIDER_SOCIETARIO.id,
    });

    expect(ficha.revogarDelegacao(ADMIN).ok).toBe(false);
    expect(ficha.delegar(ADMIN, LIDER_SOCIETARIO).ok).toBe(false);
  });
});

describe("verificação do Societário", () => {
  const confirmada = (verificada: boolean) =>
    fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada", { verificada });

  it("o Societário verifica a confirmada", () => {
    const verificada = confirmada(false).verificar(FUNCIONARIO_SOCIETARIO);

    expect(verificada.ok && verificada.value.verificada).toBe(true);
  });

  it.each([ADMIN, LIDER_ADM])("quem não é do Societário não verifica (%o)", (ator) => {
    const recusada = confirmada(false).verificar(ator);

    expect(!recusada.ok && recusada.error).toBeInstanceOf(ForbiddenError);
  });

  it.each(["rascunho", "aguardando_confirmacao", "devolvida", "concluida"])(
    "não verifica em %s",
    (estado) => {
      const recusada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).verificar(FUNCIONARIO_SOCIETARIO);

      expect(!recusada.ok && recusada.error).toBeInstanceOf(ConflictError);
    },
  );

  it("não verifica duas vezes", () => {
    const recusada = confirmada(true).verificar(FUNCIONARIO_SOCIETARIO);

    expect(!recusada.ok && recusada.error).toBeInstanceOf(ConflictError);
  });

  it("não conclui nem edita antes de verificar", () => {
    const acoes = confirmada(false).acoesPara(FUNCIONARIO_SOCIETARIO);

    expect(acoes).toMatchObject({ verificar: true, concluir: false, editar: false });
  });

  it("depois de verificar, conclui e edita", () => {
    const acoes = confirmada(true).acoesPara(FUNCIONARIO_SOCIETARIO);

    expect(acoes).toMatchObject({ verificar: false, concluir: true, editar: true });
  });

  it("devolver apaga a verificação", () => {
    const devolvida = confirmada(true).devolver(FUNCIONARIO_SOCIETARIO, "Falta o contrato.");

    expect(devolvida.ok && devolvida.value.verificada).toBe(false);
  });
});

describe("concluir", () => {
  it("o Societário conclui a abertura confirmada", () => {
    const concluida = fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada").concluir(
      FUNCIONARIO_SOCIETARIO,
    );

    expect(estadoDe(concluida)).toBe("concluida");
  });

  it("o Societário conclui a transferência confirmada,", () => {
    const passos = { ...FICHA_CONFIRMAVEL, empresa: EMPRESA_DE_TRANSFERENCIA };

    const transferida = fichaDeTransferencia(passos, "confirmada").concluir(FUNCIONARIO_SOCIETARIO);

    expect(estadoDe(transferida)).toBe("concluida");
  });

  it.each([
    [ADMIN, "confirmada", ForbiddenError],
    [LIDER_ADM, "confirmada", ForbiddenError],
    [FUNCIONARIO_SOCIETARIO, "aguardando_confirmacao", ConflictError],
    [FUNCIONARIO_SOCIETARIO, "concluida", ConflictError],
  ])("não conclui: %o na %s", (ator, estado, erro) => {
    const concluida = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).concluir(ator);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(erro);
  });

  it("não conclui o que o Societário deixou incompleto", () => {
    const concluida = fichaDeAbertura({}, "confirmada").concluir(FUNCIONARIO_SOCIETARIO);

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ValidationError);
  });

  it.each([
    [{ telefone: "99832-4311" }, "O WhatsApp do contato 1 precisa de DDD."],
    [{}, "O contato 1 precisa de telefone ou e-mail."],
    [{ email: "errado" }, "O e-mail do contato 1 é inválido."],
  ])("cobra o contato que o Cliente recusaria: %o", (contato, mensagem) => {
    const ficha = fichaDeAbertura({ ...FICHA_CONFIRMAVEL, contatos: { contatos: [contato] } });

    expect(ficha.pendenciasParaConfirmar()).toEqual([mensagem]);
  });

  it("cobra o contato repetido", () => {
    const contatos = [
      { nome: "A", telefone: "(45) 99832-4311" },
      { nome: "B", telefone: "45998324311" },
    ];
    const ficha = fichaDeAbertura({ ...FICHA_CONFIRMAVEL, contatos: { contatos } });

    expect(ficha.pendenciasParaConfirmar()).toEqual([
      "O contato 2 repete o WhatsApp ou o e-mail de outro.",
    ]);
  });
});

describe("devolver", () => {
  it("o Admin devolve com motivo e a delegação cai", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "aguardando_confirmacao", {
      delegadoId: LIDER_SOCIETARIO.id,
    });

    const devolvida = ficha.devolver(ADMIN, "Falta o contrato.");

    expect(estadoDe(devolvida)).toBe("devolvida");
    expect(devolvida.ok && devolvida.value.delegadoId).toBeNull();
  });

  it("o Societário devolve a confirmada", () => {
    const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada");

    expect(estadoDe(ficha.devolver(FUNCIONARIO_SOCIETARIO, "CNAE errado."))).toBe("devolvida");
  });

  it.each(["", "   ", "x".repeat(1001)])("exige um motivo válido (%#)", (motivo) => {
    const devolvida = fichaDeAbertura({}, "aguardando_confirmacao").devolver(ADMIN, motivo);

    expect(!devolvida.ok && devolvida.error).toBeInstanceOf(ValidationError);
  });

  it.each([
    [ADMIN, "confirmada", ForbiddenError],
    [LIDER_ADM, "aguardando_confirmacao", ForbiddenError],
    [FUNCIONARIO_SOCIETARIO, "aguardando_confirmacao", ForbiddenError],
    [ADMIN, "rascunho", ConflictError],
    [ADMIN, "em_complemento_do_adm", ConflictError],
  ])("não devolve: %o na %s", (ator, estado, erro) => {
    const devolvida = fichaDeAbertura({}, estado).devolver(ator, "motivo");

    expect(!devolvida.ok && devolvida.error).toBeInstanceOf(erro);
  });
});
