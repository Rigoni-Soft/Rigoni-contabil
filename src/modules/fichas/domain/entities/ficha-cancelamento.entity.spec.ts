import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  ADMIN,
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  LIDER_SN,
  LIDER_SOCIETARIO,
} from "../../../../../test-support/fichas-falsas";

const PEDIDO = { pedidoPor: "adm-1", justificativa: "Cliente desistiu", pedidoEm: null };
const confirmada = (extra: Parameters<typeof fichaDeAbertura>[2] = {}) =>
  fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada", extra);
const estadoDe = (resultado: { ok: boolean; value?: { estado: { valor: string } } }) =>
  resultado.ok ? resultado.value?.estado.valor : "erro";

describe("cancelar (até a confirmação)", () => {
  it.each(["rascunho", "enviada", "em_complemento_do_adm", "aguardando_confirmacao", "devolvida"])(
    "o ADM e o Admin cancelam na %s, com motivo",
    (estado) => {
      const ficha = fichaDeAbertura(FICHA_CONFIRMAVEL, estado);

      expect(estadoDe(ficha.cancelar(LIDER_ADM, "Duplicada"))).toBe("cancelada");
      expect(estadoDe(ficha.cancelar(ADMIN, "Duplicada"))).toBe("cancelada");
    },
  );

  it("o Líder do Societário com a delegação cancela, e sem ela não", () => {
    const delegada = fichaDeAbertura(FICHA_CONFIRMAVEL, "aguardando_confirmacao", {
      delegadoId: LIDER_SOCIETARIO.id,
    });
    const semDelegacao = fichaDeAbertura(FICHA_CONFIRMAVEL, "aguardando_confirmacao");

    const sem = semDelegacao.cancelar(LIDER_SOCIETARIO, "Duplicada");

    expect(estadoDe(delegada.cancelar(LIDER_SOCIETARIO, "Duplicada"))).toBe("cancelada");
    expect(!sem.ok && sem.error).toBeInstanceOf(ForbiddenError);
  });

  it("exige o motivo", () => {
    const cancelada = fichaDeAbertura(FICHA_CONFIRMAVEL).cancelar(ADMIN, "   ");

    expect(!cancelada.ok && cancelada.error).toBeInstanceOf(ValidationError);
  });

  it("depois da confirmação manda pedir o cancelamento", () => {
    const cancelada = confirmada().cancelar(ADMIN, "Duplicada");

    expect(!cancelada.ok && cancelada.error).toBeInstanceOf(ConflictError);
  });

  it.each(["concluida", "cancelada"])("não cancela a %s", (estado) => {
    const cancelada = fichaDeAbertura(FICHA_CONFIRMAVEL, estado).cancelar(ADMIN, "Duplicada");

    expect(!cancelada.ok && cancelada.error).toBeInstanceOf(ConflictError);
  });

  it.each([FUNCIONARIO_SOCIETARIO, LIDER_SN])(
    "%#: quem não é do ADM nem Admin não cancela",
    (ator) => {
      const cancelada = fichaDeAbertura(FICHA_CONFIRMAVEL).cancelar(ator, "Duplicada");

      expect(!cancelada.ok && cancelada.error).toBeInstanceOf(ForbiddenError);
    },
  );
});

describe("pedir o cancelamento (depois da confirmação)", () => {
  it.each([ADMIN, LIDER_ADM, FUNCIONARIO_SOCIETARIO])("%#: pede com justificativa", (ator) => {
    const pedida = confirmada().pedirCancelamento(ator, "  Cliente desistiu ");

    expect(pedida.ok && pedida.value.pedidoDeCancelamento).toMatchObject({
      pedidoPor: ator.id,
      justificativa: "Cliente desistiu",
    });
  });

  it("exige a justificativa", () => {
    const pedida = confirmada().pedirCancelamento(ADMIN, " ");

    expect(!pedida.ok && pedida.error).toBeInstanceOf(ValidationError);
  });

  it("só pede na Ficha confirmada: a concluída nunca se cancela", () => {
    const concluida = fichaDeAbertura(FICHA_CONFIRMAVEL, "concluida").pedirCancelamento(ADMIN, "x");
    const rascunho = fichaDeAbertura(FICHA_CONFIRMAVEL).pedirCancelamento(ADMIN, "x");

    expect(!concluida.ok && concluida.error).toBeInstanceOf(ConflictError);
    expect(!rascunho.ok && rascunho.error).toBeInstanceOf(ConflictError);
  });

  it("não pede em dobro", () => {
    const pedida = confirmada({ pedidoDeCancelamento: PEDIDO }).pedirCancelamento(ADMIN, "x");

    expect(!pedida.ok && pedida.error).toBeInstanceOf(ConflictError);
  });

  it("recusa Setor sem acesso à Ficha", () => {
    const pedida = confirmada().pedirCancelamento(LIDER_SN, "x");

    expect(!pedida.ok && pedida.error).toBeInstanceOf(ForbiddenError);
  });
});

