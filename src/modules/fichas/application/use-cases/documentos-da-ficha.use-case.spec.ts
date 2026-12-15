import { AnexarDocumentoDaFicha } from "@/modules/fichas/application/use-cases/anexar-documento-da-ficha.use-case";
import { ListarDocumentosDaFicha } from "@/modules/fichas/application/use-cases/listar-documentos-da-ficha.use-case";
import { RemoverDocumentoDaFicha } from "@/modules/fichas/application/use-cases/remover-documento-da-ficha.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err } from "@/shared/kernel/result";

import {
  ArquivoDaFichaStorageEmMemoria,
  arquivoDeTeste,
  DocumentoDaFichaRepositoryEmMemoria,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const SOCIOS = { socios: { socios: [{ id: "s-1", nome: "Maria" }] } };

function cenario(
  ator = LIDER_ADM,
  estado = "rascunho",
  passos: Record<string, Record<string, unknown>> = SOCIOS,
) {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(passos, estado));
  const documentos = new DocumentoDaFichaRepositoryEmMemoria();
  const arquivos = new ArquivoDaFichaStorageEmMemoria();
  const sessao = sessaoDe(ator);
  return {
    documentos,
    arquivos,
    anexar: new AnexarDocumentoDaFicha(sessao, fichas, documentos, arquivos),
    remover: new RemoverDocumentoDaFicha(sessao, fichas, documentos, arquivos),
    listar: new ListarDocumentosDaFicha(sessao, fichas, documentos),
  };
}

const rgDaMaria = (arquivo = arquivoDeTeste()) => ({
  fichaId: "ficha-1",
  categoria: "rg_e_cpf",
  socioRef: "s-1",
  arquivo,
});

