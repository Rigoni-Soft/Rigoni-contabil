import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AuditoriaFeedFiltro } from "@/presentation/components/organisms/auditoria-feed-filtro.component";

import { buscarAtoresAction, listarRegistrosAction } from "./feed.actions";
import { useFeed } from "./use-feed.hook";

jest.mock("@/modules/auditoria/presentation/view-models/feed/feed.actions", () => ({
  listarRegistrosAction: jest.fn().mockResolvedValue({ ok: true, data: [] }),
  buscarAtoresAction: jest.fn(),
}));

const ANA = {
  id: "11111111-1111-1111-1111-111111111111",
  nome: "Ana Souza",
  setor: "contabil",
  papel: "funcionario",
};

function Wrapper() {
  const { register, campoDeAtor, errors, aoSubmeter, aoLimpar } = useFeed(
    [],
    [{ slug: "contabil", nome: "Contábil" }],
  );
  return (
    <AuditoriaFeedFiltro
      setores={[]}
      campoDeAtor={campoDeAtor}
      register={register}
      errors={errors}
      onSubmit={aoSubmeter}
      onLimpar={aoLimpar}
    />
  );
}

function renderComQueryClient() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <Wrapper />
    </QueryClientProvider>,
  );
}

describe("useFeed - linhas do feed", () => {
  it("rerender sem dado novo reaproveita as linhas, sem formatar tudo de novo", () => {
    const iniciais: never[] = [];
    const setores = [{ slug: "contabil", nome: "Contábil" }];
    const client = new QueryClient();
    const { result, rerender } = renderHook(() => useFeed(iniciais, setores), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    const linhas = result.current.registros;

    rerender();

    expect(result.current.registros).toBe(linhas);
  });
});

describe("useFeed - Limpar", () => {
  it("limpa de fato os campos de data e texto preenchidos, não só o estado do filtro", () => {
    renderComQueryClient();

    fireEvent.change(screen.getByLabelText("De"), { target: { value: "2026-09-01" } });
    fireEvent.change(screen.getByLabelText("Até"), { target: { value: "2026-09-22" } });
    fireEvent.change(screen.getByLabelText("Ação"), { target: { value: "usuario.criar" } });

    fireEvent.click(screen.getByRole("button", { name: "Limpar" }));

    expect((screen.getByLabelText("De") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Até") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Ação") as HTMLInputElement).value).toBe("");
  });
});

describe("useFeed - filtro de Ator por nome", () => {
  beforeEach(() => {
    (buscarAtoresAction as jest.Mock)
      .mockReset()
      .mockResolvedValue({ ok: true, data: { atores: [ANA], temMais: false } });
    (listarRegistrosAction as jest.Mock).mockClear();
  });

  it("abaixo de 3 caracteres não consulta e orienta a digitar mais", async () => {
    renderComQueryClient();

    await userEvent.setup().type(screen.getByLabelText("Ator"), "an");

    expect(await screen.findAllByText("Digite ao menos 3 letras.")).not.toHaveLength(0);
    expect(buscarAtoresAction).not.toHaveBeenCalled();
  });

  it("com 3 caracteres lista os usuários com Setor e Papel; escolher filtra o feed pelo id", async () => {
    const usuario = userEvent.setup();
    renderComQueryClient();

    await usuario.type(screen.getByLabelText("Ator"), "ana");
    const opcao = await screen.findByRole("option", { name: /Ana Souza/ });
    expect(opcao).toHaveTextContent("Contábil · Funcionário");
    await usuario.click(opcao);
    await usuario.click(screen.getByRole("button", { name: "Filtrar" }));

    expect(screen.getByLabelText("Ator")).toHaveValue("Ana Souza");
    await waitFor(() =>
      expect(listarRegistrosAction).toHaveBeenCalledWith(expect.objectContaining({ ator: ANA.id })),
    );
  });

  it("Limpar tira o ator escolhido", async () => {
    const usuario = userEvent.setup();
    renderComQueryClient();
    await usuario.type(screen.getByLabelText("Ator"), "ana");
    await usuario.click(await screen.findByRole("option", { name: /Ana Souza/ }));

    await usuario.click(screen.getByRole("button", { name: "Limpar" }));

    expect(screen.getByLabelText("Ator")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Remover ator" })).not.toBeInTheDocument();
  });

  it("sem resultado diz que nenhum usuário foi encontrado", async () => {
    (buscarAtoresAction as jest.Mock).mockResolvedValue({
      ok: true,
      data: { atores: [], temMais: false },
    });
    renderComQueryClient();

    await userEvent.setup().type(screen.getByLabelText("Ator"), "zzz");

    expect(await screen.findAllByText("Nenhum usuário encontrado.")).not.toHaveLength(0);
  });
});
