import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import {
  anexarDocumentoAction,
  anexarDocumentoDoClienteAction,
  atribuirAtividadeAction,
  buscarAtividadesAction,
  buscarFichasAction,
  concluirFichaAction,
  criarFichaDeAlteracaoAction,
  criarFichaDeTransferenciaAction,
  gerirLinkAction,
  listarDelegaveisAction,
  listarDocumentosAction,
  listarDocumentosDoClienteAction,
  listarProvidenciasDaFichaAction,
  listarProvidenciasDoClienteAction,
  marcarProvidenciaDaFichaAction,
  marcarProvidenciaDoClienteAction,
  obterDiferencaDaAlteracaoAction,
  obterLinkAction,
  obterLinkDoDocumentoDoClienteAction,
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
  criarTransferencia: jest.fn(),
  criarAlteracao: jest.fn(),
  anexarDocumentoDoCliente: jest.fn(),
  listarDocumentosDoCliente: jest.fn(),
  linkDoDocumentoDoCliente: jest.fn(),
  diferencaDaAlteracao: jest.fn(),
  gerirLink: jest.fn(),
  obterLink: jest.fn(),
  listarDelegaveis: jest.fn(),
  listarProvidenciasDaFicha: jest.fn(),
  marcarProvidenciaDaFicha: jest.fn(),
  listarProvidenciasDoCliente: jest.fn(),
  marcarProvidenciaDoCliente: jest.fn(),
};

jest.mock("@/main/busca.factory", () => ({
  makeBuscarAtividade: async () => ({ execute: executar.buscarAtividade }),
  makeBuscarFicha: async () => ({ execute: executar.buscarFicha }),
}));

