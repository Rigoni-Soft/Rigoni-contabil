import { CriarFichaDeAbertura } from "@/modules/fichas/application/use-cases/criar-ficha-de-abertura.use-case";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";

import {
  ADMIN,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  LIDER_SN,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

describe("CriarFichaDeAbertura", () => {
  it.each([ADMIN, LIDER_ADM])("cria a Ficha em rascunho para %#", async (ator) => {
    const fichas = new FichaRepositoryEmMemoria();

    const resultado = await new CriarFichaDeAbertura(sessaoDe(ator), fichas).execute();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const criada = fichas.fichas.get(resultado.value.id);
    expect(criada?.tipo.valor).toBe("abertura");
    expect(criada?.estado.valor).toBe("rascunho");
    expect(criada?.criadaPor).toBe(ator.id);
  });

  it.each([FUNCIONARIO_SOCIETARIO, LIDER_SN, FUNCIONARIO_RECEPCAO, null])(
    "recusa quem a política não autoriza (%#)",
    async (ator) => {
      const fichas = new FichaRepositoryEmMemoria();

      const resultado = await new CriarFichaDeAbertura(sessaoDe(ator), fichas).execute();

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
      expect(fichas.fichas.size).toBe(0);
    },
  );

  it("devolve a falha do repositório", async () => {
    const fichas = new FichaRepositoryEmMemoria();
    fichas.falhaAoGravar = new PersistenciaError("falhou");

    const resultado = await new CriarFichaDeAbertura(sessaoDe(ADMIN), fichas).execute();

    expect(resultado.ok).toBe(false);
  });
});
