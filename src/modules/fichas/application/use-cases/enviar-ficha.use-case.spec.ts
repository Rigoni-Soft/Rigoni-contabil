import { EnviarFicha } from "@/modules/fichas/application/use-cases/enviar-ficha.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  EMPRESA_COMPLETA,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  LIDER_ADM,
  NotificadorEspiao,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

function cenario(passos: Record<string, Record<string, unknown>>, estado = "rascunho") {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(passos, estado));
  const notificador = new NotificadorEspiao();
  return { fichas, notificador, enviar: new EnviarFicha(sessaoDe(LIDER_ADM), fichas, notificador) };
}

describe("EnviarFicha", () => {
  it("envia com só o nome, a data e o Regime e avisa o Notificador", async () => {
    const { fichas, notificador, enviar } = cenario({ empresa: EMPRESA_COMPLETA });

    const resultado = await enviar.execute({ fichaId: "ficha-1" });

    expect(resultado.ok).toBe(true);
    expect(fichas.enviadas).toEqual(["ficha-1"]);
    expect(notificador.eventos).toEqual([{ tipo: "ficha_enviada", fichaId: "ficha-1" }]);
  });

  it.each([
    ["sem o nome", { ...EMPRESA_COMPLETA, razaoSocial: ["  "] }],
    ["sem a data", { ...EMPRESA_COMPLETA, data: "" }],
    ["sem o Regime", { ...EMPRESA_COMPLETA, regime: "outro" }],
  ])("recusa %s e diz o que falta", async (_nome, empresa) => {
    const { fichas, notificador, enviar } = cenario({ empresa });

    const resultado = await enviar.execute({ fichaId: "ficha-1" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(fichas.enviadas).toHaveLength(0);
    expect(notificador.eventos).toHaveLength(0);
  });

  it("recusa a Ficha sem passo nenhum", async () => {
    const { enviar } = cenario({});

    const resultado = await enviar.execute({ fichaId: "ficha-1" });

    expect(!resultado.ok && resultado.error.message).toBe(
      "Informe o nome da empresa. Informe a data. Informe o Regime.",
    );
  });

  it("não envia duas vezes", async () => {
    const { enviar } = cenario({ empresa: EMPRESA_COMPLETA }, "enviada");

    const resultado = await enviar.execute({ fichaId: "ficha-1" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ConflictError);
  });

  it("recusa a Ficha inexistente e quem a política não autoriza", async () => {
    const { fichas, notificador } = cenario({});

    const inexistente = await new EnviarFicha(sessaoDe(LIDER_ADM), fichas, notificador).execute({
      fichaId: "outra",
    });
    const recepcao = await new EnviarFicha(
      sessaoDe(FUNCIONARIO_RECEPCAO),
      fichas,
      notificador,
    ).execute({ fichaId: "ficha-1" });

    expect(!inexistente.ok && inexistente.error).toBeInstanceOf(NotFoundError);
    expect(!recepcao.ok && recepcao.error).toBeInstanceOf(ForbiddenError);
  });
});
