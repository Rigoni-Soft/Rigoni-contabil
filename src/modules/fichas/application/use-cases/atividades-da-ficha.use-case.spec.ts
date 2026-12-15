import { AtribuirAtividadeDaFicha } from "@/modules/fichas/application/use-cases/atribuir-atividade-da-ficha.use-case";
import { RemoverAtividadeDaFicha } from "@/modules/fichas/application/use-cases/remover-atividade-da-ficha.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  ADVOCACIA,
  AtividadeRepositoryEmMemoria,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  LIDER_ADM,
  ODONTOLOGIA,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

function cenario(ator = LIDER_ADM, estado = "rascunho") {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura({}, estado));
  return {
    fichas,
    atribuir: new AtribuirAtividadeDaFicha(
      sessaoDe(ator),
      fichas,
      new AtividadeRepositoryEmMemoria(),
    ),
    remover: new RemoverAtividadeDaFicha(sessaoDe(ator), fichas),
  };
}

describe("AtribuirAtividadeDaFicha", () => {
  it("grava a principal com os dados copiados da tabela", async () => {
    const { fichas, atribuir } = cenario();

    const resultado = await atribuir.execute({
      fichaId: "ficha-1",
      cnae: "8630-5/04",
      principal: true,
    });

    expect(resultado.ok && resultado.value.atividades).toEqual([
      { ...ODONTOLOGIA, principal: true },
    ]);
    expect(fichas.passosGravados).toEqual([{ fichaId: "ficha-1", passo: "atividade" }]);
    expect(fichas.dadosGravados[0]).toEqual({
      atividades: [{ ...ODONTOLOGIA, principal: true }],
    });
  });

  it("uma segunda principal rebaixa a primeira; as secundárias se somam", async () => {
    const { fichas, atribuir } = cenario();
    const passos = { atividade: { atividades: [{ ...ODONTOLOGIA, principal: true }] } };
    fichas.fichas.set("ficha-1", fichaDeAbertura(passos));

    const resultado = await atribuir.execute({
      fichaId: "ficha-1",
      cnae: ADVOCACIA.cnae,
      principal: true,
    });

    expect(resultado.ok && resultado.value.atividades.map((a) => [a.cnae, a.principal])).toEqual([
      [ADVOCACIA.cnae, true],
      [ODONTOLOGIA.cnae, false],
    ]);
  });

  it("recusa CNAE malformado e atividade fora da tabela", async () => {
    const { fichas, atribuir } = cenario();

    const malformado = await atribuir.execute({ fichaId: "ficha-1", cnae: "12", principal: true });
    const ausente = await atribuir.execute({
      fichaId: "ficha-1",
      cnae: "0000000",
      principal: true,
    });

    expect(!malformado.ok && malformado.error).toBeInstanceOf(ValidationError);
    expect(!ausente.ok && ausente.error).toBeInstanceOf(NotFoundError);
    expect(fichas.passosGravados).toEqual([]);
  });

  it("não altera Ficha já enviada nem para quem não preenche", async () => {
    const enviada = cenario(LIDER_ADM, "aguardando_confirmacao");
    const recepcao = cenario(FUNCIONARIO_RECEPCAO);
    const entrada = { fichaId: "ficha-1", cnae: ODONTOLOGIA.cnae, principal: false };

    const tarde = await enviada.atribuir.execute(entrada);
    const sem = await recepcao.atribuir.execute(entrada);

    expect(!tarde.ok && tarde.error).toBeInstanceOf(ConflictError);
    expect(!sem.ok && sem.error).toBeInstanceOf(ForbiddenError);
  });
});

describe("RemoverAtividadeDaFicha", () => {
  it("remove a atividade pelo código e devolve as que ficam", async () => {
    const { fichas, remover } = cenario();
    const atividades = [
      { ...ODONTOLOGIA, principal: true },
      { ...ADVOCACIA, principal: false },
    ];
    fichas.fichas.set("ficha-1", fichaDeAbertura({ atividade: { atividades } }));

    const resultado = await remover.execute({ fichaId: "ficha-1", cnae: "8630-5/04" });

    expect(resultado.ok && resultado.value.atividades).toEqual([
      { ...ADVOCACIA, principal: false },
    ]);
    expect(fichas.dadosGravados[0]).toEqual({ atividades: [{ ...ADVOCACIA, principal: false }] });
  });

  it("não remove de Ficha que aguarda a confirmação", async () => {
    const { remover } = cenario(LIDER_ADM, "aguardando_confirmacao");

    const resultado = await remover.execute({ fichaId: "ficha-1", cnae: ODONTOLOGIA.cnae });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ConflictError);
  });
});
