import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { CadastroOperacionalClienteDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";

import { cadastroOperacionalDeTeste } from "../../../../../../test-support/cadastro-de-teste";
import { BuscarClienteContainer } from "./buscar-cliente.container";

const routerRefresh = jest.fn();
const routerPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush, refresh: routerRefresh }),
}));

const buscarClientesActionMock = jest.fn();
const carregarCadastroOperacionalActionMock = jest.fn();

jest.mock("./buscar-cliente.actions", () => ({
  buscarClientesAction: (input: unknown) => buscarClientesActionMock(input),
  carregarCadastroOperacionalAction: (id: string) => carregarCadastroOperacionalActionMock(id),
}));

const editarExecuteMock = jest.fn();
jest.mock("@/main/clientes.factory", () => ({
  makeEditarCadastroOperacionalCliente: () => ({ execute: editarExecuteMock }),
}));

const CADASTRO: CadastroOperacionalClienteDto = cadastroOperacionalDeTeste();

function renderComQueryClient(papel = "funcionario", setor = "simples_nacional") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BuscarClienteContainer papel={papel} setor={setor} setorEhRecepcao={false} />
    </QueryClientProvider>,
  );
}

describe("BuscarClienteContainer", () => {
  beforeEach(() => {
    buscarClientesActionMock.mockReset();
    carregarCadastroOperacionalActionMock.mockReset();
    editarExecuteMock.mockReset();
    routerRefresh.mockReset();
    routerPush.mockReset();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("digitar menos de 3 caracteres não chama a action", async () => {
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pã");
    act(() => jest.advanceTimersByTime(500));

    expect(buscarClientesActionMock).not.toHaveBeenCalled();
  });

  it("marcar 'Só inativos' refaz a busca pedindo os inativos", async () => {
    buscarClientesActionMock.mockResolvedValue({ ok: true, data: [] });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await usuario.click(screen.getByRole("checkbox", { name: "Só inativos" }));
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(buscarClientesActionMock).toHaveBeenLastCalledWith({
      termo: "Pão",
      apenasSnMei: false,
      inativos: true,
    });
  });

  it("digitar 3+ caracteres chama buscarClientesAction após o debounce", async () => {
    buscarClientesActionMock.mockResolvedValue({ ok: true, data: [] });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(buscarClientesActionMock).toHaveBeenCalledWith({
      termo: "Pão",
      apenasSnMei: false,
      inativos: false,
    });
  });

  it("com apenasSnMei=true (busca do dashboard do SN), repassa a flag pra action", async () => {
    buscarClientesActionMock.mockResolvedValue({ ok: true, data: [] });
    const usuario = userEvent.setup({ delay: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <BuscarClienteContainer
          papel="funcionario"
          setor="simples_nacional"
          setorEhRecepcao={false}
          apenasSnMei
        />
      </QueryClientProvider>,
    );

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(buscarClientesActionMock).toHaveBeenCalledWith({
      termo: "Pão",
      apenasSnMei: true,
      inativos: false,
    });
  });

  it("mostra 'Buscando…' enquanto a query está em andamento", async () => {
    let resolver: (value: { ok: true; data: [] }) => void = () => {};
    buscarClientesActionMock.mockReturnValue(
      new Promise((resolve) => {
        resolver = resolve;
      }),
    );
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.getAllByText("Buscando…").length).toBeGreaterThan(0);

    await act(async () => {
      resolver({ ok: true, data: [] });
    });

    await waitFor(() => {
      expect(screen.queryAllByText("Buscando…")).toHaveLength(0);
    });
  });

  it("buscar o mesmo termo de novo usa o cache do React Query e não duplica a chamada", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();
    const input = screen.getByLabelText(/empresa ou cnpj/i);

    await usuario.type(input, "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(buscarClientesActionMock).toHaveBeenCalledTimes(1);

    await usuario.clear(input);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.type(input, "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(buscarClientesActionMock).toHaveBeenCalledTimes(1);
  });

  it("quando a action falha, as sugestões ficam vazias e a tela não quebra", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    buscarClientesActionMock.mockResolvedValue({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "falhou" },
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(
      await screen.findByText(/Não foi possível buscar os clientes\. Erro inesperado no servidor/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nenhum cliente encontrado.")).not.toBeInTheDocument();
    expect(registro).toHaveBeenCalledWith(new Error("falhou"));
    registro.mockRestore();
  });

  async function buscar(termo: string) {
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();
    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), termo);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    return usuario;
  }

  it("sem conexão, a busca avisa a causa em vez de ficar parada", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    buscarClientesActionMock.mockRejectedValue(new TypeError("fetch failed"));
    onlineManager.setOnline(false);
    try {
      await buscar("Pão");

      expect(await screen.findByText(/Sem conexão com o servidor/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
    } finally {
      onlineManager.setOnline(true);
      registro.mockRestore();
    }
  });

  it("o resultado vazio some ao mudar o termo, e um espaço no fim não o esconde", async () => {
    buscarClientesActionMock.mockResolvedValue({ ok: true, data: [] });
    const usuario = await buscar("Pão");
    expect(await screen.findAllByText("Nenhum cliente encontrado.")).not.toHaveLength(0);

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), " ");
    expect(screen.queryAllByText("Nenhum cliente encontrado.")).not.toHaveLength(0);

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "x");
    expect(screen.queryAllByText("Nenhum cliente encontrado.")).toHaveLength(0);
  });

  it("sem resultado, avisa que nenhum cliente foi encontrado", async () => {
    buscarClientesActionMock.mockResolvedValue({ ok: true, data: [] });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(await screen.findAllByText("Nenhum cliente encontrado.")).not.toHaveLength(0);
  });

  it.each<[string, () => Promise<unknown>, RegExp]>([
    [
      "devolve erro",
      () => Promise.resolve({ ok: false, error: { code: "X", message: "x" } }),
      /abrir o cliente/,
    ],
    ["não acha o cadastro", () => Promise.resolve({ ok: true, data: null }), /abrir o cliente/],
    ["rejeita", () => Promise.reject(new Error("rede")), /Erro inesperado no servidor/],
  ])("abrindo o cliente, mostra a espera e, se a action %s, o erro", async (...caso) => {
    const [, responder, mensagem] = caso;
    jest.spyOn(console, "error").mockImplementation(() => {});
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    let soltar: () => void = () => {};
    carregarCadastroOperacionalActionMock.mockReturnValue(
      new Promise<void>((resolve) => {
        soltar = resolve;
      }).then(responder),
    );
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));

    expect(screen.getAllByText("Abrindo…").length).toBeGreaterThan(0);

    await act(async () => {
      soltar();
    });

    expect(await screen.findByText(mensagem)).toBeInTheDocument();
    expect(screen.queryByText("Abrindo…")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/empresa ou cnpj/i)).toHaveValue("Pão");
  });

  it("clicar numa sugestão chama carregarCadastroOperacionalAction e renderiza o form de edição", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: true, data: CADASTRO });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    await usuario.click(await screen.findByText(CADASTRO.empresa));

    expect(carregarCadastroOperacionalActionMock).toHaveBeenCalledWith(CADASTRO.id);
    expect(await screen.findByLabelText(/documento recebido/i)).toBeInTheDocument();
  });

  it("Admin, ao escolher um Cliente, vai à tela própria dele em vez do painel embutido", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient("admin", "administrativo");

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));

    expect(routerPush).toHaveBeenCalledWith(`/clientes/${CADASTRO.id}`);
    expect(carregarCadastroOperacionalActionMock).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(/documento recebido/i)).not.toBeInTheDocument();
  });

  it("o RH, ao escolher um Cliente, vai à tela dele (o cadastro do RH), voltando para o dashboard do RH", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient("funcionario", "rh");

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));

    expect(routerPush).toHaveBeenCalledWith(`/clientes/${CADASTRO.id}?voltarPara=/rh`);
    expect(carregarCadastroOperacionalActionMock).not.toHaveBeenCalled();
  });

  it("o Societário, ao escolher um Cliente, vai à tela dele em vez do cadastro operacional", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient("funcionario", "societario");

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));

    expect(routerPush).toHaveBeenCalledWith(`/clientes/${CADASTRO.id}?voltarPara=/societario`);
    expect(carregarCadastroOperacionalActionMock).not.toHaveBeenCalled();
  });

  it.each(["funcionario", "lider_setor"] as const)(
    "o ADM (%s), ao escolher um Cliente, vai à tela dele, voltando para a home do ADM",
    async (papel) => {
      buscarClientesActionMock.mockResolvedValue({
        ok: true,
        data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
      });
      const usuario = userEvent.setup({ delay: null });
      renderComQueryClient(papel, "administrativo");

      await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
      await act(async () => {
        jest.advanceTimersByTime(300);
      });
      await usuario.click(await screen.findByText(CADASTRO.empresa));

      expect(routerPush).toHaveBeenCalledWith(
        `/clientes/${CADASTRO.id}?voltarPara=/administrativo`,
      );
      expect(carregarCadastroOperacionalActionMock).not.toHaveBeenCalled();
    },
  );

  it("o campo de busca é um combobox acessível ligado à lista de sugestões", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();
    const input = screen.getByLabelText(/empresa ou cnpj/i);

    expect(input).toHaveAttribute("aria-expanded", "false");

    await usuario.type(input, "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await screen.findByText(CADASTRO.empresa);

    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-controls", "buscar-cliente-lista");
    expect(screen.getByRole("listbox")).toHaveAttribute("id", "buscar-cliente-lista");
    expect(screen.getByRole("option")).toBeInTheDocument();
  });

  it("ArrowDown destaca a sugestão e Enter seleciona o cliente destacado", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: true, data: CADASTRO });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();
    const input = screen.getByLabelText(/empresa ou cnpj/i);

    await usuario.type(input, "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await screen.findByText(CADASTRO.empresa);

    await usuario.keyboard("{ArrowDown}");
    expect(screen.getByRole("option")).toHaveAttribute("aria-selected", "true");

    await usuario.keyboard("{Enter}");

    expect(carregarCadastroOperacionalActionMock).toHaveBeenCalledWith(CADASTRO.id);
    expect(await screen.findByLabelText(/documento recebido/i)).toBeInTheDocument();
  });

  it("selecionar um cliente move o foco pro título do painel", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: true, data: CADASTRO });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));

    const titulo = await screen.findByRole("heading", { name: "Editar cadastro operacional" });
    await waitFor(() => expect(titulo).toHaveFocus());
  });

  it("clicar em Cancelar dentro do form fecha o painel e volta pro campo de busca", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: true, data: CADASTRO });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));
    await screen.findByLabelText(/documento recebido/i);

    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.getByLabelText(/empresa ou cnpj/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/documento recebido/i)).not.toBeInTheDocument();
  });

  const OUTRO = { ...CADASTRO, id: "outro-cliente", empresa: "Segunda Padaria Ltda" };

  async function buscarDoisClientes() {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [CADASTRO, OUTRO].map(({ id, empresa, cnpj }) => ({ id, empresa, cnpj })),
    });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();
    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pad");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await screen.findByText(OUTRO.empresa);
    return usuario;
  }

  function aberturasEmEspera() {
    const soltar = new Map<string, (dados: CadastroOperacionalClienteDto) => void>();
    carregarCadastroOperacionalActionMock.mockImplementation(
      (id: string) =>
        new Promise((resolve) => soltar.set(id, (data) => resolve({ ok: true, data }))),
    );
    return soltar;
  }

  it("a resposta atrasada da primeira escolha não sobrescreve a segunda", async () => {
    const soltar = aberturasEmEspera();
    const usuario = await buscarDoisClientes();

    await usuario.click(screen.getByText(CADASTRO.empresa));
    await usuario.click(screen.getByText(OUTRO.empresa));
    await act(async () => soltar.get(OUTRO.id)?.(OUTRO));
    await act(async () => soltar.get(CADASTRO.id)?.(CADASTRO));

    expect(await screen.findByDisplayValue(OUTRO.empresa)).toBeInTheDocument();
    expect(screen.queryByDisplayValue(CADASTRO.empresa)).not.toBeInTheDocument();
  });

  it("voltar a digitar durante a abertura descarta a resposta", async () => {
    const soltar = aberturasEmEspera();
    const usuario = await buscarDoisClientes();

    await usuario.click(screen.getByText(CADASTRO.empresa));
    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "a");
    await act(async () => soltar.get(CADASTRO.id)?.(CADASTRO));

    expect(screen.getByLabelText(/empresa ou cnpj/i)).toHaveValue("Pada");
    expect(screen.queryByLabelText(/documento recebido/i)).not.toBeInTheDocument();
  });

  it("abertura rejeitada diz a causa e registra o erro", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    const falha = new TypeError("fetch failed");
    carregarCadastroOperacionalActionMock.mockRejectedValue(falha);
    const usuario = await buscarDoisClientes();

    await usuario.click(screen.getByText(CADASTRO.empresa));

    expect(await screen.findByText(/Sem conexão com o servidor/)).toBeInTheDocument();
    expect(registro).toHaveBeenCalledWith(falha);
    registro.mockRestore();
  });

  it("marcar 'Só inativos' limpa a falha ao abrir", async () => {
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: true, data: null });
    const usuario = await buscarDoisClientes();
    await usuario.click(screen.getByText(CADASTRO.empresa));
    await screen.findByText(/Não foi possível abrir o cliente/);

    await usuario.click(screen.getByRole("checkbox", { name: "Só inativos" }));

    expect(screen.queryByText(/Não foi possível abrir o cliente/)).not.toBeInTheDocument();
  });

  it("na falha da busca, 'Tentar novamente' repete a consulta e devolve o foco ao campo", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    buscarClientesActionMock.mockResolvedValueOnce({
      ok: false,
      error: { code: "X", message: "x" },
    });
    buscarClientesActionMock.mockResolvedValue({ ok: true, data: [] });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();
    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    await usuario.click(await screen.findByRole("button", { name: "Tentar novamente" }));

    expect(buscarClientesActionMock).toHaveBeenCalledTimes(2);
    expect(await screen.findAllByText("Nenhum cliente encontrado.")).not.toHaveLength(0);
    expect(screen.getByLabelText(/empresa ou cnpj/i)).toHaveFocus();
    registro.mockRestore();
  });

  it("abertura recusada registra o erro devolvido", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    const error = { code: "X", message: "recusado" };
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: false, error });
    const usuario = await buscarDoisClientes();

    await usuario.click(screen.getByText(CADASTRO.empresa));

    expect(await screen.findByText(/Não foi possível abrir o cliente/)).toBeInTheDocument();
    expect(registro).toHaveBeenCalledWith(error);
    registro.mockRestore();
  });

  it("salvar fecha o painel, volta pro campo de busca e atualiza a página (router.refresh)", async () => {
    buscarClientesActionMock.mockResolvedValue({
      ok: true,
      data: [{ id: CADASTRO.id, empresa: CADASTRO.empresa, cnpj: CADASTRO.cnpj }],
    });
    carregarCadastroOperacionalActionMock.mockResolvedValue({ ok: true, data: CADASTRO });
    editarExecuteMock.mockResolvedValue({ ok: true, value: { clienteId: CADASTRO.id } });
    const usuario = userEvent.setup({ delay: null });
    renderComQueryClient();

    await usuario.type(screen.getByLabelText(/empresa ou cnpj/i), "Pão");
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await usuario.click(await screen.findByText(CADASTRO.empresa));
    await screen.findByLabelText(/documento recebido/i);

    await usuario.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByLabelText(/empresa ou cnpj/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/documento recebido/i)).not.toBeInTheDocument();
    expect(routerRefresh).toHaveBeenCalled();
  });
});
