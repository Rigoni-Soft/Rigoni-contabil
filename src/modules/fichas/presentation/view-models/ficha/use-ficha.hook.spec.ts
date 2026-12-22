import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  anexarDocumentoAction,
  consultarCepAction,
  criarFichaDeAberturaAction,
  enviarFichaAction,
  listarDocumentosAction,
  salvarPassoDaFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useFicha, type FichaDoAssistente } from "./use-ficha.hook";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  consultarCepAction: jest.fn(),
  criarFichaDeAberturaAction: jest.fn(),
  enviarFichaAction: jest.fn(),
  salvarPassoDaFichaAction: jest.fn(),
  listarDocumentosAction: jest.fn(),
  anexarDocumentoAction: jest.fn(),
  removerDocumentoAction: jest.fn(),
  buscarAtividadesAction: jest.fn(),
  atribuirAtividadeAction: jest.fn(),
  removerAtividadeAction: jest.fn(),
}));

const ACOES = {
  editar: true,
  enviar: true,
  confirmar: false,
  devolver: false,
  delegar: false,
  revogarDelegacao: false,
  verificar: false,
  concluir: false,
  gerenciarLink: false,
  cancelar: false,
  pedirCancelamento: false,
  anuirCancelamento: false,
  negarCancelamento: false,
};
const FICHA: FichaDoAssistente = {
  id: "f1",
  estado: "rascunho",
  passos: {},
  veValores: true,
  acoes: ACOES,
};
const ENVIADA: FichaDoAssistente = {
  ...FICHA,
  estado: "enviada",
  acoes: { ...ACOES, editar: false, enviar: false },
};
function montar(ficha = FICHA) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(() => useFicha(ficha), { wrapper });
}

function montarAtualizavel() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook((ficha: FichaDoAssistente) => useFicha(ficha), {
    wrapper,
    initialProps: FICHA,
  });
}

beforeEach(() => {
  refresh.mockReset();
  jest
    .mocked(salvarPassoDaFichaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { pendenciasParaEnviar: [] } });
  jest.mocked(enviarFichaAction).mockReset().mockResolvedValue({ ok: true, data: null });
  jest.mocked(consultarCepAction).mockReset();
  jest
    .mocked(listarDocumentosAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { documentos: [], pendencias: [] } });
  jest
    .mocked(criarFichaDeAberturaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { id: "nova-id" } });
});

describe("useFicha — Ficha ainda não gravada", () => {
  const SEM_FICHA = { ...FICHA, id: null };

  it("navegar entre passos sem digitar nada não cria Ficha nem grava passo", async () => {
    const { result } = montar(SEM_FICHA);

    await act(() => result.current.irPara("endereco"));
    await act(() => result.current.irPara("socios"));

    expect(criarFichaDeAberturaAction).not.toHaveBeenCalled();
    expect(salvarPassoDaFichaAction).not.toHaveBeenCalled();
    expect(result.current.passoAtual).toBe("socios");
  });

  it("o primeiro passo salvo cria a Ficha, grava o passo e põe o endereço dela na barra", async () => {
    const replaceState = jest.spyOn(window.history, "replaceState");
    const { result } = montar(SEM_FICHA);
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão Quente" }));

    await act(() => result.current.irPara("endereco"));

    expect(criarFichaDeAberturaAction).toHaveBeenCalledTimes(1);
    expect(salvarPassoDaFichaAction).toHaveBeenCalledWith(
      expect.objectContaining({ fichaId: "nova-id", passo: "empresa" }),
    );
    expect(replaceState).toHaveBeenCalledWith(null, "", "/admin/formularios/nova-id");
    expect(result.current.passoAtual).toBe("endereco");
    replaceState.mockRestore();
  });

  it("os passos seguintes reaproveitam o formulário criado", async () => {
    const { result } = montar(SEM_FICHA);
    act(() => result.current.mudar("empresa", { porte: "me" }));
    await act(() => result.current.irPara("endereco"));
    act(() => result.current.mudar("endereco", { cidade: "Santos" }));

    await act(() => result.current.irPara("imovel"));

    expect(criarFichaDeAberturaAction).toHaveBeenCalledTimes(1);
    expect(salvarPassoDaFichaAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ fichaId: "nova-id", passo: "endereco" }),
    );
  });

  it("falha ao criar a Ficha mantém o passo, diz o erro e não grava passo", async () => {
    jest.mocked(criarFichaDeAberturaAction).mockResolvedValue({
      ok: false,
      error: { code: "X", message: "Não foi possível criar." },
    });
    const { result } = montar(SEM_FICHA);
    act(() => result.current.mudar("empresa", { porte: "me" }));

    await act(() => result.current.irPara("endereco"));

    expect(result.current.passoAtual).toBe("empresa");
    expect(result.current.erro).toBe("Não foi possível criar.");
    expect(salvarPassoDaFichaAction).not.toHaveBeenCalled();
  });
});

