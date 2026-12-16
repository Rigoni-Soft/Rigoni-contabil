import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  ADMIN,
  DocumentoDaFichaRepositoryEmMemoria,
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  ProvidenciaRepositoryEmMemoria,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";
import { ListarProvidenciasDaFicha } from "./listar-providencias-da-ficha.use-case";
import { ListarProvidenciasDoCliente } from "./listar-providencias-do-cliente.use-case";
import {
  MarcarProvidenciaDaFicha,
  MarcarProvidenciaDoCliente,
} from "./marcar-providencia.use-case";

const marca = {
  chave: "codigo_no_sistema_contabil",
  estado: "feito",
  data: "2026-12-15",
  observacao: null,
  valor: "  4321 ",
  setorDoAcesso: null,
  responsavel: null,
};

function montar(ator = FUNCIONARIO_SOCIETARIO) {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, "confirmada"));
  const providencias = new ProvidenciaRepositoryEmMemoria();
  const documentos = new DocumentoDaFichaRepositoryEmMemoria();
  const sessao = sessaoDe(ator);
  return {
    fichas,
    providencias,
    documentos,
    listar: new ListarProvidenciasDaFicha(
      sessao,
      fichas,
      providencias,
      documentos,
      () => "2026-12-20",
    ),
    marcar: new MarcarProvidenciaDaFicha(sessao, fichas, providencias),
    listarDoCliente: new ListarProvidenciasDoCliente(sessao, providencias),
    marcarNoCliente: new MarcarProvidenciaDoCliente(sessao, providencias),
  };
}

describe("ListarProvidenciasDaFicha", () => {
  it("lista as do Regime da Ficha, com prazo, dias para vencer e o que trava", async () => {
    const { listar } = montar();

    const resultado = await listar.execute("ficha-1");

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const simples = resultado.value.providencias.find((item) => item.chave === "codigo_do_simples");
    expect(simples).toMatchObject({
      obrigatoria: true,
      estado: "a_fazer",
      prazo: "2027-01-14",
      diasParaVencer: 25,
      vencida: false,
    });
    expect(resultado.value.pendentesParaConcluir).toContain("Código do Simples Nacional");
    expect(resultado.value.providencias.map((item) => item.chave)).not.toContain(
      "procuracao_da_receita",
    );
  });

  it("o documento anexado cumpre a providência e tira da lista do que trava", async () => {
    const { listar, documentos } = montar();
    documentos.documentos.push({
      id: "d1",
      categoria: "contrato_de_prestacao",
      socioRef: null,
      rotulo: null,
      versao: 1,
      nomeDoArquivo: "c.pdf",
      tipoMime: "application/pdf",
      tamanhoEmBytes: 1,
      enviadoEm: "2026-12-15T10:00:00Z",
    });

    const resultado = await listar.execute("ficha-1");

    expect(resultado.ok && resultado.value.pendentesParaConcluir).not.toContain(
      "Contrato de prestação de serviços",
    );
  });

  it.each([ADMIN, LIDER_ADM, FUNCIONARIO_RECEPCAO])("recusa a leitura de %o", async (ator) => {
    const recusada = await montar(ator).listar.execute("ficha-1");

    expect(!recusada.ok && recusada.error).toBeInstanceOf(ForbiddenError);
  });

  it("recusa a Ficha inexistente", async () => {
    const ausente = await montar().listar.execute("outra");

    expect(!ausente.ok && ausente.error).toBeInstanceOf(NotFoundError);
  });
});

