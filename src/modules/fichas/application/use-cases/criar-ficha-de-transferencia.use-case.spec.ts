import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultorDeCnpjPort } from "@/modules/fichas/application/ports/out/consultor-de-cnpj.provider";
import { CriarFichaDeTransferencia } from "@/modules/fichas/application/use-cases/criar-ficha-de-transferencia.use-case";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok } from "@/shared/kernel/result";

import {
  ADMIN,
  CnpjEmUsoRepositoryEmMemoria,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const CNPJ = "11.222.333/0001-81";

const CONSULTA: ConsultaDeCnpjDto = {
  cnpj: "11222333000181",
  razaoSocial: "Padaria Boa LTDA",
  nomeFantasia: "Padaria Boa",
  porte: null,
  situacaoCadastral: "ATIVA",
  dataDeAbertura: null,
  telefone: null,
  email: null,
  endereco: {
    cep: "85800000",
    logradouro: "Rua A",
    numero: "1",
    complemento: "",
    bairro: "Centro",
    cidade: "Cascavel",
    uf: "PR",
  },
  atividadePrincipal: null,
  atividadesSecundarias: [],
  nomesDosSocios: [],
  inscricaoEstadual: null,
  consultadoEm: "2026-12-15T10:00:00Z",
};

function montar(ator = LIDER_ADM, consultor?: ConsultorDeCnpjPort) {
  const fichas = new FichaRepositoryEmMemoria();
  const cnpjs = new CnpjEmUsoRepositoryEmMemoria();
  const consultas: string[] = [];
  const consultorFalso: ConsultorDeCnpjPort = consultor ?? {
    consultar: async (cnpj) => {
      consultas.push(cnpj);
      return ok(CONSULTA);
    },
  };
  return {
    fichas,
    cnpjs,
    consultas,
    executar: (cnpj = CNPJ) =>
      new CriarFichaDeTransferencia(sessaoDe(ator), fichas, cnpjs, consultorFalso).execute({
        cnpj,
      }),
  };
}

describe("CriarFichaDeTransferencia", () => {
  it.each([ADMIN, LIDER_ADM])("cria a Ficha de transferência com o CNPJ para %#", async (ator) => {
    const { fichas, cnpjs, executar } = montar(ator);

    const resultado = await executar();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const criada = fichas.fichas.get(resultado.value.id);
    expect(criada?.tipo.valor).toBe("transferencia");
    expect(criada?.estado.valor).toBe("rascunho");
    expect(cnpjs.consultados).toEqual(["11222333000181"]);
    expect(fichas.dadosGravados[0]).toEqual({ cnpj: "11222333000181" });
  });

  it("aplica as sugestões da consulta à empresa e ao endereço sem perder o CNPJ", async () => {
    const { fichas, executar } = montar();

    await executar();

    expect(fichas.passosGravados.map((gravado) => gravado.passo)).toEqual([
      "empresa",
      "empresa",
      "endereco",
    ]);
    expect(fichas.dadosGravados[1]).toMatchObject({
      cnpj: "11222333000181",
      razaoSocial: ["Padaria Boa LTDA"],
      nomeFantasia: "Padaria Boa",
      consultaEm: "2026-12-15T10:00:00Z",
    });
    expect(fichas.dadosGravados[2]).toMatchObject({ cep: "85800000", uf: "PR" });
  });

  it("a consulta que falha não impede a Ficha", async () => {
    const { fichas, executar } = montar(LIDER_ADM, {
      consultar: async () => err(new ConsultaError("fora do ar")),
    });

    const resultado = await executar();

    expect(resultado.ok).toBe(true);
    expect(fichas.passosGravados).toHaveLength(1);
  });

  it.each([FUNCIONARIO_SOCIETARIO, FUNCIONARIO_RECEPCAO, null])(
    "recusa quem a política não autoriza (%#)",
    async (ator) => {
      const { fichas, executar } = montar(ator as typeof LIDER_ADM);

      const resultado = await executar();

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
      expect(fichas.fichas.size).toBe(0);
    },
  );

  it("recusa um CNPJ inválido sem consultar nada", async () => {
    const { cnpjs, executar } = montar();

    const resultado = await executar("11.111.111/1111-11");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(cnpjs.consultados).toEqual([]);
  });

  it.each([
    ["Cliente ativo", { tipo: "cliente", id: "c-1", ativo: true } as const, ["clienteId"]],
    [
      "Cliente inativo",
      { tipo: "cliente", id: "c-2", ativo: false } as const,
      ["clienteId", "clienteInativo"],
    ],
    ["Ficha em andamento", { tipo: "ficha", id: "f-9" } as const, ["fichaId"]],
  ])("barra a criação com %s e diz onde está", async (_nome, local, campos) => {
    const { fichas, cnpjs, executar } = montar();
    cnpjs.local = local;

    const resultado = await executar();

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(!resultado.ok && (resultado.error as ValidationError).fields).toEqual(
      Object.fromEntries(campos.map((campo) => [campo, [local.id]])),
    );
    expect(fichas.fichas.size).toBe(0);
  });

  it("repassa a falha de consultar onde o CNPJ está", async () => {
    const { fichas, cnpjs, executar } = montar();
    cnpjs.falha = new ConsultaError("indisponível");

    const resultado = await executar();

    expect(!resultado.ok && resultado.error).toBe(cnpjs.falha);
    expect(fichas.fichas.size).toBe(0);
  });
});
