import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type {
  DocumentoDoClienteRepository,
  NovoDocumentoDoCliente,
} from "@/modules/fichas/application/ports/out/documento-do-cliente.repository";
import {
  AnexarDocumentoDoCliente,
  ListarDocumentosDoCliente,
  ObterLinkDoDocumentoDoCliente,
} from "@/modules/fichas/application/use-cases/documentos-do-cliente.use-case";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { ok } from "@/shared/kernel/result";

import {
  ADMIN,
  arquivoDeTeste,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const CLIENTE = "9f1c9c6e-9d1a-4c9a-8b1e-2e2a4a5b6c7d";

function montar(ator: Parameters<typeof sessaoDe>[0]) {
  const registrados: NovoDocumentoDoCliente[] = [];
  const enviados: string[] = [];
  const documentos: DocumentoDoClienteRepository = {
    listar: async () => ok([]),
    registrar: async (documento) => {
      registrados.push(documento);
      return ok({ versao: 2 });
    },
    proximoNumeroDeAlteracao: async () => ok(1),
    caminhoDe: async (id) => ok(id === "d1" ? `${CLIENTE}/d1.pdf` : null),
  };
  const arquivos: ArquivoDaFichaStorage = {
    enviar: async (caminho) => {
      enviados.push(caminho);
      return ok(undefined);
    },
    remover: async () => ok(undefined),
    removerTodosDaFicha: async () => ok(undefined),
    link: async (caminho) => ok(`https://x/${caminho}`),
  };
  return {
    registrados,
    enviados,
    documentos,
    arquivos,
    anexar: new AnexarDocumentoDoCliente(sessaoDe(ator), documentos, arquivos),
  };
}

const entrada = (categoria: string, extra: object = {}) => ({
  clienteId: CLIENTE,
  categoria,
  arquivo: arquivoDeTeste(),
  ...extra,
});

describe("AnexarDocumentoDoCliente", () => {
  it("o Societário anexa qualquer categoria e a nova versão não apaga a anterior", async () => {
    const { anexar, registrados, enviados } = montar(FUNCIONARIO_SOCIETARIO);

    const resultado = await anexar.execute(entrada("alvara"));

    expect(resultado.ok && resultado.value.versao).toBe(2);
    expect(registrados[0]).toMatchObject({ clienteId: CLIENTE, categoria: "alvara" });
    expect(enviados[0]).toMatch(new RegExp(`^${CLIENTE}/[0-9a-f-]{36}\\.pdf$`));
  });

  it.each([ADMIN, LIDER_ADM])("%# só anexa o primeiro grupo", async (ator) => {
    const { anexar } = montar(ator);

    const permitido = await anexar.execute(entrada("outros", { rotulo: "Foto" }));
    const recusado = await anexar.execute(entrada("alvara"));

    expect(permitido.ok).toBe(true);
    expect(!recusado.ok && recusado.error).toBeInstanceOf(ForbiddenError);
  });

  it("a alteração contratual vai para a pasta própria e leva número e data sugeridos", async () => {
    const { anexar, registrados, enviados } = montar(FUNCIONARIO_SOCIETARIO);

    await anexar.execute(
      entrada("alteracoes_contratuais", { numeroDaAlteracao: 3, dataDaAlteracao: "2026-12-01" }),
    );

    expect(enviados[0]).toContain(`${CLIENTE}/alteracoes-contratuais/`);
    expect(registrados[0]).toMatchObject({ numeroDaAlteracao: 3, dataDaAlteracao: "2026-12-01" });
  });

  it("recusa alteração contratual com data futura antes de subir o arquivo", async () => {
    const { documentos, arquivos, enviados } = montar(FUNCIONARIO_SOCIETARIO);
    const anexar = new AnexarDocumentoDoCliente(
      sessaoDe(FUNCIONARIO_SOCIETARIO),
      documentos,
      arquivos,
      () => "2026-12-16",
    );

    const resultado = await anexar.execute(
      entrada("alteracoes_contratuais", { numeroDaAlteracao: 3, dataDaAlteracao: "2026-12-17" }),
    );

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(enviados).toEqual([]);
  });

  it("recusa categoria inválida, arquivo de tipo errado e quem não vê Formulários", async () => {
    const { anexar } = montar(FUNCIONARIO_SOCIETARIO);

    const categoria = await anexar.execute(entrada("senhas"));
    const tipo = await anexar.execute({
      ...entrada("alvara"),
      arquivo: arquivoDeTeste("a.exe", "application/x-msdownload"),
    });
    const sem = await montar(FUNCIONARIO_RECEPCAO).anexar.execute(entrada("alvara"));

    expect(!categoria.ok && categoria.error).toBeInstanceOf(ValidationError);
    expect(!tipo.ok && tipo.error).toBeInstanceOf(ValidationError);
    expect(!sem.ok && sem.error).toBeInstanceOf(ForbiddenError);
  });
});

describe("ListarDocumentosDoCliente e ObterLinkDoDocumentoDoCliente", () => {
  it("listam e abrem só com sessão", async () => {
    const { documentos, arquivos } = montar(ADMIN);

    const listar = new ListarDocumentosDoCliente(sessaoDe(ADMIN), documentos);
    const abrir = new ObterLinkDoDocumentoDoCliente(sessaoDe(ADMIN), documentos, arquivos);
    const semSessao = new ObterLinkDoDocumentoDoCliente(sessaoDe(null), documentos, arquivos);

    expect((await listar.execute(CLIENTE)).ok).toBe(true);
    const aberto = await abrir.execute("d1");
    expect(aberto.ok && aberto.value.url).toBe(`https://x/${CLIENTE}/d1.pdf`);
    const faltando = await abrir.execute("outro");
    expect(!faltando.ok && faltando.error).toBeInstanceOf(NotFoundError);
    const negado = await semSessao.execute("d1");
    expect(!negado.ok && negado.error).toBeInstanceOf(ForbiddenError);
    expect(
      (await new ListarDocumentosDoCliente(sessaoDe(null), documentos).execute(CLIENTE)).ok,
    ).toBe(false);
  });
});
