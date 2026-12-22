import type { LeitorDoClientePort } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import { CriarFichaDeBaixa } from "@/modules/fichas/application/use-cases/criar-ficha-de-baixa.use-case";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { ok } from "@/shared/kernel/result";

import {
  ADMIN,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const ATUAL = {
  id: "c1",
  empresa: "Padaria Ltda",
  cnpj: "11222333000181",
  regime: "mei",
  dados: {},
};

const leitor = (achado: typeof ATUAL | null = ATUAL): LeitorDoClientePort => ({
  ler: async () => ok(achado),
});

function baixa(passos: Record<string, Record<string, unknown>>) {
  const construida = Ficha.builder()
    .restaurar({
      id: "f1",
      tipo: "baixa",
      estado: "rascunho",
      criadaPor: "u",
      clienteId: "c1",
      passos,
    })
    .build();
  if (!construida.ok) throw new Error(construida.error.message);
  return construida.value;
}

describe("CriarFichaDeBaixa", () => {
  it.each([ADMIN, LIDER_ADM])("abre a Ficha de baixa do Cliente para %#", async (ator) => {
    const fichas = new FichaRepositoryEmMemoria();

    const resultado = await new CriarFichaDeBaixa(sessaoDe(ator), fichas, leitor()).execute({
      clienteId: "c1",
    });

    expect(resultado.ok).toBe(true);
    expect(fichas.baixasCriadas).toEqual([{ fichaId: expect.any(String), clienteId: "c1" }]);
  });

  it("recusa quem a política não autoriza e o Cliente que não existe", async () => {
    const fichas = new FichaRepositoryEmMemoria();

    const sem = await new CriarFichaDeBaixa(
      sessaoDe(FUNCIONARIO_RECEPCAO),
      fichas,
      leitor(),
    ).execute({ clienteId: "c1" });
    const nada = await new CriarFichaDeBaixa(sessaoDe(ADMIN), fichas, leitor(null)).execute({
      clienteId: "x",
    });

    expect(!sem.ok && sem.error).toBeInstanceOf(ForbiddenError);
    expect(!nada.ok && nada.error).toBeInstanceOf(NotFoundError);
    expect(fichas.baixasCriadas).toEqual([]);
  });
});

describe("mínimos da Ficha de baixa", () => {
  it("envia só com a data de fim e o motivo", () => {
    expect(baixa({}).pendenciasParaEnviar()).toHaveLength(2);
    expect(
      baixa({ baixa: { dataDeFim: "2027-01-31", motivo: "Encerrou" } }).pendenciasParaEnviar(),
    ).toEqual([]);
  });

  it("a confirmação pede os mesmos mínimos", () => {
    expect(baixa({ baixa: { dataDeFim: "2027-01-31" } }).pendenciasParaConfirmar()).toHaveLength(1);
  });

  it("a Societária só conclui a baixa com o CNPJ do formulário", () => {
    const ficha = baixa({ empresa: { cnpj: "11222333000181" } });

    expect(ficha.conferirCnpjDeConclusao("11.222.333/0001-81").ok).toBe(true);
    const outro = ficha.conferirCnpjDeConclusao("45723174000110");
    expect(!outro.ok && outro.error).toBeInstanceOf(ValidationError);
  });
});
