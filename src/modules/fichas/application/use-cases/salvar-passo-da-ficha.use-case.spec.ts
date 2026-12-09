import { SalvarPassoDaFicha } from "@/modules/fichas/application/use-cases/salvar-passo-da-ficha.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  ADMIN,
  EMPRESA_COMPLETA,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

function cenario(ator = LIDER_ADM, estado = "rascunho") {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura({}, estado));
  return { fichas, salvar: new SalvarPassoDaFicha(sessaoDe(ator), fichas) };
}

describe("SalvarPassoDaFicha", () => {
  it("grava o passo sem exigir nada e diz o que falta para enviar", async () => {
    const { fichas, salvar } = cenario();

    const resultado = await salvar.execute({ fichaId: "ficha-1", passo: "endereco", dados: {} });

    expect(resultado.ok && resultado.value.pendenciasParaEnviar).toHaveLength(3);
    expect(fichas.passosGravados).toEqual([{ fichaId: "ficha-1", passo: "endereco" }]);
  });

  it("com a empresa completa, não falta mais nada para enviar", async () => {
    const { salvar } = cenario();

    const resultado = await salvar.execute({
      fichaId: "ficha-1",
      passo: "empresa",
      dados: EMPRESA_COMPLETA,
    });

    expect(resultado.ok && resultado.value.pendenciasParaEnviar).toEqual([]);
  });

  it("o Societário preenche, mas não os valores", async () => {
    const { fichas, salvar } = cenario(FUNCIONARIO_SOCIETARIO);

    const empresa = await salvar.execute({ fichaId: "ficha-1", passo: "empresa", dados: {} });
    const valores = await salvar.execute({ fichaId: "ficha-1", passo: "valores", dados: {} });

    expect(empresa.ok).toBe(true);
    expect(!valores.ok && valores.error).toBeInstanceOf(ForbiddenError);
    expect(fichas.passosGravados).toHaveLength(1);
  });

  it("o Admin e o ADM preenchem os valores", async () => {
    for (const ator of [ADMIN, LIDER_ADM]) {
      const { salvar } = cenario(ator);
      const valores = await salvar.execute({ fichaId: "ficha-1", passo: "valores", dados: {} });
      expect(valores.ok).toBe(true);
    }
  });

  it("recusa a Recepção e quem não tem sessão", async () => {
    for (const ator of [FUNCIONARIO_RECEPCAO, null]) {
      const { salvar } = cenario(ator ?? undefined);
      const sem = new SalvarPassoDaFicha(sessaoDe(ator), new FichaRepositoryEmMemoria());
      const resultado = await sem.execute({ fichaId: "ficha-1", passo: "empresa", dados: {} });
      expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
      expect(salvar).toBeDefined();
    }
  });

  it("recusa passo desconhecido e Ficha inexistente", async () => {
    const { salvar } = cenario();

    const passo = await salvar.execute({ fichaId: "ficha-1", passo: "inventado", dados: {} });
    const inexistente = await salvar.execute({ fichaId: "outra", passo: "empresa", dados: {} });

    expect(!passo.ok && passo.error).toBeInstanceOf(ValidationError);
    expect(!inexistente.ok && inexistente.error).toBeInstanceOf(NotFoundError);
  });

  it("não aceita alteração depois de enviada", async () => {
    const { fichas, salvar } = cenario(LIDER_ADM, "enviada");

    const resultado = await salvar.execute({ fichaId: "ficha-1", passo: "empresa", dados: {} });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ConflictError);
    expect(fichas.passosGravados).toHaveLength(0);
  });
});
