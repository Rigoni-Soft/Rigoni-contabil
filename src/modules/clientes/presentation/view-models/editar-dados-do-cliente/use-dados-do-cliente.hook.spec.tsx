import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DadosDoClienteContainer } from "./dados-do-cliente.container";
import { editarDadosDoClienteAction } from "./editar-dados-do-cliente.actions";

const refresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("../buscar-cliente/buscar-cliente.actions", () => ({ buscarClientesAction: jest.fn() }));
jest.mock("./editar-dados-do-cliente.actions", () => ({
  editarDadosDoClienteAction: jest.fn(),
}));

const action = jest.mocked(editarDadosDoClienteAction);

const DADOS = {
  id: "c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1",
  empresa: "Padaria Ltda",
  cnpj: "11222333000181",
  regime: "simples_nacional",
  email: null,
};

const abrir = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DadosDoClienteContainer dados={DADOS} />
    </QueryClientProvider>,
  );
const empresa = () => screen.getByLabelText(/^Empresa/);
const cnpj = () => screen.getByLabelText(/^CNPJ/);
const salvar = () => userEvent.click(screen.getByRole("button", { name: "Salvar dados" }));

describe("useDadosDoCliente", () => {
  beforeEach(() => {
    action.mockReset().mockResolvedValue({
      ok: true,
      data: { empresa: "Padaria Nova Ltda", cnpj: "11222333000181", email: null },
    });
    refresh.mockReset();
  });

  it("abre com os dados salvos e o Regime só para leitura", () => {
    abrir();

    expect(empresa()).toHaveValue("Padaria Ltda");
    expect(cnpj()).toHaveValue("11.222.333/0001-81");
    expect(screen.getByLabelText("Regime")).toHaveValue("Simples Nacional");
    expect(screen.getByLabelText("Regime")).toBeDisabled();
  });

  it("CNPJ inválido aparece no campo e nada é enviado", async () => {
    abrir();
    await userEvent.clear(cnpj());
    await userEvent.type(cnpj(), "11222333000100");

    await salvar();

    expect(await screen.findByText("CNPJ inválido")).toBeInTheDocument();
    expect(cnpj()).toHaveAttribute("aria-invalid", "true");
    expect(action).not.toHaveBeenCalled();
  });

  it("salva, avisa o sucesso e atualiza a tela", async () => {
    abrir();
    await userEvent.clear(empresa());
    await userEvent.type(empresa(), "Padaria Nova Ltda");

    await salvar();

    expect(await screen.findByText("Dados do Cliente atualizados.")).toBeInTheDocument();
    expect(action).toHaveBeenCalledWith({
      clienteId: DADOS.id,
      empresa: "Padaria Nova Ltda",
      cnpj: "11.222.333/0001-81",
      email: "",
      lido: { empresa: "Padaria Ltda", cnpj: "11222333000181", email: null },
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("a segunda gravação compara com o que a primeira gravou, não com a abertura da tela", async () => {
    abrir();
    await userEvent.clear(empresa());
    await userEvent.type(empresa(), "  Padaria Nova Ltda ");
    await salvar();
    await screen.findByText("Dados do Cliente atualizados.");
    expect(empresa()).toHaveValue("Padaria Nova Ltda");

    await salvar();

    expect(action).toHaveBeenLastCalledWith(
      expect.objectContaining({
        lido: { empresa: "Padaria Nova Ltda", cnpj: "11222333000181", email: null },
      }),
    );
  });

  it("enquanto salva, o que se digita não entra no campo", async () => {
    action.mockReturnValue(new Promise(() => undefined));
    abrir();
    await salvar();

    await userEvent.type(empresa(), " extra");

    expect(empresa()).toHaveValue("Padaria Ltda");
  });

  it("CNPJ repetido, recusado pelo servidor, aparece no campo", async () => {
    action.mockResolvedValue({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "CNPJ já cadastrado para outro Cliente.",
        fields: { cnpj: ["CNPJ já cadastrado para outro Cliente."] },
      },
    });
    abrir();

    await salvar();

    expect(await screen.findByText("CNPJ já cadastrado para outro Cliente.")).toBeInTheDocument();
    expect(cnpj()).toHaveAttribute("aria-invalid", "true");
    expect(cnpj()).toHaveFocus();
  });

  it("recusa só em campo que a tela não desenha mostra a mensagem geral", async () => {
    action.mockResolvedValue({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados inválidos.",
        fields: { clienteId: ["Cliente inválido"] },
      },
    });
    abrir();

    await salvar();

    expect(await screen.findByText("Dados inválidos.")).toBeInTheDocument();
  });

  it("caractere que a máscara descarta não deixa edição pendente", async () => {
    const aoMudarPendencia = jest.fn();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DadosDoClienteContainer dados={DADOS} aoMudarPendencia={aoMudarPendencia} />
      </QueryClientProvider>,
    );

    fireEvent.change(cnpj(), { target: { value: "11.222.333/0001-81." } });

    expect(cnpj()).toHaveValue("11.222.333/0001-81");
    expect(aoMudarPendencia).not.toHaveBeenCalledWith(true);
  });

  it("sair da tela com edição pendente libera a pendência", async () => {
    const aoMudarPendencia = jest.fn();
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <DadosDoClienteContainer dados={DADOS} aoMudarPendencia={aoMudarPendencia} />
      </QueryClientProvider>,
    );
    await userEvent.type(empresa(), " Nova");

    unmount();

    expect(aoMudarPendencia).toHaveBeenLastCalledWith(false);
  });

  it("Cancelar volta ao que está salvo", async () => {
    abrir();
    await userEvent.clear(empresa());
    await userEvent.type(empresa(), "Outra");

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(empresa()).toHaveValue("Padaria Ltda");
    expect(action).not.toHaveBeenCalled();
  });
});
