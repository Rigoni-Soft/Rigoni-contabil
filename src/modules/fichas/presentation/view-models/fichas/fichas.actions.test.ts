import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import {
  anexarDocumentoAction,
  atribuirAtividadeAction,
  buscarAtividadesAction,
  buscarFichasAction,
  concluirFichaAction,
  gerirLinkAction,
  listarDelegaveisAction,
  listarDocumentosAction,
  obterLinkAction,
  removerAtividadeAction,
  removerDocumentoAction,
  transitarFichaAction,
} from "./fichas.actions";

const FICHA = "9f1c9c6e-9d1a-4c9a-8b1e-2e2a4a5b6c7d";
const DOCUMENTO = "1b4e28ba-2fa1-41d2-883f-0016d3cca427";

const executar = {
  listarDocumentos: jest.fn(),
  anexarDocumento: jest.fn(),
  removerDocumento: jest.fn(),
  buscarAtividade: jest.fn(),
  buscarFicha: jest.fn(),
  atribuirAtividade: jest.fn(),
  removerAtividade: jest.fn(),
  transitar: jest.fn(),
  concluir: jest.fn(),
  gerirLink: jest.fn(),
  obterLink: jest.fn(),
  listarDelegaveis: jest.fn(),
};

jest.mock("@/main/busca.factory", () => ({
  makeBuscarAtividade: async () => ({ execute: executar.buscarAtividade }),
  makeBuscarFicha: async () => ({ execute: executar.buscarFicha }),
}));

jest.mock("@/main/fichas.factory", () => ({
  makeTransitarFicha: async () => ({ execute: executar.transitar }),
  makeConcluirFicha: async () => ({ execute: executar.concluir }),
  makeGerirLinkDaFicha: async () => ({ execute: executar.gerirLink }),
  makeObterLinkDaFicha: async () => ({ execute: executar.obterLink }),
  makeListarDelegaveisDaFicha: async () => ({ execute: executar.listarDelegaveis }),
  makeListarDocumentosDaFicha: async () => ({ execute: executar.listarDocumentos }),
  makeAnexarDocumentoDaFicha: async () => ({ execute: executar.anexarDocumento }),
  makeRemoverDocumentoDaFicha: async () => ({ execute: executar.removerDocumento }),
  makeAtribuirAtividadeDaFicha: async () => ({ execute: executar.atribuirAtividade }),
  makeRemoverAtividadeDaFicha: async () => ({ execute: executar.removerAtividade }),
}));

beforeEach(() => Object.values(executar).forEach((mock) => mock.mockReset()));

const recusado = (resultado: { ok: boolean; error?: { code: string } }) =>
  !resultado.ok && resultado.error?.code;

describe("fichas.actions: documentos (integração)", () => {
  it("listar devolve os documentos do caso de uso e recusa fichaId inválido sem chamá-lo", async () => {
    const dados = { documentos: [], pendencias: [] };
    executar.listarDocumentos.mockResolvedValue(ok(dados));

    const lidos = await listarDocumentosAction({ fichaId: FICHA });
    const invalido = await listarDocumentosAction({ fichaId: "1" });

    expect(lidos).toEqual({ ok: true, data: dados });
    expect(executar.listarDocumentos).toHaveBeenCalledWith(FICHA);
    expect(recusado(invalido)).toBe("VALIDATION_ERROR");
    expect(executar.listarDocumentos).toHaveBeenCalledTimes(1);
  });

  it("anexar entrega o arquivo ao caso de uso e traduz a recusa", async () => {
    const arquivo = new File(["x"], "contrato.pdf", { type: "application/pdf" });
    executar.anexarDocumento.mockResolvedValue(ok({ id: DOCUMENTO, versao: 1 }));
    const formulario = new FormData();
    formulario.set("fichaId", FICHA);
    formulario.set("categoria", "contrato_social");
    formulario.set("arquivo", arquivo);

    const anexado = await anexarDocumentoAction(formulario);

    expect(anexado.ok).toBe(true);
    expect(executar.anexarDocumento).toHaveBeenCalledWith(
      expect.objectContaining({ fichaId: FICHA, categoria: "contrato_social", arquivo }),
    );

    executar.anexarDocumento.mockResolvedValue(err(new ForbiddenError("Sem permissão.")));
    expect(recusado(await anexarDocumentoAction(formulario))).toBe("FORBIDDEN");
  });

  it("anexar sem arquivo é VALIDATION_ERROR e não chama o caso de uso", async () => {
    const formulario = new FormData();
    formulario.set("fichaId", FICHA);
    formulario.set("categoria", "contrato_social");

    expect(recusado(await anexarDocumentoAction(formulario))).toBe("VALIDATION_ERROR");
    expect(executar.anexarDocumento).not.toHaveBeenCalled();
  });

  it("remover devolve ok sem dado e recusa id inválido", async () => {
    executar.removerDocumento.mockResolvedValue(ok(undefined));

    const removido = await removerDocumentoAction({ fichaId: FICHA, documentoId: DOCUMENTO });
    const invalido = await removerDocumentoAction({ fichaId: FICHA, documentoId: "x" });

    expect(removido).toEqual({ ok: true, data: null });
    expect(executar.removerDocumento).toHaveBeenCalledWith({
      fichaId: FICHA,
      documentoId: DOCUMENTO,
    });
    expect(recusado(invalido)).toBe("VALIDATION_ERROR");
  });

  it("remover traduz a recusa do caso de uso", async () => {
    executar.removerDocumento.mockResolvedValue(err(new ForbiddenError("Formulário enviado.")));

    const resultado = await removerDocumentoAction({ fichaId: FICHA, documentoId: DOCUMENTO });

    expect(recusado(resultado)).toBe("FORBIDDEN");
  });
});