describe("AnexarDocumentoDaFicha", () => {
  it("sobe o arquivo em fichas/<ficha>/<documento> e registra a versão 1", async () => {
    const { anexar, documentos, arquivos } = cenario();

    const resultado = await anexar.execute(rgDaMaria());

    expect(resultado.ok && resultado.value.versao).toBe(1);
    expect(arquivos.enviados).toHaveLength(1);
    expect(arquivos.enviados[0]).toMatch(/^ficha-1\/[0-9a-f-]{36}\.pdf$/);
    expect(documentos.documentos[0]).toMatchObject({
      categoria: "rg_e_cpf",
      socioRef: "s-1",
      versao: 1,
      nomeDoArquivo: "rg.pdf",
      tipoMime: "application/pdf",
    });
  });

  it("anexar de novo a mesma categoria do mesmo sócio é nova versão, e o anterior fica", async () => {
    const { anexar, documentos } = cenario();

    await anexar.execute(rgDaMaria());
    const segunda = await anexar.execute(rgDaMaria(arquivoDeTeste("rg-novo.pdf")));

    expect(segunda.ok && segunda.value.versao).toBe(2);
    expect(documentos.documentos.map((doc) => doc.versao)).toEqual([1, 2]);
  });

  it("recusa tipo fora da lista, arquivo vazio e acima de 10 MB sem subir nada", async () => {
    const { anexar, arquivos } = cenario();
    const recusas = [
      arquivoDeTeste("a.webp", "image/webp"),
      arquivoDeTeste("a.pdf", "application/pdf", 0),
      arquivoDeTeste("a.pdf", "application/pdf", 10 * 1024 * 1024 + 1),
    ];

    for (const arquivo of recusas) {
      const resultado = await anexar.execute(rgDaMaria(arquivo));
      expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    }
    expect(arquivos.enviados).toEqual([]);
  });

  it("recusa o arquivo que passa dos 50 MB da Ficha", async () => {
    const { anexar, documentos, arquivos } = cenario();
    for (let i = 0; i < 5; i++) {
      documentos.documentos.push({
        id: `d-${i}`,
        categoria: "outros",
        socioRef: null,
        rotulo: `Antigo ${i}`,
        versao: 1,
        nomeDoArquivo: "x.pdf",
        tipoMime: "application/pdf",
        tamanhoEmBytes: 10 * 1024 * 1024,
        enviadoEm: "2026-12-10T10:00:00Z",
      });
    }

    const resultado = await anexar.execute(rgDaMaria());

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(arquivos.enviados).toEqual([]);
  });

  it("exige o sócio nas categorias de sócio e o rótulo em Outros", async () => {
    const { anexar } = cenario();

    const semSocio = await anexar.execute({ ...rgDaMaria(), socioRef: " " });
    const semRotulo = await anexar.execute({
      fichaId: "ficha-1",
      categoria: "outros",
      arquivo: arquivoDeTeste(),
    });
    const categoriaInvalida = await anexar.execute({ ...rgDaMaria(), categoria: "senhas" });

    for (const resultado of [semSocio, semRotulo, categoriaInvalida]) {
      expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    }
  });

  it("o ADM não anexa o legal nem o contrato social da empresa nova; o Societário anexa", async () => {
    const adm = cenario(LIDER_ADM);
    const societario = cenario(FUNCIONARIO_SOCIETARIO);

    const alvara = await adm.anexar.execute({
      fichaId: "ficha-1",
      categoria: "alvara",
      arquivo: arquivoDeTeste(),
    });
    const contrato = await adm.anexar.execute({
      fichaId: "ficha-1",
      categoria: "contrato_social",
      arquivo: arquivoDeTeste(),
    });
    const doSocietario = await societario.anexar.execute({
      fichaId: "ficha-1",
      categoria: "alvara",
      arquivo: arquivoDeTeste(),
    });

    expect(!alvara.ok && alvara.error).toBeInstanceOf(ForbiddenError);
    expect(!contrato.ok && contrato.error).toBeInstanceOf(ForbiddenError);
    expect(doSocietario.ok).toBe(true);
  });

  it("quem não vê Ficha não anexa", async () => {
    const { anexar, arquivos } = cenario(FUNCIONARIO_RECEPCAO);

    const resultado = await anexar.execute(rgDaMaria());

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
    expect(arquivos.enviados).toEqual([]);
  });

  it("aceita anexar depois da conclusão, mas não em Formulário cancelado", async () => {
    const concluida = cenario(FUNCIONARIO_SOCIETARIO, "concluida");
    const cancelada = cenario(FUNCIONARIO_SOCIETARIO, "cancelada");

    const depois = await concluida.anexar.execute(rgDaMaria());
    const barrada = await cancelada.anexar.execute(rgDaMaria());

    expect(depois.ok).toBe(true);
    expect(!barrada.ok && barrada.error).toBeInstanceOf(ConflictError);
  });

  it("se o banco recusa o registro, apaga o arquivo que subiu", async () => {
    const { anexar, documentos, arquivos } = cenario();
    documentos.falhaAoRegistrar = new PersistenciaError("falhou");

    const resultado = await anexar.execute(rgDaMaria());

    expect(resultado.ok).toBe(false);
    expect(arquivos.removidos).toEqual(arquivos.enviados);
  });

  it("se o banco recusa o registro e o arquivo não sai do bucket, deixa rastro no log", async () => {
    const { anexar, documentos, arquivos } = cenario();
    documentos.falhaAoRegistrar = new PersistenciaError("falhou");
    arquivos.remover = async () => err(new PersistenciaError("storage fora"));
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const resultado = await anexar.execute(rgDaMaria());

    expect(resultado.ok).toBe(false);
    expect(log).toHaveBeenCalledWith("Arquivo da Ficha ficou sem registro:", expect.any(String));
    log.mockRestore();
  });

  it("Ficha inexistente", async () => {
    const { anexar } = cenario();

    const resultado = await anexar.execute({ ...rgDaMaria(), fichaId: "outra" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
  });
});

describe("RemoverDocumentoDaFicha", () => {
  it("remove o documento e o arquivo de uma Ficha ainda não confirmada", async () => {
    const { anexar, remover, documentos, arquivos } = cenario();
    const anexado = await anexar.execute(rgDaMaria());
    const id = anexado.ok ? anexado.value.id : "";

    const resultado = await remover.execute({ fichaId: "ficha-1", documentoId: id });

    expect(resultado.ok).toBe(true);
    expect(documentos.documentos).toEqual([]);
    expect(arquivos.removidos).toEqual(arquivos.enviados);
  });

  it.each(["confirmada", "concluida", "cancelada"])(
    "depois de %s o documento não se remove: só ganha nova versão",
    async (estado) => {
      const { anexar, remover, documentos } = cenario(FUNCIONARIO_SOCIETARIO);
      const anexado = await anexar.execute({
        fichaId: "ficha-1",
        categoria: "alvara",
        arquivo: arquivoDeTeste(),
      });
      const id = anexado.ok ? anexado.value.id : "";
      const apos = cenario(FUNCIONARIO_SOCIETARIO, estado);
      apos.documentos.documentos.push(...documentos.documentos);

      const resultado = await apos.remover.execute({ fichaId: "ficha-1", documentoId: id });

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ConflictError);
      expect(apos.documentos.documentos).toHaveLength(1);
    },
  );

  it("o ADM não remove o documento que só o Societário anexa", async () => {
    const { remover, documentos } = cenario(LIDER_ADM);
    documentos.documentos.push({
      id: "d-1",
      categoria: "alvara",
      socioRef: null,
      rotulo: null,
      versao: 1,
      nomeDoArquivo: "alvara.pdf",
      tipoMime: "application/pdf",
      tamanhoEmBytes: 100,
      enviadoEm: "2026-12-10T10:00:00Z",
    });

    const resultado = await remover.execute({ fichaId: "ficha-1", documentoId: "d-1" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
  });

  it("documento inexistente", async () => {
    const { remover } = cenario();

    const resultado = await remover.execute({ fichaId: "ficha-1", documentoId: "nao-existe" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
  });
});

describe("ListarDocumentosDaFicha", () => {
  it("devolve os documentos e as pendências por tipo, sem travar nada", async () => {
    const { anexar, listar } = cenario();
    await anexar.execute(rgDaMaria());

    const resultado = await listar.execute("ficha-1");

    expect(resultado.ok && resultado.value.documentos).toHaveLength(1);
    expect(resultado.ok && resultado.value.pendencias).toEqual([
      { categoria: "comprovante_de_residencia", socioRef: "s-1", socioNome: "Maria" },
    ]);
  });

  it("quem não vê Ficha não lista", async () => {
    const { listar } = cenario(FUNCIONARIO_RECEPCAO);

    const resultado = await listar.execute("ficha-1");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
  });
});
