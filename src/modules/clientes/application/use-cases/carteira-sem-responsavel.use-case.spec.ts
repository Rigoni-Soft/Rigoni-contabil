import type {
  CarteiraSemResponsavelQueryPort,
  NomesDeAtoresPort,
} from "@/modules/clientes/application/ports/out/carteira-sem-responsavel.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { TAMANHO_DA_PAGINA } from "@/shared/kernel/paginacao-por-cursor";
import { ok } from "@/shared/kernel/result";

import { CarteiraSemResponsavel } from "./carteira-sem-responsavel.use-case";

const LINHA = {
  clienteId: "c1",
  empresa: "Alfa",
  cnpj: "11444777000161",
  semResponsavelDesde: "2026-11-01T12:00:00.000Z",
  retiradoPorId: "u9",
};
const NUNCA_TEVE = {
  ...LINHA,
  clienteId: "c2",
  semResponsavelDesde: null,
  retiradoPorId: null,
};

function montar(ator: { papel: string; setor: string } | null, total = 2) {
  const chamadas: unknown[][] = [];
  const consultados: (readonly string[])[] = [];
  const sessao = {
    usuarioAtual: async () => (ator ? { id: "a", ...ator } : null),
  } as unknown as SessaoPort;
  const carteira: CarteiraSemResponsavelQueryPort = {
    contar: async (setor) => {
      chamadas.push(["contar", setor]);
      return ok(total);
    },
    listarPagina: async (...argumentos) => {
      chamadas.push(["listar", ...argumentos]);
      return ok([LINHA, NUNCA_TEVE]);
    },
    setoresDoCliente: async () => ok(["rh"]),
  };
  const nomes: NomesDeAtoresPort = {
    execute: async (ids) => {
      consultados.push(ids);
      return ok({ u9: "Bia Lima" });
    },
  };
  return { caso: new CarteiraSemResponsavel(sessao, carteira, nomes), chamadas, consultados };
}

const LIDER_RH = { papel: "lider_setor", setor: "rh" };
const ADMIN = { papel: "admin", setor: "administrativo" };

describe("CarteiraSemResponsavel", () => {
  it.each([LIDER_RH, ADMIN])("$papel conta os Clientes do Setor", async (ator) => {
    expect(await montar(ator).caso.contar("rh")).toEqual(ok(2));
  });

  it.each([
    ["Funcionário", { papel: "funcionario", setor: "rh" }],
    ["Líder de outro Setor", { papel: "lider_setor", setor: "contabil" }],
    ["sem sessão", null],
  ])("recusa %s sem consultar o banco", async (_quem, ator) => {
    const { caso, chamadas } = montar(ator);

    const resultados = [await caso.contar("rh"), await caso.listarPagina("rh", 1)];

    expect(resultados.map((r) => !r.ok && r.error.code)).toEqual(["FORBIDDEN", "FORBIDDEN"]);
    expect(chamadas).toEqual([]);
  });

  it("entrega a página com o nome de quem retirou, e vazios para quem nunca teve", async () => {
    const { caso, consultados } = montar(LIDER_RH);

    const resultado = await caso.listarPagina("rh", 1);

    expect(resultado.ok && resultado.value.linhas).toEqual([
      {
        clienteId: "c1",
        empresa: "Alfa",
        cnpj: "11444777000161",
        semResponsavelDesde: "2026-11-01T12:00:00.000Z",
        retiradoPor: "Bia Lima",
      },
      {
        clienteId: "c2",
        empresa: "Alfa",
        cnpj: "11444777000161",
        semResponsavelDesde: null,
        retiradoPor: null,
      },
    ]);
    expect(consultados).toEqual([["u9"]]);
  });

  it("pagina pelo tamanho de página do sistema e limita o número pedido ao que existe", async () => {
    const { caso, chamadas } = montar(LIDER_RH, TAMANHO_DA_PAGINA + 1);

    const resultado = await caso.listarPagina("rh", 99);

    expect(resultado.ok && [resultado.value.pagina, resultado.value.totalDePaginas]).toEqual([
      2, 2,
    ]);
    expect(chamadas).toContainEqual(["listar", "rh", 2, TAMANHO_DA_PAGINA]);
  });

  it("carteira vazia tem uma página e número inválido cai na primeira", async () => {
    const resultado = await montar(LIDER_RH, 0).caso.listarPagina("rh", Number.NaN);

    expect(resultado.ok && [resultado.value.pagina, resultado.value.totalDePaginas]).toEqual([
      1, 1,
    ]);
  });

  it("Setores sem Responsável de um Cliente são lidos por Líder e Admin, nunca por Funcionário", async () => {
    expect(await montar(ADMIN).caso.setoresDoCliente("c1")).toEqual(ok(["rh"]));

    const recusado = await montar({ papel: "funcionario", setor: "rh" }).caso.setoresDoCliente(
      "c1",
    );
    expect(!recusado.ok && recusado.error.code).toBe("FORBIDDEN");
  });
});
