import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useLogin } from "./use-login.hook";

const push = jest.fn();
const refresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

const loginActionMock = jest.fn();
jest.mock("./login.actions", () => ({
  loginAction: (v: unknown) => loginActionMock(v),
}));

// Ponte mínima: o hook não renderiza nada, então o spec liga os campos e o submit a ele.
function Ponte() {
  const { register, onSubmit, pendente, erroServidor, errors } = useLogin();
  return (
    <form onSubmit={onSubmit}>
      <input aria-label="e-mail" {...register("email")} />
      <input aria-label="senha" {...register("senha")} />
      <button type="submit">enviar</button>
      <output aria-label="pendente">{String(pendente)}</output>
      <output aria-label="erro-servidor">{erroServidor}</output>
      <output aria-label="erro-email">{errors.email?.message}</output>
    </form>
  );
}

async function preencherEEnviar(email = "admin@rigonicontabil.local", senha = "admin123") {
  const usuario = userEvent.setup();
  if (email) await usuario.type(screen.getByLabelText("e-mail"), email);
  if (senha) await usuario.type(screen.getByLabelText("senha"), senha);
  await usuario.click(screen.getByRole("button", { name: "enviar" }));
}

describe("useLogin", () => {
  beforeEach(() => {
    push.mockReset();
    refresh.mockReset();
    loginActionMock.mockReset();
  });

  it("envia os valores à action e, com sucesso, vai para a home e recarrega", async () => {
    loginActionMock.mockResolvedValue({ ok: true });
    render(<Ponte />);

    await preencherEEnviar();

    expect(loginActionMock).toHaveBeenCalledWith({
      email: "admin@rigonicontabil.local",
      senha: "admin123",
    });
    expect(push).toHaveBeenCalledWith("/");
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByLabelText("pendente")).toHaveTextContent("false");
  });

  it("mostra a mensagem da action quando ela recusa e não navega", async () => {
    loginActionMock.mockResolvedValue({ ok: false, error: { message: "Credenciais inválidas" } });
    render(<Ponte />);

    await preencherEEnviar();

    expect(screen.getByLabelText("erro-servidor")).toHaveTextContent("Credenciais inválidas");
    expect(push).not.toHaveBeenCalled();
  });

  it("não trava em pendente quando a action lança", async () => {
    loginActionMock.mockRejectedValue(new Error("rede"));
    render(<Ponte />);

    await preencherEEnviar();

    expect(screen.getByLabelText("erro-servidor")).toHaveTextContent(/falha inesperada/i);
    expect(screen.getByLabelText("pendente")).toHaveTextContent("false");
  });

  it("e-mail inválido bloqueia o envio e mostra o erro do campo", async () => {
    render(<Ponte />);

    await preencherEEnviar("nao-e-email");

    expect(await screen.findByLabelText("erro-email")).toHaveTextContent("E-mail inválido");
    expect(loginActionMock).not.toHaveBeenCalled();
  });

  it("limpa o formulário quando a página volta do cache do navegador", async () => {
    render(<Ponte />);
    await userEvent.setup().type(screen.getByLabelText("senha"), "segredo");

    act(() => {
      const evento = new Event("pageshow") as PageTransitionEvent;
      Object.defineProperty(evento, "persisted", { value: true });
      window.dispatchEvent(evento);
    });

    expect(screen.getByLabelText("senha")).toHaveValue("");
  });
});