jest.mock("@/main/fichas.factory", () => ({
  makeTransitarFicha: async () => ({ execute: executar.transitar }),
  makeConcluirFicha: async () => ({ execute: executar.concluir }),
  makeCriarFichaDeTransferencia: async () => ({ execute: executar.criarTransferencia }),
  makeCriarFichaDeAlteracao: async () => ({ execute: executar.criarAlteracao }),
  makeAnexarDocumentoDoCliente: async () => ({ execute: executar.anexarDocumentoDoCliente }),
  makeListarDocumentosDoCliente: async () => ({ execute: executar.listarDocumentosDoCliente }),
  makeObterLinkDoDocumentoDoCliente: async () => ({ execute: executar.linkDoDocumentoDoCliente }),
  makeObterDiferencaDaAlteracao: async () => ({ execute: executar.diferencaDaAlteracao }),
  makeGerirLinkDaFicha: async () => ({ execute: executar.gerirLink }),
  makeObterLinkDaFicha: async () => ({ execute: executar.obterLink }),
  makeListarDelegaveisDaFicha: async () => ({ execute: executar.listarDelegaveis }),
  makeListarDocumentosDaFicha: async () => ({ execute: executar.listarDocumentos }),
  makeAnexarDocumentoDaFicha: async () => ({ execute: executar.anexarDocumento }),
  makeRemoverDocumentoDaFicha: async () => ({ execute: executar.removerDocumento }),
  makeAtribuirAtividadeDaFicha: async () => ({ execute: executar.atribuirAtividade }),
  makeRemoverAtividadeDaFicha: async () => ({ execute: executar.removerAtividade }),
  makeListarProvidenciasDaFicha: async () => ({ execute: executar.listarProvidenciasDaFicha }),
  makeMarcarProvidenciaDaFicha: async () => ({ execute: executar.marcarProvidenciaDaFicha }),
  makeListarProvidenciasDoCliente: async () => ({ execute: executar.listarProvidenciasDoCliente }),
  makeMarcarProvidenciaDoCliente: async () => ({ execute: executar.marcarProvidenciaDoCliente }),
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

describe("fichas.actions: documentos do Cliente (integração)", () => {
  it("anexa entregando o arquivo e a categoria, e exige o id do Cliente", async () => {
    executar.anexarDocumentoDoCliente.mockResolvedValue(ok({ id: DOCUMENTO, versao: 2 }));
    const arquivo = new File(["x"], "a.pdf", { type: "application/pdf" });
    const formulario = new FormData();
    formulario.set("clienteId", FICHA);
    formulario.set("categoria", "alvara");
    formulario.set("arquivo", arquivo);

    const anexado = await anexarDocumentoDoClienteAction(formulario);

    expect(anexado).toEqual({ ok: true, data: { id: DOCUMENTO, versao: 2 } });
    expect(executar.anexarDocumentoDoCliente).toHaveBeenCalledWith(
      expect.objectContaining({ clienteId: FICHA, categoria: "alvara" }),
    );
    const sem = new FormData();
    sem.set("categoria", "alvara");
    expect(recusado(await anexarDocumentoDoClienteAction(sem))).toBe("VALIDATION_ERROR");
  });

  it("lista e abre entregando só o id e traduz a recusa", async () => {
    executar.listarDocumentosDoCliente.mockResolvedValue(ok([]));
    executar.linkDoDocumentoDoCliente.mockResolvedValue(err(new ForbiddenError("Não pode.")));

    expect((await listarDocumentosDoClienteAction({ clienteId: FICHA })).ok).toBe(true);
    expect(executar.listarDocumentosDoCliente).toHaveBeenCalledWith(FICHA);
    expect(recusado(await obterLinkDoDocumentoDoClienteAction({ documentoId: DOCUMENTO }))).toBe(
      "FORBIDDEN",
    );
    expect(recusado(await listarDocumentosDoClienteAction({ clienteId: "1" }))).toBe(
      "VALIDATION_ERROR",
    );
  });
});

describe("fichas.actions: alteração (integração)", () => {
  it("abre a Ficha pelo id do Cliente e valida a entrada", async () => {
    executar.criarAlteracao.mockResolvedValue(ok({ id: FICHA }));

    const aberta = await criarFichaDeAlteracaoAction({ clienteId: DOCUMENTO });

    expect(aberta).toEqual({ ok: true, data: { id: FICHA } });
    expect(executar.criarAlteracao).toHaveBeenCalledWith({ clienteId: DOCUMENTO });
    expect(recusado(await criarFichaDeAlteracaoAction({ clienteId: "1" }))).toBe(
      "VALIDATION_ERROR",
    );
    expect(executar.criarAlteracao).toHaveBeenCalledTimes(1);
  });

  it("obtém a diferença entregando só o id da Ficha e traduz a recusa", async () => {
    executar.diferencaDaAlteracao.mockResolvedValue(err(new ForbiddenError("Não pode.")));

    expect(recusado(await obterDiferencaDaAlteracaoAction({ fichaId: FICHA }))).toBe("FORBIDDEN");
    expect(executar.diferencaDaAlteracao).toHaveBeenCalledWith(FICHA);
    expect(recusado(await obterDiferencaDaAlteracaoAction({ fichaId: "1" }))).toBe(
      "VALIDATION_ERROR",
    );
  });
});

describe("fichas.actions: transferência recebida (integração)", () => {
  it("entrega o CNPJ ao caso de uso e devolve o id da Ficha", async () => {
    executar.criarTransferencia.mockResolvedValue(ok({ id: FICHA }));

    const resultado = await criarFichaDeTransferenciaAction({ cnpj: "11.222.333/0001-81" });

    expect(resultado).toEqual({ ok: true, data: { id: FICHA } });
    expect(executar.criarTransferencia).toHaveBeenCalledWith({ cnpj: "11.222.333/0001-81" });
  });

  it("traduz a recusa e rejeita entrada fora do formato sem chamar o caso de uso", async () => {
    executar.criarTransferencia.mockResolvedValue(err(new ForbiddenError("Não pode.")));

    expect(recusado(await criarFichaDeTransferenciaAction({ cnpj: "1" }))).toBe("FORBIDDEN");
    expect(recusado(await criarFichaDeTransferenciaAction({ cnpj: "x".repeat(19) }))).toBe(
      "VALIDATION_ERROR",
    );
    expect(recusado(await criarFichaDeTransferenciaAction({}))).toBe("VALIDATION_ERROR");
    expect(executar.criarTransferencia).toHaveBeenCalledTimes(1);
  });
});

describe("fichas.actions: providências (integração)", () => {
  const marca = {
    chave: "codigo_no_sistema_contabil",
    estado: "feito",
    data: "2026-12-15",
    observacao: null,
    valor: "1234",
    setorDoAcesso: null,
  };

  it("lista as da Ficha e as do Cliente entregando só o id", async () => {
    executar.listarProvidenciasDaFicha.mockResolvedValue(
      ok({ providencias: [], pendentesParaConcluir: [] }),
    );
    executar.listarProvidenciasDoCliente.mockResolvedValue(ok([]));

    expect((await listarProvidenciasDaFichaAction({ fichaId: FICHA })).ok).toBe(true);
    expect((await listarProvidenciasDoClienteAction({ clienteId: FICHA })).ok).toBe(true);

    expect(executar.listarProvidenciasDaFicha).toHaveBeenCalledWith(FICHA);
    expect(executar.listarProvidenciasDoCliente).toHaveBeenCalledWith(FICHA);
  });

  it("marca na Ficha e no Cliente com a entrada validada", async () => {
    executar.marcarProvidenciaDaFicha.mockResolvedValue(ok(undefined));
    executar.marcarProvidenciaDoCliente.mockResolvedValue(ok(undefined));

    const naFicha = await marcarProvidenciaDaFichaAction({ fichaId: FICHA, ...marca });
    const noCliente = await marcarProvidenciaDoClienteAction({ clienteId: FICHA, ...marca });

    expect(naFicha).toEqual({ ok: true, data: null });
    expect(noCliente).toEqual({ ok: true, data: null });
    expect(executar.marcarProvidenciaDaFicha).toHaveBeenCalledWith({ fichaId: FICHA, ...marca });
    expect(executar.marcarProvidenciaDoCliente).toHaveBeenCalledWith({
      clienteId: FICHA,
      ...marca,
    });
  });

  it.each([
    ["estado fora da lista", { estado: "quase" }],
    ["data fora do formato", { data: "15/12/2026" }],
    ["observação longa demais", { observacao: "x".repeat(501) }],
    ["valor longo demais", { valor: "x".repeat(101) }],
  ])("recusa %s sem chamar o caso de uso", async (_nome, parcial) => {
    const resultado = await marcarProvidenciaDaFichaAction({
      fichaId: FICHA,
      ...marca,
      ...parcial,
    });

    expect(recusado(resultado)).toBe("VALIDATION_ERROR");
    expect(executar.marcarProvidenciaDaFicha).not.toHaveBeenCalled();
  });

  it("devolve a recusa de quem não é do Societário", async () => {
    executar.marcarProvidenciaDaFicha.mockResolvedValue(err(new ForbiddenError("não")));

    expect(recusado(await marcarProvidenciaDaFichaAction({ fichaId: FICHA, ...marca }))).toBe(
      "FORBIDDEN",
    );
  });
});
