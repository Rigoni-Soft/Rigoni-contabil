import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { listarPessoasAction } from "./listar-pessoas.actions";
import { PessoasListaContainer } from "./pessoas-lista.container";

jest.mock("./listar-pessoas.actions", () => ({ listarPessoasAction: jest.fn() }));

const ANA = {
  id: "u1",
  nome: "Ana",
  email: "ana@x.local",
  papel: "funcionario",
  setor: "rh",
  precisaTrocarSenha: false,
  desativado: false,
  desativacaoPendente: false,
  avatarAtualizadoEm: null,
  acoes: [],
};

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <PessoasListaContainer iniciais={[ANA]} rotulosDeSetor={{ rh: "RH" }} />
    </QueryClientProvider>,
  );
}

describe("usePessoasLista", () => {
  beforeEach(() => {
    jest.mocked(listarPessoasAction).mockReset().mockResolvedValue({ ok: true, data: [] });
  });

  it("filtra pelo Setor, pela situação e pelo nome digitado", async () => {
    montar();
    expect(screen.getByText("Ana")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Setor"), "rh");
    await userEvent.selectOptions(screen.getByLabelText("Situação"), "ativo");
    await userEvent.type(screen.getByLabelText("Buscar por nome"), "bia");

    await waitFor(() =>
      expect(listarPessoasAction).toHaveBeenLastCalledWith({
        setor: "rh",
        situacao: "ativo",
        termo: "bia",
      }),
    );
    expect(await screen.findByText("Nenhuma pessoa encontrada.")).toBeInTheDocument();
  });

  it("recusa da consulta vira erro na tela", async () => {
    jest
      .mocked(listarPessoasAction)
      .mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "Sem acesso." } });
    montar();

    await userEvent.selectOptions(screen.getByLabelText("Situação"), "ativo");

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar");
  });
});
