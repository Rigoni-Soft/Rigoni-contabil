import type { LeitorDoClientePort } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import { CriarFichaDeAlteracao } from "@/modules/fichas/application/use-cases/criar-ficha-de-alteracao.use-case";
import { ObterDiferencaDaAlteracao } from "@/modules/fichas/application/use-cases/obter-diferenca-da-alteracao.use-case";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ok } from "@/shared/kernel/result";

import {
  ADMIN,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const ATUAL = {
  id: "c1",
  empresa: "Padaria Ltda",
  cnpj: "11222333000181",
  regime: "mei",
  dados: { empresa: { razaoSocial: ["Padaria Ltda"], email: "a@a.test" } },
};

const leitor = (achado: typeof ATUAL | null = ATUAL): LeitorDoClientePort => ({
  ler: async () => ok(achado),
});

function alteracao(passos: Record<string, Record<string, unknown>>) {
  const construida = Ficha.builder()
    .restaurar({
      id: "f1",
      tipo: "alteracao",
      estado: "rascunho",
      criadaPor: "u",
      clienteId: "c1",
      passos,
    })
    .build();
  if (!construida.ok) throw new Error(construida.error.message);
  return construida.value;
}

describe("CriarFichaDeAlteracao", () => {
  it.each([ADMIN, LIDER_ADM, FUNCIONARIO_SOCIETARIO])(
    "abre a Ficha a partir do Cliente para %#",
    async (ator) => {
      const fichas = new FichaRepositoryEmMemoria();

      const resultado = await new CriarFichaDeAlteracao(sessaoDe(ator), fichas, leitor()).execute({
        clienteId: "c1",
      });

      expect(resultado.ok).toBe(true);
      expect(fichas.alteracoesCriadas).toEqual([{ fichaId: expect.any(String), clienteId: "c1" }]);
    },
  );

  it("recusa quem a política não autoriza e o Cliente que não existe", async () => {
    const fichas = new FichaRepositoryEmMemoria();

    const sem = await new CriarFichaDeAlteracao(
      sessaoDe(FUNCIONARIO_RECEPCAO),
      fichas,
      leitor(),
    ).execute({ clienteId: "c1" });
    const nada = await new CriarFichaDeAlteracao(sessaoDe(ADMIN), fichas, leitor(null)).execute({
      clienteId: "x",
    });

    expect(!sem.ok && sem.error).toBeInstanceOf(ForbiddenError);
    expect(!nada.ok && nada.error).toBeInstanceOf(NotFoundError);
    expect(fichas.alteracoesCriadas).toEqual([]);
  });
});

describe("ObterDiferencaDaAlteracao", () => {
  function montar(passos: Record<string, Record<string, unknown>>, emConflito = false) {
    const fichas = new FichaRepositoryEmMemoria();
    fichas.fichas.set("f1", alteracao(passos));
    fichas.emConflito = emConflito;
    return new ObterDiferencaDaAlteracao(sessaoDe(ADMIN), fichas, leitor());
  }

  it("devolve só o que mudou, atual e proposto", async () => {
    const r = await montar({
      empresa: { razaoSocial: ["Padaria Nova"], email: "a@a.test" },
    }).execute("f1");

    expect(r.ok && r.value).toEqual({
      clienteId: "c1",
      campos: [
        {
          chave: "empresa.razaoSocial",
          rotulo: "Razão social",
          atual: "Padaria Ltda",
          proposto: "Padaria Nova",
        },
      ],
      conflito: false,
    });
  });

  it("avisa o conflito quando o Cliente mudou desde a abertura", async () => {
    const r = await montar({ empresa: ATUAL.dados.empresa }, true).execute("f1");

    expect(r.ok && r.value.conflito).toBe(true);
  });

  it("recusa Ficha que não é de alteração", async () => {
    const fichas = new FichaRepositoryEmMemoria();
    fichas.fichas.set("f1", fichaDeAbertura({}));

    const r = await new ObterDiferencaDaAlteracao(sessaoDe(ADMIN), fichas, leitor()).execute("f1");

    expect(!r.ok && r.error).toBeInstanceOf(ConflictError);
  });

  it("recusa quem não vê Formulários", async () => {
    const r = await new ObterDiferencaDaAlteracao(
      sessaoDe(FUNCIONARIO_RECEPCAO),
      new FichaRepositoryEmMemoria(),
      leitor(),
    ).execute("f1");

    expect(!r.ok && r.error).toBeInstanceOf(ForbiddenError);
  });
});