describe("useFicha", () => {
  it("começa na Empresa, com o passo Valores só para quem pode vê-los", () => {
    const comValores = montar();
    const semValores = montar({ ...FICHA, veValores: false });

    expect(comValores.result.current.passoAtual).toBe("empresa");
    expect(comValores.result.current.trilha.map((p) => p.id)).toContain("valores");
    expect(semValores.result.current.trilha.map((p) => p.id)).not.toContain("valores");
  });

  it("trocar de passo salva o rascunho do passo alterado, sem botão Salvar", async () => {
    const { result } = montar();
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão Quente" }));

    await act(() => result.current.irPara("endereco"));

    expect(salvarPassoDaFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      passo: "empresa",
      dados: expect.objectContaining({ nomeFantasia: "Pão Quente" }),
    });
    expect(result.current.passoAtual).toBe("endereco");
  });

  it("trocar de passo sem alteração não chama o servidor", async () => {
    const { result } = montar();

    await act(() => result.current.irPara("endereco"));

    expect(salvarPassoDaFichaAction).not.toHaveBeenCalled();
    expect(result.current.passoAtual).toBe("endereco");
  });

  it("a validação não trava o Próximo: avança com o passo incompleto e mostra a pendência", async () => {
    const { result } = montar();

    await act(() => result.current.aoAvancar?.());

    expect(result.current.passoAtual).toBe("atividade");
    expect(result.current.pendencias.map((p) => p.passoId)).toContain("empresa");
  });

  it("falha ao salvar mantém o passo e diz o erro", async () => {
    jest.mocked(salvarPassoDaFichaAction).mockResolvedValue({
      ok: false,
      error: { code: "X", message: "Falhou ao gravar." },
    });
    const { result } = montar();
    act(() => result.current.mudar("empresa", { porte: "me" }));

    await act(() => result.current.irPara("endereco"));

    expect(result.current.passoAtual).toBe("empresa");
    expect(result.current.erro).toBe("Falhou ao gravar.");
  });

  it.each([
    ["erro inesperado", new Error("boom"), /Erro inesperado no servidor/],
    ["falha de rede", new TypeError("Failed to fetch"), /Sem conexão com o servidor/],
  ])(
    "rejeição da action (%s) diz a causa, mantém o passo e solta o botão",
    async (_, falha, texto) => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      jest.mocked(salvarPassoDaFichaAction).mockRejectedValue(falha);
      const { result } = montar();
      act(() => result.current.mudar("empresa", { porte: "me" }));

      await act(() => result.current.irPara("endereco"));

      expect(result.current.erro).toMatch(texto);
      expect(result.current.passoAtual).toBe("empresa");
      expect(result.current.salvando).toBe(false);
      expect(console.error).toHaveBeenCalled();
    },
  );

  it("campo obrigatório vazio só dá erro depois de sair dele", () => {
    const { result } = montar();

    expect(result.current.errosDaEmpresa).toEqual({});
    act(() => result.current.aoSairDoCampo("razaoSocial"));

    expect(result.current.errosDaEmpresa).toEqual({ razaoSocial: "Informe o nome da empresa." });
  });

  it("o CEP preenche logradouro, bairro, cidade e UF", async () => {
    jest.mocked(consultarCepAction).mockResolvedValue({
      ok: true,
      data: {
        cep: "01310100",
        logradouro: "Avenida Paulista",
        bairro: "Bela Vista",
        cidade: "São Paulo",
        uf: "SP",
      },
    });
    const { result } = montar();
    act(() => result.current.mudar("endereco", { cep: "01310-100" }));

    await act(() => result.current.buscarCep());

    expect(consultarCepAction).toHaveBeenCalledWith({ cep: "01310100" });
    expect(result.current.dados.endereco).toMatchObject({
      logradouro: "Avenida Paulista",
      uf: "SP",
    });
  });

  it("a falha do CEP avisa e deixa digitar à mão", async () => {
    jest.mocked(consultarCepAction).mockResolvedValue({
      ok: false,
      error: { code: "EXTERNAL_SERVICE_ERROR", message: "fora" },
    });
    const { result } = montar();
    act(() => result.current.mudar("endereco", { cep: "01310100" }));

    await act(() => result.current.buscarCep());
    act(() => result.current.mudar("endereco", { logradouro: "Rua A" }));

    expect(result.current.avisoDoCep).toContain("à mão");
    expect(result.current.dados.endereco.logradouro).toBe("Rua A");
  });

  it("CEP incompleto nem consulta; CEP inexistente diz que não foi encontrado", async () => {
    jest.mocked(consultarCepAction).mockResolvedValue({
      ok: false,
      error: { code: "NOT_FOUND", message: "x" },
    });
    const { result } = montar();
    act(() => result.current.mudar("endereco", { cep: "123" }));
    await act(() => result.current.buscarCep());
    expect(consultarCepAction).not.toHaveBeenCalled();

    act(() => result.current.mudar("endereco", { cep: "99999999" }));
    await act(() => result.current.buscarCep());

    expect(result.current.avisoDoCep).toBe("CEP não encontrado.");
  });

  it("enviar salva o que está pendente, envia e atualiza a tela", async () => {
    const { result } = montar();
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão Quente" }));

    await act(() => result.current.enviar());

    expect(salvarPassoDaFichaAction).toHaveBeenCalled();
    expect(enviarFichaAction).toHaveBeenCalledWith({ fichaId: "f1" });
    expect(result.current.enviada).toBe(true);
    expect(refresh).toHaveBeenCalled();
  });

  it("falha ao enviar não marca como enviada", async () => {
    jest.mocked(enviarFichaAction).mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Informe a data." },
    });
    const { result } = montar();

    await act(() => result.current.enviar());

    expect(result.current.enviada).toBe(false);
    expect(result.current.erro).toBe("Informe a data.");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("documento pendente aparece nas pendências da revisão, mas não trava o envio", async () => {
    jest.mocked(listarDocumentosAction).mockResolvedValue({
      ok: true,
      data: {
        documentos: [],
        pendencias: [{ categoria: "cartao_cnpj", socioRef: null, socioNome: null }],
      },
    });
    const { result } = montar();
    act(() =>
      result.current.mudar("empresa", {
        razaoSocial: ["A Ltda", "", ""],
        data: "2026-12-15",
        regime: "simples_nacional",
      }),
    );

    await waitFor(() =>
      expect(result.current.pendencias.map((p) => p.passoId)).toContain("documentos"),
    );
    expect(result.current.podeEnviar).toBe(true);
  });

  it("anexar documento de sócio grava antes os passos pendentes, para o sócio existir no servidor", async () => {
    jest
      .mocked(anexarDocumentoAction)
      .mockResolvedValue({ ok: true, data: { id: "d1", versao: 1 } });
    const { result } = montar();
    act(() =>
      result.current.mudar("socios", {
        socios: [
          {
            id: "s1",
            tipo: "pf",
            nome: "Carlos",
            identificacao: "",
            participacao: "",
            administrador: false,
          },
        ],
      }),
    );

    const arquivo = new File(["x"], "rg.pdf", { type: "application/pdf" });
    act(() => result.current.documentos.gruposDosSocios[0].linhas[0].aoEscolher(arquivo));

    await waitFor(() => expect(anexarDocumentoAction).toHaveBeenCalled());
    expect(salvarPassoDaFichaAction).toHaveBeenCalledWith(
      expect.objectContaining({ fichaId: "f1", passo: "socios" }),
    );
    expect(jest.mocked(salvarPassoDaFichaAction).mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(anexarDocumentoAction).mock.invocationCallOrder[0],
    );
  });

  it("os mínimos para enviar são nome, data e Regime", () => {
    const { result } = montar();
    expect(result.current.podeEnviar).toBe(false);

    act(() =>
      result.current.mudar("empresa", {
        razaoSocial: ["A Ltda", "", ""],
        data: "2026-12-15",
        regime: "simples_nacional",
      }),
    );

    expect(result.current.podeEnviar).toBe(true);
  });

  it("quem já não envia abre no passo Empresa, com os dados à vista", () => {
    expect(montar(ENVIADA).result.current.passoAtual).toBe("empresa");
    expect(montar(ENVIADA).result.current.enviadaAgora).toBe(false);
  });

  it("Ficha já enviada abre sem salvar nem pedir envio", async () => {
    const { result } = montar(ENVIADA);
    act(() => result.current.mudar("empresa", { porte: "me" }));

    await act(() => result.current.irPara("endereco"));

    expect(result.current.enviada).toBe(true);
    expect(salvarPassoDaFichaAction).not.toHaveBeenCalled();
  });
});

describe("useFicha: passos relidos do servidor", () => {
  const doProspect = {
    ...FICHA,
    passos: { endereco: { cidade: "Recife" }, empresa: { nomeFantasia: "Pão" } },
  };

  it("mostra o que foi gravado por fora, sem o campo antigo na memória", () => {
    const { result, rerender } = montarAtualizavel();

    rerender(doProspect);

    expect(result.current.dados.endereco.cidade).toBe("Recife");
    expect(result.current.dados.empresa.nomeFantasia).toBe("Pão");
  });

  it("mantém o passo que ainda não foi salvo", () => {
    const { result, rerender } = montarAtualizavel();
    act(() => result.current.mudar("endereco", { cidade: "Olinda" }));

    rerender(doProspect);

    expect(result.current.dados.endereco.cidade).toBe("Olinda");
    expect(result.current.dados.empresa.nomeFantasia).toBe("Pão");
  });
});
