import { ListarFichas } from "@/modules/fichas/application/use-cases/listar-fichas.use-case";
import { ObterFicha } from "@/modules/fichas/application/use-cases/obter-ficha.use-case";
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
  LIDER_SN,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const comUmaFicha = () => {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura({ empresa: EMPRESA_COMPLETA }));
  return fichas;
};

describe("ListarFichas", () => {
  it.each([ADMIN, FUNCIONARIO_SOCIETARIO])("lista para %#", async (ator) => {
    const resultado = await new ListarFichas(sessaoDe(ator), comUmaFicha()).execute({
      tipo: "abertura",
      estado: "rascunho",
    });

    expect(resultado.ok && resultado.value).toHaveLength(1);
  });

  it.each([FUNCIONARIO_RECEPCAO, LIDER_SN, null])("recusa %#", async (ator) => {
    const resultado = await new ListarFichas(sessaoDe(ator), comUmaFicha()).execute({});

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
  });

  it("recusa filtro de tipo ou estado desconhecido", async () => {
    const listar = new ListarFichas(sessaoDe(ADMIN), comUmaFicha());

    const tipo = await listar.execute({ tipo: "x" });
    const estado = await listar.execute({ estado: "y" });

    expect(!tipo.ok && tipo.error).toBeInstanceOf(ValidationError);
    expect(!estado.ok && estado.error).toBeInstanceOf(ValidationError);
  });
});

describe("ObterFicha", () => {
  it("devolve a Ficha com o que falta para enviar e a linha do tempo", async () => {
    const resultado = await new ObterFicha(sessaoDe(ADMIN), comUmaFicha()).execute("ficha-1");

    expect(resultado.ok && resultado.value).toMatchObject({
      id: "ficha-1",
      tipo: "abertura",
      estado: "rascunho",
      pendenciasParaEnviar: [],
      linhaDoTempo: [],
    });
  });

  it("recusa a Ficha inexistente e quem não vê Formulários", async () => {
    const inexistente = await new ObterFicha(sessaoDe(ADMIN), comUmaFicha()).execute("outra");
    const recepcao = await new ObterFicha(sessaoDe(FUNCIONARIO_RECEPCAO), comUmaFicha()).execute(
      "ficha-1",
    );

    expect(!inexistente.ok && inexistente.error).toBeInstanceOf(NotFoundError);
    expect(!recepcao.ok && recepcao.error).toBeInstanceOf(ForbiddenError);
  });
});