describe("ponto sem volta", () => {
  it.each(["abertura", "transferencia"])("a %s que passou dele não aceita o pedido", (tipo) => {
    const ficha = confirmada({ tipo, pontoSemVolta: true });

    const pedida = ficha.pedirCancelamento(ADMIN, "x");

    expect(!pedida.ok && pedida.error).toBeInstanceOf(ConflictError);
    expect(ficha.acoesPara(ADMIN).pedirCancelamento).toBe(false);
  });

  it.each(["abertura", "transferencia", "alteracao", "baixa"])(
    "a %s antes do ponto sem volta aceita o pedido",
    (tipo) => {
      const ficha = confirmada({ tipo });

      expect(ficha.pedirCancelamento(ADMIN, "x").ok).toBe(true);
      expect(ficha.acoesPara(ADMIN).pedirCancelamento).toBe(true);
    },
  );

  it("a anuência recusa quando o ponto sem volta foi passado depois do pedido, mas a negativa segue", () => {
    const ficha = confirmada({ pedidoDeCancelamento: PEDIDO, pontoSemVolta: true });

    const anuida = ficha.anuirCancelamento(LIDER_SOCIETARIO);
    const negada = ficha.negarCancelamento(LIDER_SOCIETARIO, "Já registramos o CNPJ");

    expect(!anuida.ok && anuida.error).toBeInstanceOf(ConflictError);
    expect(negada.ok).toBe(true);
  });
});

describe("anuir ou negar (Líder do Societário)", () => {
  it("anuir cancela a Ficha e limpa o pedido", () => {
    const anuida = confirmada({ pedidoDeCancelamento: PEDIDO }).anuirCancelamento(LIDER_SOCIETARIO);

    expect(estadoDe(anuida)).toBe("cancelada");
    expect(anuida.ok && anuida.value.pedidoDeCancelamento).toBeNull();
  });

  it("negar mantém a Ficha confirmada, limpa o pedido e exige o motivo", () => {
    const ficha = confirmada({ pedidoDeCancelamento: PEDIDO });

    const negada = ficha.negarCancelamento(LIDER_SOCIETARIO, "Já está em andamento");
    const semMotivo = ficha.negarCancelamento(LIDER_SOCIETARIO, " ");

    expect(estadoDe(negada)).toBe("confirmada");
    expect(negada.ok && negada.value.pedidoDeCancelamento).toBeNull();
    expect(!semMotivo.ok && semMotivo.error).toBeInstanceOf(ValidationError);
  });

  it.each([FUNCIONARIO_SOCIETARIO, LIDER_ADM, ADMIN])(
    "%#: só o Líder do Societário decide",
    (ator) => {
      const ficha = confirmada({ pedidoDeCancelamento: PEDIDO });

      const anuida = ficha.anuirCancelamento(ator);
      const negada = ficha.negarCancelamento(ator, "x");

      expect(!anuida.ok && anuida.error).toBeInstanceOf(ForbiddenError);
      expect(!negada.ok && negada.error).toBeInstanceOf(ForbiddenError);
    },
  );

  it("sem pedido não há o que decidir", () => {
    const anuida = confirmada().anuirCancelamento(LIDER_SOCIETARIO);

    expect(!anuida.ok && anuida.error).toBeInstanceOf(ConflictError);
  });

  it("com pedido pendente a Ficha não conclui", () => {
    const ficha = confirmada({ pedidoDeCancelamento: PEDIDO, verificada: true });

    expect(ficha.acoesPara(FUNCIONARIO_SOCIETARIO).concluir).toBe(false);
    expect(ficha.concluir(FUNCIONARIO_SOCIETARIO).ok).toBe(false);
  });

  it("as ações dizem o que o ator pode no pedido pendente", () => {
    const ficha = confirmada({ pedidoDeCancelamento: PEDIDO });

    expect(ficha.acoesPara(LIDER_SOCIETARIO)).toMatchObject({
      anuirCancelamento: true,
      negarCancelamento: true,
      pedirCancelamento: false,
      cancelar: false,
    });
    expect(ficha.acoesPara(ADMIN)).toMatchObject({
      anuirCancelamento: false,
      negarCancelamento: false,
    });
  });
});