describe("MarcarProvidenciaDaFicha", () => {
  it("só o Societário marca, e grava a marca limpa", async () => {
    const { marcar, providencias } = montar();

    const resultado = await marcar.execute({ fichaId: "ficha-1", ...marca });

    expect(resultado.ok).toBe(true);
    expect(providencias.marcas).toEqual([{ alvo: "ficha-1", marca: { ...marca, valor: "4321" } }]);
  });

  it.each([ADMIN, LIDER_ADM, FUNCIONARIO_RECEPCAO])("recusa %o", async (ator) => {
    const { marcar, providencias } = montar(ator);

    const resultado = await marcar.execute({ fichaId: "ficha-1", ...marca });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
    expect(providencias.marcas).toEqual([]);
  });

  it.each([
    ["ainda não verificada", "confirmada"],
    ["já concluída", "concluida"],
  ])("recusa a marca na Ficha %s", async (_nome, estado) => {
    const { marcar, fichas, providencias } = montar();
    fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, estado, { verificada: false }));

    const resultado = await marcar.execute({ fichaId: "ficha-1", ...marca });

    expect(resultado.ok).toBe(false);
    expect(providencias.marcas).toEqual([]);
  });

  it("recusa providência que não está na cópia da Ficha", async () => {
    const { marcar } = montar();

    const resultado = await marcar.execute({ fichaId: "ficha-1", ...marca, chave: "inventada" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
  });

  it.each([
    ["valor numa providência sem valor", { chave: "bombeiros" }],
    ["estado desconhecido", { estado: "quase" }],
    ["Setor fora do acesso a portal", { setorDoAcesso: "rh" }],
  ])("recusa %s", async (_caso, parcial) => {
    const { marcar, providencias } = montar();

    const resultado = await marcar.execute({ fichaId: "ficha-1", ...marca, ...parcial });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(providencias.marcas).toEqual([]);
  });

  it("guarda protocolo, data e Setor no acesso a portal, nunca credencial", async () => {
    const { marcar, providencias } = montar();

    await marcar.execute({
      fichaId: "ficha-1",
      chave: "vinculo_com_a_prefeitura",
      estado: "feito",
      data: "2026-12-15",
      observacao: "feito pelo portal",
      valor: "PROT-9",
      setorDoAcesso: "simples_nacional",
      responsavel: null,
    });

    expect(Object.keys(providencias.marcas[0].marca).sort()).toEqual([
      "chave",
      "data",
      "estado",
      "observacao",
      "responsavel",
      "setorDoAcesso",
      "valor",
    ]);
  });
});

describe("providências do Cliente", () => {
  const postergada = {
    chave: "vinculo_com_a_prefeitura",
    nome: "Vínculo com a prefeitura",
    estado: "a_fazer",
    data: null,
    observacao: null,
    valor: null,
    tipoDeValor: "protocolo",
    documento: null,
    acessoAPortal: true,
    setorDoAcesso: null,
    responsavel: null,
    marcadoEm: null,
  };

  it("só o Societário lê e marca", async () => {
    const societario = montar();
    societario.providencias.doCliente.push(postergada);

    expect((await societario.listarDoCliente.execute("c1")).ok).toBe(true);
    const marcada = await societario.marcarNoCliente.execute({
      clienteId: "c1",
      ...marca,
      chave: postergada.chave,
      valor: "PROT-1",
      setorDoAcesso: "simples_nacional",
      responsavel: null,
    });
    expect(marcada.ok).toBe(true);

    const adm = montar(LIDER_ADM);
    adm.providencias.doCliente.push(postergada);
    const semLeitura = await adm.listarDoCliente.execute("c1");
    expect(!semLeitura.ok && semLeitura.error).toBeInstanceOf(ForbiddenError);
    const recusada = await adm.marcarNoCliente.execute({
      clienteId: "c1",
      ...marca,
      chave: postergada.chave,
    });
    expect(!recusada.ok && recusada.error).toBeInstanceOf(ForbiddenError);
  });

  it("valida a marca contra o que a providência do Cliente guarda", async () => {
    const { providencias, marcarNoCliente } = montar();
    providencias.doCliente.push({ ...postergada, tipoDeValor: null, acessoAPortal: false });

    const resultado = await marcarNoCliente.execute({
      clienteId: "c1",
      ...marca,
      chave: postergada.chave,
    });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
  });

  it("recusa providência que o Cliente não tem", async () => {
    const resultado = await montar().marcarNoCliente.execute({
      clienteId: "c1",
      ...marca,
      chave: "nao_existe",
    });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
  });
});
