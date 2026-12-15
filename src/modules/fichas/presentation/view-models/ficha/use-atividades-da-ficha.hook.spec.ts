import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  atribuirAtividadeAction,
  buscarAtividadesAction,
  removerAtividadeAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useAtividadesDaFicha } from "./use-atividades-da-ficha.hook";

jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  atribuirAtividadeAction: jest.fn(),
  buscarAtividadesAction: jest.fn(),
  removerAtividadeAction: jest.fn(),
}));

const PADARIA = {
  cnae: "4721102",
  descricao: "Padaria e confeitaria",
  regimePossivel: "simples_nacional",
  anexos: ["I"],
  elegivelFatorR: false,
  principal: true,
};
const CONSULTORIA = {
  cnae: "7020400",
  descricao: "Consultoria em gestão empresarial",
  regimePossivel: "simples_nacional",
  anexos: ["III", "V"],
  elegivelFatorR: true,
  principal: false,
};

const garantirFicha = jest.fn();

function montar(passos = {}) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(() => useAtividadesDaFicha({ passos, garantirFicha }), { wrapper });
}

beforeEach(() => {
  garantirFicha.mockReset().mockResolvedValue("f1");
  jest.mocked(buscarAtividadesAction).mockReset().mockResolvedValue({ ok: true, data: [] });
  jest.mocked(atribuirAtividadeAction).mockReset();
  jest.mocked(removerAtividadeAction).mockReset();
});

describe("useAtividadesDaFicha", () => {
  it("começa pelas atividades já gravadas no passo, com o CNAE formatado", () => {
    const { result } = montar({ atividade: { atividades: [PADARIA, CONSULTORIA] } });

    expect(result.current.escolhidas).toEqual([
      {
        cnae: "4721102",
        cnaeFormatado: "4721-1/02",
        descricao: "Padaria e confeitaria",
        regime: "Simples Nacional",
        anexos: ["I"],
        fatorR: false,
        principal: true,
      },
      expect.objectContaining({ cnae: "7020400", fatorR: true, principal: false }),
    ]);
  });

  it("busca depois de três caracteres e mostra regime, anexos e Fator R do resultado", async () => {
    jest.mocked(buscarAtividadesAction).mockResolvedValue({
      ok: true,
      data: [
        {
          tipo: "atividade",
          temMais: false,
          itens: [
            {
              id: "7020400",
              titulo: "Consultoria em gestão empresarial",
              subtitulo: "7020-4/00",
              dados: { regime: "simples_nacional", anexos: "III,V", fatorR: "true" },
            },
          ],
        },
      ],
    });
    const { result } = montar();

    act(() => result.current.aoMudarTermo("consultoria"));

    await waitFor(() => expect(result.current.resultados).toHaveLength(1));
    expect(buscarAtividadesAction).toHaveBeenCalledWith({ termo: "consultoria" });
    expect(result.current.resultados[0]).toEqual({
      cnae: "7020400",
      cnaeFormatado: "7020-4/00",
      descricao: "Consultoria em gestão empresarial",
      regime: "Simples Nacional",
      anexos: ["III", "V"],
      fatorR: true,
    });
  });

  it("termo curto não consulta", () => {
    const { result } = montar();

    act(() => result.current.aoMudarTermo("ab"));

    expect(buscarAtividadesAction).not.toHaveBeenCalled();
    expect(result.current.resultados).toEqual([]);
  });

  it("fechar a busca limpa o termo e some com os resultados, sem tocar nas escolhidas", () => {
    const { result } = montar();

    act(() => result.current.aoMudarTermo("padaria"));
    act(() => result.current.aoFecharBusca());

    expect(result.current.termo).toBe("");
    expect(result.current.resultados).toEqual([]);
  });

  it("definir a principal grava na Ficha e passa a valer a lista devolvida pelo servidor", async () => {
    jest
      .mocked(atribuirAtividadeAction)
      .mockResolvedValue({ ok: true, data: { atividades: [PADARIA, CONSULTORIA] } });
    const { result } = montar();

    await act(async () => result.current.aoDefinirPrincipal("4721102"));

    expect(atribuirAtividadeAction).toHaveBeenCalledWith({
      fichaId: "f1",
      cnae: "4721102",
      principal: true,
    });
    expect(result.current.escolhidas.map((a) => [a.cnae, a.principal])).toEqual([
      ["4721102", true],
      ["7020400", false],
    ]);
  });

  it("adicionar secundária grava com principal falso", async () => {
    jest
      .mocked(atribuirAtividadeAction)
      .mockResolvedValue({ ok: true, data: { atividades: [PADARIA, CONSULTORIA] } });
    const { result } = montar();

    await act(async () => result.current.aoAdicionarSecundaria("7020400"));

    expect(atribuirAtividadeAction).toHaveBeenCalledWith({
      fichaId: "f1",
      cnae: "7020400",
      principal: false,
    });
  });

  it("remover grava na Ficha e tira a atividade da lista", async () => {
    jest
      .mocked(removerAtividadeAction)
      .mockResolvedValue({ ok: true, data: { atividades: [PADARIA] } });
    const { result } = montar({ atividade: { atividades: [PADARIA, CONSULTORIA] } });

    await act(async () => result.current.aoRemover("7020400"));

    expect(removerAtividadeAction).toHaveBeenCalledWith({ fichaId: "f1", cnae: "7020400" });
    expect(result.current.escolhidas.map((a) => a.cnae)).toEqual(["4721102"]);
  });

  it("falha do servidor mantém a lista e diz o erro", async () => {
    jest.mocked(atribuirAtividadeAction).mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Você não preenche formulário." },
    });
    const { result } = montar({ atividade: { atividades: [PADARIA] } });

    await act(async () => result.current.aoAdicionarSecundaria("7020400"));

    expect(result.current.erro).toBe("Você não preenche formulário.");
    expect(result.current.escolhidas).toHaveLength(1);
    expect(result.current.ocupado).toBe(false);
  });

  it("sem conseguir criar a Ficha, não chama o servidor", async () => {
    garantirFicha.mockResolvedValue(null);
    const { result } = montar();

    await act(async () => result.current.aoDefinirPrincipal("4721102"));

    expect(atribuirAtividadeAction).not.toHaveBeenCalled();
  });
});
