import type {
  AplicadorDeFichaNoClientePort,
  FichaConcluidaDto,
} from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { ok } from "@/shared/kernel/result";

import {
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";
import { ConcluirFicha } from "./concluir-ficha.use-case";

const CNPJ = "11.222.333/0001-81";

function montar(ator = FUNCIONARIO_SOCIETARIO, estado = "confirmada") {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, estado));
  const aplicadas: FichaConcluidaDto[] = [];
  const aplicador: AplicadorDeFichaNoClientePort = {
    aplicar: async (ficha) => {
      aplicadas.push(ficha);
      return ok({ clienteId: "cliente-1" });
    },
  };
  const concluir = new ConcluirFicha(sessaoDe(ator), fichas, aplicador);
  return {
    aplicadas,
    executar: (cnpj = CNPJ, fichaId = "ficha-1") => concluir.execute({ fichaId, cnpj }),
  };
}

describe("ConcluirFicha", () => {
  it("entrega ao aplicador a Ficha, o CNPJ sem máscara e quem concluiu", async () => {
    const { aplicadas, executar } = montar();

    const resultado = await executar();

    expect(resultado.ok && resultado.value).toEqual({ clienteId: "cliente-1" });
    expect(aplicadas).toEqual([
      {
        fichaId: "ficha-1",
        tipo: "abertura",
        cnpj: "11222333000181",
        atorId: FUNCIONARIO_SOCIETARIO.id,
      },
    ]);
  });

  it.each([
    ["quem não é do Societário", () => montar(LIDER_ADM).executar(), ForbiddenError],
    ["um CNPJ inválido", () => montar().executar("11.111.111/1111-11"), ValidationError],
    ["uma Ficha que não existe", () => montar().executar(CNPJ, "outra"), NotFoundError],
  ])("recusa %s", async (_caso, executar, erro) => {
    const resultado = await executar();

    expect(!resultado.ok && resultado.error).toBeInstanceOf(erro);
  });

  it("não aplica a Ficha que ainda não foi confirmada", async () => {
    const { aplicadas, executar } = montar(FUNCIONARIO_SOCIETARIO, "aguardando_confirmacao");

    const resultado = await executar();

    expect(resultado.ok).toBe(false);
    expect(aplicadas).toEqual([]);
  });
});
