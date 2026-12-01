import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useTrocarSenha } from "./use-trocar-senha.hook";

const push = jest.fn();
const refresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

const trocarSenhaActionMock = jest.fn();
jest.mock("./trocar-senha.actions", () => ({
  trocarSenhaAction: (v: unknown) => trocarSenhaActionMock(v),
}));

// Ponte mínima: liga campos e submit ao hook, que não renderiza nada.
function Ponte() {
  const { register, onSubmit, pendente, erroServidor, errors } = useTrocarSenha();
  return (
    <form onSubmit={onSubmit}>
      <input aria-label="nova" {...register("novaSenha")} />
      <input aria-label="confirmacao" {...register("confirmacao")} />
      <button type="submit">enviar</button>
      <output aria-label="pendente">{String(pendente)}</output>
      <output aria-label="erro-servidor">{erroServidor}</output>
      <output aria-label="erro-confirmacao">{errors.confirmacao?.message}</output>
    </form>
  );
}

async function enviar(nova: string, confirmacao: string) {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText("nova"), nova);
  await usuario.type(screen.getByLabelText("confirmacao"), confirmacao);
  await usuario.click(screen.getByRole("button", { name: "enviar" }));
}

describe("useTrocarSenha", () => {
  beforeEach(() => {
    push.mockReset();
    refresh.mockReset();
    trocarSenhaActionMock.mockReset();
  });

  it("com senhas iguais chama a action e vai para a home", async () => {
    trocarSenhaActionMock.mockResolvedValue({ ok: true });
    render(<Ponte />);

    await enviar("senha-nova-1", "senha-nova-1");

    expect(trocarSenhaActionMock).toHaveBeenCalledWith({
      novaSenha: "senha-nova-1",
      confirmacao: "senha-nova-1",
    });
    expect(push).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalled();
  });

  it("confirmação diferente bloqueia o envio", async () => {
    render(<Ponte />);

    await enviar("senha-nova-1", "outra-senha-1");

    expect(await screen.findByLabelText("erro-confirmacao")).toHaveTextContent(
      "As senhas não coincidem",
    );
    expect(trocarSenhaActionMock).not.toHaveBeenCalled();
  });

  it("mostra a recusa da action e não navega", async () => {
    trocarSenhaActionMock.mockResolvedValue({ ok: false, error: { message: "Senha fraca" } });
    render(<Ponte />);

    await enviar("senha-nova-1", "senha-nova-1");

    expect(screen.getByLabelText("erro-servidor")).toHaveTextContent("Senha fraca");
    expect(push).not.toHaveBeenCalled();
  });

  it("não trava em pendente quando a action lança", async () => {
    trocarSenhaActionMock.mockRejectedValue(new Error("rede"));
    render(<Ponte />);

    await enviar("senha-nova-1", "senha-nova-1");

    expect(screen.getByLabelText("erro-servidor")).toHaveTextContent(/falha inesperada/i);
    expect(screen.getByLabelText("pendente")).toHaveTextContent("false");
  });
});
