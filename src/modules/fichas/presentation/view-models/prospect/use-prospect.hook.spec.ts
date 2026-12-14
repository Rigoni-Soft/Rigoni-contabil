import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import {
  abrirLinkDoProspectAction,
  anexarPeloLinkAction,
  preencherPeloLinkAction,
} from "./prospect.actions";
import { useProspect, type FichaAbertaDoProspect } from "./use-prospect.hook";

jest.mock("./prospect.actions", () => ({
  abrirLinkDoProspectAction: jest.fn(),
  anexarPeloLinkAction: jest.fn(),
  buscarAtividadePeloLinkAction: jest.fn(),
  preencherPeloLinkAction: jest.fn(),
}));

const FICHA: FichaAbertaDoProspect = {
  situacao: "aberta",
  tipo: "abertura",
  aceitou: true,
  nome: "Joana",
  contato: "joana@exemplo.com",
  passos: {},
  documentos: [],
};

function montar(ficha: Partial<FichaAbertaDoProspect> = {}) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(() => useProspect("tok", { ...FICHA, ...ficha }), { wrapper });
}

beforeEach(() => {
  jest.mocked(preencherPeloLinkAction).mockReset().mockResolvedValue({ ok: true, data: null });
  jest.mocked(anexarPeloLinkAction).mockReset().mockResolvedValue({ ok: true, data: null });
  jest.mocked(abrirLinkDoProspectAction).mockReset().mockResolvedValue({ ok: true, data: FICHA });
});

describe("useProspect", () => {
  it("retoma na Empresa quando já se identificou, e na identificação quando não", () => {
    expect(montar().result.current.passo).toBe("empresa");
    expect(montar({ nome: "", contato: "" }).result.current.passo).toBe("identificacao");
  });

  it("o consentimento é registrado com a declaração", async () => {
    const { result } = montar({ aceitou: false });
    act(() => result.current.consentimento.aoDeclarar(true));

    await act(async () => result.current.consentimento.aoAceitar());

    expect(preencherPeloLinkAction).toHaveBeenCalledWith({
      token: "tok",
      acao: "aceitar",
      declaraAutorizacao: true,
    });
    expect(result.current.aceitou).toBe(true);
  });

  it("salva o rascunho ao trocar de passo, sem mandar o Regime", async () => {
    const { result } = montar();
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão" }));

    await act(() => result.current.irPara("endereco"));

    const enviado = jest.mocked(preencherPeloLinkAction).mock.calls[0]![0] as {
      passo: string;
      dados: Record<string, unknown>;
    };
    expect(enviado.passo).toBe("empresa");
    expect(enviado.dados.nomeFantasia).toBe("Pão");
    expect(enviado.dados).not.toHaveProperty("regime");
    expect(result.current.passo).toBe("endereco");
  });

  it("identificação pela metade não é mandada nem trava a navegação", async () => {
    const { result } = montar({ nome: "", contato: "" });
    act(() => result.current.mudarIdentificacao({ nome: "Joana" }));

    await act(() => result.current.irPara("empresa"));

    expect(preencherPeloLinkAction).not.toHaveBeenCalled();
    expect(result.current.passo).toBe("empresa");
    expect(result.current.podeEnviar).toBe(false);
  });

  it("recusa ao salvar mantém o passo e mostra o motivo", async () => {
    jest.mocked(preencherPeloLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Muitas tentativas seguidas." },
    });
    const { result } = montar();
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão" }));

    await act(() => result.current.irPara("endereco"));

    expect(result.current.passo).toBe("empresa");
    expect(result.current.erro).toBe("Muitas tentativas seguidas.");
  });

  it("link que deixou de valer no meio do caminho vira o aviso de indisponível", async () => {
    jest.mocked(preencherPeloLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "NOT_FOUND", message: "Este link não está mais disponível." },
    });
    jest
      .mocked(abrirLinkDoProspectAction)
      .mockResolvedValue({ ok: true, data: { situacao: "indisponivel" } });
    const { result } = montar();

    await act(async () => result.current.enviar());

    expect(result.current.situacao).toBe("indisponivel");
  });

  it("enviar mostra o recebido", async () => {
    const { result } = montar({ passos: { empresa: { razaoSocial: ["A"], data: "2026-12-15" } } });

    expect(result.current.podeEnviar).toBe(true);
    await act(async () => result.current.enviar());

    expect(preencherPeloLinkAction).toHaveBeenCalledWith({ token: "tok", acao: "enviar" });
    expect(result.current.situacao).toBe("recebida");
  });

  it("anexa o documento avulso com o token e atualiza a lista", async () => {
    const { result } = montar();
    act(() => result.current.avulso.aoMudarRotulo("Procuração"));

    await act(async () =>
      result.current.avulso.aoEscolher(new File(["x"], "p.pdf", { type: "application/pdf" })),
    );

    const formulario = jest.mocked(anexarPeloLinkAction).mock.calls[0]![0];
    expect(formulario.get("token")).toBe("tok");
    expect(formulario.get("categoria")).toBe("outros");
    expect(formulario.get("rotulo")).toBe("Procuração");
    expect(abrirLinkDoProspectAction).toHaveBeenCalled();
  });

  it("o que se digita durante o salvamento é salvo na troca seguinte", async () => {
    const { result } = montar();
    let liberar = () => {};
    jest.mocked(preencherPeloLinkAction).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          liberar = () => resolve({ ok: true, data: null });
        }),
    );
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão" }));

    let troca = Promise.resolve();
    act(() => {
      troca = result.current.irPara("endereco");
    });
    await act(async () => {});
    act(() => result.current.mudar("empresa", { nomeFantasia: "Pão Quente" }));
    await act(async () => {
      liberar();
      await troca;
    });
    await act(() => result.current.irPara("atividade"));

    expect(preencherPeloLinkAction).toHaveBeenCalledTimes(2);
  });

  it("o erro do anexo fica junto dos documentos, não no rodapé", async () => {
    const { result } = montar();

    await act(async () =>
      result.current.avulso.aoEscolher(new File(["x"], "p.exe", { type: "application/x-exe" })),
    );

    expect(result.current.erroDoAnexo).toBeDefined();
    expect(result.current.erro).toBeUndefined();
  });

  it("o obrigatório vazio avisa ao sair do campo", () => {
    const { result } = montar({ nome: "", contato: "" });
    expect(result.current.errosDaIdentificacao.nome).toBeUndefined();

    act(() => result.current.aoSairDoCampo("nome"));

    expect(result.current.errosDaIdentificacao.nome).toBe("Informe o seu nome.");
    expect(result.current.errosDaIdentificacao.contato).toBeUndefined();
  });

  it("na abertura, a empresa não tem documentos que ainda não existem", () => {
    expect(montar().result.current.documentosDaEmpresa).toEqual([]);
  });
});