describe("fichas.actions: atividades e busca (integração)", () => {
  it("buscar atividades e Fichas entregam o termo e recusam termo acima de 100 caracteres", async () => {
    executar.buscarAtividade.mockResolvedValue(ok([]));
    executar.buscarFicha.mockResolvedValue(ok([]));

    await buscarAtividadesAction({ termo: "padaria" });
    await buscarFichasAction({ termo: "Ana" });

    expect(executar.buscarAtividade).toHaveBeenCalledWith("padaria");
    expect(executar.buscarFicha).toHaveBeenCalledWith("Ana");
    expect(recusado(await buscarAtividadesAction({ termo: "a".repeat(101) }))).toBe(
      "VALIDATION_ERROR",
    );
    expect(recusado(await buscarFichasAction({}))).toBe("VALIDATION_ERROR");
    expect(executar.buscarAtividade).toHaveBeenCalledTimes(1);
    expect(executar.buscarFicha).toHaveBeenCalledTimes(1);
  });

  it("atribuir entrega CNAE e papel (principal ou secundária) ao caso de uso", async () => {
    executar.atribuirAtividade.mockResolvedValue(ok({ atividades: [] }));

    const resultado = await atribuirAtividadeAction({
      fichaId: FICHA,
      cnae: "4721102",
      principal: true,
    });

    expect(resultado.ok).toBe(true);
    expect(executar.atribuirAtividade).toHaveBeenCalledWith({
      fichaId: FICHA,
      cnae: "4721102",
      principal: true,
    });
  });

  it.each([
    ["CNAE com letras", { fichaId: FICHA, cnae: "47A1102", principal: false }],
    ["CNAE curto", { fichaId: FICHA, cnae: "4721", principal: false }],
    ["principal ausente", { fichaId: FICHA, cnae: "4721102" }],
    ["fichaId inválido", { fichaId: "x", cnae: "4721102", principal: true }],
  ])("atribuir recusa %s sem chamar o caso de uso", async (_caso, entrada) => {
    expect(recusado(await atribuirAtividadeAction(entrada))).toBe("VALIDATION_ERROR");
    expect(executar.atribuirAtividade).not.toHaveBeenCalled();
  });

  it("remover atividade entrega Ficha e CNAE e traduz a recusa", async () => {
    executar.removerAtividade.mockResolvedValue(ok({ atividades: [] }));

    const removida = await removerAtividadeAction({ fichaId: FICHA, cnae: "4721102" });

    expect(removida.ok).toBe(true);
    expect(executar.removerAtividade).toHaveBeenCalledWith({ fichaId: FICHA, cnae: "4721102" });

    executar.removerAtividade.mockResolvedValue(err(new ForbiddenError("Formulário enviado.")));
    expect(recusado(await removerAtividadeAction({ fichaId: FICHA, cnae: "4721102" }))).toBe(
      "FORBIDDEN",
    );
    expect(recusado(await removerAtividadeAction({ fichaId: FICHA, cnae: "1" }))).toBe(
      "VALIDATION_ERROR",
    );
  });
});

describe("fichas.actions: confirmação, conclusão e link (integração)", () => {
  it.each([
    ["transitar", transitarFichaAction, executar.transitar, { fichaId: FICHA, acao: "confirmar" }],
    ["concluir", concluirFichaAction, executar.concluir, { fichaId: FICHA, cnpj: "1" }],
    ["gerir o link", gerirLinkAction, executar.gerirLink, { fichaId: FICHA, acao: "gerar" }],
  ])(
    "%s entrega a entrada ao caso de uso e traduz a recusa",
    async (_nome, action, caso, entrada) => {
      caso.mockResolvedValue(err(new ForbiddenError("Não pode.")));

      expect(recusado(await action(entrada))).toBe("FORBIDDEN");
      expect(caso).toHaveBeenCalledWith(entrada);
    },
  );

  it.each([
    ["obter o link", obterLinkAction, executar.obterLink],
    ["listar os delegáveis", listarDelegaveisAction, executar.listarDelegaveis],
  ])("%s entrega só o id da Ficha", async (_nome, action, caso) => {
    caso.mockResolvedValue(ok(null));

    expect((await action({ fichaId: FICHA })).ok).toBe(true);
    expect(caso).toHaveBeenCalledWith(FICHA);
  });

  it.each([
    ["transitar", transitarFichaAction, executar.transitar],
    ["concluir", concluirFichaAction, executar.concluir],
    ["gerir o link", gerirLinkAction, executar.gerirLink],
    ["obter o link", obterLinkAction, executar.obterLink],
    ["listar os delegáveis", listarDelegaveisAction, executar.listarDelegaveis],
  ])("%s recusa fichaId inválido sem chamar o caso de uso", async (_nome, action, caso) => {
    expect(recusado(await action({ fichaId: "1" }))).toBe("VALIDATION_ERROR");
    expect(caso).not.toHaveBeenCalled();
  });
});
