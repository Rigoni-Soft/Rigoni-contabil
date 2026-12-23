import type { TransitarFichaInput } from "@/modules/fichas/application/ports/in/transitar-ficha.provider";
import type { AtorDaSessaoDto } from "@/modules/fichas/application/ports/out/sessao.provider";
import { ListarDelegaveisDaFicha } from "@/modules/fichas/application/use-cases/listar-delegaveis-da-ficha.use-case";
import { TransitarFicha } from "@/modules/fichas/application/use-cases/transitar-ficha.use-case";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  ADMIN,
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  LIDER_ADM,
  LIDER_SN,
  LIDER_SOCIETARIO,
  NotificadorEspiao,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

function cenario(ator: AtorDaSessaoDto, estado = "aguardando_confirmacao", delegadoId?: string) {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, estado, { delegadoId }));
  fichas.lideres = [{ id: LIDER_SOCIETARIO.id, nome: "Líder", setor: "societario" }];
  const notificador = new NotificadorEspiao();
  const caso = new TransitarFicha(sessaoDe(ator), fichas, notificador);
  const executar = (transicao: TransitarFichaInput) => caso.execute(transicao);
  return { fichas, notificador, executar };
}

describe("TransitarFicha", () => {
  it.each<[TransitarFichaInput, unknown[]]>([
    [{ fichaId: "ficha-1", acao: "confirmar" }, ["confirmar", "ficha-1"]],
    [
      { fichaId: "ficha-1", acao: "devolver", motivo: "  Falta o RG.  " },
      ["devolver", "ficha-1", "Falta o RG."],
    ],
    [
      { fichaId: "ficha-1", acao: "delegar", liderId: LIDER_SOCIETARIO.id },
      ["delegar", "ficha-1", LIDER_SOCIETARIO.id],
    ],
  ])("o Admin executa %o", async (entrada, chamada) => {
    const { fichas, executar } = cenario(ADMIN);

    const resultado = await executar(entrada);

    expect(resultado.ok).toBe(true);
    expect(fichas.transicoes).toEqual([chamada]);
  });

  it.each<TransitarFichaInput>([
    { fichaId: "ficha-1", acao: "confirmar" },
    { fichaId: "ficha-1", acao: "devolver", motivo: "Falta o RG." },
  ])("%o avisa o Notificador", async (entrada) => {
    const { notificador, executar } = cenario(ADMIN);

    await executar(entrada);

    expect(notificador.avisadas).toEqual(["ficha-1"]);
  });

  it("delegar não avisa, nem a transição recusada", async () => {
    const delegada = cenario(ADMIN);
    await delegada.executar({ fichaId: "ficha-1", acao: "delegar", liderId: LIDER_SOCIETARIO.id });
    const recusada = cenario(LIDER_SN);
    await recusada.executar({ fichaId: "ficha-1", acao: "confirmar" });

    expect(delegada.notificador.avisadas).toEqual([]);
    expect(recusada.notificador.avisadas).toEqual([]);
  });

  it("o Admin revoga a delegação", async () => {
    const { fichas, executar } = cenario(ADMIN, "aguardando_confirmacao", LIDER_SOCIETARIO.id);

    const resultado = await executar({ fichaId: "ficha-1", acao: "revogar_delegacao" });

    expect(resultado.ok).toBe(true);
    expect(fichas.transicoes).toEqual([["revogarDelegacao", "ficha-1"]]);
  });

  it("o Societário verifica a Ficha confirmada", async () => {
    const { fichas, executar } = cenario(LIDER_SOCIETARIO);
    fichas.fichas.set(
      "ficha-1",
      fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada", { verificada: false }),
    );

    const resultado = await executar({ fichaId: "ficha-1", acao: "verificar" });

    expect(resultado.ok).toBe(true);
    expect(fichas.transicoes).toEqual([["verificar", "ficha-1"]]);
  });

  it("o Admin não verifica", async () => {
    const { fichas, executar } = cenario(ADMIN, "confirmada");

    const resultado = await executar({ fichaId: "ficha-1", acao: "verificar" });

    expect(resultado.ok).toBe(false);
    expect(fichas.transicoes).toHaveLength(0);
  });

  it("não delega a quem não está na lista de delegáveis", async () => {
    const { fichas, executar } = cenario(ADMIN);

    const resultado = await executar({ fichaId: "ficha-1", acao: "delegar", liderId: "outro" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(fichas.transicoes).toHaveLength(0);
  });

  it.each([
    ["o Líder do ADM sem delegação", LIDER_ADM],
    ["o Líder do SN", LIDER_SN],
  ])("%s não confirma", async (_nome, ator) => {
    const { fichas, executar } = cenario(ator);

    const resultado = await executar({ fichaId: "ficha-1", acao: "confirmar" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
    expect(fichas.transicoes).toHaveLength(0);
  });

  it("devolve a falha do banco e recusa a Ficha inexistente", async () => {
    const { fichas, executar } = cenario(ADMIN);
    fichas.falhaAoGravar = new PersistenciaError("Banco fora.");

    const falha = await executar({ fichaId: "ficha-1", acao: "confirmar" });
    const inexistente = await executar({ fichaId: "outra", acao: "confirmar" });

    expect(!falha.ok && falha.error).toBeInstanceOf(PersistenciaError);
    expect(!inexistente.ok && inexistente.error).toBeInstanceOf(NotFoundError);
  });
});

describe("ListarDelegaveisDaFicha", () => {
  it("só o Admin lista os delegáveis", async () => {
    const { fichas } = cenario(ADMIN);

    const doAdmin = await new ListarDelegaveisDaFicha(sessaoDe(ADMIN), fichas).execute("ficha-1");
    const doAdm = await new ListarDelegaveisDaFicha(sessaoDe(LIDER_ADM), fichas).execute("ficha-1");

    expect(doAdmin.ok && doAdmin.value).toHaveLength(1);
    expect(!doAdm.ok && doAdm.error).toBeInstanceOf(ForbiddenError);
  });
});
