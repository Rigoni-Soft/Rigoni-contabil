import { ForbiddenError } from "@/shared/errors/forbidden.error";

import { ADMIN, LIDER_ADM, LIDER_SN, sessaoDe } from "../../../../../test-support/fichas-falsas";
import { ObterAcoesDaNovaFicha } from "./obter-acoes-da-nova-ficha.use-case";

describe("ObterAcoesDaNovaFicha", () => {
  it.each([
    [ADMIN, true],
    [LIDER_ADM, false],
  ])("quem cria edita e envia o rascunho; %o confirma: %s", async (ator, confirmar) => {
    const acoes = await new ObterAcoesDaNovaFicha(sessaoDe(ator)).execute();

    expect(acoes.ok && acoes.value.comOProspect).toMatchObject({
      editar: false,
      enviar: false,
      confirmar: false,
      gerenciarLink: true,
    });
    expect(acoes.ok && acoes.value.livre).toMatchObject({
      editar: true,
      enviar: true,
      confirmar,
      devolver: false,
      delegar: false,
      concluir: false,
      gerenciarLink: true,
    });
  });

  it("quem não cria Ficha não recebe ações", async () => {
    const acoes = await new ObterAcoesDaNovaFicha(sessaoDe(LIDER_SN)).execute();

    expect(!acoes.ok && acoes.error).toBeInstanceOf(ForbiddenError);
  });
});
